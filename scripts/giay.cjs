// Bộ đồ nghề dựng map bằng giấy, dùng chung cho mọi kịch bản scripts/dung_*.cjs: mỗi hàm ghi ra vài lệnh của engine.
// Toạ độ mét: +X sâu vào màn hình, +Y sang phải, +Z lên.
const fs = require('fs'), path = require('path');
const out = [], put = (...l) => { if (!only.length || only.includes(models.at(-1)) || l[0] === 'save') out.push(...l); }, n = v => +v.toFixed(3), pt = p => p.map(n).join(',');
const models = [];
const only = process.argv.slice(2); // tên vài mô hình: chỉ dựng lại chừng đó, khỏi chạy cả phòng
let count = 0;
const model = name => { models.push(name); put('', `model.new ${name}`); };

/** Nhiễu lặp lại được: cùng kịch bản thì ra cùng căn phòng. */
let seed = 20261223;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Nhớ chỗ đang đứng trong dãy nhiễu; gọi hàm trả về là quay lại đúng chỗ đó, để hai vật ra cùng một nếp. */
const replay = () => { const kept = seed; return () => { seed = kept; }; };
const pick = list => list[Math.floor(rnd() * list.length)];

/** Đổi độ sáng một màu #rrggbb. */
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const INK = '#0b0a0d';
const FORM = ['puff', 'soft', 'crease', 'creasesize', 'creaseangle', 'wave', 'waves', 'bend', 'taper', 'yaw', 'pitch', 'roll', 'radius'];

/**
 * Một tờ giấy. face: front (nhìn về -X), left (nhìn về -Y), top. at là giữa cạnh đáy (tờ đứng) hoặc giữa cạnh gần (tờ nằm).
 * o nhận mọi phép biến khối của engine: puff phồng, crease nhăn, wave gấp nếp, bend cuộn, path chạy theo đường cong.
 */
/** Các tờ dựng sau đây gắn vào tờ parent (khớp xương); chuỗi rỗng là thôi. */
let parent = '';
const under = name => { parent = name; };
function sheet(face, x, y, z, w, h, color, o = {}) {
  const shape = o.points ? `points="${o.points.map(pt).join(' ')}"` : `shape=${o.shape ?? 'rect'} size=${n(w)}x${n(h)}`;
  const form = FORM.filter(k => o[k] !== undefined).map(k => ` ${k}=${n(o[k])}`).join('')
    + (o.path ? ` path="${o.path.map(pt).join(' ')}"` : '') + (o.side ? ` side=${pt(o.side)}` : '');
  put(`sheet.add s${++count} ${shape} face=${face} at=${n(x)},${n(y)},${n(z)} color=${color} jitter=${o.jitter ?? 0}`
    + ` rim=${o.rim ?? INK} grain=${o.grain ?? 0.3} ppu=${o.ppu ?? 96}${o.solid ? ' solid=1' : ''}${parent ? ` parent=${parent}` : ''}${form}`);
}
/** Chép một tờ đã vẽ sang chỗ khác: dùng chung bức vẽ nên cả trăm tờ vẫn nhẹ. */
const copy = (from, x, y, z, o = {}) => put(`sheet.copy s${from} s${++count} at=${n(x)},${n(y)},${n(z)}` + ['face', ...FORM].filter(k => o[k] !== undefined).map(k => ` ${k}=${o[k]}`).join(''));
const rect = (x, y, w, h, color, a = 1) => put(`paint.rect ${n(x)},${n(y)} ${n(w)}x${n(h)} color=${color} opacity=${a}`);
/** Bầu dục theo góc dưới trái, cùng cách ghi với rect. */
const oval = (x, y, w, h, color, a = 1) => put(`paint.ellipse ${n(x + w / 2)},${n(y + h / 2)} ${n(w)}x${n(h)} color=${color} opacity=${a}`);
const poly = (pts, color, a = 1) => put(`paint.poly ${pts.map(pt).join(' ')} color=${color} opacity=${a}`);
const line = (pts, size, color, a = 1) => put(`paint.brush ${pts.map(pt).join(' ')} size=${size} color=${color} opacity=${a}`);
const fade = (x, y, w, h, color, a, steps = 6, up = true) => {
  for (let i = 0; i < steps; i++) rect(x, y + (up ? h * i / steps : h * (steps - 1 - i) / steps), w, h / steps, color, n(a * (1 - i / steps)));
};
let lit = 0;
const glow = () => { const name = `sang${++lit}`; put(`layer.add ${name}`, `layer.set ${name} glow=1`); };

/** Hộp quanh tâm (cx, cy), xoay yaw độ. Mặt đứng tối dần xuống chân. */
function block(cx, cy, z, dx, dy, h, color, o = {}) {
  const yaw = o.yaw ?? 0, c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), rest = { ...o, yaw: yaw || undefined };
  const at = (x, y) => [cx + x * c - y * s, cy + x * s + y * c];
  const side = (face, x, y, w, k) => {
    sheet(face, ...at(x, y), z, w, h, shade(color, k), rest);
    if (h > 0.15) fade(-w / 2, 0, w, h * 0.5, INK, 0.22, 4);
    if (h > 0.03) rect(-w / 2, h - 0.01, w, 0.01, shade(color, 1.5), 0.45);
  };
  side('front', -dx / 2, 0, dy, 0.86); o.front?.();
  side('left', 0, -dy / 2, dx, 1); o.left?.();
  if (o.all) { side('back', dx / 2, 0, dy, 0.86); side('right', 0, dy / 2, dx, 0.9); }
  sheet('top', ...at(-dx / 2, 0), z + h, dy, dx, o.top ?? shade(color, 1.15), rest);
}
const box = (x0, x1, y0, y1, z0, z1, color, o) => block((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, color, o);
/** Khối mềm bo tròn mép: nệm, đệm ghế, chuột. */
const soft = (x0, x1, y0, y1, z0, z1, r, color, o = {}) => sheet('top', x0, (y0 + y1) / 2, z0, y1 - y0, x1 - x0, color, { puff: z1 - z0, soft: r, ...o });
/** Ống tròn dọc đường cong, hai đầu bo tròn. */
const tube = (points, radius, color, o = {}) => sheet('front', 0, 0, 0, 1, 1, color, { path: points, radius, ppu: 64, ...o });
const ball = (x, y, z, r, color, o = {}) => tube([[x, y, z - r * (o.tall ?? 1)], [x, y, z + r * (o.tall ?? 1)]], r, color, { side: [0, -1, 0], ...o });
const ring = (x, y, z, r, thick, color, o) => tube(Array.from({ length: 13 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r, z]), thick, color, o);
/** Vật tròn xoay: thùng rác, cốc, chậu. taper là bề ngang ở miệng so với đáy; inner là màu lòng. */
function round(x, y, z, r, h, color, o = {}) {
  const taper = o.taper ?? 1, top = r * taper;
  sheet('front', x - r, y, z, 2 * Math.PI * r, h, color, { bend: 360, taper, ...o.body });
  if (o.shaded ?? true) fade(-Math.PI * r, 0, 2 * Math.PI * r, h * 0.5, INK, 0.25, 4);
  o.paint?.();
  const lid = o.inner ? z + h - Math.min(0.03, h * 0.25) : z + h;
  sheet('top', x - top * 0.97, y, lid, top * 1.94, top * 1.94, o.inner ?? shade(color, 1.2), { shape: 'circle' });
  if (o.inner) ring(x, y, z + h, top, o.lip ?? 0.006, shade(color, 1.35));
}
/** Dải vải hay giấy chạy theo đường cong; w là bề ngang, side là hướng bề ngang. */
const strip = (points, side, w, color, o = {}) => {
  let len = 0; for (let i = 1; i < points.length; i++) len += Math.hypot(...points[i].map((v, k) => v - points[i - 1][k]));
  sheet('front', 0, 0, 0, w, len, color, { path: points, side, ...o });
  return len;
};
const COVERS = ['#5d4547', '#444a58', '#5a5247', '#4c4452', '#46504c', '#64503f', '#504e55', '#6b665e'];
/** Chồng sách xếp lệch tay. */
function pile(x, y, z, thick, o = {}) {
  for (const [i, t] of thick.entries()) {
    const c = o.colors?.[i] ?? pick(COVERS), w = (o.w ?? 0.2) * rnd(0.88, 1.08), d = (o.d ?? 0.27) * rnd(0.9, 1.05);
    block(x + rnd(-0.015, 0.015), y + rnd(-0.015, 0.015), z, w, d, t, '#8e867c', { yaw: (o.yaw ?? 0) + rnd(-9, 9), top: c,
      front: () => { rect(-d / 2, 0, d, 0.005, c); rect(-d / 2, t - 0.005, d, 0.005, c); for (let k = 1; k < 4; k++) line([[-d / 2, t * k / 4], [d / 2, t * k / 4]], 0.002, '#6a635c', 0.6); },
      left: () => { rect(-w / 2, 0, w, t, c); rect(-w * 0.3, t * 0.35, w * 0.35, t * 0.25, '#a79e90', 0.5); } });
    rect(-d * 0.3, w * 0.6, d * 0.6, 0.012, '#a79e90', 0.55); rect(-d * 0.5, 0, d, 0.012, shade(c, 0.7), 0.8);
    z += t + 0.001;
  }
  return z;
}
/** Tờ giấy nằm hơi cong. */
const paper = (x, y, z, w, h, yaw, color = '#a59d92', o = {}) => {
  sheet('top', x, y, z, w, h, color, { yaw, crease: o.crease ?? 0.006, creasesize: 0.16, ...o });
  if (!o.blank) for (let i = 0; i < 6; i++) line([[-w * 0.38, h * (0.15 + i * 0.12)], [w * rnd(0.15, 0.38), h * (0.15 + i * 0.12)]], 0.005, '#5d5860', 0.7);
};
const crumple = (x, y, z, r, color = '#a9a196') => { ball(x, y, z + r * 0.75, r * 0.85, color, { crease: r * 0.55, creasesize: Math.max(0.025, r * 0.8), creaseangle: rnd(0, 90), tall: 0.9 }); for (let k = 0; k < 5; k++) { const u = rnd(-2, 1.5) * r, v = rnd(0.3, 1.4) * r; line([[u, v], [u + rnd(-1, 1) * r, v + rnd(-0.5, 0.5) * r]], 0.004, '#5a534e', 0.6); } };
const can = (x, y, z, c, lying) => {
  if (lying === undefined) return round(x, y, z, 0.031, 0.115, c, { taper: 0.96, paint: () => { rect(-0.1, 0.035, 0.2, 0.045, '#9a958f', 0.8); } });
  const a = lying * Math.PI / 180, dx = Math.cos(a) * 0.058, dy = Math.sin(a) * 0.058;
  tube([[x - dx, y - dy, z + 0.032], [x + dx, y + dy, z + 0.032]], 0.031, c); rect(-0.1, 0.035, 0.2, 0.045, '#9a958f', 0.8);
};
/** Ảnh lấy liền: viền trắng, bóng người mờ. */
const portrait = (u, v, w, h, back = '#4d4950') => {
  rect(u, v, w, h, back); poly([[u + w * 0.1, v], [u + w * 0.28, v + h * 0.36], [u + w * 0.72, v + h * 0.36], [u + w * 0.9, v]], '#252228');
  oval(u + w * 0.27, v + h * 0.3, w * 0.46, h * 0.56, '#211e23'); oval(u + w * 0.35, v + h * 0.32, w * 0.3, h * 0.36, '#7c7070');
};

/** Số thứ tự tờ giấy vừa cắt, để gọi lại tên s<số>. */
const last = () => count;
/** Đặt mọi mô hình vừa dựng vào map rồi ghi kịch bản ra scripts/<tên>.paper. */
function finish(name, title, place = m => [`map.place ${m} at=0,0,0 id=${m}`]) {
  for (const m of models) put(...place(m));
  put('save');
  fs.writeFileSync(path.join(__dirname, name + '.paper'), `// Sinh ra bởi scripts/dung_${name}.cjs: ${title}\n` + out.join('\n') + '\n');
}

/** Ghi các lệnh đã gom ra scripts/<tên>.paper (map tự đặt mô hình thì dùng cái này thay finish). */
const flush = (name, title) => fs.writeFileSync(path.join(__dirname, name + '.paper'), `// Sinh ra bởi scripts/dung_${name}.cjs: ${title}\n` + out.join('\n') + '\n');

module.exports = { flush, n, put, model, rnd, replay, pick, shade, INK, sheet, copy, rect, oval, poly, line, fade, glow, block, box, soft, tube, ball, ring, round, strip, pile, paper, crumple, can, portrait, COVERS, last, finish, under };

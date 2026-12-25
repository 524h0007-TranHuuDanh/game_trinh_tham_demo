// Đồ dùng chung cho mọi căn nhà dựng bằng scripts/dung_*.cjs: tường cũ, gạch bông, cửa gỗ, chậu cây, dép, chai lọ.
const { model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, box, tube, ball, round, strip, soft } = require('./giay.cjs');

/** Vết ố, nứt, loang chân tường trên tờ đang vẽ. */
const age = (u0, u1, v0, v1, m) => {
  for (let k = 0; k < m; k++) oval(rnd(u0, u1 - 0.2), rnd(v0, v1 - 0.2), rnd(0.08, 0.4), rnd(0.1, 0.5), rnd() < 0.55 ? '#3d393f' : '#a0958a', 0.08);
  for (let k = 0; k < m / 8; k++) { let u = rnd(u0, u1), v = rnd(v0 + 0.3, v1); const pts = [[u, v]]; for (let i = 0; i < 4; i++) pts.push([u += rnd(-0.04, 0.04), v -= rnd(0.03, 0.09)]); line(pts, 0.004, '#2a272c', 0.34); }
  for (let k = 0; k < m / 2; k++) { const u = rnd(u0, u1), v = rnd(v0 + 0.5, v1); line([[u, v], [u + rnd(-0.01, 0.01), v - rnd(0.15, 0.5)]], rnd(0.006, 0.02), '#3a363b', 0.22); }
};
const skirting = w => { rect(-w / 2, 0, w, 0.1, '#38343a'); rect(-w / 2, 0.1, w, 0.01, '#8a8078'); };

/** Sàn gạch bông: mỗi viên một sắc, hoa văn bốn cánh, mạch gạch và vết xước. motif bỏ trống là gạch trơn. */
function tiles(x0, x1, y0, y1, z, size, tones, motif, joint) {
  const w = y1 - y0, h = x1 - x0;
  sheet('top', x0, (y0 + y1) / 2, z, w, h, tones[0], { grain: 0.15, ppu: 88 });
  for (let i = 0; i * size < h - 0.02; i++) for (let j = 0; j * size < w - 0.02; j++) {
    const u = -w / 2 + j * size, v = i * size, a = Math.min(size, w / 2 - u), b = Math.min(size, h - v), m = size / 2;
    rect(u, v, a, b, shade(pick(tones), rnd(0.92, 1.07)));
    if (motif && a === size && b === size) {
      poly([[u + m, v + size * 0.14], [u + size * 0.6, v + size * 0.4], [u + size * 0.86, v + m], [u + size * 0.6, v + size * 0.6], [u + m, v + size * 0.86], [u + size * 0.4, v + size * 0.6], [u + size * 0.14, v + m], [u + size * 0.4, v + size * 0.4]], motif, 0.5);
      oval(u + size * 0.43, v + size * 0.43, size * 0.14, size * 0.14, '#a39684', 0.6);
      for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) poly([[u + p * size, v + q * size], [u + p * size + (p ? -1 : 1) * size * 0.2, v + q * size], [u + p * size, v + q * size + (q ? -1 : 1) * size * 0.2]], joint, 0.6);
    }
  }
  for (let i = 0; i * size <= h; i++) line([[-w / 2, i * size], [w / 2, i * size]], 0.007, '#332e31', 0.85);
  for (let j = 0; j * size <= w; j++) line([[-w / 2 + j * size, 0], [-w / 2 + j * size, h]], 0.007, '#332e31', 0.85);
  for (let k = 0; k < w * h * 3; k++) { const u = rnd(-w / 2, w / 2), v = rnd(0.1, h); line([[u, v], [u + rnd(-0.12, 0.12), v + rnd(-0.1, 0.1)]], 0.004, rnd() < 0.5 ? '#9a9088' : '#45404a', 0.3); }
  for (let k = 0; k < w * h * 1.6; k++) oval(rnd(-w / 2, w / 2 - 0.3), rnd(0, h - 0.3), rnd(0.08, 0.4), rnd(0.06, 0.3), rnd() < 0.6 ? '#3d383d' : '#a3988c', 0.09);
}

/** Cửa gỗ pa-nô có khung và nắm. face front hoặc left; lock 1/-1 là nắm bên phải/trái; glass là ô kính mờ; number là số nhà. */
const leaves = [];
function door(face, x, y, z, w, h, color, o = {}) {
  const trim = shade(color, 0.5), at = d => face === 'front' ? [x - d, y] : [x, y - d], s = o.lock ?? 1;
  sheet(face, ...at(0), z, w + 0.14, h + 0.08, trim, { grain: 0.4 }); rect(-w / 2 - 0.05, 0, 0.02, h + 0.05, shade(color, 0.75)); rect(w / 2 + 0.03, 0, 0.02, h + 0.05, shade(color, 0.75));
  rect(-w / 2, 0, w, h, '#17141a'); // khoảng tối sau cánh cửa
  leaves.push([o.leaf, () => {
  sheet(face, ...at(0.014), z, w, h, color, { grain: 0.5 });
  for (let k = 0; k < 34; k++) { const u = rnd(-w / 2, w / 2), v = rnd(0, h - 0.4); line([[u, v], [u + rnd(-0.008, 0.008), v + rnd(0.15, 0.4)]], 0.005, rnd() < 0.6 ? shade(color, 0.75) : shade(color, 1.25), 0.45); }
  const panel = (v, t, fill) => { const a = w / 2 - 0.1; rect(-a, v, 2 * a, t, fill ?? shade(color, 0.86)); line([[-a, v], [a, v], [a, v + t], [-a, v + t], [-a, v]], 0.01, shade(color, 0.55)); line([[-a + 0.02, v + t - 0.02], [a - 0.02, v + t - 0.02]], 0.006, shade(color, 1.45), 0.7); };
  panel(0.14, h * 0.36);
  if (o.glass) { panel(h * 0.58, h * 0.34, '#8fa3a6'); poly([[-w * 0.3, h * 0.6], [w * 0.05, h * 0.9], [-w * 0.12, h * 0.9], [-w * 0.3, h * 0.76]], '#d3e0e0', 0.35); } else panel(h * 0.54, h * 0.38);
  fade(-w / 2, 0, w, 0.5, INK, 0.3); for (let k = 0; k < 8; k++) { const u = rnd(-w / 2, w / 2 - 0.05); line([[u, rnd(0.01, 0.1)], [u + rnd(0.02, 0.07), rnd(0.01, 0.12)]], 0.006, shade(color, 1.5), 0.45); }
  if (o.number) { rect(-0.08, h - 0.16, 0.16, 0.1, '#3f5a72'); line([[-0.045, h - 0.085], [-0.03, h - 0.076], [-0.014, h - 0.085], [-0.016, h - 0.105], [-0.045, h - 0.14], [-0.01, h - 0.14]], 0.009, '#d9d6c8'); line([[0.012, h - 0.08], [0.048, h - 0.08], [0.025, h - 0.14]], 0.01, '#d9d6c8'); }
  const u = s * (w / 2 - 0.07), kx = face === 'front' ? x - 0.05 : x + u, ky = face === 'front' ? y + u : y - 0.05;
  rect(u - 0.022, h * 0.42, 0.044, 0.16, '#6d5a3c'); ball(kx, ky, z + h * 0.47, 0.024, '#b0955c');
  sheet(face, ...at(-0.02), z, w, h, shade(color, 0.7), { ppu: 24 });
  }]);
}

/** Lá rủ một bản, gốc (x, y, z), hướng angle. */
const leaf = (x, y, z, angle, len, rise, w, color) => {
  const c = Math.cos(angle), s = Math.sin(angle), p = (d, h) => [x + c * d, y + s * d, z + h];
  strip([p(0, 0), p(len * 0.35, rise), p(len * 0.72, rise * 0.95), p(len, rise * 0.25)], [-s, c, 0], w, color, { points: [[-w * 0.05, 0], [w * 0.05, 0], [w * 0.34, len * 0.3], [w * 0.5, len * 0.5], [w * 0.36, len * 0.78], [0, len * 1.1], [-w * 0.36, len * 0.78], [-w * 0.5, len * 0.5], [-w * 0.34, len * 0.3]], rim: '#1a1c1a' });
  line([[0, 0.01], [0, len]], 0.005, shade(color, 1.5), 0.7);
};
/** Chậu cây lá bản: bán kính chậu, cao chậu, số lá, chiều dài lá. */
function plant(x, y, z, r, h, count, len, tall = 1) {
  round(x, y, z, r * 0.8, h, pick(['#6b4a3e', '#5f5450', '#74584a']), { taper: 1.28, inner: '#211d1f', lip: 0.012, paint: () => { for (let k = 0; k < 6; k++) oval(rnd(-r * 2, r * 1.6), rnd(0, h * 0.5), rnd(0.04, 0.12), rnd(0.03, 0.08), '#3f4a3c', 0.3); } });
  for (let k = 0; k < count; k++) { const a = k * 2.4 + rnd(-0.3, 0.3), q = k / count; leaf(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, z + h + q * len * 0.6 * tall, a, len * rnd(0.75, 1.1) * (1.1 - q * 0.4), len * (0.25 + q * 0.4) * tall, len * rnd(0.3, 0.42), pick(['#47543f', '#3b4838', '#53604a', '#34402f'])); }
}
/** Chiếc dép quai kẹp. */
function slipper(x, y, z, yaw, color) {
  soft(x - 0.13, x + 0.13, y - 0.05, y + 0.05, z, z + 0.022, 0.015, color, { yaw, points: [[-0.036, 0], [0.036, 0], [0.042, 0.09], [0.05, 0.19], [0.03, 0.26], [-0.03, 0.26], [-0.05, 0.19], [-0.042, 0.09]] });
  line([[-0.036, 0.13], [0, 0.21], [0.036, 0.13]], 0.014, shade(color, 1.5));
}
/** Chai lọ: thân, vai thon, nắp, nhãn. */
function bottle(x, y, z, r, h, color, cap = '#a8483a') {
  round(x, y, z, r, h * 0.68, color, { paint: () => { rect(-r * 1.6, h * 0.16, r * 3.2, h * 0.3, '#c9bfa8', 0.85); rect(-r * 1.2, h * 0.28, r * 2, h * 0.05, '#7a4a3c', 0.7); } });
  round(x, y, z + h * 0.68, r, h * 0.2, color, { taper: 0.4, shaded: false }); round(x, y, z + h * 0.88, r * 0.42, h * 0.12, cap, { shaded: false });
}
/** Dựng các cánh cửa đã hẹn, mỗi cánh một mô hình để engine xoay quanh bản lề (mục leaf trong data/room). */
const hangDoors = () => { for (const [name, draw] of leaves) { model(name); draw(); } };
module.exports = { hangDoors, age, skirting, tiles, door, leaf, plant, slipper, bottle };

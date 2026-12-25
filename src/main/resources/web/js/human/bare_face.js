/*
 * Mặt sạch: bóc tóc mái và bóng tóc khỏi tranh đầu, vẽ bù da, mày, nếp mí phía sau, để đội tóc 3D lên (headMesh.hair.wig).
 * Mỗi góc khai headTurn.views[].bare, toạ độ trên tờ tranh:
 *   skin: đa giác phần mặt lấy từ tranh, ngoài đó để trong suốt cho khối đầu tự tô da; bỏ trống là góc này không lấy gì từ tranh
 *   peel: đa giác nơi có tóc; điểm nào ở đó tối hơn bright thì coi là tóc hoặc bóng tóc và được thay bằng da
 *   keep: các đa giác giữ nguyên nét tranh (mắt)
 *   brows: mỗi hàng mày [[x, y, dày], ...] kể từ đuôi vào đầu mày; lines: nét khác (nếp mí) cùng dạng, lineInk là màu
 *   hat: đa giác cái mũ, không tính là tóc mà thành khối riêng (hat.js); ribbon: các đa giác luôn tính là tóc dù sáng màu (ruy băng buộc tóc)
 *   crown: đỉnh đầu khi không đội mũ { outline: đường viền đỉnh tóc từ trái sang phải, base: các điểm khép vùng ở phía dưới, flows: [[nét a, nét b], ...] sợi tóc
 *     chảy xen giữa hai nét ấy }; chỗ mũ từng che trở thành tóc thật của tranh, nên khối tóc 3D khớp theo cũng tròn đầu
 *   erase: vụn nét cần xoá hẳn; marks: vài nét gọn vẽ thay (vành tai, cánh mũi); contour: bóc nét viền của tranh sâu chừng này điểm quanh mép mặt (mặc định 7, 0 là giữ)
 *   feather: mép vùng mặt tan dần trong bấy nhiêu điểm; grow: nới vùng tóc ra cho hết viền nhoè
 */
const INK = '#33262a';
export const CREASE = '#8a6456'; // nếp mí

const lum = (p, k) => 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2];

function sheet(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Độ phủ 0..255 của các đa giác; blur làm mềm mép vào phía trong. */
export function cover(shapes, x, y, w, h, blur = 0, rim = 0) {
  const g = sheet(w, h);
  const trace = () => { for (const shape of shapes) { g.beginPath(); shape.forEach(([px, py]) => g.lineTo(px - x, py - y)); g.closePath(); g.fill(); } };
  trace();
  if (rim) {
    g.lineJoin = 'round';
    g.lineWidth = rim * 2;
    for (const shape of shapes) { g.beginPath(); shape.forEach(([px, py]) => g.lineTo(px - x, py - y)); g.closePath(); g.stroke(); }
  }
  if (blur && !rim) { // co lại bằng cách xoá dọc mép nhiều lượt mờ dần
    g.globalCompositeOperation = 'destination-out';
    g.lineJoin = 'round';
    for (let i = 0; i < blur; i++) for (const shape of shapes) {
      g.beginPath();
      shape.forEach(([px, py]) => g.lineTo(px - x, py - y));
      g.closePath();
      g.strokeStyle = `rgba(0,0,0,${1 / (blur - i + 1)})`;
      g.lineWidth = 2 * (blur - i);
      g.stroke();
    }
  }
  const data = g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3];
  return out;
}

/** Lấp lỗ: thu nhỏ dần chỉ tính điểm đã biết rồi phóng trả lại, nên lỗ to như cả vầng trán vẫn có màu da chuyển êm. */
export function fillHoles(value, known, w, h) {
  if (w < 3 || h < 3) { // hết đường thu nhỏ: chỗ còn trống lấy trung bình những chỗ đã biết
    const mean = [0, 0, 0], n = known.reduce((s, v) => s + v, 0) || 1;
    known.forEach((v, i) => { if (v) for (let c = 0; c < 3; c++) mean[c] += value[i * 3 + c] / n; });
    known.forEach((v, i) => { if (!v) for (let c = 0; c < 3; c++) value[i * 3 + c] = mean[c]; });
    return;
  }
  const W = (w + 1) >> 1, H = (h + 1) >> 1, small = new Float32Array(W * H * 3), weight = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = (y >> 1) * W + (x >> 1);
    if (!known[i]) continue;
    weight[j]++;
    for (let c = 0; c < 3; c++) small[j * 3 + c] += value[i * 3 + c];
  }
  const found = new Uint8Array(W * H);
  for (let j = 0; j < found.length; j++) if (weight[j]) { found[j] = 1; for (let c = 0; c < 3; c++) small[j * 3 + c] /= weight[j]; }
  if (found.includes(0)) fillHoles(small, found, W, H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (known[i]) continue;
    const u = Math.max(0, Math.min(W - 1.001, x / 2 - 0.25)), v = Math.max(0, Math.min(H - 1.001, y / 2 - 0.25)), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b;
    for (let c = 0; c < 3; c++) {
      const at = (p, q) => small[(Math.min(H - 1, q) * W + Math.min(W - 1, p)) * 3 + c];
      value[i * 3 + c] = (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t;
    }
  }
}

/** Nét bút thuôn: points là [x, y, dày]. */
export function brush(g, points, colour) {
  const at = t => { // Catmull-Rom qua các điểm
    const n = points.length - 1, i = Math.min(n - 1, Math.floor(t)), f = t - i, p = k => points[Math.max(0, Math.min(n, k))];
    return [0, 1, 2].map(c => 0.5 * (2 * p(i)[c] + (p(i + 1)[c] - p(i - 1)[c]) * f + (2 * p(i - 1)[c] - 5 * p(i)[c] + 4 * p(i + 1)[c] - p(i + 2)[c]) * f * f
      + (3 * p(i)[c] - p(i - 1)[c] - 3 * p(i + 1)[c] + p(i + 2)[c]) * f * f * f));
  };
  const steps = (points.length - 1) * 8, line = Array.from({ length: steps + 1 }, (_, k) => at(k * (points.length - 1) / steps)), up = [], down = [];
  line.forEach(([x, y, wide], k) => {
    const [ax, ay] = line[Math.max(0, k - 1)], [bx, by] = line[Math.min(steps, k + 1)], n = Math.hypot(bx - ax, by - ay) || 1, r = Math.max(0.2, wide / 2);
    up.push([x - (by - ay) / n * r, y + (bx - ax) / n * r]);
    down.unshift([x + (by - ay) / n * r, y - (bx - ax) / n * r]);
  });
  g.beginPath();
  [...up, ...down].forEach(p => g.lineTo(...p));
  g.closePath();
  g.fillStyle = colour;
  g.fill();
}

/** Tấm mặt sạch cùng khung với tấm đầu gốc (x, y, w, h trên tờ tranh), kèm màu da trung bình để tô phần còn lại của đầu. whole: tấm đầu đã tách nền giấy; retouch(g): sửa nét trên tranh trước khi bóc tóc. */
export function bareFace(image, spec, x, y, w, h, { whole, retouch, eyes = [] } = {}) {
  const g = sheet(w, h), { skin, peel = [], keep = [], brows = [], lines = [], erase = [], marks = [], ink = INK, lineInk = CREASE, bright = 176, feather = 1, grow = 2, rim = 3, contour = 7 } = spec;
  // rim: nới vùng mặt ra ngoài chừng này điểm để giữ trọn nét mực viền hàm, sống mũi
  if (!skin?.length) return { canvas: g.canvas, tone: null };
  g.drawImage(image, -x, -y);
  retouch?.(g);
  const ground = whole?.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const pixels = g.getImageData(0, 0, w, h), p = pixels.data, inside = cover([skin], x, y, w, h, feather, rim), face = cover([skin], x, y, w, h);
  const hairy = cover([peel], x, y, w, h), kept = keep.length ? cover(keep, x, y, w, h) : new Uint8Array(w * h);
  // erase: vụn tóc, nét gãy của tranh cần xoá hẳn, kể cả nằm trong vùng giữ lại; marks: vài nét gọn vẽ thay vào
  const wiped = new Uint8Array(w * h);
  if (erase.length) cover(erase, x, y, w, h).forEach((v, i) => {
    if (v <= 127) return;
    wiped[i] = 1; // đốm bóng nhạt gần bằng màu da cũng xoá
    hairy[i] = 255;
    kept[i] = 0;
    inside[i] = Math.min(inside[i], face[i]); // xoá cả phần nới cho nét viền, không thì còn một dải da thừa ngoài sống mũi
  });
  const hole = new Uint8Array(w * h), known = new Uint8Array(w * h), value = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    if (hairy[i] < 128 || kept[i] > 127 || lum(p, i * 4) >= bright && !wiped[i]) continue;
    const cx = i % w, cy = (i - cx) / w;
    for (let v = Math.max(0, cy - grow); v <= Math.min(h - 1, cy + grow); v++) for (let u = Math.max(0, cx - grow); u <= Math.min(w - 1, cx + grow); u++) {
      const j = v * w + u;
      if (hairy[j] > 127 && kept[j] < 128) hole[j] = 1;
    }
  }
  const tone = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < w * h; i++) {
    const k = i * 4;
    // chỉ học màu từ da thật trong vùng mặt; mắt, nét mực, tóc không được loang vào chỗ vá
    if (hole[i] || face[i] < 128 || kept[i] > 0 || lum(p, k) < bright || p[k] - p[k + 2] < 22) continue;
    known[i] = 1;
    count++;
    for (let c = 0; c < 3; c++) tone[c] += value[i * 3 + c] = p[k + c];
  }
  if (!count) return { canvas: g.canvas, tone: null };
  fillHoles(value, known, w, h);
  for (let i = 0; i < w * h; i++) {
    const k = i * 4;
    if (hole[i]) for (let c = 0; c < 3; c++) p[k + c] = value[i * 3 + c];
    p[k + 3] = Math.min(inside[i], hole[i] ? 255 : ground && face[i] < 128 ? ground[k + 3] : p[k + 3]); // phần nới ra chỉ lấy nét mực, không lấy giấy
  }
  if (contour) trimContour(p, value, cover(eyes, x, y, w, h, 0, 3), w, h, contour);
  g.putImageData(pixels, 0, 0);
  const local = line => line.map(([px, py, wide = 1.2]) => [px - x, py - y, wide]);
  g.globalCompositeOperation = 'source-atop';
  for (const line of lines) brush(g, local(line), lineInk);
  for (const line of [...brows, ...marks]) brush(g, local(line), ink);
  g.globalCompositeOperation = 'source-over';
  return { canvas: g.canvas, tone: tone.map(v => v / count / 255) };
}

/**
 * Bóc nét viền của tranh quanh mép mặt (hàm, sống mũi, môi, vành tai): khối đầu đã được kẻ viền lúc vẽ, để cả hai thì thành hai ba vệt đen chồng nhau.
 * Chỉ xoá mực dính liền với mép và nằm trong reach điểm; eyes là vùng không đụng tới. Mép còn răng cưa thì gọt cho trơn.
 */
function trimContour(p, skin, eyes, w, h, reach) {
  const body = new Uint8Array(w * h);
  for (let i = 0; i < body.length; i++) body[i] = p[i * 4 + 3] > 127 ? 1 : 0;
  dropBits(body, w, h, 400);
  const depth = new Uint8Array(w * h); // cách mép bao nhiêu điểm, 0 là ở ngoài hoặc sâu hơn tầm xét
  for (let n = 1, core = body; n <= reach; n++) { const next = step(core, w, h, false); core.forEach((v, i) => { if (v && !next[i]) depth[i] = n; }); core = next; }
  const inked = i => depth[i] && !eyes[i] && lum(skin, i * 3) - lum(p, i * 4) > 14, seen = new Uint8Array(w * h), queue = [];
  const take = i => { if (!seen[i] && inked(i)) { seen[i] = 1; queue.push(i); } };
  depth.forEach((d, i) => { if (d && d <= 2) take(i); });
  for (let n = 0; n < queue.length; n++) for (const j of [-1, 1, -w, w, -w - 1, 1 - w, w - 1, w + 1]) take(queue[n] + j);
  const wiped = step(seen, w, h, true);
  const edge = [0, 1, 2].reduce(m => soften(m, w, h), Float32Array.from(body));
  for (let i = 0; i < body.length; i++) {
    if ((wiped[i] || !body[i]) && !eyes[i]) for (let c = 0; c < 3; c++) p[i * 4 + c] = skin[i * 3 + c];
    p[i * 4 + 3] = Math.max(0, Math.min(1, (edge[i] - 0.3) / 0.4)) * 255;
  }
}

/* Trung bình với tám điểm quanh. */
function soften(m, w, h) {
  const out = new Float32Array(m.length);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    for (let v = -w; v <= w; v += w) out[i] += (m[i + v - 1] + 2 * m[i + v] + m[i + v + 1]) * (v ? 1 : 2) / 16;
  }
  return out;
}

/* Co (grow=false) hay nở (grow=true) vùng một điểm. */
function step(m, w, h, grow) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, near = [x ? m[i - 1] : 0, x < w - 1 ? m[i + 1] : 0, y ? m[i - w] : 0, y < h - 1 ? m[i + w] : 0];
    out[i] = grow ? m[i] || near.some(v => v) ? 1 : 0 : m[i] && near.every(v => v) ? 1 : 0;
  }
  return out;
}

/* Bỏ những mảng rời nhỏ hơn least điểm. */
function dropBits(m, w, h, least) {
  const seen = new Uint8Array(m.length);
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || seen[i]) continue;
    const part = [i];
    seen[i] = 1;
    for (let k = 0; k < part.length; k++) for (const j of [part[k] - 1, part[k] + 1, part[k] - w, part[k] + w]) if (m[j] && !seen[j]) { seen[j] = 1; part.push(j); }
    if (part.length < least) for (const j of part) m[j] = 0;
  }
}

/**
 * Phần tóc của tranh: canvas là màu tóc, ngoài mép tóc được loang tiếp để tô lên khối 3D không hụt; mask là 1 ở điểm có tóc.
 * Nét mực mảnh (viền hàm, mày, tai) không phải tóc nên bị lọc bằng cách co vào rồi nở lại trong chính vùng tối.
 */
export function hairOnly(canvas, spec, x, y, w, h, bareHead = false) {
  const pixels = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), p = pixels.data, { skin, peel = [], keep = [], brows = [], dark = 105, hat, ribbon = [] } = spec;
  const face = skin?.length ? cover([skin], x, y, w, h) : new Uint8Array(w * h), hairy = peel.length ? cover([peel], x, y, w, h) : new Uint8Array(w * h);
  const kept = keep.length ? cover(keep, x, y, w, h) : new Uint8Array(w * h), deep = new Uint8Array(w * h);
  const worn = hat ? cover([hat], x, y, w, h) : deep.slice(), tied = ribbon.length ? cover(ribbon, x, y, w, h) : deep.slice();
  for (let i = 0; i < deep.length; i++) deep[i] = p[i * 4 + 3] > 128 && worn[i] < 128 && (lum(p, i * 4) < dark || tied[i] > 127) && kept[i] < 128 && !(face[i] > 127 && hairy[i] < 128) ? 1 : 0;
  let mask = deep;
  for (let i = 0; i < 2; i++) mask = step(mask, w, h, false);
  for (let i = 0; i < 6; i++) mask = step(mask, w, h, true).map((v, k) => v & deep[k]);
  // nét mày nằm giữa hai lọn mái: chỉ tính là tóc khi ngay phía trên nó cũng là tóc
  const line = brows.length ? cover(brows.map(b => [...b.map(([u, v, wide]) => [u, v - wide / 2 - 2]), ...b.map(([u, v, wide]) => [u, v + wide / 2 + 2]).reverse()]), x, y, w, h) : null;
  if (line) for (let i = w; i < mask.length; i++) if (line[i] && !mask[i - w]) mask[i] = 0;
  dropBits(mask, w, h, 300);
  const crown = bareHead ? spec.crown : null, drawn = mask.slice();
  if (crown) growCrown(mask, crown, x, y, w, h);
  const fresh = mask.map((v, i) => v && !drawn[i] ? 255 : 0); // tóc vẽ bù, tranh không có
  let under = mask; // mép tóc luồn dưới mũ một đoạn ngắn, xa hơn là chọc lên trên mũ
  for (let i = 0; i < 24; i++) under = step(under, w, h, true).map((v, k) => v && (mask[k] || worn[k] > 127) ? 1 : 0);
  // clear: vùng tóc phải chừa ra (lông mày), bộ khớp tóc giả coi lọn lọt vào đó là sai nặng
  const clear = spec.clear?.length ? cover(spec.clear, x, y, w, h).map(v => v > 127 ? 1 : 0) : null;
  if (clear) for (let i = 0; i < mask.length; i++) if (clear[i]) mask[i] = 0;
  const painted = spreadColour(pixels, mask, w, h, 2, crown ? mask : under, fresh);
  if (crown) combDown(painted, crown, fresh, x, y, w, h);
  else if (hat) combUp(painted, mask, worn, w, h);
  return { canvas: painted, mask, clear };
}

/* Tóc phủ kín tới đúng đường viền đỉnh đầu; sợi lạc nằm ngoài đường ấy thì bỏ. */
function growCrown(mask, { outline, base }, x, y, w, h) {
  const [first, last] = [outline[0], outline.at(-1)], dome = cover([[...smooth(outline), ...base]], x, y, w, h), above = cover([[...smooth(outline), [last[0], y - 9], [first[0], y - 9]]], x, y, w, h);
  for (let i = 0; i < mask.length; i++) mask[i] = dome[i] > 127 ? 1 : above[i] > 127 ? 0 : mask[i];
}

/* Đường cong trơn qua các điểm (Catmull-Rom). */
function smooth(points, steps = 6) {
  const at = k => points[Math.max(0, Math.min(points.length - 1, k))];
  return points.slice(1).flatMap((_, i) => Array.from({ length: steps + (i === points.length - 2 ? 1 : 0) }, (_, n) => {
    const f = n / steps;
    return [0, 1].map(c => 0.5 * (2 * at(i)[c] + (at(i + 1)[c] - at(i - 1)[c]) * f + (2 * at(i - 1)[c] - 5 * at(i)[c] + 4 * at(i + 1)[c] - at(i + 2)[c]) * f * f + (3 * at(i)[c] - at(i - 1)[c] - 3 * at(i + 1)[c] + at(i + 2)[c]) * f ** 3));
  }));
}

/* Vẽ thớ tóc vào chỗ mũ từng che: các sợi chảy xen giữa hai nét của mỗi flow, đậm nhạt và dài ngắn khác nhau. */
function combDown(canvas, { flows = [] }, worn, x, y, w, h) {
  const g = sheet(w, h), odd = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5; return v - Math.floor(v); };
  flows.forEach(([a, b], n) => {
    const A = smooth(a, 8), B = smooth(b, 8), pick = (line, t) => { const u = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(u)); return line[i].map((v, c) => v + (line[i + 1][c] - v) * (u - i)); };
    const gap = Math.max(...[0.3, 0.6, 1].map(t => Math.hypot(pick(A, t)[0] - pick(B, t)[0], pick(A, t)[1] - pick(B, t)[1]))), count = Math.max(4, Math.round(gap / 2.2));
    for (let i = 0; i < count; i++) {
      const k = (i + 0.2 + 0.6 * odd(i, n)) / count, from = 0.35 * odd(i, n + 5), to = 0.6 + 0.4 * odd(i, n + 9), light = odd(i, n + 13) > 0.72;
      const line = Array.from({ length: 7 }, (_, j) => { const t = from + (to - from) * j / 6, p = pick(A, t), q = pick(B, t), s = k + 0.03 * Math.sin(j + i); return [p[0] + (q[0] - p[0]) * s - x, p[1] + (q[1] - p[1]) * s - y, (light ? 1.7 : 1.3) * Math.sin(Math.PI * (j + 0.4) / 7) * (0.6 + 0.6 * odd(i, n + 17))]; });
      g.globalAlpha = light ? 0.3 : 0.45 + 0.4 * odd(i, n + 21);
      brush(g, line, light ? '#7a645b' : '#2c2022');
    }
  });
  const strands = g.getImageData(0, 0, w, h).data, out = canvas.getContext('2d', { willReadFrequently: true }), image = out.getImageData(0, 0, w, h), p = image.data;
  const near = Uint8Array.from(worn, v => v > 127 ? 1 : 0), soft = [1, 2, 3].reduce(m => step(m, w, h, true), near); // sợi lấn sang tóc cũ vài điểm cho liền
  for (let i = 0; i < near.length; i++) if (soft[i] && p[i * 4 + 3] === 255) {
    const k = i * 4, a = strands[k + 3] / 255 * (near[i] ? 1 : 0.6), grain = near[i] ? 0.95 + 0.1 * odd(i % w, Math.floor(i / w)) : 1;
    for (let c = 0; c < 3; c++) p[k + c] = p[k + c] * grain * (1 - a) + strands[k + c] * a;
  }
  out.putImageData(image, 0, 0);
}

/* Chỗ mũ che, tranh không vẽ tóc: soi gương thớ tóc ngay dưới vành mũ lên, bỏ mũ ra đỉnh đầu vẫn có sợi chứ không phải mảng màu phẳng. */
function combUp(canvas, mask, worn, w, h) {
  const g = canvas.getContext('2d'), image = g.getImageData(0, 0, w, h), p = image.data;
  for (let x = 0; x < w; x++) for (let brim = h - 1; brim > 0; brim--) {
    if (!mask[brim * w + x] || worn[(brim - 1) * w + x] < 128) continue;
    let deep = 0; // bề dày tóc liền mạch dưới vành, soi qua lại trong đoạn ấy
    while (brim + deep + 1 < h && mask[(brim + deep + 1) * w + x]) deep++;
    for (let y = brim - 1, i = 1; y >= 0 && worn[y * w + x] > 127 && deep > 0; y--, i++) {
      if (mask[y * w + x]) continue;
      const fold = i % (2 * deep), from = (brim + (fold < deep ? fold : 2 * deep - fold)) * w + x;
      for (let c = 0; c < 3; c++) p[(y * w + x) * 4 + c] = p[from * 4 + c];
    }
    break;
  }
  for (let i = 0; i < mask.length; i++) if (worn[i] > 127 && !mask[i]) p[i * 4 + 3] = p[i * 4 + 3] === 255 ? BRIM : UNDER_HAT;
  g.putImageData(image, 0, 0);
}

/** Cái mũ của tranh (spec.hat), cùng dạng với phần tóc: màu loang ra ngoài mép và mặt nạ. */
export function hatOnly(canvas, spec, x, y, w, h) {
  const mask = cover([spec.hat], x, y, w, h).map(v => v > 127 ? 1 : 0);
  return { canvas: spreadColour(canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), mask, w, h, 3), mask };
}

/* Màu trong vùng mask loang tiếp ra khắp tấm; lấy lùi vào trong mép inset điểm vì nét mực viền ngoài đã có khối 3D tự vẽ. */
const BRIM = 210; // tóc luồn dưới vành mũ: lọn 3D được qua, còn nét in phẳng thì không
const UNDER_HAT = 182; // chỗ mũ che: đội mũ thì gọt như không có tóc, đầu trần thì khai bare.crown
const PADDED = 160; // độ đục của phần màu loang ra ngoài tóc thật, xem uExact trong shaders.js
function spreadColour(pixels, mask, w, h, inset, real = mask, never = null) {
  const p = pixels.data;
  let core = mask.map((v, i) => v && p[i * 4 + 3] > 128 && !(never?.[i] > 127) ? 1 : 0); // chỗ đã xoá nền giấy không có màu
  for (let i = 0; i < inset; i++) core = step(core, w, h, false);
  const value = new Float32Array(w * h * 3);
  for (let i = 0; i < mask.length; i++) if (core[i]) for (let c = 0; c < 3; c++) value[i * 3 + c] = p[i * 4 + c];
  fillHoles(value, core, w, h);
  for (let i = 0; i < mask.length; i++) { for (let c = 0; c < 3; c++) p[i * 4 + c] = value[i * 3 + c]; p[i * 4 + 3] = real[i] ? 255 : PADDED; }
  const g = sheet(w, h);
  g.putImageData(pixels, 0, 0);
  return g.canvas;
}

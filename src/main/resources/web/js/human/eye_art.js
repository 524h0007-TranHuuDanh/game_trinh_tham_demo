/* Mắt sống trên đầu tranh: tròng đen đảo theo ánh nhìn, mí đi qua nhiều nấc, ba kiểu nhắm, má đỏ và nước mắt.
   Mỗi mắt khai trong headTurn.views[].eyes (toạ độ tờ tranh):
   top: đường mi trên từ trái sang phải, bottom: mí dưới từ trái sang phải, iris: [tâm x, tâm y, bán kính ngang, dọc],
   lash: nét mi trên dày bao nhiêu điểm. Đường nhắm và vùng phải xoá lấy từ views[].blink cùng thứ tự. */
import { mienOf, stroke } from './head_art.js';
import { brush } from './bare_face.js';
import { fine, ramp } from './mouth_shapes.js';
import { boxOf, healed, inside, islands, lightOf, pixelsOf } from './clean_plate.js';

/** Trạng thái một mắt, đổi liền mạch (chỉ làm tròn dưới mức mắt thấy). shut: đường mi lúc nhắm cong ra sao, 1 theo tranh … -0.55 vồng lên cười híp. side: mắt bên trái (0) hay phải (1) màn hình. */
export function eyeState(mien, side = null) {
  const of = (name, rest = 0) => mienOf(mien, name, side, rest);
  const cheek = of('CHEEK'), ring = of('EYE_RING'), tears = of('TEARS'), happy = cheek > 0.25 && of('CORNER_DOWN') < 0.15, tight = tears > 0.3 || ring > 0.35;
  // liếc xuống thì mí trên cụp theo
  let lid = Math.max(0, Math.min(1.25, of('LID', 1) - Math.max(0, -of('GAZE_Y')) * 0.25));
  if (happy) lid *= 1 - ramp(0.42, 0.62, cheek) * (1 - ramp(0.88, 0.98, lid)); // cười híp: mắt cong thành vầng trăng
  lid = lid > 0.97 && lid < 1.05 ? 1 : lid < 0.1 ? 0 : fine(lid, 0.04);
  return {
    lid,
    gx: fine(Math.max(-1, Math.min(1, of('GAZE_X'))), 0.04),
    gy: fine(Math.max(-1, Math.min(1, of('GAZE_Y'))), 0.04),
    pupil: fine(Math.max(0.5, Math.min(1.2, of('PUPIL', 1))), 0.05),
    squeeze: fine(Math.max(0, ring + (happy ? cheek * 0.3 : 0)), 0.06),
    shut: happy ? 'happy' : tight ? 'tight' : 'calm',
    arch: fine(happy ? 1 - 1.55 * ramp(0.35, 0.6, cheek) : 1 - 0.45 * Math.max(ramp(0.15, 0.4, tears), ramp(0.2, 0.45, ring)), 0.1),
    tears: fine(Math.min(1, tears), 1 / 16),
    flush: fine(Math.min(1, of('FLUSH')), 1 / 12),
  };
}

export function eyeKey(s) {
  const moved = s.lid !== 1 || s.gx || s.gy || s.pupil !== 1 || s.squeeze || s.tears || s.flush;
  return moved ? [s.lid, s.gx, s.gy, s.pupil, s.squeeze, s.lid < 1 ? s.arch : 1, s.tears, s.flush].map(v => v.toFixed(2)).join() + (s.lid ? '' : s.shut) : '';
}

/** Độ cao đường gấp khúc tại x (ngoài hai đầu thì lấy đầu mút). */
function at(line, x) {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i];
    if (x <= bx) return ay + (by - ay) * (x - ax) / Math.max(1e-6, bx - ax);
  }
  return line.at(-1)[1];
}

const path = points => { const p = new Path2D(); points.forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); return p; };

/**
 * Vẽ lại con mắt từ các lớp tách rời: da sạch, lòng mắt trong khe mở, hàng mi, một nếp mí. Không lớp nào mang theo mẩu của lớp khác
 * nên mí đi tới đâu cũng chỉ thấy một hàng mi, một nếp mí.
 * eyes, blink đã đổi sang toạ độ tấm đầu; art: tấm mắt mở nguyên bản; g: tấm đang vẽ (đang giống art); states: cùng thứ tự với eyes;
 * creases: { lines, ink } nếp mí khai trong hồ sơ, bỏ trống thì tranh tự có nếp mí và được giữ nguyên.
 */
export function drawEyes(g, art, eyes, blink, states, ink, creases = null) {
  const middle = line => (line[0][0] + line.at(-1)[0]) / 2;
  const own = eyes.map(() => []);
  for (const line of creases?.lines ?? []) own[eyes.reduce((best, e, i) => Math.abs(middle(e.top) - middle(line)) < Math.abs(middle(eyes[best].top) - middle(line)) ? i : best, 0)].push(line);
  const parts = eyes.map((eye, n) => layersOf(art, eye, blink?.[n], own[n], ink));
  for (const { plate } of parts) if (plate) g.drawImage(plate.canvas, plate.left, plate.top); // da của cả hai mắt trước, khỏi đè lên mắt kia
  eyes.forEach((eye, n) => oneEye(g, art, eye, blink?.[n], own[n], creases?.ink, states[n], parts[n]));
}

function oneEye(g, art, { top, bottom, iris }, closed, creases, creaseInk, s, { box, ball, lash, ink }) {
  const shutLine = closed ? archOf(closed.line, s.arch) : bottom, left = top[0][0], right = top.at(-1)[0], wide = right - left;
  // mí trên hạ (hay nhấc) bao nhiêu điểm ở cột x
  const drop = x => (at(shutLine, x) - at(top, x)) * (1 - s.lid), lid = x => at(top, x) + drop(x);
  const middle = drop((left + right) / 2);
  for (const line of creases) brush(g, line.map(([x, y, thick]) => [x, y + middle * (s.lid > 1 ? 1 : 0.3), thick]), creaseInk);
  if (s.lid === 0 && closed) return shutEye(g, closed, s, ink);
  // mí dưới đội lên khi cười hay nheo
  const raise = Math.min(0.4, s.squeeze * 0.35);
  const low = x => Math.max(lid(x), at(bottom, x) - (at(bottom, x) - at(top, x)) * raise * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - left) / wide))));
  const steps = Array.from({ length: Math.ceil(wide / 2) + 1 }, (_, i) => left + wide * i / Math.ceil(wide / 2));
  const moved = s.gx || s.gy || s.pupil !== 1 ? gaze(art, ball, box, { top, bottom, iris }, s) : ball;
  g.save();
  g.clip(path([...steps.map(x => [x, lid(x)]), ...[...steps].reverse().map(x => [x, low(x) - 0.4])]));
  g.drawImage(moved, box.x, box.y);
  const shade = Math.max(0, 1 - s.lid) * 5 + (s.gy < 0 ? 2 : 0);
  if (shade) lidShade(g, steps.map(x => [x, lid(x)]), shade + 2, ink);
  g.restore();
  // mí dưới: một nét mảnh ở giữa, tan trước khi tới hai khoé, để khoé mắt không khép thành hình tam giác
  const under = [0.12, 0.28, 0.44, 0.58, 0.74, 0.88].map(u => left + wide * u);
  g.globalAlpha = 0.55;
  brush(g, under.map((x, i) => [x, low(x), [0.3, 1, 1.4, 1.4, 1, 0.3][i]]), ink);
  g.globalAlpha = 1;
  brush(g, lash.map(([x, y, thick]) => [x, y + drop(Math.max(left, Math.min(right, x))), thick]), ink);
}

const layers = new WeakMap();

/* Tách một con mắt của tranh, mỗi mắt làm một lần: plate da sạch, ball lòng mắt, lash nét mi trên [x, y, dày]. */
function layersOf(art, eye, closed, creases, fallback) {
  if (!layers.has(art)) layers.set(art, new Map());
  const kept = layers.get(art), id = eye.top.flat().join();
  if (kept.has(id)) return kept.get(id);
  const { top, bottom, lash = 6 } = eye, left = top[0][0], right = top.at(-1)[0], above = lash * 1.9;
  const xs = Array.from({ length: 13 }, (_, i) => left - 5 + (right - left + 10) * i / 12);
  const band = [...xs.map(x => [x, at(top, x) - above]), ...[...xs].reverse().map(x => [x, at(bottom, x) + 4.5])];
  const folds = creases.map(line => [...line.map(([x, y]) => [x, y - 3]), ...[...line].reverse().map(([x, y]) => [x, y + 3])]);
  const box = boxOf(art, [...band, ...(closed?.patch ?? []), ...folds.flat()], 9), { x, y, w, h } = box, p = pixelsOf(art, box).data;
  const hole = inside([band, ...(closed ? [closed.patch] : []), ...folds], box), fold = folds.length ? inside(folds, box) : new Uint8Array(w * h);
  // vụn nét nằm lửng quanh mắt cũng xoá
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < dark.length; i++) dark[i] = !hole[i] && p[i * 4 + 3] > 200 && lightOf(p, i * 4) < 150 ? 1 : 0;
  for (const part of islands(dark, w)) if (part.length < 14) for (const i of part) hole[i] = 1;
  const plate = healed(art, box, hole), ink = lashColour(art, eye) ?? fallback;
  const parts = { box, plate, ink, ball: ballOf(art, eye, box), lash: lashOf(p, eye, box, plate, fold, above, ink) };
  kept.set(id, parts);
  return parts;
}

function blank(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/* Lòng mắt: phần giữa hai mí, kéo dài hàng sát mí lên trên và xuống dưới để mí nhấc lên không hở. */
function ballOf(art, eye, { x, y, w, h }) {
  const { top, bottom } = eye;
  const canvas = blank(w, h), g = canvas.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < w; i++) {
    const u = Math.max(top[0][0] + 2, Math.min(top.at(-1)[0] - 2, x + i)), high = Math.ceil(at(top, u) + 2.5), low = Math.max(high + 1, Math.floor(at(bottom, u) - 0.5));
    g.drawImage(art, Math.round(u), high, 1, 1, i, 0, 1, high - y);
    g.drawImage(art, Math.round(u), high, 1, low - high, i, high - y, 1, low - high);
    g.drawImage(art, Math.round(u), low - 1, 1, 1, i, low - y, 1, h - low + y);
  }
  const picture = g.getImageData(0, 0, w, h), p = picture.data, [ix, iy, rx, ry] = eye.iris, rows = new Map(sclera(art, top, bottom, ix, iy, rx * TRAVEL.ring, ry * TRAVEL.ring + 1).map(([v, colour]) => [v, colour.match(/\d+/g).map(Number)]));
  for (let i = 0; i < w * h; i++) { // sợi mi, nét khoé mắt của tranh lẫn vào lòng trắng: mí hạ xuống là chúng nằm lửng, thay bằng màu lòng trắng
    const u = x + i % w, v = y + Math.floor(i / w), white = rows.get(v), k = i * 4;
    if (!white || Math.hypot((u - ix) / rx, (v - iy) / ry) < 1.25 || lightOf(p, k) > 150 && p[k] - p[k + 2] < 32) continue;
    for (let c = 0; c < 3; c++) p[k + c] = white[c];
  }
  g.putImageData(picture, 0, 0);
  return canvas;
}

/* Hàng mi trên: so với da sạch, điểm nào càng gần màu mực thì càng đặc; chỉ lấy nét dính vào đường mi, nếp mí và vụn rời không tính. */
function lashOf(p, { top, lash = 6 }, { x, y, w, h }, plate, fold, above, ink) {
  const skin = plate?.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, colour = ink.match(/^rgb/) ? ink.match(/\d+/g).map(Number) : [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16));
  const dense = new Float32Array(w * h), solid = new Uint8Array(w * h), deep = 0.3 * colour[0] + 0.59 * colour[1] + 0.11 * colour[2], left = top[0][0], right = top.at(-1)[0];
  for (let i = 0; i < dense.length; i++) {
    const u = x + i % w, v = y + Math.floor(i / w), line = at(top, Math.max(left, Math.min(right, u))), k = i * 4;
    const tip = Math.min(1, Math.abs(2 * (u - left) / (right - left) - 1)) ** 4, high = above * (0.55 + 0.45 * tip); // sợi mi chỉ vểnh ở hai đầu, giữa mắt cao hơn nữa là nếp mí của tranh
    if (u < left - 6 || u > right + 6 || v < line - high || v > line + 2 || fold[i] || p[k + 3] < 200) continue;
    const pale = skin?.[k + 3] ? lightOf(skin, k) : 200;
    dense[i] = Math.max(0, Math.min(1, ((pale - lightOf(p, k)) / Math.max(1, pale - deep) - 0.12) / 0.75)) * Math.min(1, line + 2.5 - v);
    solid[i] = dense[i] > 0.3 ? 1 : 0;
  }
  const keep = new Uint8Array(w * h);
  for (const part of islands(solid, w)) if (part.some(i => Math.abs(y + Math.floor(i / w) - at(top, Math.max(left, Math.min(right, x + i % w)))) < 2)) for (const i of part) for (const j of [i, i - 1, i + 1, i - w, i + w]) keep[j] = 1;
  // bề dày của hàng mi ở từng chỗ, đo trên tranh rồi làm mượt: vẽ lại thành một nét cọ liền, phóng to mấy cũng không lởm chởm như mẩu cắt từ tranh
  const thick = u => { let sum = 0, n = 0; for (let i = Math.max(0, Math.round(u - x) - 2); i <= Math.min(w - 1, Math.round(u - x) + 2); i++, n++) for (let v = 0; v < h; v++) if (keep[v * w + i]) sum += dense[v * w + i]; return n ? sum / n : 0; };
  const N = 10, us = Array.from({ length: N + 1 }, (_, i) => left + (right - left) * i / N), raw = us.map(thick);
  const even = raw.map((v, i) => Math.max(1.6, Math.min(lash * 0.8, ((raw[i - 1] ?? v) + 2 * v + (raw[i + 1] ?? v)) / 4)));
  const line = us.map((u, i) => [u, at(top, u) + 0.8 - even[i] / 2, even[i] * (i === 0 || i === N ? 0.6 : 1)]);
  // đuôi mi kéo thêm một đoạn ngắn theo hướng của mí, chỉ ở đầu nào tranh có mi vểnh ra
  const tail = (end, next, side) => thick(end[0] + side * 4) > 0.8 ? [[end[0] + side * 4.5, end[1] + Math.max(-1, Math.min(1.2, (end[1] - next[1]) * 0.5)), 0.4]] : [[end[0] + side * 1.5, end[1], 0.3]];
  return [...tail(line[0], line[1], -1), ...line, ...tail(line[N], line[N - 1], 1)];
}

/* Tròng đen kiểu anime luôn tựa vào mí: dời ngang vừa phải, dời dọc rất ít, không để lộ lòng trắng quanh tròng (nhìn thành trợn mắt).
   ring: lấy rộng ra để giữ viền đậm của tròng. */
const TRAVEL = { side: 0.8, edge: 1.3, up: 0.3, down: 0.26, pupil: 0.3, ring: 1.1 };

/* Tròng đen dời theo ánh nhìn (và co giãn theo con ngươi), phần lộ ra tô màu lòng trắng từng hàng. Trả về tấm lòng mắt mới. */
function gaze(art, ball, box, { top, bottom, iris: [ix, iy, rx, ry] }, s) {
  const canvas = blank(box.w, box.h), g = canvas.getContext('2d', { willReadFrequently: true }), cx = ix - box.x, cy = iy - box.y;
  const left = top[0][0] + rx * TRAVEL.edge - ix, right = top.at(-1)[0] - rx * TRAVEL.edge - ix; // tròng không chui qua khoé mắt, nhất là mắt bên xa ở góc nghiêng
  const dx = Math.max(Math.min(0, left), Math.min(Math.max(0, right), s.gx * rx * TRAVEL.side)), dy = -s.gy * ry * (s.gy < 0 ? TRAVEL.down : TRAVEL.up), k = 1 + (s.pupil - 1) * TRAVEL.pupil, wide = rx * TRAVEL.ring, tall = ry * TRAVEL.ring;
  const oval = (x, y, grow) => { const p = new Path2D(); p.ellipse(x, y, rx * grow, ry * grow, 0, 0, Math.PI * 2); return p; };
  g.drawImage(ball, 0, 0);
  // lòng trắng tô liền một lượt từ khoé này sang khoé kia, không để mảng cũ và mảng mới cạnh nhau
  const rows = sclera(art, top, bottom, ix, iy, wide, tall + 1), white = () => rows.forEach(([y, colour], i) => {
    const from = i ? y - box.y : 0, to = i === rows.length - 1 ? box.h : y - box.y + 1;
    g.fillStyle = colour;
    g.fillRect(0, from, box.w, to - from);
  });
  g.globalAlpha = Math.min(1, Math.hypot(dx, dy) / 2);
  white();
  g.globalAlpha = 1;
  g.save();
  g.clip(oval(cx, cy, TRAVEL.ring + 0.04));
  white();
  g.restore();
  g.clip(oval(cx + dx, cy + dy, k * TRAVEL.ring));
  g.drawImage(ball, cx - wide, cy - tall, wide * 2, tall * 2, cx + dx - wide * k, cy + dy - tall * k, wide * 2 * k, tall * 2 * k);
  return canvas;
}

/* Bóng mi trên đổ xuống mắt, đậm sát mi rồi tan dần trong deep điểm. */
function lidShade(g, top, deep, ink) {
  g.fillStyle = ink;
  for (let x = Math.floor(top[0][0]); x < top.at(-1)[0]; x++) for (let k = 0; k < deep; k++) {
    g.globalAlpha = 0.6 * (1 - k / deep);
    g.fillRect(x, at(top, x) + k, 1, 1);
  }
  g.globalAlpha = 1;
}

/* Màu lòng trắng từng hàng: điểm sáng ít màu nhất nằm ngoài tròng đen; hàng không thấy lòng trắng thì lấy của hàng kế. */
const whites = new WeakMap(); // mỗi con mắt của tranh chỉ dò màu một lần, sau đó liếc đi đâu cũng dùng lại

function sclera(art, ...eye) {
  if (!whites.has(art)) whites.set(art, new Map());
  const kept = whites.get(art), id = eye.flat(2).join();
  if (!kept.has(id)) kept.set(id, findSclera(art, ...eye));
  return kept.get(id);
}

function findSclera(art, top, bottom, cx, cy, rx, ry) {
  const data = art.getContext('2d', { willReadFrequently: true }), rows = [];
  const left = Math.floor(top[0][0]) + 2, right = Math.ceil(top.at(-1)[0]) - 2;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    const found = [];
    for (let x = left; x < right; x++) {
      if (Math.abs(x - cx) < rx || y < at(top, x) + 2 || y > at(bottom, x) - 2) continue;
      const [r, gr, b, a] = data.getImageData(x, y, 1, 1).data;
      if (a > 200 && r + gr + b > 450 && r - b < 45) found.push([r + gr + b, r, gr, b]);
    }
    found.sort((a, b) => b[0] - a[0]);
    const pick = found[found.length >> 1];
    rows.push([y, pick ? pick.slice(1) : null]);
  }
  let last = rows.find(r => r[1])?.[1] ?? [226, 214, 208];
  return rows.map(([y, colour]) => [y, `rgb(${last = colour ?? last})`]);
}

/* Màu mi của chính tranh: điểm tối nhất dọc đường mi trên. */
const lashes = new WeakMap();

function lashColour(art, eye) {
  if (!lashes.has(eye)) lashes.set(eye, darkest(art, eye));
  return lashes.get(eye);
}

function darkest(art, { top, lash = 6 }) {
  const data = art.getContext('2d', { willReadFrequently: true }), found = [];
  for (let x = Math.ceil(top[0][0]) + 2; x < top.at(-1)[0] - 2; x += 2) {
    const column = data.getImageData(x, Math.round(at(top, x)) - lash, 1, lash + 1).data;
    for (let k = 0; k < column.length; k += 4) if (column[k + 3] > 200) found.push([column[k] + column[k + 1] + column[k + 2], column[k], column[k + 1], column[k + 2]]);
  }
  if (!found.length) return null;
  const dark = found.sort((a, b) => a[0] - b[0]).slice(0, Math.max(1, found.length >> 2));
  return `rgb(${[1, 2, 3].map(i => Math.round(dark.reduce((sum, c) => sum + c[i], 0) / dark.length))})`;
}

/* Nét mi nhắm: dày ở giữa, thon hai đầu như nét cọ. */
function brushLine(g, points, width, ink) {
  const thick = points.map(([x, y], i) => [x, y - width * Math.sin(Math.PI * (i + 0.5) / points.length)]);
  g.beginPath();
  g.moveTo(...points[0]);
  for (const [line, i] of [[thick, 1], [[...points].reverse(), 1]]) {
    for (let n = i; n < line.length - 1; n++) g.quadraticCurveTo(...line[n], (line[n][0] + line[n + 1][0]) / 2, (line[n][1] + line[n + 1][1]) / 2);
    g.lineTo(...line.at(-1));
  }
  g.fillStyle = ink;
  g.fill();
  stroke(g, points, width * 0.45, ink);
}

/* Sợi mi ở đuôi mắt. */
function flick(g, [x, y], side, size, ink) {
  stroke(g, [[x, y], [x + side * size, y - size * 0.4]], size * 0.45, ink);
}

/** Đường mi lúc nhắm, bẻ cong quanh dây cung nối hai khoé mắt; mí đang hạ cũng đi về đúng đường này. */
function archOf(line, arch) {
  const [ax, ay] = line[0], [bx, by] = line.at(-1), chord = x => ay + (by - ay) * (x - ax) / (bx - ax || 1);
  return line.map(([x, y]) => [x, chord(x) + (y - chord(x)) * arch]);
}

/* Nhắm hẳn: calm theo đường mi của tranh, happy cong vồng lên, tight nhắm nghiền có thêm vài sợi mi. */
function shutEye(g, { line, width = 3 }, s, ink) {
  const shape = archOf(line, s.arch);
  brushLine(g, shape, width, ink);
  // vài sợi mi ở đuôi mắt; nhắm nghiền thì hai đầu đều nhăn
  const ends = s.shut === 'tight' ? [[shape[0], -1], [shape.at(-1), 1]] : [[shape[0], -1]];
  for (const [[x, y], side] of ends) {
    flick(g, [x, y], side, width, ink);
    stroke(g, [[x - side * width, y + 0.5], [x + side * width * 0.3, y + width * 0.8]], width * 0.4, ink);
  }
}

/** Má đỏ: chỉ nhuộm điểm da, tóc loà xoà qua má giữ nguyên. */
export function drawFlush(g, eyes, states, colour) {
  const tint = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16));
  for (const [n, { iris: [cx, cy, rx, ry], top }] of eyes.entries()) {
    const amount = states[n].flush;
    if (!amount) continue;
    const wide = Math.max(rx * 2.2, (top.at(-1)[0] - top[0][0]) * 0.55), tall = ry * 1.1, my = cy + ry * 2.4;
    const x0 = Math.max(0, Math.floor(cx - wide)), y0 = Math.max(0, Math.floor(my - tall));
    const w = Math.min(g.canvas.width, Math.ceil(cx + wide)) - x0, h = Math.min(g.canvas.height, Math.ceil(my + tall)) - y0;
    if (w < 2 || h < 2) continue;
    const image = g.getImageData(x0, y0, w, h), p = image.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4, u = (x0 + i - cx) / wide, v = (y0 + j - my) / tall, d = u * u + v * v;
      if (d >= 1 || p[k + 3] < 200 || p[k] - p[k + 2] < 16 || p[k] + p[k + 1] + p[k + 2] < 390) continue;
      // nhiều thì thêm mấy vạch xiên như nét vẽ tay
      const hatch = amount > 0.6 && d < 0.5 && ((x0 + i) * 0.8 + (y0 + j) * 0.55) % 9 < 1.6 ? 0.22 : 0;
      const a = Math.min(0.85, (1 - d) * amount * 0.7 + hatch * amount);
      for (let c = 0; c < 3; c++) p[k + c] += (tint[c] - p[k + c]) * a;
    }
    g.putImageData(image, x0, y0);
  }
}

/** Rưng rưng: nước đọng thành ngấn trong khe mắt, dâng dần theo TEARS và loang sáng trên tròng đen; không bao giờ chảy xuống má. */
export function drawTears(g, eyes, blink, states) {
  if (!states.some(s => s.tears)) return;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.lineCap = 'round';
  eyes.forEach(({ top, bottom, iris: [cx, cy, rx, ry] }, n) => {
    const s = states[n];
    if (!s.tears) return;
    const glint = (x, y, r, a = 0.9) => {
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.beginPath();
      g.ellipse(x, y, r * 1.35, r, 0, 0, Math.PI * 2);
      g.fill();
    };
    if (s.lid === 0 && blink?.[n]) { // nhắm: chỉ ướt chân mi
      const line = blink[n].line, left = line[0][0], wide = line.at(-1)[0] - left;
      for (const [u, r] of [[0.3, 0.7], [0.55, 0.9], [0.78, 0.7]]) glint(left + wide * u, at(line, left + wide * u) + 1.6, r * (0.6 + 0.5 * s.tears), 0.75);
      return;
    }
    const left = bottom[0][0], wide = bottom.at(-1)[0] - left, us = Array.from({ length: 13 }, (_, i) => 0.07 + 0.86 * i / 12), deep = ry * (0.1 + 0.16 * s.tears);
    const lid = x => at(top, x) + (at(blink?.[n]?.line ?? bottom, x) - at(top, x)) * (1 - Math.min(1, s.lid));
    const rim = us.map(u => { const x = left + wide * u; return [x, at(bottom, x) - 0.4]; });
    // mặt nước hơi gợn, dày hơn ở hai khoé
    const level = us.map((u, i) => [rim[i][0], Math.max(lid(rim[i][0]) + 1, rim[i][1] - deep * (0.75 + 0.35 * Math.cos(2 * Math.PI * u) + 0.12 * Math.sin(u * 17)))]);
    const water = g.createLinearGradient(0, cy - ry * 0.2, 0, cy + ry);
    water.addColorStop(0, 'rgba(232,242,255,.35)');
    water.addColorStop(1, 'rgba(214,230,250,.8)');
    g.fillStyle = water;
    g.fill(path([...level, ...[...rim].reverse()]));
    g.strokeStyle = `rgba(255,255,255,${0.55 + 0.35 * s.tears})`;
    g.lineWidth = 0.9;
    g.beginPath();
    level.slice(1, -1).forEach(p => g.lineTo(...p));
    g.stroke();
    for (const [u, r] of [[0.16, 0.9], [0.5, 0.7], [0.84, 1.1]]) { const x = left + wide * u; glint(x, at(bottom, x) - deep * 0.45, r * (0.7 + 0.5 * s.tears)); }
    if (s.lid > 0.5) { // ánh nước trên tròng
      glint(cx - rx * 0.38, Math.max(lid(cx) + ry * 0.3, cy - ry * 0.3), 1.1 + s.tears * 0.9);
      glint(cx + rx * 0.35, cy + ry * 0.35, 0.7 + s.tears * 0.7, 0.8);
    }
  });
  g.restore();
}

/** Bóng tóc mái (GLOOM) cho khung cận mặt phẳng; đầu dựng khối thì tự phủ bóng theo độ cúi, xem HeadPainter.gloomOf. */
export function drawGloom(g, eyes, amount) {
  const low = Math.max(...eyes.map(({ iris: [, cy, , ry] }) => cy + ry * 2.1)), high = Math.min(...eyes.map(({ iris: [, cy, , ry] }) => cy - ry * 4));
  const shade = g.createLinearGradient(0, high, 0, low), tone = a => `rgba(44,30,52,${a * amount})`;
  for (const [stop, a] of [[0, 0.78], [0.76, 0.84], [0.9, 0.6], [1, 0]]) shade.addColorStop(stop, tone(a));
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = shade;
  g.fillRect(0, 0, g.canvas.width, low);
  g.restore();
}

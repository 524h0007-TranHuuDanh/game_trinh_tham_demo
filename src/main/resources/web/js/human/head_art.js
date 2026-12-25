/* Đầu lấy từ tranh vẽ tay, dán lên thân 3D và dùng cho cả khung cận mặt. */
import { loadPicture } from '../api.js';
import { faceArt } from './face_art.js';
import { CREASE, bareFace, hairOnly, hatOnly } from './bare_face.js';

/* bareHead: nhân vật không đội mũ, chỗ mũ che trong tranh được vẽ bù bằng tóc (views[].bare.crown).
   Đầu tranh theo góc quay, cắt từ một tờ tranh nhiều góc (headTurn):
   file: ảnh tờ tranh; background: một điểm nền giấy; tol: sai khác màu còn coi là nền;
   views: { yaw: góc đầu (0 chính diện, 90 nghiêng phải, -90 nghiêng trái, 180 sau lưng; dấu là hướng tranh đang quay), cut: đa giác trên tờ tranh, anchor: điểm trùng khớp đầu,
   cm: một điểm ảnh bằng bao nhiêu cm, when: { KÊNH_CƠ: ngưỡng } nếu là nét mặt riêng của góc đó; paint: { skin: điểm lấy màu da, patch: vùng xoá, line: nét vẽ lại } để đổi nét
   (ví dụ ngậm cái miệng tranh vẽ sẵn đang há); dark: { below: y, max: độ sáng } dưới đường y chỉ giữ nét tối (tóc), bỏ áo của tranh; dark.clean: r, bỏ tiếp nét mảnh dưới 2r + 1 điểm và mảng rời khỏi tóc (nét cổ áo); trim: r (đặt chung ở headTurn hoặc riêng từng góc) gọt sợi mảnh hơn 2r + 1 điểm ở mép và đốm rời; solid, solids: đa giác (hoặc danh sách đa giác) giữ nguyên vẹn, không tách nền (dải ruy băng trắng trên tóc cũng phải giữ) (mũ trắng gần màu giấy); holes: số điểm ảnh, mảng giấy kẹt giữa các lọn tóc lớn hơn cỡ này thì xoá;
   blink: [{ patch: đa giác ôm con mắt, line: đường mi lúc nhắm }] để chớp mắt }. Hướng ngược lại lấy tranh lật ngang.
   jaw: { from: [ngang, cao], start, inset, reach, spread } (cm, độ): dọn nét viền hàm cho trùng mép khối, xem tidyJaw ({} là dùng số mặc định, bỏ trống là không dọn).
   ink: màu nét của miệng, mày, mi vẽ thêm. eyes: mắt sống (xem eye_art.js). */
export async function loadHeadTurn({ file, background = [2, 2], tol = 24, fringe = 0, trim = 0, ink, views }, blush, bareHead = false) {
  const image = await loadPicture(file);
  const sheet = document.createElement('canvas');
  sheet.width = image.width;
  sheet.height = image.height;
  const from = sheet.getContext('2d', { willReadFrequently: true });
  from.drawImage(image, 0, 0);
  const paper = from.getImageData(...background, 1, 1).data;
  return Promise.all(views.filter(view => !view.off).map(async given => { // off: giữ tranh trong hồ sơ nhưng không dùng
    const { source, view } = given.plump ? plumped(image, given) : { source: image, view: given };
    const xs = view.cut.map(p => p[0]), ys = view.cut.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.beginPath();
    view.cut.forEach(([px, py]) => g.lineTo(px - x, py - y));
    g.clip();
    g.drawImage(source, -x, -y);
    if (view.paint) repaintPart(g, view.paint, from, x, y);
    const pixels = g.getImageData(0, 0, w, h);
    const shapes = [view.solid, ...(view.solids ?? []), ...(view.blink ?? []).map(eye => eye.patch)].filter(Boolean);
    const solid = shapes.map(shape => mask(g, shape, x, y, w, h)), before = pixels.data.slice();
    clearPaper(pixels.data, w, h, paper, tol);
    if (view.holes) dropHoles(pixels.data, w, h, paper, tol, view.holes);
    if (fringe) dropFringe(pixels.data, w, h, paper, fringe);
    for (const keep of solid) for (let i = 3; i < before.length; i += 4) if (keep[i]) pixels.data[i] = before[i];
    if (view.dark) keepDark(pixels.data, w, h, view.dark.below - y, view.dark.max, view.dark.skip?.map(v => v - x), view.dark.fill, view.dark.within?.map(shape => mask(g, shape, x, y, w, h)));
    if (view.dark?.clean) keepLocks(pixels.data, w, h, view.dark.below - y, view.dark.clean);
    if (view.trim ?? trim) trimEdge(pixels.data, w, h, view.trim ?? trim);
    // vùng giữ nguyên vẹn (mũ, ruy băng) không bị luật "chỉ giữ nét tối" xoá lại
    if (view.dark || (view.trim ?? trim)) for (const keep of solid) for (let i = 3; i < before.length; i += 4) if (keep[i]) pixels.data[i] = before[i];
    if (view.jaw) tidyJaw(pixels.data, w, h, view.anchor[0] - x, view.anchor[1] - y, view.cm, view.jaw);
    dropSpecks(pixels.data, w, h, 80);
    g.putImageData(pixels, 0, 0);
    const shut = view.blink && closeEyes(canvas, view.blink, x, y, ink);
    const bare = view.bare && await undress(source, view, x, y, w, h, { ink, blush, whole: canvas, retouch: view.paint && (c => repaintPart(c, view.paint, from, x, y)) }), hair = bare && hairOnly(canvas, view.bare, x, y, w, h, bareHead), hat = !(bareHead && view.bare.crown) && view.bare?.hat && hatOnly(canvas, view.bare, x, y, w, h);
    return { bare, hat: !hat ? null : { ...hat, bitmap: await createImageBitmap(hat.canvas) }, hair: hair && { ...hair, bitmap: await createImageBitmap(hair.canvas) }, yaw: view.yaw, when: view.when, open: canvas, lids: shut, face: faceArt(view, x, y, { ink, blush }), living: !!view.eyes, width: w, height: h,
      place: { anchor: [view.anchor[0] - x, view.anchor[1] - y], cm: view.cm },
      bitmap: await createImageBitmap(canvas, { premultiplyAlpha: 'premultiply' }),
      shut: shut && await createImageBitmap(shut, { premultiplyAlpha: 'premultiply' }) };
  }));
}

/* Nới phính (plump: [{ at, r, push }], toạ độ tờ tranh): đẩy tranh quanh điểm at đi push điểm ảnh, tan dần trong bán kính r, nên nét hàm
   tròn ra mà vẫn là nét vẽ gốc. Đường cắt và vùng mặt dời theo cùng phép đẩy. push nên nhỏ hơn r/3 để tranh không gấp nếp. */
function plumped(image, view) {
  const shift = (x, y) => view.plump.reduce(([dx, dy], { at, r, push }) => {
    const k = Math.max(0, 1 - ((x - at[0]) ** 2 + (y - at[1]) ** 2) / (r * r)) ** 2;
    return [dx + push[0] * k, dy + push[1] * k];
  }, [0, 0]);
  const source = document.createElement('canvas');
  source.width = image.width;
  source.height = image.height;
  const g = source.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  const old = g.getImageData(0, 0, image.width, image.height).data, pixels = g.getImageData(0, 0, image.width, image.height), p = pixels.data, W = image.width;
  for (const { at, r, push } of view.plump) {
    const reach = r + Math.hypot(...push);
    for (let y = Math.max(0, Math.floor(at[1] - reach)); y < Math.min(image.height - 1, at[1] + reach); y++) for (let x = Math.max(0, Math.floor(at[0] - reach)); x < Math.min(W - 1, at[0] + reach); x++) {
      let u = x, v = y; // tìm điểm gốc đã bị đẩy tới (x, y)
      for (let i = 0; i < 4; i++) { const [dx, dy] = shift(u, v); u = x - dx; v = y - dy; }
      const a = Math.max(0, Math.min(W - 2, Math.floor(u))), b = Math.max(0, Math.min(image.height - 2, Math.floor(v))), s = u - a, t = v - b, k = (b * W + a) * 4;
      for (let c = 0; c < 4; c++) p[(y * W + x) * 4 + c] = (old[k + c] * (1 - s) + old[k + 4 + c] * s) * (1 - t) + (old[k + W * 4 + c] * (1 - s) + old[k + W * 4 + 4 + c] * s) * t;
    }
  }
  g.putImageData(pixels, 0, 0);
  // chia nhỏ cạnh trước khi đẩy, không thì cạnh dài vẫn thẳng và cắt mất phần vừa phính
  const move = shape => shape.flatMap(([x0, y0], i) => {
    const [x1, y1] = shape[(i + 1) % shape.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5));
    return Array.from({ length: n }, (_, k) => { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, [dx, dy] = shift(x, y); return [x + dx, y + dy]; });
  });
  const bare = view.bare?.skin ? { ...view.bare, skin: move(view.bare.skin) } : view.bare;
  return { source, view: { ...view, cut: move(view.cut).map(([x, y]) => [Math.round(x), Math.round(y)]), bare } };
}

/* Bản mặt không tóc của một góc: cùng khung, cùng cách nhắm mắt và nét mặt với tấm có tóc. */
async function undress(image, view, x, y, w, h, { ink, blush, ...source }) {
  // cả vùng mắt giữ lại từ tranh là vùng phải xoá khi nhắm, không thì còn vụn lông mi
  const blink = view.blink?.map((eye, i) => ({ ...eye, patch: view.bare.keep?.[i] ?? eye.patch })), own = { ...view, blink, creases: { lines: view.bare.lines ?? [], ink: view.bare.lineInk ?? CREASE } };
  const { canvas, tone } = bareFace(image, view.bare, x, y, w, h, { ...source, eyes: view.eyes?.map(e => [...e.top, ...[...e.bottom].reverse()]) }), seen = !!view.bare.skin?.length;
  const shut = seen && blink ? closeEyes(canvas, blink, x, y, ink) : null, brows = view.bare.brows;
  const pack = c => createImageBitmap(c, { premultiplyAlpha: 'premultiply' });
  return { open: canvas, lids: shut, tone, face: seen ? faceArt(brows ? { ...own, face: { ...view.face, brows } } : own, x, y, { ink, blush }) : null,
    bitmap: await pack(canvas), shut: shut && await pack(shut) };
}

/* Gần màu giấy: lệch không quá tol và không ấm hơn giấy rõ rệt (da sáng rất gần màu giấy, chỉ khác ở độ ấm). */
const likePaper = (p, k, paper, tol) => Math.hypot(p[k] - paper[0], p[k + 1] - paper[1], p[k + 2] - paper[2]) <= tol
  && p[k] - p[k + 2] - (paper[0] - paper[2]) < 13;

/* Loang từ ngoài vào: chỉ xoá nền giấy thông ra mép, vùng màu giống giấy nằm trong nét viền (cổ áo, tròng trắng) còn nguyên. */
function clearPaper(p, w, h, paper, tol) {
  const seen = new Uint8Array(w * h), queue = [];
  const visit = i => {
    if (seen[i]) return;
    const k = i * 4;
    if (p[k + 3] > 8 && !likePaper(p, k, paper, tol)) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (queue.length) {
    const i = queue.pop(), x = i % w;
    p[i * 4 + 3] = 0;
    if (x > 0) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
}

/* Mảng màu giấy bị nét tóc vây kín: loang từ ngoài không tới được nên tìm theo cỡ mảng (tròng trắng của mắt nhỏ hơn ngưỡng nên còn). */
function dropHoles(p, w, h, paper, tol, least) {
  const like = i => p[i * 4 + 3] > 0 && likePaper(p, i * 4, paper, tol);
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !like(start)) continue;
    const blob = [start];
    seen[start] = 1;
    for (let n = 0; n < blob.length; n++) {
      const i = blob[n], x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !seen[j] && like(j)) { seen[j] = 1; blob.push(j); }
      }
    }
    if (blob.length >= least) for (const i of blob) p[i * 4 + 3] = 0;
  }
}

/* Viền nhạt quanh lọn tóc là giấy pha vào nét: gọt vài lớp điểm ảnh sát chỗ trong suốt còn gần màu giấy (sai khác dưới near). */
function dropFringe(p, w, h, paper, near, layers = 3) {
  for (let n = 0; n < layers; n++) {
    const gone = [];
    for (let i = w; i < w * (h - 1); i++) {
      const k = i * 4;
      if (!p[k + 3] || !likePaper(p, k, paper, near)) continue;
      if (!p[k - 1] || !p[k + 7] || !p[(i - w) * 4 + 3] || !p[(i + w) * 4 + 3]) gone.push(k + 3);
    }
    for (const k of gone) p[k] = 0;
  }
}

/* Bỏ các đốm giấy còn sót: mảng liền nhau nhỏ hơn least điểm ảnh. */
function dropSpecks(p, w, h, least) {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || p[start * 4 + 3] === 0) continue;
    const blob = [start];
    seen[start] = 1;
    for (let n = 0; n < blob.length; n++) {
      const i = blob[n], x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < w * h && !seen[j] && p[j * 4 + 3] > 0) { seen[j] = 1; blob.push(j); }
      }
    }
    if (blob.length < least) for (const i of blob) p[i * 4 + 3] = 0;
  }
}

/**
 * Dọn đáy cằm để cúi, ngửa hay há miệng vẫn chỉ có một nét viền: từ điểm from (cm, hệ đầu) bắn tia xuống dưới trong góc ±spread độ, qua khỏi start cm thì gặp chỗ hết da là nét viền.
 * Tô da đè lên nét và reach cm bên ngoài, để lượt mực tự kẻ đúng mép khối. Hai bên hàm sau lưng là tóc, lượt mực không kẻ, nên giữ nét của tranh.
 */
function tidyJaw(p, w, h, ax, ay, cm, { from = [0, 4.6], start = 3, inset = 0.25, reach = 1.1, spread = 24 }) {
  const skin = k => p[k + 3] > 127 && 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2] > 150 && p[k] - p[k + 2] > 18;
  const cx = ax + from[0] / cm, cy = ay - from[1] / cm, painted = new Map();
  for (let a = -spread; a <= spread; a += 0.15) {
    const dx = Math.sin(a * Math.PI / 180), dy = Math.cos(a * Math.PI / 180);
    const at = r => {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r);
      return x < 0 || y < 0 || x >= w || y >= h ? -1 : (y * w + x) * 4;
    };
    let r = start / cm;
    if (at(r) < 0 || !skin(at(r))) continue; // tia vướng lọn tóc trước mặt: để nguyên
    while (at(r) >= 0 && skin(at(r))) r++;
    const inner = Math.max(start / cm, r - inset / cm), tone = p.slice(at(inner), at(inner) + 3);
    for (let k = inner; k < r + reach / cm; k++) if (at(k) >= 0) painted.set(at(k), tone);
  }
  for (const [k, tone] of painted) { p.set(tone, k); p[k + 3] = 255; }
}

/* Kênh alpha của một đa giác (toạ độ tờ tranh) trên tấm đã cắt. */
function mask(g, points, x, y, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const m = canvas.getContext('2d', { willReadFrequently: true });
  m.beginPath();
  points.forEach(([px, py]) => m.lineTo(px - x, py - y));
  m.fill();
  return m.getImageData(0, 0, w, h).data;
}

/* Bản nhắm mắt: lấp con mắt bằng da quanh nó rồi kẻ một đường mi. */
function closeEyes(open, eyes, x, y, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = open.width;
  canvas.height = open.height;
  const g = canvas.getContext('2d', { willReadFrequently: true }), local = points => points.map(([px, py]) => [px - x, py - y]);
  g.drawImage(open, 0, 0);
  for (const { patch } of eyes) healSkin(g, local(patch), 170);
  for (const { line, width = 3 } of eyes) stroke(g, local(line), width, ink);
  return canvas;
}

/**
 * Xoá nét vẽ trong một đa giác bằng da quanh nó: màu loang từ mép vào (nghiệm phương trình Laplace), nên bóng da hai bên nối liền, không thành mảng.
 * Điểm mép không phải da (tóc, nét mực) thì bỏ qua.
 */
export function healSkin(g, points, bright = 140) {
  const pad = 5, xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const left = Math.max(0, Math.floor(Math.min(...xs)) - pad), top = Math.max(0, Math.floor(Math.min(...ys)) - pad);
  const w = Math.min(g.canvas.width, Math.ceil(Math.max(...xs)) + pad) - left, h = Math.min(g.canvas.height, Math.ceil(Math.max(...ys)) + pad) - top;
  if (w < 3 || h < 3) return;
  const image = g.getImageData(left, top, w, h), p = image.data, inside = mask(g, points, left, top, w, h);
  const HOLE = 0, SKIN = 1, OTHER = 2, kind = new Uint8Array(w * h), value = new Float32Array(w * h * 3), mean = [0, 0, 0];
  let known = 0;
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, light = 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2];
    kind[i] = inside[k + 3] > 100 ? HOLE : p[k + 3] > 200 && light > bright && p[k] - p[k + 2] > 18 ? SKIN : OTHER;
    if (kind[i] === SKIN) { known++; for (let c = 0; c < 3; c++) mean[c] += value[i * 3 + c] = p[k + c]; }
  }
  if (!known) return;
  for (let i = 0; i < w * h; i++) if (kind[i] === HOLE) for (let c = 0; c < 3; c++) value[i * 3 + c] = mean[c] / known;
  for (let round = 0; round < 160; round++) {
    for (let i = 0; i < w * h; i++) {
      if (kind[i] !== HOLE) continue;
      const near = [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter(n => n >= 0 && n < w * h && kind[n] !== OTHER);
      if (near.length) for (let c = 0; c < 3; c++) value[i * 3 + c] = near.reduce((sum, n) => sum + value[n * 3 + c], 0) / near.length;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (kind[i] !== HOLE) continue;
    for (let c = 0; c < 3; c++) p[i * 4 + c] = value[i * 3 + c];
    p[i * 4 + 3] = 255;
  }
  g.putImageData(image, left, top);
}

const healed = new WeakMap();

/** Như healSkin nhưng lấy da từ tấm gốc source và nhớ lại: cùng một vùng chỉ phải tính một lần, sau đó chỉ việc dán. */
export function patchSkin(g, source, points, bright = 140) {
  let kept = healed.get(source);
  if (!kept) healed.set(source, kept = new Map());
  const id = bright + ':' + points.flat().map(Math.round).join();
  let layer = kept.get(id);
  if (layer === undefined) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]), pad = 6;
    const left = Math.max(0, Math.floor(Math.min(...xs)) - pad), top = Math.max(0, Math.floor(Math.min(...ys)) - pad);
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(source.width, Math.ceil(Math.max(...xs)) + pad) - left;
    canvas.height = Math.min(source.height, Math.ceil(Math.max(...ys)) + pad) - top;
    layer = null;
    if (canvas.width > 2 && canvas.height > 2) {
      const c = canvas.getContext('2d', { willReadFrequently: true }), local = points.map(([x, y]) => [x - left, y - top]);
      c.drawImage(source, -left, -top);
      healSkin(c, local, bright);
      // chỉ giữ đúng phần đã vẽ bù
      const image = c.getImageData(0, 0, canvas.width, canvas.height), inside = mask(c, local, 0, 0, canvas.width, canvas.height);
      for (let k = 3; k < inside.length; k += 4) if (inside[k] <= 100) image.data[k] = 0;
      c.putImageData(image, 0, 0);
      layer = { canvas, left, top };
    }
    if (kept.size > 80) kept.delete(kept.keys().next().value);
    kept.set(id, layer);
  }
  if (layer) g.drawImage(layer.canvas, layer.left, layer.top);
}

export function stroke(g, points, width, ink = '#4a2a28') {
  curve(g, points);
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
}

/* Đường cong trơn đi qua gần các điểm. */
export function curve(g, points) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    g.quadraticCurveTo(...points[i], (points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2);
  }
  g.lineTo(...points.at(-1));
}

function repaintPart(g, { skin, colour, patch, line, ink = '#4a2a28', width = 2.4 }, from, x, y) {
  const trace = points => {
    g.beginPath();
    points.forEach(([px, py]) => g.lineTo(px - x, py - y));
  };
  trace(patch);
  g.fillStyle = g.strokeStyle = colour ?? `rgb(${from.getImageData(...skin, 1, 1).data.slice(0, 3).join(',')})`;
  g.lineWidth = 2;
  g.shadowColor = g.fillStyle; /* mép loang dần vào da xung quanh */
  g.shadowBlur = 5;
  g.fill();
  g.stroke();
  g.shadowBlur = 0;
  curve(g, line.map(([px, py]) => [px - x, py - y]));
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
}

/* fill: [r,g,b,a] — chỗ sáng ngoài dải skip được tô màu tóc thay vì để trống (tóc dài che kín sau cổ). skip: dải cột (cổ) dưới cằm xoá sạch, kể cả nét tối của cổ áo vẽ sẵn, chỉ để lại cổ áo và cổ dựng 3D. within: danh sách vùng áp dụng (tóc gáy, tóc mai), ngoài vùng thì giữ nguyên tranh. */
function keepDark(p, w, h, below, max, skip, fill, within) {
  for (let i = Math.max(0, below) * w; i < w * h; i++) {
    const col = i % w;
    if (within && !within.some(shape => shape[i * 4 + 3])) continue;
    if (skip && col >= skip[0] && col <= skip[1]) { p[i * 4 + 3] = 0; continue; }
    if (0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2] <= max) continue;
    if (fill && p[i * 4 + 3]) p.set(fill, i * 4); else p[i * 4 + 3] = 0;
  }
}


/* Mở hình thái (co r rồi giãn r) từ hàng top trở xuống: 1 là điểm thuộc mảng dày hơn 2r + 1 điểm, sợi mảnh và vụn thành 0. */
function thickParts(p, w, h, top, r) {
  const solid = new Uint8Array(w * h), core = new Uint8Array(w * h), wide = new Uint8Array(w * h);
  for (let i = top * w; i < w * h; i++) solid[i] = p[i * 4 + 3] > 127 ? 1 : 0;
  const reach = r * r + r; // khung tròn: đuôi lọn gọt xong vẫn tròn, không thành đầu vuông
  const near = (from, want, i) => { // trong đĩa bán kính r có điểm nào bằng want không; ra ngoài tranh thì bỏ qua
    const col = i % w, row = (i - col) / w;
    for (let y = Math.max(top, row - r); y <= Math.min(h - 1, row + r); y++) {
      for (let x = Math.max(0, col - r); x <= Math.min(w - 1, col + r); x++) if ((x - col) ** 2 + (y - row) ** 2 <= reach && from[y * w + x] === want) return true;
    }
    return false;
  };
  for (let i = top * w; i < w * h; i++) core[i] = near(solid, 0, i) ? 0 : 1;
  for (let i = top * w; i < w * h; i++) wide[i] = solid[i] && near(core, 1, i) ? 1 : 0;
  return wide;
}

/* Loang trên các điểm bằng 1, đánh dấu 2; trả về những điểm đã loang tới. */
function spread(wide, w, seeds) {
  const found = [];
  for (const seed of seeds) if (wide[seed] === 1) { wide[seed] = 2; found.push(seed); }
  for (let n = 0; n < found.length; n++) {
    const i = found[n], col = i % w;
    for (const j of [col > 0 ? i - 1 : -1, col < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && wide[j] === 1) { wide[j] = 2; found.push(j); }
  }
  return found;
}

/** Dưới đường below chỉ giữ mảng dày hơn 2r + 1 điểm và nối liền với phần tóc phía trên: nét cổ áo, vụn tranh rơi ra, lọn tóc còn nguyên. */
function keepLocks(p, w, h, below, r) {
  const wide = thickParts(p, w, h, Math.max(0, below - r - 1), r);
  spread(wide, w, Array.from({ length: w }, (_, x) => below * w + x));
  for (let i = below * w; i < w * h; i++) if (wide[i] !== 2) p[i * 4 + 3] = 0;
}

/** Gọt viền cả tấm đầu: bỏ sợi mảnh tua ra ở mép, rồi chỉ giữ mảng lớn nhất (đốm rời mất hết). */
function trimEdge(p, w, h, r) {
  const wide = thickParts(p, w, h, 0, r);
  let largest = [];
  for (let i = 0; i < w * h; i++) {
    if (wide[i] !== 1) continue;
    const part = spread(wide, w, [i]);
    if (part.length > largest.length) largest = part;
  }
  const keep = new Uint8Array(w * h);
  for (const i of largest) keep[i] = 1;
  for (let i = 0; i < w * h; i++) if (!keep[i]) p[i * 4 + 3] = 0;
}

/* Số thứ tự cơ trong mảng nét mặt, khớp HumanWriter. */
export const MIEN = { LID: 0, JAW: 1, INNER_BROW: 2, OUTER_BROW: 3, LOWER_BROW: 4, FROWN: 5, CHEEK: 6, CORNER_DOWN: 7, STRETCH: 8, PUCKER: 9, GAZE_X: 10, GAZE_Y: 11, FLUSH: 12, TEARS: 13, UPPER_LIP: 14, DROOP_BROW: 15, PUPIL: 16, EYE_RING: 17,
  LOWER_LIP: 18, CHIN: 19, PUFF: 20, TEETH: 21, NOSTRIL: 22, SKEW: 23, GLOOM: 24 };
const COUNT = Object.keys(MIEN).length;

/** Mức co của một cơ. Mảng mien gồm ba khúc: trung bình hai bên, bên trái màn hình (side 0), bên phải (side 1). */
export const mienOf = (mien, name, side = null, rest = 0) => {
  const at = MIEN[name], own = side === null ? undefined : mien?.[COUNT * (side + 1) + at];
  return own ?? mien?.[at] ?? rest;
};

/** Nét mặt soi gương, cho tranh góc chéo đang được lật. */
export function flipMien(mien) {
  if (!mien) return mien;
  const out = mien.length >= COUNT * 3 ? [...mien.slice(0, COUNT), ...mien.slice(COUNT * 2, COUNT * 3), ...mien.slice(COUNT, COUNT * 2)] : [...mien];
  for (let at = 0; at < out.length; at += COUNT) for (const name of ['GAZE_X', 'SKEW']) out[at + MIEN[name]] = -(out[at + MIEN[name]] ?? 0);
  return out;
}

/** Tranh hợp góc đầu nhất (giữ tranh đang dùng thêm vài độ cho khỏi nhấp nháy), rồi mới xét nét mặt riêng. held: góc đang giữ. */
export function pickView(views, yaw, held, mien) {
  const angle = Math.abs(yaw), base = views.filter(v => !v.when), of = v => Math.abs(v.yaw);
  let best = base.find(v => of(v) === held) ?? base[0], low = Math.abs(angle - of(best)) - 4;
  for (const v of base) {
    if (Math.abs(angle - of(v)) < low) [best, low] = [v, Math.abs(angle - of(v))];
  }
  return views.find(v => v.when && of(v) === of(best) && mien
    && Object.entries(v.when).every(([channel, over]) => mien[MIEN[channel]] > over)) ?? best;
}

/** Đang chớp mắt thì lấy tấm nhắm. */
export const shutNow = (view, mien) => !!view.shut && (mien?.[MIEN.LID] ?? 1) < 0.45;

export function headQuad({ anchor: [ax, ay], cm }, width, height, flip) {
  return { u: flip ? 1 : 0, v: 0, uw: flip ? -1 : 1, vh: 1,
    x: -(flip ? width - ax : ax) * cm, y: -ay * cm, w: width * cm, h: height * cm };
}

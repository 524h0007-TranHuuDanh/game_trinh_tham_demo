/*
 * Da sạch: xoá hẳn một nét của tranh (con mắt, cái miệng) thành da trơn, để nét mới vẽ lên không còn gì nằm bên dưới.
 * Mỗi mảng là { canvas, left, top }, chỉ có hình ở đúng chỗ đã xoá.
 */
import { cover, fillHoles } from './bare_face.js';

const read = canvas => canvas.getContext('2d', { willReadFrequently: true });
export const lightOf = (p, k) => 0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2];

/** Khung bao các điểm, nới pad và cắt theo tấm tranh. */
export function boxOf(base, points, pad) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.max(0, Math.floor(Math.min(...xs) - pad)), y = Math.max(0, Math.floor(Math.min(...ys) - pad));
  return { x, y, w: Math.min(base.width, Math.ceil(Math.max(...xs) + pad)) - x, h: Math.min(base.height, Math.ceil(Math.max(...ys) + pad)) - y };
}

export const pixelsOf = (base, { x, y, w, h }) => read(base).getImageData(x, y, w, h);

/** Nở vùng ra một điểm, near lượt. */
export function swell(mask, w, h, near) {
  let now = mask;
  for (let n = 0; n < near; n++) {
    const old = now;
    now = old.slice();
    for (let i = 0; i < old.length; i++) if (old[i]) for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < old.length) now[j] = 1;
  }
  return now;
}

/** Các mảng liền nhau trong mask, mỗi mảng là danh sách chỉ số điểm. */
export function islands(mask, w) {
  const seen = new Uint8Array(mask.length), found = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    const part = [start];
    seen[start] = 1;
    for (let n = 0; n < part.length; n++) {
      const i = part[n], x = i % w;
      for (const dy of [-w, 0, w]) for (const dx of [-1, 0, 1]) {
        const j = i + dy + dx;
        if (j >= 0 && j < mask.length && x + dx >= 0 && x + dx < w && mask[j] && !seen[j]) { seen[j] = 1; part.push(j); }
      }
    }
    found.push(part);
  }
  return found;
}

/** Vẽ da vào vùng hole của khung box; màu loang từ da thật quanh đó. Chỗ tranh trong suốt giữ nguyên, nên viền mặt không phình ra. */
export function healed(base, box, hole, bright = 165) {
  const { w, h } = box, image = pixelsOf(base, box), p = image.data, halo = swell(hole, w, h, 2), known = new Uint8Array(w * h), value = new Float32Array(w * h * 3);
  let count = 0;
  for (let i = 0; i < known.length; i++) {
    const k = i * 4;
    if (halo[i] || p[k + 3] < 200 || lightOf(p, k) < bright || p[k] - p[k + 2] < 18) continue;
    known[i] = 1;
    count++;
    for (let c = 0; c < 3; c++) value[i * 3 + c] = p[k + c];
  }
  if (!count) return null;
  fillHoles(value, known, w, h);
  for (let i = 0; i < known.length; i++) {
    const k = i * 4, near = halo[i] && !hole[i] && known.length ? 0.5 : 1; // mép tan vào tranh
    if (!halo[i] || p[k + 3] < 128) { p[k + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) p[k + c] = value[i * 3 + c];
    p[k + 3] = near * 255;
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d', { willReadFrequently: true }).putImageData(image, 0, 0);
  return { canvas, left: box.x, top: box.y };
}

/** Vùng nằm trong các đa giác, 0 hoặc 1. */
export const inside = (shapes, { x, y, w, h }) => Uint8Array.from(cover(shapes, x, y, w, h), v => v > 100 ? 1 : 0);

const mouths = new WeakMap();

/** Da sạch chỗ cái miệng: tìm trọn nét miệng của tranh (kể cả miệng vẽ sẵn đang há to), chứ không đoán bằng một hình bầu dục. Nét chạm ra ngoài tầm (viền cằm, mũi) thì để yên. */
export function withoutMouth(base, { at: [cx, cy], half, tilt = 0, side = 0 }) {
  if (mouths.has(base)) return mouths.get(base);
  const reach = half * 2.1, tall = Math.max(half * 1.7, 14), box = boxOf(base, [[cx - reach, cy - tall * 0.7], [cx + reach, cy + tall]], 8), { x, y, w, h } = box, p = pixelsOf(base, box).data;
  const slope = Math.atan2(tilt, half), cs = Math.cos(slope), sn = Math.sin(slope), hole = new Uint8Array(w * h), ink = new Uint8Array(w * h), far = new Uint8Array(w * h);
  const light = [];
  for (let i = 0; i < hole.length; i++) if (p[i * 4 + 3] > 200) light.push(lightOf(p, i * 4));
  const skin = light.sort((a, b) => a - b)[Math.floor(light.length * 0.6)] ?? 200;
  for (let i = 0; i < hole.length; i++) {
    const dx = x + i % w - cx, dy = y + Math.floor(i / w) - cy, u = dx * cs + dy * sn, v = dy * cs - dx * sn, k = i * 4;
    far[i] = (u / reach) ** 2 + (v / (v < 0 ? tall * 0.7 : tall)) ** 2 > 1 ? 1 : 0;
    ink[i] = !far[i] && (p[k + 3] < 200 || lightOf(p, k) < skin - 16 || p[k] - p[k + 1] > 62) ? 1 : 0;
    // chỗ miệng khai trong hồ sơ luôn xoá
    if (((u + side * 2) / (half * (side ? 1 : 1.15))) ** 2 + (v / Math.max(6, half * 0.4)) ** 2 < 1) hole[i] = 1;
  }
  const edge = swell(far, w, h, 1);
  for (const part of islands(ink, w)) if (!part.some(i => edge[i])) for (const i of part) hole[i] = 1;
  const layer = healed(base, box, hole);
  mouths.set(base, layer);
  return layer;
}

/**
 * Cơ mặt trên lưới ma-nơ-canh: cùng các mức co (mien) đang đổi nét tranh, nhưng ở đây kéo thẳng da 3D.
 * Hồ sơ khai ở face.muscles = { KÊNH: [{
 *   at: tên mốc trong headMesh.skull.landmarks hoặc [x, y] trên lưới gốc (cm, gốc ở cằm), shift: dời tâm [x, y],
 *   reach: [ngang, dọc] tầm kéo, move: [x, y, z] quãng đi khi co hết cỡ (x dương là ra phía tai),
 *   toward: tên mốc đi tới (thay cho move; đo trên mặt đã nắn), by: đi bao nhiêu phần quãng đó,
 *   over | under: chỉ kéo phần da trên | dưới độ cao này (khe môi, khe mi),
 *   ball: true thì chỉ kéo nhãn cầu (lùi vào khi nhắm mắt) }] }
 * Kênh là tên trong MIEN; SHUT là mức nhắm mắt. Mốc lệch trục giữa tự có ở cả hai bên, mỗi bên co theo mức riêng.
 *
 * Mọi số đều đo trên lưới gốc. Khuôn mặt bị nắn (béo, gầy, mắt to...) thì quãng kéo giãn và xoay đúng như miếng da ở chỗ đó,
 * nên nhân vật mới chỉ cần kế thừa ma-nơ-canh là dùng được mọi biểu cảm.
 */
import { MIEN, mienOf } from './head_art.js';
import { landmarkWarp } from './head_model.js';

/** Khớp với cỡ mảng uKeoO, uKeoDi trong BODY_VS. */
const MAX_PULLS = 64;
/** Mép quy ước cho nhãn cầu, bộ đổ màu hiểu mọi mép trên 900 là vậy. */
const BALL = 999;
/** Bước đo độ giãn của da (cm). */
const PROBE = 0.6;

/** Đổi một quãng đi tại điểm spot của lưới gốc sang quãng đi tương ứng trên mặt đã nắn. */
export function skinStretch(landmarks) {
  const warp = landmarkWarp(landmarks), marks = Object.values(landmarks ?? {}).map(m => m.from).filter(p => p[2] > 2);
  if (!warp) return (spot, move) => move;
  return ([x, y], move) => {
    // mặt da ở đó nhô ra bao nhiêu: lấy theo các mốc gần nhất
    let sum = 0, depth = 0;
    for (const [mx, my, mz] of marks) { const k = 1 / (0.05 + (Math.abs(x) - mx) ** 2 + (y - my) ** 2) ** 2; sum += k; depth += k * mz; }
    const at = [x, y, depth / sum], out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const a = [...at], b = [...at];
      a[k] -= PROBE; b[k] += PROBE;
      const from = warp(a), to = warp(b);
      for (let i = 0; i < 3; i++) out[i] += move[k] * (to[i] - from[i]) / (2 * PROBE);
    }
    return out;
  };
}

/** Viền mi trên của mặt trơn: đường cong qua hai khoé mắt và giữa mi, trên lưới gốc. face.lash là độ dày (cm). */
export function lashLine({ face, headMesh }) {
  const marks = headMesh?.skull?.landmarks ?? {}, points = ['khoé mắt trong', 'mi trên', 'khoé mắt ngoài'].map(name => marks[name]?.from);
  if (!face?.lash || points.some(p => !p)) return { curve: [0, 0, 0, 0], span: [0, 0] };
  const [[x0, y0], [x1, y1], [x2, y2]] = points;
  const a = ((y2 - y0) / (x2 - x0) - (y1 - y0) / (x1 - x0)) / (x2 - x1), b = (y1 - y0) / (x1 - x0) - a * (x0 + x1);
  return { curve: [a, b, y0 - a * x0 * x0 - b * x0, face.lash], span: [x0, x2] };
}

export function compileMuscles({ face, headMesh }) {
  const marks = headMesh?.skull?.landmarks ?? {}, stretch = skinStretch(headMesh?.skull?.landmarks);
  // khai sai một mốc hay kênh thì chỉ bỏ cơ đó, nhân vật vẫn hiện
  const known = (channel, { at, toward }) => {
    const bad = [channel !== 'SHUT' && !(channel in MIEN) && channel, ...[at, toward].filter(name => typeof name === 'string' && !marks[name])].filter(Boolean);
    if (bad.length) console.error('face.muscles: không có ' + bad.join(', '));
    return !bad.length;
  };
  return Object.entries(face?.muscles ?? {}).flatMap(([channel, pulls]) => pulls.filter(pull => known(channel, pull))
    .flatMap(({ at, shift = [0, 0], reach, move, toward, by = 1, over, under, ball }) => {
      const base = Array.isArray(at) ? at : marks[at].from, x = base[0] + shift[0], y = base[1] + shift[1];
      const way = toward ? marks[toward].to.map((v, i) => (v - marks[at].to[i]) * by) : stretch([x, y], move);
      const edge = ball ? BALL : over ?? (under === undefined ? 0 : -under);
      if (x === 0) return [{ channel, side: null, spot: [0, y, ...reach], way, edge }];
      // bên 0 là phía -x (bên trái màn hình), bên 1 là phía +x
      return [-1, 1].map((sign, side) => ({ channel, side, spot: [x * sign, y, ...reach], way: [way[0] * sign, way[1], way[2]], edge }));
    }));
}

/** Các cơ đang co: { spot: tâm và tầm, move: quãng đi lúc này và mép khe (dương: chỉ phần trên, âm: chỉ phần dưới) }. */
export function activePulls(muscles, mien) {
  const amount = (channel, side) => channel === 'SHUT' ? 1 - Math.min(1, mienOf(mien, 'LID', side, 1)) : mienOf(mien, channel, side);
  return muscles.map(({ channel, side, spot, way, edge }) => {
    const k = amount(channel, side);
    return { spot, k, move: [...way.map(v => v * k), edge] };
  }).filter(({ k }) => Math.abs(k) > 0.01).slice(0, MAX_PULLS);
}

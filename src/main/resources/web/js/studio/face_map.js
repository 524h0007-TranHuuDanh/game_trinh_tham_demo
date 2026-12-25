/**
 * Bản đồ tay nắm trên khuôn mặt: mỗi tay nắm đứng ở đâu và kéo về hướng nào thì cơ nào co.
 * side: 0 là bên trái màn hình, 1 là bên phải, null là cả hai. right, left, up, down: cơ co khi kéo về hướng đó;
 * out, in thay cho right, left ở những chỗ đối xứng (ra phía tai, vào giữa mặt). signed: kéo ngược lại thì cơ âm.
 */
const pair = (id, x, y, rest) => [0, 1].map(side => ({ id: `${id}${side}`, side, x: side ? x : -x, y, ...rest }));

export const REACH = 16;

export const HANDLES = [
  { id: 'brow', side: null, x: 0, y: -58, up: 'tranTrong', down: 'cauMay', title: 'Đầu mày: lên là lo buồn, xuống là cau' },
  ...pair('browOut', 42, -62, { up: 'tranNgoai', down: 'haMay', title: 'Đuôi mày' }),
  ...pair('browTail', 62, -50, { down: 'truMay', small: true, title: 'Trĩu đuôi mày' }),
  { id: 'eyes', side: null, x: 0, y: -28, wide: true, up: 'mo', signed: true, title: 'Mở, nhắm hai mắt' },
  ...pair('lid', 33, -40, { up: 'mo', signed: true, title: 'Mở, nhắm một mắt' }),
  { id: 'gaze', side: null, x: 0, y: -42, small: true, right: 'nhinX', up: 'nhinY', signed: true, title: 'Hướng nhìn' },
  { id: 'pupil', side: null, x: 0, y: -14, small: true, right: 'dongTu', signed: true, title: 'Con ngươi to, nhỏ' },
  ...pair('squint', 36, -12, { up: 'vongMat', title: 'Nheo quanh mắt' }),
  { id: 'nose', side: null, x: 0, y: 6, right: 'canhMui', title: 'Nở cánh mũi' },
  { id: 'lipUp', side: null, x: 0, y: 22, small: true, up: 'nangMoi', title: 'Nâng môi trên' },
  ...pair('corner', 27, 33, { up: 'goMa', down: 'haKhoe', out: 'cangMoi', in: 'chumMoi', ring: true, title: 'Khoé miệng: lên cười, xuống mếu, ra căng, vào chúm' }),
  ...pair('cheek', 52, 14, { out: 'phongMa', title: 'Phồng má' }),
  { id: 'lipLow', side: null, x: 0, y: 46, small: true, down: 'haMoi', up: 'damCam', title: 'Môi dưới: xuống trề, lên đẩy cằm' },
  { id: 'jaw', side: null, x: 0, y: 66, down: 'ham', right: 'lech', signedX: true, title: 'Hàm: xuống là há, ngang là lệch' },
  { id: 'teeth', side: null, x: 40, y: 52, small: true, out: 'rang', title: 'Nghiến răng' },
];

const across = h => (h.x < 0 ? -1 : 1);

/** Các hướng kéo của tay nắm: { key, axis: 0 ngang | 1 dọc, sign: hướng dương của cơ trên màn hình, signed }. */
export function pulls(h) {
  const out = [];
  if (h.right) out.push({ key: h.right, axis: 0, sign: 1, signed: h.signed || h.signedX });
  if (h.out) out.push({ key: h.out, axis: 0, sign: across(h) });
  if (h.in) out.push({ key: h.in, axis: 0, sign: -across(h) });
  if (h.up) out.push({ key: h.up, axis: 1, sign: -1, signed: h.signed });
  if (h.down) out.push({ key: h.down, axis: 1, sign: 1 });
  return out;
}

/** Tay nắm đang lệch bao nhiêu so với chỗ nghỉ, theo mức co các cơ. */
export function offset(h, values, muscles) {
  const at = [0, 0];
  for (const p of pulls(h)) {
    const [a, b] = values[p.key] ?? [0, 0], v = h.side === null ? (a + b) / 2 : h.side ? b : a;
    at[p.axis] += p.sign * (v - muscles.get(p.key).rest) * REACH;
  }
  return at;
}

/** Mức co các cơ khi tay nắm bị kéo tới độ lệch [x, y]. */
export function levels(h, move, muscles) {
  const out = {};
  for (const p of pulls(h)) {
    const m = muscles.get(p.key), v = move[p.axis] * p.sign / REACH;
    out[p.key] = Math.round(Math.max(m.low, Math.min(m.high, m.rest + (p.signed ? v : Math.max(0, v)))) * 100) / 100;
  }
  return out;
}

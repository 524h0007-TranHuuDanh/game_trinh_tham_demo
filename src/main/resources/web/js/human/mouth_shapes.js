/* Dáng miệng dựng như shape key: mỗi dáng (ngậm, há, tròn môi, mếu, nghiến răng) là môi trên và môi dưới có cùng số điểm,
   nên trộn hai dáng theo tỉ lệ nào cũng ra một cái miệng trọn vẹn. Nhờ vậy đổi khẩu hình có đủ hình giữa, không nhảy từ dáng này sang dáng kia. */
import { mienOf } from './head_art.js';

const POINTS = 13;
const T = Array.from({ length: POINTS }, (_, i) => i / (POINTS - 1));

/** Chuyển êm từ 0 sang 1 khi v đi từ low tới high. */
export const ramp = (low, high, v) => { const k = Math.max(0, Math.min(1, (v - low) / (high - low))); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const blend = (from, to, k) => k <= 0 ? from : k >= 1 ? to : from.map(([x, y], i) => [mix(x, to[i][0], k), mix(y, to[i][1], k)]);
/** Nấc nhỏ dưới mức mắt thấy, chỉ để khỏi vẽ lại hình y hệt. */
export const fine = (v, size) => Math.round(v / size) * size;

function bezier(points) {
  return t => {
    let row = points;
    while (row.length > 1) row = row.slice(1).map(([x, y], i) => [mix(row[i][0], x, t), mix(row[i][1], y, t)]);
    return row[0];
  };
}
/** Hai cung nối nhau, chia đều số điểm. */
const joined = (a, b) => { const left = bezier(a), right = bezier(b); return T.map(t => t < 0.5 ? left(t * 2) : right(t * 2 - 1)); };

/** Khoé miệng một bên, liền mạch: 2 cười tươi … -2 mếu. */
function moodOf(mien, side) {
  const of = name => mienOf(mien, name, side), cheek = of('CHEEK'), down = of('CORNER_DOWN');
  const up = ramp(0.12, 0.36, cheek) + ramp(0.45, 0.75, cheek), low = Math.max(ramp(0.12, 0.32, down) + ramp(0.42, 0.68, down), ramp(0.35, 0.6, of('FROWN')));
  return up - low * (1 - Math.min(1, up));
}

/** Nét mặt thành thông số miệng; mọi số đều đổi liền mạch. open: 0 ngậm … 4 há to; các số khác từ 0 tới 1; show: miệng tự vẽ thay miệng của tranh tới đâu. */
export function mouthOf(mien) {
  const of = name => mienOf(mien, name), jaw = of('JAW');
  const teeth = ramp(0.35, 0.65, of('TEETH')) * (1 - ramp(0.25, 0.45, jaw)), open = Math.max(0, Math.min(4, (jaw - 0.05) / 0.55 * 4)) * (1 - teeth);
  const parted = Math.min(1, open), tears = ramp(0.15, 0.35, of('TEARS')) * (1 - ramp(0.12, 0.36, of('CHEEK')));
  const s = {
    open: fine(open, 0.08), left: fine(moodOf(mien, 0), 0.06), right: fine(moodOf(mien, 1), 0.06), mood: fine(moodOf(mien, null), 0.06),
    skew: fine(Math.max(-1, Math.min(1, of('SKEW'))), 0.05), lip: fine(ramp(0.25, 0.55, of('LOWER_LIP')), 0.1), teeth: fine(teeth, 0.08),
    // chu môi, hoặc há miệng khi hai đầu mày cùng dướn lên (ngạc nhiên)
    round: fine(Math.max(ramp(0.2, 0.5, of('PUCKER')), parted * ramp(0.35, 0.65, Math.min(of('INNER_BROW'), of('OUTER_BROW')))), 0.08),
    wide: fine(ramp(0.25, 0.55, of('STRETCH')), 0.1),
    wavy: fine((1 - parted) * tears, 0.1), // mím môi nén khóc thì miệng run thành đường lượn
  };
  const most = Math.max(s.open * 2, Math.abs(s.mood), Math.abs(s.left), Math.abs(s.right), Math.abs(s.skew), s.round, s.wavy, s.lip, s.teeth);
  return { ...s, show: fine(ramp(0.04, 0.4, most), 0.1) };
}

/** Miệng nhìn thẳng hay chéo: { upper, lower, gap, tall }; gap: 0 hai môi khép thành một nét, 1 há hẳn. */
export function frontLips(half, { open, round, wide, mood, wavy, left, right, teeth }) {
  const smile = Math.max(0, Math.min(1, mood)), cry = Math.max(0, Math.min(1, -mood)) * ramp(0.6, 1.6, open), rise = half * 0.15;
  const near = -left * rise, far = -right * rise, tall = half * (0.47 * Math.min(1, open) + 0.22 * Math.max(0, open - 1)) * mix(1, 1.25, round) * mix(1, 1.1, cry);
  const w = half * mix(mix(mix(0.95, 1.12, wide), 1 + 0.06 * Math.max(0, mood), smile), 1.3, cry);
  const shut = blend(bezierLine([[-half * 0.85, near], [0, mood * 5 - (near + far) / 2], [half * 0.85, far]]),
    wavyLine(half * 0.72, Math.max(0, near, far) * 0.7, half * 0.045), wavy);
  const crown = mix(-tall * 0.35, tall * 0.12, smile);
  let upper = bezierLine([[-w, near], [0, crown], [w, far]]);
  let lower = joined([[-w, near], [-w * 0.55, tall * 1.25], [0, tall * 1.2]], [[0, tall * 1.2], [w * 0.55, tall * 1.25], [w, far]]);
  upper = blend(upper, joined([[-w, near], [-w * 0.5, -tall * 0.5], [-w * 0.15, -tall * 0.05], [0, -tall * 0.25]], [[0, -tall * 0.25], [w * 0.15, -tall * 0.05], [w * 0.5, -tall * 0.5], [w, far]]), cry);
  lower = blend(lower, bezierLine([[-w, near], [-w * 0.8, tall * 1.05], [w * 0.8, tall * 1.05], [w, far]]), cry);
  const ring = side => T.map(t => [-Math.cos(Math.PI * t) * half * 0.6, tall * 0.2 + side * Math.sin(Math.PI * t) * tall * 0.7]);
  upper = blend(upper, ring(-1), round);
  lower = blend(lower, ring(1), round);
  const slit = half * 0.3;
  upper = blend(upper, bezierLine([[-w, near * 0.6], [0, -slit * 1.5], [w, far * 0.6]]), teeth);
  lower = blend(lower, joined([[-w, near * 0.6], [-w * 0.7, slit * 1.4], [0, slit * 1.2]], [[0, slit * 1.2], [w * 0.7, slit * 1.4], [w, far * 0.6]]), teeth);
  const gap = Math.max(ramp(0, 1, open), teeth);
  return { upper: blend(shut, upper, gap), lower: blend(shut, lower, gap), gap, tall, w, smile };
}

/** Miệng nhìn nghiêng: khe nhỏ mở dần từ khoé trong ra mép ngoài. side: mép môi nằm về phía +x hay -x. */
export function sideLips(half, side, { open, mood, wavy, teeth }) {
  const corner = -mood * half * 0.15, part = Math.max(open, teeth), gap = half * (0.47 * Math.min(1, part) + 0.22 * Math.max(0, part - 1)) * 0.62, k = ramp(0, 1, part);
  const shut = blend(bezierLine([[-side * half * 0.9, corner], [0, mood * 1.5], [side * half * 0.92, 0]]), wavyLine(side * half * 0.8, Math.max(0, corner) * 0.7, half * 0.045), wavy);
  const back = [-side * half * 0.6, corner], front = side * half * 0.92, bend = side * half * 0.2;
  return { upper: blend(shut, bezierLine([back, [bend, -gap * 0.35], [front, -gap * 0.3]]), k), lower: blend(shut, bezierLine([back, [bend, gap * 0.95], [front, gap * 0.35]]), k), gap: k };
}

function bezierLine(points) { return T.map(bezier(points)); }
function wavyLine(w, low, dip) { return T.map(t => [mix(-w, w, t), low * (2 * t - 1) ** 2 - Math.sin(2 * Math.PI * t) * dip]); }

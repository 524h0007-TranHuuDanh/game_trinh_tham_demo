/*
 * Đồ đội đầu tô màu phẳng (headMesh.gear): nón lá, mũ lưỡi trai, mũ bảo hiểm, khẩu trang. Không cần tranh, nhân vật nào đội cũng được.
 * Mỗi món gồm nhiều mảnh vỏ cong { rings, span, turn, tilt, colour, shade, ink, over }:
 *   rings: các vành từ trên xuống, mỗi vành [cao độ, nửa rộng, nửa sâu, tâm z] (cm, hệ đầu: cằm 0, đỉnh sọ 16.5, mặt nhìn về +z)
 *   span: mảnh ôm bao nhiêu độ quanh trục đứng (360 là trọn vòng); turn: giữa mảnh quay về hướng nào (0 là trước mặt)
 *   at: dời cả mảnh [x, y, z]; roll: lăn quanh trục nhìn mấy độ (nơ, kẹp tóc)
 *   tilt: ngả ra sau mấy độ; over: tóc nhô lên chưa tới chừng này (cm) thì mảnh vẫn che
 */
import { Sheet } from './wig.js';

const AROUND = 40, BETWEEN = 4;

function shell({ rings, span = 360, turn = 0, tilt = 0, at = [0, 0, 0], roll = 0 }) {
  const sheet = new Sheet(), whole = span >= 360, rows = (rings.length - 1) * BETWEEN + 1, cols = whole ? AROUND : AROUND + 1;
  const lean = tilt * Math.PI / 180, c = Math.cos(lean), s = Math.sin(lean), pivot = 10;
  const ring = r => {
    const n = rings.length - 1, i = Math.min(n - 1, Math.floor(r / BETWEEN)), f = r / BETWEEN - i, p = k => rings[Math.max(0, Math.min(n, k))];
    return rings[0].map((_, k) => 0.5 * (2 * p(i)[k] + (p(i + 1)[k] - p(i - 1)[k]) * f + (2 * p(i - 1)[k] - 5 * p(i)[k] + 4 * p(i + 1)[k] - p(i + 2)[k]) * f * f
      + (3 * p(i)[k] - p(i - 1)[k] - 3 * p(i + 1)[k] + p(i + 2)[k]) * f ** 3));
  };
  sheet.grid(rows, cols, whole, (r, col) => {
    const [y, wide, deep, z = 0] = ring(r), az = (turn - span / 2 + span * col / AROUND) * Math.PI / 180;
    const x = Math.sin(az) * wide, d = z + Math.cos(az) * deep, h = y - pivot;
    const up = h * c + d * s, a = roll * Math.PI / 180;
    return { p: roll ? [x * Math.cos(a) - up * Math.sin(a) + at[0], pivot + x * Math.sin(a) + up * Math.cos(a) + at[1], d * c - h * s + at[2]] : [x + at[0], pivot + up + at[1], d * c - h * s + at[2]], uv: [0, 0] };
  });
  return sheet.finish();
}

export const buildGear = pieces => (pieces ?? []).map(piece => ({ mesh: shell(piece), piece }));

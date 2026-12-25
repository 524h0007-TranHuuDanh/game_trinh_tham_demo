/*
 * Mũ đội trên bộ tóc giả (headMesh.hair.hat): một dải uốn từ bên này sang bên kia đầu, có độ dày, màu và nét lấy từ tranh.
 *   columns: các cột từ trái (-x) sang phải, mỗi cột [x, y, z chân mũ, x, y, z đỉnh mũ] (cm, hệ đầu)
 *   over: chân tóc nhô lên quá mặt mũ chưa tới chừng này (cm) thì mũ vẫn che
 *   thick: độ dày; bulge: mặt ngoài phồng ra ở giữa; turns: [{ yaw, columns: phần chênh }] vì mỗi góc tranh vẽ mũ một khác
 */
import { Sheet } from './wig.js';

const ROWS = 33, FACE = 6, HAT = { thick: 0.4, bulge: 0.3, columns: [], turns: [] };

/** Điểm thứ t (0..1) trên đường trơn đi qua các cột. */
function along(columns, t) {
  const n = columns.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, p = k => columns[Math.max(0, Math.min(n, k))];
  return columns[0].map((_, c) => 0.5 * (2 * p(i)[c] + (p(i + 1)[c] - p(i - 1)[c]) * f + (2 * p(i - 1)[c] - 5 * p(i)[c] + 4 * p(i + 1)[c] - p(i + 2)[c]) * f * f
    + (3 * p(i)[c] - p(i - 1)[c] - 3 * p(i + 1)[c] + p(i + 2)[c]) * f ** 3));
}

/** Hàm (hàng dọc theo dải, cột vòng quanh tiết diện) ra điểm: nửa đầu là mặt ngoài, nửa sau là mặt trong. */
export function hatPoint(config) {
  const { columns, thick, bulge } = { ...HAT, ...config };
  return (r, c) => {
    const [x0, y0, z0, x1, y1, z1] = along(columns, r / (ROWS - 1)), inner = c >= FACE, v = (inner ? 2 * FACE - 1 - c : c) / (FACE - 1);
    const far = Math.hypot(x0, z0 + 4) || 1, push = inner ? -thick : bulge * Math.sin(Math.PI * v);
    return [x0 + (x1 - x0) * v + x0 / far * push, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v + (z0 + 4) / far * push];
  };
}
export const HAT_GRID = [ROWS, FACE * 2];

export function buildHat(config) {
  const sheet = new Sheet(), point = hatPoint(config);
  sheet.grid(...HAT_GRID, true, (r, c) => ({ p: point(r, c), uv: [0, 0] })); // uv 0: mũ không đung đưa theo tóc
  return sheet.finish();
}

/** Dáng mũ ở từng góc nhìn, xếp theo yaw. */
export const hatTurns = config => (config.turns ?? []).map(({ yaw, columns }) => ({
  yaw, ...buildHat({ ...config, columns: config.columns.map((col, i) => col.map((v, k) => v + (columns[i]?.[k] ?? 0))) }),
})).sort((a, b) => a.yaw - b.yaw);

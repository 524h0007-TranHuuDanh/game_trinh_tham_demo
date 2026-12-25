// Đồ nghề dựng một căn phòng mở hai mặt: vách, cửa sổ, ghế, bàn, đèn, quạt. dung_trong.cjs và dung_canh.cjs dùng chung.
const g = require('./giay.cjs');
const { put, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, block, box, soft, tube, ball, round, strip } = g;
const { tiles, age } = require('./do_nha.cjs');

// Phòng mở mặt trước và mặt trái: máy quay đứng chếch bên trái ngó vô, thấy vách sau và vách phải.
const W = 2.6, H = 2.8;
/** Vách hai tông sơn, ố chân, nứt, len chân tường, ổ điện, dây điện chạy nổi. */
function paintWall(w, h, wall, low) {
  age(-w / 2, w / 2, 0.1, h, 55);
  if (low) { rect(-w / 2, 0, w, 0.95, low, 0.9); rect(-w / 2, 0.95, w, 0.035, shade(low, 0.65)); }
  for (let k = 0; k < w * 8; k++) oval(rnd(-w / 2, w / 2 - 0.3), rnd(0, 0.35), rnd(0.1, 0.45), rnd(0.05, 0.25), shade(low ?? wall, 0.6), 0.16);
  for (let k = 0; k < 7; k++) { let u = rnd(-w / 2, w / 2), v = rnd(1.2, h); const crack = [[u, v]]; for (let m = 0; m < 5; m++) crack.push([u += rnd(-0.08, 0.08), v -= rnd(0.04, 0.12)]); line(crack, 0.006, shade(wall, 0.45), 0.7); }
  fade(-w / 2, 0, w, 0.7, INK, 0.3, 6); fade(-w / 2, h - 0.6, w, 0.6, INK, 0.34, 6, false); fade(-w / 2, 0, 0.5, h, INK, 0.05, 1);
  rect(-w / 2, 0, w, 0.12, shade(wall, 0.42)); rect(-w / 2, 0.12, w, 0.012, shade(wall, 1.2), 0.7);
}
function shell(floor, wall, grout, o = {}) {
  tiles(-0.3, 4, -W, W, 0.004, o.tile ?? 0.4, floor, undefined, grout); if (o.sun) { glow(); o.sun(); }
  sheet('front', 4, 0, 0, 2 * W, H, wall, { solid: true, ppu: 90 }); paintWall(2 * W, H, wall, o.low); o.back?.();
  sheet('left', 1.85, W, 0, 4.3, H, shade(wall, 0.86), { solid: true, ppu: 80 }); paintWall(4.3, H, shade(wall, 0.86), o.low && shade(o.low, 0.88)); o.side?.();
  box(3.94, 4, -W, W, H - 0.07, H, shade(wall, 0.5), { all: true }); box(-0.3, 4, W - 0.06, W, H - 0.07, H, shade(wall, 0.45), { all: true });
  tube([[3.97, -W, 2.5], [3.97, 0.2, 2.47], [3.97, W - 0.02, 2.52]], 0.007, '#1d1a20'); tube([[3.96, W - 0.05, 0.1], [3.96, W - 0.05, H]], 0.035, shade(wall, 0.7));
  const v = 1.15; box(3.975, 4, 2.2, 2.29, v, v + 0.13, '#d9d3c2', { all: true }); sheet('front', 3.972, 2.245, v + 0.045, 0.03, 0.045, '#8a8478');
  surround(floor, wall, grout, o);
}
// Máy quay thấy rộng hơn cái phòng: khung 4:3 tới 21:9 vẫn phải kín, nên vách, nền còn chạy tiếp ra tới đây.
const XA = -3.2, TRAI = -6.8, CAO = 4.6;
/** Một mảng vách nối thêm, cũng ố, nứt như vách chính. */
const noi = (face, x, y, z, w, h, color) => { sheet(face, x, y, z, w, h, color, { solid: true, ppu: 40 }); age(-w / 2, w / 2, 0.05, h, w * h * 3); fade(-w / 2, 0, w, Math.min(h, 0.7), INK, 0.3, 5); fade(-w / 2, h - Math.min(h, 0.9), w, Math.min(h, 0.9), INK, 0.4, 5, false); };
function surround(floor, wall, grout, o) {
  const side = shade(wall, 0.86), size = o.tile ?? 0.4;
  tiles(-0.3, 4, TRAI, -W, 0.004, size, floor, undefined, grout);
  tiles(XA, -0.3, TRAI, W, 0.004, size, floor, undefined, grout);
  noi('front', 4, (TRAI - W) / 2, 0, -W - TRAI, H, wall); if (o.low) { rect(-(-W - TRAI) / 2, 0, -W - TRAI, 0.95, o.low, 0.9); rect(-(-W - TRAI) / 2, 0.95, -W - TRAI, 0.035, shade(o.low, 0.65)); }
  noi('left', (XA - 0.3) / 2, W, 0, -0.3 - XA, H, side); if (o.low) rect(-(-0.3 - XA) / 2, 0, -0.3 - XA, 0.95, shade(o.low, 0.88), 0.9);
  // phần trên gờ tới trần
  noi('front', 4.001, (TRAI + W) / 2, H, W - TRAI, CAO - H, shade(wall, 0.8));
  noi('left', (XA + 4) / 2, W, H, 4 - XA, CAO - H, shade(wall, 0.68));
  box(3.94, 4, TRAI, -W, H - 0.07, H, shade(wall, 0.5), { all: true }); box(XA, -0.3, W - 0.06, W, H - 0.07, H, shade(wall, 0.45), { all: true });
  tube([[3.97, TRAI, 2.55], [3.97, -4.5, 2.46], [3.97, -W, 2.5]], 0.007, '#1d1a20');
  if (o.goc !== false) gocPhong();
}
// ── đồ lấp góc: phần phòng nới thêm không được để trống trơn ──
/** Tủ gỗ hai cánh, trên nóc có va li với thùng. */
const tu = (y, c = '#6a4a34') => { box(3.5, 3.97, y - 0.5, y + 0.5, 0, 1.85, c, { front: () => { for (const u of [-0.46, 0.02]) { rect(u, 0.1, 0.44, 1.65, shade(c, 1.15)); line([[u + 0.05, 0.16], [u + 0.39, 0.16], [u + 0.39, 1.69], [u + 0.05, 1.69], [u + 0.05, 0.16]], 0.008, shade(c, 0.6)); } rect(-0.07, 0.95, 0.03, 0.1, '#c9a24e'); rect(0.04, 0.95, 0.03, 0.1, '#c9a24e'); } });
  soft(3.52, 3.95, y - 0.36, y + 0.12, 1.86, 2.08, 0.05, '#4a5a6a'); box(3.55, 3.95, y + 0.18, y + 0.46, 1.86, 2.12, '#b08a5a'); };
/** Kệ treo mấy tầng: hũ, sách, hộp. */
const ke = (y, c = '#7a5a40') => { for (const z of [0.75, 1.25, 1.75]) { box(3.72, 3.98, y - 0.48, y + 0.48, z, z + 0.035, c); for (let u = -0.4; u < 0.4; u += rnd(0.14, 0.22)) rnd() < 0.5 ? round(3.84, y + u, z + 0.035, rnd(0.045, 0.07), rnd(0.1, 0.22), pick(['#8aa0a8', '#c98a5a', '#d9d2bf', '#6a8a6a']), {}) : box(3.75, 3.95, y + u - 0.05, y + u + 0.05, z + 0.035, z + 0.035 + rnd(0.14, 0.3), pick(['#7a3a3a', '#3a4a6a', '#8a7a4a', '#4a5a4a'])); }
  for (const u of [-0.46, 0.46]) tube([[3.96, y + u, 0.45], [3.96, y + u, 1.8]], 0.012, shade(c, 0.6)); };
/** Thùng các tông chồng lên nhau. */
const thung = (x, y) => { let z = 0; for (const [s, h] of [[0.34, 0.36], [0.29, 0.3], [0.22, 0.24]]) { box(x - s, x + s * 0.6, y - s, y + s, z, z + h, shade('#a8855a', rnd(0.85, 1.1)), { front: () => rect(-0.03, h - 0.14, 0.06, 0.14, '#c9b48e') }); z += h; } };
/** Tấm lịch, tranh, giấy dán trên vách sau. */
const dan = (y, z, w, h, c) => { sheet('front', 3.965, y, z, w, h, c, {}); rect(-w / 2 + 0.03, h - 0.16, w - 0.06, 0.12, shade(c, 0.6)); for (let v = 0.06; v < h - 0.2; v += 0.07) rect(-w / 2 + 0.05, v, w - 0.1 - rnd(0, 0.12), 0.018, shade(c, 0.45), 0.7); };
const gocPhong = (top = -3.5) => { tu(top); ke(top - 1.35); thung(3.3, top - 2.45); dan(top + 0.72, 1.3, 0.36, 0.52, '#e4dcc4'); dan(top - 0.66, 1.85, 0.3, 0.42, '#c98a6a');
  for (let k = 0; k < 5; k++) ball(rnd(1.2, 3), top + rnd(-0.6, 0.5), 0.04, 0.03, pick(['#c9c3b2', '#8a7a62', '#6a7a8a']), { ppu: 24 }); };
/** Vệt nắng xiên qua khung cửa, rơi trên nền. */
const beam = (x, y, w, d, color, bars = 3, a = 0.3) => { for (let k = 0; k < bars; k++) { const s = k / bars, e = (k + 0.8) / bars, p = (f, side) => [y + (side ? w * 0.4 : -w * 0.5) - w * 0.55 * (1 - f), x + 0.3 + d * f]; poly([p(s, 0), p(s, 1), p(e, 1), p(e, 0)], color, a); } };
/** Cửa sổ trên vách phải: trời ngoài kia, song sắt, bệ. u là chỗ đứng dọc vách. */
const pane = (u, v, w, h, top, low, o = {}) => {
  rect(u - 0.07, v - 0.07, w + 0.14, h + 0.14, o.frame ?? '#4a3428'); for (let k = 0; k < 10; k++) rect(u, v + h * k / 10, w, h / 10 + 0.004, k < 5 ? low : top, 0.55 + 0.045 * Math.abs(k - 5));
  o.out?.(u, v, w, h); for (let k = 1; k < 3; k++) rect(u + w * k / 3 - 0.018, v, 0.036, h, o.frame ?? '#4a3428'); rect(u, v + h * 0.6, w, 0.034, o.frame ?? '#4a3428');
  rect(u - 0.12, v - 0.13, w + 0.24, 0.07, '#b7ab96'); fade(u - 0.1, v - 0.55, w + 0.2, 0.42, INK, 0.25, 4, false);
};
const roofs = (u, v, w, h) => { for (let k = 0; k < 5; k++) { const x = u + w * k / 5, y = h * rnd(0.12, 0.34); rect(x, v, w / 5 + 0.01, y, shade('#3a3448', rnd(0.8, 1.15))); if (rnd() < 0.7) rect(x + w * 0.06, v + y * 0.4, w * 0.05, y * 0.25, '#ffd58a', 0.9); } };
const stool = (x, y, c = '#a83a30') => { soft(x - 0.17, x + 0.17, y - 0.17, y + 0.17, 0.38, 0.43, 0.05, c); round(x, y, 0.385, 0.045, 0.004, shade(c, 0.6), {}); for (const a of [-1, 1]) for (const b of [-1, 1]) tube([[x + a * 0.15, y + b * 0.15, 0], [x + a * 0.11, y + b * 0.11, 0.39]], 0.017, shade(c, 0.75)); tube([[x - 0.135, y - 0.135, 0.16], [x + 0.135, y - 0.135, 0.16]], 0.01, shade(c, 0.65)); };
const cup = (x, y, z, c = '#d9e2e4') => { round(x, y, z, 0.034, 0.1, c, { taper: 1.15, inner: shade(c, 0.6) }); };
const table = (x, y) => { round(x, y, 0, 0.2, 0.03, '#3a3a42', {}); round(x, y, 0.03, 0.035, 0.63, '#8f949c', {}); round(x, y, 0.66, 0.35, 0.035, '#c9b48e', {}); oval(-0.16, 0.26, 0.24, 0.2, '#e6d6b4', 0.35); round(x + 0.12, y - 0.13, 0.697, 0.05, 0.03, '#7a8a94', { inner: '#2a2a2e' }); for (let k = 0; k < 2; k++) tube([[x + 0.11 + k * 0.02, y - 0.14 + k * 0.03, 0.72], [x + 0.13, y - 0.1 + k * 0.03, 0.735]], 0.004, '#efe7d8'); };
const bulb = (x, y, z = 2.1, c = '#e8b060') => { tube([[x, y, H], [x, y, z + 0.14]], 0.006, '#1d1a20'); round(x, y, z, 0.17, 0.13, '#2f4a4a', { taper: 0.32 }); ball(x, y, z - 0.01, 0.055, c, { tall: 1 }); glow(); rect(-0.2, 0, 0.4, 0.12, '#ffe9b8'); };
const fan = (x, y) => { tube([[x, y, H], [x, y, 2.5]], 0.014, '#5a5a62'); round(x, y, 2.4, 0.09, 0.1, '#b9b4a6', {}); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; strip([[x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1, 2.44], [x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62, 2.43]], [-Math.sin(a), Math.cos(a), 0.08], 0.13, '#8a7a62', {}); } };
/** Tờ giấy, hoá đơn, sách mỏng vương trên mặt bàn. */
const scatter = (x0, x1, y0, y1, z, k) => { for (let i = 0; i < k; i++) g.paper(rnd(x0, x1), rnd(y0, y1), z + i * 0.0012, rnd(0.13, 0.18), rnd(0.17, 0.23), rnd(-35, 35), pick(['#d9d2bf', '#c9c3b2', '#e4decb'])); };

module.exports = { tu, ke, thung, dan, XA, TRAI, CAO, W, paintWall, shell, beam, pane, roofs, stool, cup, table, bulb, fan, scatter, H };

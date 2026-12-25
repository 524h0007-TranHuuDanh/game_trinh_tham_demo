// Phố đi bộ lớn: khu nhà Khải (và nhà mẹ Linh), cây cầu, khu trọ - trường - quán phía xa.
// Chạy: node scripts/dung_pho.cjs, rồi trên engine: run scripts/pho.paper
// +x sâu vào màn hình (nhà quay mặt về -x), +y sang phải. Mỗi kiểu nhà vẽ MỘT lần rồi đặt lại nhiều chỗ.
// Sinh luôn data/room/pho.json (cửa, người để bắt chuyện) và data/city/pho.json (bản đồ điện thoại).
const fs = require('fs'), path = require('path');
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, ring, round, strip } = g;
const { plant } = require('./do_nha.cjs');
const { word } = require('./chu_bang.cjs');
const life = require('./do_pho.cjs');
const root = path.join(__dirname, '..');

// ───────── bộ nhà ─────────
const roofTiles = (w, d, h, color) => { // mái dốc về phía đường
  strip([[-0.25, 0, h - 0.04], [d * 0.55, 0, h + 0.7]], [0, 1, 0], w + 0.2, color, {});
  for (let v = 0.12; v < d * 0.9; v += 0.16) line([[-w / 2, v], [w / 2, v]], 0.022, shade(color, 0.7), 0.8);
  for (let u = -w / 2 + 0.15; u < w / 2; u += 0.24) line([[u, 0], [u, d * 0.9]], 0.01, shade(color, 1.25), 0.5);
};
/** Phần nhô ra khỏi mặt tường: ghi lại lúc vẽ, dựng thành khối sau khi vỏ nhà xong. */
let later = [];
const windowAt = (u, v, w, h, o = {}) => {
  const trim = o.frame ?? '#3a3038', extra = rnd();
  if (v > 0.7) later.push(() => {
    box(-0.17, 0, u - 0.12, u + w + 0.12, v - 0.12, v - 0.05, '#b9b09e', {}); box(-0.32, 0, u - 0.14, u + w + 0.14, v + h + 0.07, v + h + 0.12, '#a89e8c', {});
    if (o.bars) { for (let x = u; x <= u + w + 0.01; x += w / 6) tube([[-0.2, x, v - 0.02], [-0.2, x, v + h]], 0.012, '#8d9098', { ppu: 16 }); for (const z of [v + 0.05, v + h * 0.5, v + h - 0.03]) tube([[0, u, z], [-0.2, u, z], [-0.2, u + w, z], [0, u + w, z]], 0.012, '#8d9098', { ppu: 16 }); }
    else if (extra < 0.4) for (const x of [u - w * 0.25, u + w * 1.25]) box(-0.06, 0, x - w * 0.23, x + w * 0.23, v, v + h, shade(trim, 1.7), { front: () => { for (let k = 0.06; k < h - 0.05; k += 0.09) rect(-w * 0.18, k, w * 0.36, 0.045, shade(trim, 1.25)); } });
    if (extra > 0.45 && !o.plain) for (let k = 0; k < 3; k++) { const y = u + w * (0.2 + k * 0.3), c = pick(['#4a6a3a', '#5a7a44', '#3f5a3c']); round(-0.1, y, v - 0.05, 0.07, 0.11, '#8a4f3a', { taper: 1.2 }); for (let m = 0; m < 3; m++) ball(-0.1 + rnd(-0.05, 0.05), y + rnd(-0.07, 0.07), v + 0.13 + rnd(0, 0.09), 0.06, c, { ppu: 16 }); if (rnd() < 0.6) ball(-0.15, y, v + 0.2, 0.03, pick(['#d8748e', '#e8b04a', '#f0e8d8']), { ppu: 16 }); }
    if (!o.plain && v > 2.8 && extra > 0.25 && extra < 0.62) { const y = u + w + 0.42; box(-0.36, -0.04, y - 0.33, y + 0.33, v - 0.25, v + 0.2, '#c9c6ba', { front: () => { oval(-0.28, 0.04, 0.38, 0.38, '#4a4a50'); for (let k = 0; k < 6; k++) line([[-0.28 + k * 0.07, 0.05], [-0.28 + k * 0.07, 0.41]], 0.008, '#8a8880'); rect(0.15, 0.06, 0.12, 0.3, '#aaa79a'); fade(-0.33, 0, 0.66, 0.2, '#6a4a34', 0.4, 3); } }); tube([[-0.1, y, v - 0.25], [-0.04, y + 0.1, v - 0.8]], 0.014, '#d8d4c8', { ppu: 16 }); }
  });
  rect(u - 0.05, v - 0.05, w + 0.1, h + 0.1, o.frame ?? '#3a3038'); rect(u, v, w, h, o.lit ? '#c99a5a' : '#2c3550');
  if (o.lit) rect(u, v, w, h * 0.5, '#e0b26a', 0.5); else poly([[u, v + h], [u + w * 0.45, v + h], [u, v + h * 0.4]], '#8fa6c8', 0.28);
  line([[u + w / 2, v], [u + w / 2, v + h]], 0.035, o.frame ?? '#3a3038'); line([[u, v + h * 0.62], [u + w, v + h * 0.62]], 0.025, o.frame ?? '#3a3038');
  if (o.bars) for (let x = u + w / 6; x < u + w; x += w / 6) line([[x, v], [x, v + h]], 0.014, '#8d9098', 0.8);
  rect(u - 0.1, v - 0.11, w + 0.2, 0.06, '#c9c0ae', 0.9); fade(u - 0.05, v - 0.4, w + 0.1, 0.3, INK, 0.2, 3, false);
};
const doorAt = (u, w, h, color, o = {}) => {
  later.push(() => { box(-0.5, 0, u - 0.2, u + w + 0.2, 0, 0.07, '#8f8579', {}); for (const y of [u - 0.09, u + w + 0.02]) box(-0.08, 0, y, y + 0.07, 0, h + 0.08, shade(color, 0.6), {}); strip([[0, u + w / 2, h + 0.42], [-0.72, u + w / 2, h + 0.2]], [0, 1, 0], w + 0.5, shade('#8a5a48', rnd(0.8, 1.15)), {}); for (let k = -w / 2 - 0.2; k < w / 2 + 0.25; k += 0.11) line([[k, 0], [k, 0.74]], 0.018, '#3f2a26', 0.55); for (const y of [u - 0.18, u + w + 0.18]) tube([[0, y, h - 0.05], [-0.6, y, h + 0.22]], 0.013, '#3a3640', { ppu: 16 }); });
  rect(u - 0.07, 0, w + 0.14, h + 0.08, shade(color, 0.5)); rect(u, 0, w, h, color);
  if (o.iron) { for (let x = u + 0.12; x < u + w; x += 0.16) line([[x, 0.08], [x, h - 0.08]], 0.028, shade(color, 0.6)); for (const y of [0.5, h * 0.55, h - 0.25]) line([[u, y], [u + w, y]], 0.035, shade(color, 1.35)); }
  else { line([[u + w / 2, 0], [u + w / 2, h]], 0.02, shade(color, 0.55)); for (const x of [u + 0.1, u + w / 2 + 0.1]) line([[x, 0.2], [x + w / 2 - 0.2, 0.2], [x + w / 2 - 0.2, h - 0.2], [x, h - 0.2], [x, 0.2]], 0.014, shade(color, 1.3), 0.7); }
  oval(u + w / 2 + 0.06, h * 0.45, 0.07, 0.07, '#c9a85a');
};
const board = (v, w, h, bg, fg, text) => later.push(() => {
  box(-0.24, 0, -w / 2 - 0.05, w / 2 + 0.05, v - 0.05, v + h + 0.05, shade(bg, 0.6), { front: () => { rect(-w / 2, 0.05, w, h, bg); for (let k = 0; k < 9; k++) oval(rnd(-w / 2, w / 2 - 0.3), rnd(0.05, h * 0.7), rnd(0.1, 0.3), rnd(0.04, 0.12), INK, 0.1); word(0, 0.05 + h * 0.2, Math.min(h * 0.55, w / (text.length * 0.8)), fg, text); fade(-w / 2, 0.05, w, h * 0.4, '#5a3a2a', 0.22, 3); } });
  for (const y of [-w * 0.3, w * 0.3]) { tube([[-0.1, y, v + h + 0.05], [-0.3, y, v + h + 0.3], [-0.5, y, v + h + 0.22]], 0.014, '#2a2830', { ppu: 16 }); ball(-0.52, y, v + h + 0.17, 0.05, '#ffd58a', { ppu: 24 }); glow(); rect(-0.2, 0, 0.4, 0.12, '#ffe6b0'); }
});
const awning = (w, v, color) => { // mái hiên sọc
  strip([[-0.05, 0, v], [-0.75, 0, v - 0.28]], [0, 1, 0], w, color, {}); for (let u = -w / 2; u < w / 2; u += 0.5) rect(u, 0, 0.25, 0.8, '#d9d0bc', 0.85); };
/** Vỏ nhà: mặt tiền (vẽ ở paint), hai hông, mái. Gốc ở giữa chân mặt tiền, nhà ăn sâu về +x. */
function house(name, w, d, h, color, paint, o = {}) {
  model(name);
  sheet('front', 0, 0, 0, w, h, color, { ppu: 56, solid: true, grain: 0.45 });
  for (let k = 0; k < w * h * 0.5; k++) oval(rnd(-w / 2, w / 2 - 0.5), rnd(0, h - 0.5), rnd(0.1, 0.55), rnd(0.15, 0.6), rnd() < 0.6 ? '#3d353c' : '#cdbfae', 0.07);
  for (let k = 0; k < 6; k++) { const u = rnd(-w / 2, w / 2 - 0.1); fade(u, h - 1.3, rnd(0.05, 0.2), 1.2, '#3a3436', 0.28, 5, false); } for (let k = 0; k < 3; k++) { const u = rnd(-w / 2 + 0.1, w / 2 - 0.5), v = rnd(1.2, 1.7); rect(u, v, 0.26, 0.17, pick(['#e4dcc4', '#d8c070', '#cfd8dc']), 0.85); line([[u + 0.03, v + 0.11], [u + 0.22, v + 0.11]], 0.022, '#8a3a34', 0.8); line([[u + 0.03, v + 0.05], [u + 0.2, v + 0.05]], 0.016, '#3a3a46', 0.8); }
  fade(-w / 2, 0, w, 0.9, INK, 0.3, 5); rect(-w / 2, 0, w, 0.14, '#38343a');
  paint?.();
  if (!o.flat) { rect(-w / 2, h - 0.12, w, 0.12, shade(color, 0.7)); }
  sheet('left', d / 2, w / 2, 0, d, h, shade(color, 0.62), { ppu: 12, solid: true });
  sheet('left', d / 2, -w / 2, 0, d, h, shade(color, 0.8), { ppu: 40, solid: true }); // hông trái: máy quay chếch nên thấy rõ
  for (let k = 0; k < d * h * 0.8; k++) oval(rnd(-d / 2, d / 2 - 0.5), rnd(0, h - 0.4), rnd(0.15, 0.7), rnd(0.15, 0.6), rnd() < 0.6 ? '#3d353c' : '#cdbfae', 0.08);
  for (let k = 0; k < 3; k++) { const u = rnd(-d / 2 + 0.2, d / 2 - 1), v = rnd(0.2, h * 0.6); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) if (rnd() < 0.75) rect(u + b * 0.21 + (a % 2) * 0.1, v + a * 0.1, 0.19, 0.08, shade('#8a5040', rnd(0.8, 1.15)), 0.85); } // chỗ tróc vữa lòi gạch
  for (let k = 0; k < 5; k++) { let u = rnd(-d / 2, d / 2), v = rnd(h * 0.4, h); const c = [[u, v]]; for (let m = 0; m < 6; m++) c.push([u += rnd(-0.12, 0.12), v -= rnd(0.08, 0.22)]); line(c, 0.014, INK, 0.45); }
  fade(-d / 2, 0, d, 1.0, '#2f3a30', 0.4, 6); fade(-d / 2, h - 0.9, d, 0.9, INK, 0.25, 5, false);
  tube([[-0.07, w / 2 - 0.18, h - 0.1], [-0.07, w / 2 - 0.18, 0.15]], 0.045, shade(color, 0.6), { ppu: 16 }); tube([[0.6, -w / 2 - 0.05, h - 0.2], [0.6, -w / 2 - 0.05, 0.1]], 0.04, '#b5b0a4', { ppu: 16 });
  const mine = later; later = []; for (const build of mine) build();
  if (o.roof) roofTiles(w, d, h, o.roof);
  else { sheet('top', 0, 0, h, w, d, shade(color, 0.55), { ppu: 16 }); box(-0.12, 0.12, -w / 2 - 0.06, w / 2 + 0.06, h - 0.02, h + 0.32, shade(color, 0.9), {}); box(0.12, d, -w / 2, -w / 2 + 0.1, h, h + 0.3, shade(color, 0.8), {});
    const x = d * 0.5, y = w * 0.18; for (const [a, b] of [[-0.35, -0.5], [-0.35, 0.5], [0.35, -0.5], [0.35, 0.5]]) tube([[x + a, y + b, h], [x + a, y + b, h + 0.6]], 0.03, '#5a5860', { ppu: 16 }); tube([[x, y - 0.7, h + 1.02], [x, y + 0.7, h + 1.02]], 0.42, '#b9c0c8', { ppu: 24 }); for (const v of [0.3, 0.7, 1.1]) rect(-1.4, v, 2.8, 0.03, '#8a929c'); // bồn nước
    const ay = -w * 0.28; tube([[1, ay, h], [1, ay, h + 1.7]], 0.018, '#8a8f98', { ppu: 16 }); for (let k = 0; k < 5; k++) tube([[1, ay - 0.4 + k * 0.05, h + 1.05 + k * 0.14], [1, ay + 0.4 - k * 0.05, h + 1.05 + k * 0.14]], 0.01, '#8a8f98', { ppu: 16 }); }
  o.extra?.();
}
const potted = (x, y) => plant(x, y, 0, 0.14, 0.26, 14, 0.28, 1);

house('nha_hai', 6, 5, 6, '#9a7a68', () => { doorAt(-2.3, 1.2, 2.25, '#5a4436'); windowAt(0.3, 0.9, 1.9, 1.3, { bars: true }); windowAt(-2.2, 3.7, 1.4, 1.5, { lit: true }); windowAt(0.7, 3.7, 1.4, 1.5); rect(-3, 2.9, 6, 0.18, '#c9bda8'); }, { extra: () => { box(-0.7, 0, -2.6, 2.6, 3.0, 3.1, '#8a8078', {}); for (let y = -2.5; y <= 2.5; y += 0.5) tube([[-0.68, y, 3.1], [-0.68, y, 3.95]], 0.018, '#4a4650'); tube([[-0.68, -2.55, 3.95], [-0.68, 2.55, 3.95]], 0.03, '#4a4650'); potted(-0.5, -2.2); } });
house('nha_ba', 4.5, 5, 8.4, '#6f8a86', () => { doorAt(-0.6, 1.2, 2.3, '#3f5a72', { iron: true }); for (const [v, l] of [[3.3, false], [5.9, true]]) { windowAt(-1.6, v, 1.2, 1.4, { lit: l }); windowAt(0.4, v, 1.2, 1.4); rect(-2.25, v - 0.55, 4.5, 0.14, '#c9bda8'); } board(2.55, 2.4, 0.5, '#d9d0bc', '#4a3a3a', 'SỐ 47'); });
house('nha_tret', 7, 4, 3.3, '#b39a78', () => { doorAt(-0.7, 1.4, 2.2, '#4a6a5a'); windowAt(-3, 0.9, 1.5, 1.1, { bars: true }); windowAt(1.4, 0.9, 1.7, 1.1, { lit: true, bars: true }); }, { roof: '#8a4a3c' });
house('tap_hoa', 5.5, 4, 3.6, '#c0a36a', () => { rect(-2.3, 0, 4.6, 2.2, '#2a222a'); for (let v = 0.35; v < 2.1; v += 0.45) { rect(-2.3, v, 4.6, 0.04, '#6d563c'); for (let u = -2.2; u < 2.2; u += 0.2) rect(u, v + 0.04, 0.13, rnd(0.14, 0.34), pick(['#a8483a', '#3f6e52', '#c9a24e', '#5a7a94', '#d9d0bc'])); } board(2.75, 3.6, 0.6, '#8c2f28', '#f0e2c0', 'TẠP HOÁ ĐẦU HẺM'); }, { extra: () => { awning(5.2, 2.55, '#3f6e52'); box(-0.9, -0.4, -2.2, -1.2, 0, 0.75, '#6d8aa0', {}); } });
house('nha_khai', 6, 5, 6.2, '#7d6b72', () => { doorAt(-0.6, 1.2, 2.3, '#4a3a34'); windowAt(-2.5, 1, 1.3, 1.2, { bars: true }); windowAt(1.2, 3.8, 1.6, 1.4, { lit: true }); windowAt(-2.3, 3.8, 1.2, 1.4); board(2.55, 2.6, 0.45, '#3f5a72', '#e8e0cc', 'PHÒNG TRỌ'); }, { extra: () => { potted(-0.35, -2.5); potted(-0.35, 1.2); box(-0.3, -0.02, 2.2, 2.6, 1.1, 1.6, '#8a8d94', {}); } });
house('nha_hanh', 7, 5, 4.2, '#d9cdb4', () => { doorAt(-0.65, 1.3, 2.3, '#5a3a2c'); windowAt(-3, 1, 1.6, 1.3, { frame: '#5a3a2c' }); windowAt(1.4, 1, 1.6, 1.3, { frame: '#5a3a2c', lit: true }); }, { roof: '#9a5244', extra: () => {
  for (const y of [-3.5, -1.1, 1.1, 3.5]) box(-1.9, -1.6, y - 0.15, y + 0.15, 0, 1.7, '#c9bda8', { all: true });
  for (let y = -3.35; y < 3.4; y += 0.19) if (Math.abs(y) > 1.25) tube([[-1.75, y, 0.05], [-1.75, y, 1.5]], 0.018, '#3f7a62');
  for (const s of [-1, 1]) for (const z of [0.35, 1.35]) tube([[-1.75, s * 1.25, z], [-1.75, s * 3.4, z]], 0.025, '#3f7a62');
  plant(-1.0, -2.6, 0, 0.22, 0.4, 24, 0.4, 1.3); plant(-1.0, 2.6, 0, 0.22, 0.4, 24, 0.4, 1.3); strip([[-1.75, -1.2, 1.9], [-1.75, 0, 2.15], [-1.75, 1.2, 1.9]], [1, 0, 0], 0.22, '#4a6a3a', {});
  for (let k = 0; k < 24; k++) ball(-1.75 + rnd(-0.08, 0.08), rnd(-1.2, 1.2), rnd(1.9, 2.25), rnd(0.04, 0.07), pick(['#c95a7a', '#d8748e', '#b0486a']), { ppu: 16 }); } });
house('sua_xe', 8, 4, 3.8, '#6b5a55', () => { rect(-3.4, 0, 5, 2.4, '#17141a'); for (let v = 1.7; v < 2.4; v += 0.09) line([[-3.4, v], [1.6, v]], 0.03, '#6f747c'); for (let u = -3; u < 1.3; u += 0.5) rect(u, rnd(0.3, 0.9), 0.3, 0.06, '#8f9298'); doorAt(2.2, 1.1, 2.1, '#4a3a34'); board(2.75, 5, 0.7, '#2f4a6a', '#e8dcb8', 'SỬA XE AN'); }, { extra: () => { for (let i = 0; i < 4; i++) ring(-0.6, 3.2, 0.08 + i * 0.13, 0.24, 0.06, '#201e24'); box(-0.5, -0.15, -3.9, -3.4, 0, 0.35, '#8a3a34', {}); } });
house('nha_me', 5.5, 4.5, 3.9, '#8d8a9a', () => { doorAt(-0.6, 1.2, 2.2, '#4a3a4a'); windowAt(-2.4, 0.9, 1.3, 1.2, { bars: true }); windowAt(1.1, 0.9, 1.3, 1.2, { bars: true }); }, { roof: '#5a5a70', extra: () => { potted(-0.3, -1.3); potted(-0.3, 1.3); round(-0.45, -1.9, 0, 0.2, 0.5, '#6b4a3e', { taper: 1.2, inner: '#c9bfa8' }); } });
house('nha_tro', 12, 4.5, 3.4, '#8f9a8a', () => { for (let i = 0; i < 4; i++) { const u = -5.6 + i * 3; doorAt(u, 0.9, 2.05, '#4a5a6a'); windowAt(u + 1.3, 1, 1, 0.9, { bars: true, lit: i === 1 }); word(u + 0.45, 2.3, 0.22, '#e8e0cc', String(i + 1)); } board(2.6, 4, 0.55, '#d9d0bc', '#5a2a24', 'TRỌ BÀ SÁU'); }, { roof: '#6a6e76', extra: () => { for (let y = -4; y < 5; y += 3) tube([[-0.5, y, 2.1], [-0.5, y + 1.6, 2.1]], 0.008, '#c9bfa8'); for (let y = -3.8; y < 4.5; y += 0.55) sheet('front', -0.5, y, 1.55, 0.32, rnd(0.35, 0.55), pick(['#a8483a', '#5a7a94', '#d9d0bc', '#6a5a7a']), { ppu: 24, wave: 0.02, waves: 2 }); } });
house('quan_mua', 8, 5, 5.6, '#5f7f8a', () => { rect(-3.6, 0, 5.4, 2.5, '#d8a862', 0.9); rect(-3.6, 0, 5.4, 0.9, '#6d4a3a'); for (let u = -3.6; u < 1.8; u += 1.35) line([[u, 0], [u, 2.5]], 0.07, '#3a3038'); doorAt(2.2, 1.2, 2.3, '#3a5a64'); board(3.05, 5.2, 0.8, '#1f3a4a', '#cfe4ea', 'QUÁN MƯA'); windowAt(-2.8, 4.1, 1.6, 1.1, { lit: true }); windowAt(1.2, 4.1, 1.6, 1.1); }, { extra: () => { awning(6, 2.8, '#2f5a6e'); for (const y of [-3, -0.8, 1.2]) { round(-1.7, y, 0, 0.05, 0.62, '#8f949c', {}); round(-1.7, y, 0.62, 0.34, 0.04, '#b9bfc6', {}); for (const s of [-1, 1]) box(-1.9, -1.5, y + s * 0.6 - 0.17, y + s * 0.6 + 0.17, 0, 0.42, '#a83a30', {}); } } });
house('truong_dh', 20, 6, 9, '#c9b896', () => { for (let v = 0.9; v < 8; v += 2.5) for (let u = -9.4; u < 8.6; u += 2.3) if (!(v < 2 && Math.abs(u) < 2.6)) windowAt(u, v, 1.5, 1.5, { plain: true, frame: '#6d563c', lit: rnd() < 0.2 }); rect(-2.4, 0, 4.8, 2.9, '#2a2228'); for (const u of [-2.4, -0.9, 0.7, 2.2]) rect(u, 0, 0.22, 2.9, '#e4d9c0'); board(2.95, 7.4, 0.62, '#7a2f28', '#f0e2c0', 'ĐẠI HỌC SƯ PHẠM'); });
house('ngan_hang', 7, 4.5, 4.6, '#b8bcc4', () => { rect(-2.9, 0, 5.8, 2.6, '#3a5470'); for (let u = -2.9; u < 2.9; u += 1.16) line([[u, 0], [u, 2.6]], 0.06, '#c9ced6'); poly([[-2.6, 0.2], [-1.2, 2.5], [-0.6, 2.5], [-2, 0.2]], '#cfe0f0', 0.2); board(2.9, 5, 0.7, '#20583c', '#e8f0e0', 'PHÒNG GIAO DỊCH'); });
house('dien_may', 6, 4.5, 6.4, '#a8785a', () => { rect(-2.6, 0, 5.2, 2.3, '#4a4a52'); for (let v = 0.1; v < 2.3; v += 0.11) line([[-2.6, v], [2.6, v]], 0.025, '#6f747c'); board(2.6, 4.6, 0.65, '#c9a24e', '#3a2418', 'ĐIỆN MÁY MINH'); windowAt(-2.2, 4, 1.5, 1.3, { lit: true }); windowAt(0.7, 4, 1.5, 1.3); });
house('ben_xe', 9, 3, 3.4, '#9a9a8a', () => { board(2.45, 6, 0.65, '#2f5a3c', '#f0e8c8', 'BẾN XE MIỀN TÂY'); windowAt(-3.6, 0.9, 1.8, 1, { lit: true }); rect(-1, 0, 4.6, 0.55, '#6d563c'); }, { roof: '#4a6a5a' });
house('cao_oc', 9, 5, 12.5, '#59607a', () => { for (let v = 0.8; v < 12; v += 1.9) for (let u = -4; u < 3.6; u += 1.6) windowAt(u, v, 1, 1.1, { lit: rnd() < 0.3 }); });

// ───────── đường, cây, đèn, xe, cầu, kênh ─────────
model('duong'); // một đoạn đường dài 12 m theo trục y: lề xa (x 3..5), lòng đường, lề gần
sheet('top', -6.2, 0, 0.008, 12.04, 11.4, '#4a474e', { ppu: 26, grain: 1, rim: '#4a474e' });
rect(-6, 0, 12, 3, '#8a8078'); rect(-6, 9.3, 12, 2.1, '#8a8078'); rect(-6, 3, 12, 0.14, '#b8b0a0'); rect(-6, 9.16, 12, 0.14, '#b8b0a0');
for (let u = -6; u < 6; u += 0.6) { line([[u, 0], [u, 2.9]], 0.02, '#6d635c', 0.7); line([[u, 9.4], [u, 11.4]], 0.02, '#6d635c', 0.7); }
for (let u = -5.6; u < 6; u += 3) rect(u, 6.05, 1.6, 0.13, '#c9b860', 0.85);
for (let k = 0; k < 90; k++) oval(rnd(-6, 5.4), rnd(3.2, 9), rnd(0.05, 0.5), rnd(0.04, 0.3), rnd() < 0.6 ? '#2f2c33' : '#6a666e', rnd(0.12, 0.35));
model('hem'); // đoạn đường ngang-dọc trải gạch tàu, dùng cho ngõ và sân
sheet('top', -3, 0, 0.006, 6, 6, '#6d5f58', { ppu: 28, grain: 1, rim: '#6d5f58' }); for (let v = 0; v <= 6; v += 0.5) line([[-3, v], [3, v]], 0.018, '#4a3f3a', 0.7); for (let u = -3; u <= 3; u += 0.5) line([[u, 0], [u, 6]], 0.018, '#4a3f3a', 0.55);
model('cay'); tube([[0, 0, 0], [0.05, 0.04, 1.1], [-0.04, -0.02, 2.0]], 0.13, '#54402f', { taper: 0.6, ppu: 24 }); ring(0, 0, 0.02, 0.42, 0.04, '#8a8078');
for (let k = 0; k < 22; k++) ball(rnd(-0.55, 0.55), rnd(-0.75, 0.75), rnd(2.0, 3.0), rnd(0.26, 0.45), pick(['#3f5a3c', '#4a6a44', '#355034', '#557a4a']), { ppu: 16, crease: 0.06, creasesize: 0.12 });
model('den_duong'); tube([[0, 0, 0], [0, 0, 3.6]], 0.05, '#3a3640'); tube([[0, 0, 3.6], [0.5, 0, 3.75]], 0.035, '#3a3640'); ball(0.55, 0, 3.66, 0.11, '#ffd58a', { tall: 0.8 }); glow(); rect(-0.4, 0, 0.8, 0.3, '#ffdf9e');
model('cot_dien'); tube([[0, 0, 0], [0, 0, 6]], 0.1, '#6a6660'); for (const z of [5.4, 5.8]) tube([[0, -0.6, z], [0, 0.6, z]], 0.03, '#4a4650'); for (const [y, z] of [[-0.5, 5.4], [0.3, 5.8]]) tube([[0, y, z], [0, y + 3, z - 0.5], [0, y + 6, z - 0.35]], 0.008, '#17141a'); rect(-0.2, 1.4, 0.4, 0.5, '#d9d0bc');
model('xe_may');
for (const dy of [-0.55, 0.55]) { tube(Array.from({ length: 21 }, (_, i) => [0, dy + Math.cos(i * Math.PI / 10) * 0.25, 0.28 + Math.sin(i * Math.PI / 10) * 0.25]), 0.045, '#1d1b20', { ppu: 32 }); tube(Array.from({ length: 17 }, (_, i) => [0, dy + Math.cos(i * Math.PI / 8) * 0.18, 0.28 + Math.sin(i * Math.PI / 8) * 0.18]), 0.012, '#a9b0b8', { ppu: 24 }); for (let k = 0; k < 8; k++) tube([[0, dy, 0.28], [0, dy + Math.cos(k * Math.PI / 4) * 0.18, 0.28 + Math.sin(k * Math.PI / 4) * 0.18]], 0.004, '#c9ced6', { ppu: 16 }); ball(0, dy, 0.28, 0.045, '#8f949c', { ppu: 24 }); }
for (const x of [-0.07, 0.07]) tube([[x, -0.55, 0.28], [x, -0.36, 0.72], [x * 0.6, -0.27, 0.98]], 0.022, '#c9ced6', { ppu: 24 }); strip([[-0.02, -0.82, 0.44], [0, -0.62, 0.62], [0, -0.38, 0.52]], [1, 0, 0], 0.13, '#2f4a7a', {});
soft(-0.13, 0.13, -0.36, 0.0, 0.34, 0.92, 0.1, '#3a5a94', {}); tube([[0, -0.1, 0.42], [0, 0.35, 0.36]], 0.09, '#2a2830', { ppu: 24 }); soft(-0.12, 0.12, 0.05, 0.75, 0.42, 0.68, 0.1, '#3a5a94', {}); tube([[0, 0.0, 0.74], [0, 0.3, 0.76], [0, 0.72, 0.8]], 0.085, '#1f1c22', { ppu: 32 }); ball(0, -0.4, 0.93, 0.085, '#e8e4d0', { ppu: 32 }); glow(); rect(-0.1, 0.03, 0.2, 0.08, '#fff0c8');
tube([[-0.3, -0.16, 1.04], [-0.12, -0.27, 1.0], [0.12, -0.27, 1.0], [0.3, -0.16, 1.04]], 0.018, '#2a2830', { ppu: 24 }); for (const s of [-1, 1]) { tube([[s * 0.2, -0.24, 1.02], [s * 0.26, -0.28, 1.2]], 0.006, '#2a2830', { ppu: 16 }); ball(s * 0.27, -0.28, 1.24, 0.045, '#5a6470', { ppu: 24 }); } tube([[-0.13, 0.15, 0.2], [-0.14, 0.75, 0.3]], 0.04, '#b9bec6', { ppu: 24 }); ball(0, 0.83, 0.66, 0.05, '#c0362c', { ppu: 24 }); box(-0.01, 0.01, 0.86, 0.88, 0.4, 0.56, '#efeadc', { all: true }); tube([[-0.06, 0.12, 0.3], [-0.2, 0.2, 0.02]], 0.014, '#8f949c', { ppu: 16 });
model('chau_cay'); potted(0, -0.35); potted(0.05, 0.3); round(-0.05, 0, 0, 0.13, 0.22, '#5f7a80', { taper: 1.2 }); for (let k = 0; k < 9; k++) ball(-0.05 + rnd(-0.12, 0.12), rnd(-0.12, 0.12), rnd(0.25, 0.42), rnd(0.04, 0.07), pick(['#d8748e', '#4a6a3a', '#5a7a44', '#e89aac']), { ppu: 16 });
model('thung_rac'); round(0, 0, 0, 0.24, 0.62, '#3f6a4a', { taper: 1.15, inner: '#1a1c1a' }); ball(0.38, 0.32, 0.16, 0.2, '#26262c', { crease: 0.07, creasesize: 0.12, tall: 0.8, ppu: 32 }); ball(0.3, -0.36, 0.13, 0.16, '#3a3a44', { crease: 0.06, creasesize: 0.1, tall: 0.8, ppu: 32 }); ball(0, 0, 0.62, 0.15, '#c9c3b2', { crease: 0.05, creasesize: 0.08, tall: 0.6, ppu: 32 });
model('ban_nuoc'); round(0, 0, 0, 0.2, 0.03, '#3a3a42', {}); round(0, 0, 0.03, 0.03, 0.42, '#8f949c', {}); round(0, 0, 0.45, 0.32, 0.03, '#b9c0c8', {}); for (const a of [0.4, 2.6, 4.4]) { const x = Math.cos(a) * 0.55, y = Math.sin(a) * 0.55; soft(x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0.24, 0.29, 0.05, '#a83a30', {}); for (const p of [-1, 1]) for (const q of [-1, 1]) tube([[x + p * 0.13, y + q * 0.13, 0], [x + p * 0.1, y + q * 0.1, 0.25]], 0.014, '#7a2a24', { ppu: 16 }); } round(-0.05, -0.08, 0.48, 0.035, 0.09, '#c9a86a', { inner: '#5a3020' }); round(0.1, 0.09, 0.48, 0.035, 0.09, '#d8e4e6', { inner: '#8a5a30' }); round(-0.08, 0.14, 0.48, 0.05, 0.1, '#6d3a2c', { taper: 0.8 });
model('lan_can'); for (let y = -3; y <= 3; y += 0.5) tube([[0, y, 0], [0, y, 0.95]], 0.03, '#7a7e86', { ppu: 24 }); for (const z of [0.55, 0.95]) tube([[0, -3, z], [0, 3, z]], 0.04, '#9aa0a8', { ppu: 24 });
sheet('front', 0, 0, 0, 6, 0.5, '#8a8078', { ppu: 16, solid: true }); // gờ bê tông chân lan can: chặn bước chân
model('ban_so'); box(-0.25, 0.25, -0.45, 0.45, 0, 0.8, '#7a5a3a', { top: '#8a6a48' }); round(0.12, 0.33, 0.8, 0.035, 0.1, '#5a7a94', {}); tube([[0.12, 0.33, 0.88], [0.1, 0.35, 0.99]], 0.006, '#b23a30');
model('so_mo'); box(-0.17, 0.1, -0.2, 0.2, 0.8, 0.83, '#e7e0cc', { all: true, top: '#f2ecdc' }); line([[0, -0.13], [0, 0.13]], 0.01, '#8a8078');
model('chan'); sheet('front', 0, 0, 0, 6, 0.6, '#6a5248', { ppu: 16, solid: true }); for (let v = 0; v < 0.6; v += 0.15) line([[-3, v], [3, v]], 0.012, '#3f302a', 0.8); // tường gạch thấp ở mép khu
model('chan_doc'); sheet('left', 0, 0, 0, 6, 0.6, '#6a5248', { ppu: 16, solid: true }); for (let v = 0; v < 0.6; v += 0.15) line([[-3, v], [3, v]], 0.012, '#3f302a', 0.8);
model('kenh'); sheet('top', -20, 0, 0.002, 24.04, 60, '#2c4660', { ppu: 14, rim: '#2c4660' }); for (let k = 0; k < 420; k++) { const u = rnd(-12, 10.2), v = rnd(0.3, 59); line([[u, v], [u + rnd(0.4, 1.8), v]], rnd(0.02, 0.06), pick(['#6a94b8', '#8fb0c8', '#1c3044']), rnd(0.25, 0.7)); }
model('mat_cau'); sheet('top', -3.6, 0, 0.01, 6.04, 7.2, '#5a5660', { ppu: 26, rim: '#5a5660' }); for (let u = -2.6; u < 3; u += 3) rect(u, 3.5, 1.5, 0.12, '#c9b860', 0.85); rect(-3, 0, 6, 0.3, '#a8a09a'); rect(-3, 6.9, 6, 0.3, '#a8a09a');
model('xe_ca_phe'); box(-0.3, 0.3, -0.7, 0.7, 0.35, 1.05, '#6d4a3a', { left: () => word(0, 0.2, 0.2, '#f0e2c0', 'CÀ PHÊ') }); for (const y of [-0.55, 0.55]) ring(-0.32, y, 0.2, 0.001, 0.2, '#201e24'); for (const y of [-0.66, 0.66]) tube([[0, y, 1.05], [0, y, 2.05]], 0.02, '#8f949c'); strip([[-0.55, 0, 2.0], [0.4, 0, 2.2]], [0, 1, 0], 1.6, '#a8483a', {}); for (let k = 0; k < 4; k++) round(0, -0.4 + k * 0.25, 1.05, 0.05, 0.18, '#d9d0bc', {});
model('sap_cho'); box(-0.5, 0.4, -1, 1, 0, 0.75, '#7a5a3a', {}); for (let k = 0; k < 40; k++) ball(rnd(-0.4, 0.3), rnd(-0.9, 0.9), 0.8 + rnd(0, 0.08), rnd(0.06, 0.1), pick(['#a8483a', '#c9a24e', '#4a6a44', '#d87a3a']), { ppu: 16 }); for (const y of [-0.6, 0.6]) round(-0.65, y, 0, 0.18, 0.26, '#b0906a', {});

// ───────── người để bắt chuyện: dựng đơn giản, sau này thay bằng nhân vật thật ─────────
function person(name, shirt, pants, hair, o = {}) {
  model('nguoi_' + name);
  const h = o.h ?? 1, z = v => v * h, skin = o.skin ?? '#dcae8e', w = (o.wide ?? 0.165) / 0.165, P = { ppu: 48 };
  for (const s of [-1, 1]) {
    tube([[0.01, s * 0.075, z(0.86)], [-0.015, s * 0.085, z(0.46)], [0.01, s * 0.09, 0.07]], 0.066 * w, pants, { ...P, taper: 0.78 }); soft(-0.15, 0.07, s * 0.09 - 0.048, s * 0.09 + 0.048, 0, 0.075, 0.04, '#26242a');
    // cả cánh tay là một đường liền từ trong vai ra tới cổ tay, không ghép khúc
    const arm = [[0.012, s * 0.115 * w, z(1.352)], [0.012, s * 0.168 * w, z(1.27)], [0.018, s * 0.196 * w, z(1.1)], [-0.012, s * 0.198 * w, z(0.98)], [-0.045, s * 0.186 * w, z(0.87)]];
    if (o.short) { tube(arm.slice(0, 3), 0.05, shade(shirt, 0.95), { ...P, taper: 1.04 }); tube(arm.slice(1), 0.034, skin, { ...P, taper: 0.76 }); } else tube(arm, 0.049, shade(shirt, 0.95), { ...P, taper: 0.76, crease: 0.004, creasesize: 0.12 });
    tube([arm[4], [-0.062, s * 0.18 * w, z(0.83)], [-0.07, s * 0.168 * w, z(0.775)]], 0.027, skin, { ...P, taper: 0.8 }); tube([[-0.064, s * 0.166 * w, z(0.845)], [-0.084, s * 0.15 * w, z(0.8)]], 0.011, skin, { ppu: 24 });
  }
  tube([[0.005, 0, z(0.84)], [0.005, 0, z(0.93)]], 0.116 * w, pants, P); // hông
  tube([[0.004, 0, z(0.9)], [0.002, 0, z(1.12)], [0.006, 0, z(1.41)]], 0.108 * w, shirt, { ...P, taper: 0.72, crease: 0.004, creasesize: 0.24 }); for (const s of [-1, 1]) tube([[0.002, s * 0.052 * w, z(0.9)], [0, s * 0.062 * w, z(1.12)], [0.006, s * 0.074 * w, z(1.375)]], 0.088 * w, shirt, { ...P, taper: 0.68 }); sheet('front', 0.002 - 0.109 * w, 0, z(0.94), 0.008, z(0.26), shade(shirt, 0.6), { rim: shade(shirt, 0.6) });
  tube([[0.01, -0.158 * w, z(1.315)], [0.006, -0.08 * w, z(1.36)], [0.004, 0, z(1.375)], [0.006, 0.08 * w, z(1.36)], [0.01, 0.158 * w, z(1.315)]], 0.05, shirt, P); // vai xuôi
  tube([[0.01, 0, z(1.34)], [0, 0, z(1.5)]], 0.043, shade(skin, 0.86), P); for (const s of [-1, 1]) tube([[0.045, s * 0.03, z(1.43)], [-0.02, s * 0.058, z(1.42)], [-0.075, s * 0.018, z(1.375)]], 0.014, shade(shirt, 1.18), { ppu: 24 });
  ball(0, 0, z(1.585), 0.098, skin, { tall: 1.14, ppu: 64 }); ball(-0.022, 0, z(1.51), 0.066, skin, { tall: 0.9, ppu: 48 }); for (const s of [-1, 1]) ball(0.012, s * 0.098, z(1.575), 0.02, shade(skin, 0.92), { tall: 1.3, ppu: 24 });
  ball(-0.1, 0, z(1.555), 0.012, shade(skin, 0.93), { tall: 1.4, ppu: 32 }); // mũi
  for (const s of [-1, 1]) {
    sheet('front', -0.104, s * 0.037, z(1.578), 0.034, 0.02, '#f4ece4', { shape: 'circle', yaw: s * 20, ppu: 260 }); oval(-0.009, 0.001, 0.018, 0.019, '#2a1c18'); oval(-0.002, 0.011, 0.005, 0.005, '#ffffff'); line([[-0.017, 0.013], [0, 0.021], [0.017, 0.013]], 0.005, '#1a1214');
    sheet('front', -0.103, s * 0.038, z(1.607), 0.044, 0.014, skin, { yaw: s * 20, ppu: 260, rim: skin }); line([[-0.018, 0.004], [0.002, 0.009], [0.018, 0.006]], 0.006, shade(hair, 0.9));
  }
  sheet('front', -0.089, 0, z(1.5), 0.05, 0.016, skin, { ppu: 260, rim: skin }); line([[-0.017, 0.008], [0, 0.005], [0.017, 0.008]], 0.0045, '#8a4a40');
  ball(0.024, 0, z(1.64), 0.112, hair, { tall: 0.86, ppu: 48 }); ball(0.045, 0, z(1.57), 0.092, hair, { tall: 1, ppu: 32 });
  for (let k = -3; k <= 3; k++) { const y = k * 0.03, side = Math.abs(k) / 3; tube([[0.01, y * 0.8, z(1.735) - side * 0.02], [-0.078 + side * 0.035, y * 1.12, z(1.69) - side * 0.015], [-0.1 + side * 0.055, y * 1.18 + 0.012, z(1.635) - side * (o.long ? 0.075 : 0.035)]], 0.024, shade(hair, 1 + (k % 2) * 0.12), { ppu: 48, taper: 0.35 }); }
  if (o.long) for (let k = -2; k <= 2; k++) tube([[0.06, k * 0.036, z(1.63)], [0.098, k * 0.044, z(1.42)], [0.085, k * 0.046, z(1.2)]], 0.04, shade(hair, 1 + (k % 2) * 0.12), { ppu: 40, taper: 0.55 });
  if (o.apron) { // tạp dề ôm người: hơi nhô ra trước thân, chừa lưng áo
    for (const s of [-1, 1]) { tube([[-0.03, s * 0.05 * w, z(0.64)], [-0.026, s * 0.05 * w, z(0.93)], [-0.024, s * 0.04 * w, z(1.22)]], 0.082 * w, o.apron, { ...P, crease: 0.004, creasesize: 0.2 }); tube([[-0.07, s * 0.055, z(1.2)], [-0.05, s * 0.062, z(1.36)], [0.02, s * 0.045, z(1.41)]], 0.009, shade(o.apron, 0.8), { ppu: 24 }); }
    tube([[-0.034, 0, z(0.64)], [-0.03, 0, z(0.93)], [-0.022, 0, z(1.2)]], 0.094 * w, o.apron, P); tube([[-0.02, -0.128 * w, z(0.98)], [-0.137 * w, 0, z(0.975)], [-0.02, 0.128 * w, z(0.98)]], 0.009, shade(o.apron, 0.72), { ppu: 24 });
  }
  if (o.glasses) { for (const s of [-1, 1]) tube(Array.from({ length: 11 }, (_, i) => [-0.112 + Math.abs(Math.cos(i * Math.PI / 5)) * 0.004, s * 0.038 + Math.cos(i * Math.PI / 5) * 0.024, z(1.587) + Math.sin(i * Math.PI / 5) * 0.02]), 0.0032, '#2a2226', { ppu: 24 }); tube([[-0.114, -0.014, z(1.592)], [-0.114, 0.014, z(1.592)]], 0.003, '#2a2226', { ppu: 24 }); }
}
person('loan', '#7a5a7a', '#33303a', '#6a6460', { apron: '#d9d0bc', h: 0.95, glasses: true });
person('vy', '#e4e0da', '#2c2a36', '#221a1c', { long: true, h: 0.96 });
person('hau', '#4a6a5a', '#3a3a42', '#17141a', { short: true, apron: '#5a3a2c' });
person('thao', '#c98a6a', '#4a3a4a', '#1f1619', { long: true, h: 0.94 });
person('quan', '#8fa3b8', '#2c2a30', '#4a4448', { glasses: true, wide: 0.18 });
person('nga', '#5a4a6a', '#2f2c33', '#4a3a34', { long: true, glasses: true });
person('sau', '#8a7a9a', '#4a444a', '#b0aaa4', { h: 0.9, wide: 0.18 });
person('minh', '#c9a24e', '#33303a', '#1d171a', { short: true, wide: 0.15 });
person('me', '#6a7a8a', '#2f2a30', '#8a8480', { h: 0.93 });
person('hanh', '#8a5a4e', '#3a3230', '#5d524c', { h: 0.92, long: true });
model('choi'); tube([[0, 0, 0.32], [0.12, 0.03, 1.25]], 0.013, '#b08a54', { ppu: 24 }); for (let k = -4; k <= 4; k++) tube([[0, k * 0.008, 0.36], [-0.05, k * 0.03, 0.02]], 0.014, k % 2 ? '#c9a05a' : '#a87f42', { ppu: 24, taper: 0.6 }); tube([[-0.004, -0.045, 0.27], [-0.004, 0.045, 0.27]], 0.022, '#8a3a30', { ppu: 24 });
model('thau_do'); round(0, 0, 0, 0.24, 0.2, '#4f7f95', {}); for (const [x, y, k, c] of [[-0.06, -0.06, 0.24, '#d8d2c4'], [0.05, 0.05, 0.26, '#7a90a8'], [-0.02, 0.09, 0.22, '#b8605a']]) soft(x - 0.13, x + 0.13, y - 0.1, y + 0.1, k - 0.05, k + 0.04, 0.03, c, {});
person('chin', '#a86a7a', '#3a3440', '#2a1f1a', { long: true, h: 0.95 });
person('duc', '#6d87a3', '#6a5b48', '#2a1f1a', { short: true, glasses: true });
person('an', '#2c2a31', '#4b4a3a', '#141014', { short: true, wide: 0.2, h: 1.06 });
person('bac1', '#8a9aa6', '#33303a', '#b8b2aa', { short: true, wide: 0.2, h: 0.97 }); person('bac2', '#7a6a5a', '#2f2a30', '#6a6460', { glasses: true });
person('non', '#2f3038', '#26262c', '#141216', { wide: 0.145 }); ball(0.012, 0, 1.672, 0.134, '#2c2c37', { tall: 0.8, ppu: 48 }); soft(-0.27, -0.06, -0.1, 0.1, 1.652, 1.672, 0.06, '#3a3a47', {}); ball(0.012, 0, 1.776, 0.014, '#3a3a47', { ppu: 24 });
person('di1', '#b0453a', '#33303a', '#17141a'); person('di2', '#3f6e8a', '#4a4650', '#2a1f1a', { long: true, h: 0.95 });

model('ghe_nhua'); box(-0.17, 0.17, -0.17, 0.17, 0.34, 0.4, '#a83a30', {}); for (const a of [-1, 1]) for (const b of [-1, 1]) tube([[a * 0.13, b * 0.13, 0], [a * 0.11, b * 0.11, 0.35]], 0.016, '#7a2a24');

// ───────── chỗ cũ: xe bún, xe hột vịt, quầy bánh bò, cổng trường cấp ba và gốc bàng ─────────
model('xe_bun'); box(-0.3, 0.3, -0.8, 0.8, 0.4, 0.95, '#5a7a8a', { left: () => word(0, 0.14, 0.22, '#f0e2c0', 'BÚN') }); for (const y of [-0.62, 0.62]) ring(-0.32, y, 0.22, 0.001, 0.22, '#201e24'); round(0, -0.35, 0.95, 0.24, 0.34, '#c9ced6', {}); for (let k = 0; k < 5; k++) round(0, 0.15 + k * 0.12, 0.95, 0.06, 0.08 + k % 2 * 0.04, '#e8e4d8', {}); 
model('xe_vit'); box(-0.25, 0.25, -0.5, 0.5, 0.35, 0.75, '#7a5a3a', {}); round(0, -0.15, 0.75, 0.2, 0.3, '#a9b0b8', {}); for (let k = 0; k < 9; k++) ball(rnd(-0.12, 0.12), 0.18 + rnd(0, 0.24), 0.8, 0.045, '#e8ddc8', { ppu: 24 }); for (const y of [-0.8, 0.85]) { box(-0.6, -0.3, y - 0.16, y + 0.16, 0.28, 0.33, '#3f6e8a', {}); }
model('cong_truong'); for (const y of [-2.2, 2.2]) box(-0.3, 0.3, y - 0.25, y + 0.25, 0, 1.3, '#c9b896', { all: true }); box(-0.32, -0.28, -1.5, 1.5, 0.55, 0.95, '#7a2f28', { left: () => word(0, 0.08, 0.23, '#f0e2c0', 'TRƯỜNG CẤP BA') }); for (let y = -1.9; y < 2; y += 0.22) tube([[0, y, 0.05], [0, y, 1.5]], 0.016, '#3a5a4a');
model('goc_bang'); tube([[0, 0, 0], [0.03, 0.02, 0.4], [-0.02, 0, 0.75]], 0.3, '#54402f', { taper: 0.75, ppu: 32 }); round(-0.02, 0, 0.75, 0.22, 0.02, '#c9a878', {}); for (let k = 0; k < 6; k++) { const a = k * 1.05; tube([[Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.12], [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.02]], 0.07, '#54402f', { taper: 0.4, ppu: 24 }); } for (let k = 0; k < 18; k++) sheet('top', rnd(-0.8, 0.6), rnd(-0.9, 0.9), 0.02, 0.1, 0.07, pick(['#a8483a', '#c9772e', '#b0603a']), { ppu: 40, shape: 'circle' });
person('bun', '#8a5a5a', '#3a3438', '#7a7470', { apron: '#c9bfa8', h: 0.93, wide: 0.19 });
person('tu', '#6a5a7a', '#2f2a30', '#8a8480', { h: 0.92, wide: 0.19 });
person('banhbo', '#5a7a6a', '#33303a', '#2a1f1a', { long: true, h: 0.94 });

life.models();
life.parked('xe_an', '#1f5a46');

// ───────── sắp đặt cả phường ─────────
const P = [];
// mâm giỗ ông ngoại An: bàn xếp thấp, bảy cái chén, lư hương, mấy cái ghế đẩu
model('mam_gio'); box(-0.36, 0.36, -0.5, 0.5, 0.4, 0.44, '#8a5a3a', { all: true, top: '#a9744c' }); for (const x of [-0.3, 0.3]) for (const y of [-0.43, 0.43]) tube([[x, y, 0], [x, y, 0.4]], 0.02, '#5a3a28', { ppu: 24 });
for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7 + 0.2; round(Math.cos(a) * 0.27, Math.sin(a) * 0.4, 0.44, 0.05, 0.05, '#f0ece2', { taper: 1.3, inner: '#f8f4ea' }); }
for (const [x, y, c] of [[-0.06, -0.17, '#c98a3a'], [0.09, 0.02, '#6a8a44'], [-0.08, 0.17, '#a8483a']]) { round(x, y, 0.44, 0.09, 0.025, '#e4e8ea', { taper: 1.15 }); for (let k = 0; k < 6; k++) ball(x + Math.cos(k * 1.05) * 0.045, y + Math.sin(k * 1.05) * 0.045, 0.475, 0.022, c, { ppu: 24 }); }
round(0.2, 0.34, 0.44, 0.035, 0.06, '#b8863a', {}); for (const d of [-0.012, 0, 0.012]) { tube([[0.2 + d, 0.34 + d, 0.49], [0.2 + d * 2, 0.34 + d * 2, 0.66]], 0.003, '#a83a30', { ppu: 24 }); }
for (const [x, y] of [[-0.62, -0.25], [-0.62, 0.3], [0.05, -0.78], [0.05, 0.8]]) { soft(x - 0.14, x + 0.14, y - 0.14, y + 0.14, 0.24, 0.29, 0.05, '#3f6e8a', {}); for (const p of [-1, 1]) for (const q of [-1, 1]) tube([[x + p * 0.12, y + q * 0.12, 0], [x + p * 0.1, y + q * 0.1, 0.25]], 0.014, '#2c4e64', { ppu: 16 }); }
const at = (m, x, y, yaw = 0) => P.push([m, x, y, yaw]);
const alleys = [], clutter = []; // đồ lề đường: đặt sau cùng, chừa cửa và người
const rowOf = (x, list, from) => { let y = from; for (const [m, w, gap = 0.4] of list) { at(m, x, y + w / 2); if (gap > 2 && x < 10) alleys.push(y + w + gap / 2); y += w + gap; } return y; };
for (let y = 0; y <= 240; y += 12) if (y < 96 || y > 144) at('duong', 0, y);
for (let y = 99; y < 144; y += 6) { at('mat_cau', 0, y); at('lan_can', -3.6, y); at('lan_can', 3.6, y); }
for (const y of [108, 132]) at('kenh', 0, y);
// khu A: nhà Khải, tiệm An, chợ, nhà mẹ Linh, nhà mẹ Khải
rowOf(5, [['nha_hai', 6], ['nha_khai', 6], ['sua_xe', 8], ['tap_hoa', 5.5, 4.4], ['nha_ba', 4.5], ['nha_tret', 7], ['nha_me', 5.5, 4.4], ['nha_hai', 6], ['nha_hanh', 7], ['nha_tret', 7]], -2);
rowOf(25, [['cao_oc', 9, 1], ['nha_ba', 4.5], ['nha_hai', 6], ['nha_tret', 7, 3], ['nha_ba', 4.5], ['nha_hai', 6], ['cao_oc', 9], ['nha_tret', 7], ['nha_hai', 6], ['nha_ba', 4.5], ['nha_ba', 4.5]], -2);
// khu B: quán Mưa, ngân hàng, điện máy, trường, trọ, bến xe
rowOf(5, [['nha_ba', 4.5], ['quan_mua', 8, 4.4], ['ngan_hang', 7], ['dien_may', 6, 4.4], ['truong_dh', 20, 4.4], ['nha_hai', 6], ['ben_xe', 9], ['nha_tret', 7]], 146);
rowOf(25, [['cao_oc', 9], ['nha_hai', 6], ['nha_ba', 4.5, 3], ['nha_tro', 12, 3], ['cao_oc', 9], ['nha_hai', 6], ['cao_oc', 9], ['nha_tret', 7], ['nha_ba', 4.5], ['cao_oc', 9]], 148);
// con đường sau (x 14..22) và các hẻm xuyên dãy nhà
for (let y = -1; y <= 246; y += 6) if (y < 96 || y > 144) at('hem', 18, y);
for (const y of alleys) for (const x of [6, 12]) at('hem', x, y);
for (let y = 2; y < 240; y += 11) if (y < 96 || y > 144) { if (y % 2) at('den_duong', -6.3, y + rnd(-1, 1)); at('lan_can', -6.4, y); at('lan_can', -6.4, y + 5.5); }
for (const y of [2.8, 20.4, 53, 78, 159.2, 176.5, 207, 219, 238]) at('cot_dien', 3.9, y);
for (let y = 8; y < 240; y += 23) if (y < 96 || y > 144) { at('den_duong', 15.2, y + 6); at('cay_xanh', 22.6, y + 2); }
for (const [x, y] of [[3.9, 4], [3.9, 24], [3.8, 58], [-4.3, 69], [15.3, 40], [3.9, 160], [3.9, 177], [-4.3, 206], [15.4, 172], [3.9, 232]]) at('xe_may', x, y);
for (const [m, x, y] of [['sap_cho', -5, 44], ['sap_cho', -5, 47.5], ['sap_cho', -5, 51], ['xe_ca_phe', 3.8, 183], ['nguoi_di2', -4.2, 46], ['nguoi_di1', 4.1, 196], ['nguoi_di2', 15.6, 215]]) at(m, x, y);
const near = (x, y) => P.some(q => Math.abs(q[1] - x) < 0.9 && Math.abs(q[2] - y) < 1.3);
for (let y = 1; y < 240; y += 4.3) if (y < 95 || y > 146) { const x = 4.45, v = y + rnd(-1, 1), m = pick(['chau_cay', 'thung_rac', 'ban_nuoc', 'chau_cay']); if (!near(x, v) && !near(x - 0.7, v)) clutter.push([m, x, v]); }
// tường thấp: mép phố, hai bờ kênh, hai đầu phường
for (let y = -3; y <= 249; y += 6) if (y < 96 || y > 144) { at('chan', -6.8, y); at('chan', 31, y); }
for (const y of [-6, 96, 144, 249]) for (const x of [-9.7, -6.7, 6.7, 12.7, 18.7, 24.7, 28]) at('chan_doc', x, y);
for (let y = 99; y < 144; y += 6) { at('chan', -3.7, y); at('chan', 3.7, y); }

// ───────── cửa vào và người để bắt chuyện ─────────
const objects = {}, npcs = [];
const door = (id, name, map, x, y, o = {}) => { objects[id] = { name, verb: o.verb ?? 'Vào', action: 'travel', map, at: [x, y, 1], size: [0.2, 1.3, 2], stand: [x - 0.75, y], ...o.extra }; };
const QUAT = { shape: 'card', size: [19, 17, 0.5], color: '#c9a566', at: [17, 1.5, 1.5], turn: [0, 0, 0] };
const talk = (id, name, x, y, who, o = {}) => {
  let model;
  if (who) { at('nguoi_' + who, x, y); model = `nguoi_${who}_${P.filter(p => p[0] === 'nguoi_' + who).length}`; }
  objects[id] = { ...(model && (o.after || o.until || o.real) ? { model, ...(o.stays || o.real && !o.until ? { stays: true } : {}) } : {}), name, verb: o.verb ?? 'Nói chuyện', action: 'talk', talk: o.talk ?? id, ...(o.real ? { cast: o.real, face: o.face ?? 0, ...(o.act ? { act: o.act } : {}), ...(o.holds ? { holds: o.holds } : {}) } : {}), at: [x, y, 1], size: [0.45, 0.55, 1.7], stand: [x - 0.55, y - 0.75], ...(o.after ? { after: o.after } : {}), ...(o.until ? { until: o.until } : {}) };
};
const find = (m, i = 0) => P.filter(p => p[0] === m)[i];
const front = (m, i, dy = 0) => { const p = find(m, i); return [p[1] - 0.1, p[2] + dy]; };
door('ve_phong', 'Phòng trọ của mình', 'phong_khai', ...front('nha_khai', 0));
door('vao_nha_hanh', 'Nhà cô Hạnh', 'nha_linh', 3.2, find('nha_hanh')[2], { extra: { cutscene: 'anh_tho', after: 'nhau', size: [0.3, 2, 2], stand: [2.6, find('nha_hanh')[2]] } });
door('nhau_o_an', 'Bàn nhậu trước tiệm An', 'ban_nhau', ...front('sua_xe', 0, -1), { verb: 'Ngồi xuống', extra: { cutscene: 'nhau_1', until: 'nhau' } });
door('vao_tro', 'Phòng số 2, chỗ Linh ở', 'tro_linh', ...front('nha_tro', 0, -2.15), { extra: { after: 'xong_duc' } });
talk('minh', 'Anh chủ tiệm điện máy', 3.9, find('dien_may')[2] + 1, 'minh', { after: 'dieu_tra', until: 'gap_minh', real: 'ns_minh' });
door('vao_quan', 'Quán Mưa', 'quan_mua', ...front('quan_mua', 0, 2.8), { extra: { after: 'xong_vy' } });
door('vao_minh', 'Trong tiệm của Minh', 'tiem_minh', ...front('dien_may', 0, -1.4), { extra: { after: 'xong_minh' } });
for (const [x, y] of [[3.6, find('ngan_hang')[2] - 2.6], [4.3, find('ngan_hang')[2] - 0.5]]) at('ghe_nhua', x, y);
talk('hau', 'Hậu, xe cà phê', 3.9, 185, 'hau', { after: 'xong_loan', until: 'gap_hau', stays: true, real: 'ns_hau' });
talk('thao', 'Thảo, ở ghế chờ', 3.9, find('ben_xe')[2] - 2, 'thao', { after: 'hen_thao', until: 'gap_thao', real: 'ns_thao' });
talk('co_chin', 'Cô chủ tạp hoá', 3.9, find('tap_hoa')[2] - 1.4, 'chin', { until: 'mo_so_sim', stays: true, real: 'ns_chin' });
talk('sau', 'Bà Sáu, chủ trọ', 24.1, find('nha_tro')[2] + 3.4, 'sau', { after: 'dung_tro', until: 'gap_sau', stays: true, real: 'sau', act: 'QUAT_MAT', holds: { right: QUAT } });
// giấy tờ nằm ngay ngoài phố
const sheetOf = (id, name, verb, at, stand, doc, o = {}) => { objects[id] = { name, verb, action: 'panel', panel: 'doc', doc, at, size: [0.4, 0.5, 0.4], stand, ...o }; };
sheetOf('so_no', 'Cuốn sổ tay trên thùng đá', 'Mở coi', [3.75, 182.6, 1.1], [3.05, 182.4], 'so_no', { after: 'gap_hau' });
at('ban_so', 3.8, find('tap_hoa')[2] + 1); at('so_mo', 3.8, find('tap_hoa')[2] + 1); sheetOf('so_sim', 'Cuốn tập bìa ố dầu', 'Lật coi', [3.7, find('tap_hoa')[2] + 1, 0.85], [3, find('tap_hoa')[2] + 1], 'so_sim', { after: 'mo_so_sim', model: 'so_mo_1' });
at('ban_so', 3.8, find('truong_dh')[2] + 8.6); at('so_mo', 3.8, find('truong_dh')[2] + 8.6); sheetOf('so_truc', 'Sổ trực ở bàn bảo vệ ký túc xá', 'Lật coi', [3.7, find('truong_dh')[2] + 8.6, 0.85], [3, find('truong_dh')[2] + 8.6], 'so_truc', { after: 'xong_nga' });
at('ban_so', 24.1, find('nha_tro')[2] + 4.6); at('so_mo', 24.1, find('nha_tro')[2] + 4.6);
sheetOf('hop_dong', 'Hộp bánh đựng giấy tờ', 'Mở coi', [24, find('nha_tro')[2] + 4.9, 0.85], [23.3, find('nha_tro')[2] + 5.0], 'hop_dong', { after: 'gap_sau' });
sheetOf('so_khach', 'Cuốn sổ khách', 'Lật coi', [24, find('nha_tro')[2] + 4.4, 0.85], [23.3, find('nha_tro')[2] + 4.2], 'so_khach', { after: 'gap_sau' });
door('vao_phong_quan', 'Phòng khoa, tầng trệt', 'phong_quan', ...front('truong_dh', 0, -1.6), { extra: { after: 'gap_thao' } });
door('vao_giang_duong', 'Giảng đường B, cô Nga', 'giang_duong', ...front('truong_dh', 0, 1.6), { extra: { after: 'xong_quan' } });
talk('me', 'Mẹ', 3.6, find('nha_me')[2] + 1.7, 'me', { after: 'xong_tro', until: 'xong_me', stays: true, real: 'ns_me' });
at('choi', 2.45, find('nha_hanh')[2] - 2.35, 20); at('thau_do', 3.75, find('nha_me')[2] + 1.15);
talk('cong_xanh', 'Cổng xanh', 2.5, find('nha_hanh')[2] - 1.9, 'hanh', { verb: 'Gõ cổng', after: 'xong_dung', until: 'het', real: 'ns_hanh' });
objects.cong_xanh.name = 'Cô Hạnh đang quét sân';
talk('cho', 'Chị bán hàng ở chợ', -4.2, 46, null, { verb: 'Hỏi thăm' });

at('xe_bun', -4.8, 36); at('xe_vit', -4.8, 13); at('sap_cho', -5, 55); at('cong_truong', -5.8, 76); at('goc_bang', -5.6, 79.6);
talk('bun', 'Cô bán bún đầu chợ', -4.3, 37.3, 'bun', { verb: 'Ăn tô bún', real: 'ns_bun' });
talk('tu', 'Bà Tư bán hột vịt, má thằng An', -4.3, 14.3, 'tu', { verb: 'Ghé', real: 'ns_tu' });
talk('banh_bo', 'Sạp bánh bò', -4.3, 55, 'banhbo', { verb: 'Mua', real: 'ns_banhbo' });
talk('an_ke', 'An đang rửa tay', 3.9, find('sua_xe')[2] + 1.5, 'an', { after: 'nhau', until: 'xong_ngankeo', real: 'an', act: 'RUA_CHEN' });
objects.goc_bang = { name: 'Gốc bàng ngoài cổng trường', verb: 'Đứng lại', action: 'travel', map: 'pho', cutscene: 'chia_tay', after: 'nhau', until: 'chia_tay', at: [-5.4, 79.2, 1], size: [0.6, 0.8, 2], stand: [-4.5, 79], arrive: [-4.5, 79] };

const [, , shop] = find('sua_xe');
talk('gio_ngoai', 'Mâm giỗ ông ngoại An', 3.9, shop - 2.2, 'tu', { verb: 'Vô ngồi', after: 'ran_2', until: 'gap_thao', real: 'ns_tu' });
objects.gio_ngoai.gone = 'di_gio'; // ăn xong thì dọn mâm
objects.tu.elsewhere = 'gio_ngoai'; // bữa giỗ bà Tư bỏ sạp về nấu, không đứng hai nơi
at('mam_gio', 3.75, shop - 1.1);
objects.mam_gio = { model: 'mam_gio_1', name: 'Mâm cơm giỗ', verb: 'Nhìn', action: 'say', who: '', says: ['Bảy cái chén. Có một cái úp.', 'Nhang mới cháy được một phần ba.'], at: [3.75, shop - 1.1, 0.4], size: [0.8, 1, 0.5], stand: [2.8, shop - 1.1], after: 'ran_2', until: 'gap_thao', gone: 'di_gio' };
at('xe_an', 3.8, shop - 3.6);
objects.xe_an = { model: 'xe_an_1', name: 'Chiếc xe An cưng', verb: 'Nhìn', action: 'say', who: 'An', says: ['Đừng đụng, mới đánh bóng.', 'Tiền công đầu đời của tao đó.', 'Bữa nào chở ba đứa đi biển.'], at: [3.8, shop - 3.6, 0.6], size: [0.6, 1.6, 1.1], stand: [3.0, shop - 3.6], until: 'gap_loan' };
objects.cho_xe = { name: 'Chỗ trước tiệm', verb: 'Nhìn', action: 'say', who: 'Khải', says: ['Còn vết nhớt. Hồi trước chỗ này có cái gì ta?'], at: [3.8, shop - 3.6, 0.1], size: [0.6, 1.6, 0.4], stand: [3.0, shop - 3.6], after: 'gap_loan' };

for (const [m, x, y] of clutter) if (!near(x, y) && !Object.values(objects).some(o => Math.abs(o.at[1] - y) < 1.5 && Math.abs(o.at[0] - x) < 2)) at(m, x, y);

// ───────── ký ức rỉ ra khi đi ngang ─────────
const echoes = [];
const echo = (id, map, x, y, r, lines, o = {}) => echoes.push({ id, map, at: [+x.toFixed(2), +y.toFixed(2)], r, ...o, lines });
echo('dau_hem', 'pho', 0.5, find('nha_khai')[2] + 4, 1.6, ['Khải ngó ra đầu hẻm. Chiều nào cũng ngó.', 'Không ai sắp về cả.']);
echo('toi_nha', 'pho', -4.5, 68, 3, ['Một người mẹ: Đi đâu thì đi, tới nhà nhớ nhắn nghe chưa.', 'Khải đứng lại giữa lề đường một lúc.']);
echo('cong_truong', 'pho', -4.5, 76, 2.4, ['Phượng chưa tới mùa. Cây bàng ngoài cổng người ta cưa rồi, còn cái gốc.'], { after: 'nhau' });
// đường chỉ dưới chân dắt tới đây (data/story/guide, mục drift): không ai nói vì sao
echo('re_bang', 'pho', -4.4, 79.2, 2.2, ['Khải: Ủa. Mình đang đi đâu mà rẽ qua đây?', 'Cái gốc bàng. Hai chân tự đứng lại đúng một chỗ.'], { after: 'lech_bang' });
echo('re_cau', 'pho', -3.1, 111, 2.2, ['Lan can chỗ này tróc sơn một khoảng, vừa đúng hai bàn tay.', 'Phải đứng đây nhiều lắm mới tróc được vậy.'], { after: 'lech_cau' });
echo('qua_cau', 'pho', 0, 102, 4, ['Khải: Lạ. Ở đây hoài mà chưa qua cây cầu này.', 'An: Má mày không cho. Chở mày là bả đi vòng cả cây số.'], { after: 'dieu_tra' });
echo('cot_den', 'pho', -4.2, find('quan_mua')[2] + 2, 3, ['Đứng dưới cột đèn này coi được nguyên cái quầy.', 'Ai đứng đây thì người trong quán khó mà thấy.'], { after: 'xong_vy' });
echo('ky_tuc', 'pho', 3.9, find('truong_dh')[2] + 8, 2.6, ['Cầu thang ký túc xá kế bên. Bậc thứ ba hơi lún.', 'Đêm nào đi lên cũng nghe tiếng.'], { after: 'gap_hau' });
echo('hai_o', 'pho', 24, find('nha_tro')[2] - 6, 3, ['Chị bán bánh mì: Hai ổ hả em? Hồi trước có cậu chiều nào cũng mua hai ổ.', 'Khải: Một thôi.', 'Tay nó đã cầm hai.'], { after: 'xong_duc' });
echo('dem_1', 'phong_khai', 2.3, 0.6, 1.2, ['Khải ngủ gục trên ghế hồi nào không hay. Đèn chỗ tấm bảng còn bật.'], { after: 'dem_1' });
echo('dem_2', 'phong_khai', 2.3, 0.6, 1.2, ['Lại ngủ quên. Cổ mỏi muốn gãy.'], { after: 'dem_2' });
echo('dem_3', 'phong_khai', 2.3, 0.6, 1.2, ['Ba giờ sáng. Khải đứng trước tấm bảng, không nhớ mình ra khỏi giường.'], { after: 'dem_3' });
echo('so_khach', 'pho', 23.3, find('nha_tro')[2] + 3.4, 2.2, ['An: Tháng Sáu năm đó tao đang chở hàng ngoài Quy Nhơn. Tới Tết mới về.', 'Khải gấp cuốn sổ lại, hơi nhanh.'], { after: 'so_khach' });
echo('tap_hoa', 'pho', 3, find('tap_hoa')[2], 2, ['Khải: Tiệm này hồi đó có bà già bán, cái gì cũng ghi sổ.', 'An: Mày nhớ dai dữ. Tao còn không nhớ mặt bả.'], { after: 'gap_loan' });
echo('toi_roi', 'phong_khai', 1.3, 0.65, 0.5, ['Khải: …Tới rồi.', 'Nó đứng chờ chừng ba giây.'], { after: 'nhau' });
echo('dong_ho', 'nha_linh', 0.25, -26.4, 1.3, ['Trên đầu tủ, cái đồng hồ đứng kim quay mặt vô trong.', 'Khải không cần lật cũng biết kính nứt.']);
echo('lo_than', 'nha_linh', 1.15, -16.6, 1.2, ['Cô Hạnh: Hồi lớp Chín nó ôm cái điện thoại của bác, mặt đỏ như cái lò than.']);
// An đứng trước tiệm gọi lại (data/talk/ran_*): bốn lần, mỗi lần xa thêm một chút
for (const [id, after, until] of [['ran_1', 'xong_minh', 'gap_vy'], ['giup_1', 'xong_vy', 'gap_loan'], ['ran_2', 'gap_loan', 'gap_thao'], ['ran_3', 'xong_thao', 'xong_quan'], ['ran_4', 'gap_sau', 'xong_me']])
  for (const [k, x, y, r] of [['', 2.6, find('sua_xe')[2], 3.2], ['_duong', -1.5, find('sua_xe')[2] + 1, 3.4]]) echoes.push({ id: id + k, map: 'pho', at: [x, +y.toFixed(2)], r, after, until: id, before: until, talk: id });
echoes.push({ id: 'giup_2', map: 'pho', at: [0, 178], r: 3.6, after: 'gap_hau', until: 'giup_2', before: 'hen_thao', talk: 'giup_2' });
fs.writeFileSync(path.join(root, 'data/story/ky_uc.json'), JSON.stringify({ spots: echoes }, null, 1) + '\n');

// ───────── cây cối, đồ đạc: chừa cửa, chừa chỗ đứng và đồ đã đặt ─────────
const FLAT = new Set(['duong', 'hem', 'kenh', 'mat_cau', 'chan', 'chan_doc', 'nen_xi', 'nen_co']);
const free = (x, y, r) => !P.some(q => !FLAT.has(q[0]) && !/^(nha_|tap_hoa|sua_xe|quan_|truong_|ngan_|dien_|ben_|cao_)/.test(q[0]) && Math.abs(q[1] - x) < r && Math.abs(q[2] - y) < r + 0.4)
  && !Object.values(objects).some(o => Math.abs(o.stand[0] - x) < r + 0.3 && Math.abs(o.stand[1] - y) < r + 0.5 || Math.abs(o.at[0] - x) < r + 0.3 && Math.abs(o.at[1] - y) < r + 0.7);
life.scatter(at, free, { alleys });

// ───────── chỗ núp dọc lề bên kia đường, xe bánh mì, ghế đá: đoạn theo Vy (data/tail/vy) ─────────
model('bang_quang_cao'); // tấm bảng quảng cáo đặt đất, che vừa ba cái lưng
const adPoster = (w, h, bg, big, small) => { rect(-w / 2 + 0.07, 0.07, w - 0.14, h - 0.14, bg); fade(-w / 2 + 0.07, 0.07, w - 0.14, h * 0.5, INK, 0.25, 6); word(0, h * 0.62, 0.155, '#fff2d0', big); word(0, h * 0.44, 0.1, '#ffe0a0', small); for (let k = 0; k < 7; k++) oval(rnd(-w / 2, w / 2 - 0.4), rnd(0.1, h - 0.4), rnd(0.15, 0.5), rnd(0.05, 0.2), INK, 0.08); line([[w * 0.2, h - 0.1], [w * 0.27, h - 0.34], [w * 0.22, h - 0.5]], 0.012, '#d8cfc0', 0.6); };
sheet('back', 0.04, 0, 0.22, 1.7, 1.55, '#7a3a34', { ppu: 72, solid: true }); adPoster(1.7, 1.55, '#a8443a', 'KHAI TRƯƠNG', 'mua một tặng một');
sheet('front', -0.04, 0, 0.22, 1.7, 1.55, '#8a7a62', { ppu: 56 }); for (const u of [-0.72, 0, 0.66]) rect(u, 0, 0.09, 1.55, '#6a583f'); for (const v of [0.18, 1.2]) rect(-0.85, v, 1.7, 0.1, '#75624a'); for (const u of [-0.67, 0.05, 0.71]) for (const v of [0.23, 1.25]) oval(u - 0.012, v - 0.012, 0.024, 0.024, '#2a2830'); fade(-0.85, 0, 1.7, 0.6, INK, 0.35, 6);
for (const y of [-0.7, 0.7]) { tube([[0, y, 0], [0, y, 1.8]], 0.035, '#4a4048', { ppu: 24 }); tube([[-0.4, y, 0.02], [0, y, 0.9]], 0.022, '#4a4048', { ppu: 24 }); }
model('xe_ba_gac'); // xe ba gác chở thùng, cột dây
box(-0.45, 0.45, -1.1, 1.0, 0.42, 0.5, '#5a6a72', {}); for (const y of [-0.75, 0.6]) for (const x of [-0.47, 0.47]) ring(x, y, 0.3, 0.001, 0.28, '#201e24');
for (const [y0, y1, z0, z1, c] of [[-1.05, -0.3, 0.5, 1.05, '#a88458'], [-0.28, 0.4, 0.5, 1.12, '#9a7850'], [0.42, 0.98, 0.5, 0.98, '#b08c5e'], [-1.0, -0.12, 1.05, 1.62, '#b08c5e'], [-0.08, 0.62, 1.12, 1.7, '#a27e54']]) box(-0.4, 0.4, y0, y1, z0, z1, c, { all: true, front: () => { rect((y0 - y1) / 2, (z1 - z0) * 0.44, y1 - y0, 0.06, '#d8c49a', 0.8); rect(-0.1, 0.08, 0.2, 0.12, '#e8dcc0', 0.7); } });
sheet('front', 0, -0.2, 0.5, 1.5, 1.08, '#6a4f36', { ppu: 8, solid: true, grain: 0 }); // tấm chắn va chạm, giấu trong ruột thùng
model('ket_bia'); // mấy chồng két nước ngọt
for (const [y, n, c] of [[-0.42, 6, '#a8382e'], [0.02, 6, '#2f6a4a'], [0.46, 6, '#a8382e']]) for (let k = 0; k < n; k++) box(-0.18, 0.18, y - 0.2, y + 0.2, k * 0.27, k * 0.27 + 0.25, shade(c, 0.9 + (k * 7 % 3) * 0.07), { all: k > 3, front: () => { rect(-0.12, 0.08, 0.24, 0.07, INK, 0.45); word(0, 0.17, 0.05, '#f0e2c0', 'BIA'); } });
sheet('front', 0, 0, 0, 1.24, 1.55, '#2a2428', { ppu: 8, solid: true, grain: 0 });
model('xe_banh_mi');
box(-0.3, 0.3, -0.75, 0.75, 0.35, 0.95, '#c9a03a', { left: () => word(0, 0.2, 0.16, '#7a2a20', 'BÁNH MÌ'), front: () => { word(0, 0.24, 0.24, '#7a2a20', 'BÁNH MÌ'); } }); for (const y of [-0.55, 0.55]) ring(-0.32, y, 0.2, 0.001, 0.2, '#201e24');
sheet('front', -0.3, 0, 0.95, 1.4, 0.5, '#bcd0cc', { ppu: 80 }); for (let k = 0; k < 9; k++) { const u = -0.58 + (k % 5) * 0.27 + (k > 4 ? 0.12 : 0), v = k > 4 ? 0.2 : 0.06; oval(u, v, 0.24, 0.12, '#c8843a'); oval(u + 0.03, v + 0.05, 0.16, 0.05, '#e8b468'); line([[u + 0.05, v + 0.04], [u + 0.19, v + 0.08]], 0.01, '#8a5220'); } rect(-0.7, 0, 0.03, 0.5, '#8f949c'); rect(0.67, 0, 0.03, 0.5, '#8f949c'); rect(-0.7, 0.47, 1.4, 0.03, '#8f949c');
for (const y of [-0.7, 0.7]) tube([[0, y, 0.95], [0, y, 2.05]], 0.02, '#8f949c'); strip([[-0.6, 0, 2.0], [0.4, 0, 2.22]], [0, 1, 0], 1.7, '#d8b040', {});
model('o_banh_mi'); tube([[0, -0.13, 0.05], [0, 0, 0.065], [0, 0.13, 0.05]], 0.045, '#c8843a', { ppu: 160, taper: 0.7 }); sheet('top', -0.07, 0, 0.012, 0.3, 0.15, '#e8e0cc', { ppu: 120 });
const COVER = [['bang_quang_cao', 169], ['ket_bia', 176], ['xe_ba_gac', 183.2], ['bang_quang_cao', 190.5], ['ket_bia', 197.4], ['bang_quang_cao', 206.6]];
for (const [m, y] of COVER) { for (let i = P.length - 1; i >= 0; i--) if (!FLAT.has(P[i][0]) && Math.abs(P[i][1] + 3.3) < 1.7 && Math.abs(P[i][2] - y) < 2.4 && !['lan_can', 'den_duong', 'vach_sang', 'nap_cong', 'vung_nuoc', 'day_co'].includes(P[i][0])) P.splice(i, 1); at(m, -2.95, y); }
for (let i = P.length - 1; i >= 0; i--) if (P[i][1] > 3 && P[i][1] < 4.8 && P[i][2] > 192.9 && P[i][2] < 197 && !FLAT.has(P[i][0]) || P[i][1] > 3 && P[i][1] < 4.8 && P[i][2] > 204.4 && P[i][2] < 206.4 && !FLAT.has(P[i][0])) P.splice(i, 1);
for (let i = P.length - 1; i >= 0; i--) if (P[i][1] < -3.4 && P[i][2] > 201 && P[i][2] < 214 && !FLAT.has(P[i][0]) && !['lan_can', 'chan'].includes(P[i][0])) P.splice(i, 1); // khoảng trống cho máy quay lúc bị bắt
at('xe_banh_mi', 3.95, 194.8); at('nguoi_bac1', 4.55, 194.8); at('ghe_da', 4.15, 205.4); at('o_banh_mi', 4.13, 205.2);
objects.o_banh_mi = { model: 'o_banh_mi_1', name: 'Ổ bánh mì trên ghế đá', verb: 'Nhìn', action: 'say', who: 'An', says: ['Còn nóng.', 'Không ai lấy đâu. Mà đừng có lấy.', 'Để đó đi.'], at: [4.1, 205.2, 0.5], size: [0.5, 0.8, 0.5], stand: [3.3, 205.2], after: 'gap_vy', until: 'gap_hau' };
// chỗ ba đứa hẹn núp trước khi theo Vy
objects.rinh = { name: 'An và Đức đang núp', verb: 'Ngồi xuống cạnh tụi nó', action: 'talk', talk: 'rinh', at: [-3.9, 168.7, 1], size: [0.8, 1.6, 1.4], stand: [-3.75, 170.4], after: 'xong_minh', until: 'rinh' };

// ───────── ghi ra ─────────
put('', 'map.new pho', 'map.theme cinema', 'map.spawn at=2.4,' + find('nha_khai')[2] + ',0', 'map.bounds -6.8 26 -5 250', 'map.view 8 14.5 2.3 27 32');
put('map.look sight=38 follow=1 density=0.011 reach=16 vignette=0.4 skyTop=#3f4f86 skyBottom=#f0a878 ambient=#b0a0ac key=#ffcf9e fog=#b98a86 ground=#4a4442 cloudLight=#ffe2bc cloudDark=#a0708c clouds=0.75 city=0.7 hole=0.62');
// hai đầu phường: phố còn chạy tiếp sau hàng rào, đi tới cùng cũng không thấy bãi trống. Đặt sau cùng cho mã đồ cũ khỏi đổi.
for (const [from, to] of [[-46, -4], [243, 292]]) {
  for (let y = from < 0 ? -48 : 252; y < (from < 0 ? 0 : 288); y += 12) at('duong', 0, y);
  for (let y = from; y < to; y += 6) at('hem', 18, y);
  for (const x of [5, 25]) { let y = from; for (let k = 0; ; k++) { const [m, w] = [['nha_tret', 7], ['nha_ba', 4.5], ['cao_oc', 9], ['nha_hai', 6]][(k + x) % 4]; if (y + w > to) break; at(m, x, y + w / 2); y += w + 0.4; } }
  for (let y = from + 3; y < to; y += 7) { at('cay_xanh', -9, y); at('cay_xanh', 12, y + 2); at('cay_xanh', 31.5, y + 4); }
}
const count = {};
for (const [m, x, y, yaw] of P) put(`map.place ${m} at=${+x.toFixed(2)},${+y.toFixed(2)},0${yaw ? ` yaw=${yaw}` : ''} id=${m}_${count[m] = (count[m] ?? 0) + 1}`);
put('save', 'map.open phong_khai', 'save');
g.flush('pho', 'phố đi bộ: khu nhà Khải, cây cầu, khu trọ của Linh');

const khai = JSON.parse(fs.readFileSync(path.join(root, 'data/room/phong_khai.json')));
const room = { begin: { pose: 'stand' }, look: { ink: khai.look.ink, person: khai.look.person, form: 0, cel: 5, paint: 3, detail: 1.1 }, outfits: { detective: 'detective_pho' }, mood: khai.mood, items: khai.items, things: khai.things, idle: {}, objects, traffic: life.lanes, ...require('./troi_pho.cjs'),
  panels: { phone: khai.panels.phone } };
fs.writeFileSync(path.join(root, 'data/room/pho.json'), JSON.stringify(room, null, 1) + '\n');

// bản đồ điện thoại: đứng dọc, khu A ở dưới, khu B ở trên
const paper = (x, y) => [+(42 + x * 1.7).toFixed(1), +(122 - y * 0.47).toFixed(1)];
const nodes = {}, spot = (id, x, y) => { nodes[id] = paper(x, y); return id; };
const places = [];
const place = (id, name, note, obj, o = {}) => {
  const p = obj ? objects[obj].stand : o.at, y = p[1];
  spot(id, p[0] > 10 ? 18 : 6, y); spot('d_' + id, 0, y);
  places.push({ id, name, node: id, note, at: p.map(v => +v.toFixed(2)), go: o.go ?? { phong_khai: 'ra_pho' }, ...(o.after ? { after: o.after } : {}), y });
};
place('nha', 'Phòng trọ', 'Chỗ mình ở.', 've_phong', { go: { nha_linh: 'cua_ve' } });
place('tiem', 'Tiệm sửa xe An', 'Đầu hẻm.', 'nhau_o_an', { go: { phong_khai: 'di_nhau' } });
place('cho', 'Chợ Lò Gốm', 'Bánh ướt ngon, đông từ năm giờ.', 'cho');
place('me', 'Nhà mẹ', 'Lâu rồi chưa ghé.', 'me');
place('linh', 'Nhà cô Hạnh', 'Đức ghim chỗ này vào nhóm chat.', 'vao_nha_hanh', { go: { phong_khai: 'di_nha_linh' }, after: 'nhau' });
place('dien_may', 'Điện máy Minh', 'Minh giờ bán đồ điện.', 'minh', { after: 'dieu_tra' });
place('bank', 'Phòng giao dịch', 'Vy làm ở đây.', 'rinh', { after: 'xong_minh' });
place('nuoc', 'Quán Mưa', 'Linh từng làm ở đây.', 'vao_quan', { after: 'dieu_tra' });
place('cafe', 'Xe cà phê Hậu', 'Người pha chế cũ.', 'hau', { after: 'xong_loan' });
place('ben', 'Bến xe miền Tây', 'Thứ Bảy, ghế chờ.', 'thao', { after: 'hen_thao' });
place('tap_hoa', 'Tạp hoá đầu hẻm', 'Bán đủ thứ, có sim.', 'co_chin', { after: 'nhau' });
place('dh', 'Đại học Sư phạm', 'Trường của Linh.', 'vao_phong_quan', { after: 'dieu_tra' });
place('tro', 'Trọ bà Sáu', 'Phòng số 2.', 'vao_tro', { after: 'dieu_tra' });
const along = id => places.map(p => ({ p, id: id + p.id, y: p.y })).sort((a, b) => a.y - b.y);
const streets = [
  { name: 'Đường Bờ Kênh', path: along('d_').map(a => a.id) },
  { name: 'Đường Sau Chợ', path: places.filter(p => nodes[p.id][0] > 60).sort((a, b) => a.y - b.y).map(p => p.id) },
  ...places.map(p => ({ name: 'Hẻm ' + Math.round(p.y), path: ['d_' + p.id, p.id] })),
].filter(s => s.path.length > 1);
// đường sau nối ra đường lớn ở hai đầu
spot('s_a', 18, 30); spot('s_b', 18, 188); spot('t_a', 0, 30); spot('t_b', 0, 188);
streets[0].path = [...along('d_').map(a => [a.id, a.y]), ['t_a', 30], ['t_b', 188]].sort((a, b) => a[1] - b[1]).map(a => a[0]);
streets.push({ name: 'Hẻm 112', path: ['t_a', 's_a', ...places.filter(p => nodes[p.id][0] > 60 && p.y < 110).map(p => p.id)] }, { name: 'Hẻm 47', path: ['t_b', 's_b', ...places.filter(p => nodes[p.id][0] > 60 && p.y > 110).map(p => p.id)], avoid: 4 });
for (const p of places) delete p.y;
fs.writeFileSync(path.join(root, 'data/city/pho.json'), JSON.stringify({ title: 'Phường Bảy và khu Đại học', metres: 2.1, walk: 80, nodes, streets, places,
  home: { phong_khai: 'nha', ban_nhau: 'tiem', nha_linh: 'linh', pho: 'nha', tro_linh: 'tro', quan_mua: 'nuoc', tiem_minh: 'dien_may', phong_quan: 'dh', giang_duong: 'dh' } }, null, 1) + '\n');
console.log('Đặt', P.length, 'mô hình,', Object.keys(objects).length, 'chỗ tương tác');

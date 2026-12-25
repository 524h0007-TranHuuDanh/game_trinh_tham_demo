// Sinh scripts/ban_nhau.paper: bàn nhậu khuya trước tiệm sửa xe của An.
// Chạy: node scripts/dung_ban_nhau.cjs rồi gõ lệnh run scripts/ban_nhau.paper
// +x sâu vào màn hình, +y sang phải. Khải ngồi ở (1.15, 0), An (0.75, -0.8), Đức (0.75, 0.8).
const g = require('./giay.cjs');
const { n, put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, ring, round, strip, can, finish } = g;
const { age, plant, slipper, bottle } = require('./do_nha.cjs');

put('map.new ban_nhau', 'map.theme studio', 'map.spawn at=1.15,0,0', 'map.bounds -0.6 1.9 -2.2 2.2', 'map.view 4 5 1.3');

// ═════ nền xi măng, tường, cửa cuốn ═════
model('nhau_nen');
sheet('top', -2.6, 0, 0.005, 9, 5.6, '#4a4648', { grain: 1, ppu: 80 });
for (let i = 0; i < 150; i++) { const u = rnd(-4.3, 4.1), v = rnd(0.2, 5.3); oval(u, v, rnd(0.03, 0.22), rnd(0.02, 0.14), pick(['#3a373a', '#565154', '#2f2c31']), rnd(0.15, 0.5)); }
for (let u = -3.3; u < 4; u += 1.7) line([[u, 0.1], [u + rnd(-0.1, 0.1), 5.4]], 0.008, '#2f2c31', 0.6);
oval(-1.1, 2.6, 2.2, 1.5, '#8a6a48', 0.16); oval(-0.7, 2.9, 1.4, 1.0, '#a8825a', 0.18); // vũng sáng bóng đèn
for (let i = 0; i < 26; i++) { const u = rnd(-1.6, 1.4), v = rnd(2.2, 3.6); oval(u, v, 0.018, 0.012, pick(['#b8a478', '#8a5a40', '#c9bfa8']), 0.8); } // vỏ đậu phộng
oval(2.1, 3.3, 0.55, 0.35, '#14121a', 0.55); oval(2.25, 3.42, 0.25, 0.14, '#3f4a6a', 0.35); // vũng nhớt

const W = '#6b5a55';
sheet('front', 2.75, 0, 0, 8.6, 3.4, W, { grain: 0.5, ppu: 72 }); age(-4.3, 4.3, 0.1, 3.4, 90);
for (let v = 0.12; v < 3.3; v += 0.16) { line([[-4.3, v], [4.3, v]], 0.006, '#4c3e3c', 0.55); for (let u = -4.3 + (Math.round(v / 0.16) % 2) * 0.2; u < 4.3; u += 0.4) line([[u, v], [u, v + 0.16]], 0.006, '#4c3e3c', 0.45); }
fade(-4.3, 0, 8.6, 0.7, INK, 0.35); fade(-4.3, 1.7, 8.6, 1.7, INK, 0.55, 8, false);
sheet('front', 2.77, 0, 3.4, 14, 6, '#141a2c', { ppu: 8 });
for (let i = 0; i < 70; i++) ball(2.74, rnd(-4.2, 4.2), rnd(3.5, 5.2), rnd(0.006, 0.014), '#c9d2e8', { ppu: 16 });
// hai vách hẻm hai bên: máy quay chéo không lộ ra ngoài map
for (const s of [-1, 1]) {
  box(-3.2, 2.76, s * 3.5 - 0.05, s * 3.5 + 0.05, 0, 5.2, '#5c4f4c', { all: true });
  for (let v = 0.16; v < 3.4; v += 0.32) tube([[-3.2, s * 3.44, v], [2.75, s * 3.44, v]], 0.004, '#463a39');
}
// cửa cuốn tiệm kéo lưng chừng, trong tiệm còn một bóng đèn
sheet('front', 2.73, -1.25, 0, 2.1, 2.3, '#1c1a20', { ppu: 80 }); fade(-1.05, 0, 2.1, 1.2, '#5a4434', 0.55); for (let i = 0; i < 5; i++) { const u = -0.8 + i * 0.4; rect(u, 0.55, 0.28, 0.035, '#4a3a30'); for (let k = 0; k < 3; k++) oval(u + k * 0.08, 0.59, 0.06, rnd(0.06, 0.14), pick(['#7a6a52', '#54606a', '#6a4438'])); } for (let k = 0; k < 7; k++) line([[-0.9 + k * 0.28, 1.45], [-0.9 + k * 0.28, 1.15 - rnd(0, 0.2)]], 0.018, '#8f9298', 0.7);
sheet('front', 2.7, -1.25, 1.55, 2.14, 0.75, '#6f747c', { grain: 0.4 }); for (let v = 0.04; v < 0.75; v += 0.075) { line([[-1.07, v], [1.07, v]], 0.016, '#4a4e56', 0.9); line([[-1.07, v + 0.02], [1.07, v + 0.02]], 0.006, '#a8adb6', 0.6); } age(-1.05, 1.05, 0, 0.7, 20);
box(2.66, 2.75, -2.36, -2.28, 0, 2.32, '#3a3640', { all: true }); box(2.66, 2.75, -0.22, -0.14, 0, 2.32, '#3a3640', { all: true });
// bảng hiệu sơn tay
sheet('front', 2.66, -1.25, 2.36, 2.1, 0.46, '#b8973f', { roll: -0.6 }); rect(-1.0, 0.04, 2.0, 0.38, '#2f4a6a');
const word = (u, v, h, color, letters) => { let x = u; const P = { S: [[1, 1], [0, 1], [0, .5], [1, .5], [1, 0], [0, 0]], U: [[0, 1], [0, 0], [1, 0], [1, 1]], A: [[0, 0], [.5, 1], [1, 0], [.8, .42], [.2, .42]], X: [[0, 0], [1, 1], [.5, .5], [0, 1], [1, 0]], E: [[1, 1], [0, 1], [0, .5], [.7, .5], [0, .5], [0, 0], [1, 0]], N: [[0, 0], [0, 1], [1, 0], [1, 1]], ' ': [] }; for (const c of letters) { const p = P[c] || []; if (p.length) line(p.map(([a, b]) => [x + a * h * 0.6, v + b * h]), h * 0.13, color); x += h * 0.82; } };
word(-0.86, 0.12, 0.22, '#e8dcb8', 'SUA XE AN');
line([[-0.86 + 0.22 * 0.82 * 1.3, 0.36], [-0.86 + 0.22 * 0.82 * 1.45, 0.41]], 0.022, '#e8dcb8'); // dấu hỏi của chữ Sửa
// cửa sổ nhà bên còn sáng
for (const [y, z] of [[1.55, 1.5], [3.0, 1.9]]) { sheet('front', 2.72, y, z, 0.62, 0.7, '#3a2e30', {}); rect(-0.27, 0.04, 0.54, 0.62, '#c99a5a'); glow(); rect(-0.27, 0.04, 0.54, 0.62, '#d8a862', 0.6); rect(-0.02, 0.04, 0.04, 0.62, '#3a2e30'); rect(-0.27, 0.33, 0.54, 0.03, '#3a2e30'); poly([[-0.27, 0.66], [-0.02, 0.66], [-0.2, 0.3], [-0.27, 0.34]], '#8a4a4a', 0.8); }
// dây điện, dây bóng đèn
tube([[2.6, -4, 3.05], [2.6, -1, 2.92], [2.6, 2, 3.0], [2.6, 4, 2.85]], 0.008, '#17141a'); tube([[2.6, -4, 2.92], [2.6, 0, 2.99], [2.6, 4, 3.1]], 0.006, '#17141a');

model('nhau_den');
{ const pts = []; for (let i = 0; i <= 16; i++) { const y = -2.2 + i * 0.275; pts.push([1.75, y, 2.12 - Math.sin(Math.PI * (i % 8) / 8) * 0.17]); } tube(pts, 0.006, '#201c22');
  for (let i = 1; i < pts.length; i += 2) { const [x, y, z] = pts[i]; tube([[x, y, z], [x, y, z - 0.05]], 0.008, '#35303a'); ball(x, y, z - 0.08, 0.03, '#ffd58a', { tall: 1.25 }); glow(); rect(-0.1, 0, 0.2, 0.07, '#ffdf9e'); } }

// ═════ đồ tiệm: xe máy dựng chân chống, chồng vỏ xe, thùng đồ nghề ═════
model('nhau_xe');
{ const x = 2.1, y = 1.65;
  for (const dy of [-0.52, 0.52]) { tube(Array.from({ length: 25 }, (_, i) => [x, y + dy + Math.cos(i * Math.PI / 12) * 0.25, 0.27 + Math.sin(i * Math.PI / 12) * 0.25]), 0.045, '#1d1b20'); ring(x, y + dy, 0.27, 0.001, 0.02, '#a9b0b8'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; tube([[x, y + dy, 0.27], [x, y + dy + Math.cos(a) * 0.2, 0.27 + Math.sin(a) * 0.2]], 0.004, '#8f949c'); } ball(x, y + dy, 0.27, 0.035, '#a9b0b8'); }
  tube([[x, y - 0.52, 0.27], [x, y - 0.3, 0.72], [x, y - 0.2, 0.9]], 0.03, '#8f949c'); tube([[x, y - 0.2, 0.9], [x, y - 0.14, 1.02]], 0.025, '#2b2830'); tube([[x - 0.16, y - 0.14, 1.02], [x + 0.1, y - 0.14, 1.03]], 0.016, '#2b2830');
  soft(x - 0.12, x + 0.12, y - 0.34, y - 0.06, 0.56, 0.8, 0.08, '#8a3a34', {}); soft(x - 0.11, x + 0.11, y - 0.06, y + 0.55, 0.6, 0.7, 0.05, '#24212a', {}); tube([[x, y - 0.1, 0.46], [x, y + 0.45, 0.55]], 0.09, '#8a3a34'); ball(x - 0.02, y + 0.05, 0.38, 0.13, '#6d7078', { tall: 0.8 }); tube([[x + 0.05, y + 0.1, 0.25], [x + 0.05, y + 0.75, 0.3]], 0.035, '#a9b0b8'); ball(x, y - 0.33, 0.85, 0.055, '#c9c6b8'); ball(x, y + 0.6, 0.66, 0.035, '#b0453a'); }
for (let i = 0; i < 4; i++) tube(Array.from({ length: 25 }, (_, k) => [2.35 + Math.cos(k * Math.PI / 12) * 0.24, -2.1 + Math.sin(k * Math.PI / 12) * 0.24, 0.07 + i * 0.13]), 0.062, i % 2 ? '#201e24' : '#28252c');
box(2.25, 2.55, -0.02, 0.5, 0, 0.3, '#8a3a34', { top: '#a04a40' }); for (const y of [0.05, 0.43]) tube([[2.4, y, 0.3], [2.4, y, 0.38]], 0.012, '#a9b0b8'); tube([[2.4, 0.05, 0.38], [2.4, 0.43, 0.38]], 0.012, '#a9b0b8');
for (const [y, a] of [[0.62, 0.3], [0.72, -0.2]]) { tube([[2.3, y, 0.012], [2.3 + Math.sin(a) * 0.3, y + Math.cos(a) * 0.3, 0.012]], 0.012, '#a9b0b8'); ring(2.3, y, 0.012, 0.022, 0.008, '#a9b0b8'); }
plant(2.45, 3.0, 0, 0.18, 0.34, 30, 0.36, 1.1); plant(2.5, -3.0, 0, 0.16, 0.3, 26, 0.34, 1);

// ═════ bàn inox thấp, mồi, ghế nhựa đỏ ═════
model('nhau_ban');
const TX = 0.55, TZ = 0.4;
box(TX - 0.24, TX + 0.24, -0.36, 0.36, TZ - 0.03, TZ, '#9aa0a8', { top: '#b9bfc6', all: true }); poly([[-0.34, 0.05], [-0.12, 0.05], [0.14, 0.43], [-0.1, 0.43]], '#e4e8ec', 0.25); ring(TX, 0.0, TZ + 0.002, 0.05, 0.002, '#8a9098');
for (const x of [TX - 0.2, TX + 0.2]) for (const y of [-0.31, 0.31]) tube([[x, y, 0], [x, y, TZ - 0.03]], 0.014, '#8f949c');
const plate = (x, y, r) => { round(x, y, TZ, r, 0.016, '#c9ccc4', { taper: 1.25, inner: '#dcded6' }); };
plate(TX - 0.05, -0.2, 0.085); for (let i = 0; i < 9; i++) { const y = -0.25 + rnd(0, 0.11), x = TX - 0.09 + rnd(0, 0.08); tube([[x, y, TZ + 0.022], [x + rnd(-0.03, 0.03), y + rnd(0.02, 0.07), TZ + 0.028]], 0.007, pick(['#c98a5a', '#b5743f', '#d9a86a'])); } // khô mực
plate(TX + 0.08, 0.17, 0.08); for (const [dx, dy] of [[-0.03, 0], [0.03, 0.02], [0, -0.035]]) ball(TX + 0.08 + dx, 0.17 + dy, TZ + 0.035, 0.027, '#cfc7b0', { tall: 1.2 }); // hột vịt lộn
round(TX - 0.12, 0.22, TZ, 0.028, 0.02, '#c9c6b8', { taper: 1.4, inner: '#3a2a20' }); plate(TX - 0.1, 0.06, 0.05); for (let i = 0; i < 12; i++) ball(TX - 0.1 + rnd(-0.03, 0.03), 0.06 + rnd(-0.03, 0.03), TZ + 0.022, 0.009, '#a8805a', { ppu: 32 });
for (const [y, x] of [[-0.04, TX + 0.13], [-0.11, TX + 0.11], [0.29, TX - 0.02]]) can(x, y, TZ, '#9aa6ae');
tube([[TX - 0.2, -0.05, TZ + 0.006], [TX - 0.2, 0.14, TZ + 0.006]], 0.004, '#7a5a3a'); tube([[TX - 0.18, -0.05, TZ + 0.006], [TX - 0.17, 0.14, TZ + 0.006]], 0.004, '#7a5a3a');
// xô đá, thùng bia, lon lăn dưới bàn
round(1.0, -0.42, 0, 0.11, 0.22, '#5a7a94', { taper: 1.25, inner: '#cfe0e8' }); for (let i = 0; i < 6; i++) ball(1.0 + rnd(-0.06, 0.06), -0.42 + rnd(-0.06, 0.06), 0.2, 0.03, '#dceaf0', { ppu: 32 });
box(1.3, 1.55, 0.3, 0.68, 0, 0.19, '#3f6a5c', { top: '#4f7a6c', left: () => { rect(-0.1, 0.05, 0.2, 0.09, '#d9cfae'); } });
for (const [x, y, a] of [[0.3, -0.45, 40], [0.75, 0.3, 120], [1.4, -0.7, 10], [0.2, 0.38, 80]]) can(x, y, 0, '#9aa6ae', a);
const stool = (x, y) => { const c = '#a83a30'; box(x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0.36, 0.4, c, { top: '#c04a3c', all: true }); for (const dx of [-0.13, 0.13]) for (const dy of [-0.13, 0.13]) tube([[x + dx * 1.18, y + dy * 1.18, 0], [x + dx, y + dy, 0.36]], 0.022, shade(c, 0.9)); ring(x, y, 0.401, 0.035, 0.004, shade(c, 0.6)); };
stool(1.3, 0); stool(0.95, -0.66); stool(0.95, 0.66);
slipper(0.3, -0.78, 0.008, 40, '#3f5a7a'); slipper(0.35, -0.68, 0.008, -15, '#3f5a7a');

// bánh kem giấu dưới gầm: đoạn diễn đưa lên mặt bàn (đường prop:banh_kem)
model('banh_kem');
round(TX - 0.02, -0.02, TZ, 0.105, 0.075, '#e8dfd0', { inner: undefined, paint: () => { for (let k = 0; k < 14; k++) oval(-0.33 + k * 0.047, 0.05, 0.035, 0.035, '#c9747a', 0.9); rect(-0.33, 0.012, 0.66, 0.012, '#7a4a3a'); } });
ring(TX - 0.02, -0.02, TZ + 0.076, 0.085, 0.011, '#f4ecdc'); for (const [dx, dy] of [[0, 0], [0.04, 0.03], [-0.035, 0.035], [0.02, -0.04]]) ball(TX - 0.02 + dx, -0.02 + dy, TZ + 0.085, 0.011, '#a8342e', { ppu: 32 });
for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = TX - 0.02 + Math.cos(a) * 0.055, y = -0.02 + Math.sin(a) * 0.055; tube([[x, y, TZ + 0.075], [x, y, TZ + 0.14]], 0.005, k % 2 ? '#6a94c4' : '#e8c46a'); ball(x, y, TZ + 0.155, 0.008, '#ffb45a', { tall: 1.7, ppu: 32 }); glow(); rect(-0.03, 0, 0.06, 0.035, '#ffc978'); }

finish('ban_nhau', 'bàn nhậu trước tiệm sửa xe của An');
// "save" ghi cả map đang mở thành map lúc vào game: trả về phòng Khải
require('fs').appendFileSync(require('path').join(__dirname, 'ban_nhau.paper'), 'map.open phong_khai\nsave\n');

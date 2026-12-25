// Bên trong Quán Mưa và tiệm điện máy của Minh. Chạy sau dung_pho.cjs (mượn hình người ở đó):
// node scripts/dung_trong.cjs rồi run scripts/trong.paper
const fs = require('fs'), path = require('path');
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, block, box, soft, tube, ball, round, strip } = g;
const stopHere = () => {}; // khối hộp đặc tự chặn đường, giữ tên để đọc biết món nào chắn lối
const { tiles, age, plant } = require('./do_nha.cjs');
const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f)));
const khai = read('data/room/phong_khai.json'), pho = read('data/room/pho.json');

const { W, paintWall, shell, beam, pane, roofs, stool, cup, table, bulb, fan, scatter, H } = require('./do_phong.cjs');

// ═════ Quán Mưa: quầy pha chế, cây cột, bàn số bảy khuất sau cột, cửa sổ mưa ═════
model('mua_vo');
shell(['#5f7f86', '#58767e', '#678890'], '#7fa3a6', '#37494f', { sun: () => { beam(1.6, 1.9, 0.9, 1.5, '#7f93c8', 3, 0.16); }, low: '#3f6468', back: () => {
  rect(-0.55, 1.35, 1.75, 1.05, '#4a3428'); rect(-0.49, 1.41, 1.63, 0.93, '#22302e'); for (let k = 0; k < 6; k++) { const v = 2.12 - k * 0.12; line([[-0.4, v], [-0.4 + rnd(0.4, 0.75), v]], 0.026, '#e8e4d8', 0.85); line([[0.72, v], [0.98, v]], 0.026, '#f0c890', 0.8); } oval(-0.3, 1.5, 0.6, 0.3, '#8fa89a', 0.12);
  for (let k = 0; k < 3; k++) { rect(1.55 + k * 0.32, 1.55 + (k % 2) * 0.12, 0.26, 0.34, '#4a3428'); rect(1.57 + k * 0.32, 1.57 + (k % 2) * 0.12, 0.22, 0.3, pick(['#8a7a9a', '#c98a6a', '#6a8a7a'])); }
}, side: () => {
  pane(-1.75, 1.0, 1.5, 1.25, '#3b4a6a', '#6a6f8a', { frame: '#33474a', out: (u, v, w, h) => { roofs(u, v, w, h); for (let k = 0; k < 60; k++) { const x = rnd(u, u + w), y = rnd(v + 0.15, v + h); line([[x, y], [x - 0.012, y - rnd(0.05, 0.16)]], 0.005, '#cfe4f0', rnd(0.25, 0.7)); } } });
  for (let k = 0; k < 17; k++) { if (k === 8) { for (const [a, b] of [[0, 0], [0.17, 0], [0, 0.21], [0.17, 0.21]]) rect(0.98 + a, 1.56 + b, 0.045, 0.02, '#d8c890'); continue; } const u = 0.15 + (k % 6) * 0.3 + rnd(-0.03, 0.03), v = 1.2 + Math.floor(k / 6) * 0.36 + rnd(-0.03, 0.03); rect(u, v, 0.21, 0.26, '#f0ece0'); rect(u + 0.02, v + 0.06, 0.17, 0.17, pick(['#8a7a9a', '#c98a6a', '#6a8a7a', '#b0906a'])); for (const s of [0.05, 0.11]) { oval(u + s, v + 0.12, 0.05, 0.06, '#d9ab8c'); rect(u + s - 0.01, v + 0.06, 0.07, 0.07, pick(['#e8e0d0', '#5a4a6a', '#a8483a'])); } }
} });
sheet('front', 3.955, -1.6, 2.22, 0.9, 0.3, '#152024', {}); glow(); line([[-0.36, 0.07], [-0.36, 0.23], [-0.29, 0.12], [-0.22, 0.23], [-0.22, 0.07]], 0.02, '#ff9ab0'); line([[-0.13, 0.23], [-0.13, 0.1], [-0.08, 0.06], [-0.02, 0.1], [-0.02, 0.23], [0.03, 0.27]], 0.02, '#ff9ab0'); line([[0.09, 0.06], [0.16, 0.23], [0.23, 0.06]], 0.02, '#ff9ab0'); for (const [a, b] of [[0.31, 0.2], [0.36, 0.12], [0.41, 0.21]]) line([[a, b], [a - 0.015, b - 0.06]], 0.016, '#8fd0ff');
model('mua_quay');
box(2.7, 3.12, -2.55, -0.72, 0, 0.96, '#5a3a2c', { left: () => { rect(-0.2, 0.08, 0.4, 0.8, '#6d4a36'); }, front: () => { for (let u = -0.9; u < 0.9; u += 0.12) { rect(u, 0.06, 0.105, 0.86, shade('#6d4a36', rnd(0.85, 1.12))); line([[u + 0.05, 0.1], [u + 0.05 + rnd(-0.02, 0.02), 0.88]], 0.003, '#3a241a', 0.6); } } }); box(2.64, 3.18, -2.6, -0.68, 0.96, 1.0, '#8a6448', { all: true, top: '#a27a58' }); stopHere(2.64, 3.18, -2.6, -0.68);
box(2.8, 3.02, -1.32, -1.13, 1.0, 1.03, '#2a2a30', { all: true }); rect(-0.08, 0.13, 0.16, 0.05, '#8fb09a'); for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) rect(-0.075 + b * 0.04, 0.02 + a * 0.035, 0.03, 0.025, '#c9c3b2'); // máy tính bấm
box(2.8, 3.0, -1.8, -1.52, 1.0, 1.035, '#3f6e9a', { all: true }); rect(-0.1, 0.04, 0.2, 0.05, '#e8e4d8', 0.85); box(2.82, 3.02, -2.28, -2.02, 1.0, 1.03, '#8a3a34', { all: true }); rect(-0.09, 0.07, 0.18, 0.05, '#efe7d0', 0.85); tube([[2.86, -1.95, 1.012], [2.98, -1.88, 1.012]], 0.007, '#2b4a86');
round(2.95, -0.9, 1.0, 0.09, 0.24, '#c9d9d4', { inner: '#e8c890' }); round(2.95, -0.9, 1.24, 0.095, 0.02, '#8a3a34', {}); for (let k = 0; k < 3; k++) ball(2.93 + k * 0.02, -0.93 + k * 0.03, 1.08 + k * 0.03, 0.03, '#d8a860');
model('mua_ke'); // kệ sau quầy: ly, lọ, máy pha
for (const [z, y0, y1] of [[1.35, -2.5, -0.75], [1.75, -2.5, -0.75]]) { box(3.72, 3.98, y0, y1, z, z + 0.03, '#6d4a36', { all: true }); for (const y of [y0 + 0.2, y1 - 0.2]) tube([[3.97, y, z - 0.18], [3.76, y, z]], 0.01, '#2a2a30'); }
for (let k = 0; k < 12; k++) cup(3.84 + (k % 2) * 0.05, -2.4 + k * 0.14, 1.38, pick(['#c9dde0', '#d9e6e4', '#b9d0d6'])); for (let k = 0; k < 9; k++) { const c = pick(['#7a3f2c', '#a8823f', '#4a6a44', '#8a3a4a', '#d8b06a']); round(3.85, -2.38 + k * 0.19, 1.78, 0.06, rnd(0.15, 0.23), c, { inner: shade(c, 1.4) }); }
box(3.4, 3.98, -2.5, -0.8, 0, 0.88, '#43595c', { all: true, top: '#8a9a9a' }); box(3.5, 3.85, -2.3, -1.72, 0.88, 1.24, '#a9afb4', { all: true, front: () => { rect(-0.25, 0.04, 0.5, 0.1, '#2a2a30'); for (const u of [-0.15, 0.1]) oval(u, 0.22, 0.07, 0.07, '#efe7d8'); rect(-0.03, 0.24, 0.03, 0.03, '#ff6a4a'); } }); round(3.6, -1.4, 0.88, 0.075, 0.2, '#d9dde0', { taper: 1.2 }); round(3.6, -1.05, 0.88, 0.09, 0.13, '#c0453a', { inner: '#5a3020' });
model('mua_cot'); box(2.13, 2.37, 0.78, 1.02, 0, H, '#a9b8b0', { all: true }); fade(-0.12, 0, 0.24, 0.8, INK, 0.3); box(2.1, 2.4, 0.75, 1.05, 0, 0.35, '#5f7f80', { all: true }); sheet('front', 2.125, 0.9, 1.35, 0.17, 0.24, '#e4d8b8', { roll: 3 }); for (let k = 0; k < 5; k++) line([[-0.06, 0.05 + k * 0.035], [0.05, 0.05 + k * 0.035]], 0.006, '#6a5a48');
model('mua_ban'); for (const [x, y] of [[1.45, -0.75], [1.05, 1.55]]) { table(x, y); stool(x, y - 0.56); stool(x + 0.1, y + 0.56); cup(x - 0.08, y + 0.05, 0.695, '#c9a86a'); }
model('mua_ban_bay'); table(3.2, 1.75); stool(3.45, 2.25, '#3f6e8a'); stool(3.3, 1.2, '#3f6e8a'); cup(3.13, 1.78, 0.695, '#d8bc94'); tube([[3.13, 1.78, 0.72], [3.16, 1.81, 0.86]], 0.005, '#e8604a'); sheet('front', 3.12, 1.95, 0.697, 0.1, 0.09, '#f0ece0', { pitch: 12 }); line([[-0.03, 0.07], [0.03, 0.07], [-0.01, 0.02]], 0.011, '#2a2226');
model('mua_den'); bulb(2.9, -1.6); bulb(1.3, -0.6, 2.0); bulb(3.15, 1.75, 1.95); fan(1.7, 0.4);
for (let k = 0; k < 14; k++) { ball(-0.1 + k * 0.29, W - 0.05, 2.38 - Math.sin(k * Math.PI / 3.5) * 0.05 - 0.05, 0.018, '#e8a858'); glow(); rect(-0.1, 0, 0.2, 0.05, '#ffe0a0'); }
model('mua_cay'); plant(3.65, -0.25, 0, 0.17, 0.34, 30, 0.36, 1.5); plant(3.7, 2.35, 0, 0.13, 0.24, 20, 0.28, 1.2); round(0.25, 2.25, 0, 0.15, 0.42, '#3a5a64', { inner: '#1a2024' }); for (let k = 0; k < 3; k++) { tube([[0.25 + k * 0.03, 2.22 + k * 0.03, 0.1], [0.2 + k * 0.05, 2.18 + k * 0.05, 0.78]], 0.022, pick(['#a8483a', '#2f3a5a', '#c9a24e'])); } // giỏ dù


// ═════ tiệm điện máy: tivi cũ, quạt, nồi cơm, dây nhợ, cửa sắt kéo nửa chừng ═════
model('minh_vo');
shell(['#8a7a68', '#80705e', '#948472'], '#b08a68', '#4a3c30', { sun: () => { beam(2.1, 1.9, 1.1, 1.0, '#ffb070', 1, 0.4); }, low: '#6d5a48', back: () => {
  for (let k = 0; k < 26; k++) { const u = rnd(-2.4, 2.3), v = rnd(1.1, 2.5); rect(u, v, rnd(0.06, 0.2), rnd(0.03, 0.09), pick(['#d8c49a', '#8a5a48', '#c9b088']), 0.35); }
}, side: () => { // cửa sắt cuốn, hở dưới một khoảng cho nắng lọt
  rect(-1.9, 0, 2.6, 2.45, '#4a4038'); for (let v = 0.62; v < 2.4; v += 0.075) { rect(-1.84, v, 2.48, 0.066, shade('#8f949a', rnd(0.86, 1.05))); line([[-1.84, v], [0.64, v]], 0.008, '#4a4e54'); } rect(-1.84, 0, 2.48, 0.6, '#f0b070'); rect(-1.84, 0, 2.48, 0.22, '#ffd49a'); rect(-1.84, 0.56, 2.48, 0.05, '#3a3c42'); rect(-0.75, 0.58, 0.3, 0.04, '#c9ced6');
  rect(1.0, 1.3, 0.42, 0.6, '#f0e8d4'); rect(1.0, 1.78, 0.42, 0.12, '#a8322a'); for (let a = 0; a < 5; a++) for (let b = 0; b < 6; b++) rect(1.04 + b * 0.06, 1.36 + a * 0.075, 0.03, 0.03, '#5a4a48', 0.7);
} });
model('minh_ke');
for (const z of [0.42, 0.98, 1.56, 2.12]) box(3.55, 3.98, -2.45, 0.75, z, z + 0.035, '#6a6e74', { all: true }); for (const y of [-2.45, -0.85, 0.75]) for (const x of [3.57, 3.96]) tube([[x, y, 0], [x, y, 2.45]], 0.018, '#4a4e54');
for (let k = 0; k < 4; k++) { const y = -2.05 + k * 0.76; box(3.6, 3.94, y - 0.3, y + 0.3, 1.015, 1.48, pick(['#3a3438', '#5a4434', '#4a4a52']), { all: true, front: () => { rect(-0.25, 0.06, 0.4, 0.35, '#17191f'); rect(0.19, 0.08, 0.07, 0.3, '#6a625a'); for (const v of [0.12, 0.2]) oval(0.2, v, 0.05, 0.05, '#c9c3b2'); } });
  sheet('front', 3.592, y - 0.05, 1.09, 0.36, 0.3, '#2a3f5c', { puff: 0.02 }); if (k !== 1) { glow(); rect(-0.18, 0, 0.36, 0.3, k === 2 ? '#7f93a8' : '#4a7a9a'); for (let m = 0; m < 26; m++) rect(rnd(-0.18, 0.12), rnd(0, 0.29), rnd(0.02, 0.09), 0.008, '#dfe9f0', rnd(0.15, 0.55)); } for (const s of [-1, 1]) tube([[3.75, y, 1.48], [3.72, y + s * 0.14, 1.555]], 0.005, '#a9afb8'); }
for (let k = 0; k < 6; k++) { const y = -2.2 + k * 0.55, c = pick(['#d9d3c4', '#c0675a', '#8fa9b4', '#d8c08a']); round(3.75, y, 0.455, 0.15, 0.24, c, { taper: 1.05, paint: () => { rect(-0.6, 0.06, 0.12, 0.07, '#2a2a30'); rect(-0.58, 0.08, 0.03, 0.03, '#ff7a4a'); } }); ball(3.75, y, 0.72, 0.025, '#2a2a30'); }
for (let k = 0; k < 7; k++) { const y = -2.25 + k * 0.46, d = rnd(0.28, 0.4); box(3.62, 3.92, y - d / 2, y + d / 2, 1.595, 1.595 + rnd(0.2, 0.42), pick(['#b08a5a', '#a07a4c', '#bf9a68']), { all: true, front: () => { rect(-d / 2, 0.1, d, 0.035, '#d8c49a', 0.7); rect(-0.05, 0.05, 0.1, 0.03, '#a8322a', 0.7); } }); }
for (let k = 0; k < 4; k++) box(3.62, 3.92, -2.3 + k * 0.7, -1.85 + k * 0.7, 2.155, 2.155 + rnd(0.22, 0.4), pick(['#b08a5a', '#8a6a48', '#c9a878']), { all: true });
const standFan = (x, y, c, h = 1.05) => { round(x, y, 0, 0.17, 0.045, c, { taper: 0.85 }); tube([[x, y, 0.04], [x, y, h - 0.1]], 0.02, '#a9afb8'); tube([[x + 0.12, y, h], [x - 0.02, y, h]], 0.055, c); for (const r of [0.07, 0.14, 0.205]) tube(Array.from({ length: 21 }, (_, i) => [x - 0.07, y + Math.cos(i * Math.PI / 10) * r, h + Math.sin(i * Math.PI / 10) * r]), 0.0045, '#c9ced6'); for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; tube([[x - 0.075, y + Math.cos(a) * 0.03, h + Math.sin(a) * 0.03], [x - 0.07, y + Math.cos(a) * 0.205, h + Math.sin(a) * 0.205]], 0.002, '#c9ced6'); } for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; strip([[x - 0.04, y + Math.cos(a) * 0.03, h + Math.sin(a) * 0.03], [x - 0.04, y + Math.cos(a) * 0.17, h + Math.sin(a) * 0.17]], [0.35, -Math.sin(a), Math.cos(a)], 0.1, shade(c, 1.2), {}); } ball(x - 0.085, y, h, 0.03, c); };
model('minh_quat'); standFan(2.9, -2.05, '#3f7a8a'); standFan(2.75, -1.45, '#c9b08a', 0.92); standFan(3.35, 1.35, '#8a4a44', 1.15); for (let k = 0; k < 5; k++) block3(1.0 + rnd(0, 0.15), 2.2, k);
function block3(x, y, k) { box(x, x + 0.5, y - 0.28, y + 0.24, k * 0.3, k * 0.3 + 0.29, shade('#a8804f', 1 - k * 0.04), { all: true, front: () => { rect(-0.26, 0.12, 0.52, 0.04, '#d8c49a', 0.7); rect(-0.14, 0.03, 0.12, 0.06, '#6a4a30', 0.6); } }); }
model('minh_quay'); box(2.3, 2.72, -0.25, 1.45, 0, 0.9, '#5a4434', { front: () => { for (const u of [-0.82, 0.02]) { rect(u, 0.1, 0.78, 0.7, '#3a4a52'); poly([[u + 0.05, 0.12], [u + 0.3, 0.78], [u + 0.45, 0.78], [u + 0.2, 0.12]], '#cfe4ee', 0.16); for (let k = 0; k < 6; k++) rect(u + 0.05 + k * 0.12, 0.14, 0.08, rnd(0.08, 0.2), pick(['#c9a24e', '#a8483a', '#8fa9b4', '#e4decb']), 0.8); } } }); box(2.27, 2.76, -0.28, 1.48, 0.9, 0.93, '#7f9aa4', { all: true, top: '#8fb0ba' }); stopHere(2.27, 2.76, -0.28, 1.48);
box(2.42, 2.45, 0.14, 0.46, 0.93, 1.19, '#8a6a48', { all: true }); sheet('front', 2.414, 0.3, 0.955, 0.27, 0.21, '#d8c09a', {}); for (const [u, c] of [[-0.08, '#6a7a8a'], [0, '#c9a24e'], [0.08, '#8a5a5a']]) { oval(u - 0.025, 0.1, 0.05, 0.06, '#d2a486'); rect(u - 0.03, 0, 0.06, 0.1, c); }
box(2.38, 2.62, 0.75, 1.05, 0.93, 0.98, '#2f3a34', { all: true, top: '#3f5a4c' }); for (let k = 0; k < 14; k++) rect(rnd(-0.13, 0.1), rnd(0.02, 0.2), rnd(0.015, 0.05), rnd(0.01, 0.03), pick(['#c9a24e', '#d9dde0', '#1d1a20'])); // bo mạch đang sửa
tube([[2.5, 0.95, 0.985], [2.4, 1.15, 0.95], [2.55, 1.3, 0.94]], 0.007, '#b23a30'); tube([[2.36, 1.18, 0.94], [2.5, 1.24, 0.95]], 0.012, '#c9a24e'); round(2.55, -0.1, 0.93, 0.04, 0.1, '#d9d0bc', { inner: '#5a3020' }); box(2.45, 2.52, 0.55, 0.69, 0.93, 0.945, '#26282e', { all: true });
model('minh_ao'); tube([[3.93, 1.62, 2.05], [3.93, 2.4, 2.05]], 0.014, '#5a4434'); tube([[3.9, 2.0, 2.02], [3.9, 2.0, 2.1]], 0.006, '#a9afb8'); sheet('front', 3.88, 2.0, 0.85, 0.62, 1.15, '#e0bc34', { wave: 0.035, waves: 3, crease: 0.02, creasesize: 0.12 }); line([[0, 0], [0, 1.12]], 0.012, '#a8882a'); poly([[-0.31, 1.15], [-0.31, 0.5], [-0.17, 1.0]], '#c9a42a', 0.8); poly([[0.31, 1.15], [0.31, 0.5], [0.17, 1.0]], '#c9a42a', 0.8); for (const v of [0.95, 0.75, 0.55]) oval(-0.02, v, 0.035, 0.035, '#f4ecc8');
model('minh_day'); for (let k = 0; k < 9; k++) { const y = -2.3 + k * 0.33, z = rnd(2.0, 2.35), c = pick(['#1d1a20', '#a8483a', '#c9b08a', '#3f5a7a']); tube(Array.from({ length: 17 }, (_, i) => [3.5, y + Math.cos(i * Math.PI / 8) * 0.09, z + Math.sin(i * Math.PI / 8) * 0.13]), 0.008, c); }
model('minh_den'); for (const y of [-0.7, 0.9]) tube([[2, y, H], [2, y, 2.5]], 0.006, '#1d1a20'); box(1.95, 2.05, -0.8, 1.0, 2.44, 2.5, '#c9ccc8', { all: true }); tube([[2, -0.72, 2.42], [2, 0.92, 2.42]], 0.02, '#eef4f8'); glow(); rect(-0.07, 0, 0.14, 1.7, '#f4f8ff');

// ═════ phòng thầy Quân: cửa sổ lá sách, tủ sắt, kệ hồ sơ, bàn, bộ trà ═════
model('quan_vo');
shell(['#8a7460', '#7f6a56', '#947e68'], '#a8ab94', '#4a3c30', { sun: () => { beam(1.7, 1.8, 1.2, 1.6, '#ffb878', 7, 0.36); }, low: '#6d7a66', back: () => {
  rect(-0.32, 1.35, 0.98, 0.66, '#5a3a2c'); rect(-0.27, 1.4, 0.88, 0.56, '#3a3038'); rect(-0.15, 1.8, 0.64, 0.12, '#7a2f28'); rect(-0.05, 1.85, 0.44, 0.02, '#f0e2c0'); for (let k = 0; k < 6; k++) { const u = -0.22 + k * 0.135; oval(u, 1.58, 0.065, 0.08, '#d2a486'); oval(u - 0.004, 1.625, 0.073, 0.045, '#2a2226'); rect(u - 0.018, 1.4, 0.1, 0.18, pick(['#7f8f6a', '#5a4a6a', '#8fa3b8', '#c9c0ae'])); }
  for (const [u, v] of [[0.86, 1.6], [0.86, 1.2]]) { rect(u, v, 0.4, 0.3, '#a8823f'); rect(u + 0.025, v + 0.025, 0.35, 0.25, '#f4ecd4'); for (let k = 0; k < 3; k++) line([[u + 0.08, v + 0.2 - k * 0.05], [u + 0.32, v + 0.2 - k * 0.05]], 0.009, k ? '#8a7a68' : '#a8322a'); oval(u + 0.27, v + 0.04, 0.06, 0.06, '#b23a30', 0.8); }
}, side: () => {
  pane(-1.45, 0.95, 1.75, 1.35, '#d88a5a', '#f4c084', { frame: '#6d5a44', out: roofs }); for (let v = 0.98; v < 2.28; v += 0.062) rect(-1.45, v, 1.75, 0.03, '#e8d8b4', 0.92); for (const u of [-1.2, 0.05]) line([[u, 0.95], [u, 2.3]], 0.01, '#8a7a5a');
  oval(0.75, 1.85, 0.36, 0.36, '#5a3a2c'); oval(0.78, 1.88, 0.3, 0.3, '#f4efe0'); line([[0.93, 2.03], [0.93, 2.14]], 0.014, '#2a2226'); line([[0.93, 2.03], [1.01, 1.98]], 0.016, '#2a2226');
} });
model('quan_tu'); box(3.42, 3.95, 1.3, 2.4, 0, 1.75, '#6f7f78', { all: true, front: () => { for (const u of [-0.54, 0.01]) { rect(u, 0.07, 0.53, 1.6, '#7f9088'); line([[u + 0.03, 0.1], [u + 0.03, 1.64], [u + 0.5, 1.64]], 0.007, '#a9b8b0'); for (let k = 0; k < 4; k++) rect(u + 0.13, 1.4 + k * 0.04, 0.27, 0.014, '#4a5852'); for (let k = 0; k < 9; k++) oval(u + rnd(0, 0.42), rnd(0.08, 0.4), rnd(0.02, 0.1), rnd(0.02, 0.07), '#8a5a3a', 0.4); } oval(-0.075, 0.84, 0.055, 0.055, '#d8d4c4'); rect(-0.055, 0.8, 0.016, 0.05, '#2a2a30'); for (const u of [-0.12, 0.05]) rect(u, 0.93, 0.025, 0.14, '#c9ccc8'); } }); stopHere(3.42, 3.95, 1.3, 2.4);
for (let k = 0; k < 8; k++) box(3.52, 3.86, 1.36 + k * 0.12, 1.46 + k * 0.12, 1.75, 2.05 + rnd(0, 0.06), pick(['#8a6a48', '#5a7a94', '#a8483a', '#6a7a5a']), { all: true, front: () => rect(-0.03, 0.12, 0.06, 0.1, '#efe7d0') });
model('quan_ke'); box(3.6, 3.97, -2.5, -0.85, 0, 2.15, '#4a3024', { left: () => {}, front: () => rect(-0.78, 0.05, 1.56, 2.04, '#2a1c18') }); for (const z of [0.45, 0.88, 1.31, 1.74]) { box(3.52, 3.62, -2.47, -0.88, z - 0.03, z, '#6d4a34', { all: true }); for (let y = -2.42; y < -1.0;) { const d = rnd(0.035, 0.075), h = rnd(0.24, 0.36); box(3.54, 3.62, y, y + d, z, z + h, pick(['#8a4a3a', '#4a6a7a', '#a8894e', '#5a6a4a', '#6a4a5a', '#c9b88a', '#3f4a5a']), { front: () => { rect(-d / 2 + 0.006, h * 0.62, d - 0.012, 0.035, '#e8dcb8', 0.7); } }); y += d + (rnd() < 0.12 ? 0.09 : 0.004); } }
model('quan_ban'); box(2.25, 2.95, -1.4, 0.4, 0, 0.72, '#5a3a28', { front: () => { rect(-0.88, 0.04, 1.76, 0.64, '#6b4630'); for (const u of [-0.85, 0.43]) { rect(u, 0.08, 0.42, 0.56, '#7a5238'); line([[u + 0.03, 0.12], [u + 0.39, 0.12], [u + 0.39, 0.6], [u + 0.03, 0.6], [u + 0.03, 0.12]], 0.008, '#4a2c1c'); } }, left: () => { for (const v of [0.08, 0.3, 0.5]) { rect(-0.3, v, 0.6, 0.18, '#7a5238'); rect(-0.05, v + 0.08, 0.1, 0.02, '#c9a85a'); } } }); box(2.2, 3.0, -1.45, 0.45, 0.72, 0.76, '#7f5638', { all: true, top: '#946844' }); stopHere(2.2, 3.0, -1.45, 0.45);
scatter(2.3, 2.6, -1.25, -0.75, 0.762, 5); pileUp(2.75, -1.2); round(2.72, 0.22, 0.76, 0.1, 0.012, '#8a3a2c', {}); round(2.75, 0.22, 0.772, 0.055, 0.09, '#6d3a2c', { taper: 0.8 }); tube([[2.75, 0.165, 0.83], [2.75, 0.12, 0.87]], 0.01, '#6d3a2c'); for (const y of [0.32, 0.14]) round(2.6, y, 0.772, 0.022, 0.03, '#f0ece0', { inner: '#a8783a' });
box(2.8, 2.83, -0.72, -0.42, 0.76, 0.99, '#5a3a2c', { all: true }); round(2.72, -0.3, 0.76, 0.035, 0.1, '#3f5a7a', { inner: '#1a1c20' }); for (const [a, b, c] of [[0, 0.02, '#a8322a'], [0.015, -0.015, '#2b4a86'], [-0.015, 0, '#1d1a20']]) tube([[2.72, -0.3, 0.8], [2.72 + a, -0.3 + b, 0.95]], 0.005, c);
round(2.45, -1.32, 0.76, 0.07, 0.02, '#2f3a34', {}); tube([[2.45, -1.32, 0.78], [2.48, -1.32, 1.05], [2.4, -1.2, 1.16]], 0.011, '#a8823f'); round(2.38, -1.15, 1.07, 0.1, 0.09, '#3f6a54', { taper: 0.45 }); ball(2.38, -1.15, 1.07, 0.035, '#ffe0a0'); glow(); rect(-0.2, 0, 0.4, 0.08, '#ffeec4');
function pileUp(x, y) { g.pile(x, y, 0.76, [0.035, 0.03, 0.045, 0.03]); }
stool(1.8, -1.0, '#5a6a5a'); stool(1.8, 0.05, '#5a6a5a');
model('quan_ho_so'); box(2.32, 2.64, -0.6, -0.12, 0.762, 0.78, '#c9a85a', { all: true, top: '#d4b468' }); sheet('top', 2.36, -0.48, 0.784, 0.18, 0.24, '#f2e9cc', { yaw: 4 }); line([[-0.045, 0.215], [0.05, 0.215]], 0.006, '#3a3038'); for (let k = 0; k < 7; k++) line([[-0.07, 0.03 + k * 0.022], [0.07 - (k % 3) * 0.02, 0.03 + k * 0.022]], 0.004, '#2b4a86'); sheet('top', 2.36, -0.24, 0.788, 0.18, 0.24, '#fbfaf5', { yaw: -6 }); for (let k = 0; k < 9; k++) line([[-0.07, 0.03 + k * 0.022], [0.06 - (k % 2) * 0.03, 0.03 + k * 0.022]], 0.0035, '#3a3038');
model('quan_cay'); plant(0.4, 2.2, 0, 0.18, 0.34, 34, 0.4, 1.6); fan(1.7, 0.2); tube([[3.75, -0.45, 0], [3.75, -0.45, 1.75]], 0.018, '#4a3024'); for (const s of [-1, 1]) tube([[3.75, -0.45, 1.65], [3.75, -0.45 + s * 0.13, 1.72]], 0.012, '#4a3024'); sheet('front', 3.7, -0.38, 0.95, 0.34, 0.72, '#4a5268', { crease: 0.03, creasesize: 0.1, wave: 0.02, waves: 3 });

// ═════ giảng đường B: bảng xanh, bục, bàn ghế dài, nắng chiều qua cửa sổ cao ═════
model('gd_vo');
shell(['#a08a6c', '#968062', '#aa9476'], '#c9bb94', '#5a4c38', { sun: () => { for (const x of [0.75, 1.9, 3.05]) beam(x, 1.9, 0.75, 1.0, '#ffb868', 1, 0.34); }, low: '#7d8f7a', tile: 0.5, back: () => {
  rect(-1.95, 0.95, 3.3, 1.3, '#5a3c28'); rect(-1.88, 1.02, 3.16, 1.16, '#2c4c40'); for (let k = 0; k < 14; k++) oval(rnd(-1.8, 0.6), rnd(1.1, 1.8), rnd(0.3, 0.8), rnd(0.1, 0.3), '#8fb0a0', 0.07); line([[-0.95, 2.03], [0.25, 2.03]], 0.03, '#f0f0e4', 0.9); line([[-0.95, 1.97], [0.25, 1.97]], 0.01, '#f0f0e4', 0.6); for (let k = 0; k < 7; k++) { const v = 1.83 - k * 0.1; line([[-1.7, v], [-1.7 + rnd(0.6, 1.2), v + rnd(-0.01, 0.01)]], 0.017, '#e4ece0', rnd(0.35, 0.85)); } oval(0.3, 1.3, 0.62, 0.5, '#f0e8c4', 0.85); oval(0.325, 1.325, 0.57, 0.45, '#2c4c40'); line([[0.61, 1.3], [0.61, 1.8]], 0.012, '#f0e8c4', 0.8); line([[0.35, 1.55], [0.88, 1.55]], 0.012, '#f0e8c4', 0.8); rect(-1.88, 0.95, 3.16, 0.03, '#8a6a48'); for (const u of [-1.2, -0.4, 0.5]) rect(u, 0.98, 0.09, 0.018, pick(['#f4f4ee', '#f0c8a8', '#f4f4ee']));
  oval(1.75, 1.95, 0.4, 0.4, '#4a3428'); oval(1.785, 1.985, 0.33, 0.33, '#f4efe0'); line([[1.95, 2.15], [1.87, 2.23]], 0.016, '#2a2226'); line([[1.95, 2.15], [1.95, 2.29]], 0.012, '#2a2226');
  rect(-1.6, 2.36, 2.6, 0.25, '#8a2f28'); for (let k = 0; k < 9; k++) rect(-1.45 + k * 0.265, 2.43, rnd(0.13, 0.2), 0.1, '#f0dc9a', 0.95);
}, side: () => { for (const u of [-1.95, -0.62, 0.71]) pane(u, 0.95, 1.05, 1.55, '#e8a068', '#ffd49a', { frame: '#7a8a78', out: (a, b, w, h) => { for (let k = 0; k < 16; k++) oval(a + rnd(-0.05, w - 0.25), b + rnd(-0.05, h * 0.4), rnd(0.18, 0.4), rnd(0.14, 0.3), pick(['#4a5a3c', '#5a6a40', '#6a7244']), 0.95); rect(a - 0.07, b - 0.07, 0.07, h + 0.14, '#7a8a78'); rect(a + w, b - 0.07, 0.07, h + 0.14, '#7a8a78'); rect(a - 0.07, b - 0.07, w + 0.14, 0.07, '#7a8a78'); } }); } });
model('gd_buc'); box(2.95, 4, -W, W - 0.05, 0, 0.13, '#7a5838', { top: '#8d6844' }); for (let u = -2.5; u < 2.5; u += 0.2) line([[u, 0], [u, 1.05]], 0.006, '#5a3c26', 0.7);
box(3.12, 3.55, 0.85, 1.95, 0.13, 0.9, '#5f4028', { front: () => { rect(-0.5, 0.06, 1, 0.65, '#74502f'); line([[-0.46, 0.1], [0.46, 0.1], [0.46, 0.67], [-0.46, 0.67], [-0.46, 0.1]], 0.012, '#4a2f1c'); } }); box(3.07, 3.6, 0.8, 2.0, 0.9, 0.94, '#86603c', { all: true, top: '#9c7248' }); stopHere(3.07, 3.6, 0.8, 2.0); scatter(3.15, 3.3, 1.55, 1.85, 0.942, 3); round(3.45, 1.0, 0.94, 0.035, 0.16, '#c9dde0', {}); round(3.45, 1.85, 0.94, 0.05, 0.14, '#a8483a', { inner: '#e8c0a8' });
model('gd_hop'); box(3.13, 3.4, 1.05, 1.42, 0.94, 1.12, '#a87e4c', { all: true, top: '#2a1c14', front: () => { rect(-0.15, 0.05, 0.3, 0.08, '#f4ecd4'); line([[-0.12, 0.09], [0.1, 0.09]], 0.012, '#2b4a86'); } }); for (let k = 0; k < 11; k++) sheet('front', 3.16 + k * 0.02, 1.235 + rnd(-0.02, 0.02), 1.04, 0.29, 0.13, pick(['#f6f1e0', '#f0e8c8', '#e8eef0', '#f4dcc8']), { roll: rnd(-3, 3) });
model('gd_ban');
for (const [x, y] of [[2.1, -1.55], [2.1, 1.55], [0.95, -1.55], [0.95, 1.55]]) { const c = shade('#a8804f', rnd(0.92, 1.06)); box(x, x + 0.38, y - 0.8, y + 0.8, 0.68, 0.72, c, { all: true, top: shade(c, 1.1) }); for (let k = 0; k < 9; k++) line([[rnd(-0.75, 0.4), rnd(0.04, 0.34)], [rnd(-0.1, 0.75), rnd(0.04, 0.34)]], 0.004, shade(c, 0.6), 0.45); box(x + 0.04, x + 0.34, y - 0.76, y + 0.76, 0.52, 0.54, shade(c, 0.6), { all: true }); for (const s of [-0.72, 0.72]) { box(x + 0.05, x + 0.33, y + s - 0.03, y + s + 0.03, 0, 0.68, '#5f6a62', { all: true }); } stopHere(x, x + 0.38, y - 0.8, y + 0.8);
  box(x - 0.46, x - 0.2, y - 0.75, y + 0.75, 0.4, 0.435, shade(c, 0.85), { all: true }); for (const s of [-0.62, 0.62]) for (const d of [-0.42, -0.24]) tube([[x + d, y + s, 0], [x + d, y + s, 0.4]], 0.018, '#5f6a62'); }
g.paper(2.15, -1.8, 0.722, 0.17, 0.24, 8, '#e4decb'); g.pile(2.28, 1.25, 0.72, [0.03, 0.025]); g.paper(1.0, -1.2, 0.722, 0.17, 0.24, -14, '#e4decb'); tube([[1.12, -1.05, 0.728], [1.18, -0.93, 0.728]], 0.005, '#2b4a86'); for (let k = 0; k < 4; k++) for (const s of [0, 0.022]) ball(1.05, 1.72 + k * 0.07 + s, 0.724, 0.004, '#2b4a86');
model('gd_den'); fan(1.5, -1.2); fan(1.5, 1.2);

// ═════ phim trường: mấy cảnh dựng riêng để chụp thành ảnh trong hồ sơ (map.open anh_…, rồi view.shot) ═════
const { word } = require('./chu_bang.cjs');
model('gio_vo'); // nhà ngoại Minh, trưa đám giỗ
shell(['#9a5a44', '#8f523e', '#a5644c'], '#c9b183', '#4a2f26', { low: '#7a9a8a', sun: () => beam(1.6, 1.9, 1.3, 1.9, '#fff0c0', 2, 0.45), back: () => {
  rect(-0.2, 1.42, 0.52, 0.78, '#f4efe0'); rect(-0.2, 2.0, 0.52, 0.2, '#b23a30'); word(0.06, 2.04, 0.11, '#f4e4c0', 'THÁNG 6'); word(0.06, 1.56, 0.36, '#b23a30', '7'); word(0.06, 1.45, 0.07, '#3a3038', 'THỨ SÁU');
  oval(-1.25, 1.72, 0.5, 0.5, '#5a3a2c'); oval(-1.21, 1.76, 0.42, 0.42, '#f6f1e2'); for (let k = 0; k < 12; k++) { const x = Math.sin(k * Math.PI / 6) * 0.17, y = Math.cos(k * Math.PI / 6) * 0.17; line([[-1 + x, 1.97 + y], [-1 + x * 0.88, 1.97 + y * 0.88]], 0.014, '#3a3038'); } line([[-1, 1.97], [-1.05, 2.06]], 0.024, '#2a2226'); line([[-1, 1.97], [-1.13, 1.9]], 0.016, '#2a2226');
}, side: () => pane(-1.5, 0.5, 1.5, 1.8, '#fff4cc', '#ffeab0', { frame: '#6d4a36', out: (u, v, w, h) => { for (let k = 0; k < 9; k++) oval(u + rnd(-0.1, w - 0.3), v + rnd(0, 0.7), rnd(0.3, 0.6), rnd(0.25, 0.5), pick(['#8aa85a', '#a0b868']), 0.8); } }) });
model('gio_tho'); box(3.35, 3.95, 0.85, 2.3, 0, 1.05, '#6a3526', { front: () => { for (const u of [-0.68, 0.02]) { rect(u, 0.12, 0.66, 0.78, '#7d4230'); line([[u + 0.05, 0.17], [u + 0.61, 0.17], [u + 0.61, 0.85], [u + 0.05, 0.85], [u + 0.05, 0.17]], 0.014, '#c9a24e', 0.7); } } }); box(3.75, 3.79, 1.35, 1.8, 1.05, 1.62, '#4a2a20', { front: () => { rect(-0.18, 0.05, 0.36, 0.47, '#c9c3b8'); oval(-0.09, 0.2, 0.18, 0.24, '#8f8a82'); rect(-0.14, 0.05, 0.28, 0.16, '#6a665f'); } }); round(3.55, 1.57, 1.05, 0.08, 0.1, '#c9a24e', { inner: '#8a7a5a' }); for (let k = 0; k < 3; k++) { tube([[3.55, 1.54 + k * 0.03, 1.1], [3.54, 1.52 + k * 0.05, 1.42]], 0.005, '#a8322a'); ball(3.54, 1.52 + k * 0.05, 1.43, 0.01, '#ff8a4a'); }
for (const y of [1.05, 2.1]) { round(3.55, y, 1.05, 0.12, 0.05, '#e8e4d8', { taper: 1.3 }); for (let k = 0; k < 7; k++) ball(3.55 + rnd(-0.08, 0.08), y + rnd(-0.08, 0.08), 1.14 + (k > 4 ? 0.09 : 0), 0.055, pick(['#e8903a', '#d8b04a', '#7a9a4a'])); }
model('gio_ban'); round(1.5, 0.35, 0, 0.09, 0.7, '#5a3a2c', {}); round(1.5, 0.35, 0.7, 0.72, 0.035, '#a8765a', {}); for (let k = 0; k < 8; k++) { const q = k * 0.785, r = k % 2 ? 0.5 : 0.36, x = 1.5 + Math.cos(q) * r, y = 0.35 + Math.sin(q) * r; round(x, y, 0.735, 0.1, 0.045, '#f0ece0', { taper: 1.4, inner: pick(['#c98a4a', '#7a9a4a', '#d8b87a', '#a8584a']) }); for (let m = 0; m < 5; m++) ball(x + rnd(-0.06, 0.06), y + rnd(-0.06, 0.06), 0.785, 0.025, pick(['#7a9a4a', '#e8c890', '#c0573a', '#e8e0c8']), { ppu: 24 }); } round(1.5, 0.35, 0.735, 0.13, 0.12, '#c9ced6', { inner: '#d89a4a' });
sheet('top', 0.92, 0.7, 0.738, 0.26, 0.12, '#f0e6c4', { yaw: -14 }); rect(-0.12, 0.08, 0.24, 0.025, '#3f6e9a'); for (const v of [0.02, 0.045]) line([[-0.1, v], [0.06, v]], 0.008, '#3a3038'); for (const [x, y] of [[0.6, 0.3], [1.5, -0.7], [1.6, 1.35]]) stool(x, y, '#8a4a34');
model('dl_vo'); // hội trường Đà Lạt, buổi tối
shell(['#5a4438', '#523e34', '#644c3e'], '#a08468', '#2a201c', { low: '#6a4a38', back: () => { rect(-2.0, 1.2, 3.3, 1.3, '#7a2430'); for (let u = -2; u < 1.3; u += 0.17) rect(u, 1.2, 0.05, 1.3, '#5e1a26', 0.45); word(-0.35, 2.05, 0.2, '#f4dc9a', 'TÂM LÝ HỌC ĐƯỜNG'); word(-0.35, 1.72, 0.12, '#f0e6d0', 'ĐÀ LẠT, 6-8/6/2019'); line([[-1.6, 1.55], [0.9, 1.55]], 0.02, '#f4dc9a'); rect(1.42, 1.15, 0.98, 1.2, '#4a3024'); rect(1.46, 1.19, 0.9, 1.12, '#f4efdf'); word(1.91, 2.12, 0.085, '#8a2f28', 'CHƯƠNG TRÌNH'); for (const [v, s] of [[1.93, 'T5 6/6'], [1.6, 'T6 7/6']]) word(1.7, v, 0.09, '#2a2a3a', s); for (const v of [1.84, 1.78, 1.51, 1.45, 1.39]) line([[1.52, v], [2.25, v]], 0.018, '#5a5660', 0.7); },
  side: () => { pane(-1.6, 0.6, 2.0, 1.8, '#0c1430', '#1c2a4c', { frame: '#6a4a34', out: (u, v, w, h) => { for (let k = 0; k < 9; k++) poly([[u + k * 0.24 - 0.1, v], [u + k * 0.24 + 0.08, v + rnd(0.5, 1.0)], [u + k * 0.24 + 0.26, v]], '#0a1220'); for (let k = 0; k < 24; k++) oval(u + rnd(0, w - 0.05), v + rnd(0.05, 0.6), 0.03, 0.03, '#ffd58a', rnd(0.4, 1)); } });  } });
model('dl_do'); for (const y of [-1.9, 1.5]) plant(3.6, y, 0, 0.18, 0.3, 26, 0.36, 1.4); box(2.9, 3.3, 0.35, 0.95, 0, 1.05, '#6a4030', { front: () => rect(-0.22, 0.2, 0.44, 0.6, '#83523c') }); tube([[2.42, -0.78, 0], [2.42, -0.78, 1.3], [2.44, -0.68, 1.42]], 0.012, '#8f949c'); ball(2.44, -0.665, 1.44, 0.032, '#22242a'); for (const y of [-1.9, -0.9, 0.1, 1.1, 2.0]) { soft(0.6, 0.95, y - 0.2, y + 0.2, 0.42, 0.47, 0.05, '#7a3038'); box(0.56, 0.6, y - 0.2, y + 0.2, 0.42, 0.92, '#7a3038', { all: true }); } for (const y of [-1.6, 1.2]) bulb(1.2, y, 2.3);
const FILM = { // tên map: [mô hình, người (hướng), khung máy, đèn]
  anh_quan: [['mua_vo', 'mua_quay', 'mua_ke', 'mua_cot', 'mua_ban_bay', 'mua_den', 'mua_cay'], [['nguoi_hau', 1.5, 0.12, 62], ['nguoi_thao', 1.35, -1.15, 0], ['nguoi_loan', 1.75, -1.65, 0], ['nguoi_di2', 1.7, -0.95, 0], ['nguoi_non', 3.15, 1.56, 20]], { yaw: 20, pitch: 9, fov: 26.45, distance: 5.4, target: [1.9, 0.1, 1.22] }, [[1.4, -0.6, 2.2, '#ffd9a0', 1], [3, 1.5, 2.1, '#ffd0a0', 0.8]]],
  anh_gio: [['gio_vo', 'gio_tho', 'gio_ban'], [['nguoi_minh', 2.5, 0.15, 0], ['nguoi_bac1', 2.35, -0.55, 0], ['nguoi_bac2', 2.4, 0.85, 0]], { yaw: 20, pitch: 13, fov: 26.45, distance: 6.0, target: [2.0, 0.25, 1.3] }, [[2, 0.8, 2.4, '#fff0cc', 1.2]]],
  anh_dalat: [['dl_vo', 'dl_do'], [['nguoi_quan', 2.6, -0.6, 0], ['nguoi_vy', 1.0, 0.95, 180], ['nguoi_di1', 0.8, -2.0, 180]], { yaw: 20, pitch: 10, fov: 26.45, distance: 6.4, target: [2.2, 0.25, 1.35] }, [[2, -0.8, 2.3, '#ffe0b0', 1.1], [2, 0.8, 2.3, '#ffe0b0', 0.8]]],
};
for (const [name, [models, people]] of Object.entries(FILM)) {
  put('', `map.new ${name}`, 'map.theme cinema', 'map.spawn at=1.25,-0.45,0', 'map.view 31 7.0 1.45', 'map.look vignette=0.3 ambient=#8a8490 key=#f0e0d0 skyTop=#0a0810 skyBottom=#0a0810 ground=#0c0a0e');
  for (const m of models) put(`map.place ${m} at=0,0,0 id=${m}`);
  for (const [m, x, y, yaw] of people) put(`map.place ${m} at=${x},${y},0 yaw=${yaw} id=${m}`);
  put('save');
}

const SCENES = {
  phong_quan: { models: ['quan_vo', 'quan_tu', 'quan_ke', 'quan_ban', 'quan_ho_so', 'quan_cay'], people: [['nguoi_quan', 3.25, -0.75]], exit: 'vao_phong_quan' },
  giang_duong: { models: ['gd_vo', 'gd_buc', 'gd_ban', 'gd_hop', 'gd_den'], people: [['nguoi_nga', 2.75, 0.2]], exit: 'vao_giang_duong' },
  quan_mua: { models: ['mua_vo', 'mua_quay', 'mua_ke', 'mua_cot', 'mua_ban', 'mua_ban_bay', 'mua_den', 'mua_cay'], people: [['nguoi_loan', 3.4, -1.35]], exit: 'vao_quan' },
  tiem_minh: { models: ['minh_vo', 'minh_ke', 'minh_quat', 'minh_quay', 'minh_ao', 'minh_day', 'minh_den'], people: [['nguoi_minh', 3.05, 0.6]], exit: 'vao_minh' },
};
for (const [name, s] of Object.entries(SCENES)) {
  put('', `map.new ${name}`, 'map.theme cinema', 'map.spawn at=0.7,0,0', 'map.bounds 0.05 3.85 -2.4 2.45', 'map.view 31 7.0 1.45', 'map.look density=0.01 vignette=0.75 ambient=#7a7482 key=#e8d8c8 skyTop=#0a0810 skyBottom=#0a0810 ground=#0c0a0e');
  for (const m of s.models) put(`map.place ${m} at=0,0,0 id=${m}`);
  for (const [m, x, y] of s.people) put(`map.place ${m} at=${x},${y},0 id=${m}`);
  put('save', 'map.open phong_khai', 'save');
}


const thing = (name, verb, at, stand, o) => ({ name, verb, at, size: o.size ?? [0.4, 0.4, 0.4], stand, ...o });
const talk = (name, verb, at, stand, id, o = {}) => thing(name, verb, at, stand, { action: 'talk', talk: id, ...o });
const paper = (name, verb, at, stand, doc, o = {}) => thing(name, verb, at, stand, { action: 'panel', panel: 'doc', doc, ...o });
const room = (objects, lights, look = {}) => ({ camera: { yaw: 24, pitch: 25, fov: 26.45, distance: 9.6, target: [2.05, 0.1, 1.12], follow: 0.22, sway: 2 }, look: { ...khai.look, ambient: '#8a83a8', key: '#ffe2c4', vignette: 0.3, reach: 11, light: [0.35, -0.75, -0.55], ...look }, begin: { pose: 'stand' }, outfits: { detective: 'detective_pho' }, mood: khai.mood, items: khai.items, things: khai.things, idle: {}, lights, objects, panels: { phone: khai.panels.phone } });
const out = door => thing('Ra ngoài', 'Ra', [0.25, 0, 1], [0.5, 0], { action: 'travel', map: 'pho', arrive: pho.objects[door].stand, size: [0.2, 1.4, 2] });
const lamp = (x, y, z, color, power = 0.9) => ({ at: [x, y, z], color, radius: 3.6, power, halo: 0.25 });
fs.writeFileSync(path.join(root, 'data/room/quan_mua.json'), JSON.stringify(room({
  ra_ngoai: out('vao_quan'),
  ban_bay: talk('Bàn trong góc, sau cây cột', 'Kéo ghế', [3.2, 1.75, 0.6], [2.95, 1.35], 'ngoi_ban_bay', { until: 'ngoi_ban_bay' }),
  loan: talk('Cô Loan, chủ quán', 'Nói chuyện', [3.4, -1.35, 1], [2.35, -1.05], 'loan', { after: 'xong_vy', until: 'gap_loan', model: 'nguoi_loan', stays: true, cast: 'ns_loan', size: [0.4, 0.5, 1.6] }),
  so_xanh: paper('Cuốn sổ bìa xanh', 'Lật coi', [2.92, -1.66, 1.05], [2.35, -1.75], 'so_xanh', { after: 'gap_loan' }),
  cham_cong: paper('Sổ chấm công', 'Lật coi', [2.95, -2.15, 1.05], [2.35, -2.15], 'cham_cong', { after: 'gap_loan' }),
  tuong_anh: thing('Tường ảnh khách', 'Nhìn', [3.95, 1.2, 1.6], [3.0, 0.2], { action: 'say', who: 'Khải', says: ['Toàn người lạ. Có một tấm bị gỡ, còn lại bốn vết băng keo.'] }),
}, [lamp(2.2, -1.4, 2.2, '#ffd9a0'), lamp(2.2, 1.2, 2.2, '#ffd9a0', 0.7)]), null, 1) + '\n');
fs.writeFileSync(path.join(root, 'data/room/tiem_minh.json'), JSON.stringify(room({
  ra_ngoai: out('vao_minh'),
  minh: talk('Minh', 'Nói chuyện', [3.05, 0.6, 1], [1.8, 0.55], 'minh_trong', { until: 'tin_minh', model: 'nguoi_minh', stays: true, cast: 'ns_minh', size: [0.4, 0.5, 1.6] }),
  khung_anh: paper('Khung ảnh trên quầy', 'Cầm lên coi', [2.4, 0.3, 1.1], [1.8, 0.05], 'anh_gio', { gone: 'buoc_minh_dang', until: 'coi_khung' }),
  khung_lat: talk('Khung ảnh, nẹp sau lỏng', 'Lật ra sau', [2.4, 0.3, 1.1], [1.8, 0.05], 'lat_khung', { gone: 'buoc_minh_dang', after: 'coi_khung', until: 'lat_khung' }),
  khung_lai: paper('Khung ảnh trên quầy', 'Cầm lên coi', [2.4, 0.3, 1.1], [1.8, 0.05], 'anh_gio', { gone: 'buoc_minh_dang', after: 'lat_khung' }),
  ao_mua: talk('Áo mưa vàng treo góc', 'Nhìn', [3.85, 2.0, 1.4], [3.1, 1.75], 'ao_mua', { gone: 'buoc_minh_dang' }),
}, [lamp(2, 0, 2.3, '#e8f0ff', 1)]), null, 1) + '\n');
fs.writeFileSync(path.join(root, 'data/room/phong_quan.json'), JSON.stringify(room({
  ra_ngoai: out('vao_phong_quan'),
  quan: talk('Thầy Quân, phó khoa', 'Nói chuyện', [3.3, -0.75, 1], [1.95, -0.45], 'quan', { until: 'mo_tu', model: 'nguoi_quan', cast: 'ns_quan', size: [0.4, 0.5, 1.6] }),
  bia_ho_so: paper('Bìa hồ sơ ố vàng', 'Mở ra', [2.5, -0.46, 0.8], [1.95, -0.6], 'don_nhap', { after: 'mo_tu', model: 'quan_ho_so', size: [0.3, 0.2, 0.2] }),
  xap_tin: paper('Xấp giấy in', 'Đọc', [2.5, -0.22, 0.8], [1.95, -0.2], 'tin_in', { after: 'mo_tu', size: [0.3, 0.2, 0.2] }),
  anh_hoi_thao: paper('Ảnh treo tường', 'Lại gần coi', [3.95, 0.16, 1.6], [3.2, 0.75], 'anh_dalat', { size: [0.1, 0.72, 0.5] }),
  tu_sat: thing('Tủ sắt', 'Nhìn', [3.5, 1.85, 0.9], [2.9, 1.85], { action: 'say', who: 'Khải', size: [0.4, 1, 1.7], says: ['Khóa. Ổ khóa sáng bóng, còn cái tủ thì sét.', 'Ai cũng có một ngăn không mở.'] }),
}, [lamp(2, 0, 2.3, '#f4ecd8', 1)]), null, 1) + '\n');
fs.writeFileSync(path.join(root, 'data/room/giang_duong.json'), JSON.stringify(room({
  ra_ngoai: out('vao_giang_duong'),
  nga: talk('Cô Nga, dạy tâm lý', 'Nói chuyện', [2.75, 0.2, 1], [2.05, 0.1], 'nga', { until: 'xong_nga', model: 'nguoi_nga', stays: true, cast: 'ns_nga', size: [0.4, 0.5, 1.6] }),
  hop_phieu: paper('Hộp phiếu hỏi cuối giờ', 'Lật từng tờ', [3.28, 1.2, 1.05], [2.8, 1.0], 'phieu_hoi'),
  ban_cuoi: thing('Bàn cuối, sát vách', 'Nhìn', [1.2, 1.75, 0.7], [0.55, 1.2], { action: 'say', who: 'Khải', size: [0.4, 1.4, 0.3], says: ['Có ai lấy bút bi chấm lên mặt bàn. Chấm hai cái, chừa một khoảng, rồi chấm hai cái.', 'Ngồi chỗ này thấy được cả cửa ra lẫn bàn đầu.'] }),
}, [lamp(1.6, -1.3, 2.35, '#eef2ff', 0.9), lamp(1.6, 1.3, 2.35, '#eef2ff', 0.9)]), null, 1) + '\n');

for (const [name, [, , camera, lights]] of Object.entries(FILM)) fs.writeFileSync(path.join(root, `data/room/${name}.json`), JSON.stringify({ ...room({}, lights.map(([x, y, z, color, power]) => ({ ...lamp(x, y, z, color, power), halo: 0 }))), camera: { ...camera, follow: 0, sway: 0 } }, null, 1) + '\n');

// ───── thêm vào nhà Khải: Đức với An dưới bếp, sọt rác, mấy cuốn trên kệ. Chạy lại bao nhiêu lần cũng ra y vậy ─────
const patch = (file, edit) => { const data = read(file); edit(data); fs.writeFileSync(path.join(root, file), JSON.stringify(data, null, 1) + '\n'); };
// Giá dao trên tường bếp: đủ năm cây, rồi có bữa còn bốn (Đức đã lấy đi một cây, xem ket_doi_mat).
for (const [name, missing] of [['gia_dao_du', -1], ['gia_dao_thieu', 3]]) {
  model(name); const Y = -7.575; box(1.27, 1.73, Y - 0.022, Y, 1.315, 1.35, '#3a2d27', { all: true, ppu: 120 });
  [[0.17, 0.035], [0.13, 0.028], [0.19, 0.045], [0.21, 0.042], [0.11, 0.024]].forEach(([h, w], i) => { const x = 1.32 + i * 0.09; if (i === missing) return sheet('left', x, Y - 0.001, 1.12, 0.05, 0.19, '#c9c5b8', { rim: '#c9c5b8', grain: 0.1 }); box(x - 0.01, x + 0.01, Y - 0.032, Y - 0.014, 1.33, 1.42, '#2a2024', { all: true, ppu: 120 }); sheet('left', x, Y - 0.026, 1.33 - h, w, h, '#c8d0da', { points: [[-w / 2, h], [w / 2, h], [w / 2, h * 0.2], [-w / 2, 0]], rim: '#5f6978', ppu: 200 }); line([[-w / 2 + 0.006, 0.02], [-w / 2 + 0.006, h]], 0.003, '#f4f8fc'); });
}
const EXTRA = [['gia_dao_du', 'gia_dao_du', [0, 0, 0], 0], ['gia_dao_thieu', 'gia_dao_thieu', [0, 0, 0], 0], ['nguoi_duc', 'duc_bep', [1.98, -8.42, 0], -90], ['nguoi_an', 'an_bep', [0.55, -8.45, 0], -60]];
patch('data/maps/phong_khai.json', m => { m.placements = [...m.placements.filter(p => p.id !== 'sot_rac' && !EXTRA.some(e => e[1] === p.id)), ...EXTRA.map(([model, id, position, yaw]) => ({ id, model, position, yaw, scale: 1, clip: '', phase: 0 }))]; });
patch('data/house/khai.json', h => { const zones = h.zones ?? h; for (const id of ['duc_bep', 'an_bep', 'gia_dao_du', 'gia_dao_thieu']) if (!zones.tang_duoi.models.includes(id)) zones.tang_duoi.models.push(id); });
patch('data/room/phong_khai.json', r => {
  Object.assign(r.objects, {
    duc_bep: talk('Đức đang rửa chén', 'Nói chuyện', [1.98, -8.42, 1], [1.45, -8.85], 'duc', { zone: 'tang_duoi', after: 'doan_ai_viet', until: 'xong_duc', model: 'duc_bep', cast: 'duc', face: 90, act: 'RUA_CHEN', holds: { left: { shape: 'cup', size: [17, 2.4, 9], color: '#dfe3e6', fill: '#dfe3e6', at: [13, 3, 0], turn: [70, 0, 0] } }, size: [0.45, 0.5, 1.6] }),
    an_bep: thing('An', 'Nhìn', [0.55, -8.45, 1], [0.95, -8.95], { action: 'say', who: 'An', says: ['Mày hỏi nó đi. Tao hỏi thì tao đánh.'], zone: 'tang_duoi', after: 'doan_ai_viet', until: 'xong_duc', model: 'an_bep', cast: 'an', face: 40, act: 'KHOANH_TAY', size: [0.45, 0.5, 1.6] }),
    gia_dao_du: thing('Giá dao', 'Nhìn', [1.5, -7.6, 1.25], [1.5, -8.4], { action: 'say', who: '', says: ['Năm cây dao, cán xếp thẳng hàng.'], zone: 'tang_duoi', until: 'xong_me', model: 'gia_dao_du', size: [0.45, 0.1, 0.3] }),
    gia_dao_thieu: thing('Giá dao', 'Nhìn', [1.5, -7.6, 1.25], [1.5, -8.4], { action: 'say', who: '', says: ['Bốn cây dao. Chỗ thứ tư còn một vệt sáng hình lưỡi dao trên gạch.', 'Bữa đó Đức đứng rửa chén ở ngay đây.'], zone: 'tang_duoi', after: 'xong_me', model: 'gia_dao_thieu', size: [0.45, 0.1, 0.3] }),
    cua_kho: talk('Cửa dưới gầm cầu thang', 'Mở', [2.04, -11.63, 0.72], [1.58, -11.6], 'mo_kho', { zone: 'tang_duoi', after: 'xong_ngankeo', until: 'xong_dung', size: [0.12, 0.62, 1.4] }),
    sot_rac: thing('Sọt rác', 'Nhìn vô', [2.52, 0.32, 0.18], [2.15, 0.62], { action: 'panel', panel: 'basket' }),
  });
  r.panels.books.books = [...r.panels.books.books.filter(b => !b.doc), { title: 'Tập truyện, bìa quăn', doc: 'tap_duc' }, { title: 'Tâm lý học đại cương', doc: 'sach_tamly' }];
});
console.log('Đã viết bốn cảnh trong nhà và mấy thứ thêm vào nhà Khải');
g.flush('trong', 'các phòng trong nhà và mấy thứ thêm vào nhà Khải');

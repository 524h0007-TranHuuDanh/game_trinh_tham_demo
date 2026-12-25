// Bối cảnh cho các cảnh mới: phòng thuê bên kia cầu (chiều, đêm, sáng), phòng karaoke, góc phố đêm, nóc tiệm sửa xe.
// node scripts/dung_canh.cjs rồi run scripts/canh.paper. Cảnh tự sang đây qua "visits" trong hồ sơ, nói xong thì về phòng.
const fs = require('fs'), path = require('path');
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, round, strip } = g;
const { shell, beam, pane, roofs, stool, cup, bulb, fan, scatter, tu, ke, thung, dan, XA, TRAI, CAO, W, H } = require('./do_phong.cjs');
const { tiles, plant } = require('./do_nha.cjs');
const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f)));
const khai = read('data/room/phong_khai.json');

// Engine chưa có lệnh viết chữ: mấy tấm biển vẽ từng nét trên lưới 4x6, dấu nằm phía trên.
const NET = {
  A: ['0,0 2,6 4,0', '1,2.3 3,2.3'], G: ['4,5 2,6 0,4 0,2 2,0 4,1 4,3 2.5,3'], H: ['0,0 0,6', '4,0 4,6', '0,3 4,3'], M: ['0,0 0,6 2,3 4,6 4,0'], N: ['0,0 0,6 4,0 4,6'],
  C: ['4,5 3,6 1,6 0,4 0,2 1,0 3,0 4,1'],
  O: ['1,0 3,0 4,2 4,4 3,6 1,6 0,4 0,2 1,0'], P: ['0,0 0,6 3,6 4,5 4,4 3,3 0,3'], Q: ['1,0 3,0 4,2 4,4 3,6 1,6 0,4 0,2 1,0', '2.5,1.8 4.3,-0.3'], U: ['0,6 0,2 1,0 3,0 4,2 4,6'], 3: ['0,5 2,6 4,5 3,3.2 4,1.5 2,0 0,1', '1.5,3.2 3,3.2'],
};
const DAU = { 'Á': ['A', '1.6,7 3,8.4'], 'Ò': ['O', '1.2,8.4 2.6,7'], 'Ô': ['O', '0.8,6.8 2,8.4 3.2,6.8'], 'Ư': ['U', '4,6 5,7.2'] };
const sign = (cx, y, h, color, text) => {
  const s = h / 6, step = s * 5.6, x0 = cx - (step * text.length - s * 1.6) / 2;
  [...text].forEach((ch, i) => {
    const [base, mark] = DAU[ch] ?? [ch];
    for (const stroke of [...(NET[base] ?? []), ...(mark ? [mark] : [])]) line(stroke.split(' ').map(p => { const [a, b] = p.split(',').map(Number); return [x0 + i * step + a * s, y + b * s]; }), +(h * 0.13).toFixed(3), color);
  });
};
const can = (x, y, z, c = '#b9c2c8') => { round(x, y, z, 0.033, 0.115, c, {}); round(x, y, z + 0.035, 0.035, 0.045, '#2f6a4a', {}); };
const bowl = (x, y, z, c, food) => { round(x, y, z, 0.11, 0.05, c, { taper: 1.35, inner: food }); for (let k = 0; k < 9; k++) ball(x + rnd(-0.07, 0.07), y + rnd(-0.07, 0.07), z + 0.055, 0.022, shade(food, rnd(0.8, 1.2)), { ppu: 32 }); };
/** Chiếu cói: nền vàng rơm, sọc dọc, viền vải đỏ. */
const mat = (x0, x1, y0, y1, c) => {
  box(x0, x1, y0, y1, 0.006, 0.022, c, { all: true });
  for (let y = y0 + 0.07; y < y1 - 0.04; y += 0.085) tube([[x0 + 0.02, y, 0.024], [x1 - 0.02, y + rnd(-0.008, 0.008), 0.024]], 0.006, shade(c, rnd(0.76, 0.9)));
  for (const y of [y0 + 0.02, y1 - 0.02]) tube([[x0, y, 0.026], [x1, y, 0.026]], 0.016, '#8a3a34');
};
const pillow = (x, y, c) => soft(x - 0.16, x + 0.16, y - 0.27, y + 0.27, 0.025, 0.14, 0.12, c);
const bag = (x, y, c) => { soft(x - 0.13, x + 0.13, y - 0.19, y + 0.19, 0, 0.3, 0.12, c); soft(x - 0.16, x - 0.1, y - 0.13, y + 0.13, 0.05, 0.2, 0.05, shade(c, 0.75)); tube([[x, y - 0.1, 0.3], [x - 0.04, y, 0.39], [x, y + 0.1, 0.3]], 0.013, shade(c, 0.5)); };

// ═════ phòng thuê trên gác, đối diện Quán Mưa ═════
model('tro_vo');
shell(['#8a6a4a', '#7f6044', '#947452'], '#b9b29a', '#5a3f2a', { tile: 0.28, sun: () => beam(1.4, 1.6, 1.3, 1.6, '#ffc890', 4, 0.26), low: '#7a8a7a', back: () => {
  rect(-2.05, 0.02, 0.92, 2.1, '#5a3f2e'); rect(-1.99, 0.06, 0.8, 2.0, '#6d4e38'); for (const v of [0.2, 1.15]) rect(-1.88, v, 0.58, 0.78, '#5f4433'); oval(-1.34, 1.02, 0.09, 0.09, '#c9a24e');
  rect(0.55, 1.45, 0.46, 0.62, '#efe8d4'); rect(0.55, 1.9, 0.46, 0.17, '#a8322a'); for (let a = 0; a < 5; a++) for (let b = 0; b < 6; b++) rect(0.6 + b * 0.063, 1.52 + a * 0.072, 0.032, 0.032, '#4a4048', 0.8);
  for (let k = 0; k < 5; k++) rect(rnd(-0.9, 1.9), rnd(1.2, 2.3), 0.13, 0.05, '#d8c49a', 0.55);
}, side: () => {
  pane(-1.35, 0.95, 1.8, 1.3, '#c97a5a', '#f2b880', { frame: '#5a4a3a', out: (u, v, w, h) => {
    roofs(u, v, w, h); rect(u + 0.45, v + 0.16, 0.95, 0.36, '#2f3a4a'); rect(u + 0.52, v + 0.38, 0.8, 0.1, '#ffd98a'); for (let k = 0; k < 5; k++) rect(u + 0.56 + k * 0.15, v + 0.4, 0.09, 0.05, '#a8322a');
  } });
  for (let u = -1.25; u < 0.4; u += 0.2) rect(u, 0.95, 0.018, 1.3, '#3a3438');
  rect(-1.5, 0.95, 0.28, 1.35, '#7a4a5a'); for (let k = 0; k < 4; k++) rect(-1.47 + k * 0.07, 0.96, 0.02, 1.32, '#5f3848');
} });
model('tro_do');
mat(1.25, 3.05, -1.55, -0.45, '#c9ac6a'); mat(1.25, 3.05, 0.55, 1.65, '#bfa766');
pillow(2.85, -1.0, '#8fa9b4'); pillow(2.85, 1.1, '#c98a7a');
bag(3.6, -1.9, '#4a5a6a'); bag(3.55, -1.35, '#6a3a34'); bag(3.62, 2.1, '#2f3a30');
fan(1.8, 0.1); bulb(2.2, 0.05, 2.15, '#ffd9a0');
round(3.6, 1.55, 0, 0.17, 0.045, '#3f7a8a', { taper: 0.85 }); tube([[3.6, 1.55, 0.04], [3.6, 1.55, 0.85]], 0.02, '#a9afb8'); for (const r of [0.2, 0.13]) tube(Array.from({ length: 19 }, (_, i) => [3.5, 1.55 + Math.cos(i * Math.PI / 9) * r, 1.0 + Math.sin(i * Math.PI / 9) * r]), 0.007, '#d9d9d4'); ball(3.5, 1.55, 1.0, 0.04, '#3f7a8a');
// dây phơi giăng góc phòng, áo quần còn mắc
tube([[3.6, -2.7, 2.05], [2.4, -3.4, 1.95], [1.2, -4.0, 2.05]], 0.006, '#c9c3b2');
for (const [k, c] of [['0', '#8fa9b4'], ['1', '#d9d2bf'], ['2', '#4a4a5a'], ['3', '#a86a5a']]) { const s = +k / 4 + 0.1, x = 3.6 - 2.4 * s, y = -2.7 - 1.3 * s; sheet('front', x, y, 1.38, 0.34, 0.58, c, { wave: 0.02, waves: 3 }); rect(-0.17, 0.46, 0.07, 0.12, '#1d1a20', 0.35); rect(0.1, 0.46, 0.07, 0.12, '#1d1a20', 0.35); }
// bếp ga mini với nồi, ấm, mấy gói mì
box(3.35, 3.95, 2.0, 2.56, 0, 0.55, '#6a5a48'); box(3.45, 3.85, 2.06, 2.48, 0.55, 0.62, '#2a2a30', { all: true }); round(3.64, 2.27, 0.62, 0.15, 0.13, '#a9afb8', { taper: 1.05, inner: '#6a6a70' }); round(3.5, 2.05, 0.55, 0.07, 0.14, '#3f7a8a', { taper: 0.7 });
for (let k = 0; k < 5; k++) box(3.42, 3.6, 2.08 + k * 0.08, 2.15 + k * 0.08, 0.62, 0.66, pick(['#c0473a', '#e8a83a', '#8ab04a']), { all: true });
round(3.55, 1.0, 0, 0.14, 0.42, '#6a9ac0', { taper: 0.9 }); round(3.55, 1.0, 0.42, 0.05, 0.08, '#d9e2e4', {});
// kệ, gương, móc áo trên vách phải; dép ở cửa
for (const x of [1.0, 2.6]) { box(x - 0.35, x + 0.35, W - 0.2, W - 0.01, 1.7, 1.73, '#6a4a34'); for (let u = -0.26; u < 0.3; u += 0.13) round(x + u, W - 0.11, 1.73, 0.04, rnd(0.09, 0.18), pick(['#d9d2bf', '#6a8a9a', '#a86a5a']), {}); }
for (let k = 0; k < 6; k++) soft(3.62 + (k % 2) * 0.03, 3.88, -0.9 - k * 0.14, -0.8 - k * 0.14, 0.005, 0.045, 0.03, pick(['#3f6e8a', '#8a3a34', '#2a2a30']));
thung(3.45, -2.35); thung(1.0, 2.3);
model('tro_an');
sheet('top', 1.55, 0.05, 0.028, 0.95, 0.8, '#d9d3c2', {}); for (let k = 0; k < 16; k++) rect(rnd(-0.42, 0.2), rnd(0.05, 0.72), rnd(0.1, 0.24), 0.018, '#5a5458', 0.6);
bowl(1.85, -0.05, 0.035, '#e8e4d8', '#c9a86a'); bowl(1.95, 0.3, 0.035, '#d9e2e4', '#7a9a4a'); bowl(2.2, 0.05, 0.035, '#e8e4d8', '#c0573a'); for (let k = 0; k < 5; k++) can(1.65 + rnd(0, 0.7), -0.3 + k * 0.14, 0.03);
for (let k = 0; k < 22; k++) ball(1.7 + rnd(0, 0.4), 0.2 + rnd(0, 0.25), 0.045, 0.013, pick(['#5a4a3a', '#6d5a44', '#4a3c30']), { ppu: 24 });
model('tro_vo_chai'); for (let k = 0; k < 11; k++) { const x = 1.6 + rnd(0, 1.1), y = -0.35 + rnd(0, 0.85); if (k % 2) can(x, y, 0.025); else ball(x, y, 0.04, 0.018, '#6d5a44', { ppu: 24 }); }
box(1.25, 1.5, -0.45, -0.25, 0.006, 0.03, '#2a2a30', { all: true, top: '#4a6a8a' }); scatter(1.3, 1.8, 0.35, 0.55, 0.03, 4);

// ═════ phòng karaoke số 3 ═════
model('ka_vo');
shell(['#2a2238', '#241d32', '#30263e'], '#3a2a52', '#161022', { goc: false, tile: 0.45, low: '#2a1f3c', back: () => {
  for (let k = 0; k < 70; k++) oval(rnd(-2.5, 2.4), rnd(1.0, 2.7), 0.04, 0.04, pick(['#ff7ab0', '#7ab0ff', '#ffd07a', '#9affc0']), rnd(0.25, 0.8));
  rect(-0.95, 1.05, 1.9, 1.18, '#0c0a12'); glow(); rect(-0.88, 1.11, 1.76, 1.06, '#1f4a7a'); for (let k = 0; k < 14; k++) oval(rnd(-0.85, 0.6), rnd(1.15, 1.9), rnd(0.12, 0.3), rnd(0.08, 0.2), '#3f7ab0', 0.5);
  for (const [v, c, n] of [[1.42, '#ffe58a', 8], [1.25, '#ffffff', 6]]) for (let k = 0, x = -n * 0.1; k < n; k++) { const w = rnd(0.09, 0.19); rect(x, v, w, 0.075, k < 3 ? c : '#c8d8f0'); x += w + 0.035; }
  rect(-2.0, 1.5, 0.5, 0.62, '#171226'); sign(-1.75, 1.78, 0.11, '#ff9ab0', 'PHÒNG'); sign(-1.75, 1.57, 0.14, '#ff9ab0', '3');
}, side: () => { for (let k = 0; k < 9; k++) rect(-2.0 + k * 0.45, 0.9, 0.2, 1.7, k % 2 ? '#4a2f66' : '#332250', 0.8); for (let k = 0; k < 40; k++) oval(rnd(-2, 2), rnd(1, 2.6), 0.035, 0.035, pick(['#ff7ab0', '#7ab0ff', '#9affc0']), 0.6); } });
model('ka_ghe');
const sofa = (x0, x1, y0, y1, back) => { soft(x0, x1, y0, y1, 0.04, 0.4, 0.08, '#7a2f3a'); back(); };
sofa(1.0, 2.9, 1.75, 2.45, () => soft(1.0, 2.9, 2.3, 2.55, 0.35, 0.95, 0.1, '#6a2733'));
sofa(1.0, 2.9, -2.45, -1.75, () => soft(1.0, 2.9, -2.55, -2.3, 0.35, 0.95, 0.1, '#6a2733'));
for (const [x, y] of [[1.5, 2.0], [2.5, -1.95], [1.7, -2.1]]) sheet('top', x, y, 0.405, 0.16, 0.1, '#e8d8a0', { puff: 0.02 });
model('ka_ban');
box(1.55, 2.55, -0.55, 0.65, 0.34, 0.4, '#1d1826', { all: true, top: '#2f2a40' }); for (const [x, y] of [[1.62, -0.48], [2.48, -0.48], [1.62, 0.58], [2.48, 0.58]]) tube([[x, y, 0], [x, y, 0.35]], 0.022, '#8f949c');
round(2.05, 0.05, 0.4, 0.17, 0.03, '#d9e2e4', { taper: 1.3 }); for (let k = 0; k < 14; k++) ball(2.05 + rnd(-0.14, 0.14), 0.05 + rnd(-0.14, 0.14), 0.455, 0.034, pick(['#e8a83a', '#8ab04a', '#c0473a', '#e8c890']), { ppu: 32 });
for (const [x, y] of [[1.75, -0.3], [1.8, 0.4], [2.35, 0.45]]) { round(x, y, 0.4, 0.085, 0.05, '#c9a24e', { inner: '#3a3038' }); for (let k = 0; k < 6; k++) ball(x + Math.cos(k) * 0.085, y + Math.sin(k) * 0.085, 0.425, 0.012, '#e8e4d8', { ppu: 24 }); }
for (let k = 0; k < 4; k++) can(2.3 + rnd(-0.1, 0.1), -0.35 + k * 0.12, 0.4);
for (const y of [-0.15, 0.25]) { tube([[1.6, y, 0.42], [1.78, y + 0.03, 0.43]], 0.017, '#2a2a30'); ball(1.57, y, 0.425, 0.035, '#a9afb8'); }
// vách nới thêm: cửa phòng có ô kính, loa cột, bảng giá, kệ để ly
sheet('front', 3.96, -3.5, 0, 0.9, 2.1, '#1d1530', {}); rect(-0.38, 0.1, 0.76, 1.9, '#2a2044'); oval(-0.14, 1.45, 0.28, 0.28, '#d8c890'); rect(0.22, 0.95, 0.09, 0.03, '#c9a24e');
for (const y of [-1.75, 1.75, -4.6]) { box(3.6, 3.95, y - 0.24, y + 0.24, 0, 1.15, '#17121f', { front: () => { oval(-0.17, 0.62, 0.34, 0.34, '#2f2a3a'); oval(-0.07, 0.72, 0.14, 0.14, '#6a6a78'); oval(-0.11, 0.22, 0.22, 0.22, '#2f2a3a'); glow(); rect(-0.2, 1.03, 0.4, 0.025, '#6aa8ff'); } }); }
dan(-2.7, 1.15, 0.5, 0.72, '#6a4a7a'); dan(-5.4, 1.3, 0.55, 0.8, '#7a3a5a'); ke(-5.9, '#2f2440');
for (let k = 0; k < 24; k++) { glow(); sheet('front', 3.95, -6 + k * 0.36, 2.86, 0.3, 0.035, pick(['#ff6aa8', '#6aa8ff', '#9affc0']), {}); }
box(1.0, 1.35, -3.3, -2.75, 0, 0.82, '#1d1826'); glow(); sheet('top', 1.02, -3.02, 0.825, 0.48, 0.3, '#2f6ab0', {});
for (const [x, y] of [[0.4, 1.9], [0.6, -3.9], [2.4, -3.6]]) { soft(x - 0.3, x + 0.3, y - 0.3, y + 0.3, 0, 0.36, 0.14, '#5a2a52'); }
box(0.5, 0.95, 1.45, 1.85, 0, 0.3, '#8a5a2a'); for (let k = 0; k < 6; k++) round(0.6 + (k % 3) * 0.13, 1.55 + Math.floor(k / 3) * 0.17, 0.3, 0.03, 0.11, '#2f6a4a', {});
sheet('top', 0.7, 0.05, 0.012, 2.6, 2.6, '#2a1c44', {}); for (let k = 0; k < 40; k++) oval(rnd(-1.2, 1.1), rnd(0.1, 2.4), rnd(0.05, 0.14), rnd(0.05, 0.14), pick(['#5a3a7a', '#3a4a8a', '#7a3a6a']), 0.6);
model('ka_den');
for (const [y, c] of [[-1.6, '#ff6aa8'], [0, '#6aa8ff'], [1.6, '#9affc0']]) { round(3.2, y, 2.55, 0.09, 0.14, '#1d1a26', { taper: 0.6 }); ball(3.2, y, 2.52, 0.05, c); }
ball(2.0, 0, 2.45, 0.17, '#c9d4e0', { tall: 1 }); tube([[2.0, 0, H], [2.0, 0, 2.6]], 0.008, '#8f949c'); for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), v = rnd(-0.14, 0.14), r = Math.sqrt(0.029 - v * v); ball(2.0 + Math.cos(a) * r, Math.sin(a) * r, 2.45 + v, 0.016, pick(['#ffffff', '#ffd0e8', '#d0e8ff']), { ppu: 24 }); }

// ═════ góc phố đêm trước Quán Mưa: nhựa ướt, cột đèn tróc sơn, xe cà phê đậy bạt, đầu hẻm ═════
model('dem_nen');
tiles(-3.4, -0.6, -7, 9.5, 0.003, 0.55, ['#1c2230', '#202736', '#181e2a'], undefined, '#141820');
tiles(-0.6, 1.7, -7, -3.2, 0.004, 0.55, ['#1c2230', '#202736', '#181e2a'], undefined, '#141820'); tiles(-0.6, 1.7, 3.2, 9.5, 0.004, 0.55, ['#1c2230', '#202736', '#181e2a'], undefined, '#141820');
tiles(1.7, 4.0, -7, -3.2, 0.012, 0.3, ['#4a4a55', '#43434e', '#52525c'], undefined, '#2c2c34'); tiles(1.7, 4.0, 3.2, 9.5, 0.012, 0.3, ['#4a4a55', '#43434e', '#52525c'], undefined, '#2c2c34');
box(1.66, 1.76, -7, -3.2, 0, 0.09, '#8a8a90', { all: true }); box(1.66, 1.76, 3.2, 9.5, 0, 0.09, '#8a8a90', { all: true });
tiles(-0.6, 1.7, -3.2, 3.2, 0.004, 0.55, ['#1c2230', '#202736', '#181e2a'], undefined, '#141820');
tiles(1.7, 4.0, -3.2, 3.2, 0.012, 0.3, ['#4a4a55', '#43434e', '#52525c'], undefined, '#2c2c34');
box(1.66, 1.76, -3.2, 3.2, 0, 0.09, '#8a8a90', { all: true });
// vệt đèn loang trên nhựa ướt: nhiều nét mảnh, đứt đoạn, chạy về phía máy
for (const [y, c] of [[-2.1, '#8a6a58'], [-1.3, '#a8885a'], [0.1, '#4a5a86'], [1.5, '#7a5068']]) for (let k = 0; k < 9; k++) {
  const x = 1.55 - k * 0.22 - rnd(0, 0.08), w = y + rnd(-0.2, 0.2);
  tube([[x, w, 0.012], [x - rnd(0.02, 0.14), w + rnd(-0.015, 0.015), 0.012]], 0.008 + rnd(0, 0.01), c, { rim: c });
}
model('dem_nha');
sheet('front', 4, -1.45, 0, 3.1, 2.9, '#3a4a55', { solid: true, ppu: 90 });
rect(-1.3, 0.05, 1.0, 2.0, '#1f2a30'); rect(-0.1, 0.75, 1.5, 1.35, '#2a2a2a'); glow(); rect(-0.04, 0.81, 1.38, 1.23, '#c99a58'); for (let k = 1; k < 3; k++) rect(-0.04 + k * 0.46, 0.81, 0.03, 1.23, '#3a2a20'); rect(0.2, 0.81, 0.3, 0.5, '#5a3a2a', 0.7); oval(0.27, 1.28, 0.16, 0.17, '#5a3a2a', 0.7);
rect(-0.9, 2.3, 1.9, 0.4, '#152024'); glow(); sign(0.05, 2.38, 0.22, '#ff9ab0', 'QUÁN MƯA');
sheet('front', 4, 1.75, 0, 2.3, 2.9, '#4a3f48', { solid: true, ppu: 80 }); for (let k = 0; k < 4; k++) { rect(-0.95 + k * 0.5, 1.5, 0.34, 0.55, '#2a2430'); if (k === 2) { glow(); rect(-0.91 + k * 0.5, 1.54, 0.26, 0.47, '#8a7a50'); } }
sheet('front', 4.6, 0.35, 0, 0.55, 2.9, '#0c0a10', { solid: true });
for (let k = 0; k < 4; k++) tube([[3.9, -3.2, 2.55 + k * 0.08], [3.9, 0, 2.4 + k * 0.1], [3.9, 3.2, 2.6 + k * 0.07]], 0.006, '#14121a');
// lầu trên và dãy nhà hai bên: khung hình chỗ nào cũng là phố
const nha = (y, w, h, c, o = {}) => { sheet('front', 4.02, y, o.z ?? 0, w, h, c, { solid: true, ppu: 56 }); for (let k = 0; k < w * h * 2; k++) oval(rnd(-w / 2, w / 2 - 0.3), rnd(0, h - 0.3), rnd(0.1, 0.4), rnd(0.1, 0.4), '#10141c', 0.16); o.paint?.(w, h); };
const cuaSo = (w, z, n) => { for (let k = 0; k < n; k++) { const u = -w / 2 + 0.2 + k * (w - 0.4) / n; rect(u - 0.03, z - 0.03, 0.46, 0.66, '#1a1c26'); const sang = rnd() < 0.3; if (sang) glow(); rect(u, z, 0.4, 0.6, sang ? '#b89a58' : '#2a3040'); rect(u + 0.19, z, 0.02, 0.6, '#1a1c26'); } };
nha(-1.45, 3.1, 1.8, '#34424c', { z: 2.9, paint: w => cuaSo(w, 0.35, 4) }); nha(1.75, 2.3, 1.8, '#433a44', { z: 2.9, paint: w => cuaSo(w, 0.35, 3) });
nha(-4.3, 2.55, 4.6, '#4a4438', { paint: w => { rect(-1.05, 0.05, 2.1, 1.9, '#2f3440'); for (let v = 0.12; v < 1.9; v += 0.12) rect(-1.05, v, 2.1, 0.025, '#1c2028'); rect(-1.15, 2.05, 2.3, 0.42, '#5a2a2a'); sign(0, 2.15, 0.22, '#ffd98a', 'PHÒNG'); cuaSo(w, 3.0, 3); } });
nha(-6.4, 1.6, 4.0, '#2f3a40', { paint: w => { cuaSo(w, 1.0, 2); cuaSo(w, 2.5, 2); } });
nha(4.3, 2.7, 4.6, '#3a4038', { paint: w => { rect(-1.1, 0.05, 1.0, 2.0, '#20262a'); cuaSo(w, 2.7, 3); rect(0.15, 0.9, 0.9, 0.9, '#1a1c26'); glow(); rect(0.2, 0.95, 0.8, 0.8, '#8a7a50'); } });
nha(7.0, 2.6, 3.8, '#45383a', { paint: w => { cuaSo(w, 0.9, 3); cuaSo(w, 2.4, 3); } });
for (const [y, w, c] of [[-1.45, 3.1, '#7a3a34'], [-4.3, 2.55, '#2f5a5a'], [4.3, 2.7, '#8a6a3a']]) { strip([[3.98, y - w / 2 + 0.1, 2.12], [3.55, y - w / 2 + 0.1, 1.98]], [0, 1, 0], w - 0.2, c, {}); }
for (const y of [-4.9, 1.2, 4.9]) { tube([[3.7, y - 0.5, 3.35], [3.7, y + 0.5, 3.35]], 0.018, '#14121a'); for (let k = 0; k < 4; k++) sheet('front', 3.69, y - 0.36 + k * 0.24, 2.94, 0.17, 0.36, pick(['#8fa9b4', '#c9c3b2', '#a86a5a', '#4a4a6a']), { wave: 0.015, waves: 2 }); box(3.6, 4, y - 0.56, y + 0.56, 2.82, 2.88, '#2a2a32'); }
const banhXe = (x, y, r) => tube(Array.from({ length: 17 }, (_, i) => [x, y + Math.cos(i * Math.PI / 8) * r, r + Math.sin(i * Math.PI / 8) * r]), 0.045, '#17151c');
for (const y of [3.0, -3.3]) { banhXe(2.5, y - 0.42, 0.24); banhXe(2.5, y + 0.42, 0.24); soft(2.38, 2.62, y - 0.34, y + 0.32, 0.3, 0.62, 0.14, y > 0 ? '#8a2f34' : '#2f4a7a'); soft(2.4, 2.6, y - 0.05, y + 0.38, 0.62, 0.72, 0.06, '#1d1a20'); tube([[2.5, y - 0.42, 0.24], [2.5, y - 0.3, 0.86], [2.35, y - 0.3, 0.9]], 0.022, '#8f949c'); }
box(3.2, 3.75, -3.0, -2.35, 0.3, 1.05, '#c9a24e', { all: true }); box(3.18, 3.77, -3.02, -2.33, 1.3, 1.36, '#a83a30', { all: true }); for (const y of [-2.98, -2.37]) tube([[3.2, y, 1.0], [3.2, y, 1.32]], 0.015, '#8f949c');
round(1.35, 0.6, 0.004, 0.24, 0.006, '#2a2e3a', {}); plant(3.7, 3.0, 0.012, 0.16, 0.34, 26, 0.34, 1.3); plant(3.75, -5.4, 0.012, 0.14, 0.3, 20, 0.3, 1.1);
tube([[3.0, 3.6, 0], [3.0, 3.6, 4.6]], 0.075, '#4a4844'); for (let k = 0; k < 7; k++) tube([[3.0, 3.6, 3.6 + k * 0.06], [2.6, 0, 3.0 + rnd(-0.2, 0.3)], [3.2, -7, 3.6 + rnd(-0.3, 0.3)]], 0.006, '#14121a');
model('dem_cot');
round(1.95, -0.85, 0, 0.11, 0.06, '#3a3a42', {}); tube([[1.95, -0.85, 0], [1.95, -0.85, 2.75]], 0.055, '#5a6a62'); tube([[1.95, -0.85, 2.7], [1.6, -0.85, 2.85], [1.35, -0.85, 2.72]], 0.025, '#5a6a62'); round(1.35, -0.85, 2.62, 0.14, 0.11, '#3a4a44', { taper: 0.5 }); ball(1.35, -0.85, 2.61, 0.065, '#ffe0a0');
for (let k = 0; k < 9; k++) ball(1.9, -0.85 + rnd(-0.035, 0.035), 1.38 + rnd(-0.11, 0.11), rnd(0.012, 0.025), pick(['#8a6a4a', '#a9835a']), { ppu: 48 });
model('dem_xe');
box(2.3, 2.85, 1.0, 2.0, 0.28, 0.95, '#2f4a5a', { all: true }); soft(2.24, 2.91, 0.94, 2.06, 0.93, 1.2, 0.18, '#3f5a4a'); tube([[2.27, 0.95, 0.96], [2.27, 2.05, 0.96]], 0.012, '#c9b08a');
for (const y of [1.15, 1.85]) tube(Array.from({ length: 17 }, (_, i) => [2.33, y + Math.cos(i * Math.PI / 8) * 0.19, 0.2 + Math.sin(i * Math.PI / 8) * 0.19]), 0.028, '#1d1a20');
plant(3.6, -2.6, 0.012, 0.14, 0.3, 22, 0.3, 1.2);
model('dem_mua'); for (let k = 0; k < 210; k++) { const x = rnd(-0.6, 3.6), y = rnd(-4.5, 5.5), z = rnd(0.2, 3.4); tube([[x, y, z], [x, y - 0.012, z - rnd(0.06, 0.13)]], 0.0022, '#9ab0d0', { rim: '#9ab0d0' }); }

// ═════ nóc tiệm sửa xe của An ═════
model('noc_nen');
tiles(-3.4, -0.4, -7, 3, 0.004, 0.42, ['#6a6a70', '#62626a', '#72727a'], undefined, '#45454e'); tiles(-0.4, 3.4, -7, -2.9, 0.004, 0.42, ['#6a6a70', '#62626a', '#72727a'], undefined, '#45454e');
box(3.4, 3.58, -7, -2.9, 0, 0.52, '#8a7a68', { all: true, top: '#a8988a' }); box(-3.4, -0.4, 2.9, 3.06, 0, 0.52, '#7f705f', { all: true, top: '#a8988a' });
sheet('front', 3.6, 0, -3.5, 14, 3.5, '#15121f', { solid: true, ppu: 16 }); // dưới lan can là mặt tiền tối, không phải khoảng không
tiles(-0.4, 3.4, -2.9, 2.9, 0.004, 0.42, ['#6a6a70', '#62626a', '#72727a'], undefined, '#45454e');
for (let k = 0; k < 14; k++) sheet('top', rnd(0, 3), rnd(-2.6, 2.6), 0.008, rnd(0.2, 0.6), rnd(0.1, 0.35), '#55555e', { rim: '#55555e' });
box(3.4, 3.58, -2.9, 2.9, 0, 0.52, '#8a7a68', { all: true, top: '#a8988a' }); box(-0.4, 3.4, 2.9, 3.06, 0, 0.52, '#7f705f', { all: true, top: '#a8988a' });
for (let y = -6.9; y < 2.8; y += 0.6) tube([[3.49, y, 0.52], [3.49, y, 0.98]], 0.018, '#5a4a40'); tube([[3.49, -7, 0.98], [3.49, 2.9, 0.98]], 0.022, '#5a4a40');
model('noc_pho');
for (let k = 0; k < 30; k++) { const y = -9 + k * 0.65, h = rnd(0.5, 1.7); sheet('front', 5.6 + rnd(0, 0.8), y, -0.4, 0.68, h, shade('#2a2842', rnd(0.75, 1.25)), { solid: true, ppu: 40 }); glow(); for (let a = 0; a < 6; a++) if (rnd() < 0.45) rect(-0.25 + (a % 3) * 0.18, 0.5 + Math.floor(a / 3) * 0.25, 0.08, 0.1, pick(['#ffd98a', '#ffe8b0', '#8ab0ff'])); }
for (let k = 0; k < 46; k++) ball(8, rnd(-6, 6), rnd(1.4, 4.2), rnd(0.008, 0.018), pick(['#ffffff', '#d8e0ff', '#fff0d0']), { ppu: 16 });
glow(); sheet('front', 7.8, 2.2, 2.3, 0.42, 0.42, '#f4ecd0', { shape: 'circle', rim: '#f4ecd0' }); oval(-0.1, 0.18, 0.11, 0.1, '#d8d0b4', 0.7); oval(0.04, 0.07, 0.08, 0.07, '#d8d0b4', 0.6);
model('noc_do');
// chuồng cu cầu thang bên trái, cửa còn để hé đèn
box(2.3, 3.35, -5.0, -3.6, 0, 2.2, '#7a7078', { front: () => { rect(-0.35, 0, 0.7, 1.75, '#3a3038'); glow(); rect(0.25, 0.04, 0.07, 1.66, '#ffd98a'); } }); box(2.2, 3.45, -5.1, -3.5, 2.2, 2.3, '#4a4450', { all: true });
// dây bóng đèn tròn căng từ chuồng cu qua cột
{ const a = [2.6, -3.6, 2.2], b = [3.0, 1.9, 1.95], at = s => a.map((v, i) => v + (b[i] - v) * s - (i === 2 ? 0.34 * Math.sin(Math.PI * s) : 0));
  tube(Array.from({ length: 11 }, (_, i) => at(i / 10)), 0.005, '#17151c'); for (let i = 1; i < 10; i++) { const p = at(i / 10); glow(); ball(p[0], p[1], p[2] - 0.05, 0.032, i % 3 ? '#ffd98a' : '#ffb070', { rim: '#ffd98a' }); } }
// đồ tiệm sửa xe tha lên: vỏ xe, can dầu, thùng đồ, ghế bố
for (let k = 0; k < 4; k++) tube(Array.from({ length: 17 }, (_, i) => [2.75 + Math.cos(i * Math.PI / 8) * 0.25, -2.85 + Math.sin(i * Math.PI / 8) * 0.25, 0.07 + k * 0.12]), 0.062, '#1c1a20');
box(0.9, 1.15, -3.2, -2.9, 0, 0.36, '#2f6a4a', { all: true }); thung(3.0, 2.45); box(0.6, 1.0, 1.9, 2.5, 0, 0.22, '#a83a30', { all: true });
tube([[2.9, -1.6, 1.55], [2.0, -3.3, 1.55]], 0.006, '#c9c3b2'); for (const [s, c] of [[0.2, '#4a5a6a'], [0.45, '#c9c3b2'], [0.72, '#6a4a4a']]) sheet('front', 2.9 - 0.9 * s, -1.6 - 1.7 * s, 0.95, 0.3, 0.56, c, { wave: 0.02, waves: 3 });
round(2.7, -2.15, 0.55, 0.45, 0.8, '#8fa4ae', {}); round(2.7, -2.15, 1.35, 0.46, 0.09, '#6d808a', { taper: 0.4 }); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) tube([[2.7 + a, -2.15 + b, 0], [2.7 + a, -2.15 + b, 0.57]], 0.025, '#4a4a52');
tube([[3.0, 1.9, 0], [3.0, 1.9, 1.9]], 0.016, '#8f949c'); for (let k = 0; k < 4; k++) tube([[3.0, 1.65 + k * 0.03, 1.55 + k * 0.1], [3.0, 2.15 - k * 0.03, 1.55 + k * 0.1]], 0.007, '#a9afb8');
for (const y of [-0.35, 0.75]) stool(1.95, y, '#3f6e8a');
box(1.55, 1.8, 0.05, 0.35, 0.006, 0.09, '#c98a4a', { all: true, top: '#e8c890' }); for (let k = 0; k < 9; k++) ball(1.6 + rnd(0, 0.14), 0.1 + rnd(0, 0.2), 0.105, 0.028, '#9ab04a', { ppu: 32 });
for (const [x, y] of [[1.5, -0.05], [1.7, 0.45], [1.4, 0.3]]) can(x, y, 0.006);
plant(3.15, -0.9, 0, 0.16, 0.26, 18, 0.26, 1); plant(3.2, 0.9, 0, 0.13, 0.22, 14, 0.22, 1.3);

// ═════ map, khung máy, đèn, người ngồi đứng ở đâu ═════
const lamp = (x, y, z, color, power = 0.9, radius = 3.6, halo = 0.18) => ({ at: [x, y, z], color, radius, power, halo });
const person = (name, cast, at, face, act, says, talk) => ({ name, cast, verb: 'Nhìn', at: [...at, 1], size: [0.4, 0.5, 1.6], stand: [at[0] - 0.7, at[1]], face, act, action: talk ? 'talk' : 'say', ...(talk ? { talk } : { who: name, says }) });
const home = { name: 'Về phòng', verb: 'Về', action: 'travel', map: 'phong_khai', at: [0.15, -2.2, 1], size: [0.3, 1, 2], stand: [0.6, -2.0] };
const SCENE = (name, models, o) => {
  put('', `map.new ${name}`, 'map.theme cinema', 'map.spawn at=1.2,0,0', 'map.bounds 0.05 3.3 -2.3 2.3', 'map.view 31 7.0 1.45', `map.look density=0.01 vignette=0.7 ambient=${o.ambient} key=${o.key} skyTop=${o.sky ?? '#06060a'} skyBottom=${o.low ?? '#0a090d'} ground=#0c0a0e`);
  for (const m of models) put(`map.place ${m} at=0,0,0 id=${m}`);
  put('save');
  fs.writeFileSync(path.join(root, `data/room/${name}.json`), JSON.stringify({
    camera: { yaw: 22, pitch: o.pitch ?? 22, fov: 26.45, distance: o.distance ?? 7.2, target: o.target ?? [2.0, 0, 0.9], follow: 0, sway: 1.2 },
    look: { ...khai.look, ambient: o.ambient, key: o.key, vignette: o.vignette ?? 0.45, reach: 11, light: [0.35, -0.75, -0.55], ...(o.sky ? { skyTop: o.sky, skyBottom: o.low } : {}) },
    begin: { pose: 'stand' }, stage: o.stage, outfits: { detective: 'detective_pho' }, mood: khai.mood, items: khai.items, things: khai.things, idle: {},
    lights: o.lights, objects: { ...o.people, ve_phong: home }, panels: { phone: khai.panels.phone },
  }, null, 1) + '\n');
};
// đồ cầm trên tay: cùng số đo với "things" trong phòng Khải
const hold = (cast, thing) => ({ ...cast, holds: { right: thing } });
const MAY = { shape: 'card', size: [7, 14.5, 0.9], color: '#23232b', glow: '#7f8fc8', at: [8.6, 2.1, 0.8], turn: [0, 0, -70] };
const MIC = { shape: 'stick', size: [3.2, 17, 3.2], color: '#3a3a44', at: [8, 2, 1], turn: [0, 0, -20] };
const AN = (at, face, act, talk) => person('An', 'an', at, face, act, ['An: Ngó gì. Ngồi xuống.'], talk);
const DUC = (at, face, act) => person('Đức', 'duc', at, face, act, ['Đức: Ừ.']);
const TRO = ['tro_vo', 'tro_do'];
// chiều đầu tiên: trải báo ra chiếu, ba đứa ngồi bệt
SCENE('canh_tro_chieu', [...TRO, 'tro_an'], { ambient: '#9a86a0', key: '#ffd0a8', lights: [lamp(2.2, 0.05, 2.1, '#ffd9a0', 0.85), lamp(3.4, 1.4, 1.6, '#ffb878', 0.6)],
  stage: { at: [1.25, -0.15], face: 25, act: 'NGOI_BET_DAT' }, people: { an: AN([2.15, -0.75], -25, 'NGOI_BET_DAT'), duc: DUC([2.3, 0.95], 40, 'NGOI_BET_DAT') } });
// hai giờ sáng: An ngủ, Đức hút thuốc ngoài cửa sổ
SCENE('canh_tro_dem', [...TRO, 'tro_vo_chai'], { ambient: '#3c3e66', key: '#8ea0d8', vignette: 0.6, lights: [lamp(3.6, 0.3, 1.7, '#8ab0ff', 0.55), lamp(1.4, 1.9, 1.4, '#ffb060', 0.35, 2.4)],
  stage: { at: [1.4, -0.1], face: 10, act: 'NGOI_BET_DAT' }, people: { an: AN([2.15, -1.0], 95, 'NAM_NGU'), duc: DUC([2.9, 1.5], -10, 'HUT_THUOC') } });
// sáng ngày thứ tư: ba cái điện thoại cùng reo, đứa nào cũng đứng
SCENE('canh_tro_sang', [...TRO, 'tro_vo_chai'], { ambient: '#a8a4b4', key: '#fff0d8', vignette: 0.3, lights: [lamp(3.4, 0.2, 1.9, '#fff0c8', 0.9), lamp(1.5, -0.8, 2.2, '#e8f0ff', 0.4)],
  stage: { at: [1.3, -0.25], face: 35, act: '' }, people: { an: hold(AN([2.1, -1.0], -35, 'CAM_MOT_TAY_XEM'), MAY), duc: hold(DUC([2.35, 0.85], 35, 'CAM_MOT_TAY_XEM'), MAY) } });
SCENE('canh_karaoke', ['ka_vo', 'ka_ghe', 'ka_ban', 'ka_den'], { ambient: '#6a5a9a', key: '#c0a0e8', lights: [lamp(1.9, -1.2, 2.4, '#ff6aa8', 0.45, 3.2, 0.03), lamp(2.6, 0, 1.6, '#6aa8ff', 0.7, 3.2, 0.1), lamp(1.9, 1.2, 2.4, '#9affc0', 0.4, 3.2, 0.03), lamp(1.2, 0, 1.6, '#ffd0a0', 0.4)],
  stage: { at: [1.3, -1.15], face: 30, act: 'CAM_LY' }, people: { an: hold(AN([2.75, -0.55], 15, 'HAT_HO'), MIC), duc: DUC([1.85, 1.35], 45, 'NGOI_HO') } });
SCENE('canh_pho_dem', ['dem_nen', 'dem_nha', 'dem_cot', 'dem_xe', 'dem_mua'], { ambient: '#3a4266', key: '#90a4e0', sky: '#05060d', low: '#10142a', vignette: 0.6, distance: 8.2, target: [2.0, 0, 1.15],
  lights: [lamp(1.35, -0.85, 2.5, '#ffe0a0', 1.1, 3.2), lamp(2.6, -1.4, 1.1, '#ffb870', 0.4, 2.4, 0.03), lamp(2.0, 1.6, 2.2, '#8ab0ff', 0.45)],
  stage: { at: [0.9, 0.9], face: -30, act: '' }, people: { co_gai: person('Cô gái', 'linh_no', [2.35, -0.35], 15, '', [], 'no_trang') } });
SCENE('canh_noc', ['noc_nen', 'noc_pho', 'noc_do'], { ambient: '#4a4a74', key: '#a8b4e8', sky: '#070a18', low: '#2a2444', vignette: 0.5, pitch: 14, distance: 7.6, target: [2.1, 0.1, 0.85],
  lights: [lamp(1.2, -1.8, 2.2, '#ffc890', 0.7, 3.6, 0.01), lamp(3.0, 1.6, 1.8, '#8ab0ff', 0.55, 3.6, 0.01)],
  stage: { at: [1.95, -0.35], face: 20, act: 'NGOI_NHAU' }, people: { an: AN([1.95, 0.75], -20, 'NGOI_NHAU') } });
// ═════ phòng tiếp dân công an phường: cửa vào trong, băng ghế dài ═════
model('ca_vo');
shell(['#c9c2a4', '#bfb89a', '#d2cbae'], '#9a958a', '#4a5a4a', { goc: false, tile: 0.4, low: '#5a7a5a', back: () => {
  rect(-0.55, 0.02, 1.1, 2.2, '#3a4a3a'); rect(-0.48, 0.06, 0.96, 2.08, '#56705a'); rect(-0.34, 1.35, 0.68, 0.55, '#c9d8d4'); oval(0.3, 1.05, 0.05, 0.05, '#c9a24e');
  rect(-1.1, 2.34, 2.2, 0.52, '#8a2a24'); sign(0, 2.45, 0.28, '#f2d04a', 'CÔNG AN');
  for (const u of [-1.85, 1.2]) { rect(u, 1.1, 0.62, 0.82, '#efe9d6'); rect(u, 1.76, 0.62, 0.16, '#3a5a8a'); for (let k = 0; k < 8; k++) rect(u + 0.06, 1.18 + k * 0.065, rnd(0.3, 0.5), 0.018, '#5a5458', 0.7); }
} });
model('ca_ghe');
for (const y of [1.25, -1.55]) {
  box(3.15, 3.6, y - 0.75, y + 0.75, 0.4, 0.46, '#7a5232', { all: true });
  box(3.55, 3.62, y - 0.75, y + 0.75, 0.62, 0.95, '#6a4628', { all: true });
  for (const dy of [-0.68, 0.68]) for (const x of [3.2, 3.55]) tube([[x, y + dy, 0], [x, y + dy, x > 3.4 ? 0.95 : 0.42]], 0.022, '#3a3438');
}
fan(1.6, -2.4); bulb(2.4, 0, 2.5, '#f4f8ff');
SCENE('canh_cong_an', ['ca_vo', 'ca_ghe'], { ambient: '#a4a8a8', key: '#f4f8e8', vignette: 0.35, lights: [lamp(2.4, 0, 2.4, '#f4f8ff', 0.8), lamp(1.2, -1.6, 2.2, '#ffe8c0', 0.5)],
  stage: { at: [1.2, 0], face: 0, act: '' }, people: {} });
// ═════ góc giường đêm sốt ═════
model('so_vo');
shell(['#3a3a55', '#34344e', '#40405c'], '#4a3c44', '#1c1a28', { tile: 0.3, low: '#2c2a40', back: () => {
  rect(-1.0, 1.15, 1.2, 1.1, '#20243c'); rect(-0.94, 1.21, 1.08, 0.98, '#2e3a68'); oval(-0.6, 1.85, 0.13, 0.13, '#e8ecff', 0.9); rect(-0.42, 1.15, 0.05, 1.1, '#20243c');
  for (let k = 0; k < 9; k++) rect(rnd(0.5, 1.8), rnd(1.3, 2.3), 0.22, 0.28, pick(['#c9c3b2', '#9aa6b8', '#8a7a6a']), 0.5);
} });
model('so_do');
box(-1.2, 4.2, -2.72, -2.6, 0, 2.9, '#34344e', { all: true }); // vách bên trái, máy quay được qua phía này
box(1.85, 2.75, -1.45, 1.1, 0, 0.3, '#4a3428', { all: true }); soft(1.88, 2.72, -1.4, 1.05, 0.28, 0.42, 0.1, '#8a96ac'); soft(2.0, 2.55, -1.1, -0.66, 0.4, 0.53, 0.09, '#d9d6cc');
stool(1.55, -0.8, '#a8322a');
box(1.4, 1.75, 0.55, 0.9, 0, 0.45, '#6a4a34', { all: true }); round(1.55, 0.72, 0.45, 0.04, 0.11, '#d9e2e4', {}); round(1.62, 0.62, 0.45, 0.05, 0.02, '#e8e4d8', {});
sheet('top', 1.5, 0.82, 0.462, 0.14, 0.1, '#2a2a30', {});
fan(1.3, 1.6); bag(3.4, 1.8, '#2f3a4a'); thung(3.3, -2.1);
SCENE('canh_sot', ['so_vo', 'so_do'], { ambient: '#4a4a72', key: '#9aa6d8', vignette: 0.6, lights: [lamp(1.55, 0.75, 1.2, '#ffc070', 0.75, 2.8, 0.03), lamp(3.2, -0.4, 1.9, '#8ab0ff', 0.55)],
  stage: { at: [1.2, 0], face: 0, act: '' }, people: {} });
// ═════ bàn phát sóng mấy tháng sau ═════
model('st_vo');
shell(['#2c2a40', '#28263a', '#312f48'], '#3a3038', '#141220', { tile: 0.35, low: '#232136', back: () => {
  for (let k = 0; k < 24; k++) rect(rnd(-1.9, 1.8), rnd(1.3, 2.5), 0.2, 0.26, pick(['#c9c3b2', '#9aa6b8', '#a8322a']), 0.55);
  rect(-0.8, 2.5, 1.6, 0.09, '#ff5a7a', 0.8);
} });
model('st_do');
box(-1.2, 4.2, -2.72, -2.6, 0, 2.9, '#28263a', { all: true });
box(1.45, 2.45, 0.34, 0.98, 0.7, 0.75, '#6a4a34', { all: true }); for (const x of [1.5, 2.4]) for (const y of [0.39, 0.93]) tube([[x, y, 0], [x, y, 0.7]], 0.025, '#2a2a30');
box(1.62, 2.28, 0.82, 0.87, 0.86, 1.28, '#14141c', { all: true }); box(1.66, 2.24, 0.805, 0.82, 0.9, 1.24, '#8fb8ff', { all: true }); tube([[1.95, 0.85, 0.75], [1.95, 0.85, 0.88]], 0.025, '#2a2a30');
box(1.65, 2.2, 0.42, 0.6, 0.75, 0.77, '#20202a', { all: true, top: '#4a6a9a' });
round(1.55, 0.52, 0.75, 0.045, 0.11, '#e8e4d8', { inner: '#c9a878' });
tube([[2.35, 0.7, 0.75], [2.35, 0.7, 1.15], [2.2, 0.55, 1.25]], 0.012, '#2a2a30'); ball(2.18, 0.53, 1.26, 0.04, '#3a3a44', { ppu: 32 });
box(1.72, 2.12, -0.36, 0.04, 0.4, 0.47, '#2a2a34', { all: true }); box(1.72, 2.12, -0.4, -0.33, 0.55, 1.05, '#32323e', { all: true }); tube([[1.92, -0.16, 0], [1.92, -0.16, 0.4]], 0.035, '#1c1c24');
for (let k = 0; k < 6; k++) can(1.6 + rnd(0, 0.8), 0.66 + rnd(0, 0.12), 0.75);
thung(3.3, -1.9); bag(3.4, 1.9, '#4a3a5a');
SCENE('canh_stream', ['st_vo', 'st_do'], { ambient: '#3a3860', key: '#8a90d0', vignette: 0.65, lights: [lamp(1.9, 0.55, 1.15, '#8fb8ff', 1.0, 2.6, 0.02), lamp(2.6, -1.4, 2.2, '#ff5a8a', 0.5)],
  stage: { at: [1.2, 0], face: 0, act: '' }, people: {} });
// ═════ đêm giả ngủ: nệm trải dưới sàn, Đức đứng trước tấm bảng ═════
model('ng_do');
mat(1.0, 2.1, -1.5, 0.5, '#5a6478'); pillow(1.55, -1.25, '#d9d6cc');
box(3.72, 3.78, 0.15, 1.75, 0.85, 1.85, '#8a6238', { all: true });
box(3.7, 3.72, 0.2, 1.7, 0.9, 1.8, '#b98a52', { all: true });
for (const [y, z, c] of [[0.3, 1.45, '#e8e4d8'], [0.62, 1.2, '#efe2b8'], [1.0, 1.5, '#e8e4d8'], [1.35, 1.15, '#dfe6e8'], [1.45, 1.52, '#efe2b8'], [0.34, 1.0, '#dfe6e8']]) { box(3.69, 3.7, y, y + 0.2, z, z + 0.24, c, { all: true }); ball(3.68, y + 0.1, z + 0.22, 0.016, '#c0392b', { ppu: 24 }); }
for (let k = 0; k < 5; k++) box(3.685, 3.69, 0.34 + k * 0.27, 0.36 + k * 0.27, 1.33, 1.34, '#a8322a', { all: true });
SCENE('canh_gia_ngu', ['so_vo', 'ng_do'], { ambient: '#3e3e68', key: '#8c98d0', vignette: 0.65, pitch: 30, distance: 7.0, target: [2.1, 0, 0.7], lights: [lamp(3.3, 0.9, 1.9, '#ffb864', 0.7, 2.6, 0.02), lamp(1.2, -1.8, 1.9, '#7aa0ff', 0.5)],
  stage: { at: [1.55, -0.5], face: 90, act: 'NAM_NGU' }, people: { duc: hold(DUC([2.95, 0.95], 165, 'CAM_MOT_TAY_XEM'), { shape: 'card', size: [11, 15, 0.3], color: '#e8e4d8', at: [8.6, 3, 0.8], turn: [0, 0, -70] }) } });
put('map.open phong_khai', 'save');
g.flush('canh', 'bối cảnh cho các cảnh mới: phòng thuê, karaoke, góc phố đêm, nóc tiệm');
console.log('Đã viết sáu bối cảnh');

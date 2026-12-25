// Những mảnh ký ức của Khải với Linh: bốn đứa hồi nhỏ (data/characters/*_be, *_c2) và tám khung cảnh để chụp thành ảnh treo trong kho.
// Chạy: node scripts/dung_ky_uc.cjs rồi run scripts/ky_uc.paper và load; chụp từng map anh_k1…anh_k7 ra data/sprites/ky_uc/k<số>.png (xem docs/cat_canh_cuoi.md).
const fs = require('fs'), path = require('path');
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, round } = g;
const { word } = require('./chu_bang.cjs');
const root = path.join(__dirname, '..'), write = (f, v) => fs.writeFileSync(path.join(root, f), JSON.stringify(v, null, 1) + '\n');
const khai = JSON.parse(fs.readFileSync(path.join(root, 'data/room/phong_khai.json')));

// ───────────── bốn đứa hồi nhỏ ─────────────
/** Một cái nơ vải buộc trên tóc: hai cánh, một nút, hai đuôi. at là chỗ nút thắt [ngang, cao, sâu] hệ đầu. */
const no = ([x, y, z], colour = '#fbf8f2', shade = '#cdc6d2', k = 1) => {
  const puff = (w, h, d) => [[10 + h, 0.05, 0.05, 0], [10 + h * 0.72, w * 0.72, d * 0.8, 0], [10, w, d, 0], [10 - h * 0.72, w * 0.72, d * 0.8, 0], [10 - h, 0.05, 0.05, 0]];
  const piece = (dx, dy, dz, w, h, d, roll) => ({ rings: puff(w * k, h * k, d * k), at: [x + dx * k, y - 10 + dy * k, z + dz * k], roll, colour, shade, ink: '#6a6072', over: 9, outline: 0.07 });
  return [piece(-1.4, -2.6, -0.3, 0.9, 2.6, 0.4, -16), piece(1.4, -2.6, -0.3, 0.9, 2.6, 0.4, 16), piece(-3.1, 0.35, 0, 3, 1.9, 1.1, -14), piece(3.1, 0.35, 0, 3, 1.9, 1.1, 14), piece(0, 0, 0.5, 1.05, 1.15, 1.2, 0)];
};
// thân con nít chưa phân trai gái: gender 0, ngực phẳng, đầu to, chân ngắn
const NHO = { gender: 0, headSize: 1.4, legLength: 0.92, build: 0.92, neck: 0.8, bust: 0.5, hips: 0.85, buttocks: 0.85, waist: 1.15 }, GAI = { ...NHO, shoulders: 0.9 };
const TRANG = { cloth: '#f4f2f1', clothShade: '#bdb6c4', shirt: '#f4f2f1' };
const people = {
  linh_be: { base: 'linh_quan', name: 'Linh', height: 0.66, shape: GAI, colors: { ...TRANG, trousers: '#2f3a5c', trousersShade: '#1f2742' }, headMesh: { gear: no([4.6, 16.6, 2.4]) } },
  khai_be: { base: 'detective_hs', name: 'Khải', height: 0.67, shape: NHO, colors: { ...TRANG, trousers: '#2f3a5c', trousersShade: '#1f2742' } },
  an_be: { base: 'an', name: 'An', height: 0.74, shape: { ...NHO, build: 1.02, shoulders: 1.05 }, wear: { shirtTail: null }, colors: { ...TRANG, trousers: '#2f3a5c', trousersShade: '#1f2742', tee: '#f4f2f1', trim: '#bdb6c4' } },
  duc_be: { base: 'duc', name: 'Đức', height: 0.68, shape: { ...NHO, build: 1.12, belly: 1.1 }, colors: { ...TRANG, trousers: '#2f3a5c', trousersShade: '#1f2742' } },
  linh_c2: { base: 'linh_quan', name: 'Linh', height: 0.9, shape: { ...GAI, headSize: 1.16, bust: 0.72, waist: 1 }, colors: { ...TRANG, trousers: '#25242b', trousersShade: '#121217' }, headMesh: { gear: no([4.4, 16.2, 1.6], undefined, undefined, 0.85) } },
  khai_c2: { base: 'detective_hs', name: 'Khải', height: 0.95, shape: { ...NHO, headSize: 1.2, legLength: 1, neck: 0.78, shoulders: 1.06, waist: 1.05 } },
  linh_no: { base: 'nurse_aodai', name: 'Linh', headMesh: { gear: no([4.3, 16.2, 1.2], undefined, undefined, 0.8) } },
};
for (const [id, p] of Object.entries(people)) write(`data/characters/${id}.json`, { id, ...p, lines: [] });

// ───────────── phông riêng của từng tấm ─────────────
const SKY = (top, low) => ({ skyTop: top, skyBottom: low });
model('k_cong'); // cổng trường tiểu học, năm lớp Một
for (const y of [-2.3, 2.3]) { box(3.2, 3.8, y - 0.32, y + 0.32, 0, 2.6, '#d8b878', { all: true, front: () => { rect(-0.32, 0, 0.64, 0.5, '#8a4a38'); for (let k = 0; k < 9; k++) oval(rnd(-0.3, 0.1), rnd(0.5, 2.2), rnd(0.08, 0.25), rnd(0.05, 0.2), '#b8945a', 0.4); } }); box(3.12, 3.88, y - 0.4, y + 0.4, 2.6, 2.74, '#8a4a38', { all: true }); }
box(3.35, 3.6, -2.4, 2.4, 2.74, 3.4, '#8a2f28', { all: true, front: () => { rect(-2.3, 0.05, 4.6, 0.56, '#9c3a30'); word(0, 0.2, 0.28, '#f6e4b4', 'TRƯỜNG TIỂU HỌC'); } });
for (const s of [-1, 1]) for (let k = 0; k < 7; k++) tube([[3.5, s * (1.05 + k * 0.15), 0.1], [3.5, s * (1.05 + k * 0.15), 1.75 + 0.12 * Math.sin(k * 0.9)]], 0.018, '#3f6a7a'); for (const s of [-1, 1]) for (const z of [0.25, 1.6]) tube([[3.5, s * 1.03, z], [3.5, s * 1.98, z]], 0.022, '#3f6a7a');
const troi = (name, bands) => { model(name); sheet('front', 60, 0, -8, 90, 34, bands[0], { ppu: 6, rim: bands[0], grain: 0.1 }); bands.forEach((c, i) => { for (let k = 0; k < 4; k++) rect(-45, 34 * (i + k / 4) / bands.length, 90, 34 / bands.length, c, 0.4); }); for (let k = 0; k < 16; k++) { const u = rnd(-40, 34), v = rnd(12, 28); for (let m = 0; m < 5; m++) oval(u + m * rnd(0.8, 1.6), v + rnd(-0.4, 0.4), rnd(2, 5), rnd(0.6, 1.4), '#fff0d8', 0.22); } };
troi('troi_chieu', ['#f8d8a0', '#f4c48c', '#e0a88c', '#a890a8']); troi('troi_hoang', ['#ffb468', '#f48a5c', '#b8607a', '#5c4478']); troi('troi_sang', ['#f6ecd0', '#cfe0dc', '#a4cade', '#84b4d8']);
model('k_ganh'); // gánh chè của cô Hạnh
for (const y of [-0.62, 0.62]) { round(1.9, y, 0, 0.27, 0.3, '#a87e4c', { taper: 1.15, inner: '#5a3c26' }); round(1.9, y, 0.3, 0.22, 0.26, y < 0 ? '#aab2b8' : '#c9bfa8', { inner: y < 0 ? '#6a3f34' : '#e8dcc0' }); for (const s of [-1, 1]) tube([[1.9, y + s * 0.28, 0.32], [1.9, y, 1.0]], 0.008, '#6a4c30'); }
tube([[1.9, -0.75, 0.98], [1.9, 0, 1.06], [1.9, 0.75, 0.98]], 0.024, '#b48a50'); for (let k = 0; k < 5; k++) round(1.55, -0.3 + k * 0.15, 0, 0.055, 0.06, '#f0ece0', { inner: '#7a4a3a' });
model('k_lop'); // sân sau lớp Bốn, tường vẽ phấn
box(3.4, 3.6, -4, 4, 0, 3.2, '#e0c890', { front: () => { rect(-4, 0, 8, 0.9, '#7a9a84'); rect(-4, 0.9, 8, 0.05, '#5a7a66'); for (let k = 0; k < 24; k++) oval(rnd(-4, 3.6), rnd(0.1, 3), rnd(0.1, 0.5), rnd(0.05, 0.3), '#b89a60', 0.25); word(-0.2, 1.75, 0.3, '#ffffff', '4 ĐỨA'); line([[-1.6, 1.55], [1.2, 1.5]], 0.03, '#ffffff', 0.8); for (const u of [-1.4, -0.7, 0.1, 0.8]) { oval(u, 1.2, 0.18, 0.2, '#ffffff', 0.55); line([[u + 0.09, 1.2], [u + 0.09, 0.98]], 0.025, '#ffffff', 0.7); } } });
model('k_cau'); // lan can cầu, hoàng hôn
box(1.95, 2.05, -4, 4, 0.98, 1.06, '#8a9098', { all: true }); for (let y = -4; y <= 4; y += 0.4) tube([[2, y, 0], [2, y, 1]], 0.03, '#7a8088'); box(1.9, 2.1, -4, 4, 0, 0.14, '#6a6468', { all: true });
sheet('front', 26, 0, -4, 60, 5.2, '#c8785a', { ppu: 20 }); for (let k = 0; k < 150; k++) { const v = rnd(0, 5); line([[rnd(-20, 20), v], [rnd(-20, 20), v]].map((p, i, a) => i ? [a[0][0] + rnd(0.4, 2.2), v] : p), rnd(0.03, 0.09), pick(['#ffcf8a', '#f0a070', '#8a4a58', '#ffe4b0']), 0.6); }
for (let k = 0; k < 16; k++) { const y = -20 + k * 2.6; box(27, 28, y, y + rnd(1.6, 2.5), 0, rnd(1.6, 4.8), shade('#5a3f54', rnd(0.8, 1.15))); }
model('k_pho'); // đứng bên kia đường nhìn vô quán: cột điện, mưa, một mảng tối
box(-1.9, -1.55, 1.15, 1.5, 0, 4, '#0e0c12', { all: true }); 
model('k_tro'); // dãy trọ ban đêm trong mưa: tường khoét ô cửa sổ thật, bên trong là căn phòng sáng đèn
{ const W = '#39405a', U0 = 0.42, U1 = 1.62, V0 = 0.95, V1 = 2.0, X = 4, D0 = -0.98, D1 = -0.14, DH = 2.08;
  const stain = (u0, u1, v0, v1, n) => { for (let k = 0; k < n; k++) { const u = rnd(u0, u1 - 0.3), v = rnd(v0, v1 - 0.2); oval(u, v, rnd(0.15, 0.5), rnd(0.08, 0.3), k % 3 ? '#2a3048' : '#4a5270', 0.28); } };
  const streak = (u, v, len) => { for (let k = 0; k < 4; k++) { const a = u + rnd(-0.06, 0.06); line([[a, v], [a + rnd(-0.02, 0.02), v - len * rnd(0.5, 1)]], rnd(0.008, 0.02), '#1c2134', 0.5); } };
  const skirt = (u0, u1) => { rect(u0, 0, u1 - u0, 0.42, '#252a3e'); rect(u0, 0.42, u1 - u0, 0.02, '#565e7c'); for (let k = 0; k < (u1 - u0) * 7; k++) oval(rnd(u0, u1 - 0.1), rnd(0, 0.16), rnd(0.05, 0.14), rnd(0.03, 0.09), '#141827', 0.6); };
  // tường ghép quanh cửa đi và ô cửa sổ, mỗi mảng một mặt vẽ riêng; u trong mảng tính từ giữa mảng
  const wall = (y0, y1, z0, z1, art) => { const m = (y0 + y1) / 2; sheet('front', X, m, z0, y1 - y0, z1 - z0, W, { ppu: 90, rim: W, grain: 0.5 }); art?.(y => y - m); };
  wall(-5, D0, 0, 3.4, u => { stain(u(-5), u(D0), 0.4, 3.2, 24); skirt(u(-5), u(D0)); streak(u(-1.6), 3.2, 1.2); streak(u(-3), 3.2, 0.9); line([[u(-2.1), 3.3], [u(-1.95), 2.7], [u(-2.08), 2.3], [u(-1.9), 1.9]], 0.012, '#161a2a', 0.8); line([[u(-1.95), 2.7], [u(-1.72), 2.52]], 0.008, '#161a2a', 0.7); });
  wall(D1, U0, 0, 3.4, u => { stain(u(D1), u(U0), 0.5, 3.2, 8); skirt(u(D1), u(U0)); });
  wall(U0, U1, 0, V0, u => { stain(u(U0), u(U1), 0.4, 0.95, 5); skirt(u(U0), u(U1)); for (const s of [0.55, 0.9, 1.35, 1.52]) streak(u(s), V0, 0.45); });
  wall(U0, U1, V1, 3.4, u => { stain(u(U0), u(U1), 0, 1.3, 7); for (let k = 0; k < 5; k++) rect(u(U0), 0, U1 - U0, 0.26 - k * 0.05, '#ffb868', 0.05); });
  wall(D0, D1, DH, 3.4, u => { stain(u(D0), u(D1), 0.1, 1.2, 5); });
  wall(U1, 5, 0, 3.4, u => { stain(u(U1), u(5), 0.4, 3.2, 26); skirt(u(U1), u(5)); streak(u(2.1), 3.2, 1.3); streak(u(4), 3.2, 0.8); // mảng vữa tróc lòi gạch
    poly([[u(1.86), 0.62], [u(2.24), 0.58], [u(2.4), 0.82], [u(2.2), 1.08], [u(1.94), 1.0]], '#4a3440'); for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) rect(u(1.96) + k * 0.17 + (r % 2) * 0.07, 0.65 + r * 0.095, 0.15, 0.075, r + k & 1 ? '#6a4448' : '#5c3c44'); });
  // cửa đi: khung gỗ, ván ghép, khoá móc, vệt sáng lọt dưới khe
  box(X + 0.04, X + 0.09, D0, D1, 0, DH, '#3a4560', { front: () => { const w = D1 - D0; for (let k = 1; k < 5; k++) { rect(-w / 2 + k * w / 5, 0.06, 0.012, DH - 0.12, '#1c2236'); rect(-w / 2 + k * w / 5 + 0.014, 0.06, 0.006, DH - 0.12, '#56628a', 0.6); } for (const v of [0.3, 1.1, 1.8]) { rect(-w / 2 + 0.03, v, w - 0.06, 0.1, '#46527a'); rect(-w / 2 + 0.03, v, w - 0.06, 0.012, '#1c2236'); } for (let k = 0; k < 14; k++) line([[rnd(-0.38, 0.34), rnd(0.1, 1.5)], [rnd(-0.38, 0.34), rnd(0.1, 1.5)]].map((q, i, a) => i ? [a[0][0] + 0.01, a[0][1] + rnd(0.1, 0.4)] : q), 0.006, '#222a42', 0.7); rect(w / 2 - 0.16, 1.0, 0.06, 0.13, '#8a92ac'); oval(w / 2 - 0.15, 0.94, 0.045, 0.05, '#b8a468'); rect(-w / 2, 0, w, 0.022, '#ffb45a', 0.75); } });
  for (const y of [D0 - 0.05, D1 + 0.01]) box(X - 0.05, X + 0.06, y, y + 0.05, 0, DH + 0.05, '#262c42'); box(X - 0.05, X + 0.06, D0 - 0.05, D1 + 0.06, DH, DH + 0.06, '#262c42');
  sheet('front', X - 0.02, (D0 + D1) / 2, 2.24, 0.26, 0.2, '#4c6aa0', { ppu: 220 }); rect(-0.115, 0.012, 0.23, 0.176, '#38548a'); word(0, 0.045, 0.11, '#e4e8f4', '2');
  // trong phòng: vách vàng, kệ sách, lịch, dây đèn, bóng đèn; người ngồi học là nhân vật thật (khai ở FILM)
  sheet('front', X + 1.5, 1.0, 0.3, 3.4, 2.7, '#d8a868', { ppu: 80, rim: '#d8a868' }); fade(-1.7, 0, 3.4, 1.2, '#8a5238', 0.4, 6); rect(-0.62, 1.05, 0.34, 0.46, '#f4e6c8'); rect(-0.62, 1.4, 0.34, 0.11, '#b84a3a'); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) rect(-0.59 + c * 0.06, 1.09 + r * 0.07, 0.035, 0.03, '#a08c74'); rect(0.12, 1.12, 0.7, 0.035, '#6a4028'); for (let k = 0; k < 11; k++) rect(0.15 + k * 0.058, 1.155, 0.046, rnd(0.16, 0.26), pick(['#7a4a5a', '#4a6a7a', '#b8864a', '#8a5a3a', '#5a6a4a']));
  for (const [y, f] of [[U0 - 0.25, 'right'], [U1 + 0.55, 'left']]) sheet(f, X + 0.75, y, 0.3, 1.5, 2.7, '#a87848', { ppu: 40, rim: '#a87848' });
  tube([[X + 0.95, 1.22, 3], [X + 0.95, 1.22, 2.0]], 0.006, '#5a3a28'); ball(X + 0.95, 1.22, 1.96, 0.05, '#fff2c8'); glow(); 
  box(X + 0.18, X + 0.62, U0 - 0.1, U1 + 0.1, 0.92, 0.97, '#7a4a30', { all: true }); for (let k = 0; k < 3; k++) box(X + 0.24, X + 0.44, 1.32, 1.56, 0.97 + k * 0.035, 1.0 + k * 0.035, ['#6a7a94', '#a85a4a', '#d8c49a'][k]); round(X + 0.3, 0.6, 0.97, 0.04, 0.1, '#c8d4d8', { inner: '#7a5a3c' });
  // khung sổ, song sắt, rèm vén hai bên, bậu cửa đọng nước
  for (const [y0, y1, z0, z1] of [[U0 - 0.06, U0, V0 - 0.05, V1 + 0.05], [U1, U1 + 0.06, V0 - 0.05, V1 + 0.05], [U0, U1, V1, V1 + 0.06]]) box(X - 0.05, X + 0.14, y0, y1, z0, z1, '#2a3048', { all: true }); box(X - 0.12, X + 0.14, U0 - 0.1, U1 + 0.1, V0 - 0.07, V0, '#59627e', { all: true });
  for (let k = 1; k < 8; k++) tube([[X, U0 + k * (U1 - U0) / 8, V0], [X, U0 + k * (U1 - U0) / 8, V1]], 0.0085, '#1a1e2e'); for (const z of [V0 + 0.32, V1 - 0.28]) tube([[X, U0, z], [X, U1, z]], 0.0085, '#1a1e2e');
  for (const s of [-1, 1]) sheet('front', X + 0.12, s < 0 ? U0 + 0.11 : U1 - 0.11, V0 + 0.02, 0.24, V1 - V0 - 0.02, '#e09a6a', { ppu: 90, wave: 0.03, waves: 3 }); sheet('front', X + 0.11, (U0 + U1) / 2, V1 - 0.17, U1 - U0, 0.17, '#c87850', { ppu: 80, wave: 0.02, waves: 9 });
  // mái tôn, giọt nước, dây phơi, hiên
  for (let y = -4.9; y < 5; y += 0.2) tube([[3.1, y, 2.82], [4.15, y, 3.2]], 0.06, y * 5 & 1 ? '#3a4058' : '#343a50', { ppu: 24 }); box(3.06, 3.12, -5, 5, 2.74, 2.8, '#262b3e', { all: true });
  for (let y = -4.8; y < 5; y += 0.27) { const z = rnd(0.6, 2.5); tube([[3.05, y + rnd(-0.05, 0.05), z], [3.05, y, z + rnd(0.1, 0.34)]], 0.0045, '#a8b6d8', { ppu: 12 }); }
  tube([[3.45, -5, 2.42], [3.45, -3, 2.34], [3.45, -1.2, 2.42]], 0.006, '#7a8098'); for (const [y, w, c] of [[-2.3, 0.42, '#5a6484'], [-1.75, 0.34, '#6a5068']]) sheet('front', 3.45, y, 1.72, w, 0.62, c, { ppu: 60, wave: 0.025, waves: 2 });
  box(3.1, 4, -5, 5, 0, 0.12, '#444a62', { top: '#555c78' });
  // đồ trước cửa: đôi dép, thau hứng nước, chậu cây, xe đạp dựng vách, đồng hồ điện
  for (const y of [-0.72, -0.58]) { soft(3.62, 3.86, y - 0.045, y + 0.045, 0.12, 0.15, 0.04, '#d8d2dc'); tube([[3.7, y - 0.04, 0.15], [3.72, y, 0.19], [3.7, y + 0.04, 0.15]], 0.008, '#b86a7a'); }
  round(3.35, 0.32, 0.12, 0.17, 0.13, '#6a7ca8', { taper: 1.2, inner: '#8a9cc8' }); for (const [y, h] of [[1.95, 0.5], [2.35, 0.36]]) { round(3.7, y, 0.12, 0.13, 0.2, '#6a4a4a', { taper: 1.25, inner: '#241c24' }); for (let k = 0; k < 9; k++) { const a = k * 0.7; tube([[3.7, y, 0.3], [3.7 + Math.cos(a) * 0.1, y + Math.sin(a) * 0.12, 0.3 + h * 0.7], [3.7 + Math.cos(a) * 0.2, y + Math.sin(a) * 0.26, 0.3 + h * rnd(0.6, 1)]], 0.012, k % 2 ? '#3a5a58' : '#4a6e64', { ppu: 24 }); } }
  box(X - 0.12, X, 0.02, 0.24, 1.55, 1.9, '#6a7088', { all: true, front: () => { oval(-0.07, 0.17, 0.14, 0.13, '#c8d0e0'); rect(-0.06, 0.06, 0.12, 0.05, '#2a3048'); } }); tube([[X - 0.03, 0.13, 1.9], [X - 0.03, 0.13, 3.2]], 0.012, '#262b3e');
  // sân: ô sáng đổ qua song sắt, vũng nước ánh đèn
  sheet('top', 1.2, 0.95, 0.014, 3.4, 1.9, '#2a3044', { ppu: 60, rim: '#2a3044', grain: 0.4 }); for (let k = 0; k < 6; k++) poly([[-0.62 - k * 0.05, 1.9], [0.62 + k * 0.05, 1.9], [0.95 + k * 0.08, 0.1], [-0.95 - k * 0.08, 0.1]], '#ffb45a', 0.07); for (let k = 1; k < 8; k++) line([[-0.6 + k * 0.15, 1.9], [-0.92 + k * 0.23, 0.1]], 0.026, '#2a3044', 0.5); for (let k = 0; k < 16; k++) oval(rnd(-1.6, 1.2), rnd(0.05, 1.6), rnd(0.15, 0.5), rnd(0.03, 0.09), k % 2 ? '#7a88b4' : '#ffc88a', 0.3);
}

const S = { h: 0.62 };
/** tên: [mô hình có sẵn [tên, x, y, yaw, scale]…, người [cast, x, y, hướng, act, feel, holds?]…, máy quay, look, đèn] */
const cup = { right: { shape: 'cup', size: [7, 8, 7], color: '#dfe3e6', fill: '#8a5a44', at: [9, 4, 1], turn: [0, 0, -70] } }, phone = { right: { shape: 'card', size: [6, 12, 1.4], color: '#2a2a34', glow: '#9fb6e8', at: [8.6, 2.1, 0.8], turn: [0, 0, -70] } };
const ground = [[0, 0], [6, 0], [0, 6], [0, -6], [6, 6], [6, -6]].map(([x, y]) => ['hem', x, y]), yard = [-2.4, 2.4, 7.2].flatMap(x => [-4.8, 0, 4.8].map(y => ['gach_san', x, y]));
model('k_kinh'); box(2.6, 2.7, -3, 3, 0, 4, '#0c0d14', { all: true });
model('k_day'); // khúc dây dù xanh trên tờ báo, chụp từ trên xuống
sheet('top', 0, 0, 0, 3, 3, '#6a4a34', { ppu: 90 }); for (let k = 0; k < 40; k++) { const u = rnd(-1.5, 1.4); line([[u, 0], [u + rnd(-0.04, 0.04), 3]], 0.006, '#4a3022', 0.5); }
sheet('top', 0.55, 0.02, 0.004, 1.1, 0.78, '#cfc7b2', { yaw: -5, ppu: 200, crease: 0.006, creasesize: 0.2 }); word(-0.1, 0.66, 0.06, '#3a3438', 'TIN PHỐ'); for (let c = 0; c < 5; c++) for (let k = 0; k < 20; k++) line([[-0.5 + c * 0.2, 0.06 + k * 0.028], [-0.34 + c * 0.2 - (k % 4) * 0.012, 0.06 + k * 0.028]], 0.006, '#6a6460', 0.6);
{ const X = '#3f9a7c', Y = 0.02, z = 0.022, tw = o => ({ ppu: 180, ...o }); const rope = pts => { tube(pts, 0.013, X, tw()); for (let k = 0; k < 90; k++) { const v = k / 90; line([[-0.04, v * 1.2], [0.04, v * 1.2 + 0.02]], 0.004, k % 2 ? '#2c7560' : '#6cc0a4', 0.8); } };
  rope([[0.72, -0.5, z], [0.8, -0.32, z], [0.9, -0.14, z], [0.92, 0, z + 0.012]]); rope([[0.92, 0.09, z + 0.012], [0.98, 0.24, z], [0.9, 0.4, z], [0.76, 0.46, z]]); for (let k = 0; k < 3; k++) rope([[0.862, 0.01 + k * 0.03, z], [0.9, 0.0 + k * 0.03, z + 0.034], [0.95, 0.012 + k * 0.03, z + 0.028], [0.975, 0.03 + k * 0.03, z]]); rope([[0.9, -0.03, z + 0.01], [0.93, 0.045, z + 0.045], [0.9, 0.115, z + 0.01]]); }
sheet('top', 1.16, 0.12, 0.012, 0.42, 0.2, '#f4ecd2', { yaw: 7, ppu: 240 }); for (const [v, w] of [[0.15, 'GHẾ TRONG GẦM BÀN'], [0.07, 'AI ĐẨY VÔ']]) word(0, v - 0.025, 0.036, '#23408c', w);
const FILM = {
  anh_k1: [[...ground, ['k_cong', 0, 0], ['gian_nha', 10, -2], ['gian_nha', 10, 2], ['gian_nha', 10, 6], ['gian_nha', 10, -6], ['cay_phuong', 7, -4.2], ['cay_vua', 6.5, 4.4], ['troi_sang', 0, 0]], [['khai_be', 1.7, -0.36, 24, 'NAM_QUAI_TUI', 'MIM_CUOI'], ['linh_be', 1.7, 0.36, -14, 'VAY_TAY', 'CUOI_TUOI']], [8, 4, 3.7, [1.7, 0, 0.84]], { ...SKY('#9cc4d8', '#f6e4c0'), ambient: '#c8b8b0', key: '#ffe0a8' }],
  anh_k2: [[...ground, ['k_ganh', 0, 0], ['sap_cho', 4.4, 1.6], ['cay_phuong', 6, -3.2], ['nha_tret', 8.5, 0], ['troi_chieu', 0, 0]], [['ns_hanh', 2.55, 0.05, 0, 'CHAP_TAY', 'DIU_DANG'], ['khai_be', 1.4, -0.4, 26, 'CAM_MOT_TAY_XEM', 'CUOI_HIP', cup], ['linh_be', 1.4, 0.36, -22, 'CAM_MOT_TAY_XEM', 'CUOI_TUOI', cup]], [-6, 6, 4.3, [1.8, 0, 0.86]], { ...SKY('#e8b888', '#f8e0b0'), ambient: '#c0a8a0', key: '#ffd090' }],
  anh_k3: [[...yard, ['k_lop', 0, 0]], [['an_be', 1.9, -1.0, -6, 'KHOANH_TAY', 'CUOI_KHAY'], ['linh_be', 1.55, -0.28, 0, 'CHONG_HONG', 'CUOI_TUOI'], ['khai_be', 1.7, 0.42, 0, 'GAI_DAU', 'CUOI_HIP'], ['duc_be', 1.95, 1.1, 8, 'CHAP_TAY', 'XAU_HO']], [5, 4, 4.4, [1.7, 0.05, 0.86]], { ...SKY('#a8c8d0', '#f4e4b8'), ambient: '#c0b8b0', key: '#ffe4ae' }],
  anh_k4: [[['hem', 0, 0], ['hem', 0, 6], ['hem', 0, -6], ['k_cau', 0, 0], ['troi_hoang', 0, 0]], [['linh_c2', 1.45, 0.3, -24, 'CAM_MOT_TAY_XEM', 'XAU_HO', phone], ['khai_c2', 1.45, -0.34, 26, 'GAI_DAU', 'CUOI_HIP']], [-6, 2, 3.7, [1.45, 0, 1.2]], { ...SKY('#8a5a7a', '#ffb070'), ambient: '#a88a98', key: '#ffb078' }],
  anh_k5: [[...yard, ['cay_lon', 6.5, -3.4], ['cay_phuong', 7, 3.4], ['gian_nha', 10, -6], ['gian_nha', 10, -2], ['gian_nha', 10, 2], ['gian_nha', 10, 6], ['la_rung', 1.4, 0.4]], [['detective_hs', 1.6, -0.32, 24, 'MOT_TAY_TUI', 'CUOI_TUOI'], ['linh_no', 1.55, 0.3, -12, 'CHAP_TAY', 'DIU_DANG']], [8, 3, 3.9, [1.55, 0, 1.24]], { ...SKY('#8fa6cf', '#f4dcc0'), ambient: '#cfc2d2', key: '#ffdcaa' }],
  anh_k6: [[['mua_vo', 0, 0], ['mua_quay', 0, 0], ['mua_ke', 0, 0], ['mua_ban', 0, 0], ['mua_ban_bay', 0, 0], ['mua_den', 0, 0], ['mua_cay', 0, 0], ['k_pho', 0, 0]], [['linh_quan', 2.0, -0.7, -62, 'NHIN_TAY', 'MET_MOI']], [2, 6, 8.2, [1.9, 0, 1.35]], { ...SKY('#05060c', '#0a0c16'), ambient: '#6a7090', key: '#d8c8a8' }, [[2.2, -1.2, 2.2, '#ffd9a0', 1]]],
  anh_k8: [[['k_kinh', 0, 0]], [['detective_pho', 1.8, 0, 0, '', 'MET_MOI']], [0, 0, 1.55, [1.8, 0, 1.6]], { ...SKY('#05060a', '#05060a'), ambient: '#4a5474', key: '#7886b0' }],
  anh_k9: [[['k_kinh', 0, 0]], [['detective_pho', 1.8, 0, 0, '', 'NHIN_TRAN'], ['duc', 2.5, 0.3, 0, '', 'NGHIEN_RANG']], [0, 0, 1.55, [1.8, 0, 1.6]], { ...SKY('#05060a', '#05060a'), ambient: '#4a5474', key: '#7886b0' }],
  anh_day: [[['k_day', 0, 0]], [], [0, 62, 2.3, [0.92, 0, 0]], { ...SKY('#201814', '#201814'), ambient: '#b0a496', key: '#fff0d0' }],
  anh_bia: [[['troi_sang', 0, 0]], [['linh_no', 1.8, 0, 0, '', 'DIU_DANG']], [0, 0, 1.15, [1.8, 0, 1.5]], { ...SKY('#a4cade', '#f6ecd0'), ambient: '#d8d0cc', key: '#fff0d8' }],
  anh_k7: [[...ground, ['k_tro', 0, 0]], [['linh_quan', 4.95, 1.08, -14, 'GHI_SO', 'BUON']], [-4, 3, 7.0, [2.6, 0.72, 1.36]], { ...SKY('#070912', '#141a2c'), ambient: '#6a7298', key: '#94a0c8', rain: 0.75 }, [[4.75, 1.1, 1.95, '#ffcf8a', 1.3], [3.3, 1.0, 1.3, '#ffb45a', 0.7]]],
};
for (const [name, [set, cast, view, look]] of Object.entries(FILM)) {
  put('', `map.new ${name}`, 'map.theme cinema', `map.spawn at=${name === 'anh_k6' ? '-1,-7' : '-4.6,0'},0`, 'map.look vignette=0.2 density=0.008 reach=8 ground=#6a5a54 ' + Object.entries(look).map(([k, v]) => `${k}=${v}`).join(' '));
  set.forEach(([m, x, y, yaw = 0, scale = 1], i) => put(`map.place ${m} at=${x},${y},0 yaw=${yaw} scale=${scale} id=${m}_${i + 1}`));
  put('save');
}
put('map.open phong_khai', 'save');
for (const [name, [, cast, [yaw, pitch, distance, target], look, lights = []]] of Object.entries(FILM)) write(`data/room/${name}.json`, {
  camera: { yaw, pitch, fov: 26.45, distance, target, follow: 0, sway: 0 }, look: { ...khai.look, ambient: look.ambient, key: look.key, vignette: 0.25, reach: 8, light: [0.5, 0.4, -0.7] }, begin: { pose: 'stand' }, mood: khai.mood, items: khai.items, things: khai.things, idle: {},
  lights: lights.map(([x, y, z, color, power]) => ({ at: [x, y, z], color, radius: 3.6, power, halo: 0 })), panels: { phone: khai.panels.phone },
  objects: Object.fromEntries(cast.map(([who, x, y, face, act, feel, holds]) => [who, { name: who, verb: 'Nhìn', action: 'say', who: 'Khải', says: ['…'], at: [x, y, 1], size: [0.4, 0.4, 1], stand: [-4.6, 0], cast: who, face, feel, ...(act ? { act } : {}), ...(holds ? { holds } : {}) }])),
});
g.flush('ky_uc', 'phông của những tấm ảnh ký ức');
console.log('Đã viết', Object.keys(people).length, 'đứa hồi nhỏ,', Object.keys(FILM).length, 'khung cảnh');

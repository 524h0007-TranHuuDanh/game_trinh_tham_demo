// Hai sân khấu của màn kết: kho ảnh dưới gầm cầu thang (kho_anh) và nghĩa trang dưới mưa (nghia_trang).
// Chạy: node scripts/dung_ket.cjs rồi run scripts/ket.paper. Ảnh treo trên dây lấy từ data/sprites/ky_uc (chụp bằng dung_ky_uc.cjs).
// Kho: người đi dọc trục Y, dây ảnh căng ở x = DAY.x phía trong; máy quay thường đứng phía -X. dung_man_ket.cjs đọc lại các số đo này.
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, block, box, soft, tube, ball, round, copy, last } = g;
const { word } = require('./chu_bang.cjs');
const { age, tiles, plant } = require('./do_nha.cjs');

const DAY = { x: 2.7, z: 1.56, from: -2.4, step: 0.74, w: 0.48, h: 0.32 }, KINH = { y: 2.95, w: 0.46, h: 0.56 };
const photoAt = i => DAY.from + i * DAY.step;
module.exports = { DAY, KINH, photoAt };
if (require.main !== module) return;

// ═════ KHO ẢNH ═════
const X0 = -3.4, X1 = 4.1, Y0 = -4.2, Y1 = 4.2, H = 2.75, WALL = '#6a665e';
put('map.new kho_anh', 'map.theme cinema', 'map.spawn at=0.6,-2.4,0', `map.bounds ${X0 + 0.2} ${X1 - 0.2} ${Y0 + 0.2} ${Y1 - 0.2}`, 'map.view 0 6 1.4',
  'map.look skyTop=#050508 skyBottom=#050508 ground=#0c0b0f ambient=#6a6886 key=#a4b0d8 power=0.85 fill=0.12 light=0.55,0.5,-0.7 fog=#0a0910 density=0.012 reach=9 vignette=0.55 person=0.3 form=0 tint=#d8d2e4 paint=3 detail=1.2 blur=0.12 ink=#0f0c14,0.2,0.8 hole=1');
model('kho_vo');
tiles(X0, X1, Y0, Y1, 0.004, 0.5, ['#57524c', '#4e4a45', '#5f5a53'], undefined, '#2a2726');
for (let k = 0; k < 5; k++) sheet('top', rnd(X0, X1 - 1), rnd(Y0 + 0.8, Y1 - 0.8), 0.007 + k * 0.0003, rnd(0.5, 1.6), rnd(0.4, 1), '#4a4744', { shape: 'circle', rim: '#4a4744', ppu: 24 });
const wall = (face, x, y, w, low) => { sheet(face, x, y, 0, w, H, WALL, { solid: true, ppu: 70 }); age(-w / 2, w / 2, 0.1, H, 46); rect(-w / 2, 0, w, 0.9, low, 0.8); rect(-w / 2, 0.9, w, 0.03, shade(low, 0.6));
  for (let k = 0; k < 24; k++) oval(rnd(-w / 2, w / 2 - 0.4), rnd(0, 0.5), rnd(0.2, 0.6), rnd(0.1, 0.35), '#2f3a34', 0.22); for (let k = 0; k < 8; k++) { let u = rnd(-w / 2, w / 2), v = rnd(1.2, H); const c = [[u, v]]; for (let m = 0; m < 6; m++) c.push([u += rnd(-0.1, 0.1), v -= rnd(0.05, 0.15)]); line(c, 0.007, '#35312e', 0.8); }
  fade(-w / 2, 0, w, 0.8, INK, 0.45, 6); fade(-w / 2, H - 0.9, w, 0.9, INK, 0.6, 7, false); };
wall('front', X1, 0, Y1 - Y0, '#4c5850'); wall('left', (X0 + X1) / 2, Y1, X1 - X0, '#46524b'); wall('right', (X0 + X1) / 2, Y0, X1 - X0, '#46524b'); wall('back', X0, 0, Y1 - Y0, '#46524b');
sheet('bottom', X0, 0, H, Y1 - Y0, X1 - X0, '#26232a', { ppu: 24 });
for (let x = X0 + 0.8; x < X1; x += 1.4) box(x, x + 0.12, Y0, Y1, H - 0.16, H, '#2f2722', { all: true, ppu: 40 });
// cửa ván mở ra bếp: vệt sáng ấm sau lưng, chỗ Đức đứng thì tối
sheet('back', X0 + 0.015, -2.5, 0, 0.95, 1.6, '#e0a860', { solid: false }); glow(); for (let k = 0; k < 8; k++) rect(-0.47, k * 0.2, 0.94, 0.2, k < 3 ? '#ffcf8a' : '#e8a860', 0.5); rect(-0.47, 0, 0.94, 1.58, '#f0b870', 0.4);
tube([[X0 + 0.04, -3.0, 0], [X0 + 0.04, -3.0, 1.64], [X0 + 0.04, -2.0, 1.64], [X0 + 0.04, -2.0, 0]], 0.045, '#3a2d27'); box(X0 + 0.05, X0 + 0.95, -1.98, -1.93, 0.02, 1.58, '#5e4a3d', { all: true });
sheet('top', X0 + 0.1, -2.5, 0.016, 1.5, 2.8, '#c08a50', { points: [[-0.46, 0], [0.46, 0], [1.0, 2.8], [-1.0, 2.8]], rim: '#c08a50', ppu: 30 }); poly([[-0.46, 0], [0.46, 0], [1.0, 2.8], [-1.0, 2.8]], '#5a4c44', 0.55);
model('kho_den'); // bóng đèn đỏ tráng ảnh, và ô thông gió có trăng
tube([[2.0, 0.4, H], [2.0, 0.4, 2.3]], 0.008, '#151318'); round(2.0, 0.4, 2.24, 0.12, 0.1, '#3a2a2a', { taper: 0.4 }); ball(2.0, 0.4, 2.2, 0.06, '#ff5a3a', { tall: 1.2 }); glow(); rect(-0.2, 0, 0.4, 0.16, '#ff8060'); put('model.light 1.9,0.4,2.05 color=#ff7a58 radius=4.6 power=1.05 flicker=0.05');
sheet('front', X1 - 0.02, 1.2, 1.95, 1.1, 0.5, '#9fb6e8'); glow(); rect(-0.55, 0, 1.1, 0.5, '#8aa2d8'); for (let k = 0; k < 7; k++) rect(-0.55 + k * 0.17, 0, 0.05, 0.5, '#1c1a22');
put('model.light 3.2,1.2,2 color=#8fa6e8 radius=5.5 power=0.7 flicker=0', 'model.light -2.7,-2.5,1 color=#ffb468 radius=3.6 power=0.9 flicker=0.04');
model('kho_ke'); // kệ cũ sát vách trong
for (const [y0, y1] of [[-4.0, -2.3], [2.0, 4.0]]) { for (const z of [0.1, 0.62, 1.16, 1.7]) box(3.55, 4.02, y0, y1, z, z + 0.035, '#5a4434', { all: true }); for (const y of [y0 + 0.03, y1 - 0.03]) for (const x of [3.58, 3.99]) box(x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0, 1.95, '#4a372a', { all: true });
  for (const z of [0.135, 0.655, 1.195, 1.735]) for (let y = y0 + 0.16; y < y1 - 0.2;) { const d = rnd(0.12, 0.34), h = rnd(0.14, 0.36), c = pick(['#6a5a48', '#4a5a60', '#7a6248', '#5a4a52', '#3f4a44']); if (rnd() < 0.5) box(3.64, 3.92, y, y + d, z, z + h, c, { all: true, front: () => rect(-d * 0.3, h * 0.3, d * 0.6, h * 0.25, '#b8ab90', 0.6) }); else round(3.78, y + d / 2, z, Math.min(0.09, d / 2), h, shade(c, 1.25), { taper: 0.95 }); y += d + rnd(0.03, 0.12); } }
model('kho_ban'); // bàn tráng ảnh, cái ghế đẩy vô ngay ngắn
box(3.35, 4.0, -1.9, -0.3, 0.74, 0.79, '#5f4938', { all: true, top: '#6d5542' }); for (const y of [-1.82, -0.38]) for (const x of [3.42, 3.93]) box(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.74, '#4a372a', { all: true });
for (const [y, c] of [[-1.6, '#8a3a34'], [-1.12, '#c9c0ac'], [-0.66, '#3f5a6a']]) { box(3.5, 3.86, y - 0.19, y + 0.19, 0.79, 0.85, c, { all: true, top: shade(c, 0.6) }); }
box(3.2, 3.55, -1.3, -0.92, 0.42, 0.46, '#7a5a40', { all: true }); for (const y of [-1.27, -0.95]) { for (const x of [3.23, 3.52]) box(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, 0.42, '#5a4230', { all: true }); box(3.2, 3.235, y - 0.018, y + 0.018, 0.46, 0.95, '#5a4230', { all: true }); } for (const z of [0.62, 0.78, 0.9]) box(3.2, 3.23, -1.27, -0.95, z, z + 0.05, '#7a5a40', { all: true });
// thùng giấy: ba thùng rời là đạo cụ, đổ khi hai đứa vật nhau
const carton = (x, y, z, s, yaw, c = '#a07c50') => block(x, y, z, s, s * 1.15, s * 0.8, c, { yaw, all: true, front: () => { rect(-s * 0.57, s * 0.36, s * 1.15, 0.05, '#c9b48a', 0.7); line([[-s * 0.2, 0], [-s * 0.2, s * 0.8]], 0.012, '#3f9a7c'); line([[s * 0.2, 0], [s * 0.2, s * 0.8]], 0.012, '#3f9a7c'); }, left: () => rect(-s / 2, s * 0.36, s, 0.05, '#c9b48a', 0.7) });
model('kho_thung'); carton(-2.7, 3.4, 0, 0.6, 12); carton(-2.7, 3.42, 0.48, 0.52, -8, '#96744a'); carton(-1.9, 3.7, 0, 0.5, -14); carton(3.4, -3.6, 0, 0.1, 0); carton(1.2, 3.75, 0, 0.52, 6); carton(1.75, 3.7, 0, 0.44, -12, '#8f6e46');
model('thung_a'); carton(0, 0, 0, 0.52, 8); model('thung_b'); carton(0, 0, 0, 0.46, -10, '#96744a'); model('thung_c'); carton(0, 0, 0, 0.42, 16, '#8a6a44');
// dây dù xanh căng ngang, và từng tấm ảnh
model('kho_day'); { const pts = Array.from({ length: 21 }, (_, i) => { const y = Y0 + (Y1 - Y0) * i / 20; return [DAY.x, y, DAY.z + DAY.h / 2 + 0.05 + 0.05 * (Math.abs(i - 10) / 10) ** 2]; }); tube(pts, 0.009, '#3f9a7c', { ppu: 80 }); }
/** Khung ảnh treo bằng hai kẹp gỗ; gốc mô hình ở đúng chỗ dây để lắc quanh đó. */
const hang = (name, image, w, h, o = {}) => {
  model(name); const drop = -h - 0.05;
  if (o.glass) box(-0.01, 0.015, -w / 2 - 0.03, w / 2 + 0.03, drop - 0.03, drop + h + 0.03, '#2a201a', { all: true });
  sheet('front', -0.012, 0, drop, w, h, o.glass ? '#0a0c12' : '#efe8d8', { ppu: 1150, grain: 0.05, rim: o.glass ? '#0a0c12' : '#cfc6b2' });
  const m = o.glass ? 0 : 0.016; put(`paint.image ky_uc/${image}.png ${g.n(-w / 2 + m)},${g.n(m)} ${g.n(w - 2 * m)}x${g.n(h - 2 * m)}`);
  if (o.glass) { poly([[-w * 0.4, h * 0.15], [-w * 0.15, h * 0.95], [-w * 0.02, h * 0.95], [-w * 0.27, h * 0.15]], '#cfdcf4', 0.07); poly([[w * 0.1, h * 0.1], [w * 0.28, h * 0.9], [w * 0.32, h * 0.9], [w * 0.14, h * 0.1]], '#cfdcf4', 0.06); }
  for (const s of [-1, 1]) box(-0.03, 0.02, s * w * 0.36 - 0.009, s * w * 0.36 + 0.009, -0.075, 0.03, '#c9a874', { all: true, ppu: 60 });
};
for (let i = 0; i < 7; i++) hang('anh_' + (i + 1), 'k' + (i + 1), DAY.w, DAY.h);
hang('kinh_1', 'k8', KINH.w, KINH.h, { glass: true }); hang('kinh_2', 'k9', KINH.w, KINH.h, { glass: true });
model('dao'); // dao bếp rời: cán ở gốc, mũi hướng +Y
box(-0.012, 0.012, -0.12, 0, -0.014, 0.014, '#2a2024', { all: true, ppu: 200 }); sheet('front', -0.001, 0.105, -0.03, 0.21, 0.05, '#d8e0ea', { points: [[-0.105, 0.05], [0.1, 0.05], [0.06, 0.012], [-0.105, 0]], ppu: 300, rim: '#6a7484' }); line([[-0.1, 0.005], [0.06, 0.016]], 0.004, '#ffffff'); sheet('back', 0.001, 0.105, -0.03, 0.21, 0.05, '#c8d0da', { points: [[0.105, 0.05], [-0.1, 0.05], [-0.06, 0.012], [0.105, 0]], ppu: 300, rim: '#6a7484' });
const FIXED = ['kho_vo', 'kho_den', 'kho_ke', 'kho_ban', 'kho_thung', 'kho_day'];
for (const m of FIXED) put(`map.place ${m} at=0,0,0 id=${m}`);
const top = i => DAY.z + DAY.h / 2 + 0.05;
for (let i = 0; i < 7; i++) put(`map.place anh_${i + 1} at=${DAY.x},${g.n(photoAt(i))},${g.n(top(i))} id=anh_${i + 1}`);
for (const k of [1, 2]) put(`map.place kinh_${k} at=${DAY.x},${KINH.y},${g.n(top(0) + 0.05)} id=kinh_${k}`);
put('map.place thung_a at=-1.2,2.75,0 id=thung_a', 'map.place thung_b at=-1.18,2.77,0.42 id=thung_b', 'map.place thung_c at=-1.22,2.74,0.79 id=thung_c', 'map.place dao at=0,0,0.1 id=dao', 'save');

// ═════ NGHĨA TRANG ═════ mộ Linh ở (0, 1.1) quay mặt về -Y; người tới từ phía -Y
put('map.new nghia_trang', 'map.theme cinema', 'map.spawn at=0,-1,0', 'map.bounds -3 3 -8 3', 'map.view 0 7 1.4',
  'map.look skyTop=#4a5568 skyBottom=#9aa4ae ground=#4a5248 ambient=#98a2b4 key=#a8b2c0 power=0.7 fill=0.3 light=0.4,0.3,-0.85 fog=#8a95a2 density=0.032 reach=11 vignette=0.42 person=0.2 form=0 tint=#cfd6e2 paint=3 detail=1.2 blur=1 ink=#2a3038,0.18,0.7 rain=1 clouds=1 cloudLight=#b4bcc6 cloudDark=#5a6472');
const GRASS = ['#4f5f48', '#5a6b4e', '#46543f', '#66764f'];
model('nt_dat'); sheet('top', -15, 0, 0, 60, 60, '#4c5846', { ppu: 14, rim: '#4c5846' }); for (let k = 0; k < 700; k++) { const u = rnd(-30, 29), v = rnd(0, 59); line([[u, v], [u + rnd(-0.1, 0.1), v + rnd(0.2, 0.6)]], rnd(0.03, 0.08), pick(GRASS), 0.6); }
model('nt_loi'); for (let y = -14; y < 0.7; y += 0.62) for (const s of [-1, 0, 1]) sheet('top', -0.29 + s * 0.6 + rnd(-0.01, 0.01), y, 0.012, 0.58, 0.56, shade('#8a8f92', rnd(0.86, 1.08)), { ppu: 50, rim: '#4a5250', grain: 0.5 });
for (let k = 0; k < 9; k++) { sheet('top', rnd(-0.8, 0.3), rnd(-7, 0.2), 0.02 + k * 0.0004, rnd(0.4, 0.9), rnd(0.25, 0.5), '#aab6c4', { shape: 'circle', rim: '#7f8c9a', ppu: 40 }); oval(-0.2, 0.1, 0.35, 0.12, '#dfe8f0', 0.5); }
const tomb = (c, o = {}) => { // mộ gạch men, bia ở đầu gần, quay mặt về -Y
  box(-0.52, 0.52, 0, 1.95, 0, 0.2, '#8f9496', { all: true, ppu: 60 }); box(-0.42, 0.42, 0.12, 1.85, 0.2, 0.46, c, { all: true, ppu: 70, top: shade(c, 1.12), left: () => { for (let k = 0; k < 5; k++) line([[-0.42 + k * 0.2, 0], [-0.42 + k * 0.2, 0.26]], 0.006, shade(c, 0.7)); line([[-0.42, 0.13], [0.42, 0.13]], 0.006, shade(c, 0.7)); }, front: () => { for (let k = 0; k < 9; k++) line([[-0.86 + k * 0.2, 0], [-0.86 + k * 0.2, 0.26]], 0.006, shade(c, 0.7)); } });
  box(-0.36, 0.36, 0.16, 0.28, 0.46, 1.22, o.stone ?? '#6a7076', { all: true, ppu: o.ppu ?? 80, left: o.face ?? (() => { rect(-0.29, 0.08, 0.58, 0.6, '#d8dad6'); oval(-0.1, 0.44, 0.2, 0.22, '#8a8f94'); for (let k = 0; k < 4; k++) line([[-0.2, 0.36 - k * 0.07], [0.2, 0.36 - k * 0.07]], 0.014, '#7a3a34', 0.7); }) }); box(-0.42, 0.42, 0.12, 0.32, 1.22, 1.29, shade(o.stone ?? '#6a7076', 0.85), { all: true });
};
const bowl = () => { round(0, 0.05, 0.2, 0.075, 0.09, '#c9a24e', { taper: 1.2, inner: '#6a5a48' }); };
model('mo_1'); tomb('#7f9aa8'); bowl(); model('mo_2'); tomb('#a88a7a', { stone: '#5a4a48' }); bowl(); model('mo_3'); tomb('#8aa08a', { stone: '#7a7a72' });
model('mo_linh'); tomb('#c4d4dc', { stone: '#4a5058', ppu: 420, face: () => {
  rect(-0.31, 0.05, 0.62, 0.66, '#eceae4'); rect(-0.29, 0.07, 0.58, 0.62, '#f6f4ee'); oval(-0.098, 0.44, 0.196, 0.236, '#8a6a3a'); put('paint.image ky_uc/linh_bia.png -0.088,0.45 0.176x0.216');
  word(0, 0.345, 0.052, '#8a2f28', 'TRẦN NGỌC LINH'); word(0, 0.262, 0.034, '#4a4448', '12-9-2000'); word(0, 0.2, 0.034, '#4a4448', '7-6-2019'); word(0, 0.115, 0.03, '#4a4448', 'MẸ LẬP MỘ'); } });
round(0, -0.02, 0.2, 0.085, 0.1, '#e8e4da', { taper: 1.25, inner: '#6a5a48', paint: () => line([[-0.2, 0.05], [0.2, 0.05]], 0.012, '#3f6e9a') }); for (const [a, h] of [[-0.03, 0.2], [0, 0.24], [0.03, 0.18]]) tube([[a, -0.02, 0.3], [a * 1.6, -0.02, 0.3 + h]], 0.004, '#8a3a2c');
// chè đậu trong ly nhựa mẹ để, và bó cúc trắng
round(-0.3, 0.02, 0.2, 0.04, 0.09, '#e8e0d0', { taper: 1.2, inner: '#7a4a3a' }); for (let k = 0; k < 11; k++) { const a = rnd(-0.09, 0.09), b = rnd(-0.05, 0.05); tube([[0.3, 0.02, 0.21], [0.3 + a, 0.02 + b, 0.4 + rnd(0, 0.08)]], 0.005, '#4a6a44'); ball(0.3 + a, 0.02 + b, 0.44 + rnd(0, 0.07), 0.026, '#f8f6ee', { ppu: 40 }); }
model('no_trang'); // cái nơ vải: hai cánh phồng, hai đuôi rủ, nút ở giữa
for (const s of [-1, 1]) {
  const wing = [[0, 0.035], [s * 0.05, 0.085], [s * 0.105, 0.08], [s * 0.112, 0.03], [s * 0.095, -0.002], [s * 0.045, 0.005]], tail = [[s * 0.004, 0.03], [s * 0.03, 0.02], [s * 0.075, -0.05], [s * 0.05, -0.045], [s * 0.04, -0.062]];
  for (const [face, x, flip] of [['front', -0.012, 1], ['back', 0.012, -1]]) for (const shape of [tail, wing]) { const pts = shape.map(([u, v]) => [u * flip, v + 0.07]); sheet(face, x - (shape === wing ? 0.004 * flip : 0), 0, -0.07, 0.26, 0.18, '#fbf8f0', { points: pts, rim: '#e4dccd', ppu: 420, grain: 0.05 }); if (shape === wing) for (const k of [0.045, 0.07]) line([[s * flip * 0.012, 0.106], [s * flip * 0.06, k + 0.06]], 0.003, '#cfc6b6', 0.8); }
}
ball(0, 0, 0.018, 0.02, '#efe8da', { ppu: 90 });
model('nt_co'); for (let k = 0; k < 46; k++) { const x = rnd(-0.6, 0.6), y = rnd(-0.6, 0.6), h = rnd(0.12, 0.34); tube([[x, y, 0], [x + rnd(-0.06, 0.06), y + rnd(-0.08, 0.08), h * 0.6], [x + rnd(-0.12, 0.12), y + rnd(-0.16, 0.16), h]], 0.008, pick(GRASS), { ppu: 20, taper: 0.3 }); }
model('nt_rao'); for (let y = -3; y <= 3; y += 0.3) tube([[0, y, 0], [0, y, 1.5]], 0.018, '#4a545c', { ppu: 16 }); for (const z of [0.25, 1.35]) tube([[0, -3, z], [0, 3, z]], 0.024, '#4a545c', { ppu: 16 }); box(-0.18, 0.18, -3.2, -2.85, 0, 1.8, '#8a8f8c', { all: true });
for (const m of ['nt_dat', 'nt_loi']) put(`map.place ${m} at=0,0,0 id=${m}`);
put('map.place mo_linh at=0,0.95,0 id=mo_linh', 'map.place no_trang at=0,1.07,1.345 yaw=90 id=no_trang');
let n = 0; for (const x of [2.1, 4.1, 6.3, 8.6]) for (let y = -9.4; y < 12; y += 2.7) put(`map.place mo_${1 + (n * 7 % 3)} at=${g.n(x + rnd(-0.08, 0.08))},${g.n(y + rnd(-0.12, 0.12))},0 id=mo_o${++n}`);
for (const x of [-2.1, 0, -4.2]) for (let y = 3.7; y < 14; y += 2.7) put(`map.place mo_${1 + (n * 5 % 3)} at=${x},${g.n(y)},0 id=mo_o${++n}`);
for (const [m, x, y, yaw, s] of [['cay_phuong', 5.2, 3.3, 20, 1.1], ['cay_phuong', 10.5, -6, 80, 1.3], ['cay_vua', 11, 2, 0, 1.4], ['cay_vua', 10.8, 8.5, 60, 1.5], ['cay_vua', 11.4, -1.6, 160, 1.3], ['cay_vua', 3.4, 14.5, 0, 1.5], ['cay_vua', -2.6, 15.5, 40, 1.6], ['cay_lon', 8, 14, 0, 1.1]]) put(`map.place ${m} at=${x},${y},0 yaw=${yaw} scale=${s} id=nt_${m}_${++n}`);
for (let k = 0; k < 24; k++) put(`map.place nt_co at=${g.n(k % 4 ? rnd(1.2, 9) : rnd(0.7, 1.0))},${g.n(rnd(-8, 8))},0 yaw=${Math.round(rnd(0, 360))} id=nt_co_${k}`);
for (const x of [-5.2, -7.4, -9.8]) for (let y = -12.4; y < 9; y += 2.9) put(`map.place mo_${1 + (n * 5 % 3)} at=${g.n(x + rnd(-0.1, 0.1))},${g.n(y + rnd(-0.12, 0.12))},0 id=mo_o${++n}`);
for (const x of [2.1, 4.3, 0, -2.4]) put(`map.place mo_${1 + (n * 7 % 3)} at=${x},-13.5,0 id=mo_o${++n}`);
for (const [m, x, y, s] of [['cay_vua', -12, -7, 1.5], ['cay_phuong', -12.5, 0, 1.3], ['cay_vua', -12, 6, 1.4], ['cay_vua', -7, -16, 1.6], ['cay_phuong', -1.5, -17.5, 1.3], ['cay_vua', 4.5, -17, 1.5], ['cay_vua', 9.5, -14, 1.4]]) put(`map.place ${m} at=${x},${y},0 yaw=${Math.round(rnd(0, 300))} scale=${s} id=nt_${m}_${++n}`);
for (let y = -12; y < 12; y += 6) put(`map.place nt_rao at=-14,${y},0 id=nt_rao_${++n}`);
for (const x of [-9, 6.5]) put(`map.place nt_rao at=${x},-19,0 yaw=90 id=nt_rao_${++n}`);
for (let y = -12; y < 18; y += 6) put(`map.place nt_rao at=13,${y},0 id=nt_rao_${++n}`);
put('save', 'map.open phong_khai', 'save');
g.flush('ket', 'kho ảnh và nghĩa trang của màn kết');

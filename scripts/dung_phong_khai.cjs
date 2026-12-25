// Sinh scripts/phong_khai.paper: phòng của Khải. Chạy: node scripts/dung_phong_khai.cjs rồi paper -f scripts/phong_khai.paper
// Toạ độ mét: +X sâu vào màn hình, +Y sang phải, +Z lên. Tường cửa sổ ở x=2.9, tường bàn làm việc ở y=2.45.
// Bố cục đo từ tranh gốc bằng phép chiếu ngược của máy quay (yaw 18, pitch 29.5, góc mở 26.45).
const { n, put, model, rnd, replay, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, block, box, soft, tube, ball, round, strip, pile, paper, crumple, can, portrait, COVERS, last, finish } = require('./giay.cjs');

put('map.new phong_khai', 'map.theme night', 'map.spawn at=1.3,0.62,0', 'map.bounds -0.75 2.6 -1.2 1.68');

// ───────────── Vỏ phòng ─────────────
model('phong_vo');
const FLOOR = '#6b666a', WALL = '#5d585e', X0 = -1.4, Y0 = -1.5;
sheet('top', X0, 0.475, 0.01, 3.95, 4.3, FLOOR, { grain: 0.15 });
const TILE = 0.46;
for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) rect(-1.975 + j * TILE, i * TILE, TILE, TILE, shade(FLOOR, rnd(0.86, 1.1)));
for (let i = 0; i < 10; i++) line([[-1.975, i * TILE], [1.975, i * TILE]], 0.008, '#2b282d');
for (let j = 0; j < 9; j++) line([[-1.975 + j * TILE, 0], [-1.975 + j * TILE, 4.3]], 0.008, '#2b282d');
for (let k = 0; k < 90; k++) { const u = rnd(-1.9, 1.8), v = rnd(0.2, 4.2); line([[u, v], [u + rnd(-0.12, 0.12), v + rnd(-0.1, 0.1)]], 0.004, rnd() < 0.5 ? '#837c7e' : '#4a464b', 0.35); }
for (let k = 0; k < 40; k++) oval(rnd(-1.9, 1.7), rnd(0.2, 4), rnd(0.05, 0.3), rnd(0.05, 0.25), rnd() < 0.5 ? '#524d52' : '#7a7476', 0.12);
const shadow = (x0, x1, y0, y1, a = 0.4) => { for (const k of [0.1, 0.05, 0]) rect(y0 - 0.475 - k, x0 - X0 - k, y1 - y0 + 2 * k, x1 - x0 + 2 * k, INK, n(a / 2)); };
shadow(0.55, 2.55, -1.2, 0.18); shadow(2.5, 2.9, -1.4, 0.05); shadow(0.1, 2.35, 1.85, 2.45, 0.6); shadow(2.5, 2.72, 0.2, 0.42); shadow(-0.1, 0.5, -0.25, 0.4);
for (let k = 0; k < 5; k++) { rect(-1.975, 4.3 - 0.08 * (k + 1), 3.95, 0.08 * (k + 1), INK, 0.1); rect(1.975 - 0.08 * (k + 1), 0, 0.08 * (k + 1), 4.3, INK, 0.1); }

/** Vết ố, nứt, loang chân tường. */
const age = (u0, u1, v0, v1, m) => {
  for (let k = 0; k < m; k++) oval(rnd(u0, u1 - 0.2), rnd(v0, v1 - 0.2), rnd(0.08, 0.4), rnd(0.1, 0.5), rnd() < 0.55 ? '#3d393f' : '#756e70', 0.09);
  for (let k = 0; k < m / 3; k++) { let u = rnd(u0, u1), v = rnd(v0 + 0.3, v1); const pts = [[u, v]]; for (let i = 0; i < 4; i++) pts.push([u += rnd(-0.04, 0.04), v -= rnd(0.03, 0.09)]); line(pts, 0.004, '#2a272c', 0.6); }
  for (let k = 0; k < m / 2; k++) { const u = rnd(u0, u1), v = rnd(v0 + 0.5, v1); line([[u, v], [u + rnd(-0.01, 0.01), v - rnd(0.15, 0.5)]], rnd(0.006, 0.02), '#3a363b', 0.25); }
};
const skirting = (w) => { rect(-w / 2, 0, w, 0.1, '#38343a'); rect(-w / 2, 0.1, w, 0.01, '#7a7274'); };
// tường cửa sổ chừa ô trống thật để ánh trăng lọt qua
const WY0 = 0.78, WY1 = 1.66, SILL = 0.8, HEAD = 2.5;
sheet('front', 2.9, (Y0 + WY0) / 2, 0, WY0 - Y0, HEAD, WALL, { grain: 0.35 }); age(-1.1, 1.1, 0, 2.3, 40); fade(-1.2, 0, 2.4, 0.5, INK, 0.3); skirting(WY0 - Y0);
sheet('front', 2.9, (WY0 + WY1) / 2, 0, WY1 - WY0, SILL, WALL, { grain: 0.35 }); age(-0.4, 0.4, 0, 0.75, 14); fade(-0.5, 0, 1, 0.35, INK, 0.25); skirting(WY1 - WY0);
sheet('front', 2.9, (WY1 + 2.45) / 2, 0, 2.45 - WY1, HEAD, WALL, { grain: 0.35 }); age(-0.38, 0.38, 0, 2.3, 16); skirting(2.45 - WY1);
sheet('front', 2.9, 0.475, HEAD, 3.95, 2.2, WALL, { ppu: 8 }); // phần khuất phía trên, chỉ để chắn sáng
sheet('left', 0.75, 2.45, 0, 4.3, 2.3, shade(WALL, 1.12), { grain: 0.45 }); age(-2.1, 2.1, 0, 2.2, 70); fade(-2.15, 0, 4.3, 0.6, INK, 0.35); skirting(4.3);
for (let k = 0; k < 16; k++) { const u = rnd(-0.4, 1.9), v = rnd(0.9, 1.9), r = rnd(0.02, 0.07); poly([[u, v], [u + r, v + r * 0.4], [u + r * 1.2, v - r], [u + r * 0.3, v - r * 1.5], [u - r * 0.4, v - r * 0.6]], rnd() < 0.5 ? '#827a78' : '#4b464a', 0.45); }
sheet('left', 0.75, 2.45, 2.3, 4.3, 2.4, WALL, { ppu: 8 });

// ───────────── Bên ngoài: đêm thành phố, trăng sau mây, cành lá trước hiên ─────────────
model('cua_so');
sheet('front', 3.9, 1.5, 0, 2.6, 1.95, '#141a33', { grain: 0.2, ppu: 160 });
glow();
const SKY = ['#4a4260', '#443f62', '#3b3a61', '#32355d', '#2a2f56', '#232a4f', '#1d2448', '#182040', '#141b38', '#111731'];
SKY.forEach((c, i) => rect(-1.3, 0.72 + i * 0.123, 2.6, 0.126, c));
for (const [r, a] of [[0.5, 0.07], [0.38, 0.09], [0.28, 0.12], [0.2, 0.18], [0.145, 0.3]]) oval(0.16 - r, 1.5 - r, r * 2, r * 2, '#a9b6e6', a); // quầng trăng
oval(0.07, 1.41, 0.18, 0.18, '#eef0f4'); for (const [u, v, r] of [[0.12, 1.5, 0.026], [0.17, 1.46, 0.018], [0.185, 1.53, 0.014]]) oval(u, v, r * 1.5, r, '#cdd3e2', 0.8);
for (let k = 0; k < 46; k++) { const s = rnd(0.004, 0.009); oval(rnd(-1.2, 1.2), rnd(1.15, 1.92), s, s, '#d9def2', rnd(0.35, 0.9)); }
for (const [u, v, w, h, a] of [[-0.62, 1.36, 0.75, 0.06, 0.5], [-0.3, 1.41, 0.55, 0.05, 0.45], [0.02, 1.38, 0.62, 0.045, 0.7], [0.3, 1.33, 0.7, 0.05, 0.5], [-0.8, 1.13, 0.9, 0.05, 0.4], [0.05, 1.1, 0.95, 0.045, 0.4], [-0.55, 1.7, 0.5, 0.035, 0.3]]) { oval(u, v, w, h, '#58608f', a); oval(u + w * 0.2, v + h * 0.35, w * 0.55, h * 0.75, '#7f88b4', a * 0.7); }
// phố xa: nhà ống cao thấp, cửa sổ còn sáng, bồn nước, ăng-ten
const LAMPS = ['#f2c27a', '#e8a95f', '#ffd9a0', '#c9d8ef'];
const town = (base, tall, color, lamp, seen) => { for (let u = -1.3; u < 1.28;) {
  const w = rnd(0.1, 0.2), h = base + rnd(0, tall); rect(u, 0, w, h, color); if (rnd() < 0.5) rect(u + w * 0.15, h, w * 0.35, 0.035, color);
  if (rnd() < 0.35) line([[u + w * 0.7, h], [u + w * 0.7, h + rnd(0.05, 0.11)]], 0.004, color); if (rnd() < 0.3) { oval(u + w * 0.45, h + 0.012, 0.06, 0.036, shade(color, 1.35)); }
  for (let y = h - 0.05; y > 0.28; y -= 0.062) for (let x = u + 0.02; x < u + w - 0.025; x += 0.036) if (rnd() < seen) rect(x, y, 0.017, 0.028, pick(lamp), rnd(0.55, 1));
  u += w + rnd(-0.01, 0.015); } };
town(0.92, 0.24, '#2b2f52', LAMPS, 0.2); rect(-1.3, 0.3, 2.6, 0.62, '#4a4668', 0.18); town(0.68, 0.24, '#1b1e38', LAMPS, 0.26); town(0.42, 0.2, '#10121f', LAMPS, 0.2);
// đèn đường ngoài hẻm và dây điện chùng
for (const [u, v] of [[-0.42, 0.66], [0.34, 0.58], [0.72, 0.7]]) { for (const [r, a] of [[0.13, 0.1], [0.085, 0.16], [0.05, 0.3]]) oval(u - r, v - r, r * 2, r * 2, '#f0a552', a); oval(u - 0.017, v - 0.012, 0.034, 0.024, '#ffe6bd'); line([[u, v], [u + 0.02, 0]], 0.007, '#0c0d16'); }
for (const [v, d] of [[1.03, 0.07], [0.99, 0.09], [0.95, 0.06]]) line([[-1.3, v + 0.05], [-0.7, v - d * 0.6], [0, v - d], [0.7, v - d * 0.5], [1.3, v + 0.07]], 0.006, '#0b0c15');
// cành lá trước cửa, rủ vào từ góc trên và mép dưới
const spray = (pts, n, r) => { line(pts, 0.012, '#0d0f16'); for (let k = 0; k < n; k++) { const f = rnd(0.1, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), g = f - i, u = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * g + rnd(-r, r), v = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * g + rnd(-r, r) - 0.02, a = rnd(-2.6, -0.5), l = rnd(0.05, 0.09), c = Math.cos(a), q = Math.sin(a);
  poly([[u, v], [u + c * l * 0.45 - q * l * 0.22, v + q * l * 0.45 + c * l * 0.22], [u + c * l, v + q * l], [u + c * l * 0.45 + q * l * 0.22, v + q * l * 0.45 - c * l * 0.22]], pick(['#12161c', '#171d22', '#1d262a', '#222d33']), 0.97); } };
spray([[1.2, 1.9], [0.8, 1.72], [0.52, 1.5], [0.36, 1.28]], 70, 0.09); spray([[-1.2, 1.95], [-0.75, 1.84], [-0.45, 1.76]], 34, 0.07); spray([[-1.0, 0.1], [-0.62, 0.42], [-0.42, 0.62]], 40, 0.08);
model('khung_cua');
const FRAME = '#4a454a';
for (const [y0, y1, z0, z1, x0] of [[WY0 - 0.06, WY0 + 0.02, SILL, HEAD, 2.82], [WY1 - 0.02, WY1 + 0.06, SILL, HEAD, 2.82], [WY0, WY1, SILL, SILL + 0.05, 2.82], [0.98, 1.04, SILL, HEAD, 2.84],
  [WY0, WY1, 1.44, 1.48, 2.85], [WY0, WY1, 2.0, 2.04, 2.85]]) box(x0, 2.92, y0, y1, z0, z1, FRAME, { all: true });
box(2.74, 2.92, WY0 - 0.04, WY1 + 0.05, SILL - 0.05, SILL, '#6e686a', { top: '#8f8782', all: true });
for (let k = 0; k < 14; k++) line([[rnd(-0.5, 0.4), rnd(0.02, 0.2)], [rnd(-0.4, 0.5), rnd(0.02, 0.2)]], 0.004, '#5c5555', 0.5);

// ───────────── Rèm vải dày, xếp nếp tới sàn ─────────────
const CLOTH = '#5f585a';
const curtain = (y, w, waves, o = {}) => {
  sheet('front', 2.67, y, 0.015, w, 2.55, CLOTH, { wave: 0.032, waves, taper: 0.93, crease: 0.01, creasesize: 0.4, creaseangle: 90, ppu: 64, grain: 0.5 });
  for (let i = 0; i < waves; i++) { const u = -w / 2 + (i + 0.72) * w / waves; rect(u, 0, w / waves * 0.28, 2.55, '#39343a', 0.55); line([[u + 0.02, 0.05], [u + 0.012, 0.9], [u + 0.024, 2.3]], 0.006, '#2c282d', 0.7); }
  for (let k = 0; k < 10; k++) { const u = rnd(-w / 2, w / 2 - 0.03), v = rnd(0, 1.4); line([[u, v], [u + 0.015, v + rnd(0.2, 0.5)]], 0.007, '#7b7271', 0.5); }
  fade(-w / 2, 0, w, 0.45, INK, 0.3);
  if (o.lit) { // mép rèm hứng sáng từ cửa
    const s = o.lit, e = s > 0 ? w / 2 - 0.13 : -w / 2;
    glow();
    poly([[e + 0.01, 0.62], [e + 0.13, 0.5], [e + 0.125, 1.9], [e + 0.03, 1.9]], '#8b7d72', 0.45); poly([[e + 0.05, 0.75], [e + 0.13, 0.62], [e + 0.13, 0.98], [e + 0.06, 1.05]], '#b39d8b', 0.55);
  }
};
model('rem_mo'); curtain(0.51, 0.52, 6, { lit: 1 }); curtain(1.93, 0.46, 5);
model('rem_dong'); curtain(0.77, 1.1, 11); curtain(1.76, 1.0, 9);
model('thanh_rem'); tube([[2.7, 0.1, 2.58], [2.7, 2.3, 2.58]], 0.015, '#3a353a');

model('cong_tac');
box(2.86, 2.9, 0.13, 0.21, 1.16, 1.29, '#8d8580', { top: '#a39a94' });
sheet('front', 2.856, 0.17, 1.185, 0.045, 0.075, '#aaa19a'); glow(); rect(-0.01, 0.05, 0.02, 0.012, '#c98a4c');

// ───────────── Thảm lông ─────────────
model('tham');
const RUG = '#8f8480';
sheet('top', -0.6, 0.5, 0.018, 0.92, 2.18, RUG, { jitter: 0.005, grain: 1, ppu: 128 });
for (let k = 0; k < 900; k++) { const u = rnd(-0.44, 0.42), v = rnd(0.02, 2.14), a = rnd(0, 6.28), r = rnd(0.012, 0.03); line([[u, v], [u + Math.cos(a) * r, v + Math.sin(a) * r]], rnd(0.004, 0.009), pick(['#b3a196', '#75686a', '#a39288', '#5f5455', '#c0ae9f']), 0.75); }
rect(-0.46, 0, 0.03, 2.18, '#443b3d', 0.6); rect(0.43, 0, 0.03, 2.18, '#443b3d', 0.6); rect(-0.46, 2.13, 0.92, 0.05, '#443b3d', 0.6);

// ───────────── Giường: nệm bo mép, gối phồng, chăn nhàu ─────────────
const BX0 = 0.55, BX1 = 2.42, BY0 = -1.15, BY1 = 0.16, BED = 0.45;
model('giuong');
const WOOD = '#463d3e';
box(BX0, BX1, BY0, BY1, 0.06, 0.25, WOOD);
soft(BX0 + 0.02, BX1, BY0 + 0.02, BY1 - 0.01, 0.24, BED, 0.09, '#77716f', { crease: 0.008, creasesize: 0.35 });
for (let k = 0; k < 16; k++) { const u = rnd(-0.6, 0.55), v = rnd(1.0, 1.75); line([[u, v], [u + rnd(-0.15, 0.15), v + rnd(-0.12, 0.12)], [u + rnd(-0.25, 0.25), v + rnd(-0.2, 0.2)]], 0.007, '#524c4d', 0.5); }
// đầu giường cong
sheet('front', 2.46, -0.72, 0.1, 0.96, 0.7, WOOD, { points: [[-0.48, 0], [0.48, 0], [0.48, 0.58], [0.46, 0.65], [0.41, 0.69], [0.3, 0.7], [-0.48, 0.7]], solid: true });
tube([[2.46, -1.25, 0.8], [2.46, -0.5, 0.8], [2.46, -0.33, 0.785], [2.46, -0.26, 0.72], [2.46, -0.25, 0.3]], 0.022, '#5a4f4e');

// lõi chặn giấu trong nệm: cao hơn một bước chân nên người đi bộ không leo ngang qua giường được
box(BX0 + 0.1, BX1 - 0.02, BY0 + 0.1, BY1 - 0.1, 0.26, 0.437, WOOD, { solid: true, all: true });
// chăn rủ ra ngoài thành giường: chừa chỗ cho nó, đứng sát giường thì ống quần không chìm vào nếp chăn
box(0.5, 1.75, BY1 - 0.04, BY1 + 0.05, 0.02, 0.3, WOOD, { solid: true, all: true });

/** Vỏ gối bị kéo nhọn bốn góc, giữa căng phồng. */
const pillow = (x, y, z, w, d, yaw, color, o = {}) => {
  const a = w / 2, k = 0.035;
  sheet('top', x, y, z, w, d, color, { yaw, puff: 0.17, crease: 0.016, creasesize: 0.17, creaseangle: 40, grain: 0.35, ...o,
    points: [[-a, 0], [-a * 0.55, k], [0, k * 1.3], [a * 0.5, k], [a, 0], [a - k, d * 0.3], [a - k * 1.2, d * 0.6], [a, d], [a * 0.5, d - k], [0, d - k * 1.3], [-a * 0.5, d - k], [-a, d], [-a + k, d * 0.66], [-a + k * 1.2, d * 0.33]] });
  for (const [cu, cv, su, sv] of [[-a, 0, 1, 1], [a, 0, -1, 1], [a, d, -1, -1], [-a, d, 1, -1]]) for (let i = 0; i < 4; i++) { const t = (i + 0.7) / 4.4 * Math.PI / 2, r = rnd(0.1, 0.17); line([[cu + su * 0.025, cv + sv * 0.02], [cu + su * Math.cos(t) * r, cv + sv * Math.sin(t) * r]], 0.006, shade(color, 0.62), 0.6); }
  poly([[-a * 0.4, d * 0.4], [a * 0.05, d * 0.32], [a * 0.35, d * 0.5], [-a * 0.05, d * 0.46]], shade(color, 0.8), 0.45);
};
model('goi');
pillow(1.92, -0.46, BED + 0.01, 0.74, 0.52, -4, '#b7aeac', { pitch: -24, puff: 0.15 }); // dựng chếch vào đầu giường để gối đầu
pillow(1.96, -1.06, BED - 0.01, 0.58, 0.44, 7, '#7d7678');

// chăn dày: vắt ngang giường, rủ xuống cạnh ngoài, mép trên lật xéo
const DUVET = '#565158';
const lie = [[1.1, -1.2, 0.42], [1.1, -1.0, 0.49], [1.1, -0.62, 0.51], [1.1, -0.2, 0.505], [1.1, 0.05, 0.5], [1.1, 0.15, 0.44], [1.1, 0.185, 0.28], [1.1, 0.195, 0.05]];
const L = 1.83, again = replay();
const flap = [[-0.63, 0], [0.4, 0], [0.56, 0.3], [0.64, 0.62], [0.58, 0.95], [0.52, 1.18], [0.5, 1.4], [0.58, 1.55], [0.5, L - 0.03], [0.3, L], [0.12, L - 0.05], [-0.1, L], [-0.36, L - 0.04], [-0.6, L]];
/** Hai bản cùng nếp: rèm mở thì sống nếp hứng trăng, kéo rèm thì tối. */
const duvet = (name, moonlit) => {
  model(name);
  again();
  strip(lie, [1, 0, 0], 1.4, DUVET, { points: flap, crease: 0.1, creasesize: 0.27, creaseangle: 28, puff: 0.05, soft: 0.07, grain: 0.35, ppu: 110, rim: '#2a272c' });
  for (let k = 0; k < 34; k++) { // nếp vẽ tay chạy xéo theo hướng chăn bị kéo
    const u = rnd(-0.55, 0.4), v = rnd(0.25, 1.55), l = rnd(0.12, 0.36), w = rnd(0.012, 0.035), a = rnd(0.75, 1.25);
    const du = Math.cos(a) * l, dv = Math.sin(a) * l;
    poly([[u, v], [u + du * 0.5 - w, v + dv * 0.5 + w], [u + du, v + dv], [u + du * 0.5 + w * 0.5, v + dv * 0.5 - w * 0.3]], rnd() < 0.62 ? '#2f2c33' : '#746d70', 0.75);
  }
  if (moonlit) {
    glow();
    for (const [u, v, l, w, q] of [[0.36, 1.02, 0.44, 0.06, 0.9], [0.2, 1.1, 0.42, 0.075, 1], [0.24, 1.32, 0.3, 0.03, 0.8], [0.03, 0.98, 0.52, 0.055, 0.95], [-0.02, 1.22, 0.32, 0.04, 0.8], [-0.16, 1.05, 0.5, 0.065, 0.9], [-0.33, 1.12, 0.42, 0.05, 0.75], [-0.3, 1.32, 0.34, 0.035, 0.65], [-0.5, 1.22, 0.36, 0.04, 0.55], [0.44, 1.3, 0.26, 0.035, 0.8]]) {
      const p = (s, d) => [u + s * l * 0.22 + d * w, v - 0.3 + s * l * 1.15]; // sống nếp: đầu nhọn, thân răng cưa, đuôi tẽ
      poly([p(0, 0), p(0.22, 0.45), p(0.3, 0.2), p(0.52, 0.95), p(0.6, 0.55), p(0.85, 0.8), p(1, 0.35), p(0.82, 0.1), p(0.7, -0.25), p(0.5, 0.05), p(0.35, -0.3)], '#857469', 0.9 * q);
      line([p(0.3, 0.05), p(0.62, 0.35), p(0.9, 0.4)], 0.008, '#ab9684', 0.7 * q);
    }
  }
  // mép gấp lộ mặt trong
  strip([[1.66, -1.12, 0.5], [1.72, -0.8, 0.535], [1.7, -0.45, 0.535], [1.62, -0.12, 0.53], [1.58, 0.06, 0.505]], [0.9, 0.2, 0], 0.12, '#676067', { puff: 0.03, crease: 0.012, creasesize: 0.12 });
};
duvet('chan_sang', true);
duvet('chan_toi', false);

model('gau_bong'); // bé bông tròn nằm trên chăn
const FUR = '#cdc4bf', gx = 1.2, gy = -0.52, gz = 0.625;
ball(gx, gy, gz + 0.075, 0.125, FUR, { tall: 0.86, ppu: 220 });
for (const u of [-0.052, 0.036]) { oval(u, 0.158, 0.02, 0.024, '#252126'); }
line([[-0.018, 0.146], [-0.007, 0.139], [0.004, 0.143], [0.014, 0.138]], 0.005, '#3a3337'); oval(-0.08, 0.14, 0.026, 0.014, '#a07c7a', 0.6); oval(0.052, 0.14, 0.026, 0.014, '#a07c7a', 0.6);
for (const [dx, dy, dz, r] of [[-0.02, -0.095, 0.165, 0.036], [-0.02, 0.095, 0.165, 0.036], [-0.05, -0.125, 0.06, 0.034], [-0.05, 0.125, 0.06, 0.034], [-0.1, -0.06, -0.005, 0.038], [-0.1, 0.06, -0.005, 0.038]]) ball(gx + dx, gy + dy, gz + dz, r, shade(FUR, 0.95));

// ───────────── Kệ sau đầu giường, bảng manh mối ─────────────
model('ke_dau_giuong');
box(2.6, 2.9, -1.45, -0.47, 0.86, 0.9, '#4a4142');
box(2.86, 2.9, -1.45, -0.47, 0.3, 0.86, '#2a2628');
tube([[2.66, -1.45, 0.82], [2.66, -0.5, 0.82]], 0.008, '#5a5252');
for (let k = 0; k < 8; k++) { const y = -1.3 + k * 0.105; sheet('front', 2.655, y, 0.8 - rnd(0.12, 0.2), 0.05, 0.16, pick(['#575052', '#433e44', '#62595a']), { jitter: 0.004, crease: 0.006, creasesize: 0.08 }); }
pile(2.74, -1.12, 0.9, [0.03, 0.025, 0.035]); can(2.72, -0.78, 0.9, '#5c4a48');

// ───────────── Tủ kệ hẹp, chậu cây ─────────────
model('ke_sach');
const CASE = '#3b3537', KX = 2.56, K0 = -0.42, K1 = 0.06, KH = 1.12;
box(2.87, 2.9, K0, K1, 0, KH, shade(CASE, 0.5));
box(KX, 2.9, K0 - 0.02, K0 + 0.02, 0, KH, CASE, { solid: true, all: true }); box(KX, 2.9, K1 - 0.02, K1 + 0.02, 0, KH, CASE, { solid: true, all: true });
for (const z of [0.03, 0.4, 0.74]) box(KX + 0.01, 2.88, K0 + 0.02, K1 - 0.02, z, z + 0.022, shade(CASE, 1.15));
box(KX - 0.02, 2.92, K0 - 0.04, K1 + 0.04, KH, KH + 0.035, shade(CASE, 1.15), { solid: true });
for (const [i, y] of [-0.33, -0.255, -0.18].entries()) { block(2.68, y, 0.762, 0.2, 0.066, 0.26, '#8b8480', { yaw: i === 2 ? 0 : rnd(-2, 2), front: () => { rect(-0.02, 0.17, 0.04, 0.055, '#5f595a'); oval(-0.011, 0.04, 0.022, 0.022, '#37333a'); line([[-0.012, 0.21], [0.012, 0.21]], 0.004, '#a9a29c'); } }); }
block(2.7, -0.09, 0.762, 0.17, 0.035, 0.22, '#564c4d', { roll: undefined }); block(2.7, -0.045, 0.762, 0.17, 0.03, 0.2, '#6c6563');
round(2.68, -0.3, 0.422, 0.038, 0.09, '#7a7270', { inner: '#2a2528' }); tube([[2.66, -0.265, 0.49], [2.65, -0.235, 0.475], [2.66, -0.262, 0.44]], 0.006, '#7a7270');
round(2.69, -0.16, 0.422, 0.04, 0.1, '#66605f', { inner: '#2a2528' }); round(2.72, -0.05, 0.422, 0.035, 0.14, '#4d4a50', { taper: 0.85 });
sheet('front', 2.76, -0.18, 0.43, 0.13, 0.17, '#8c847d', { pitch: 8 }); portrait(-0.05, 0.02, 0.1, 0.13);
pile(2.72, -0.2, 0.052, [0.03, 0.045, 0.03, 0.035], { yaw: 4 }); crumple(2.6, -0.06, 0.05, 0.04);

/** Lá bản rộng rủ xuống: gốc, hướng, chiều dài. */
const leaf = (x, y, z, angle, len, rise, w, color) => {
  const c = Math.cos(angle), s = Math.sin(angle), p = (d, h) => [x + c * d, y + s * d, z + h];
  const pts = [p(0, 0), p(len * 0.35, rise), p(len * 0.72, rise * 0.95), p(len, rise * 0.25)];
  strip(pts, [-s, c, 0], w, color, { points: [[-w * 0.05, 0], [w * 0.05, 0], [w * 0.34, len * 0.3], [w * 0.5, len * 0.5], [w * 0.36, len * 0.78], [0, len * 1.1], [-w * 0.36, len * 0.78], [-w * 0.5, len * 0.5], [-w * 0.34, len * 0.3]], rim: '#1a1c1a' });
  line([[0, 0.01], [0, len]], 0.005, shade(color, 1.5), 0.7); for (const v of [0.4, 0.58, 0.76]) for (const q of [-1, 1]) line([[0, len * v], [q * w * 0.3, len * (v + 0.13)]], 0.003, shade(color, 1.35), 0.5);
};
const GREEN = ['#454b43', '#3b423b', '#4f554a', '#343a35'];
model('chau_cay');
round(2.72, -0.18, KH + 0.035, 0.075, 0.17, '#5a4d4b', { taper: 1.28, inner: '#211d1f', lip: 0.011 });
for (let k = 0; k < 22; k++) { const a = k * 2.4 + rnd(-0.3, 0.3), q = k / 22; leaf(2.72 + Math.cos(a) * 0.03, -0.18 + Math.sin(a) * 0.03, KH + 0.18 + q * 0.12, a, rnd(0.17, 0.27) * (1.1 - q * 0.4), rnd(0.05, 0.13) + q * 0.06, rnd(0.09, 0.13), pick(GREEN)); }

model('thung_rac');
round(2.52, 0.32, 0, 0.1, 0.36, '#454046', { taper: 1.24, inner: '#141216', lip: 0.011, paint: () => { for (let k = 0; k < 14; k++) line([[-0.3 + k * 0.045, 0.02], [-0.3 + k * 0.045, 0.33]], 0.004, '#332f35', 0.5); } });
put('sheet.set s' + (last() - 2) + ' solid=1');
crumple(2.5, 0.3, 0.33, 0.055); crumple(2.56, 0.36, 0.33, 0.045, '#8f877e'); crumple(2.36, 0.47, 0.0, 0.035); crumple(2.28, 0.36, 0, 0.03, '#8f877e');
model('hop_san');
block(2.72, 1.2, 0, 0.26, 0.2, 0.17, '#4d4442', { yaw: 6 }); line([[-0.1, 0.13], [0.1, 0.13]], 0.02, '#6a5f58', 0.7);
block(2.7, 1.45, 0, 0.2, 0.26, 0.05, '#5b5450', { yaw: -14 });

// ───────────── Tủ đầu giường tiền cảnh: sách, cốc ─────────────
model('tu_dau_giuong');
soft(-0.22, 0.44, -0.32, 0.4, 0.42, 0.46, 0.03, '#3f3838', { solid: true });
box(-0.18, 0.4, -0.28, 0.36, 0, 0.415, '#332e2f', { solid: true, all: true });
const st = pile(0.27, 0.06, 0.46, [0.03, 0.022], { w: 0.22, d: 0.3, yaw: 16, colors: ['#4a4547', '#575152'] });
round(0.3, 0.05, st, 0.038, 0.115, '#6f696c', { taper: 1.04, inner: '#2b2426' });
paper(-0.01, 0.22, 0.462, 0.15, 0.21, 24); crumple(0.06, -0.12, 0.46, 0.035);

model('cay_goc'); // tán lá sát máy quay, chìm trong tối
round(-0.15, -0.78, 0, 0.13, 0.3, '#3a3233', { taper: 1.2, inner: '#17141a' });
tube([[-0.15, -0.78, 0.25], [-0.13, -0.8, 0.6], [-0.1, -0.76, 1.0]], 0.012, '#35302c'); tube([[-0.13, -0.78, 0.4], [-0.05, -0.66, 0.7], [0.02, -0.6, 0.86]], 0.009, '#35302c');
for (let k = 0; k < 34; k++) { const a = k * 2.4 + rnd(-0.3, 0.3), q = k / 34, b = k % 3 === 0; leaf(b ? -0.02 + rnd(-0.05, 0.05) : -0.12, b ? -0.63 : -0.78, 0.42 + q * 0.62, a, rnd(0.17, 0.27), rnd(0.02, 0.09), rnd(0.08, 0.12), pick(['#33382f', '#2b302a', '#3c4035'])); }

// ───────────── Bàn làm việc chạy dọc tường phải ─────────────
model('ban');
const DESK = '#5c5150', DX0 = 0.12, DX1 = 2.34, DY = 1.74, TOP = 0.72;
box(DX0, DX1, DY, 2.44, TOP - 0.045, TOP, DESK, { top: '#6b5f5c', solid: true });
for (let k = 0; k < 46; k++) { const u = rnd(-0.33, 0.33), v = rnd(0.02, 1.6), l = rnd(0.2, 0.7); line([[u, v], [u + rnd(-0.008, 0.008), v + l]], 0.004, pick(['#544947', '#7d706b', '#4b4240']), 0.55); }
for (let k = 0; k < 7; k++) oval(rnd(-0.3, 0.2), rnd(0.1, 1.9), 0.075, 0.075, '#4e4442', 0.25);
rect(-0.35, 0, 0.35, 0.012, '#8a7d76', 0.6);
box(DX0 + 0.05, 0.66, 1.88, 2.42, 0.02, TOP - 0.045, '#3b3436', { solid: true, left: () => { for (const v of [0.03, 0.24, 0.45]) { rect(-0.225, v, 0.45, 0.19, '#443c3e'); line([[-0.225, v], [0.225, v], [0.225, v + 0.19], [-0.225, v + 0.19], [-0.225, v]], 0.006, '#1f1b1e'); rect(-0.05, v + 0.13, 0.1, 0.014, '#857b77'); } } });
box(1.86, DX1 - 0.02, 1.8, 2.42, 0.02, TOP - 0.045, '#3b3436', { solid: true, left: () => { rect(-0.2, 0.03, 0.4, 0.58, '#423a3c'); line([[0, 0.03], [0, 0.61]], 0.006, '#1f1b1e'); } });
box(DX0 + 0.01, DX0 + 0.05, DY + 0.03, DY + 0.07, 0, TOP - 0.045, '#332d2f'); box(0.66, 1.86, 2.36, 2.4, 0.3, TOP - 0.045, '#2c2729');

model('tu_sat'); // tủ đen cao cuối bàn, ô sáng nhỏ
box(2.38, 2.86, 1.98, 2.42, 0, 1.2, '#38343a', { solid: true, left: () => { line([[-0.02, 0.05], [-0.02, 1.15]], 0.006, '#1c1a1e'); for (const v of [0.35, 0.78]) rect(-0.2, v, 0.15, 0.01, '#1f1c21'); } });
sheet('front', 2.374, 2.1, 1.0, 0.055, 0.1, '#2a2a40'); glow(); rect(-0.024, 0.006, 0.048, 0.088, '#4a4c8e'); rect(-0.018, 0.05, 0.036, 0.034, '#7f83c0'); line([[-0.016, 0.035], [0.014, 0.035]], 0.005, '#c9ccff'); rect(-0.02, -0.03, 0.03, 0.006, '#5558a0');
sheet('front', 2.374, 2.29, 0.86, 0.12, 0.15, '#6d6664', { roll: 4 }); for (let i = 0; i < 4; i++) line([[-0.04, 0.03 + i * 0.026], [0.04, 0.03 + i * 0.026]], 0.004, '#474247');

model('man_hinh');
soft(1.4, 1.62, 2.1, 2.36, TOP, TOP + 0.014, 0.012, '#2c2a30'); tube([[1.51, 2.33, TOP], [1.51, 2.36, 0.9], [1.51, 2.34, 0.98]], 0.018, '#2c2a30');
box(1.1, 1.93, 2.3, 2.33, 0.79, 1.22, '#26242a', { pitch: undefined });
sheet('left', 1.515, 2.296, 0.803, 0.805, 0.404, '#262636');
glow();
rect(-0.4, 0, 0.8, 0.404, '#1f2132'); rect(-0.4, 0.38, 0.8, 0.024, '#2b2d44');
rect(-0.39, 0.25, 0.07, 0.11, '#31344c'); for (let i = 0; i < 9; i++) rect(-0.385, 0.235 - i * 0.024, rnd(0.03, 0.075), 0.007, '#454966', 0.8);
for (let i = 0; i < 9; i++) line([[-0.3, 0.02 + i * 0.043], [0.27, 0.02 + i * 0.043]], 0.0025, '#2b2e46', 0.6); for (let i = 0; i < 12; i++) line([[-0.29 + i * 0.05, 0.01], [-0.29 + i * 0.05, 0.37]], 0.0025, '#2b2e46', 0.6);
const net = Array.from({ length: 11 }, () => [rnd(-0.27, 0.24), rnd(0.05, 0.34)]);
for (let i = 1; i < net.length; i++) line([net[i - 1], net[i]], 0.002, '#454966', 0.7); for (const [u, v] of net) oval(u - 0.005, v - 0.005, 0.01, 0.01, '#7a7fa6');
rect(-0.27, 0.33, 0.06, 0.03, '#6d7296'); rect(-0.19, 0.335, 0.03, 0.02, '#767ca8'); rect(0.29, 0.03, 0.1, 0.33, '#262839'); for (let i = 0; i < 12; i++) rect(0.3, 0.33 - i * 0.025, rnd(0.03, 0.08), 0.007, '#4c5070', 0.8);

model('ban_phim');
block(1.34, 2.05, TOP, 0.47, 0.17, 0.022, '#28262e', { yaw: -7, top: '#1f1d28' });
glow(); for (let r = 0; r < 5; r++) { let v = 0.012; while (v < 0.445) { const w = r === 0 && v > 0.12 && v < 0.2 ? 0.13 : rnd() < 0.18 ? 0.036 : 0.021; rect(-0.074 + r * 0.03, v, 0.022, Math.min(w, 0.458 - v), pick(['#5f549e', '#7469b6', '#4f458a', '#6a5fac'])); v += w + 0.008; } }
soft(0.8, 1.02, 1.98, 2.2, TOP, TOP + 0.006, 0.01, '#2e2b31'); soft(0.85, 0.955, 2.06, 2.12, TOP + 0.004, TOP + 0.036, 0.03, '#454148'); line([[0, 0.06], [0, 0.1]], 0.004, '#1f1c21');
tube([[0.955, 2.09, TOP + 0.012], [1.1, 2.16, TOP + 0.01], [1.3, 2.26, TOP + 0.01]], 0.004, '#232025');

model('may_case');
box(0.3, 0.62, 2.14, 2.4, TOP, 1.17, '#2c2a31', { top: '#36333b', all: true });
sheet('front', 0.294, 2.27, TOP + 0.03, 0.23, 0.4, '#1a191e');
glow(); for (const v of [0.03, 0.215]) { // hai quạt gió tím, cánh xoáy
  oval(-0.085, v, 0.17, 0.17, '#4d4690'); oval(-0.077, v + 0.008, 0.154, 0.154, '#232138');
  for (let k = 0; k < 9; k++) { const a = k * 0.698, q = (r, b) => [Math.cos(a + b) * r, v + 0.085 + Math.sin(a + b) * r]; poly([q(0.02, 0), q(0.073, 0.28), q(0.073, 0.72), q(0.024, 0.55)], k % 2 ? '#5f57a0' : '#474080'); }
  oval(-0.022, v + 0.063, 0.044, 0.044, '#2b2846');
}
sheet('left', 0.46, 2.134, TOP + 0.035, 0.26, 0.38, '#201f26'); glow(); for (const v of [0.05, 0.22]) { oval(-0.06, v, 0.11, 0.11, '#39356a'); oval(-0.045, v + 0.015, 0.08, 0.08, '#262442'); } line([[-0.11, 0.03], [0.11, 0.35]], 0.012, '#4a4672', 0.35);

model('khung_anh'); // tấm ảnh hai người, đang để ngay tầm tay
sheet('top', 0.83, 1.88, TOP + 0.004, 0.17, 0.132, '#e7e3e0', { yaw: 100, crease: 0.001, creasesize: 0.12, ppu: 2400 });
put('paint.image phong_khai/anh_cu.png');

model('tai_nghe');
soft(0.63, 0.77, 2.15, 2.29, TOP, TOP + 0.02, 0.018, '#2b292f'); tube([[0.7, 2.24, TOP], [0.7, 2.25, 1.0]], 0.011, '#36333a');
tube([[0.6, 2.2, 0.84], [0.595, 2.21, 0.93], [0.63, 2.22, 1.0], [0.7, 2.225, 1.03], [0.77, 2.22, 1.0], [0.805, 2.21, 0.93], [0.8, 2.2, 0.84]], 0.014, '#38353c');
for (const [x, q] of [[0.605, 1], [0.795, -1]]) { ball(x, 2.19, 0.85, 0.043, '#3f3b43', { tall: 1.15 }); ball(x + q * 0.028, 2.19, 0.85, 0.036, '#27252b', { tall: 1.15 }); }

model('do_tren_ban');
// gạt tàn tròn đầy đầu lọc, giấy vo
round(0.45, 1.95, TOP, 0.058, 0.04, '#55505a', { taper: 1.12, inner: '#1f1c20', lip: 0.009 });
for (let k = 0; k < 8; k++) { const a = rnd(0, 6.28), r = rnd(0, 0.03), b = rnd(0, 6.28); const x = 0.45 + Math.cos(a) * r, y = 1.95 + Math.sin(a) * r; tube([[x, y, TOP + 0.036], [x + Math.cos(b) * 0.03, y + Math.sin(b) * 0.03, TOP + rnd(0.04, 0.06)]], 0.0045, pick(['#a89f94', '#94765c', '#b7afa4'])); }
crumple(0.58, 1.9, TOP, 0.05, '#a1998e'); crumple(0.55, 2.03, TOP, 0.035, '#8f877d');
sheet('top', 1.05, 1.86, TOP + 0.003, 0.11, 0.14, '#98908a', { yaw: -20, crease: 0.004, creasesize: 0.1 }); portrait(-0.045, 0.03, 0.09, 0.095);
sheet('top', 1.16, 1.95, TOP + 0.005, 0.1, 0.13, '#847c78', { yaw: 34, crease: 0.004, creasesize: 0.1 }); portrait(-0.04, 0.03, 0.08, 0.085, '#5d565a');
paper(0.66, 1.82, TOP + 0.003, 0.15, 0.2, -32, '#9a928a');
soft(0.2, 0.34, 1.89, 2.0, TOP, TOP + 0.022, 0.01, '#3a363c', { yaw: undefined }); rect(-0.042, 0.02, 0.084, 0.1, '#29262b');
pile(2.12, 1.93, TOP, [0.035, 0.03, 0.045, 0.028, 0.035], { w: 0.22, d: 0.29, yaw: 8, colors: ['#57494a', '#6d655e', '#474650', '#5f5550', '#8b837a'] });
paper(1.8, 1.92, TOP + 0.003, 0.2, 0.26, 18, '#968e87'); paper(1.72, 1.84, TOP + 0.007, 0.17, 0.22, -11, '#8a827c');
can(1.72, 2.2, TOP, '#5d4d49'); can(1.8, 2.27, TOP, '#4b4f58'); can(1.98, 2.24, TOP, '#5d4d49');
round(1.02, 2.33, TOP, 0.042, 0.1, '#8a817a', { taper: 1.22, inner: '#4b3a33', paint: () => rect(-0.14, 0.03, 0.28, 0.035, '#6e4a44') }); tube([[1.0, 2.33, TOP + 0.09], [1.06, 2.3, TOP + 0.19]], 0.003, '#8f7a63');

// ───────────── Ly cà phê: đứng riêng để cầm đi được ─────────────
model('ly_ca_phe');
round(0.68, 2.06, TOP, 0.036, 0.105, '#b9aa98', { taper: 1.28, inner: '#3a2218', lip: 0.004, shaded: false, paint: () => rect(-0.12, 0.019, 0.24, 0.017, '#604f4b') });
tube([[0.645, 2.04, TOP + 0.07], [0.617, 2.022, TOP + 0.064], [0.613, 2.02, TOP + 0.04], [0.645, 2.04, TOP + 0.02]], 0.0045, '#a89a89');

// ───────────── Kệ treo: sách xiêu vẹo, búp bê nhỏ ─────────────
model('ke_treo');
const SH = 1.36, SY = 2.2;
box(0.98, 2.78, SY, 2.45, SH - 0.035, SH, '#4a4042', { top: '#5a4e4e' });
for (const x of [1.12, 2.5]) { tube([[x, 2.43, SH - 0.2], [x, 2.41, SH - 0.1], [x, 2.28, SH - 0.04]], 0.009, '#2f2a2d'); tube([[x, 2.435, SH - 0.22], [x, 2.435, SH - 0.03]], 0.008, '#2f2a2d'); }
for (let x = 1.52; x < 2.68;) {
  const t = rnd(0.032, 0.07), h = rnd(0.2, 0.33), c = pick(COVERS), d = rnd(0.16, 0.2), gap = rnd() < 0.15 ? 0.03 : 0.003;
  box(x, x + t, 2.43 - d, 2.43, SH, SH + h, c, { top: '#8c847a', left: () => { rect(-t / 2 + 0.006, h * 0.72, t - 0.012, 0.012, '#a59c8f', 0.6); rect(-t / 2 + 0.006, h * 0.18, t - 0.012, 0.008, '#a59c8f', 0.5); if (t > 0.05) rect(-0.012, h * 0.35, 0.024, h * 0.28, shade(c, 1.4), 0.7); } });
  x += t + gap;
}
pile(1.46, 2.31, SH, [0.03, 0.026], { w: 0.17, d: 0.2 });
// búp bê ngồi
const DX = 1.29, DYY = 2.27;
ball(DX, DYY, SH + 0.055, 0.045, '#5c5a66', { tall: 1.2 }); ball(DX, DYY, SH + 0.155, 0.062, '#a3928a', { side: [1, 0, 0] });
for (const u of [-0.024, 0.02]) { oval(u - 0.008, 0.052, 0.016, 0.022, '#262126'); oval(u - 0.004, 0.064, 0.006, 0.006, '#d8d0cc'); }
sheet('left', DX, DYY - 0.058, SH + 0.165, 0.12, 0.06, '#463b3d', { points: [[-0.055, 0.0], [-0.035, 0.022], [-0.02, 0.006], [0, 0.024], [0.02, 0.006], [0.035, 0.022], [0.055, 0], [0.06, 0.035], [0.03, 0.062], [-0.03, 0.062], [-0.06, 0.035]] });
ball(DX, DYY + 0.022, SH + 0.172, 0.064, '#463b3d'); for (const q of [-1, 1]) { ball(DX + q * 0.07, DYY + 0.01, SH + 0.16, 0.028, '#463b3d', { tall: 1.4 }); tube([[DX + q * 0.02, DYY - 0.03, SH + 0.022], [DX + q * 0.032, DYY - 0.085, SH + 0.018]], 0.015, '#8d7f79'); tube([[DX + q * 0.035, DYY - 0.01, SH + 0.085], [DX + q * 0.055, DYY - 0.04, SH + 0.045]], 0.011, '#a3928a'); }
block(1.1, 2.3, SH, 0.1, 0.1, 0.1, '#79706a', { yaw: 14, left: () => rect(-0.03, 0.03, 0.06, 0.035, '#a59c92'), top: '#5b534f' });
crumple(1.1, 2.3, SH + 0.09, 0.035);

// ───────────── Ghế xoay lưng cong, áo khoác vắt ─────────────
model('ghe');
const SEAT = '#3a373d', DARK = '#2a272c', GX = 1.02, GY = 1.38, BY = 1.13;
soft(GX - 0.25, GX + 0.25, GY - 0.24, GY + 0.24, 0.425, 0.495, 0.06, SEAT, { solid: true, crease: 0.004, creasesize: 0.2 });
tube([[GX, GY, 0.1], [GX, GY, 0.26]], 0.032, DARK); tube([[GX, GY, 0.22], [GX, GY, 0.42]], 0.02, '#4a464c'); soft(GX - 0.1, GX + 0.1, GY - 0.12, GY + 0.1, 0.37, 0.41, 0.03, DARK);
for (let k = 0; k < 5; k++) {
  const a = k * Math.PI * 0.4 + 0.45, p = (r, z) => [GX + Math.cos(a) * r, GY + Math.sin(a) * r, z];
  tube([p(0.02, 0.13), p(0.14, 0.115), p(0.27, 0.085)], 0.021, SEAT); tube([p(0.27, 0.09), p(0.275, 0.05)], 0.011, DARK);
  const w = p(0.28, 0.029), s = [-Math.sin(a) * 0.022, Math.cos(a) * 0.022]; tube([[w[0] - s[0], w[1] - s[1], w[2]], [w[0] + s[0], w[1] + s[1], w[2]]], 0.029, '#1f1d21');
}
// lưng ghế: lưới cong ôm lưng trong khung ống bo tròn
const rib = (x, z) => [GX + x, BY - 0.02 - 0.05 * Math.cos(x / 0.24 * 1.3) - 0.1 * Math.max(0, z - 0.75), z];
const loop = [[0, 0.5], [0.12, 0.5], [0.185, 0.54], [0.22, 0.68], [0.225, 0.85], [0.205, 1.0], [0.15, 1.08], [0, 1.1], [-0.15, 1.08], [-0.205, 1.0], [-0.225, 0.85], [-0.22, 0.68], [-0.185, 0.54], [-0.12, 0.5], [0, 0.5]];
tube(loop.map(([x, z]) => rib(x, z)), 0.021, '#454147');
sheet('left', GX, BY - 0.045, 0.5, 0.44, 0.6, '#2b292e', { points: loop.slice(0, -1).map(([x, z]) => [x, z - 0.5]), bend: -50, pitch: 9, solid: true });
for (let k = 0; k < 15; k++) line([[-0.2, 0.04 + k * 0.037], [0.2, 0.04 + k * 0.037]], 0.004, '#3d3a40', 0.6); poly([[-0.14, 0.12], [0.14, 0.12], [0.16, 0.24], [-0.16, 0.24]], '#37343a', 0.8);
tube([[GX, GY - 0.05, 0.39], [GX, BY - 0.02, 0.4], [GX, BY - 0.07, 0.52], [GX, BY - 0.09, 0.75]], 0.022, DARK);
for (const q of [-1, 1]) { const x = GX + q * 0.285; tube([[GX + q * 0.2, GY, 0.42], [x, GY, 0.44], [x, GY, 0.52], [x, GY - 0.02, 0.64]], 0.016, DARK); soft(x - 0.04, x + 0.04, GY - 0.17, GY + 0.14, 0.64, 0.68, 0.03, '#454147', { crease: 0.003, creasesize: 0.1 }); }
model('ao_khoac'); // áo khoác dạ vắt qua lưng ghế
const COAT = '#6f6157', cx = GX + 0.1;
const over = [[cx, BY + 0.05, 0.74], [cx, BY + 0.02, 0.98], [cx, BY - 0.03, 1.125], [cx, BY - 0.1, 1.17], [cx, BY - 0.18, 1.11], [cx, BY - 0.225, 0.86], [cx, BY - 0.24, 0.57], [cx, BY - 0.25, 0.32]];
strip(over, [-1, 0, 0], 0.4, COAT, { points: [[-0.14, 0], [0.15, 0], [0.17, 0.3], [0.16, 0.42], [0.21, 0.6], [0.235, 0.85], [0.26, 1.06], [0.14, 1.12], [0.04, 1.07], [-0.08, 1.13], [-0.2, 1.08], [-0.21, 0.8], [-0.19, 0.6], [-0.15, 0.42], [-0.15, 0.25]],
  wave: 0.028, waves: 3, crease: 0.035, creasesize: 0.2, creaseangle: 86, ppu: 128, rim: '#3a322d' });
for (const [u, w] of [[-0.12, 0.03], [-0.02, 0.022], [0.08, 0.034], [0.17, 0.02]]) poly([[u, 0.5], [u + w, 0.75], [u + w * 1.4, 1.08], [u - w * 0.2, 1.04]], '#4b413b', 0.7);
line([[-0.1, 0.46], [0.02, 0.5], [0.12, 0.45]], 0.018, '#504640', 0.8); line([[-0.06, 0.55], [-0.07, 1.05]], 0.006, '#8b7b6f', 0.8); line([[0.12, 0.56], [0.15, 1.02]], 0.006, '#8b7b6f', 0.6);
tube([[cx - 0.17, BY - 0.13, 1.1], [cx - 0.2, BY - 0.22, 0.92], [cx - 0.2, BY - 0.25, 0.7], [cx - 0.17, BY - 0.27, 0.5]], 0.045, shade(COAT, 0.95), { crease: 0.016, creasesize: 0.1 });

// ───────────── Tường: bảng điều tra, áp phích, giấy dán ─────────────
const pin = (u, v) => { oval(u - 0.01, v - 0.01, 0.02, 0.02, '#8f3b3f'); oval(u - 0.004, v, 0.006, 0.006, '#c98a88'); };
const notes = (u, v, w, h, rows = 5) => { for (let i = 0; i < rows; i++) line([[u, v + h - i * h / rows], [u + w * rnd(0.55, 1), v + h - i * h / rows]], 0.005, '#5b5459', 0.8); };
model('bang_dieu_tra');
box(2.87, 2.9, -1.42, -0.5, 0.98, 2.1, '#3a3233');
sheet('front', 2.864, -0.96, 1.0, 0.88, 1.08, '#57493f', { grain: 1 }); for (let k = 0; k < 120; k++) oval(rnd(-0.43, 0.42), rnd(0, 1.05), 0.01, 0.01, rnd() < 0.5 ? '#453930' : '#6c5c4f', 0.7);
const card = (y, z, w, h, roll, photo) => {
  sheet('front', 2.852 - last() * 0.00001, y, z, w, h, photo ? '#9f9790' : '#928a82', { roll, bend: 9 });
  if (photo) { portrait(-w / 2 + 0.013, h * 0.26, w - 0.026, h * 0.66); line([[-w * 0.3, h * 0.13], [w * 0.2, h * 0.13]], 0.005, '#4a444a'); } else notes(-w * 0.38, h * 0.12, w * 0.76, h * 0.7);
  pin(0, h - 0.018);
};
card(-0.86, 1.33, 0.2, 0.25, 9, true); card(-0.55, 1.2, 0.15, 0.2, 5, true); card(-0.72, 1.08, 0.15, 0.17, 6, false); card(-1.2, 1.35, 0.17, 0.22, -7, true); card(-1.1, 1.05, 0.2, 0.2, -4, false); card(-0.62, 1.45, 0.13, 0.13, -4, false); card(-0.93, 1.03, 0.14, 0.18, -10, true); card(-0.8, 1.68, 0.18, 0.22, 4, true); card(-1.18, 1.7, 0.2, 0.2, 8, false);
const knots = [[-0.86, 1.56], [-0.55, 1.385], [-0.72, 1.235], [-0.93, 1.19], [-1.2, 1.55], [-0.86, 1.56], [-0.72, 1.235], [-1.1, 1.235]];
for (let i = 1; i < knots.length; i++) { const [a, b] = [knots[i - 1], knots[i]]; tube([[2.835, ...a], [2.83, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.012], [2.835, ...b]], 0.0025, '#8a3438'); }

const tape = (u, v) => poly([[u - 0.04, v - 0.01], [u + 0.03, v + 0.018], [u + 0.04, v - 0.004], [u - 0.03, v - 0.03]], '#a0967f', 0.7);
model('giay_tuong');
sheet('left', 0.7, 2.438, 1.32, 0.42, 0.62, '#47434a', { roll: -1.5, crease: 0.006, creasesize: 0.3 }); // tờ tìm người
rect(-0.19, 0.53, 0.38, 0.06, '#6b4344'); for (let i = 0; i < 7; i++) rect(-0.15 + i * 0.044, 0.545, 0.03, 0.03, '#a89c94', 0.8);
rect(-0.17, 0.15, 0.34, 0.36, '#5a555c'); poly([[-0.14, 0.15], [-0.07, 0.27], [0.07, 0.27], [0.14, 0.15]], '#2f2c33'); oval(-0.085, 0.24, 0.17, 0.22, '#29262c'); oval(-0.052, 0.25, 0.104, 0.14, '#857a78'); notes(-0.16, 0.03, 0.32, 0.1, 4); tape(-0.19, 0.61); tape(0.19, 0.6);
sheet('left', 0.24, 2.438, 1.2, 0.34, 0.42, '#6f6864', { roll: 3, crease: 0.008, creasesize: 0.25 }); // bài báo cắt
rect(-0.15, 0.34, 0.3, 0.045, '#38343a'); rect(-0.15, 0.17, 0.14, 0.15, '#4a454b'); notes(0.0, 0.17, 0.15, 0.14, 6); notes(-0.15, 0.03, 0.3, 0.1, 4); tape(0, 0.415);
sheet('left', 1.16, 2.438, 1.5, 0.15, 0.2, '#9b938c', { roll: -4 }); portrait(-0.055, 0.05, 0.11, 0.13); tape(0, 0.195);
sheet('left', 1.36, 2.438, 1.62, 0.12, 0.13, '#8a827b', { roll: 3 }); notes(-0.045, 0.02, 0.09, 0.08, 4);
sheet('left', 0.8, 2.438, 1.0, 0.19, 0.2, '#5b5456', { roll: -5 }); notes(-0.07, 0.03, 0.14, 0.13, 5); sheet('left', 0.98, 2.438, 1.12, 0.11, 0.12, '#877f78', { roll: 6 }); notes(-0.04, 0.02, 0.08, 0.07, 3);
sheet('left', -0.12, 2.438, 1.1, 0.3, 0.45, '#4d484e', { roll: -3 }); portrait(-0.12, 0.05, 0.24, 0.34);

// ───────────── Góc phải tiền cảnh: thùng giấy, sách chồng bậc ─────────────
model('thung_giay');
let hz = 0; for (const [i, t] of [0.24, 0.2, 0.18].entries()) { block(-0.12 + i * 0.03, 2.24, hz, 0.34, 0.36, t, ['#54494a', '#4a4445', '#5a4f4b'][i], { yaw: [4, -7, 5][i], solid: i === 0 }); hz += t; }
pile(-0.05, 2.24, hz, [0.05, 0.04, 0.05, 0.035, 0.045], { w: 0.22, d: 0.29, yaw: -6 }); pile(-0.02, 1.96, 0, [0.06, 0.05, 0.07, 0.05, 0.06, 0.05, 0.04, 0.05], { w: 0.22, d: 0.28, yaw: 9 });
const CARD = '#66564b';
box(-0.62, -0.2, 1.5, 2.1, 0, 0.46, CARD, { top: '#2a2423', all: true, solid: true });
sheet('left', -0.41, 1.5, 0.46, 0.42, 0.2, CARD, { pitch: 38 }); sheet('front', -0.62, 1.8, 0.46, 0.6, 0.2, shade(CARD, 0.9), { pitch: 35 });
for (const [y, h] of [[1.62, 0.14], [1.74, 0.2], [1.9, 0.12]]) block(-0.4, y, 0.4, 0.3, 0.045, h, pick(COVERS), { yaw: rnd(-6, 6), top: '#8c847a', all: true });

// ───────────── Bừa bộn của người ở một mình ─────────────
model('bua_bon');
paper(1.92, 0.98, 0.02, 0.2, 0.27, 38, '#8f8780'); paper(2.12, 1.34, 0.02, 0.18, 0.25, -24, '#8a827b'); paper(0.42, 1.28, 0.02, 0.19, 0.26, 62, '#857d77');
crumple(1.78, 1.36, 0.0, 0.04); crumple(0.3, 1.02, 0.0, 0.035);
can(2.74, 0.12, 0, '#574947', 35); can(0.34, 1.5, 0, '#4b4f58', 110); can(0.24, 1.58, 0, '#5d4d49');
// tất dưới sàn
tube([[1.62, 0.3, 0.03], [1.68, 0.36, 0.035], [1.78, 0.35, 0.03]], 0.03, '#6b6566', { crease: 0.012, creasesize: 0.05 });
pile(1.95, 0.42, 0, [0.03, 0.04, 0.025], { yaw: 24 });
for (const pts of [[[0.5, 2.3, 0.68], [0.5, 2.2, 0.2], [0.75, 2.05, 0.01], [1.1, 2.2, 0.01], [1.5, 2.0, 0.01], [1.85, 2.1, 0.01]], [[2.86, 1.7, 0.3], [2.8, 1.75, 0.02], [2.5, 1.7, 0.01], [2.36, 1.9, 0.01]], [[0.62, 2.43, 0.9], [0.9, 2.44, 0.98], [1.0, 2.44, 1.2], [0.98, 2.44, 1.33]]]) tube(pts, 0.006, '#26232a');

finish('phong_khai', 'phòng của Khải');
// map.new ở trên xoá luôn tầng dưới, nên dựng xong phòng là đặt lại cả nhà
require('fs').appendFileSync(require('path').join(__dirname, 'phong_khai.paper'), 'run scripts/nha_khai.paper\nmap.place nguoi_duc at=1.98,-8.42,0 yaw=-90 id=duc_bep\nmap.place nguoi_an at=0.55,-8.45,0 yaw=-60 id=an_bep\nsave\n');

// Sinh scripts/san_truong.paper: sân trường lúc nắng xiên. Chạy: node scripts/dung_san_truong.cjs rồi paper -f scripts/san_truong.paper
// Bố cục theo tranh data/sprites/san_truong/san.png: cây lớn trong bồn bên trái, nhà cầu mái tôn sau cây, dãy lớp học
// sau lưng và bên phải, sảnh vào có mái bằng. Hai nhân vật đứng quanh gốc toạ độ, nửa sân phía -X để trống cho máy quay.
const { put, model, rnd, pick, shade, sheet, copy, rect, oval, poly, line, fade, box, tube, last, finish } = require('./giay.cjs');

const RIM = '#4a3b45', STONE = '#c9b3a4', STONE_DARK = '#a8949a', WALL = '#d8c1ab', GLASS = '#8390b6', STEEL = '#8f8a9c';
const LEAF = ['#566a56', '#6b8058', '#8fa35c', '#b7c069', '#d3d37d'];
const stone = { all: true, rim: RIM, ppu: 64 };

put('map.new san_truong', 'map.theme cinema', 'map.spawn at=0,0,0', 'map.view 9 9 1', 'map.bounds -6 6 -11 9',
  'map.look skyTop=#8fa6cf skyBottom=#f4dcc0 ambient=#d3c8dc key=#ffdcaa power=1.3 fill=0.1 light=0.44,0.56,-0.7 fog=#cdb7bd density=0.012 reach=13'
  + ' ground=#a99a9e vignette=0.35 person=0.24 form=0 tint=#ece2e2 paint=3 detail=1.2 blur=1 ink=#5a4648,0.16,0.7');

// ───────────── Gạch lát: một ô mẫu 4,8 m trải khắp sân ─────────────
const SLAB = 4.8, CELL = 0.6, TILE = '#cbb8ae';
model('gach_san');
sheet('top', 0, 0, 0.004, SLAB, SLAB, TILE, { ppu: 80, grain: 0.35, rim: TILE });
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) rect(-SLAB / 2 + j * CELL, i * CELL, CELL, CELL, shade(TILE, rnd(0.93, 1.05)));
for (let k = 0; k < 60; k++) oval(rnd(-2.3, 2), rnd(0.1, 4.4), rnd(0.05, 0.3), rnd(0.04, 0.2), pick(['#b7a2a0', '#dccabb']), 0.18);
for (let i = 0; i <= 8; i++) { line([[-SLAB / 2, i * CELL], [SLAB / 2, i * CELL]], 0.014, '#8d7a80'); line([[-SLAB / 2 + i * CELL, 0], [-SLAB / 2 + i * CELL, SLAB]], 0.014, '#8d7a80'); }
for (let k = 0; k < 14; k++) { const u = rnd(-2.2, 2.2), v = rnd(0.2, 4.5); line([[u, v], [u + rnd(-0.2, 0.2), v + rnd(-0.15, 0.15)]], 0.006, '#9a868a', 0.6); }

// ───────────── Tán lá: vài mảng lá vẽ kỹ, chép ra nhiều mảng xoay khác nhau ─────────────
/** Viền răng cưa bo tròn như lá sồi trong tranh. */
const ragged = (cx, cy, w, h, lobes, points) => { const a0 = rnd(0, 6.28), wob = rnd(0, 6.28); return Array.from({ length: points }, (_, i) => {
  const a = i / points * 2 * Math.PI, r = 0.84 + 0.13 * Math.abs(Math.sin(a * lobes / 2 + a0)) + (i % 2 ? 0.05 : -0.05) + 0.06 * Math.sin(2 * a + wob);
  return [cx + Math.cos(a) * w / 2 * r, cy + Math.sin(a) * h / 2 * r]; }); };
/** tone: chỗ khuất hay chỗ hứng nắng. */
const clump = (w, h, tone) => {
  sheet('front', 0, 0, -20, w, h, LEAF[tone], { points: ragged(0, h / 2, w, h, 9, 44), rim: shade(LEAF[tone], 0.7), ppu: 84, grain: 0.25 });
  for (let k = 0; k < 7; k++) { const u = rnd(-0.32, 0.32) * w, v = rnd(0.2, 0.75) * h, s = rnd(0.25, 0.4); poly(ragged(u, v, w * s, h * s, 7, 30), LEAF[Math.max(0, tone - 1)], 0.8); }
  for (let k = 0; k < 9; k++) { const u = rnd(-0.34, 0.3) * w, v = rnd(0.42, 0.86) * h, s = rnd(0.16, 0.32); poly(ragged(u, v, w * s, h * s, 7, 26), LEAF[Math.min(4, tone + 1)], 0.85); }
  for (let k = 0; k < 26; k++) { const u = rnd(-0.4, 0.38) * w, v = rnd(0.12, 0.88) * h, l = rnd(0.05, 0.09); poly([[u, v], [u + l * 0.6, v + l * 0.35], [u + l * 1.2, v], [u + l * 0.6, v - l * 0.3]], LEAF[pick([Math.max(0, tone - 1), Math.min(4, tone + 1), Math.min(4, tone + 2)])], 0.7); }
  return last();
};
/** Mảng mẫu chỉ để chép, xong thì giấu đi. */
const hide = list => list.forEach(from => put(`sheet.set s${from} visible=0`));
/** Tán hình bầu: mảng sẫm ở trong và dưới, mảng sáng ở trên và phía có nắng. */
const crown = (count, cx, cy, cz, rx, ry, rz, w, hole) => {
  const kinds = [0, 1, 1, 2, 3].map((tone, i) => [tone, clump(w * [1.15, 1, 1.1, 0.95, 0.85][i], w * [0.8, 0.72, 0.8, 0.68, 0.6][i], tone)]);
  for (let k = 0; k < count; k++) {
    const up = 1 - 2 * (k + 0.5) / count, a = k * 2.39996, side = Math.sqrt(1 - up * up), r = rnd(0.72, 1);
    const x = Math.cos(a) * side * r, y = Math.sin(a) * side * r, sun = up * 0.8 - y * 0.35 - x * 0.2 + rnd(-0.3, 0.3);
    if (hole?.(x, y, up)) continue;
    const [, from] = kinds[sun > 0.55 ? 4 : sun > 0.2 ? 3 : sun > -0.1 ? 2 : sun > -0.45 ? 1 : 0];
    copy(from, cx + x * rx, cy + y * ry, cz + up * r * rz - w * 0.35, { yaw: Math.round(rnd(-75, 75)), pitch: Math.round(rnd(-8, 40)), roll: Math.round(rnd(-22, 22)) });
  }
  hide(kinds.map(k => k[1]));
};
const BARK = '#6d5556';
model('cay_lon');
tube([[0, 0, -0.05], [0.03, 0.02, 0.8], [0, -0.03, 1.9], [0.04, 0.04, 3.0], [0, 0.02, 4.4]], 0.27, BARK, { taper: 0.55, crease: 0.03, creasesize: 0.25, creaseangle: 90, rim: RIM });
for (let k = 0; k < 40; k++) { const u = rnd(-0.8, 0.8), v = rnd(0, 3.6); line([[u, v], [u + rnd(-0.04, 0.04), v + rnd(0.2, 0.6)]], rnd(0.012, 0.03), pick(['#4d3b42', '#8f7468', '#a98a74']), 0.7); }
for (const [z, y, x, h, r] of [[2.0, -1.7, 0.3, 2.1, 0.12], [2.5, 1.6, -0.2, 1.9, 0.13], [3.1, -0.7, -0.8, 1.7, 0.1], [2.9, 0.9, 0.9, 1.8, 0.1]]) tube([[0, 0, z], [x * 0.35, y * 0.4, z + h * 0.3], [x * 0.8, y * 0.8, z + h * 0.65], [x, y, z + h]], r, shade(BARK, 0.92), { taper: 0.5, rim: RIM });
crown(74, 0, 0, 5.3, 2.7, 3.3, 1.75, 1.75, (x, y, up) => up < -0.75);
model('cay_vua');
tube([[0, 0, -0.05], [0.04, 0.05, 1.1], [-0.03, -0.02, 2.4]], 0.11, BARK, { taper: 0.6, rim: RIM });
for (const [y, x] of [[-0.7, 0.2], [0.6, -0.2]]) tube([[0, 0, 1.4], [x * 0.5, y * 0.5, 2.0], [x, y, 2.7]], 0.05, BARK, { rim: RIM });
crown(30, 0, 0, 3.0, 1.15, 1.35, 1.25, 1.15);
model('bui_cay');
{ const kinds = [0, 1, 2].map(t => clump(0.85, 0.66, t));
  for (let k = 0; k < 13; k++) copy(kinds[k < 5 ? 0 : k < 9 ? 1 : 2], rnd(-0.28, 0.28), -1.05 + (k * 0.618 % 1) * 2.1, (k < 5 ? 0 : k < 9 ? 0.12 : 0.26) + rnd(0, 0.06), { yaw: Math.round(rnd(-70, 70)), pitch: Math.round(rnd(0, 30)), roll: Math.round(rnd(-14, 14)) });
  hide(kinds); }

// ───────────── Bồn cây, ghế đá ─────────────
const curb = (x0, x1, y0, y1, h, t = 0.22) => { box(x0, x0 + t, y0, y1, 0, h, STONE, stone); box(x1 - t, x1, y0, y1, 0, h, STONE, stone); box(x0 + t, x1 - t, y0, y0 + t, 0, h, STONE, stone); box(x0 + t, x1 - t, y1 - t, y1, 0, h, STONE, stone); };
model('bon_lon'); curb(-1.45, 1.45, -1.7, 1.7, 0.48); sheet('top', -1.25, 0, 0.4, 3.0, 2.5, '#6b565a', { rim: RIM, ppu: 48 });
model('bon_dai'); curb(-0.42, 0.42, -1.3, 1.3, 0.34, 0.12); sheet('top', -0.32, 0, 0.28, 2.4, 0.64, '#6b565a', { rim: RIM, ppu: 48 });
model('ghe_da');
box(-0.24, 0.24, -0.85, 0.85, 0.4, 0.5, shade(STONE, 1.05), stone);
for (const y of [-0.62, 0.42]) box(-0.17, 0.17, y, y + 0.2, 0, 0.4, STONE_DARK, stone);

// ───────────── Dãy lớp học: một gian 4 m, hai tầng, chép dọc theo sân ─────────────
const pane = (u, v, w, h, cols) => {
  rect(u - 0.07, v - 0.07, w + 0.14, h + 0.14, '#b59d92'); rect(u, v, w, h, GLASS);
  for (let k = 0; k < 6; k++) { const x = u + rnd(0, w * 0.8), y = v + rnd(0, h * 0.6); poly([[x, y], [x + w * 0.12, y], [x + w * 0.2, y + h * 0.4], [x + w * 0.08, y + h * 0.4]], pick(['#a3b0d2', '#b4c0dc', '#6c79a4']), 0.5); }
  rect(u, v + h * 0.86, w, h * 0.14, '#5a6590', 0.6);
  for (let k = 0; k <= cols; k++) rect(u + w * k / cols - 0.03, v, 0.06, h, '#d9c8bb'); for (const f of [0, 0.62, 1]) rect(u - 0.03, v + h * f - 0.03, w + 0.06, 0.06, '#d9c8bb');
};
model('gian_nha');
sheet('front', 0.35, 0, 0, 4, 3.3, WALL, { ppu: 56, rim: RIM, grain: 0.35 });
fade(-2, 0, 4, 1.1, '#8a7480', 0.35, 5); rect(-2, 0, 4, 0.28, '#a08c90'); for (let k = 0; k < 16; k++) oval(rnd(-2, 1.4), rnd(0.2, 2.8), rnd(0.2, 0.7), rnd(0.1, 0.4), pick(['#c2a998', '#e6d2ba']), 0.25);
pane(-1.55, 0.95, 1.35, 1.65, 2); pane(0.2, 0.95, 1.35, 1.65, 2);
const lower = last();
copy(lower, 0.35, 0, 3.6);
box(0, 0.5, -2.22, -1.78, 0, 7.2, WALL, stone); // cột
box(0.05, 0.5, -1.78, 1.78, 3.25, 3.62, shade(WALL, 0.97), stone); box(-0.1, 0.5, -2, 2, 6.9, 7.3, shade(WALL, 1.02), stone); // dầm, mái
box(0.18, 0.36, -1.78, 1.78, 0.82, 0.9, shade(WALL, 1.06), stone); box(0.18, 0.36, -1.78, 1.78, 4.42, 4.5, shade(WALL, 1.06), stone); // bậu cửa sổ

// ───────────── Sảnh vào ─────────────
model('sanh');
box(-3.4, 0.4, -3, 3, 3.0, 3.55, shade(WALL, 1.02), { ...stone, top: '#b3a2ad' });
for (const x of [-3.05, -0.9]) for (const y of [-2.7, 2.2]) box(x, x + 0.5, y, y + 0.5, 0, 3.0, WALL, stone);
for (let k = 0; k < 3; k++) box(-3.9 + k * 0.32, 0.35, -2.2, 2.2, k * 0.14, (k + 1) * 0.14, shade(STONE, 0.95 + k * 0.03), stone);
sheet('front', 0.3, 0, 0.42, 4.2, 2.5, GLASS, { ppu: 56, rim: RIM }); pane(-2.05, 0.05, 4.1, 2.35, 5);

// ───────────── Nhà cầu mái tôn ─────────────
model('nha_cau');
for (const x of [-1.9, 1.9]) for (const y of [-1.1, 1.1]) box(x - 0.055, x + 0.055, y - 0.055, y + 0.055, 0, 2.75, STEEL, { ...stone, ppu: 32 });
for (const y of [-1.1, 1.1]) box(-2.4, 2.4, y - 0.05, y + 0.05, 2.7, 2.82, shade(STEEL, 0.9), { ...stone, ppu: 32 });
sheet('top', -2.4, 0, 2.86, 3.0, 4.8, '#b9adbb', { rim: '#6d6474', ppu: 48 });
for (let k = 0; k < 20; k++) { rect(-1.5 + k * 0.15, 0, 0.05, 4.8, '#94899c', 0.8); rect(-1.45 + k * 0.15, 0, 0.02, 4.8, '#d8ccd2', 0.7); }

// ───────────── Tường rào ─────────────
model('tuong_rao');
box(-0.1, 0.1, -2.4, 2.4, 0, 1.7, shade(WALL, 0.96), stone); box(-0.18, 0.18, -2.62, -2.3, 0, 2.05, WALL, stone); box(-0.16, 0.16, -2.4, 2.4, 1.7, 1.82, shade(STONE, 1.02), stone);

// ───────────── Lá rụng ─────────────
model('la_rung');
{ const kinds = ['#a9794f', '#c49a5a', '#8f6a50'].map(c => { sheet('top', 0, 0, -20, 0.12, 0.12, c, { points: [[0, 0], [0.035, 0.03], [0.045, 0.07], [0.012, 0.13], [-0.03, 0.08], [-0.035, 0.03]], rim: '#6a4c40', ppu: 96 }); line([[0, 0], [0.01, 0.11]], 0.006, '#6a4c40', 0.8); return last(); });
  for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), r = 1.2 + 1.5 * Math.sqrt(rnd()); copy(pick(kinds), Math.cos(a) * r, Math.sin(a) * r * 1.1, 0.012, { yaw: Math.round(rnd(0, 360)) }); }
  hide(kinds); }

// ───────────── Xếp chỗ ─────────────
const spots = {
  gach_san: [], cay_lon: [[3.6, -5.2], [-4.6, -7.4, 100], // cây sau lưng máy, chỉ để bóng lá đổ xuống sân
     [15, -13.5, 60, 1.15], [-3.5, -16.2, 150, 1.1], [6.5, -16.8, 230, 1.05]],
  cay_vua: [[7.7, -7.2, 0, 1.1], [7.8, 1.6, 90, 1], [7.7, 11.3, 200, 1.05], [3.8, 11.6, 120, 0.95], [-1.4, 11.7, 40, 1.05], [-6.5, 11.6, 300, 1]],
  bui_cay: [[2.85, -5.2], [4.35, -5.2, 180], [3.6, -4.15, 90], [3.6, -6.25, 270], [7.9, -9, 0], [7.9, -6, 180], [7.9, -2.6, 0], [7.9, 0.3, 180], [6.4, 11.6, 90], [2.2, 11.6, 270], [-3.6, 11.6, 90], [-8.2, 11.6, 270], [2.3, -8.2, 90], [-4, -8.2, 270], [7.9, 11.2, 0]],
  bon_lon: [[3.6, -5.2]], bon_dai: [[7.9, -9], [7.9, -6], [7.9, -2.6], [7.9, 0.3], [6.4, 11.6, 90], [2.2, 11.6, 90], [-3.6, 11.6, 90], [-8.2, 11.6, 90], [2.3, -8.2, 90], [-4, -8.2, 90]],
  ghe_da: [[1.75, -5.2], [7.75, -4.3], [7.75, -0.95], [4.3, 11.4, 90], [-0.7, 11.4, 90], [-6, 11.4, 90]],
  gian_nha: [...[-14, -10, -6, -2, 2, 6, 10].map(y => [9, y]), ...[-9, -5, -1, 3, 7].map(x => [x, 13, 90])], sanh: [[9.2, 6]],
  nha_cau: [[-7, -10.4], [-2.2, -10.4], [2.6, -10.4], [7.4, -10.4]], tuong_rao: [-11, -6.2, -1.4, 3.4, 8.2, 13].map(x => [x, -14, 90]),
  la_rung: [[3.4, -5.0], [1.6, -3.2, 120], [6.2, 0.2, 40], [2.4, 6.8, 200], [-1.8, 3.4, 300]]
};
for (let i = -3; i < 3; i++) for (let j = -4; j < 4; j++) spots.gach_san.push([-1.5 + i * SLAB, (j + 0.5) * SLAB]);
finish('san_truong', 'sân trường', m => spots[m].map(([x, y, yaw = 0, scale = 1], i) => `map.place ${m} at=${x},${y},${m.startsWith('bui') ? 0.26 : 0} yaw=${yaw} scale=${scale} id=${m}_${i + 1}`));

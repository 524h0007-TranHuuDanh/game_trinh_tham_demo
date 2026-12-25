// Phòng trọ số 2 của Linh, giờ bỏ làm kho: nơi sương mù trắng. Chạy node scripts/dung_tro.cjs rồi run scripts/tro_linh.paper
const fs = require('fs'), path = require('path');
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, ring, round } = g;
const { tiles, door, age, leaf, plant } = require('./do_nha.cjs');

model('tro_phong');
tiles(0, 3.6, -1.9, 1.9, 0.004, 0.4, ['#8a7a70', '#857468', '#90807a'], undefined, '#5a4a44'); // nền đã lát lại
sheet('front', 3.6, 0, 0, 3.8, 2.6, '#a9b0a0', { solid: true }); age(-1.9, 1.9, 0.1, 2.6, 60); rect(-1.9, 0, 3.8, 0.12, '#6a6a5a');
rect(-0.65, 0.95, 1.3, 1.05, '#3a3038'); rect(-0.58, 1.02, 1.16, 0.91, '#d8dee4'); line([[0, 1.02], [0, 1.93]], 0.04, '#3a3038'); for (let u = -0.45; u < 0.5; u += 0.18) line([[u, 1.02], [u, 1.93]], 0.012, '#6a6e76'); // cửa sổ cô ngồi quay lưng lại
rect(0.85, 1.3, 0.45, 0.6, '#c9bfa8'); for (let k = 0; k < 6; k++) line([[0.9, 1.4 + k * 0.08], [1.22, 1.4 + k * 0.08]], 0.008, '#8a8070'); // tờ lịch cũ
for (const s of [-1, 1]) sheet('left', 1.8, s * 1.9, 0, 3.6, 2.6, s < 0 ? '#9aa294' : '#929a8c', { solid: true, ppu: 40 });

// đồ bỏ kho: thùng giấy, quạt hỏng, ghế đẩu; vết nệm còn in trên tường
model('tro_kho');
for (const [x, y, w, h, c] of [[3.25, -1.45, 0.55, 0.42, '#a9855a'], [3.2, -0.85, 0.42, 0.3, '#b0906a'], [2.65, -1.6, 0.4, 0.36, '#98764e'], [3.28, 1.5, 0.5, 0.5, '#a9855a']]) { box(x - 0.22, x + 0.22, y - w / 2, y + w / 2, 0, h, c, { top: shade(c, 1.15), all: true }); }
box(3.1, 3.4, -1.55, -1.3, 0.42, 0.66, '#b0906a', { all: true });
tube([[1.2, 1.65, 0], [1.2, 1.65, 0.9]], 0.02, '#8f949c'); ring(1.2, 1.65, 0.02, 0.18, 0.02, '#8f949c'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; tube([[1.2, 1.65, 0.95], [1.2 + Math.cos(a) * 0.17, 1.65, 0.95 + Math.sin(a) * 0.17]], 0.006, '#8f949c'); }
sheet('left', 2.3, 1.89, 0.02, 1.7, 0.5, '#8a9284', { ppu: 40 }); // vết nệm
model('tro_gach'); // một viên gạch mẻ góc còn sót sát chân tường: nền mới nhưng Khải nhớ nền cũ
sheet('top', 1.55, 0.75, 0.008, 0.4, 0.4, '#857468', {}); poly([[0.2, 0.4], [0.07, 0.4], [0.2, 0.28]], '#3a2e2a'); line([[0.2, 0.28], [0.12, 0.33], [0.07, 0.4]], 0.006, '#c9bfa8', 0.7);
model('tro_cua'); sheet('left', 0.45, -1.88, 0, 1, 2.1, '#4a5a6a', {}); for (const u of [-0.3, 0.1]) rect(u, 0.3, 0.3, 1.5, '#3f4e5c'); ball(0.75, -1.85, 1.0, 0.03, '#c9a85a');
model('tro_den'); tube([[1.9, 0, 2.6], [1.9, 0, 2.25]], 0.006, '#2a2630'); ball(1.9, 0, 2.2, 0.06, '#ffe2a8', { tall: 1.2 }); glow(); rect(-0.2, 0, 0.4, 0.14, '#ffe6b0');

const MODELS = ['tro_phong', 'tro_kho', 'tro_gach', 'tro_cua', 'tro_den'];
put('', 'map.new tro_linh', 'map.theme cinema', 'map.spawn at=0.6,-1.2,0', 'map.bounds 0.15 3.45 -1.75 1.75', 'map.view 33 6.2 0.8', 'map.look density=0.01 vignette=0.8 ambient=#6e6a78 key=#b8b0c8 skyTop=#08070a skyBottom=#08070a ground=#0c0a0e');
for (const m of MODELS) put(`map.place ${m} at=0,0,0 id=${m}`);
put('save', 'map.open phong_khai', 'save');
g.flush('tro_linh', 'phòng trọ số 2');

const root = path.join(__dirname, '..');
const khai = JSON.parse(fs.readFileSync(path.join(root, 'data/room/phong_khai.json')));
const obj = (name, verb, x, y, stand, o) => ({ name, verb, at: [x, y, o.z ?? 0], size: o.size ?? [0.4, 0.4, 0.4], stand, ...o, z: undefined });
const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`, O = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const room = { begin: { pose: 'stand' }, outfits: { detective: 'detective_pho' }, mood: khai.mood, items: khai.items, things: khai.things, idle: {}, house: 'tro_linh',
  camera: undefined,
  lights: [{ at: [1.9, 0, 2.1], color: '#ffd9a0', radius: 3.4, power: 0.9, halo: 0.3 }, { at: [3.4, 0, 1.5], color: '#a8b8d8', radius: 2.2, power: 0.5, halo: 0 }],
  objects: {
    ra_ngoai: obj('Ra ngoài', 'Ra', 0.45, -1.8, [0.6, -1.35], { action: 'travel', map: 'pho', arrive: JSON.parse(fs.readFileSync(path.join(root, 'data/room/pho.json'))).objects.vao_tro.stand, size: [1, 0.2, 2] }),
    gach_me: obj('Góc nền', 'Nhìn', 1.75, 0.95, [1.3, 0.75], { action: 'say', who: 'Khải', says: ['Chỗ này người kia ngồi. Ngồi lâu.'] }),
    dung_phong: obj('Cả căn phòng', 'Nhắm mắt, dựng lại', 2.2, 0, [1.7, -0.1], { action: 'panel', panel: 'rebuild', until: 'xong_tro' }),
    thung: obj('Thùng đồ không ai nhận', 'Nhìn', 3.2, -1.2, [2.7, -1], { action: 'say', who: 'Khải', says: ['Mẹ Linh đem về một mớ. Còn lại nằm đây.'] }),
  },
  panels: { phone: khai.panels.phone,
    dung_phong: { title: 'Dựng lại căn phòng', w: 220, h: 130, mark: 'dung_tro', ask: 'An: “Mày dựng hiện trường như trên sóng đi. Mọi thứ hồi đó nằm đâu?”', done: 'An huýt sáo. “Mày giỏi thiệt.” Ngoài cửa, bà Sáu đứng nép, mặt xanh mét.', after: 'Căn phòng của bảy năm trước, đúng từng món.',
      // tờ sơ đồ: gạch nền, tường hai nét, cửa cái, cửa sổ, chỗ tắm; góc phải có một viên mẻ không ai nhắc tới
      plan: {
        tile: Array.from({ length: 11 }, (_, i) => `M${27 + i * 17} 9V121`).join('') + Array.from({ length: 6 }, (_, i) => `M10 ${26 + i * 17}H210`).join(''),
        chip: 'M177 77l5-2 4 4-2 5-6 1-3-4zM178 78l4 3M183 77l-2 6',
        wall: 'M36 124H7V6H70M112 6H213V124H72M10 9H70M112 9H210V121H72M10 9V121H36',
        thin: 'M70 5V10M112 5V10M70 7.5H112M91 5V10M36 121V88M36 88A33 33 0 0 1 69 121M186 9V34H210M190 13l16 16M206 13l-16 16M14 100h12v14h-12zM17 100v14M20 100v14M23 100v14',
      }, items: [
      { name: 'Nệm', color: '#c9b8c0', at: [46, 30], draw: 'M-37-17q36-3 74 0q2 17 0 34q-37 3-74 0q-2-17 0-34z', lines: 'M-8-17q3 16-1 34M2-15q8 9 4 30M14-16q-3 12 6 31M26-16q4 14-2 32M-34-13q12 2 22-1M-34 13q11-2 23 1' },
      { name: 'Bàn nhỏ', color: '#8a6a48', at: [128, 64], draw: 'M-20-15q20-1 40 0q1 15 0 30q-20 1-40 0q-1-15 0-30z', lines: 'M-17-9q17-2 34 0M-17-3q9 2 34 0M-17 4q20-2 34 0M-17 10q14 2 34 0M-20-15l4 4M20-15l-4 4M-20 15l4-4M20 15l-4-4' },
      { name: 'Ghế cổ ngồi', color: '#a83a30', at: [168, 64], draw: 'M-9-10q9-1 18 0q2 1 1 10q0 9-1 10q-9 1-18 0q-2-1-1-10q0-9 1-10z', lines: 'M-6-6h12v12h-12zM-2-2h4v4h-4zM-9-10l3 4M9-10l-3 4M-9 10l3-4M9 10l-3-4' },
      { name: 'Ly nước', color: '#b9d0d6', at: [160, 90], draw: 'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z', lines: 'M-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M-2-1q2-2 4 0' },
      { name: 'Bịch bánh mì', color: '#d8b470', at: [92, 92], draw: 'M-15 5q-1-9 8-11q5-5 11-1q12-1 12 9q-1 7-14 7q-15 0-17-4z', lines: 'M-9-5q3 4 1 10M-1-8q3 6 0 14M7-6q2 5-1 12M14 1l6-4M14 3l6 1' },
      { name: 'Cái gối', color: '#d9cfd4', at: [24, 30], draw: 'M-11-13q11-3 22 0q3 13 0 26q-11 3-22 0q-3-13 0-26z', lines: 'M-7-8q3 7 0 15M6-9q-3 8 1 17M-3 0q4-3 6 1' } ] } } };
delete room.camera;
fs.writeFileSync(path.join(root, 'data/room/tro_linh.json'), JSON.stringify(room, null, 1) + '\n');
fs.writeFileSync(path.join(root, 'data/house/tro_linh.json'), JSON.stringify({ home: 'phong', zones: { phong: { area: [0.15, 3.45, -1.75, 1.75], fog: { color: '#f3f1ec', seen: [[0.6, -1.3, 0.8]] } } } }, null, 1) + '\n');
console.log('Đã viết phòng trọ');

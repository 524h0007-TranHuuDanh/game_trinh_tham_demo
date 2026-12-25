// Người qua đường và nhân chứng ngoài phố: mượn mặt, dáng của nhân vật có sẵn rồi đổi vóc, đồ, màu tóc, thêm nón mũ khẩu trang. Chạy: node scripts/dung_khach.cjs
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'data', 'characters');
const cloth = (cloth, clothShade, trousers, trousersShade, more = {}) => ({ cloth, clothShade, shirt: cloth, trousers, trousersShade, ...more });
/* Mỗi vành [cao độ, nửa rộng, nửa sâu, tâm z], từ đỉnh xuống */
const non = { rings: [[24.6, 0.05, 0.05, -0.8], [20.6, 7.2, 7.2, -0.8], [16.4, 14.6, 14.6, -0.8], [13.4, 19.6, 19.6, -0.8]], tilt: -6, colour: '#e3d2a4', shade: '#bfa878', ink: '#54432c', over: 5 };
const vanh = { rings: [[13.75, 19.35, 19.35, -0.8], [13.1, 20, 20, -0.8]], tilt: -6, colour: '#c4a96c', shade: '#9c8350', ink: '#54432c', over: 5.2, outline: 0.06 };
const cap = (colour, shade, turn = 0) => [
  { rings: [[18.6, 0.05, 0.05, -0.8], [18.2, 4, 4.4, -0.8], [16.9, 6.9, 7.6, -0.8], [14.4, 8.6, 9.7, -0.8], [11.8, 9.1, 10.4, -0.8]], tilt: 4, colour, shade, over: 8 },
  { rings: [[13, 8.8, 9.8, -0.8], [12.3, 9.2, 12.8, -0.8], [10.7, 9.2, 15.2, -0.8]], span: 124, turn, tilt: 2, colour, shade, over: 8.4 }];
/* Mảng tóc xoã sau gáy, dài tới cao độ low */
const xoa = (colour, shade, low) => { const y = k => 14 + (low - 14) * k; return { rings: [[y(0), 7.8, 8.2, -1.2], [y(0.25), 8.9, 9, -1.4], [y(0.55), 8.7, 8.4, -1.8], [y(0.85), 8.1, 7, -2.4], [y(1), 6.6, 5.4, -3]], span: 196, turn: 180, colour, shade, ink: '#17100f', over: 0 }; };
const baohiem = (colour, shade) => [
  { rings: [[19.8, 0.05, 0.05, -0.8], [19.3, 4.6, 5, -0.8], [17.6, 8, 8.9, -0.8], [14.6, 9.9, 11, -0.8], [11, 10.3, 11.5, -0.8]], tilt: 5, colour, shade, over: 5 },
  { rings: [[11.5, 10.3, 11.5, -0.8], [10.7, 10.5, 11.8, -0.8]], tilt: 5, colour: '#2b282e', shade: '#1e1b21', over: 5.4 },
  { rings: [[11.9, 9.8, 11, -0.8], [11.2, 9.4, 14.6, -0.8]], span: 120, tilt: 5, colour: '#3a363e', shade: '#28252b', over: 5.6 }];
const khautrang = (colour, shade) => [{ rings: [[6.9, 7.1, 9.1, 0.4], [5.6, 7.3, 10.4, 0.4], [3.4, 6.9, 10.2, 0.4], [1, 5.9, 9, 0.4], [-0.5, 4.8, 7.6, 0.4]], span: 150, colour, shade, over: 1.6, outline: 0.08 }];
/* grain, edge: nét từng lọn tóc và vệt sáng, để tóc người phụ không phẳng hơn tóc nhân vật chính */
const hair = (colour, shade, shine, more = {}) => ({ hair: { wig: { colour, shade, shine, art: false, grain: 0.55, edge: 0.75, ...more } } });
/* Tóc cắt sát, nằm gọn dưới mũ */
const NEP = { cap: 0.45, edge: 0, outline: 0.12, stubble: 0.5, locks: [], under: [], turns: [], groups: [], fringe: null, curl: null,
  line: JSON.parse(fs.readFileSync(path.join(out, 'an.json'), 'utf8')).headMesh.hair.wig.line };

/* Đồ cầm tay, khai như things trong data/room */
const dienthoai = { shape: 'card', size: [7, 14.5, 0.9], color: '#23232b', glow: '#7f8fc8', at: [8.6, 2.1, 0.8], turn: [0, 0, -70] };
const quat = { shape: 'card', size: [19, 17, 0.5], color: '#c9a566', at: [17, 1.5, 1.5], turn: [0, 0, 0] };
const xach = { shape: 'stick', size: [2.2, 13, 2.2], color: '#c9584a', at: [8, 2.2, 0], turn: [0, 0, -90] };
const ao = (shirt, shirtShade, legs, legsShade, more) => cloth(shirt, shirtShade, legs, legsShade, { trim: shirtShade, ...more });
const nu = (name, shape, colors, headMesh, more = {}) => ({ base: 'sau', name, shape: { build: 0.95, belly: 0.95, waist: 0.98, ...shape }, wear: { trouserEase: 1.5, trouserFlare: 1.1 }, colors, headMesh, ...more });

/* Mặt cô trẻ: mặt bà Sáu xoá nếp trán, quầng mắt, chân chim, rãnh mũi má. Toạ độ trên tờ tranh data/sprites/sau/head_sheet, theo từng góc. */
const NEP_NHAN = {
  0: [[[148, 142], [217, 142], [217, 163], [148, 163]], [[171, 194], [182, 194], [182, 227], [172, 227]], [[112, 232], [164, 227], [169, 240], [140, 246], [112, 242]], [[206, 227], [258, 232], [258, 243], [230, 246], [203, 240]],
    [[106, 210], [116, 210], [116, 228], [106, 230]], [[253, 210], [263, 210], [263, 230], [253, 228]], [[146, 252], [166, 252], [157, 292], [144, 306]], [[203, 253], [213, 253], [228, 286], [226, 304], [215, 302], [214, 280]]],
  45: [[[540, 142], [584, 142], [584, 159], [540, 159]], [[508, 228], [546, 225], [549, 240], [508, 242]], [[578, 226], [601, 227], [601, 239], [578, 238]], [[484, 210], [495, 210], [495, 228], [484, 228]],
    [[535, 249], [551, 249], [539, 283], [535, 301], [528, 297]], [[581, 269], [589, 269], [589, 294], [581, 294]]],
  90: [[[883, 228], [905, 226], [902, 241], [883, 240]], [[864, 213], [875, 213], [875, 229], [864, 231]], [[907, 250], [917, 250], [905, 283], [900, 301], [894, 298]]]
};
const mat = JSON.parse(fs.readFileSync(path.join(out, 'sau.json'), 'utf8')).headTurn.views;
fs.writeFileSync(path.join(out, 'co_tre.json'), JSON.stringify({ id: 'co_tre', name: 'Cô trẻ', base: 'sau',
  headTurn: { views: mat.map(v => NEP_NHAN[v.yaw] ? { ...v, bare: { ...v.bare, erase: NEP_NHAN[v.yaw] } } : v) } }) + '\n');

const people = {
  /* nhân chứng */
  ns_vy: nu('Vy', { height: 0.95, build: 0.87, belly: 0.86, waist: 0.88, hips: 0.98, headSize: 1.08 }, ao('#e4e0da', '#b7b0a6', '#2c2a36', '#1d1b25'), { ...hair('#2c2226', '#1d1619', '#54444a'), gear: [xoa('#2c2226', '#1d1619', -13)] }, { act: 'CAM_MOT_TAY_XEM', holds: { right: dienthoai }, base: 'co_tre' }),
  ns_thao: nu('Thảo', { height: 0.93, build: 0.88, belly: 0.87, waist: 0.9, headSize: 1.08 }, ao('#c98a6a', '#9c674d', '#4a3a4a', '#322733'), { ...hair('#1f1619', '#140e10', '#463840'), gear: [xoa('#1f1619', '#140e10', -7)] }, { base: 'co_tre', act: 'NAM_QUAI_TUI' }),
  ns_loan: nu('Cô Loan', { height: 0.92, build: 1.02 }, ao('#7a5a7a', '#5a405a', '#33303a', '#222028'), hair('#4a3f40', '#352c2d', '#6e6062'), { act: 'CHONG_HONG' }),
  ns_chin: nu('Cô Chín', { height: 0.9, build: 1.08, belly: 1.1 }, ao('#a86a7a', '#7f4c5a', '#3a3440', '#27232c'), hair('#2a1f1a', '#1b1411', '#54433a'), { act: 'QUAT_MAT', holds: { right: quat } }),
  ns_me: nu('Mẹ', { height: 0.89, build: 0.96 }, ao('#6a7a8a', '#4c5966', '#2f2a30', '#1f1b20'), hair('#6f686a', '#544d50', '#a29b9d'), { act: 'NGONG_KHACH' }),
  ns_hanh: nu('Cô Hạnh', { height: 0.88, build: 0.94 }, ao('#8a5a4e', '#674138', '#3a3230', '#272120'), hair('#5d524c', '#453c37', '#8d817a'), { act: 'CHAP_TAY' }),
  ns_bun: nu('Cô bán bún', { height: 0.89, build: 1.12, belly: 1.15 }, ao('#8a5a5a', '#653f40', '#3a3438', '#272325'), { ...hair('#4b4345', '#352e30', '#716668'), gear: [non, vanh] }, { act: 'NGONG_KHACH' }),
  ns_tu: nu('Bà Tư', { height: 0.87, build: 1.14, belly: 1.15 }, ao('#6a5a7a', '#4d405a', '#2f2a30', '#1f1b20'), hair('#8a8480', '#6b6561', '#b8b2ad'), { act: 'QUAT_MAT', holds: { right: quat } }),
  ns_banhbo: nu('Chị bán bánh bò', { height: 0.92, build: 0.98 }, ao('#5a7a6a', '#3f594c', '#33303a', '#222028'), { ...hair('#2a1f1a', '#1b1411', '#54433a'), gear: [non, vanh] }, { act: 'CHONG_HONG' }),
  ns_cho: nu('Chị bán hàng', { height: 0.93, build: 0.95, belly: 0.92 }, ao('#3f6e8a', '#2c4f65', '#4a4650', '#33303a'), { ...hair('#2a1f1a', '#1b1411', '#54433a'), gear: [xoa('#2a1f1a', '#1b1411', -4)] }, { base: 'co_tre', act: 'CHONG_HONG' }),
  ns_nga: nu('Cô Nga', { height: 0.95, build: 0.92, belly: 0.9 }, ao('#5a4a6a', '#40334e', '#2f2c33', '#1f1d22'), { ...hair('#4a3a34', '#342823', '#78645a'), gear: [xoa('#4a3a34', '#342823', -1)] }, { base: 'co_tre', act: 'CHAP_TAY' }),
  ns_minh: { base: 'an', name: 'Minh', act: 'KHOANH_TAY', shape: { height: 0.97, build: 0.94 }, wear: { longSleeves: false, sleeve: 23 }, colors: cloth('#c9a24e', '#987633', '#33303a', '#222028', { tee: '#e2dccd' }), headMesh: hair('#3b2a22', '#291c17', '#6a5044') },
  ns_hau: { base: 'duc', name: 'Hậu', act: 'CHONG_HONG', shape: { height: 0.99, build: 1.04 }, wear: { longSleeves: false, sleeve: 23, cuffs: false }, colors: cloth('#4a6a5a', '#334c40', '#3a3a42', '#28282e', { tee: '#cfc8b8' }), headMesh: { ...hair('#17141a', '#0f0c11', '#3d3742', NEP), gear: cap('#5a3a2c', '#3f281e') } },
  ns_quan: { base: 'duc', name: 'Thầy Quân', act: 'CHAP_TAY', shape: { height: 1, build: 1, belly: 1.08 }, wear: { longSleeves: true, sleeve: 55 }, colors: cloth('#8fa3b8', '#687c92', '#2c2a30', '#1d1b20', { tee: '#dfe3e6' }), headMesh: hair('#5a5250', '#433c3a', '#8f8583', NEP) },
  /* qua đường */
  khach_1: { base: 'an', name: 'Anh xe ôm', shape: { height: 0.98, build: 1.08, belly: 1.06 }, wear: { longSleeves: true, sleeve: 55 }, colors: cloth('#51705a', '#3a5243', '#3d3a40', '#29272c', { tee: '#c9c2b2' }), headMesh: { gear: baohiem('#b9483c', '#8c332b') }, act: 'NAM_QUAI_TUI' },
  khach_2: { base: 'duc', name: 'Cậu sinh viên', shape: { build: 0.96, waist: 0.98, belly: 0.94, height: 1, headSize: 1.05 }, wear: { longSleeves: false, sleeve: 24, cuffs: false }, colors: cloth('#d6cfc0', '#ada493', '#3c465c', '#2a3244', { tee: '#4b5a78' }), headMesh: { ...hair('#2e2a30', '#1f1c22', '#4a454e'), gear: khautrang('#dfe5e8', '#b4bfc6') }, act: 'CAM_MOT_TAY_XEM', holds: { right: dienthoai } },
  khach_3: { base: 'sau', name: 'Cô bán rau', shape: { height: 0.9, build: 1.05, belly: 1.05 }, colors: cloth('#7c5a48', '#5d4235', '#2c2a30', '#1d1b20', { trim: '#5d4235', button: '#3f2c24' }), headMesh: { gear: [non, vanh] } },
  khach_4: { base: 'co_tre', name: 'Chị công nhân', shape: { height: 0.95, build: 0.92, belly: 0.9, waist: 0.95, hips: 1.02 }, wear: { trouserEase: 1.4, trouserFlare: 1 }, colors: cloth('#b56f78', '#8c525b', '#3b4256', '#2a3040', { trim: '#8c525b', button: '#e8d8d4' }), headMesh: { ...hair('#2b2428', '#1d181b', '#4b4046'), gear: [...baohiem('#e2d9c6', '#b8ad97'), ...khautrang('#8fa6b8', '#6d8396')] } },
  khach_5: { base: 'an', name: 'Anh văn phòng', shape: { height: 1.02, build: 0.96 }, wear: { longSleeves: true, sleeve: 55 }, colors: cloth('#dfe3e6', '#b3bbc3', '#33343f', '#22232b', { tee: '#dfe3e6', button: '#8f97a0' }), headMesh: hair('#3a302e', '#2a2221', '#5a4c48'), act: 'MOT_TAY_TUI' },
  khach_6: { base: 'duc', name: 'Anh giao nước', shape: { height: 1.01, build: 1.1 }, wear: { longSleeves: false, sleeve: 23, cuffs: false }, colors: cloth('#c98a3f', '#9a672c', '#4a4640', '#34312c', { tee: '#2f2c30' }), headMesh: { ...hair('#2a2226', '#1c1719', '#463b3f', NEP), gear: cap('#3c5a78', '#2b4159') }, holds: { right: xach } },
};
for (const [id, person] of Object.entries(people)) fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify({ base: person.base, id, ...person, lines: [] }, null, 2) + '\n');
console.log('Đã viết ' + Object.keys(people).length + ' người ngoài phố');
module.exports = Object.keys(people);

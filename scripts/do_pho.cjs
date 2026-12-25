// Cây cối, đồ đạc ngoài đường, xe chạy và người đi bộ của phố. dung_pho.cjs gọi: models() dựng mô hình, scatter() rải ra phố.
const g = require('./giay.cjs');
const { put, model, rnd, pick, shade, INK, sheet, rect, oval, poly, line, fade, glow, box, soft, tube, ball, ring, round, strip, last, under } = g;
const { plant } = require('./do_nha.cjs');
const { word } = require('./chu_bang.cjs');
const LEAF = ['#4f7a46', '#5d8a4c', '#3f6a40', '#6c9a54', '#78a65a'];

const EYE = 27; // máy quay ngoài phố luôn nhìn theo hướng này nên tán lá cắt giấy quay mặt về đó
/**
 * Một cụm lá cắt giấy: mép lượn theo từng chùm, tô ba lớp sẫm - vừa - sáng rồi chấm lá lẻ, như nền phim vẽ tay.
 * (x, y, z) là giữa mép dưới; dim là độ tối của cụm nằm sau.
 */
function leaves(x, y, z, w, h, colours, dim = 1, o = {}) {
  const n = Math.max(12, Math.round((w + h) * 7)), pts = [], lobes = Math.max(5, Math.round((w + h) * 1.9)), turn = rnd(0, 6);
  for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, bump = 0.86 + 0.14 * Math.abs(Math.sin(a * lobes / 2 + turn)) + rnd(-0.03, 0.03); pts.push([Math.cos(a) * w / 2 * bump, h / 2 + Math.sin(a) * h / 2 * bump * (Math.sin(a) < 0 ? 0.86 : 1)]); }
  const [dark, mid, light, spark] = colours.map(c => shade(c, dim));
  sheet('front', x, y, z, w, h, dark, { points: pts, yaw: EYE, ppu: o.ppu ?? 44, rim: shade(dark, 0.55), grain: 0.8 });
  const dab = (count, colour, size, low, high, a) => { for (let k = 0; k < count; k++) { const t = rnd(0, 6.28), r = Math.sqrt(rnd()) * 0.42, u = Math.cos(t) * r * w, v = h * (low + (high - low) * rnd()), edge = Math.sqrt(Math.max(0, 1 - ((v - h / 2) / (h / 2)) ** 2)) * w * 0.46; if (Math.abs(u) < edge) oval(u - size, v - size * 0.4, size * rnd(1.5, 2.4), size * rnd(0.9, 1.4), colour, a); } };
  const area = w * h; dab(Math.round(area * 9), mid, 0.16, 0.25, 0.95, 0.9); dab(Math.round(area * 10), light, 0.1, 0.48, 0.97, 0.9); dab(Math.round(area * 13), spark, 0.05, 0.6, 0.98, 0.95); dab(Math.round(area * 8), shade(dark, 0.72), 0.07, 0.05, 0.45, 0.8);
  o.paint?.(w, h);
}
const GREEN = ['#2f5236', '#437046', '#64944f', '#93b862'], OLIVE = ['#3a5232', '#587043', '#7f9350', '#b0b464'], DEEP = ['#274a3a', '#356450', '#4f8462', '#7aa878'];
const across = (r, k = 1) => [-Math.sin(EYE * Math.PI / 180) * r * k, Math.cos(EYE * Math.PI / 180) * r]; // dời ngang theo mặt giấy
const trunk = (points, r, color = '#5a4634') => tube(points, r, color, { taper: 0.6, ppu: 32, crease: 0.012, creasesize: 0.08 });

function trees() {
  const spread = (list, colours, o) => { for (const [side, deep, z, w, h, dim] of list) { const [ax, ay] = across(side); leaves(ax + deep, ay, z, w, h, colours, dim, o); } };
  model('cay_bang'); // bàng: cành xoè từng tầng, vài lá đỏ
  trunk([[0, 0, 0], [0.05, 0.05, 1.4], [0, 0, 2.9], [0.04, 0, 4.3]], 0.17);
  for (const [z, w] of [[2.2, 1.3], [3.2, 1.0], [4.0, 0.6]]) for (const s of [-1, 1]) { const [ax, ay] = across(s * w); tube([[0, 0, z - 0.2], [ax * 0.6, ay * 0.6, z + 0.12], [ax, ay, z + 0.3]], 0.045, '#4a3a2c', { ppu: 16, taper: 0.4 }); }
  const red = { paint: (w, h) => { for (let k = 0; k < 7; k++) oval(rnd(-w * 0.38, w * 0.3), rnd(h * 0.25, h * 0.75), 0.17, 0.1, pick(['#c2562f', '#d88a3a', '#a8412f']), 0.95); } };
  spread([[-0.5, 0.35, 2.15, 2.5, 0.95, 0.78], [0.7, 0.2, 2.3, 2.3, 0.9, 0.86], [0, -0.2, 2.0, 2.9, 0.85, 1], [-0.35, 0.1, 3.05, 2.1, 0.8, 0.9], [0.3, -0.15, 3.0, 2.2, 0.82, 1.04], [0, -0.05, 3.85, 1.6, 0.8, 1.1]], GREEN, red);
  for (let k = 0; k < 9; k++) sheet('top', rnd(-1.1, 0.9), rnd(-1.2, 1.2), 0.022, 0.13, 0.08, pick(['#a8483a', '#c9772e', '#7d8a3e']), { ppu: 32, shape: 'circle' });
  model('cay_phuong'); // phượng: tán rộng dẹt, hoa đỏ
  trunk([[0, 0, 0], [-0.08, 0.1, 1.2], [0.05, -0.05, 2.4]], 0.19, '#5e4e40');
  for (const s of [-1, -0.45, 0.5, 1]) { const [ax, ay] = across(s * 1.7); tube([[0.05, -0.05, 2.2], [ax * 0.5, ay * 0.5, 2.85], [ax, ay, 3.35]], 0.065, '#5e4e40', { ppu: 16, taper: 0.4 }); }
  const bloom = { paint: (w, h) => { for (let k = 0; k < w * 12; k++) { const u = rnd(-w * 0.42, w * 0.38), v = h * rnd(0.5, 0.9) * Math.sqrt(Math.max(0, 1 - (u / (w * 0.5)) ** 2)); oval(u, v, rnd(0.08, 0.2), rnd(0.06, 0.12), pick(['#c23a2c', '#e0603c', '#a92f2a']), 0.95); } } };
  spread([[-1.2, 0.4, 2.95, 2.4, 1.1, 0.78], [1.2, 0.35, 3.0, 2.5, 1.1, 0.82], [0, 0.25, 3.3, 2.8, 1.2, 0.9]], DEEP); spread([[-0.8, -0.1, 3.05, 2.7, 1.15, 1], [0.95, -0.2, 2.95, 2.6, 1.05, 1.04], [0.1, -0.3, 3.45, 2.3, 0.95, 1.1]], DEEP, bloom);
  model('cay_xanh'); // cây vỉa hè thân nhỏ, tán tròn
  trunk([[0, 0, 0], [0.04, 0.03, 1.1], [-0.03, 0, 2.2]], 0.1); ring(0, 0, 0.02, 0.4, 0.045, '#8a8078');
  spread([[-0.45, 0.25, 1.85, 1.5, 1.3, 0.78], [0.5, 0.2, 1.95, 1.5, 1.2, 0.84], [0, -0.1, 1.75, 1.8, 1.25, 1], [0.1, -0.2, 2.45, 1.35, 1.1, 1.08]], OLIVE);
  model('cay_dua'); // dừa bờ kênh
  trunk([[0, 0, 0], [-0.1, 0.2, 1.8], [-0.05, 0.55, 3.6], [0.05, 0.8, 5.0]], 0.13, '#7a6a55');
  for (let k = 0; k < 11; k++) { const a = k * 0.57, c = Math.cos(a), s = Math.sin(a), l = rnd(1.4, 1.9), rise = rnd(0.25, 0.6); strip([[0.05, 0.8, 5.0], [0.05 + c * l * 0.4, 0.8 + s * l * 0.4, 5.0 + rise], [0.05 + c * l * 0.8, 0.8 + s * l * 0.8, 4.95 + rise * 0.3], [0.05 + c * l, 0.8 + s * l, 4.5]], [-s, c, 0.3], 0.36, pick(['#3f6a40', '#527f48', '#6c9a54']), { ppu: 40, rim: '#22382a' }); line([[0, 0.05], [0, l * 1.05]], 0.03, '#b8b86a', 0.9); for (let m = 0.1; m < l; m += 0.075) for (const q of [-1, 1]) line([[0, m], [q * 0.18, m + 0.1]], 0.018, '#223c2a', 0.75); }
  for (let k = 0; k < 5; k++) ball(0.05 + Math.cos(k * 1.3) * 0.17, 0.8 + Math.sin(k * 1.3) * 0.17, 4.83, 0.11, '#7a8a3e', { ppu: 24 });
  model('bui_cay'); spread([[-0.35, 0.15, 0, 0.9, 0.62, 0.78], [0.35, 0.1, 0, 0.95, 0.7, 0.86], [0, -0.1, 0, 1.15, 0.55, 1.02]], GREEN);
  model('bong_giay'); // bông giấy phủ tường
  trunk([[0, 0, 0], [0.05, 0.1, 0.8], [0, -0.1, 1.5]], 0.05);
  const pink = { paint: (w, h) => { for (let k = 0; k < w * h * 26; k++) { const u = rnd(-w * 0.42, w * 0.36); oval(u, h * rnd(0.12, 0.88), rnd(0.07, 0.15), rnd(0.06, 0.11), pick(['#c9487a', '#e07aa4', '#b03a6a', '#f0a8c4']), 0.95); } } };
  spread([[-0.3, 0.15, 1.1, 1.3, 1.0, 0.8], [0.4, 0.1, 1.25, 1.2, 0.95, 0.9], [0, -0.1, 1.05, 1.5, 1.05, 1.05]], GREEN, pink);
  model('co_dai'); // cỏ dại: hai tấm cắt răng cưa
  for (const [d, dim] of [[0.12, 0.75], [-0.1, 1]]) { const pts = [[-0.5, 0]]; for (let k = 0; k < 13; k++) { const u = -0.46 + k * 0.077; pts.push([u + rnd(-0.05, 0.05), rnd(0.2, 0.42) * (1 - Math.abs(u) * 0.9)], [u + 0.04, 0.05]); } pts.push([0.5, 0]); const c = shade(pick(['#5a7a44', '#6d8a4a', '#7d8a4c']), dim); sheet('front', d, 0, 0, 1, 0.42, c, { points: pts.reverse(), yaw: EYE, ppu: 48, rim: shade(c, 0.6) }); fade(-0.5, 0, 1, 0.16, '#2a3a28', 0.5, 4); }
}

function ground() {
  // nền xi măng loang lổ, nền đất có cỏ, bãi cỏ công viên: phủ kín đất trống
  model('nen_xi'); sheet('top', -6, 0, 0.002, 12.02, 12.02, '#5f5854', { ppu: 16, grain: 1, rim: '#5f5854' });
  for (let k = 0; k < 60; k++) oval(rnd(-6, 5), rnd(0, 11), rnd(0.3, 1.8), rnd(0.2, 1.2), rnd() < 0.5 ? '#4c4644' : '#6f6760', rnd(0.12, 0.3)); for (let k = 0; k < 7; k++) { let u = rnd(-6, 6), v = rnd(0, 12); const c = [[u, v]]; for (let m = 0; m < 6; m++) c.push([u += rnd(-0.7, 0.7), v += rnd(-0.6, 0.6)]); line(c, 0.03, '#3a3436', 0.6); }
  model('nen_co'); sheet('top', -6, 0, 0.002, 12.02, 12.02, '#4a5c3e', { ppu: 16, grain: 1, rim: '#4a5c3e' });
  for (let k = 0; k < 90; k++) oval(rnd(-6, 5), rnd(0, 11), rnd(0.3, 1.6), rnd(0.2, 1), pick(['#3f5236', '#5a6e46', '#64603f', '#6d5f48']), rnd(0.2, 0.45)); for (let k = 0; k < 160; k++) { const u = rnd(-6, 6), v = rnd(0, 11.8); line([[u, v], [u + rnd(-0.05, 0.05), v + rnd(0.08, 0.2)]], 0.025, pick(LEAF), 0.7); }
  model('vach_sang'); for (let y = -1.2; y <= 1.2; y += 0.6) { sheet('top', -3, y, 0.012, 0.34, 6, '#c9c4b8', { ppu: 20, grain: 1, rim: '#c9c4b8' }); for (let k = 0; k < 12; k++) oval(rnd(-0.17, 0.05), rnd(0, 5.6), rnd(0.05, 0.2), rnd(0.1, 0.4), '#4a474e', 0.6); }
  model('nap_cong'); sheet('top', -0.32, 0, 0.014, 0.64, 0.64, '#3a383e', { shape: 'circle', ppu: 64 }); for (let k = -2; k <= 2; k++) line([[-0.24, 0.32 + k * 0.1], [0.24, 0.32 + k * 0.1]], 0.03, '#23222a'); 
  model('vung_nuoc'); for (const [x, y, w, d] of [[-0.4, 0, 1.5, 0.75], [0.1, 0.6, 0.8, 0.4]]) { sheet('top', x, y, 0.013, w, d, '#565f7c', { shape: 'circle', ppu: 32, rim: '#3a3f55' }); oval(-w * 0.3, d * 0.5, w * 0.45, d * 0.18, '#c9a27e', 0.55); oval(-w * 0.1, d * 0.3, w * 0.35, d * 0.08, '#8f9ab8', 0.6); }
}

function furniture() {
  model('ghe_da'); box(-0.22, 0.2, -0.75, 0.75, 0.36, 0.44, '#a59d90', {}); for (const y of [-0.55, 0.55]) box(-0.16, 0.14, y - 0.09, y + 0.09, 0, 0.36, '#8a8278', {}); box(0.16, 0.22, -0.75, 0.75, 0.44, 0.82, '#a59d90', { left: () => {}, front: () => word(0, 0.12, 0.1, '#7a3a34', 'KHU PHỐ 7') });
  model('xich_du'); for (const y of [-1.2, 1.2]) for (const x of [-0.5, 0.5]) tube([[x, y, 0], [0, y, 2.1]], 0.04, '#c25a3a', { ppu: 20 }); tube([[0, -1.25, 2.1], [0, 1.25, 2.1]], 0.045, '#c25a3a', { ppu: 20 }); for (const y of [-0.55, 0.55]) { for (const s of [-0.2, 0.2]) tube([[0, y + s, 2.1], [0, y + s, 0.5]], 0.01, '#a9b0b8', { ppu: 16 }); box(-0.12, 0.12, y - 0.24, y + 0.24, 0.46, 0.5, '#3f6e8a', {}); }
  model('cau_tuot'); for (const y of [-0.25, 0.25]) { tube([[0, y - 0.9, 0], [0, y - 0.9, 1.5]], 0.03, '#d8a83a', { ppu: 16 }); } for (let k = 1; k < 6; k++) tube([[0, -1.15, k * 0.26], [0, -0.65, k * 0.26]], 0.022, '#d8a83a', { ppu: 16 }); box(-0.3, 0.3, -1.15, -0.6, 1.42, 1.5, '#3f7a62', {}); strip([[0, -0.6, 1.48], [0, 0.4, 0.8], [0, 1.2, 0.2], [0, 1.6, 0.14]], [1, 0, 0], 0.5, '#3f6e9a', {}); for (const x of [-0.27, 0.27]) tube([[x, -0.6, 1.58], [x, 0.4, 0.9], [x, 1.2, 0.3], [x, 1.6, 0.24]], 0.035, '#d8553a', { ppu: 20 });
  model('tram_xe'); for (const y of [-1.3, 1.3]) tube([[0.4, y, 0], [0.4, y, 2.35]], 0.045, '#5a6470', { ppu: 24 }); box(-0.5, 0.6, -1.6, 1.6, 2.35, 2.45, '#3f6e8a', {}); sheet('front', 0.44, 0, 0.5, 2.4, 1.5, '#8fa3b0', { ppu: 40 }); rect(-1.1, 0.15, 0.95, 1.2, '#d8d2c4'); word(-0.62, 0.95, 0.13, '#7a2f28', 'TUYẾN 14'); for (let k = 0; k < 6; k++) line([[-1, 0.8 - k * 0.1], [-0.3 - (k % 3) * 0.1, 0.8 - k * 0.1]], 0.02, '#4a4650', 0.7); rect(0.05, 0.15, 0.95, 1.2, '#c98a5a'); word(0.52, 0.85, 0.12, '#fff4dc', 'CÀ PHÊ'); box(0.05, 0.38, -1, 1, 0.42, 0.48, '#c9a24e', {}); for (const y of [-0.8, 0.8]) box(0.15, 0.3, y - 0.04, y + 0.04, 0, 0.42, '#5a6470', {});
  model('bang_ron'); for (const x of [-6.5, 4.7]) tube([[x, 0, 0], [x, 0, 5.7]], 0.05, '#5a5860', { ppu: 16 }); // băng rôn căng ngang đường, nhìn từ phía -y
  sheet('left', -0.9, 0, 4.7, 11, 0.8, '#a8322c', { ppu: 40, wave: 0.05, waves: 3 }); word(0, 0.24, 0.3, '#f0d890', 'GIỮ GÌN KHU PHỐ XANH SẠCH ĐẸP');
  model('day_co'); for (let r = 0; r < 2; r++) { const y0 = r * 1.6 - 0.8, sag = x => 4.7 - 0.7 * (1 - (x / 5) ** 2); tube(Array.from({ length: 11 }, (_, i) => [-5 + i, y0 + i * 0.12, sag(-5 + i)]), 0.008, '#3a3640', { ppu: 12 }); for (let i = 0; i < 14; i++) { const x = -4.6 + i * 0.7; sheet('left', x, y0 + (x + 5) * 0.12, sag(x) - 0.26, 0.24, 0.26, pick(['#c9483a', '#d8a83a', '#3f7a9a', '#5a8a4c', '#d8d2c4']), { points: [[0, 0], [0.13, 0.26], [-0.13, 0.26]], ppu: 32 }); } }
  model('mieu_nho'); box(-0.3, 0.3, -0.35, 0.35, 0, 0.7, '#a89a86', {}); box(-0.26, 0.26, -0.3, 0.3, 0.7, 1.25, '#a8322c', { front: () => { rect(-0.2, 0.05, 0.4, 0.42, '#3a1a18'); rect(-0.1, 0.1, 0.2, 0.26, '#d8a83a'); } }); strip([[-0.42, 0, 1.2], [0, 0, 1.5]], [0, 1, 0], 0.86, '#8a3a2c', {}); strip([[0.42, 0, 1.2], [0, 0, 1.5]], [0, 1, 0], 0.86, '#7a3026', {}); round(-0.36, 0, 0.7, 0.06, 0.1, '#c9a24e', {}); for (let k = -1; k <= 1; k++) { tube([[-0.36, k * 0.025, 0.78], [-0.37, k * 0.04, 1.0]], 0.005, '#a8483a', { ppu: 40 }); ball(-0.37, k * 0.04, 1.01, 0.01, '#ffb347', { ppu: 40 }); glow(); rect(-0.03, 0, 0.06, 0.02, '#ffb347'); }
  model('hang_ton'); sheet('front', 0, 0, 0, 6, 2.1, '#6f8290', { ppu: 28, solid: true }); for (let u = -3; u < 3; u += 0.16) { line([[u, 0], [u, 2.1]], 0.035, '#5a6b78', 0.7); line([[u + 0.05, 0], [u + 0.05, 2.1]], 0.02, '#8fa3b0', 0.6); } for (let k = 0; k < 14; k++) { const u = rnd(-3, 2.7); fade(u, rnd(0, 1.2), rnd(0.1, 0.4), rnd(0.4, 0.9), '#8a4a2c', 0.4, 4); } for (const [u, t, c] of [[-1.9, 'KHOAN CẮT BÊ TÔNG', '#23222a'], [1.4, 'CẤM ĐỔ RÁC', '#a8322c']]) word(u, 1.1, 0.17, c, t);
  model('dong_cat'); for (let k = 0; k < 6; k++) ball(rnd(-0.4, 0.4), rnd(-0.8, 0.8), 0.05, rnd(0.5, 0.75), pick(['#b59a6a', '#a88c5c', '#c0a676']), { ppu: 16, tall: 0.7, crease: 0.04, creasesize: 0.12 }); tube([[-0.3, 0.9, 0], [0.15, 0.7, 1.3]], 0.02, '#8a6a3a', { ppu: 24 });
  model('gach_xep'); for (let r = 0; r < 5; r++) box(-0.35, 0.35, -0.55, 0.55, r * 0.14, r * 0.14 + 0.13, shade('#a0523a', rnd(0.85, 1.12)), { front: () => { for (let u = -0.5 + (r % 2) * 0.1; u < 0.5; u += 0.2) line([[u, 0], [u, 0.13]], 0.012, '#4a2a20', 0.8); } });
  model('quay_trai'); box(-0.4, 0.4, -0.9, 0.9, 0, 0.6, '#6d8a5a', {}); for (const [y, c] of [[-0.6, ['#d87a2e', '#e08a3a']], [0, ['#a8322c', '#c23a2c']], [0.6, ['#7a9a3e', '#c9b83a']]]) for (let k = 0; k < 11; k++) ball(rnd(-0.3, 0.25), y + rnd(-0.24, 0.24), 0.66 + rnd(0, 0.08), 0.075, pick(c), { ppu: 20 }); for (const y of [-0.85, 0.85]) tube([[0.3, y, 0.6], [0.3, y, 2.1]], 0.025, '#5a5860', { ppu: 16 }); strip([[0.45, 0, 2.15], [-0.75, 0, 1.85]], [0, 1, 0], 2.1, '#c9753a', { wave: 0.03, waves: 4 }); for (let u = -1; u < 1; u += 0.42) rect(u, 0, 0.21, 1.24, '#e8dcc0', 0.9);
  model('ban_nhau'); round(0, 0, 0, 0.05, 0.42, '#8f949c', {}); round(0, 0, 0.42, 0.42, 0.03, '#b9c0c8', {}); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; round(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.45, 0.03, 0.13, pick(['#c9a24e', '#5a7a44']), {}); } round(0, 0, 0.45, 0.13, 0.05, '#e8e4d8', { taper: 1.3, inner: '#a8583a' }); for (let k = 0; k < 4; k++) { const a = k * 1.57; soft(Math.cos(a) * 0.75 - 0.15, Math.cos(a) * 0.75 + 0.15, Math.sin(a) * 0.75 - 0.15, Math.sin(a) * 0.75 + 0.15, 0.28, 0.34, 0.05, pick(['#a83a30', '#3f6e8a']), {}); round(Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0, 0.13, 0.28, '#8a2f28', { taper: 0.85 }); }
  model('ghe_xuong'); // xuồng neo bờ kênh
  strip([[0, -1.9, 0.42], [0, -1.2, 0.12], [0, 1.2, 0.12], [0, 1.9, 0.42]], [1, 0, 0], 0.7, '#6a4c34', {}); for (const s of [-1, 1]) strip([[0, -2.0, 0.46], [s * 0.42, -1, 0.34], [s * 0.46, 0, 0.32], [s * 0.42, 1, 0.34], [0, 2.0, 0.46]], [0, 0, 1], 0.32, shade('#7a5a3e', s > 0 ? 0.8 : 1.1), {}); box(-0.3, 0.3, -0.5, -0.3, 0.3, 0.34, '#8a6a48', {}); tube([[0.2, 0.2, 0.36], [0.3, 2.3, 0.7]], 0.02, '#a88a5c', { ppu: 20 });
  model('luc_binh'); for (let k = 0; k < 10; k++) { const x = rnd(-0.7, 0.7), y = rnd(-1, 1); sheet('top', x, y, 0.02 + k * 0.002, 0.4, 0.34, pick(LEAF), { shape: 'circle', ppu: 24 }); if (k % 3 === 0) ball(x + 0.1, y, 0.16, 0.06, '#9a86c9', { ppu: 24 }); }
  model('chim'); for (const [x, y, s] of [[0, 0, 1], [0.35, 0.4, -1], [-0.2, 0.75, 1]]) { ball(x, y, 0.09, 0.06, '#8a8f9c', { ppu: 40, tall: 0.8 }); ball(x, y + s * 0.06, 0.16, 0.034, '#5a6470', { ppu: 40 }); tube([[x, y, 0.09], [x, y - s * 0.14, 0.07]], 0.022, '#6a7080', { ppu: 32, taper: 0.4 }); }
  const cat = (name, color, spot) => { model(name); tube([[0, 0.1, 0.07], [0, 0.02, 0.2], [0, -0.03, 0.27]], 0.085, color, { ppu: 40, taper: 0.8 }); ball(0, -0.06, 0.37, 0.075, color, { ppu: 48 }); for (const s of [-1, 1]) { tube([[s * 0.045, -0.05, 0.42], [s * 0.055, -0.05, 0.485]], 0.022, color, { ppu: 40, taper: 0.2 }); tube([[s * 0.04, -0.09, 0.2], [s * 0.04, -0.11, 0.02]], 0.024, spot, { ppu: 40 }); ball(s * 0.03, -0.128, 0.385, 0.011, '#c9d85a', { ppu: 60 }); } tube([[0, 0.16, 0.05], [0.12, 0.24, 0.04], [0.2, 0.12, 0.05]], 0.022, spot, { ppu: 32, taper: 0.6 }); };
  cat('meo_vang', '#c98a4a', '#e8dcc0'); cat('meo_den', '#26242c', '#3a3842');
  model('cho_nam'); tube([[0, -0.25, 0.13], [0, 0.28, 0.13]], 0.13, '#a87a4a', { ppu: 40, taper: 0.9 }); ball(0, -0.42, 0.17, 0.095, '#a87a4a', { ppu: 48 }); ball(-0.02, -0.52, 0.13, 0.05, '#d8c0a0', { ppu: 48 }); ball(-0.02, -0.57, 0.14, 0.014, '#1d1b20', { ppu: 48 }); for (const s of [-1, 1]) tube([[s * 0.07, -0.4, 0.24], [s * 0.12, -0.38, 0.15]], 0.03, '#7a5432', { ppu: 40, taper: 0.5 }); tube([[0.05, 0.4, 0.12], [0.2, 0.5, 0.06], [0.28, 0.36, 0.04]], 0.03, '#a87a4a', { ppu: 32, taper: 0.4 }); for (const y of [-0.3, 0.25]) tube([[-0.08, y, 0.08], [-0.2, y - 0.1, 0.03]], 0.032, '#d8c0a0', { ppu: 32 });
}

// ───────── xe chạy: mũi xe quay về -y ─────────
function wheels(list, r, wide = 0.05) {
  for (const [x, y] of list) { tube(Array.from({ length: 13 }, (_, i) => [x, y + Math.cos(i * Math.PI / 6) * r, r + 0.03 + Math.sin(i * Math.PI / 6) * r]), wide, '#1d1b20', { ppu: 24 }); sheet('left', x, y, 0.03, 0, 0, '#8f949c', { ppu: 1, points: [[-0.01, r], [0.01, r], [0, r + 0.01]] }); }
}
function moto(name, paint, shirt, helmet, o = {}) {
  model(name);
  for (const y of [-0.55, 0.55]) { tube(Array.from({ length: 13 }, (_, i) => [0, y + Math.cos(i * Math.PI / 6) * 0.25, 0.28 + Math.sin(i * Math.PI / 6) * 0.25]), 0.045, '#1d1b20', { ppu: 24 }); ball(0, y, 0.28, 0.07, '#a9b0b8', { ppu: 24 }); }
  tube([[0, -0.55, 0.28], [0, -0.36, 0.72], [0, -0.25, 0.98]], 0.035, '#c9ced6', { ppu: 24 }); soft(-0.13, 0.13, -0.4, 0.0, 0.34, 0.92, 0.1, paint, {}); tube([[0, -0.1, 0.42], [0, 0.4, 0.36]], 0.1, '#2a2830', { ppu: 24 }); soft(-0.13, 0.13, 0.05, 0.82, 0.42, 0.7, 0.1, paint, {}); tube([[0, 0, 0.74], [0, 0.72, 0.8]], 0.085, '#1f1c22', { ppu: 24 });
  tube([[-0.3, -0.16, 1.04], [0, -0.3, 1.0], [0.3, -0.16, 1.04]], 0.02, '#2a2830', { ppu: 20 }); ball(0, -0.42, 0.92, 0.09, '#fff0c8', { ppu: 24 }); glow(); rect(-0.14, 0, 0.28, 0.18, '#fff0c8'); ball(0, 0.88, 0.66, 0.05, '#e0402c', { ppu: 24 }); glow(); rect(-0.08, 0, 0.16, 0.1, '#ff5a3a');
  const skin = '#d8a884', pants = o.pants ?? '#33303a';
  tube([[0, 0.24, 0.84], [0, 0.2, 1.1], [0, 0.12, 1.36]], 0.15, shirt, { ppu: 40, taper: 0.82, crease: 0.006, creasesize: 0.2 });
  for (const s of [-1, 1]) { tube([[s * 0.09, 0.2, 0.86], [s * 0.15, -0.16, 0.8], [s * 0.13, -0.08, 0.38]], 0.075, pants, { ppu: 32, taper: 0.72 }); tube([[s * 0.16, 0.13, 1.32], [s * 0.25, 0.02, 1.12], [s * 0.27, -0.16, 1.05]], 0.05, shade(shirt, 0.92), { ppu: 32, taper: 0.7 }); ball(s * 0.27, -0.17, 1.05, 0.036, skin, { ppu: 32 }); }
  ball(0, 0.05, 1.55, 0.1, skin, { ppu: 48, tall: 1.1 }); ball(0, 0.075, 1.61, 0.135, helmet, { ppu: 40, tall: 0.86 });
  o.load?.();
}
/**
 * Xe hơi: hai hông là tờ giấy cắt theo dáng xe và vẽ cửa kính, nóc là dải giấy uốn theo dáng đó.
 * shape: các điểm (dọc xe, cao) từ mũi tới đuôi; glass: những khúc nóc là kính.
 */
function car(name, paint, shape, glass, windows, o = {}) {
  model(name);
  const half = o.half ?? 0.82, wheels = o.wheels ?? [-1.28, 1.25], low = 0.24, len = shape.at(-1)[0] - shape[0][0], mid = (shape.at(-1)[0] + shape[0][0]) / 2;
  for (const s of [-1, 1]) {
    const pts = [[shape[0][0], low], ...shape, [shape.at(-1)[0], low]].map(([u, v]) => [(u - mid) * -s, v]);
    sheet(s < 0 ? 'front' : 'back', s * half, mid, 0, len, 1, paint, { points: s < 0 ? pts : pts.reverse(), ppu: 52, rim: shade(paint, 0.5) });
    const X = u => (u - mid) * -s, box2 = (a, b, v, h, c, k = 1) => rect(Math.min(X(a), X(b)), v, Math.abs(X(a) - X(b)), h, c, k);
    box2(shape[0][0], shape.at(-1)[0], low, 0.12, '#26242c'); box2(shape[0][0] + 0.1, shape.at(-1)[0] - 0.1, 0.74, 0.035, shade(paint, 1.35), 0.8); box2(shape[0][0], shape.at(-1)[0], 0.36, 0.16, shade(paint, 0.78), 0.8);
    for (const w of windows) { poly(w.map(([u, v]) => [X(u), v]), '#2a3444'); const [a, b] = [w[0], w[2]]; line([[X(a[0] + (b[0] - a[0]) * 0.2), a[1] + 0.05], [X(a[0] + (b[0] - a[0]) * 0.5), b[1] - 0.05]], 0.05, '#8fa3b8', 0.55); }
    for (const u of o.doors ?? [-0.52, 0.32, 1.02]) line([[X(u), 0.38], [X(u), 0.86]], 0.014, shade(paint, 0.55)); for (const u of o.handles ?? [0.12, 0.84]) box2(u, u + 0.16, 0.78, 0.03, '#d8dce0');
    for (const u of wheels) { oval(X(u) - 0.37, 0.0, 0.74, 0.7, '#1a181e'); }
    box2(shape[0][0], shape[0][0] + 0.2, 0.58, 0.12, '#fff0c8'); box2(shape.at(-1)[0] - 0.18, shape.at(-1)[0], 0.62, 0.14, '#c8302a'); o.side?.(X, box2);
    for (const u of wheels) { sheet(s < 0 ? 'front' : 'back', s * (half + 0.03), u, 0.01, 0.6, 0.6, '#1f1d23', { shape: 'circle', ppu: 52 }); oval(-0.18, 0.12, 0.36, 0.36, '#b4bac2'); for (let k = 0; k < 5; k++) line([[0, 0.3], [Math.cos(k * 1.257) * 0.17, 0.3 + Math.sin(k * 1.257) * 0.17]], 0.03, '#6a7078'); oval(-0.05, 0.25, 0.1, 0.1, '#3a3e46'); }
  }
  for (let i = 1; i < shape.length; i++) { const [a, b] = [shape[i - 1], shape[i]], c = glass.includes(i) ? '#33405a' : shade(paint, 1.1); strip([[0, a[0], a[1]], [0, b[0], b[1]]], [1, 0, 0], half * 2 - 0.02, c, { ppu: 28, rim: shade(paint, 0.5) }); if (glass.includes(i)) line([[-0.5, 0.1], [-0.2, Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.08]], 0.09, '#8fa3b8', 0.5); }
  const y0 = shape[0][0] - 0.02; sheet('left', 0, y0, low, half * 2 - 0.04, shape[0][1] - low + 0.02, shade(paint, 0.95), { ppu: 40 }); for (const s of [-1, 1]) oval(s * 0.56 - 0.17, 0.2, 0.34, 0.18, '#fff0c8'); rect(-0.3, 0.12, 0.6, 0.14, '#2a2830'); rect(-0.2, 0.02, 0.4, 0.1, '#e8e4d8');
  sheet('right', 0, shape.at(-1)[0] + 0.02, low, half * 2 - 0.04, shape.at(-1)[1] - low, shade(paint, 0.9), { ppu: 40 }); for (const s of [-1, 1]) rect(s * 0.6 - 0.15, 0.3, 0.3, 0.16, '#d83a30'); rect(-0.2, 0.08, 0.4, 0.1, '#e8e4d8');
  o.load?.();
}
const SEDAN = [[-2.08, 0.62], [-1.95, 0.78], [-1.12, 0.9], [-0.5, 1.36], [0.1, 1.45], [0.85, 1.4], [1.42, 1.0], [2.0, 0.95], [2.08, 0.72]];
const SEDAN_WINDOWS = [[[-0.98, 0.92], [-0.47, 1.3], [0.04, 1.37], [0.04, 0.92]], [[0.12, 0.92], [0.12, 1.37], [0.8, 1.32], [1.26, 0.97]]];
const TRUCK = [[-2.5, 0.85], [-2.42, 1.15], [-2.05, 2.0], [-1.9, 2.06], [-1.0, 2.06], [-0.98, 0.8], [2.4, 0.8], [2.42, 0.6]];

/** Người đi bộ: mặt quay về -x, đi bằng chân thật: khớp hông, gối, vai trong chuyển động "di". */
function walker(name, shirt, pants, hair, o = {}) {
  model(name);
  const h = o.h ?? 1, z = v => v * h, skin = o.skin ?? '#dcae8e', step = 1.25, P = { ppu: 40 };
  const joint = (x, y, up, parent) => { under(parent ?? ''); sheet('front', x, y, z(up), 0.01, 0.01, pants, { ppu: 40 }); return 's' + last(); };
  const root = joint(0, 0, 0.9), hips = {}, knees = {}, arms = {}, elbows = {};
  for (const s of [-1, 1]) {
    hips[s] = joint(0, s * 0.075, 0.86, root); under(hips[s]); tube([[0, s * 0.075, z(0.9)], [-0.012, s * 0.08, z(0.48)]], 0.075, pants, { ...P, taper: 0.8 });
    knees[s] = joint(-0.012, s * 0.08, 0.48, hips[s]); under(knees[s]); tube([[-0.012, s * 0.08, z(0.5)], [0.012, s * 0.082, z(0.08)]], 0.058, o.bare ? skin : pants, { ...P, taper: 0.76 }); soft(-0.15, 0.07, s * 0.082 - 0.045, s * 0.082 + 0.045, 0, 0.07, 0.04, '#26242a', { ppu: 40 });
    arms[s] = joint(0.01, s * 0.17, 1.32, root); under(arms[s]); tube([[0.01, s * 0.13, z(1.345)], [0.012, s * 0.18, z(1.26)], [0.018, s * 0.195, z(1.09)]], 0.05, shade(shirt, 0.94), { ...P, taper: 0.86 });
    elbows[s] = joint(0.018, s * 0.195, 1.09, arms[s]); under(elbows[s]); tube([[0.018, s * 0.195, z(1.1)], [-0.02, s * 0.19, z(0.86)]], 0.036, o.sleeve ? shade(shirt, 0.94) : skin, { ...P, taper: 0.76 }); ball(-0.026, s * 0.186, z(0.82), 0.034, skin, P);
  }
  under(root);
  if (o.skirt) tube([[0, 0, z(0.96)], [0, 0, z(0.55)]], 0.13, o.skirt, { ...P, taper: 1.3, crease: 0.006, creasesize: 0.12 });
  tube([[0.004, 0, z(0.86)], [0.002, 0, z(1.12)], [0.006, 0, z(1.4)]], 0.15, shirt, { ...P, taper: 0.78, crease: 0.005, creasesize: 0.22 });
  tube([[0.01, 0, z(1.36)], [0, 0, z(1.5)]], 0.043, shade(skin, 0.86), P); ball(0, 0, z(1.585), 0.1, skin, { tall: 1.14, ppu: 56 });
  ball(0.042, 0, z(1.645), 0.106, hair, { tall: 0.92, ppu: 40 }); tube([[0.02, -0.092, z(1.63)], [-0.062, -0.05, z(1.672)], [-0.082, 0.02, z(1.672)], [0.01, 0.094, z(1.63)]], 0.03, hair, { ppu: 40, taper: 0.7 });
  if (o.long) tube([[0.06, 0, z(1.6)], [0.1, 0, z(1.36)], [0.09, 0, z(1.18)]], 0.075, hair, { ...P, taper: 0.55 });
  for (const s of [-1, 1]) ball(-0.095, s * 0.036, z(1.578), 0.011, '#2a1c18', { ppu: 80 });
  if (o.hat) { sheet('front', 0.02 - 0.25, 0, z(1.63), 2 * Math.PI * 0.25, 0.2, '#d8c89a', { bend: 360, taper: 0.03, ppu: 40 }); for (let k = 1; k < 5; k++) line([[-0.78, k * 0.04], [0.78, k * 0.04]], 0.006, '#a8925c', 0.7); }
  if (o.bag) { soft(0.09, 0.27, -0.14, 0.14, z(0.98), z(1.36), 0.06, o.bag, { ppu: 40 }); }
  if (o.pole) { tube([[0, -0.85, z(1.42)], [0, 0, z(1.46)], [0, 0.85, z(1.42)]], 0.018, '#a88a4c', { ppu: 24 }); for (const s of [-1, 1]) { for (const d of [-0.16, 0.16]) tube([[0, s * 0.82, z(1.42)], [d, s * 0.82, z(0.6)]], 0.006, '#c9bfa8', { ppu: 16 }); round(0, s * 0.82, z(0.45), 0.2, 0.14, '#a87f42', { taper: 1.25, inner: '#6a8a3e' }); } }
  under('');
  const key = (sheet, channel, pairs) => put(`anim.key di ${sheet} ${channel} ${pairs.map(([t, v]) => `${+(t * step).toFixed(3)}:${v}`).join(' ')}`);
  put(`anim.new di length=${step} loop=1`);
  const swing = [[0, 21], [0.25, 0], [0.5, -23], [0.75, 4], [1, 21]], bend = [[0, 3], [0.15, 9], [0.4, 4], [0.55, 30], [0.72, 56], [0.9, 10], [1, 3]], turn = list => [...list.map(([t, v]) => [(t + 0.5) % 1, v]), [0, list.find(q => q[0] === 0.5)?.[1] ?? 16], [1, list.find(q => q[0] === 0.5)?.[1] ?? 16]].sort((a, b) => a[0] - b[0]).filter((q, i, all) => !i || q[0] > all[i - 1][0]);
  const side = (s, list) => s > 0 ? list : turn(list);
  for (const s of [-1, 1]) {
    key(hips[s], 'pitch', side(s, swing).map(([t, v]) => [t, v * SIGN])); key(knees[s], 'pitch', side(s, bend).map(([t, v]) => [t, -v * SIGN]));
    key(arms[s], 'pitch', side(-s, swing).map(([t, v]) => [t, v * (o.pole ? 0.2 : 0.75) * SIGN])); key(elbows[s], 'pitch', [[0, 14 * SIGN], [0.5, 22 * SIGN], [1, 14 * SIGN]]);
  }
  key(root, 'z', [[0, -0.022], [0.25, 0.008], [0.5, -0.022], [0.75, 0.008], [1, -0.022]]); key(root, 'roll', [[0, 0], [0.25, 1.2], [0.75, -1.2], [1, 0]]);
}
const SIGN = 1; // chiều quay của khớp: dương là đưa chân ra trước mặt

function traffic() {
  moto('chay_1', '#a8322c', '#5a7a9a', '#e8e4d8'); moto('chay_2', '#3a5a94', '#c9a24e', '#26242c'); moto('chay_3', '#4a4a52', '#8a5a6a', '#c9483a', { load: () => { box(-0.24, 0.24, 0.5, 0.98, 0.84, 1.26, '#d8552e', { all: true, front: () => word(0, 0.14, 0.12, '#fff', 'GIAO') }); } }); moto('chay_4', '#5a7a5a', '#d8d2c4', '#5a7a9a', { load: () => { for (const s of [-1, 1]) { round(s * 0.36, 0.6, 0.4, 0.17, 0.4, '#a87f42', { taper: 1.2, inner: '#6a8a3e' }); } } });
  car('o_to_1', '#c9ccd2', SEDAN, [3, 6], SEDAN_WINDOWS); car('o_to_2', '#8a3a3e', SEDAN, [3, 6], SEDAN_WINDOWS);
  car('tac_xi', '#4a8a5c', SEDAN, [3, 6], SEDAN_WINDOWS, { side: (X, bar) => { bar(-0.5, 1.0, 0.5, 0.2, '#e8e4d0'); word((X(-0.4) + X(0.9)) / 2, 0.54, 0.12, '#2a5a3a', 'TAXI 38 27'); }, load: () => box(-0.2, 0.2, 0.15, 0.35, 1.45, 1.6, '#f0e8c8', { all: true }) });
  car('xe_tai', '#4a6a8a', TRUCK, [2], [[[-2.2, 1.2], [-1.98, 1.85], [-1.2, 1.85], [-1.2, 1.2]]], { half: 0.95, wheels: [-1.75, 1.6], doors: [-1.1], handles: [-1.4], load: () => { box(-0.96, 0.96, -0.9, 2.45, 0.82, 2.5, '#c9c0ac', { all: true, front: () => { word(0, 0.7, 0.34, '#7a2f28', 'CHÀNH XE'); word(0, 0.38, 0.18, '#4a4650', 'MIỀN TÂY'); for (let u = -1.6; u < 1.6; u += 0.4) line([[u, 0], [u, 1.68]], 0.012, '#8a8272', 0.6); } }); } });
  walker('bo_1', '#8a9aa6', '#33303a', '#17141a'); walker('bo_2', '#c98a6a', '#4a3a4a', '#1f1619', { long: true, h: 0.95, bag: '#5a7a6a' }); walker('bo_3', '#5a4a7a', '#4a3a5a', '#2a1f1a', { h: 0.92, hat: true, pole: true, sleeve: true }); walker('bo_4', '#e4e0da', '#2f3a54', '#17141a', { h: 0.97, bag: '#2f4a6a' }); walker('bo_5', '#6a7a5a', '#4a443c', '#9a948c', { h: 0.94, sleeve: true }); walker('bo_6', '#d8a0a8', '#dcae8e', '#1f1619', { long: true, h: 0.94, skirt: '#4a4a62', bare: true });
}
const models = () => { ground(); trees(); furniture(); traffic(); };

/** Rải ra phố. free(x, y, r) là còn trống; at(mô hình, x, y, xoay). */
function scatter(at, free, { alleys }) {
  const put1 = (m, x, y, yaw = 0, r = 0.8) => { if (free(x, y, r)) at(m, x, y, yaw); };
  // nền kín từ sau tường thấp tới hết dãy nhà trong
  for (const x of [-14, -2, 10, 22, 34]) for (let y = -14; y <= 262; y += 12) if (y + 12 <= 98 || y >= 142) at(x > 3 && x < 30 && ((y >= 70 && y < 96) || y >= 226) ? 'nen_co' : 'nen_xi', x, y - (y + 12 > 96 && y < 96 ? y + 12 - 96 : 0));
  // hàng cây vỉa hè và sau dãy nhà
  for (const [y0, y1] of [[1, 92], [148, 240]]) { let k = 0; for (let y = y0; y < y1; y += 9.5, k++) { put1(['cay_bang', 'cay_phuong', 'cay_xanh'][k % 3], 11.9, y + rnd(-1, 1), rnd(0, 360), 1.2); put1(['cay_phuong', 'cay_bang'][k % 2], 22.3, y + 4 + rnd(-1, 1), rnd(0, 360), 1.2); at('cay_bang', 32.5, y + rnd(-2, 2), rnd(0, 360)); at('cay_phuong', 34, y + 5 + rnd(-2, 2), rnd(0, 360)); } }
  for (const y of [18.6, 45, 66, 163, 178, 203, 224]) put1('cay_xanh', 3.55, y, rnd(0, 360), 1.3);
  for (const a of alleys) { put1('bong_giay', 5.2, a + 1.7, 0, 0.5); put1('bui_cay', 9, a - 1.6, 0, 0.5); put1('gach_xep', 8, a + 1.6, 90, 0.5); }
  // công viên bờ kênh
  for (const [m, x, y, yaw] of [['cay_phuong', 8, 74], ['cay_bang', 13.5, 79], ['cay_phuong', 9.5, 88.5], ['cay_dua', 6.6, 93.6], ['cay_dua', 12, 94], ['cay_dua', 20, 94], ['cay_dua', 27, 93.5], ['cay_bang', 24, 84], ['ghe_da', 6.2, 77], ['ghe_da', 6.2, 84.6], ['ghe_da', 11, 91.5], ['xich_du', 9.6, 80.5], ['cau_tuot', 11.6, 84.6], ['mieu_nho', 14.6, 74.2], ['den_duong', 5.4, 80.8], ['den_duong', 5.4, 91], ['bong_giay', 5.8, 71.6], ['cho_nam', 6.4, 82.4], ['meo_den', 6.35, 78.3], ['chim', 5.6, 86.4], ['chim', 4, 75.6]]) put1(m, x, y, yaw ?? 0, 0.3);
  for (let k = 0; k < 46; k++) put1(k % 5 ? 'co_dai' : 'bui_cay', rnd(5.6, 30), rnd(71.5, 94.5), rnd(0, 360), 0.7);
  // khu đất trống cuối đường
  for (const [m, x, y, yaw] of [['hang_ton', 6, 233], ['hang_ton', 6, 239], ['hang_ton', 6, 245], ['dong_cat', 8, 235], ['gach_xep', 8.4, 238.4], ['cay_bang', 10, 242], ['cay_phuong', 13, 234], ['bang_ron', 0, 228.5]]) at(m, x, y, yaw ?? 0);
  for (let k = 0; k < 26; k++) put1('co_dai', rnd(4.9, 26), rnd(230, 248), rnd(0, 360), 0.7);
  // bờ kênh, mặt nước
  for (const [m, x, y, yaw] of [['ghe_xuong', 6.4, 101, 8], ['ghe_xuong', 9.5, 107, -14], ['ghe_xuong', 7.2, 131, 4], ['ghe_xuong', 14, 122, 30], ['ghe_xuong', -7, 137, 10]]) at(m, x, y, yaw);
  for (let k = 0; k < 34; k++) at('luc_binh', pick([rnd(5, 24), rnd(5, 16), rnd(-13, -5)]), rnd(97.5, 142.5), rnd(0, 360));
  for (const y of [98, 141.5]) for (const x of [8, 14, 21, 28]) at(x % 3 ? 'cay_dua' : 'bui_cay', x + rnd(-1, 1), y < 120 ? 95.4 : 144.8, rnd(0, 360));
  // lòng đường và lề
  for (const y of [22.5, 71, 175, 206]) at('vach_sang', 0, y); for (const y of [9, 31, 47, 63, 86, 157, 171, 191, 213]) at('nap_cong', pick([-1.4, 1.2]), y); for (const y of [14, 27, 39, 58, 82, 153, 168, 188, 199, 221]) at('vung_nuoc', rnd(-2.2, 2.2), y, rnd(0, 360));
  for (const y of [11.5, 33, 60, 160, 197]) at('day_co', 0, y); at('bang_ron', 0, 41);
  for (const [m, x, y] of [['quay_trai', -5, 41], ['quay_trai', -5, 58.6], ['ban_nhau', 4, 60.6], ['ban_nhau', 4, 214.5], ['tram_xe', 3.9, 218.5], ['mieu_nho', 11, 30], ['meo_vang', 4.3, 9.6], ['meo_den', 4.4, 167], ['cho_nam', 4.2, 27.6], ['chim', 1, 52], ['chim', -3.6, 190], ['chim', 2.6, 209], ['ghe_da', -5.7, 91], ['ghe_da', -5.7, 150], ['ghe_da', -5.7, 187]]) put1(m, x, y, 0, 0.6);
  for (let y = 3; y < 240; y += 7.3) if (y < 94 || y > 147) put1(pick(['bui_cay', 'co_dai', 'bong_giay', 'bui_cay']), -6.2, y + rnd(-1, 1), 0, 0.8);
  for (let y = 6; y < 240; y += 8.1) if (y < 70 || y > 148) put1(pick(['chau_cay', 'thung_rac', 'xe_may', 'gach_xep', 'chau_cay']), 24.2, y, 0, 1.4);
}

/** Người vẽ đầy đủ đóng thế khi Khải lại gần (scripts/dung_khach.cjs). */
const KHACH = ['khach_1', 'khach_2', 'khach_3', 'khach_4', 'khach_5', 'khach_6'];

/** Làn xe và người đi bộ cho data/room/pho.json. */
const lanes = [
  { id: 'xe_di', until: 'xong_dung', path: [[-1.7, -13], [-1.7, 258]], models: ['chay_1', 'chay_3', 'o_to_1', 'chay_2', 'chay_4', 'tac_xi'], count: 12, speed: 5.2, front: -90, wide: 1.35, look: 6.5 },
  { id: 'xe_ve', until: 'xong_dung', path: [[1.5, 258], [1.5, -13]], models: ['chay_2', 'o_to_2', 'chay_4', 'chay_1', 'xe_tai', 'chay_3'], count: 12, speed: 4.8, front: -90, wide: 1.35, look: 6.5 },
  { id: 'bo_xa', until: 'xong_dung', path: [[3.1, -10], [3.1, 97], [2.9, 100], [2.9, 141], [3.1, 144], [3.1, 254]], models: ['bo_1', 'bo_2', 'bo_4', 'bo_6', 'bo_5'], clip: 'di', cast: KHACH, count: 13, speed: 1.12, wide: 0.75, look: 1.9 },
  { id: 'bo_gan', until: 'xong_dung', path: [[-3.7, 254], [-3.7, 144], [-3.0, 141], [-3.0, 100], [-3.7, 97], [-3.7, -10]], models: ['bo_3', 'bo_4', 'bo_5', 'bo_2', 'bo_1'], clip: 'di', cast: KHACH, count: 11, speed: 1.05, wide: 0.75, look: 1.9 },
  { id: 'bo_sau_a', path: [[16.4, 93], [16.4, -4]], models: ['bo_5', 'bo_3', 'bo_6'], clip: 'di', cast: KHACH, count: 4, speed: 1, wide: 0.75, look: 1.9 },
  { id: 'xe_sau_b', path: [[19.2, 147], [19.2, 247]], models: ['chay_1', 'chay_4'], count: 3, speed: 3.6, front: -90, wide: 1.3, look: 5 },
  { id: 'bo_sau_b', path: [[16.4, 148], [16.4, 246]], models: ['bo_1', 'bo_2', 'bo_3'], clip: 'di', cast: KHACH, count: 5, speed: 1.05, wide: 0.75, look: 1.9 },
];
module.exports = { models, scatter, lanes };
/** Xe dựng chân chống, không người: chiếc của An. */
module.exports.parked = (name, paint) => {
  model(name);
  for (const y of [-0.55, 0.55]) { tube(Array.from({ length: 13 }, (_, i) => [0, y + Math.cos(i * Math.PI / 6) * 0.25, 0.28 + Math.sin(i * Math.PI / 6) * 0.25]), 0.045, '#1d1b20', { ppu: 32 }); ball(0, y, 0.28, 0.07, '#d8dde4', { ppu: 40 }); }
  tube([[0, -0.55, 0.28], [0, -0.36, 0.72], [0, -0.25, 0.98]], 0.035, '#e0e4ea', { ppu: 32 }); soft(-0.13, 0.13, -0.4, 0.0, 0.34, 0.92, 0.1, paint, { ppu: 48 }); tube([[0, -0.1, 0.42], [0, 0.4, 0.36]], 0.1, '#c9ced6', { ppu: 32 }); soft(-0.13, 0.13, 0.05, 0.82, 0.42, 0.7, 0.1, paint, { ppu: 48 }); tube([[0, 0, 0.74], [0, 0.72, 0.8]], 0.085, '#1f1c22', { ppu: 32 });
  tube([[-0.3, -0.16, 1.04], [0, -0.3, 1.0], [0.3, -0.16, 1.04]], 0.02, '#2a2830', { ppu: 32 }); for (const s of [-1, 1]) { tube([[s * 0.24, -0.2, 1.04], [s * 0.3, -0.22, 1.24]], 0.01, '#c9ced6', { ppu: 32 }); ball(s * 0.3, -0.22, 1.26, 0.05, '#dfe6ee', { ppu: 32 }); }
  ball(0, -0.42, 0.92, 0.09, '#fff0c8', { ppu: 32 }); tube([[0.12, 0.2, 0.24], [0.13, 0.86, 0.32]], 0.04, '#d8dde4', { ppu: 32 }); tube([[-0.05, 0.2, 0.36], [-0.26, 0.24, 0.02]], 0.015, '#8a9098', { ppu: 24 });
};

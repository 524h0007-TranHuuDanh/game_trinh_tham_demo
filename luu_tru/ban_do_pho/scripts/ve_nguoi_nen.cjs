// Vẽ bóng người đi đường và viên sỏi cho phông phố (kit/ng_*.png). Chạy: node scripts/ve_nguoi_nen.cjs
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const W = 260, H = 480, SS = 3;
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([l, t, data, c]); };
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const ell = (cx, cy, rx, ry) => Array.from({ length: 28 }, (_, i) => [cx + rx * Math.cos(i / 28 * 6.2832), cy + ry * Math.sin(i / 28 * 6.2832)]);
/** Chi đi qua ba điểm, bề dày w: hai bên của đường gấp khúc. */
function limb(a, b, c, w) {
  const side = (p, q, k) => { const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1; return [-dy / n * w * k, dx / n * w * k]; };
  const s1 = side(a, b, 0.5), s2 = side(b, c, 0.5), m = [(s1[0] + s2[0]) / 2, (s1[1] + s2[1]) / 2];
  return [[a[0] + s1[0], a[1] + s1[1]], [b[0] + m[0], b[1] + m[1]], [c[0] + s2[0], c[1] + s2[1]], [c[0] - s2[0], c[1] - s2[1]], [b[0] - m[0], b[1] - m[1]], [a[0] - s1[0], a[1] - s1[1]]];
}
const inside = (x, y, poly) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) r = !r; return r; };
function render(shapes, [r, g, b], flip) {
  const out = Buffer.alloc(W * H * 4), bounds = shapes.map(p => ({ p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), y0: Math.min(...p.map(q => q[1])), y1: Math.max(...p.map(q => q[1])) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let hit = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const px = x + (sx + 0.5) / SS, py = y + (sy + 0.5) / SS;
      if (bounds.some(s => px >= s.x0 && px <= s.x1 && py >= s.y0 && py <= s.y1 && inside(px, py, s.p))) hit++;
    }
    if (!hit) continue;
    const o = ((y * W) + (flip ? W - 1 - x : x)) * 4;
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = Math.round(236 * hit / (SS * SS));
  }
  return png(W, H, out);
}
// Mọi dáng quay mặt sang phải, đang bước giữa nhịp.
const man = () => [ell(132, 66, 25, 30), [[120, 90], [146, 90], [152, 108], [150, 255], [112, 255], [108, 108]], limb([128, 255], [152, 345], [168, 462], 30), limb([124, 255], [110, 350], [96, 462], 30), limb([128, 112], [112, 180], [100, 244], 20), limb([132, 112], [150, 170], [166, 228], 20), [[150, 450], [190, 450], [192, 470], [150, 470]], [[86, 450], [112, 450], [112, 470], [84, 470]]];
const hatWoman = () => [[[132, 6], [58, 62], [206, 62]], ell(132, 78, 21, 24), [[116, 100], [148, 100], [172, 330], [92, 330]], limb([112, 320], [118, 395], [112, 462], 22), limb([142, 320], [158, 395], [172, 462], 22), limb([126, 112], [110, 175], [104, 238], 16), limb([136, 112], [150, 168], [160, 214], 16), [[100, 452], [130, 452], [130, 470], [98, 470]], [[158, 452], [190, 452], [190, 470], [158, 470]]];
const child = () => [ell(130, 250, 34, 38), [[114, 284], [146, 284], [150, 380], [110, 380]], limb([128, 380], [140, 424], [154, 466], 22), limb([124, 380], [116, 424], [106, 466], 22), limb([124, 292], [108, 336], [100, 370], 15), limb([136, 292], [154, 334], [162, 366], 15), [[146, 456], [180, 456], [180, 472], [146, 472]], [[96, 456], [124, 456], [124, 472], [94, 472]]];
const porter = () => [[[132, 14], [66, 70], [198, 70]], ell(132, 86, 20, 22), [[112, 106], [152, 106], [158, 280], [106, 280]], [[10, 128], [250, 118], [250, 128], [10, 138]], [[22, 128], [26, 128], [32, 250], [26, 250]], [[234, 120], [238, 120], [232, 250], [226, 250]], [[2, 250], [58, 250], [52, 330], [8, 330]], [[206, 250], [258, 250], [252, 326], [212, 326]], limb([126, 280], [146, 372], [156, 462], 26), limb([128, 280], [112, 372], [98, 462], 26), [[148, 452], [188, 452], [188, 470], [148, 470]], [[86, 452], [114, 452], [114, 470], [84, 470]]];
const bagWoman = () => [ell(132, 70, 22, 27), [[118, 92], [146, 92], [158, 256], [108, 256]], limb([126, 256], [146, 348], [160, 462], 26), limb([128, 256], [114, 352], [102, 462], 26), limb([128, 112], [140, 176], [150, 238], 16), limb([132, 112], [108, 168], [96, 214], 16), [[84, 214], [128, 214], [124, 290], [88, 290]], [[152, 452], [190, 452], [190, 470], [152, 470]], [[90, 452], [118, 452], [118, 470], [88, 470]]];
const dir = path.join(__dirname, '../data/sprites/kit');
const figures = { nguoi: [man, [58, 40, 62], 1.7], non: [hatWoman, [78, 48, 60], 1.6], be: [child, [92, 58, 66], 1.0], ganh: [porter, [64, 44, 56], 1.62], tui: [bagWoman, [70, 50, 70], 1.6] };
const kit = {};
for (const [name, [shape, color, tall]] of Object.entries(figures)) for (const [suffix, flip] of [['p', false], ['t', true]]) {
  const id = `ng_${name}_${suffix}`;
  fs.writeFileSync(path.join(dir, id + '.png'), render(shape(), color, flip));
  kit[id] = { image: `kit/${id}.png`, size: [+(tall * W / H * 0.92).toFixed(3), tall], at: [2.6, 0, 0], flat: 0 };
}
// Viên sỏi nhỏ
{
  const o = Buffer.alloc(64 * 40 * 4);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) { const d = ((x - 32) / 28) ** 2 + ((y - 24) / 14) ** 2; if (d < 1) { const l = 1 - 0.35 * ((y - 24) / 14 + 1) / 2 - 0.2 * ((x - 32) / 28 + 1) / 2; const i = (y * 64 + x) * 4; o[i] = 150 * l; o[i + 1] = 138 * l; o[i + 2] = 128 * l; o[i + 3] = 255; } }
  fs.writeFileSync(path.join(dir, 'soi_da.png'), png(64, 40, o));
  kit.soi_da = { image: 'kit/soi_da.png', size: [0.07, 0.044], at: [0, 0, 0], flat: 0 };
}
const file = path.join(__dirname, '../data/kit/map.json'), all = JSON.parse(fs.readFileSync(file, 'utf8'));
Object.assign(all, kit);
fs.writeFileSync(file, '{\n' + Object.entries(all).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log('Đã vẽ', Object.keys(kit).length, 'mảnh');

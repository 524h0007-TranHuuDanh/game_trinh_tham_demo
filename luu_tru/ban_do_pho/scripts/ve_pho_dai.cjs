// Sinh scripts/pho_dai.paper: phố dài (±26 m) bằng cách lặp bố cục pho_co. Chạy: node scripts/ve_pho_dai.cjs rồi paper -f scripts/pho_dai.paper
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const map = JSON.parse(fs.readFileSync(path.join(root, 'data/maps/pho_co.json'), 'utf8'));
const kit = JSON.parse(fs.readFileSync(path.join(root, 'data/kit/map.json'), 'utf8'));
const pieceOf = image => Object.keys(kit).find(k => kit[k].image === image);
const PERIOD = 14.88, COPIES = [-2, -1, 0, 1, 2];
const skip = /^(tk_troi|tk_nen|ng\d+|soi)$/;
const out = ['map.copy pho_co pho_dai', 'map.bounds -1.2 1.2 -26 26'];
// Đưa các lớp lặp lại sang hai bên (bản gốc k=0 đã có sẵn do map.copy).
for (const k of COPIES.filter(k => k !== 0)) for (const l of map.layers) {
  if (skip.test(l.id) || /^truoc_/.test(l.id)) continue;
  const piece = pieceOf(l.image); if (!piece) continue;
  out.push(`kit.add ${piece} at=${l.at[0]},${(l.at[1] + k * PERIOD).toFixed(2)},${l.at[2]} id=${l.id}_${k < 0 ? 'm' : 'p'}${Math.abs(k)}`);
}
// Quầy nước ở cuối phố: quầy nâu, bảng thực đơn, thùng nước.
out.push('kit.add tk_sap_nau at=4.6,22.1,0 id=quay_nuoc', 'kit.add tk_bang at=3.8,20.4,0 id=bang_nuoc', 'kit.add tk_thung at=4,23.7,0 id=thung_nuoc');
fs.writeFileSync(path.join(__dirname, 'pho_dai.paper'), out.join('\n') + '\n');
console.log(out.length, 'lệnh');

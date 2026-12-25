// Bản đêm của mâm giỗ (tấm thứ hai sau khung ảnh): lấy lệnh dựng phòng từ trong.paper, đổi kim đồng hồ sang 23:05, cửa sổ tối.
// Chạy khi engine mở ở cổng 8091: node scripts/dung_anh_dem.cjs, rồi: map.open anh_dem, map.remove nguoi_minh, hero.character ns_minh, chỉnh khung 1280x720, view.shot data/sprites/ho_so/anh_dem.png
const fs = require('fs'), path = require('path');
const all = fs.readFileSync(path.join(__dirname, 'trong.paper'), 'utf8').split('\n');
const from = all.findIndex(l => l.trim() === 'model.new gio_vo'), to = all.findIndex((l, i) => i > from && l.startsWith('model.new '));
const lines = all.slice(from, to).filter(l => l.trim() && !/#fff0c0/.test(l)).map(l => l.trim().replace(/gio_vo/g, 'gio_vo_dem')
  .replace('-1,1.97 -1.05,2.06', '-1,1.97 -0.925,2.1').replace('-1,1.97 -1.13,1.9', '-1,1.97 -1.042,2.052').replace(/#ffeab0|#fff4cc/g, '#141a30').replace(/#8aa85a|#a0b868/g, '#1f2a3a'));
// 'save' ghi cả map đang mở làm map bắt đầu: giữ lại project.json để trả về như cũ
const project = path.join(__dirname, '..', 'data/project.json'), kept = fs.readFileSync(project, 'utf8');
const post = async line => (await fetch('http://localhost:8091/api/command', { method: 'POST', body: line })).json();
(async () => {
  for (const l of [...lines, 'save', 'map.new anh_dem', 'map.theme cinema', 'map.spawn at=1.25,-0.45,0', 'map.view 31 7.0 1.45', 'map.look vignette=0.45 ambient=#4a4a6c key=#8c96c0 skyTop=#05050c skyBottom=#05050c ground=#05050a',
    'map.place gio_vo_dem at=0,0,0 id=gio_vo_dem', 'map.place gio_tho at=0,0,0 id=gio_tho', 'map.place gio_ban at=0,0,0 id=gio_ban', 'map.place nguoi_minh at=2.6,0.5,0 yaw=0 id=nguoi_minh', 'save']) {
    const r = await post(l);
    if (!r.ok) throw new Error(l + ': ' + r.message);
  }
  fs.writeFileSync(project, kept);
})();
// khung máy y như tấm ban ngày, đèn thì tối
const room = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/room/anh_gio.json'), 'utf8'));
Object.assign(room.look, { ambient: '#4a4a6c', key: '#8c96c0', power: 1.2, vignette: 0.5, tint: '#aab4e0' });
room.lights = [{ at: [2, 0.3, 2.3], color: '#ffd9a0', radius: 2.6, power: 0.55, halo: 0.2 }];
fs.writeFileSync(path.join(__dirname, '..', 'data/room/anh_dem.json'), JSON.stringify(room, null, 1) + '\n');

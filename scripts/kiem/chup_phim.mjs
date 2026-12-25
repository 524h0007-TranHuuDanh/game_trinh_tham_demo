// Chụp nhiều khung của mỗi cắt cảnh vào shots/soi/ rồi ghép tấm liệt kê (GhepAnh.java) để soi khớp và hình.
// Cần server thử cổng 8091 và một trình duyệt đang mở trang đó. node scripts/kiem/chup_phim.mjs [tên cắt cảnh...]
import fs from 'fs';
const run = async l => (await fetch('http://127.0.0.1:8091/api/command', { method: 'POST', body: l })).json();
const sl = ms => new Promise(r => setTimeout(r, ms));
const want = process.argv.slice(2);
const cuts = want.length ? want : fs.readdirSync('data/cutscene').map(f => f.slice(0, -5));
for (const c of cuts) {
  const sec = JSON.parse(fs.readFileSync(`data/cutscene/${c}.json`, 'utf8')).seconds, n = Math.min(16, Math.max(3, Math.ceil(sec / 6)));
  await run('cut.stop'); const r = await run('cut.play ' + c); if (!r.ok) { console.log(c, r.message); continue; }
  await sl(1800);
  let got = 0;
  for (let i = 0; i < n; i++) {
    const t = (sec * (i + 0.5) / n).toFixed(1), file = `shots/soi/${c}_${String(i).padStart(2, '0')}_${t}.png`;
    await run('cut.seek ' + t); await sl(700);
    const s = await run('view.shot ' + file); if (!s.ok) { console.log(c, s.message); break; }
    for (let k = 0; k < 40 && !fs.existsSync(file); k++) await sl(150);
    if (fs.existsSync(file)) got++;
  }
  console.log(c, got + '/' + n);
}
await run('cut.stop');

// Phát mọi cắt cảnh tới hết trên server thử (cổng 8091): node scripts/kiem/di_phim.mjs
import fs from 'fs';
const run = async l => (await fetch('http://localhost:8091/api/command', { method: 'POST', body: l })).json();
const sl = ms => new Promise(r => setTimeout(r, ms));
const bad = [], cuts = fs.readdirSync('data/cutscene').map(f => f.slice(0, -5));
for (const c of cuts) {
  await run('cut.stop'); let r = await run('cut.play ' + c); if (!r.ok) { bad.push(c + ': ' + r.message); continue; }
  await sl(1200);
  const sec = JSON.parse(fs.readFileSync(`data/cutscene/${c}.json`)).seconds;
  r = await run('cut.seek ' + Math.max(0, sec - 0.3)); if (!r.ok) bad.push(c + ' tua: ' + r.message);
}
await run('cut.stop'); await run('save.reset');
console.log('cảnh', cuts.length, 'lỗi:', bad);

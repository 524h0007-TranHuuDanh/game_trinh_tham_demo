// Đi hết mọi đoạn thoại và mọi nhánh trên server thử (cổng 8091). Chạy từ thư mục gốc: node scripts/kiem/di_thoai.mjs
import fs from 'fs';
const run = async l => (await fetch('http://localhost:8091/api/command', { method: 'POST', body: l })).json();
let seed = 7; const rnd = n => (seed = (seed * 75) % 65537) % n;
const bad = [], cuts = fs.readdirSync('data/cutscene').map(f => f.slice(0, -5));
for (const f of cuts) for (const c of JSON.parse(fs.readFileSync(`data/cutscene/${f}.json`)).choices ?? []) if (!cuts.includes(c.next)) bad.push(f + ' → thiếu ' + c.next);
const talks = fs.readdirSync('data/talk').map(f => f.slice(0, -5));
await run('cut.stop'); await run('save.reset');
let lines = 0, stuck = [];
for (const id of talks) for (let pass = 0; pass < 3; pass++) {
  await run('cut.stop'); let r = await run('talk.start ' + id);
  if (!r.ok) { bad.push(id + ': ' + r.message); break; }
  let i = 0, last = '';
  for (; i < 250; i++) {
    const m = r.message ?? '';
    if (/^(Chọn|Đưa ra)/.test(m)) { const n = (m.match(/\b\d+[.)]/g) ?? []).length || 4; r = await run('talk.choose ' + (1 + (pass === 0 ? 0 : rnd(n)))); if (!r.ok) r = await run('talk.choose 1'); if (!r.ok) r = await run('talk.next'); }
    else r = await run('talk.next');
    lines++;
    if (!r.ok) { last = r.message; break; }
    if (r.message === '' || /Hết|xong chuyện|thôi nói/i.test(r.message)) break;
  }
  if (i >= 250) stuck.push(id + ': ' + String(r.message).slice(0, 80));
  else if (last && !/[Kk]hông.*nói|[Cc]hưa.*nói|[Cc]hẳng|talk\.start/.test(last)) bad.push(id + ' lỗi: ' + last);
}
console.log('đoạn', talks.length, 'bước', lines); console.log('lỗi:', [...new Set(bad)].slice(0, 20)); console.log('kẹt:', [...new Set(stuck)].slice(0, 20));
await run('cut.stop'); await run('save.reset');

// Chương Vy từ đầu tới cuối: nói chuyện ra lời khai, ghim lời đó với cuốn ghi âm, căng chỉ thì phải có mốc xong_vy.
// Server thử cổng 8091. Chạy từ thư mục gốc: node scripts/kiem/di_vy.mjs
const run = async l => (await fetch('http://127.0.0.1:8091/api/command', { method: 'POST', body: l })).json();
const marks = async () => JSON.parse((await run('story.marks')).message).marks;
const circled = async doc => { for (const i of [0, 1, 2, 3, 4, 5]) if ((await run(`case.circle ${doc}:${i}`)).ok) return `${doc}:${i}`; return ''; };
let done = '';
for (let attempt = 0; attempt < 8 && !done; attempt++) {
  await run('cut.stop'); await run('talk.end'); await run('save.reset');
  for (const m of ['nhau', 'anh_tho', 'dieu_tra', 'gap_minh', 'xong_minh', 'rinh']) await run('story.mark ' + m);
  for (const d of ['tin_minh', 'ghi_am', 'bai_dang', 'so_xanh']) { await run('case.read ' + d); await circled(d); }
  let r = await run('talk.start vy'), pick = attempt;
  for (let i = 0; i < 150 && r.ok; i++) {
    if (!/^(Chọn|Đưa ra)/.test(r.message)) { r = await run('talk.next'); continue; }
    const n = (r.message.match(/\b\d+[.)]/g) ?? []).length || 3;
    r = await run('talk.choose ' + (1 + pick++ % n)); if (!r.ok) r = await run('talk.choose 1');
  }
  if (!(await marks()).includes('gap_vy')) continue;
  const slips = [0, 1, 2, 3, 4, 5].map(i => 'vy:' + i), notes = [0, 1, 2, 3].map(i => 'ghi_am:' + i);
  for (const a of slips) for (const b of notes) {
    if (done) break;
    const r = await run(`case.link ${a} ${b}`);
    if (r.ok && (await marks()).includes('xong_vy')) done = `${a} + ${b}`;
    if (!r.ok && a === 'vy:0' && b === 'ghi_am:0') { for (const k of [...slips, ...notes]) await run('case.circle ' + k); const again = await run(`case.link ${a} ${b}`); if (again.ok && (await marks()).includes('xong_vy')) done = `${a} + ${b}`; }
  }
}
console.log(done ? 'được  xong_vy: ' + done : 'KHÔNG xong_vy');
await run('save.reset');

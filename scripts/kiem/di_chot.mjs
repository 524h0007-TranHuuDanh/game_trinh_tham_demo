// Thử riêng các chốt cần làm đúng tay (đưa vật chứng, hỏi bằng lời): với mỗi đoạn, ghim sẵn thứ cần đưa rồi thử tới khi có mốc.
// Server thử cổng 8091. Chạy từ thư mục gốc: node scripts/kiem/di_chot.mjs
import fs from 'fs';
const run = async l => (await fetch('http://127.0.0.1:8091/api/command', { method: 'POST', body: l })).json();
const marks = async () => new Set(JSON.parse((await run('story.marks')).message).marks);
const talks = ['vy', 'quan', 'nga', 'duc', 'sau', 'ngan_keo', 'mo_kho'];
for (const id of talks) {
  const doc = JSON.parse(fs.readFileSync(`data/talk/${id}.json`, 'utf8')), goal = doc.mark, keys = new Set(), words = [];
  const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== 'object') return; for (const s of o.show ?? []) for (const k of s.of ?? []) keys.add(k); for (const t of o.ask?.topics ?? []) words.push(t.words[0]); Object.values(o).forEach(walk); };
  walk(doc.lines);
  let got = false, last = '';
  for (let attempt = 0; attempt < 8 && !got; attempt++) {
    await run('cut.stop'); await run('talk.end'); await run('save.reset');
    for (const m of ['nhau', 'anh_tho', 'dieu_tra', 'gap_vy', 'xong_vy', 'xong_nga', 'xong_me', 'doan_ai_viet', 'dung_tro']) await run('story.mark ' + m);
    for (const k of keys) { const [d, n] = k.split(':'); await run('case.read ' + d); for (let i = n ?? 0; i < 6; i++) { const r = await run(`case.circle ${d}:${i}`); if (r.ok || n !== undefined) break; } }
    let r = await run('talk.start ' + id); if (!r.ok) { last = r.message; break; }
    let asked = 0, offer = attempt;
    for (let i = 0; i < 200 && r.ok; i++) {
      const m = r.message;
      if (/^(Chọn|Đưa ra)/.test(m)) { const n = (m.match(/\b\d+[.)]/g) ?? []).length || 6; r = await run('talk.choose ' + (1 + (offer++ % n))); if (!r.ok) r = await run('talk.choose 1'); }
      else if (/^Hỏi gì/.test(m) && asked < words.length) { r = await run('talk.ask ' + words[(asked++ + attempt) % words.length]); if (!r.ok) r = await run('talk.next'); }
      else r = await run('talk.next');
      last = r.message;
    }
    got = goal ? (await marks()).has(goal) : last !== '' && !/Không có đoạn/.test(last); // đoạn dẫn vào phim thì không có mốc riêng
  }
  console.log(got ? 'được ' : 'KHÔNG', id, goal, got ? '' : '| cuối: ' + String(last).slice(0, 120));
}
await run('save.reset');

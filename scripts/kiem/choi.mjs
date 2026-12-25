// Chơi từ đầu tới kết bằng thao tác của người chơi (server thử cổng 8091, -Dpaperstage.save=save_dev).
// Dòng "ÉP <mốc>" là đoạn máy không tự làm được (rình theo, bấm trên web): phải thử tay. node scripts/kiem/choi.mjs
import fs from 'fs'; import path from 'path';
const run = async l => (await fetch('http://localhost:8091/api/command', { method: 'POST', body: l })).json();
const sl = ms => new Promise(r => setTimeout(r, ms));
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const files = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
let seed = 11; const rnd = n => (seed = (seed * 75) % 65537) % n;
const marks = () => { const f = files('data/save_dev').filter(x => x.includes('moc_truyen')).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]; return new Set(f ? J(f).watched : []); };
const caseData = J('data/case/khai.json'), maps = fs.readdirSync('data/room').map(f => f.slice(0, -5)).filter(m => !/^(anh|canh)_/.test(m) && fs.existsSync(`data/maps/${m}.json`));
const log = [], errs = new Map();
const note = (k, m) => errs.set(k, m); const say = t => console.log(t);
async function talking() {
  for (let i = 0; i < 300; i++) {
    let r = await run('talk.next'); if (!r.ok) return i > 0;
    const m = r.message;
    if (/^Đưa ra/.test(m)) { const n = (m.match(/\b\d+[.)]/g) ?? []).length || 2; if (!(await run('talk.choose ' + (1 + rnd(n)))).ok) await run('talk.choose 1'); }
    else if (/^Chọn/.test(m)) { const n = (m.match(/\b\d+[.)]/g) ?? []).length || 3; if (!(await run('talk.choose ' + (1 + rnd(n)))).ok) await run('talk.choose 1'); }
    else if (/^Hỏi gì/.test(m)) await run('talk.next');
  }
  note('talk lặp', 'không dứt'); return true;
}
let choices = null;
async function films() {
  for (let k = 0; k < 40; k++) {
    let s = JSON.parse((await run('cut.state')).message); if (!s.name) return;
    log.push('phim ' + s.name); say('phim ' + s.name); await sl(900);
    await run('cut.seek ' + Math.max(0, s.seconds - 0.2));
    const doc = J(`data/cutscene/${s.name}.json`);
    if (doc.choices) choices = doc.choices; else if (!/_(tha|cung|dui|ho|doi_[ad])$/.test(s.name)) choices = null;
    if (choices) { const c = choices.filter(c => !/_(tha|cung|dui|ho|doi_)/.test(c.next)); await run('cut.pause off'); await sl(400); const r = await run('cut.choose ' + c[rnd(c.length)].id); if (!r.ok) note('choose ' + s.name, r.message); }
    else { await run('cut.pause off'); await sl(900); }
    await talking();
  }
}
const settle = async () => { await sl(250); await talking(); await films(); };
async function paperwork() {
  for (const d of caseData.docs) await run('case.read ' + d.id);
  const show = JSON.parse((await run('case.show')).message);
  for (const s of show.slips ?? []) await run('case.circle ' + s.key);
  const known = marks();
  for (const step of caseData.steps) {
    if (known.has(step.mark)) continue;
    let pinned = [];
    for (const src of step.from) { for (let n = 0; n < 6 && pinned.length < 2; n++) { const r = await run(`case.circle ${src}:${n}`); if (r.ok && /ghim/.test(r.message)) { pinned.push(`${src}:${n}`); break; } } }
    if (pinned.length === 2) await run(`case.link ${pinned[0]} ${pinned[1]}`);
    for (const p of pinned) await run('case.circle ' + p);
    await settle();
  }
  for (const a of caseData.asks) await run(`case.answer ${a.id} ${a.options[0]}`);
  for (const n of caseData.numbers) if (n.talk) { const r = await run('case.dial ' + n.number); await settle(); }
  for (const q of ['thảo đồ khô', 'thầy quân cố vấn', 'quán mưa', 'linh khoa', 'hậu']) await run('case.search ' + q);
}
async function phone() {
  const r = await run('story.state'); let s; try { s = JSON.parse(r.message); } catch { return; }
  for (const m of s.messages ?? s.inbox ?? []) if (!m.replied && (m.replies?.length || m.words)) { if (m.replies?.length) await run(`story.reply ${m.id} ${m.replies[rnd(m.replies.length)].id}`); else await run(`story.type ${m.id} ${m.words.map(w => w[0]).join(' ')}`); }
}
await run('cut.stop'); await run('save.reset'); await sl(1500); await settle();
const used = new Set(); let lastSize = -1, idle = 0;
for (let round = 1; round <= 90; round++) {
  for (const map of maps) {
    const room = J(`data/room/${map}.json`), m = marks();
    const list = Object.entries(room.objects).filter(([id, o]) => (['talk', 'panel', 'say'].includes(o.action) || o.action === 'travel' && o.cutscene) && (!o.after || m.has(o.after)) && !(o.until && m.has(o.until)) && !(o.gone && m.has(o.gone)) && !used.has(map + id + m.size));
    if (!list.length) continue;
    const opened = await run('map.open ' + map); if (!opened.ok) { note('map ' + map, opened.message); continue; }
    await settle();
    for (const [id, o] of list) {
      const key = map + id + marks().size; if (used.has(key)) continue; used.add(key);
      if ((await run('cut.state')).message !== '{}') await films();
      await run('map.open ' + map);
      if (o.stand) await run(`hero.at at=${o.stand[0]},${o.stand[1]},0`);
      const r = await run('room.use ' + id + ' all'); if (!r.ok) { note(map + '/' + id, r.message); continue; }
      if (o.action === 'talk') { let mo = false; for (let i = 0; i < 100 && !(mo = await talking()); i++) await sl(300); if (!mo && !(o.until && marks().has(o.until))) note(map + '/' + id, 'bấm mà không mở lời'); } // Khải còn đi tới nơi
      await sl(500); await settle(); const pn = room.panels?.[id]; if (pn?.mark && (!pn.after || marks().has(pn.after))) { await run('story.mark ' + pn.mark); say('bảng ' + pn.mark); }  say(map + '/' + id + ' | ' + [...marks()].slice(-1));
    }
  }
  await run('map.open phong_khai'); await settle(); await paperwork(); await phone(); await settle();
  const m = marks();
  if (m.has('het')) { say('TỚI KẾT ở vòng ' + round); break; }
  if (m.size === lastSize) idle++; else { idle = 0; say('vòng ' + round + ' mốc ' + m.size + ': ' + [...m].join(' ')); }
  lastSize = m.size; if (idle >= 2) { const next = Object.keys(J('data/story/guide.json').targets).find(k => !marks().has(k)); if (!next) break; say('ÉP ' + next); await run('story.mark ' + next); await settle(); idle = 0; lastSize = -1; }
}
console.log('mốc cuối:', [...marks()].join(' '));
console.log('báo lỗi:', [...errs].slice(0, 25));
console.log('phim đã qua:', [...new Set(log)].join(' '));

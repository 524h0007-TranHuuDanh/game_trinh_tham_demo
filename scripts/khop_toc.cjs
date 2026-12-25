/* Khớp bộ tóc giả (headMesh.hair.wig) với tranh của một nhân vật: node scripts/khop_toc.cjs <mã> [giây khớp chung] [địa chỉ engine]
   Cần headTurn.views[].bare. Kết quả ghi vào engine bằng data.set (xem lại, ưng thì gõ save). Engine phải đang chạy. */
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [id, seconds = '60', url = 'http://localhost:8090/'] = process.argv.slice(2);
if (!id) { console.log('Dùng: node scripts/khop_toc.cjs <mã nhân vật> [giây]'); process.exit(2); }
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'khop-toc-')), port = 9400 + process.pid % 400;
const browser = spawn(edge, ['--headless=new', '--no-first-run', '--disable-extensions', '--remote-debugging-port=' + port, '--user-data-dir=' + dir,
  '--window-size=1400,900', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const end = (code, text) => { console.log(text); browser.kill(); process.exit(code); };
setTimeout(() => end(1, 'Quá 15 phút chưa xong'), 900000);
(async () => {
  let tab;
  for (let i = 0; i < 40 && !tab; i++) { await sleep(500); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const socket = new WebSocket(tab.webSocketDebuggerUrl), waiting = {};
  await new Promise(r => socket.onopen = r);
  let number = 0;
  socket.onmessage = e => { const m = JSON.parse(e.data); if (m.id) waiting[m.id](m.result); };
  const send = (method, params = {}) => new Promise(r => { waiting[++number] = r; socket.send(JSON.stringify({ id: number, method, params })); });
  const run = async expression => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'lỗi trong trang');
    return r.result.value;
  };
  await send('Page.navigate', { url });
  for (let i = 0; i < 120; i++) { await sleep(1000); if (await run('!!(window.app && window.app.frame && window.app.human?.ready)')) break; }
  const result = await run(`(async () => {
    const app = window.app, nap = ms => new Promise(r => setTimeout(r, ms)), ask = line => app.run(line, true), id = ${JSON.stringify(id)};
    const before = (await ask('hero.character')).message, chosen = await ask('hero.character ' + id);
    if (!chosen.ok) throw new Error(chosen.message);
    try {
      app.setMode('ACTOR');
      const head = () => app.human?.painter?.head;
      for (let i = 0; i < 200 && !(head()?.turn && head().skullData); i++) await nap(500);
      await nap(3000);
      const sheet = JSON.parse((await ask('data.get characters/' + id)).message), wig = sheet.headMesh.hair.wig;
      const { fitWig } = await import('/js/human/wig_fit.js');
      const done = await fitWig(head().skullData, head().turn.map(v => v.full), wig, wig.locks, { common: ${Number(seconds) * 1000} });
      for (const part of ['locks', 'turns']) {
        const r = await ask('data.set characters/' + id + ' headMesh.hair.wig.' + part + ' ' + JSON.stringify(done[part]));
        if (!r.ok) throw new Error(r.message);
      }
      return JSON.stringify(done.score);
    } finally { await ask('hero.character ' + (before || 'none')); }
  })()`);
  end(0, 'Độ khớp tóc từng góc: ' + result);
})().catch(e => end(1, e.message));

/* So góc từ dòng lệnh: node scripts/so_goc.cjs <mã nhân vật> [địa chỉ engine]
   Mở Edge ẩn, gọi đúng hàm của nút "So góc" trên web, ảnh ra ở data/sprites/so_goc/<mã>.png. Engine phải đang chạy. */
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [id, url = 'http://localhost:8090/'] = process.argv.slice(2);
if (!id) { console.log('Dùng: node scripts/so_goc.cjs <mã nhân vật>'); process.exit(2); }
const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'so-goc-')), port = 9400 + process.pid % 400;
const browser = spawn(edge, ['--headless=new', '--no-first-run', '--disable-extensions', '--remote-debugging-port=' + port, '--user-data-dir=' + dir,
  '--window-size=1400,900', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const end = (code, text) => { console.log(text); browser.kill(); process.exit(code); };
setTimeout(() => end(1, 'Quá 5 phút chưa xong'), 300000);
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
  const saved = await run(`import('/js/compare.js').then(m => m.compareAngles(window.app, ${JSON.stringify(id)}))`);
  end(0, 'Đã lưu data/sprites/' + saved);
})().catch(e => end(1, e.message));

import { button, make } from '../studio/dom.js';
import { run } from './core.js';
import { H, Stick, W } from './stick.js';
import { Gun } from './gun.js';
import { livePanel } from './live.js';
import { browser } from './browser.js';
import { detective } from './detective.js';
import { chat, social } from './social.js';
import { icon } from '../icons.js';

const KINDS = { stick: Stick, gun: Gun };

/**
 * Màn hình nền máy tính: biểu tượng, cửa sổ kéo được, thanh dưới có giờ game, ô hình nhỏ chiếu nhân vật đang ngồi máy.
 * first: mã trò mở sẵn (lệnh game.open).
 */
export function desktop(room, { apps = [] }, first) {
  const area = make('div', { className: 'pc-area' }), tasks = make('div', { className: 'pc-tasks' }), clock = make('time');
  const cam = make('canvas', { className: 'pc-cam', width: 220, height: 160, title: 'Khải' });
  const windows = new Map();
  const ratios = Object.fromEntries(apps.filter(a => a.game).map(a => [a.id, true]));
  let front = null, alive = true, offset = 0;

  const raise = win => {
    front?.node.classList.remove('front');
    front?.blur?.();
    front = win;
    win?.node.classList.add('front');
    if (win) area.append(win.node);
  };
  const shut = id => {
    const win = windows.get(id);
    if (!win) return false;
    win.stop?.();
    win.node.remove();
    win.tab.remove();
    windows.delete(id);
    if (front === win) { front = null; raise([...windows.values()].at(-1)); }
    return true;
  };

  /** Một cửa sổ: kéo bằng thanh tiêu đề, ⛶ phóng to, ✕ đóng. */
  const open = (id, title, fill) => {
    if (windows.has(id)) return raise(windows.get(id));
    const body = make('div', { className: 'pc-body' });
    const head = make('header', {}, make('b', { textContent: title }),
      button('⛶', () => node.classList.toggle('full'), 'Phóng to, thu nhỏ'), button('✕', () => shut(id), 'Đóng cửa sổ'));
    const node = make('section', { className: 'pc-win' }, head, body);
    if (id in ratios) node.classList.add('game');
    const win = { node, tab: button(title, () => raise(windows.get(id))) };
    offset = (offset + 18) % 72;
    Object.assign(node.style, { left: 96 + offset + 'px', top: 6 + offset / 3 + 'px' });
    node.addEventListener('pointerdown', () => { if (front !== win) raise(win); }, true);
    head.onpointerdown = e => {
      if (e.target.tagName === 'BUTTON' || node.classList.contains('full')) return;
      const x = e.clientX - node.offsetLeft, y = e.clientY - node.offsetTop;
      head.setPointerCapture(e.pointerId);
      head.onpointermove = m => Object.assign(node.style, {
        left: Math.max(60 - node.offsetWidth, Math.min(area.clientWidth - 60, m.clientX - x)) + 'px',
        top: Math.max(0, Math.min(area.clientHeight - 32, m.clientY - y)) + 'px',
      });
      head.onpointerup = () => { head.onpointermove = null; };
    };
    windows.set(id, win);
    tasks.append(win.tab);
    Object.assign(win, fill(body));
    raise(win);
  };

  // cột lên sóng đứng riêng bên phải, không tranh phím với trò đang chơi
  let live = null;
  const goLive = () => {
    if (live) return;
    live = livePanel(room, cam);
    desk.append(live.node);
    desk.classList.add('live');
  };

  const launch = id => {
    const app = apps.find(a => a.game === id || a.id === id);
    if (!app) return;
    if (app.live) goLive();
    else if (app.game) open(app.id, app.name, body => game(room, app.game, body));
    else if (app.id === 'chat') open(app.id, app.name, body => chat(body, room));
    else if (app.id === 'social') open(app.id, app.name, body => social(body, room.app));
    else if (app.id === 'tham_tu') open(app.id, app.name, body => detective(body, room.app));
    else if (app.id === 'web') open(app.id, app.name, body => browser(body, room.app));
    else open(app.id, app.name, body => { body.append(make('p', { className: 'muted', textContent: `${app.name}: sẽ mở ở các phần sau của cốt truyện.` })); });
  };
  const icons = make('nav', { className: 'pc-icons' }, ...apps.map(a => button('', () => {
    if (a.game) room.run(`game.open ${a.game}`); // engine cho Khải đổi tay sang bàn phím hay chuột rồi mới mở
    else launch(a.id);
  }, a.name)));
  [...icons.children].forEach((b, i) => b.append(icon(apps[i].icon), make('small', { textContent: apps[i].name })));

  const release = e => front?.key?.(e.code, false);
  const blur = () => front?.blur?.();
  addEventListener('keyup', release, true);
  addEventListener('blur', blur);

  // giờ game trên thanh dưới, và ô hình nhỏ cắt giữa khung cảnh phòng
  let beat = 0;
  const tick = () => {
    if (!alive) return;
    requestAnimationFrame(tick);
    if (++beat % 4) return;
    const stream = room.app.frame?.stream;
    if (stream?.phase === 'live') goLive();
    live?.update(stream);
    const time = room.app.frame?.life?.time ?? '';
    if (clock.textContent !== time) clock.textContent = time;
    room.app.grab ??= view => {
      const h = view.height * 0.62, w = h * cam.width / cam.height;
      cam.getContext('2d').drawImage(view, (view.width - w) / 2, (view.height - h) / 2, w, h, 0, 0, cam.width, cam.height);
    };
  };
  requestAnimationFrame(tick);

  const desk = make('div', { className: 'pc-desk' }, icons, area, cam);
  const node = make('div', { className: 'pc' }, desk, make('footer', {}, tasks, clock));
  if (first) queueMicrotask(() => launch(first));

  return {
    title: 'Máy tính của Khải', kind: 'computer', body: node, launch,
    keys: code => front?.key?.(code, true),
    escape: () => front ? shut([...windows].find(([, w]) => w === front)[0]) : false,
    dispose: () => {
      alive = false;
      for (const id of [...windows.keys()]) shut(id);
      removeEventListener('keyup', release, true);
      removeEventListener('blur', blur);
    },
  };
}

/** Cửa sổ một trò chơi: tải luật từ data/games, chạy vòng lặp, nối phím, chuột, nút chạm; báo diễn biến về engine. */
function game(room, id, body) {
  const canvas = make('canvas', { className: 'pc-game', width: W, height: H });
  const help = make('p', { className: 'muted' }), pads = make('div', { className: 'pc-pads' });
  body.append(canvas, pads, help);
  let play = null, keys = {}, stop = null, closed = false;
  const last = {};
  room.app.run(`data.get games/${id}`, true).then(result => {
    if (closed || !result?.ok) return;
    const data = JSON.parse(result.message);
    keys = data.keys ?? {};
    help.textContent = data.help ?? '';
    play = new KINDS[data.kind](data, (kind, score) => {
      const live = room.app.frame?.stream?.phase === 'live'; // đang phát thì chat và thử thách cần đủ mọi diễn biến
      if (!live && !data.reactions?.[kind] && kind !== 'win' && kind !== 'lose') return;
      const now = performance.now();
      const counted = live && (kind === 'kill' || kind === 'perfect'); // thử thách đếm từng lần
      if (!counted && score === undefined && now - (last[kind] ?? 0) < 900) return; // việc dồn dập thì báo thưa thôi
      last[kind] = now;
      room.run(`game.event ${id} ${kind}${score === undefined ? '' : ' ' + score}`);
    }, Math.floor(Math.random() * 1e6) + 1);
    pads.append(...(data.touch ?? []).map(([action, label]) => {
      const pad = button(label, () => {});
      pad.onpointerdown = e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); play.input.down(action); };
      pad.onpointerup = pad.onpointercancel = () => play.input.up(action);
      return pad;
    }));
    const g = canvas.getContext('2d');
    // cửa sổ nằm phía sau thì trò đứng yên, để boss không đánh lúc không ai cầm phím
    const front = () => body.parentElement.classList.contains('front');
    stop = run({ step: () => front() && play.step() }, () => play.draw(g));
    canvas.game = play; // để soi khi kiểm thử
  });
  const aim = e => {
    const box = canvas.getBoundingClientRect(), k = Math.min(box.width / W, box.height / H); // hình giữ tỉ lệ, chừa viền
    return [(e.clientX - box.left - (box.width - W * k) / 2) / k, (e.clientY - box.top - (box.height - H * k) / 2) / k];
  };
  canvas.onpointermove = e => { if (play) play.input.aim = aim(e); };
  canvas.onpointerdown = e => {
    if (!play || e.button !== 0) return;
    const [x, y] = play.input.aim = aim(e);
    canvas.setPointerCapture(e.pointerId);
    const card = play.cards?.().findIndex(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
    if (card >= 0) return play.pick(card);
    if (play.over) return play.input.down('again');
    play.input.down(play.data.kind === 'gun' ? 'fire' : 'attack');
  };
  canvas.onpointerup = canvas.onpointercancel = () => { for (const a of ['fire', 'attack', 'again']) play?.input.up(a); };
  return {
    key: (code, down) => { if (play && keys[code]) play.input[down ? 'down' : 'up'](keys[code]); },
    blur: () => play?.input.release(),
    stop: () => {
      closed = true;
      stop?.();
    },
  };
}

import { command } from './api.js';
import { Wayfinding } from './wayfinding.js';
import { project } from './camera.js';
import { applyLook, colour } from './look.js';
import { button, make } from './studio/dom.js';
import { panelBody } from './room_panels.js';
import { titleScreen } from './title.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id);
/* Món trên tay nhỏ mấy cũng bấm trúng được trong chừng này điểm ảnh. */
const FINGER = 26;
/* Đèn bật giữa ban ngày: kênh nào sáng hơn thì lấy. */
const brighter = (a, b) => [16, 8, 0].reduce((out, s) => out | Math.max(a >> s & 255, b >> s & 255) << s, 0);

/**
 * Chơi trong phòng: máy quay khóa một hướng và đưa đẩy nhẹ theo chuột, bấm đồ vật hay sàn nhà, gợi ý phím E,
 * túi đồ, khói thuốc và các màn hình nổi. Engine quyết định mọi việc; ở đây chỉ hiện và gửi lệnh.
 */
export class RoomView {
  constructor(app) {
    this.app = app;
    this.data = null;
    this.state = null;
    this.key = '';
    this.mouse = [0, 0];
    this.sway = [0, 0];
    this.open = null;       // {type, id} của màn hình đang nổi
    this.panelSeen = null;
    this.noteSeen = null;
    this.puffs = [];
    this.hover = '';
    this.hud = make('div', { id: 'room-hud', hidden: true });
    this.smoke = make('canvas', { id: 'room-smoke' });
    this.tag = make('div', { id: 'room-tag', hidden: true });
    this.prompt = make('div', { id: 'room-prompt', hidden: true });
    this.toast = make('div', { id: 'room-toast', hidden: true });
    this.slots = make('div', { id: 'room-slots' });
    this.time = make('div', { id: 'room-time', hidden: true });
    this.needs = make('div', { id: 'room-needs', hidden: true });
    this.news = button('', () => this.useItem('dien_thoai'));
    this.news.id = 'room-news';
    this.news.hidden = true;
    this.screen = make('div', { id: 'room-panel', hidden: true });
    this.curtain = make('div', { id: 'room-fade' });
    this.air = button('', () => this.run('stream.open'));
    this.air.id = 'room-live';
    this.air.hidden = true;
    this.hud.append(this.smoke, this.tag, this.prompt, this.toast, this.slots, this.time, this.needs, this.news, this.air, this.screen);
    this.way = new Wayfinding(this.hud, line => { this.wake(); this.run(line); });
    this.hud.prepend(this.curtain);
    $('stage').append(this.hud);
    app.canvas.addEventListener('pointermove', e => this.move(e));
    app.canvas.addEventListener('pointerdown', e => this.click(e));
    addEventListener('keydown', e => this.press(e), true);
  }

  /** Đang chơi trong một căn phòng. */
  get active() { return !!this.state && this.app.mode === 'PLAY' && !this.app.frame?.cutscene; }

  /** Mỗi khung hình từ engine: thêm đèn của phòng, mở màn hình hay lời nhắc mới. */
  receive(frame) {
    const state = this.state = frame.room;
    if (state && this.key !== state.id + ':' + frame.doc) { this.load(state.id, frame.doc); this.studio = null; }
    this.hud.hidden = !this.active;
    // Sang màn hình Nhân vật thì phòng nhả nhân vật ra; quay lại thì chơi tiếp. Chỉ báo một lần lúc đổi màn hình:
    // mở hai cửa sổ ở hai màn hình khác nhau mà cứ báo mãi thì hai bên giành nhau, nhân vật bị giật qua lại.
    const studio = this.app.mode === 'ACTOR';
    if (state && this.studio !== studio) {
      this.studio = studio;
      if (state.paused !== studio) this.run(`room.pause ${studio ? 'on' : 'off'}`);
    }
    if (!state || !this.data) return;
    const on = new Set(state.on);
    const sky = frame.life?.light;
    for (const light of this.data.lights ?? []) {
      const when = light.when ?? '';
      // đèn "sun" là ánh sáng lọt qua cửa sổ: màu và độ mạnh đi theo giờ; rèm kín thì chỉ còn chút hắt vào
      const day = light.sun && sky;
      if (!day && when && (when.startsWith('!') ? on.has(when.slice(1)) : !on.has(when))) continue;
      frame.lights.push([...light.at, ...colour(day ? sky.sun : light.color), light.radius, light.power * (day ? sky.power * (light.daytime ? sky.sky : 1) : 1), light.flicker ?? 0, light.halo ?? 1]);
    }
    // Phòng có thể chỉnh tông của map: màu nền, nguồn sáng qua cửa sổ, độ nét của bóng, nét mực.
    applyLook(frame, this.data.look, this.active);
    if (this.active && sky && this.data.daylight) this.daytime(frame, sky);
    for (const [id, ambient] of Object.entries(this.data.ambient ?? {})) {
      if (on.has(id)) frame.theme.ambient = brighter(frame.theme.ambient, parseInt(ambient.slice(1), 16));
    }
    const panel = state.panel?.number ?? 0, note = state.note?.number ?? 0;
    // Yêu cầu có từ trước khi trang mở thì bỏ qua.
    if (this.panelSeen !== null && panel > this.panelSeen) {
      if (state.panel.type === 'computer' && this.open?.type === 'computer') this.launch?.(state.panel.id); // máy đang bật: chỉ mở thêm cửa sổ
      else this.show(state.panel.type, state.panel.id);
    }
    if (this.noteSeen !== null && note > this.noteSeen) this.say(state.note.text);
    this.panelSeen = panel;
    this.noteSeen = note;
    this.drawPrompt();
    const life = this.active && frame.life;
    // tới giờ thì nhắc lên sóng; đang phát mà gập máy thì báo vẫn đang live
    const stream = this.app.frame?.stream, air = stream?.phase === 'live' ? `● LIVE · ${stream.viewers} đang xem` : stream?.due ? '● Tới giờ lên sóng' : '';
    this.air.hidden = !air || this.open?.type === 'computer';
    if (this.air.textContent !== air) this.air.textContent = air;
    this.time.hidden = !life;
    this.drawLife(life, frame.story?.unread);
    if (this.active && life && !this.greeted) {
      this.greeted = true;
      titleScreen(life);
    }
  }

  /** Giờ, ví, việc đang làm ở góc phải; các chỉ số là mấy vạch mảnh ở góc trái; tin mới thì nhắc nhẹ. */
  drawLife(life, unread) {
    this.time.hidden = this.needs.hidden = !life;
    this.news.hidden = !life || !unread || !!this.open;
    if (!life) return;
    const clock = [life.time, `Ngày ${life.day} · ${life.wallet}k`, [life.doing, life.order].filter(Boolean).join(' · ')];
    const needs = life.needs ?? [], key = JSON.stringify([clock, needs, unread]);
    if (key === this.lifeSeen) return;
    this.lifeSeen = key;
    this.time.replaceChildren(...['b', 'span', 'i'].map((tag, i) => make(tag, { textContent: clock[i] })));
    this.needs.replaceChildren(...needs.map(n => {
      const bar = make('i');
      bar.style.setProperty('--value', n.value / 100);
      return make('p', { className: n.value < 25 ? 'low' : '' }, make('span', { textContent: n.name }), bar);
    }));
    this.news.textContent = `${unread} tin nhắn mới`;
  }

  /** Ánh sáng chung, trời ngoài cửa và mặt đồng hồ theo giờ trong game. */
  daytime(frame, sky) {
    frame.theme.ambient = parseInt(sky.ambient.slice(1), 16);
    frame.outside = { beyond: this.data.daylight.beyond, orb: sky.orb, size: sky.size, sky: sky.sky,
      top: parseInt(sky.top.slice(1), 16), low: parseInt(sky.low.slice(1), 16), glow: parseInt(sky.glow.slice(1), 16) };
    const clock = this.data.clock;
    if (clock) frame.clock = { at: clock.at, size: clock.size, color: colour(clock.color), digits: [...frame.life.time.replace(':', '')].map(Number) };
  }

  async load(id, revision) {
    this.key = id + ':' + revision;
    const result = await command(`data.get room/${id}`);
    if (!result.ok || this.key !== id + ':' + revision) return;
    this.data = JSON.parse(result.message);
    this.slots.replaceChildren(...Object.entries(this.data.items ?? {}).map(([item, info], i) => {
      const slot = button('', () => this.useItem(item), `${info.name} (phím ${i + 1})`);
      slot.append(icon(info.icon), make('small', { textContent: String(i + 1) }));
      return slot;
    }), button('', () => this.show('bag', 'bag'), 'Túi đồ (E khi không đứng kề đồ vật, hoặc I)'));
    this.slots.lastChild.append(icon('bag'));
  }

  run(line) { return this.app.run(line, true); }

  /** Trời theo mạch truyện (mục "weather" của data/room): lấy mục cuối cùng mà mốc "after" đã qua. */
  weather(frame) {
    const list = this.active && this.data?.weather;
    return list && list.findLast(w => !w.after || frame.marks?.includes(w.after))?.look;
  }

  useItem(item) {
    this.close();
    return this.run(`room.item ${item}`);
  }

  say(text) {
    this.toast.textContent = text;
    this.toast.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toast.hidden = true; }, 2600);
  }

  drawPrompt() {
    const { state, data } = this, focus = data.objects?.[state.focus];
    const text = this.open ? '' : state.posed ? `E · túi đồ     WASD hoặc Space · ${this.data?.objects?.[state.posed]?.rise ?? 'đứng dậy'}`
      : state.step ? `E · ${state.step}     F · Khải tự làm hết — ${focus?.name}`
      : focus ? `E · ${focus.verb ?? 'Dùng'} — ${focus.name}` : '';
    this.prompt.textContent = text;
    this.prompt.hidden = !text;
  }

  press(e) {
    const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
    if (!this.active || !this.data || (typing && !(this.open && e.code === 'Escape')) || e.ctrlKey || e.metaKey) return;
    this.wake();
    const take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.open) {
      take();
      if (e.repeat) return;
      if (e.code === 'Escape' && this.escapePanel?.()) return;
      if (e.code === 'Escape' || e.code === 'KeyI' && this.open.type !== 'computer') this.close();
      else this.keyInPanel?.(e.code);
      return;
    }
    if (e.repeat) return;
    const item = /^Digit([1-9])$/.exec(e.code), items = Object.keys(this.data.items ?? {});
    if (e.code === 'KeyG') {
      this.run(`guide ${this.app.frame?.guide?.on === false ? 'on' : 'off'}`);
    } else if (e.code === 'KeyE') {
      take();
      if (this.state.focus) this.run(`room.use ${this.state.focus}`);
      else this.show('bag', 'bag');
    } else if (e.code === 'KeyF' && this.state.step) {
      take();
      this.run(`room.use ${this.state.focus} all`);
    } else if (e.code === 'KeyI') {
      take();
      this.show('bag', 'bag');
    } else if (e.code === 'Space' && this.state.posed) {
      take();
      this.run('room.stand');
    } else if (item && items[item[1] - 1]) {
      take();
      this.useItem(items[item[1] - 1]);
    }
  }

  show(type, id) {
    this.open = { type, id };
    this.dispose();
    this.app.keys.clear();
    const { title, body, keys, kind, hint, launch, escape, dispose } = panelBody(this, type, id);
    Object.assign(this, { keyInPanel: keys, launch, escapePanel: escape, disposePanel: dispose });
    // không hộp thoại, không viền: chỉ có đúng món đồ, chữ gợi ý để trần ngay bên dưới
    const thing = make('div', { className: `thing thing-${kind ?? type}` }, body);
    thing.setAttribute('role', 'dialog');
    thing.setAttribute('aria-label', title);
    this.screen.replaceChildren(thing, button([hint, 'Esc · cất đi'].filter(Boolean).join('     '), () => this.close()));
    this.screen.lastChild.className = 'thing-hint';
    this.screen.onpointerdown = e => { if (e.target === this.screen) this.close(); };
    this.screen.hidden = false;
    this.tag.hidden = true;
    this.drawPrompt();
  }

  close() {
    if (!this.open) return;
    if (this.open.type !== 'bag') this.run('room.done');
    this.dispose();
    this.open = null;
    this.screen.hidden = true;
    this.screen.replaceChildren();
    this.app.canvas.focus();
  }

  /** Màn hình đang nổi dọn phần của nó (vòng lặp trò chơi, phím đang nghe). */
  dispose() {
    this.disposePanel?.();
    this.disposePanel = this.launch = this.escapePanel = this.keyInPanel = null;
  }

  /** Con trỏ có đang ở trên món trong tay nhân vật không. Món cầm trên tay được ưu tiên hơn mọi thứ phía sau nó. */
  overHeld(view, at, box) {
    const held = this.state.holding, centre = held && project(view, held.at), edge = held && project(view, [held.at[0], held.at[1], held.at[2] + held.radius]);
    if (!centre || !edge) return false;
    const far = (a, b) => Math.hypot((a[0] - b[0]) * box.width / 2, (a[1] - b[1]) * box.height / 2);
    return far(centre, at) < Math.max(FINGER, far(centre, edge) * 1.15);
  }

  /** Đồ vật dưới con trỏ: chiếu tám góc khối bao lên màn hình, trùng nhiều thì lấy khối nhỏ nhất. */
  pick(e) {
    const box = this.app.canvas.getBoundingClientRect();
    const at = [(e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2];
    const view = this.app.camera.matrix();
    if (this.overHeld(view, at, box)) return { held: this.state.holding.id, at, x: e.clientX - box.left, y: e.clientY - box.top };
    let best = null, area = Infinity;
    for (const [id, o] of Object.entries(this.data.objects ?? {})) {
      if ((o.zone ?? this.state.home) !== this.state.zone) continue; // đồ ở khu khác trong nhà
      if (o.when && !this.state.on.includes(o.when) || o.unless && this.state.on.includes(o.unless)) continue;
      if (o.needs && o.needs === this.state.right) continue; // đang ở trên tay chứ không còn nằm đó
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(i => project(view, [o.at[0] + (i & 1 ? 0.5 : -0.5) * o.size[0],
        o.at[1] + (i & 2 ? 0.5 : -0.5) * o.size[1], o.at[2] + (i & 4 ? 1 : 0) * o.size[2]])).filter(Boolean);
      const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      if (at[0] < x0 || at[0] > x1 || at[1] < y0 || at[1] > y1 || (x1 - x0) * (y1 - y0) >= area) continue;
      area = (x1 - x0) * (y1 - y0);
      best = id;
    }
    return { id: best, at, x: e.clientX - box.left, y: e.clientY - box.top };
  }

  move(e) {
    const box = this.app.canvas.getBoundingClientRect();
    this.mouse = [(e.clientX - box.left) / box.width * 2 - 1, (e.clientY - box.top) / box.height * 2 - 1];
    if (!this.active || !this.data || this.open) {
      this.tag.hidden = true;
      this.app.canvas.style.cursor = '';
      return;
    }
    const { id, held, x, y } = this.pick(e), o = held ? this.data.things[held] : id && this.data.objects[id];
    this.app.canvas.style.cursor = o ? 'pointer' : '';
    this.tag.hidden = !o;
    if (!o) return;
    this.tag.textContent = o.requires && !this.state.posed ? `${o.name} · ngồi vào ghế đã` : o.name;
    Object.assign(this.tag.style, { left: x + 14 + 'px', top: y + 12 + 'px' });
  }

  click(e) {
    if (!this.active || !this.data || e.button !== 0) return;
    this.wake();
    const { id, held, at } = this.pick(e);
    if (held) return this.run('room.touch');
    if (id) return this.run(`room.use ${id}`);
    const floor = this.app.camera.planePoint(at[0], at[1], 0);
    if (floor) this.run(`room.go ${floor[0].toFixed(2)},${floor[1].toFixed(2)}`);
  }

  /** Cửa sổ khác đang ở màn hình Nhân vật làm phòng nghỉ; người chơi động tay ở đây thì phòng chạy tiếp. */
  wake() { if (this.state.paused) this.run('room.pause off'); }

  /** Máy quay khóa một hướng; rê chuột thì nghiêng vài độ, ngừng thì về giữa. */
  frame(hero, seconds) {
    // đang dùng máy thì máy quay ghé sát, để ô hình nhỏ trên màn hình thấy được mặt
    let shot = this.open?.type === 'computer' ? { ...this.data?.camera, follow: 0, sway: 0, ...this.data?.panels?.computer?.camera } : this.data?.camera;
    if (shot && this.state?.camera) shot = { ...shot, ...this.state.camera }; // khu khác trong nhà có góc máy riêng
    // qua cửa: tối một nhịp rồi máy đặt thẳng vào khu mới, không lia xuyên tường
    const moved = this.state?.zone !== this.zone;
    if (moved) {
      if (this.zone !== undefined) this.curtain.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], 600);
      this.zone = this.state?.zone;
    }
    const play = this.app.camera.play;
    if (!this.active || !shot?.target) {
      play.fov = undefined;
      return false;
    }
    const k = 1 - Math.exp(-seconds * 4), rad = Math.PI / 180;
    const goal = this.open ? [0, 0] : this.mouse.map(v => Math.max(-1, Math.min(1, v)));
    this.sway = this.sway.map((v, i) => v + (goal[i] - v) * k);
    const focus = shot.target.map((v, i) => i < 2 ? v + (hero[i] - v) * shot.follow : v);
    Object.assign(play, {
      yaw: (shot.yaw + this.sway[0] * shot.sway) * rad, pitch: (shot.pitch + this.sway[1] * shot.sway * 0.5) * rad,
      distance: shot.distance, fov: shot.fov && this.fit(shot.fov * rad), focus: play.focus.map((v, i) => moved ? focus[i] : v + (focus[i] - v) * k),
    });
    return true;
  }

  /** Góc mở ghi cho khung 16:9; khung hẹp hơn thì mở thêm để hai bên phòng không bị cắt. */
  fit(fov) { return 2 * Math.atan(Math.tan(fov / 2) * Math.max(1, 16 / 9 / this.app.camera.aspect)); }

  /** Hồ sơ các món đang nằm trong tay nhân vật: { right, left }. */
  held() {
    const things = this.active && this.data?.things;
    return things ? { right: things[this.state.right], left: things[this.state.left] } : {};
  }

  /** Nhân vật chính: đang đứng hay đã tì vào ghế, giường tới đâu là do engine báo từng nhịp, nên góc vẽ chuyển liền mạch. */
  person(entry) {
    if (this.active && this.body) {
      const [settle, pull, raised] = this.body;
      // Đứng thì so trước sau với đồ đạc theo đúng chiều cao từng phần thân; nằm thì không đổ bóng đứng.
      Object.assign(entry, { pull, lean: Math.tan(this.app.camera.state.pitch) * (1 - settle), lying: raised > 0.12 });
      entry.feet = [entry.feet[0], entry.feet[1], entry.feet[2] - raised];
    }
    return this.lit(entry);
  }

  /** bystander: người của đám đông, chỗ chưa khám phá thì sương che cả họ; so trước sau với đồ đạc như người chơi. */
  lit(entry, bystander = false) {
    if (bystander) Object.assign(entry, { veiled: true, lean: Math.tan(this.app.camera.state.pitch) });
    const look = this.active ? this.data?.look : this.app.frame?.backdrop?.look, share = look?.person;
    if (share !== undefined) entry.light = { ...entry.light, share, form: look.form ?? 1, tint: look.tint && colour(look.tint) };
    return entry;
  }

  /** Khói từ đầu điếu thuốc và từ gạt tàn, vẽ phẳng đè lên cảnh. */
  draw(seconds) {
    const canvas = this.smoke, w = canvas.clientWidth, h = canvas.clientHeight, ctx = canvas.getContext('2d');
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    ctx.clearRect(0, 0, w, h);
    const view = this.app.camera.matrix(), guide = this.active ? this.app.frame?.guide : null;
    this.way.draw(view, guide, seconds, guide?.path[0] ?? this.app.frame?.actors?.[0]?.m.slice(9, 12), !!this.open || !!this.app.frame?.talk);
    if (!this.active) return;
    const screen = p => { const q = project(view, p); return q && [(q[0] + 1) * w / 2, (1 - q[1]) * h / 2]; };
    const sources = [this.state.smoke, this.state.ash && this.data?.ashtray].filter(Boolean);
    for (const source of sources) if (Math.random() < seconds * 9) this.puffs.push({ at: [...source], age: 0, drift: Math.random() - 0.5, faint: 1 });
    // hơi nóng trên miệng ly: mảnh và nhạt hơn khói thuốc
    for (const source of this.state.steam ?? []) if (Math.random() < seconds * 3.5) this.puffs.push({ at: [...source], age: 0, drift: Math.random() - 0.5, faint: 0.45 });
    this.puffs = this.puffs.filter(p => (p.age += seconds) < 3.2);
    for (const p of this.puffs) {
      p.at[2] += seconds * 0.17;
      p.at[1] += (p.drift * 0.06 + Math.sin(p.age * 3 + p.drift * 9) * 0.035) * seconds;
      const at = screen(p.at);
      if (!at) continue;
      ctx.fillStyle = `rgba(205, 200, 215, ${0.16 * p.faint * Math.sin(Math.PI * p.age / 3.2)})`;
      ctx.beginPath();
      ctx.arc(at[0], at[1], (2 + p.age * 5) * (0.4 + 0.6 * p.faint), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

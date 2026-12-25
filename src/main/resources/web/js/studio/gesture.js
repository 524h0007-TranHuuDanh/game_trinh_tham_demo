import { command, latestOnly } from '../api.js';
import { project } from '../camera.js';

/* Bàn dựng cử chỉ: nắm kéo ngay trên người 3D (khớp giữa tự gập), bấm khớp thì hiện vòng xoay từng độ,
   khung chốt trên thanh thời gian. Mọi thao tác chỉ là các lệnh gesture.*, engine lo phần còn lại. */
const NS = 'http://www.w3.org/2000/svg';
const BONES = [['hips', 'chest'], ['chest', 'head'], ['chest', 'shoulder_r'], ['shoulder_r', 'elbow_r'], ['elbow_r', 'hand_r'], ['chest', 'shoulder_l'], ['shoulder_l', 'elbow_l'],
  ['elbow_l', 'hand_l'], ['hips', 'hip_r'], ['hip_r', 'knee_r'], ['knee_r', 'foot_r'], ['hips', 'hip_l'], ['hip_l', 'knee_l'], ['knee_l', 'foot_l']];
const GRIPS = ['hand_r', 'hand_l', 'foot_r', 'foot_l'], POLES = { knee_r: ['hip_r', 'foot_r'], knee_l: ['hip_l', 'foot_l'], elbow_r: ['shoulder_r', 'hand_r'], elbow_l: ['shoulder_l', 'hand_l'] };
const NAMES = { hips: 'Hông', chest: 'Ngực', head: 'Đầu', hand: 'Bàn tay', foot: 'Bàn chân', shoulder: 'Vai', elbow: 'Khuỷu', hip: 'Háng', knee: 'Gối', ankle: 'Cổ chân' };
const AXES = { x: ['#ff6b5e', [0, 1, 0], [0, 0, 1]], y: ['#7ad07a', [0, 0, 1], [1, 0, 0]], z: ['#5aa2ff', [1, 0, 0], [0, 1, 0]] };
const POLE = 32, RING = 17;
const SPOTS = { '': 'tự do', CHIN: 'cằm', MOUTH: 'miệng', EYES: 'mắt', EAR: 'tai', NAPE: 'gáy', BACK_HEAD: 'sau đầu', HEART: 'ngực', HIP: 'hông', BELLY: 'bụng', KNEE: 'gối', POCKET: 'túi quần' };
const called = id => { const [part, side] = id.split('_'); return NAMES[part] + (side ? side === 'r' ? ' phải' : ' trái' : ''); };
const el = (tag, attrs, parent) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
};

export class GestureStudio {
  constructor(app) {
    this.app = app;
    this.state = null;
    this.joint = ''; // khớp đang hiện vòng xoay
    this.send = latestOnly(line => command(line));
    this.svg = el('svg', { id: 'gesture-rig' });
    app.canvas.parentElement.append(this.svg);
    this.svg.addEventListener('pointerdown', e => this.down(e));
    this.svg.addEventListener('pointermove', e => this.move(e));
    for (const end of ['pointerup', 'pointercancel']) this.svg.addEventListener(end, () => this.up());
    this.build();
  }

  build() {
    const box = this.box = document.createElement('section');
    box.id = 'gesture-panel';
    box.innerHTML = `<div class="row"><input name="name" list="gesture-names" placeholder="Tên cử chỉ"><datalist id="gesture-names"></datalist><button name="open">Mở</button><button name="save">Ghi chung</button><button name="close">Đóng</button></div>
      <div name="work"><div class="row"><button name="play">Chạy thử</button><button name="undo">Lùi</button><label>Dài <input name="seconds" type="number" min="0.2" max="60" step="0.1"> giây</label><label><input name="loop" type="checkbox"> lặp lại</label></div>
      <div name="line" class="line"><i name="head"></i></div>
      <div class="row"><button name="add">Chốt khung ở vạch</button><button name="drop">Bỏ khung</button></div>
      <div class="grid"><label>Nắm tay phải <input name="gripRight" type="range" min="0" max="1" step="0.02"></label><label>Nắm tay trái <input name="gripLeft" type="range" min="0" max="1" step="0.02"></label>
      <label>Tay phải chạm <select name="hand_r"></select></label><label>Tay trái chạm <select name="hand_l"></select></label></div></div>
      <small name="note">Gõ tên rồi bấm Mở. Tên có sẵn thì sửa tiếp, tên lạ thì dựng mới.</small>`;
    this.$ = Object.fromEntries([...box.querySelectorAll('[name]')].map(node => [node.getAttribute('name'), node]));
    const { $ } = this, press = (name, line) => { $[name].onclick = () => this.run(line()); };
    press('open', () => `gesture.open "${$.name.value.trim() || 'Cử chỉ mới'}"`);
    press('save', () => 'gesture.save');
    press('close', () => 'gesture.close');
    press('play', () => 'gesture.play');
    press('undo', () => 'gesture.undo');
    press('add', () => `gesture.key add ${this.mark ?? 0.5}`);
    press('drop', () => 'gesture.key drop');
    $.seconds.onchange = $.loop.onchange = () => this.run(`gesture.time ${$.seconds.value} loop=${$.loop.checked ? 'yes' : 'no'}`);
    for (const key of ['gripRight', 'gripLeft']) {
      $[key].onpointerdown = () => this.run('gesture.grab');
      $[key].oninput = () => this.send(`gesture.value ${key} ${$[key].value} hold=yes`);
    }
    for (const hand of ['hand_r', 'hand_l']) {
      $[hand].append(...Object.entries(SPOTS).map(([value, text]) => new Option(text, value)));
      $[hand].onchange = () => this.run(`gesture.touch ${hand} ${$[hand].value || 'none'}`);
    }
    $.line.onpointerdown = e => this.slide(e);
  }

  setVisible(on) {
    this.shown = on;
    clearInterval(this.timer);
    if (on) {
      this.refresh();
      this.timer = setInterval(() => this.refresh(), 90);
    } else this.svg.replaceChildren();
  }

  async run(line) {
    const result = await command(line);
    this.$.note.textContent = result.message;
    await this.refresh();
    return result.ok;
  }

  async refresh() {
    if (this.asking) return;
    this.asking = true;
    const result = await command('gesture.state').finally(() => { this.asking = false; });
    if (!result.ok || !this.shown) return;
    this.state = JSON.parse(result.message);
    this.fill();
  }

  fill() {
    const { $, state: s } = this;
    $.work.hidden = $.save.hidden = $.close.hidden = !s.open;
    if (!s.open) {
      const list = document.getElementById('gesture-names');
      if (list && list.children.length !== s.poses.length) list.replaceChildren(...s.poses.map(name => new Option(name)));
      this.svg.replaceChildren();
      return;
    }
    $.play.textContent = s.playing ? 'Dừng' : 'Chạy thử';
    if (document.activeElement !== $.seconds) $.seconds.value = s.seconds;
    $.loop.checked = s.loop;
    for (const key of ['gripRight', 'gripLeft']) if (document.activeElement !== $[key]) $[key].value = s.stance[key] ?? s.stance.grip ?? 0.22;
    for (const [hand, key] of [['hand_r', 'handRight'], ['hand_l', 'handLeft']]) $[hand].value = typeof s.stance[key] === 'string' ? s.stance[key] : '';
    $.head.style.left = (this.mark ?? s.at) * 100 + '%';
    if (s.playing) $.head.style.left = s.at * 100 + '%';
    const old = [...$.line.querySelectorAll('b')];
    s.keys.forEach((at, i) => {
      const dot = old[i] ?? $.line.appendChild(document.createElement('b'));
      dot.dataset.key = i;
      if (this.sliding !== i) dot.style.left = at * 100 + '%';
      dot.classList.toggle('on', i === s.current && !s.playing);
      dot.title = `Khung ${i + 1}, giây ${(at * s.seconds).toFixed(2)}`;
    });
    old.slice(s.keys.length).forEach(dot => dot.remove());
  }

  /** Thanh thời gian: bấm chỗ trống đặt vạch, bấm khung để nắn, kéo khung để dời. */
  slide(e) {
    const { line } = this.$, box = line.getBoundingClientRect(), place = x => Math.round(Math.max(0, Math.min(1, (x - box.left) / box.width)) * 100) / 100;
    const key = e.target.dataset.key === undefined ? null : Number(e.target.dataset.key);
    line.setPointerCapture(e.pointerId);
    if (key === null) this.mark = place(e.clientX);
    else { this.mark = null; this.run(`gesture.key see ${key + 1}`); }
    let at = null;
    line.onpointermove = move => {
      if (Math.abs(move.clientX - e.clientX) < 3 && at === null) return;
      at = place(move.clientX);
      if (key === null) this.mark = at;
      else { this.sliding = key; line.querySelector(`[data-key="${key}"]`).style.left = at * 100 + '%'; }
      this.fill();
    };
    line.onpointerup = () => {
      line.onpointermove = line.onpointerup = null;
      this.sliding = null;
      if (key !== null && at !== null) this.run(`gesture.key at ${at}`);
    };
  }

  /** Người được vẽ trên một tấm quay mặt về máy, nên khớp cũng chiếu qua đúng tấm đó thì chấm mới nằm trên người. */
  lens() {
    const { app, state } = this, layer = state.role ? app.partner : app.human, feet = state.role ? app.partnerFeet : app.hero, camera = app.camera;
    if (!feet) return null;
    const spoken = state.role ? app.frame.partner : app.frame.human, unit = (spoken?.scale || 1) * layer.fit(camera.state.pitch) / 100;
    const { right, up } = camera.basis(), m = camera.matrix(), yaw = camera.state.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    const pitch = Math.min(0.65, Math.max(0, camera.state.pitch)) * layer.pitchShare, tc = Math.cos(pitch), ts = Math.sin(pitch), box = this.svg.getBoundingClientRect();
    const flat = (ex, ey) => { const p = project(m, feet.map((v, i) => v + (right[i] * ex + up[i] * ey) * unit)); return p ? [(p[0] + 1) / 2 * box.width, (1 - p[1]) / 2 * box.height] : [0, 0]; };
    const per = Math.hypot(...flat(100, 90).map((v, i) => v - flat(0, 90)[i])) / 100; // điểm ảnh trên một cm
    return {
      per, box,
      show: ([x, y, z]) => flat(x * c + z * s, y * tc - (z * c - x * s) * ts),
      /** Kéo trên màn hình bao nhiêu điểm ảnh thì khớp dời bao nhiêu cm, trong mặt phẳng song song với màn hình. */
      shift: (dx, dy) => { const ex = dx / per, ey = -dy / per, z = -ey * ts; return [ex * c - z * s, ey * tc, ex * s + z * c]; },
      toward: ([x, y, z]) => (z * c - x * s) * tc + y * ts,
    };
  }

  pole(id) {
    const { joints: j, handles: h } = this.state, [top, end] = POLES[id], mid = j[id], a = j[top], b = h[end];
    const way = mid.map((v, i) => v - (a[i] + b[i]) / 2), size = Math.hypot(...way), front = id.startsWith('knee') ? [0, 0, 1] : [0, 0, -1];
    return mid.map((v, i) => v + (size > 1.5 ? way[i] / size : front[i]) * POLE);
  }

  /** Vẽ lại mỗi khung hình, sau khi cảnh đã vẽ. */
  draw() {
    if (!this.shown || !this.state?.open || this.app.mode !== 'ACTOR' || !this.app.frame) { if (this.svg.firstChild) this.svg.replaceChildren(); return; }
    const lens = this.view = this.lens();
    if (!lens) return;
    const { joints, handles, playing } = this.state, spot = { ...handles, ...joints }, at = Object.fromEntries(Object.entries(spot).map(([k, p]) => [k, lens.show(p)]));
    this.at = at;
    this.svg.replaceChildren();
    const { svg } = this, line = (a, b, colour, width, dash) => el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: colour, 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) }, svg);
    for (const [a, b] of BONES) line(at[a], at[b], 'rgba(255,240,220,.55)', 2);
    if (playing) return;
    const grip = (shape, attrs, data) => { const node = el(shape, attrs, svg); Object.assign(node.dataset, data); el('title', {}, node).textContent = called(data.joint ?? data.handle); return node; };
    for (const id of Object.keys(POLES)) {
      const ball = lens.show(this.pole(id));
      line(at[id], ball, '#5aa2ff', 1.2, '4 3');
      grip('circle', { cx: ball[0], cy: ball[1], r: 7, class: 'pole' }, { handle: id, pole: 1 });
    }
    for (const id of ['hips', 'chest', 'head']) grip('ellipse', { cx: at[id][0], cy: at[id][1], rx: lens.per * (id === 'hips' ? 21 : id === 'chest' ? 19 : 12), ry: lens.per * 5, class: 'girdle' }, { handle: id });
    for (const id of Object.keys(joints)) grip('circle', { cx: at[id][0], cy: at[id][1], r: 5.5, class: 'joint' + (id === this.joint ? ' on' : '') }, { joint: id });
    for (const id of GRIPS) { const [x, y] = at[id], r = 11; grip('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, class: 'grip' }, { handle: id }); }
    if (this.joint) this.rings(lens, joints[this.joint]);
  }

  rings(lens, centre) {
    const { svg, drag } = this, middle = lens.show(centre), point = (axis, turn) => { const [, u, v] = AXES[axis]; return centre.map((c, i) => c + (u[i] * Math.cos(turn) + v[i] * Math.sin(turn)) * RING); };
    for (const [axis, [colour]] of Object.entries(AXES)) {
      const path = Array.from({ length: 41 }, (_, i) => lens.show(point(axis, i / 20 * Math.PI)));
      const node = el('polyline', { points: path.map(p => p.join()).join(' '), class: 'ring', stroke: colour }, svg);
      node.dataset.axis = axis;
      if (drag?.axis && drag.axis !== axis) node.style.opacity = 0.25;
    }
    if (!drag?.axis) return;
    const wedge = Array.from({ length: 13 }, (_, i) => { const a = drag.start + (drag.end - drag.start) * i / 12, r = RING * lens.per; return [middle[0] + Math.cos(a) * r, middle[1] + Math.sin(a) * r]; });
    el('polygon', { points: [middle, ...wedge].map(p => p.join()).join(' '), class: 'wedge' }, svg);
    el('text', { x: middle[0] + RING * lens.per + 10, y: middle[1], class: 'degrees' }, svg).textContent = `${drag.by > 0 ? '+' : ''}${drag.by.toFixed(1)}°`;
  }

  down(e) {
    const { handle, joint, axis, pole } = e.target.dataset;
    if (!handle && !joint && !axis) return;
    e.preventDefault();
    this.svg.setPointerCapture(e.pointerId);
    this.app.pacer.wake(performance.now());
    if (joint) { this.drag = { pressed: joint, x: e.clientX, y: e.clientY }; return; } // thả ngay là hiện vòng xoay, kéo đi là dời khớp
    if (axis) {
      const middle = this.view.show(this.state.joints[this.joint]), turn = p => Math.atan2(p.clientY - this.view.box.top - middle[1], p.clientX - this.view.box.left - middle[0]), start = turn(e);
      const [, u, v] = AXES[axis], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      this.drag = { axis, turn, start, end: start, last: start, by: 0, sign: this.view.toward(n) >= 0 ? -1 : 1 };
      command(`gesture.grab ${this.joint}`);
      return;
    }
    const from = pole ? this.pole(handle) : this.state.handles[handle];
    this.drag = { handle, from: [...from], x: e.clientX, y: e.clientY };
    command('gesture.grab');
  }

  move(e) {
    const d = this.drag;
    if (!d) return;
    this.app.pacer.wake(performance.now());
    if (d.pressed) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4 || !this.state.handles[d.pressed]) return;
      Object.assign(d, { handle: d.pressed, pressed: null, from: [...this.state.handles[d.pressed]] });
      command('gesture.grab');
    }
    if (d.axis) {
      const now = d.turn(e), step = ((now - d.last + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      d.last = now;
      d.end += step;
      d.by = (d.end - d.start) * 180 / Math.PI * d.sign * (d.axis === 'x' && !['chest', 'head', 'hips'].includes(this.joint) && !/knee|ankle/.test(this.joint) ? -1 : 1);
      this.send(`gesture.turn ${this.joint} by=${d.by.toFixed(1)} axis=${d.axis} hold=yes`);
      return;
    }
    const by = this.view.shift(e.clientX - d.x, e.clientY - d.y), to = d.from.map((v, i) => (v + by[i]).toFixed(1));
    this.$.note.textContent = `${called(d.handle)} dời ${Math.hypot(...by).toFixed(1)} cm`;
    this.send(`gesture.move ${d.handle} at=${to} hold=yes`);
  }

  up() {
    if (this.drag?.axis) command('gesture.drop');
    const joint = this.drag?.pressed;
    if (joint) {
      this.joint = this.joint === joint ? '' : joint;
      this.$.note.textContent = this.joint ? `${called(joint)}: kéo vòng đỏ để gập duỗi, xanh lá để xoay, xanh dương để dang khép.` : 'Đã cất vòng xoay.';
    }
    this.drag = null;
  }
}

import { command, getJson, latestOnly } from '../api.js';
import { button, make, quote } from './dom.js';
import { HANDLES, levels, offset, pulls } from './face_map.js';
import { KeyStrip } from './key_strip.js';

const NS = 'http://www.w3.org/2000/svg';
const REGIONS = { brows: 'Lông mày', eyes: 'Mắt', mouth: 'Miệng, má, hàm', skin: 'Da, nước mắt' };
const EASES = { smooth: 'lướt qua', inout: 'chậm hai đầu', linear: 'đều', out: 'vào nhanh', in: 'lấy đà', hold: 'giữ rồi đổi' };
const HEAD = 'M0-104C44-104 74-76 74-32C74 6 66 40 44 66C28 86 14 92 0 92C-14 92-28 86-44 66C-66 40-74 6-74-32C-74-76-44-104 0-104Z';

/**
 * Bàn chỉnh cơ mặt: kéo tay nắm trên khuôn mặt hay thanh trượt để co từng cơ, ghi thành biểu cảm kế thừa biểu cảm đang đứng,
 * đặt khung hình nối mượt, xếp nhóm theo hoàn cảnh, đặt khóa vào cắt cảnh. Mọi nút đều chỉ gửi lệnh face.* và cut.*.
 */
export class FaceRig {
  constructor(app) {
    this.app = app;
    this.values = {};
    this.pins = [];
    this.drag = null;
    this.send = latestOnly(line => command(line + this.who()));
    this.root = make('div', { id: 'face-rig' });
    this.sceneRoot = make('div', { id: 'scene-panel' });
    this.seen = new Set();
  }

  /** Hai tab (cơ mặt, cắt cảnh) dùng chung một nhịp đọc engine, chỉ chạy khi có tab đang mở. */
  async setVisible(tab, on) {
    if (on) this.seen.add(tab);
    else this.seen.delete(tab);
    clearInterval(this.timer);
    if (!this.seen.size) return;
    if (!this.muscles) {
      const schema = await getJson('/api/schema');
      this.muscles = new Map(schema.muscles.map(m => [m.key, m]));
      this.situations = schema.options.when;
      this.build();
    }
    await this.reload();
    clearInterval(this.timer);
    if (this.seen.size) this.timer = setInterval(() => this.watch(), 200);
  }

  who() { return this.person?.value ? ' who=partner' : ''; }

  async run(line, plain = false) {
    const result = await this.app.run(line + (plain ? '' : this.who()));
    this.say(result.message, !result.ok);
    await this.reload();
    return result.ok;
  }

  say(message, bad = false) {
    for (const note of [this.note, this.sceneNote]) {
      note.textContent = message;
      note.classList.toggle('bad', bad);
    }
  }

  /* ---- dựng bảng ---- */

  build() {
    const select = onchange => make('select', { onchange });
    this.note = make('small', { textContent: 'Kéo chấm tròn trên mặt để co cơ. Nhấp đúp để thả.' });
    this.sceneNote = make('small', { textContent: 'Chỉnh mặt ở tab Cơ mặt, rồi quay lại đây đặt vào cảnh.' });
    this.person = select(() => this.reload());
    this.person.append(make('option', { value: '', textContent: 'Vai chính' }), make('option', { value: 'partner', textContent: 'Người đi cùng' }));
    this.base = select(() => this.stand(this.base.value, 0));
    this.amount = make('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: 1, title: 'Cả biểu cảm nhẹ đi hay mạnh lên' });
    this.amount.oninput = () => this.send(`face.base ${this.base.value} amount=${this.amount.value} at=${this.strip.time}`);
    this.mirror = make('input', { type: 'checkbox', checked: true });
    this.code = make('input', { placeholder: 'MA_MOI', size: 10, title: 'Mã biểu cảm, không dấu' });
    this.title = make('input', { placeholder: 'Tên biểu cảm', size: 12 });
    this.ease = make('select', { title: 'Từ khung này sang khung sau đi thế nào' }, ...Object.entries(EASES).map(([value, textContent]) => make('option', { value, textContent })));
    this.strip = new KeyStrip({ onSeek: t => this.send(`face.base ${this.base.value} at=${t}`), onRemove: t => this.run(`face.unkey ${this.base.value} t=${t}`, true) });
    this.preset = make('select', { title: 'Biểu cảm có sẵn' });
    this.loop = make('input', { type: 'number', min: 0, step: 0.1, value: 0, title: 'Lặp lại sau bao nhiêu giây, 0 là chạy một lượt' });
    this.loop.onchange = () => this.run(`face.loop ${this.base.value} ${this.loop.value || 0}`, true);
    this.length = make('input', { type: 'number', min: 1, step: 0.5, value: 3, title: 'Dải dài bao nhiêu giây' });
    this.length.onchange = () => this.strip.set({ seconds: Number(this.length.value) || 3 });
    this.groupBox = make('div');
    this.sceneBox = make('div');
    this.root.append(
      make('div', { className: 'rig-row' }, make('strong', { textContent: 'Cơ mặt' }), this.person,
        button('Thả hết', () => this.run('face.free all')), button('Thôi chỉnh', () => this.run('face.off'))),
      make('div', { className: 'rig-row' }, make('label', {}, 'Nền ', this.base), make('label', {}, 'Mức ', this.amount)),
      this.face(),
      make('label', { className: 'rig-row' }, this.mirror, 'Hai bên giống nhau'),
      this.sliders(),
      this.part('Ghi thành biểu cảm', true, make('div', { className: 'rig-row' }, this.code, this.title,
        button('Ghi', () => this.save(), 'Mã mới thì kế thừa biểu cảm nền; gõ lại mã cũ thì sửa chính nó'), button('Xoá', () => this.run(`face.delete ${this.code.value.trim()}`, true)))),
      this.part('Khung hình', true, this.strip.root, make('div', { className: 'rig-row' },
        button('Đặt khung', () => this.key(), 'Ghi gương mặt đang chỉnh vào giây này của biểu cảm có mã ở trên'), this.ease,
        button('Diễn thử', () => this.run(`face.play ${this.base.value}`)), make('label', {}, 'Mặt có sẵn ', this.preset),
        button('Đặt mặt này', () => this.key(` face=${this.preset.value}`), 'Lấy biểu cảm có sẵn làm khung hình ở giây này'), make('label', {}, 'Lặp ', this.loop), make('label', {}, 'Dải ', this.length))),
      this.part('Nhóm theo hoàn cảnh', false, this.groupBox),
      this.note);
    this.sceneRoot.append(this.sceneBox, this.sceneNote);
    this.buildGroups();
    this.buildScene();
  }

  part(title, open, ...body) { return make('details', { open }, make('summary', { textContent: title }), ...body); }

  /** Mặt sơ đồ với các tay nắm. */
  face() {
    const node = (tag, attributes, parent) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attributes)) n.setAttribute(k, v);
      parent?.append(n);
      return n;
    };
    const svg = this.svg = node('svg', { viewBox: '-92 -110 184 208' });
    node('path', { d: HEAD, class: 'skin' }, svg);
    this.lines = Object.fromEntries(['brow0', 'brow1', 'eye0', 'eye1', 'nose', 'mouth'].map(id => [id, node('path', { class: 'line' }, svg)]));
    this.irises = [0, 1].map(() => node('circle', { r: 5, class: 'iris' }, svg));
    this.dots = HANDLES.map(h => {
      if (h.ring) node('circle', { cx: h.x, cy: h.y, r: 13, class: 'ring' }, svg);
      const dot = node('circle', { r: h.small ? 3.4 : 4.6, class: 'dot' }, svg);
      node('title', {}, dot).textContent = h.title;
      dot.onpointerdown = e => {
        dot.setPointerCapture(e.pointerId);
        const p = this.point(e), from = offset(h, this.values, this.muscles);
        this.drag = { h, grab: [p[0] - from[0], p[1] - from[1]] };
      };
      dot.onpointermove = e => this.move(e);
      dot.onpointerup = dot.onpointercancel = () => { this.drag = null; };
      dot.ondblclick = async () => { for (const p of pulls(h)) await command(`face.free ${p.key}${this.who()}`); this.watch(); };
      return { h, dot };
    });
    return svg;
  }

  point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
    return [p.x, p.y];
  }

  move(e) {
    if (!this.drag) return;
    const { h, grab } = this.drag, p = this.point(e);
    this.pull(levels(h, [p[0] - grab[0], p[1] - grab[1]], this.muscles), h.side);
  }

  /** Co các cơ tới mức mới. side null hoặc đang bật đối xứng thì cả hai bên. */
  pull(wanted, side) {
    for (const [key, v] of Object.entries(wanted)) {
      const now = this.values[key] ?? [0, 0];
      this.values[key] = side === null || this.mirror.checked ? [v, v] : side ? [now[0], v] : [v, now[1]];
    }
    // các cơ vừa kéo gửi cùng một lệnh; lệnh sau luôn mang đủ nên bỏ bớt lệnh giữa chừng không sao
    this.touched = { ...(this.drag ? this.touched : {}), ...Object.fromEntries(Object.keys(wanted).map(k => [k, true])) };
    this.send('face.set ' + Object.keys(this.touched).map(k => `${k}=${this.values[k]}`).join(' '));
    this.draw();
  }

  sliders() {
    this.rows = [];
    const box = make('details', {}, make('summary', { textContent: 'Từng cơ bằng số' }));
    for (const [region, title] of Object.entries(REGIONS)) {
      box.append(make('h4', { textContent: title }));
      for (const m of [...this.muscles.values()].filter(x => x.region === region)) {
        const inputs = [0, 1].map(side => make('input', { type: 'range', min: m.low, max: m.high, step: 0.02, title: side ? 'Bên phải màn hình' : 'Bên trái màn hình',
          oninput: e => this.pull({ [m.key]: Number(e.target.value) }, side) }));
        const label = make('span', { textContent: m.name, title: m.key }), out = make('output');
        label.ondblclick = () => this.run(`face.free ${m.key}`);
        box.append(make('div', { className: 'rig-muscle' }, label, ...inputs, out));
        this.rows.push({ m, label, inputs, out });
      }
    }
    return box;
  }

  /* ---- đọc và vẽ ---- */

  /** Danh sách biểu cảm, nhóm, cắt cảnh có thể vừa đổi. */
  async reload() {
    const read = async line => { const r = await command(line); return r.ok ? JSON.parse(r.message) : {}; };
    [this.faces, this.groups] = [await read('data.get behavior/expressions'), await read('data.get behavior/groups')];
    this.fill(this.base, Object.entries(this.faces).map(([id, f]) => [id, f.name ?? id]));
    this.fill(this.preset, Object.entries(this.faces).filter(([, f]) => !f.keys).map(([id, f]) => [id, f.name ?? id]));
    this.fill(this.groupPick, Object.entries(this.groups).map(([id, g]) => [id, g.name ?? id]));
    const scenes = await command('cut.list');
    this.fill(this.scenePick, scenes.message.split(' ').filter(Boolean).map(id => [id, id]));
    this.known = this.sceneSeen = '';
    this.drawGroup();
    await this.watch();
  }

  fill(select, items) {
    const now = select.value;
    select.replaceChildren(...items.map(([value, textContent]) => make('option', { value, textContent })));
    if (items.some(([id]) => id === now)) select.value = now;
  }

  async watch() {
    if (this.drag || this.busy) return;
    this.busy = true;
    try {
      const result = await command('face.state' + this.who());
      if (!result.ok) { this.say(result.message, true); return; }
      const state = this.state = JSON.parse(result.message);
      if (this.drag) return;
      this.values = state.values;
      this.pins = state.pins;
      if (document.activeElement !== this.base) this.base.value = state.base;
      if (document.activeElement !== this.amount) this.amount.value = state.amount;
      if (this.known !== state.base) this.show(state);
      if (!state.rig) this.strip.set({ time: state.end ? (state.loop ? state.time % state.loop : Math.min(state.time, state.end)) : this.strip.time });
      this.draw();
      this.watchScene();
    } finally {
      this.busy = false;
    }
  }

  /** Biểu cảm nền vừa đổi: đọc các khung hình của nó. */
  show(state) {
    this.known = state.base;
    const own = this.faces[state.base] ?? {};
    this.code.value = state.base;
    this.title.value = own.name ?? '';
    this.loop.value = state.loop;
    let from = own;
    while (!from.keys && from.base) from = this.faces[from.base] ?? {};
    const keys = (from.keys ?? []).map(k => ({ t: k.t ?? 0, label: this.faces[k.face]?.name ?? 'chỉnh tay' }));
    const seconds = Math.max(state.end, state.loop, Number(this.length.value) || 3); // không tự co lại, còn chỗ đặt khung tiếp theo
    this.length.value = seconds;
    this.strip.set({ keys, seconds, time: 0 });
  }

  stand(id, at) { return this.run(`face.base ${id} at=${at}`); }

  draw() {
    const v = key => this.values[key] ?? [0, 0], both = key => (v(key)[0] + v(key)[1]) / 2;
    for (const { h, dot } of this.dots) {
      const [x, y] = offset(h, this.values, this.muscles);
      dot.setAttribute('cx', h.x + x);
      dot.setAttribute('cy', h.y + y);
      dot.classList.toggle('pinned', pulls(h).some(p => this.pins.includes(p.key)));
    }
    for (const { m, label, inputs, out } of this.rows) {
      inputs.forEach((input, side) => { if (document.activeElement !== input) input.value = v(m.key)[side]; });
      const [a, b] = v(m.key);
      out.textContent = a === b ? a.toFixed(2) : `${a.toFixed(1)} ${b.toFixed(1)}`;
      label.classList.toggle('pinned', this.pins.includes(m.key));
    }
    // nét mặt sơ đồ, để thấy hướng kéo ngay cả khi nhân vật bị che
    for (const side of [0, 1]) {
      const s = side ? 1 : -1, g = key => v(key)[side];
      const inner = -58 - 9 * g('tranTrong') + 7 * g('cauMay') + 5 * g('haMay'), outer = -62 - 9 * g('tranNgoai') + 4 * g('haMay') + 7 * g('truMay');
      this.lines['brow' + side].setAttribute('d', `M${s * (13 - 3 * g('cauMay'))} ${inner}Q${s * 32} ${(inner + outer) / 2 - 7} ${s * 55} ${outer + 6}`);
      const open = Math.max(0, g('mo')) * 10, low = 5 - 5 * g('vongMat');
      this.lines['eye' + side].setAttribute('d', `M${s * 18}-28Q${s * 33} ${-28 - open * 1.5 + (open < 1 ? 7 : 0)} ${s * 48}-28Q${s * 33} ${-28 + (open < 1 ? 7 : low * 1.6)} ${s * 18}-28Z`);
      this.irises[side].setAttribute('cx', s * 33 + 6 * g('nhinX'));
      this.irises[side].setAttribute('cy', -29 - 4 * g('nhinY'));
      this.irises[side].setAttribute('r', open < 2 ? 0 : 5 * g('dongTu'));
    }
    const wing = 7 + 4 * both('canhMui');
    this.lines.nose.setAttribute('d', `M${-wing} 8Q0 15 ${wing} 8`);
    const end = side => [(side ? 1 : -1) * (24 + 7 * v('cangMoi')[side] - 10 * v('chumMoi')[side]) + 6 * both('lech'), 33 - 9 * v('goMa')[side] + 8 * v('haKhoe')[side]];
    const [a, b] = [end(0), end(1)], x = 6 * both('lech');
    const top = 33 - 6 * both('nangMoi') - 3 * both('rang'), bottom = 36 + 26 * both('ham') + 6 * both('haMoi') - 4 * both('damCam') + 4 * both('rang');
    this.lines.mouth.setAttribute('d', `M${a}Q${x} ${top} ${b}Q${x} ${bottom} ${a}Z`);
  }

  /* ---- ghi ---- */

  async save() {
    const id = this.code.value.trim(), name = this.title.value.trim();
    if (id) await this.run(`face.save ${id}${name ? ` name=${quote(name)}` : ''}`);
  }

  async key(face = '') {
    const id = this.code.value.trim(), t = this.strip.time;
    if (id && await this.run(`face.key ${id} t=${t} ease=${this.ease.value}${face}`)) this.strip.set({ time: t });
  }

  /* ---- nhóm theo hoàn cảnh ---- */

  buildGroups() {
    this.groupPick = make('select', { onchange: () => this.drawGroup() });
    this.groupName = make('input', { placeholder: 'MA_NHOM_MOI', size: 12 });
    this.weight = make('input', { type: 'number', min: 0.1, step: 0.1, value: 1, title: 'Hay gặp cỡ nào' });
    this.talk = make('select', { title: 'Dùng lúc nào' }, ...[['any', 'lúc nào cũng được'], ['on', 'chỉ lúc đang nói'], ['off', 'chỉ lúc im']]
      .map(([value, textContent]) => make('option', { value, textContent })));
    this.members = make('ul');
    this.when = make('div', { className: 'chips' });
    const group = () => this.groupName.value.trim() || this.groupPick.value;
    this.groupBox.append(
      make('div', { className: 'rig-row' }, this.groupPick, button('Dùng nhóm này', () => this.run(`face.group ${this.groupPick.value}`)), button('Thôi', () => this.run('face.group off'))),
      this.members,
      make('div', { className: 'rig-row' }, this.groupName, this.weight, this.talk, button('Thêm biểu cảm nền', async () => {
        const id = group();
        if (!await this.run(`face.join ${id} ${this.base.value} weight=${this.weight.value} talk=${this.talk.value}`, true)) return;
        this.groupName.value = '';
        this.groupPick.value = id;
        this.drawGroup();
      }, 'Để trống mã thì thêm vào nhóm đang chọn')),
      make('small', { textContent: 'Tự bật khi đủ các bối cảnh:' }), this.when);
  }

  drawGroup() {
    const id = this.groupPick.value, g = this.groups[id];
    this.members.replaceChildren(...(g?.faces ?? []).map(f => make('li', {},
      `${this.faces[f.face]?.name ?? f.face} · ${f.weight ?? 1}${f.talk === true ? ' · lúc nói' : f.talk === false ? ' · lúc im' : ''} `,
      button('×', () => this.run(`face.leave ${id} ${f.face}`, true), 'Bỏ khỏi nhóm'))));
    const on = g?.when ?? [];
    this.when.replaceChildren(...this.situations.map(s => {
      const chip = button(s, () => {
        const next = on.includes(s) ? on.filter(x => x !== s) : [...on, s];
        this.run(`face.when ${id} ${next.join(',') || 'none'}`, true);
      });
      chip.classList.toggle('on', on.includes(s));
      return chip;
    }));
  }

  /* ---- cắt cảnh ---- */

  buildScene() {
    this.scenePick = make('select');
    this.sceneName = make('input', { placeholder: 'canh_moi', size: 9 });
    this.sceneSeconds = make('input', { type: 'number', min: 1, step: 0.5, value: 6, title: 'Dài bao nhiêu giây' });
    this.sceneEase = this.ease.cloneNode(true);
    this.seek = latestOnly(t => command(`cut.seek ${t}`));
    this.sceneStrip = new KeyStrip({ onSeek: t => this.seek(t), onRemove: t => this.run(`cut.unface t=${t}`) });
    this.sceneBox.append(
      make('div', { className: 'rig-row' }, this.scenePick, button('Mở', async () => { if (await this.run(`cut.play ${this.scenePick.value}`, true)) await this.run('cut.seek 0', true); }),
        button('Chạy / dừng', () => this.run('cut.pause', true)), button('Thoát', () => this.run('cut.stop', true))),
      make('div', { className: 'rig-row' }, this.sceneName, this.sceneSeconds, button('Tạo cảnh', async () => {
        const name = this.sceneName.value.trim();
        if (await this.run(`cut.new ${name} seconds=${this.sceneSeconds.value}`, true)) this.scenePick.value = name;
      })),
      this.sceneStrip.root,
      make('div', { className: 'rig-row' }, button('Đặt mặt này vào cảnh', () => this.run(`cut.face ${this.state.rig ? '' : this.base.value} t=${this.sceneStrip.time} ease=${this.sceneEase.value}`)), this.sceneEase,
        button('Trả mặt', () => this.run(`cut.face off t=${this.sceneStrip.time}`), 'Từ giây này diễn viên tự lo nét mặt')));
  }

  async watchScene() {
    const scene = this.app.frame?.cutscene;
    this.sceneStrip.root.classList.toggle('idle', !scene);
    if (!scene) { this.sceneSeen = ''; return; }
    const seen = scene.name + this.who();
    if (this.sceneSeen !== seen) {
      this.sceneSeen = seen;
      const tree = JSON.parse((await command(`data.get cutscene/${scene.name}`)).message), lane = this.who() ? tree.partner : tree;
      this.sceneKeys = (lane?.faces ?? []).map(k => ({ t: k.t ?? 0, label: k.face ? this.faces[k.face]?.name ?? k.face : k.muscles ? 'chỉnh tay' : 'trả mặt', off: !k.face && !k.muscles }));
    }
    if (!this.sceneStrip.track.matches(':active')) this.sceneStrip.set({ keys: this.sceneKeys, seconds: scene.seconds, time: Math.round(scene.time * 100) / 100 });
  }
}

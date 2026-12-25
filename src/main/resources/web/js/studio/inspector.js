import { make } from './dom.js';
import { compareAngles } from '../compare.js';

const ANGLES = [['Trước', 0], ['Chéo trái', 45], ['Ngang', 90], ['Sau', 180], ['Chéo phải', -45]];
const SHOTS = [['Toàn thân', 92, 4.6], ['Thân trên', 125, 2.4], ['Đầu', 158, 1.5], ['Cổ', 146, 1.2], ['Tay', 100, 1.6], ['Chân', 20, 1.6]];

/**
 * Soi nhân vật: chọn nhân vật, góc nhìn, cỡ cảnh, nền trơn, đứng mẫu.
 * Mỗi nút chỉ gửi lệnh có sẵn (hero.character, view.camera, view.focus, view.plain, actor.spread), nên CLI làm được y hệt.
 */
export class Inspector {
  constructor(app) {
    this.app = app;
    this.box = document.getElementById('inspector');
    this.key = '';
    this.names = null;
    this.spread = false;
    this.wide = false;
    this.uv = false;
    this.shape = false;
    this.shapeBox = make('div', { id: 'shape-panel' });
    this.advanced = false;
  }

  /** Tab Vóc dáng mở hay đóng. */
  setShape(on) {
    this.shape = on;
    this.key = '';
    this.shapeFor = null;
    if (!on) this.shapeBox.replaceChildren();
  }

  /** Lưu tấm nướng làm hình tham chiếu (uv_<tên>_goc.png) và tạo sẵn lớp vẽ bù trong suốt (uv_<tên>.png) nếu chưa có. Lớp bù đè lên tấm nướng chỗ nào có màu; khai báo headMesh.uvPaint trong hồ sơ nhân vật để dùng. */
  async saveUv(name) {
    const id = this.names?.find(n => n.name === name)?.id;
    if (!id) return;
    const images = this.app.human?.painter?.head.bakeImages() ?? {}, send = (file, body) => fetch('/api/sprite/' + file, { method: 'POST', body });
    for (const [part, src] of Object.entries(images)) {
      await send(`${id}/uv_${part}_goc.png`, await (await fetch(src)).blob());
      if (!(await fetch(`/api/sprite/${id}/uv_${part}.png`)).ok) {
        const blank = document.createElement('canvas');
        blank.width = 2048; blank.height = 1024;
        await send(`${id}/uv_${part}.png`, await new Promise(done => blank.toBlob(done, 'image/png')));
      }
    }
  }

  /** Cho nhân vật đang xem dùng một lưới đầu gốc trong data/heads (các mốc nắn sửa ở headMesh.skull.landmarks). */
  /** Ma-nơ-canh dùng lưới liền đầu, cổ, vai (body.upper); các nhân vật khác dùng lưới đầu rời. */
  async useHead(file, name) {
    const id = this.names?.find(n => n.name === name)?.id;
    if (!id) return;
    const whole = !(await this.app.run(`data.get characters/${id} headTurn`, true)).ok && (await this.app.run(`data.get characters/${id} body.upper`, true)).ok;
    this.app.run(`data.set characters/${id} ${whole ? 'body.upper.model' : 'headMesh.skull.model'} ${file}`);
  }

  /** Nạp một lưới OBJ từ máy vào data/heads. */
  importHead() {
    const input = make('input', { type: 'file', accept: '.obj' });
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      await fetch('/api/head/' + encodeURIComponent(file.name), { method: 'POST', body: file });
      await this.load();
      this.key = '';
    };
    input.click();
  }

  /** Bày các tấm UV đã nướng của đầu đang xem (da và tóc), bấm lần nữa để đóng. */
  showUv() {
    document.getElementById('uv-sheets')?.remove();
    if (!this.uv) return;
    const images = this.app.human?.painter?.head.bakeImages() ?? {};
    document.body.append(make('div', { id: 'uv-sheets', style: 'position:fixed;right:8px;top:60px;z-index:50;display:grid;gap:6px;background:#222c;padding:6px;border-radius:6px;max-width:46vw' },
      ...Object.entries(images).map(([name, src]) => make('figure', { style: 'margin:0;color:#fff;font:12px sans-serif' }, make('div', { textContent: name === 'skull' ? 'Sọ (da)' : 'Tóc' }), make('img', { src, style: 'width:100%;background:#7a7a80' })))));
  }

  /** Bảng nắn dáng: mỗi thanh khai trong style/shape là một thanh kéo; thả tay thì gửi shape.set, 1 là như số đo gốc. */
  async showShape() {
    this.shapeBox.replaceChildren();
    if (!this.shape) return;
    const id = this.names?.find(n => n.name === this.lead)?.id;
    if (!id) return;
    const [rules, sheet] = await Promise.all(['style/shape', `characters/${id}`].map(async doc => {
      const r = await this.app.run(`data.get ${doc}`, true);
      return r.ok ? JSON.parse(r.message) : {};
    }));
    if (!this.shape || this.shapeBox.firstChild) return;
    this.sliders = new Map();
    const groups = new Map();
    for (const [key, rule] of Object.entries(rules)) {
      const value = sheet.shape?.[key] ?? (rule.neutral ?? 1), out = make('output', { textContent: Math.round(value * 100) + '%' });
      const slider = make('input', { type: 'range', min: rule.min, max: rule.max, step: 0.01, value, title: rule.ends ? `0% là ${rule.ends[0]}, 100% là ${rule.ends[1]}` : 'Bấm đúp để về như gốc' });
      const send = k => this.app.run(`shape.set ${id} ${key} ${k}`);
      const show = k => { slider.value = k; out.textContent = Math.round(k * 100) + '%'; };
      this.sliders.set(key, k => show(k ?? rule.neutral ?? 1));
      slider.oninput = () => show(slider.value);
      slider.onchange = () => send(slider.value);
      slider.ondblclick = () => { show(rule.neutral ?? 1); send(rule.neutral ?? 1); };
      if (!groups.has(rule.group)) groups.set(rule.group, []);
      groups.get(rule.group).push(make('label', {}, make('span', { textContent: rule.name }), slider, out));
    }
    this.shapeBox.append(make('b', { textContent: `Vóc dáng: ${this.lead}` }),
      make('small', { textContent: sheet.base ? `Kế thừa ${sheet.base}: chỉ nhân vật này đổi` : 'Nhân vật kế thừa hồ sơ này sẽ đổi theo' }),
      ...[...groups].map(([name, rows]) => make('details', { open: true }, make('summary', { textContent: name }), ...rows)));
  }

  /** Hồ sơ vừa đổi (hoàn tác, dòng lệnh, gốc bị nắn): chỉnh các thanh kéo cho khớp với engine. */
  async syncShape() {
    const id = this.names?.find(n => n.name === this.lead)?.id, r = id && await this.app.run(`data.get characters/${id}`, true);
    if (!r?.ok) return;
    const shape = JSON.parse(r.message).shape ?? {};
    this.sliders?.forEach((show, key) => show(shape[key]));
  }

  /** Tạo nhân vật mới kế thừa nhân vật đang xem rồi đóng vai luôn. */
  async derive(from) {
    const id = prompt('Mã nhân vật mới (chữ không dấu, số, _ hoặc -)');
    if (!id) return;
    const name = prompt('Tên hiển thị', id) || id;
    if (!(await this.app.run(`character.new ${id} base=${from} name="${name.replaceAll('"', '')}"`)).ok) return;
    await this.app.run(`hero.character ${id}`);
    await this.load();
    this.key = '';
  }

  /** Ghép tranh gốc cạnh mô hình ở các góc có tranh rồi hiện ảnh (cũng chạy được: node scripts/so_goc.cjs <mã>). */
  async compare(name) {
    const id = this.names?.find(n => n.name === name)?.id;
    if (!id || this.comparing) return;
    this.comparing = true;
    try {
      const path = await compareAngles(this.app, id);
      // hiện ngay trên trang (mở tab sau khi chờ lâu thì trình duyệt chặn); bấm vào ảnh để đóng
      const view = make('img', { id: 'so-goc', src: `/api/sprite/${path}?t=${Date.now()}`, title: `data/sprites/${path} · bấm để đóng`,
        style: 'position:fixed;inset:0;margin:auto;max-width:96vw;max-height:94vh;z-index:60;box-shadow:0 8px 40px #000a;cursor:pointer' });
      view.onclick = () => view.remove();
      document.getElementById('so-goc')?.remove();
      document.body.append(view);
    } catch (error) {
      alert(error.message);
    } finally {
      this.comparing = false;
    }
  }

  async load() {
    const heads = await this.app.run('head.list', true);
    this.heads = heads.ok ? heads.message.split('\n').filter(Boolean) : [];
    const result = await this.app.run('character.list', true);
    this.names = result.ok ? result.message.split('\n').filter(Boolean).map(l => {
      const [id, ...name] = l.slice(2).split('  ');
      return { id, name: name.join(' ').trim() || id };
    }) : [];
  }

  update(frame) {
    if (this.app.mode !== 'ACTOR') return;
    if (!this.names) { this.names = []; this.load().then(() => { this.key = ''; }); }
    const lead = this.lead = frame.human?.name || '', key = [this.names.map(n => n.id), lead, frame.viewer.focus, frame.viewer.plain, frame.viewer.skull, this.spread, this.wide, this.uv, this.shape].join('|');
    if (this.shape && this.built !== frame.human?.key && this.shapeFor === lead) this.syncShape();
    this.built = frame.human?.key;
    if (key === this.key) return;
    this.key = key;
    if (this.shape && (this.shapeFor !== lead || !this.shapeBox.firstChild)) this.showShape();
    this.shapeFor = lead;
    const run = line => this.app.run(line, true);
    const row = (label, ...items) => make('div', { className: 'bar' }, make('h2', { textContent: label }), make('div', { className: 'chips' }, ...items));
    const pick = (text, on, fn) => make('button', { textContent: text, className: on ? 'on' : '', onclick: fn });
    this.box.replaceChildren(
      row('Nhân vật', ...this.names.map(n => pick(n.name, n.name === lead, () => run(`hero.character ${n.id}`)))),
      row('Tạo mới', pick('Tạo nhân vật từ đây', false, () => { const id = this.names.find(n => n.name === lead)?.id; if (id) this.derive(id); })),
      ...[['Mặc đồ của', 'clothes'], ['Đầu của', 'head']].map(([label, part]) => row(label, ...this.names.filter(n => n.name !== lead).map(n =>
        pick(n.name, false, () => { const id = this.names.find(x => x.name === lead)?.id; if (id) this.app.run(`character.borrow ${id} ${n.id} ${part}`); })))),
      row('Góc nhìn', ...ANGLES.map(([name, deg]) => pick(name, false, () => run(`actor.turn ${deg}`)))),
      row('Cỡ cảnh', ...SHOTS.map(([name, cm, dist]) => pick(name, Math.round(frame.viewer.focus) === cm, async () => {
        await run(`view.focus ${cm}`);
        run(`view.camera distance=${dist}`);
      }))),
      row('Nền', pick('Nền trơn', frame.viewer.plain, () => run(`view.plain ${frame.viewer.plain ? 'off' : 'on'}`)),
        pick('Đứng mẫu', this.spread, async () => { this.spread = !this.spread; await run(`actor.spread ${this.spread ? 'on' : 'off'}`); }),
        pick('Chỉ xem model', this.wide, () => { this.wide = !this.wide; this.app.shell.setOpen(!this.wide); this.key = ''; })),
      row('So góc', pick('Ghép tranh với mô hình', false, () => this.compare(lead))),
      this.more(
      row('Xương sọ', ...[['Tắt', 'off'], ['Khung dây', 'wire'], ['Mặt đặc', 'solid'], ['Cả hai', 'both'], ['Mặt', 'face']].map(([name, mode]) => pick(name, (frame.viewer.skull ?? 'off') === mode, () => run(`view.skull ${mode}`)))),
      row('Lưới đầu', ...(this.heads ?? []).map(file => pick(file, false, () => this.useHead(file, lead))), pick('Nạp file .obj', false, () => this.importHead())),
      row('Tấm UV', pick('Xem tấm nướng', this.uv, () => { this.uv = !this.uv; this.showUv(); this.key = ''; }), pick('Lưu ra file', false, () => this.saveUv(frame.human?.name))),
      ));
  }

  /** Phần cho người dựng model, gập lại cho đỡ rối; mở rồi thì giữ mở qua các lần vẽ lại. */
  more(...rows) {
    const box = make('details', { open: this.advanced }, make('summary', { textContent: 'Nâng cao: lưới đầu, xương sọ, UV' }), ...rows);
    box.ontoggle = () => { this.advanced = box.open; };
    return box;
  }
}

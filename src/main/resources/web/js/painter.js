import { postJson, latestOnly } from './api.js';

const TOOLS = [['brush', 'Cọ'], ['dry', 'Cọ khô'], ['spray', 'Phun'], ['eraser', 'Tẩy'], ['line', 'Đường thẳng'], ['rect', 'Chữ nhật'],
  ['ellipse', 'Bầu dục'], ['poly', 'Đa giác'], ['bucket', 'Đổ màu'], ['window', 'Cửa sổ'], ['pick', 'Lấy màu']];
const PATTERNS = [['flat', 'Trơn'], ['planks', 'Ván đứng'], ['beams', 'Ván ngang'], ['shingles', 'Ngói'], ['brick', 'Gạch'], ['stone', 'Đá'],
  ['cobble', 'Đá cuội'], ['cloth', 'Vải'], ['plaster', 'Vữa']];
const PALETTE = ['#1a1214', '#3a2b2a', '#5a4640', '#7d6254', '#b08d7c', '#d8c0a8', '#7a2a2c', '#a83c3c', '#d4574f', '#ffb060', '#26344a', '#48658f', '#8fb2d6', '#4d5a44'];

/** Bàn vẽ 2D cho tờ giấy đang chọn. Mọi phép tô đều do engine Java làm. */
export class Painter {
  constructor(run) {
    this.run = run;
    this.canvas = document.getElementById('paper-canvas');
    this.context = this.canvas.getContext('2d');
    this.outline = document.getElementById('paper-outline');
    this.empty = document.getElementById('paper-empty');
    this.tool = 'brush';
    this.sheet = null;
    this.points = [];
    this.refresh = latestOnly(() => this.loadImage());
    this.queue = Promise.resolve();
    this.buildTools();
    this.canvas.addEventListener('pointerdown', e => this.down(e));
    this.canvas.addEventListener('pointermove', e => this.move(e));
    this.canvas.addEventListener('pointerup', e => this.up(e));
    this.canvas.addEventListener('pointercancel', e => this.up(e));
    this.canvas.addEventListener('dblclick', () => this.finishPolygon());
    new ResizeObserver(() => this.layout()).observe(this.canvas.parentElement);
  }

  buildTools() {
    const tools = document.getElementById('tools'), brush = document.getElementById('brush');
    for (const [id, label] of TOOLS) {
      const button = tools.appendChild(document.createElement('button'));
      button.textContent = label;
      button.dataset.tool = id;
      button.onclick = () => this.selectTool(id);
    }
    const actions = [['Xóa lớp', 'paint.clear'], ['Cắt theo hình vẽ', 'sheet.cut']];
    for (const [label, line] of actions) {
      const button = tools.appendChild(document.createElement('button'));
      button.textContent = label;
      button.onclick = () => this.run(line);
    }
    const file = tools.appendChild(document.createElement('label'));
    file.innerHTML = 'Nhập ảnh <input type="file" accept="image/*" style="width:150px">';
    file.firstElementChild.onchange = e => this.importImage(e.target);
    brush.innerHTML = `<label>Màu <input id="b-color" type="color" value="#a83c3c"></label>
      <label><input id="b-fade" type="checkbox">Chuyển sang <input id="b-to" type="color" value="#1a1214"></label>
      <label>Vân <select id="b-pattern"></select></label>
      <label>Cỡ <input id="b-size" type="range" min="1" max="80" value="10"></label>
      <label>Cứng <input id="b-hard" type="range" min="0" max="98" value="80"></label>
      <label>Đậm <input id="b-opacity" type="range" min="5" max="100" value="100"></label>`;
    for (const [id, label] of PATTERNS) document.getElementById('b-pattern').add(new Option(label, id));
    for (const color of PALETTE) {
      const swatch = brush.appendChild(document.createElement('button'));
      swatch.className = 'swatch';
      swatch.style.background = color;
      swatch.title = color;
      swatch.setAttribute('aria-label', 'Màu ' + color);
      swatch.onclick = () => { this.value('color', color); };
    }
    this.selectTool('brush');
  }

  value(id, set) {
    const input = document.getElementById('b-' + id);
    if (set !== undefined) input.value = set;
    return input.value;
  }

  selectTool(id) {
    this.tool = id;
    this.points = [];
    document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === id));
  }

  show(sheet) {
    const changed = sheet?.name !== this.sheet?.name;
    this.sheet = sheet;
    this.canvas.hidden = !sheet;
    this.outline.style.display = sheet ? '' : 'none';
    this.empty.hidden = !!sheet;
    if (!sheet) return;
    if (changed) this.points = [];
    this.layout();
    if (!this.drawing) this.refresh();
  }

  layout() {
    if (!this.sheet) return;
    const { width, height, left, top, density } = this.sheet.paint, box = this.canvas.parentElement;
    const k = Math.min((box.clientWidth - 16) / width, (box.clientHeight - 16) / height, 12);
    for (const el of [this.canvas, this.outline]) Object.assign(el.style, { width: width * k + 'px', height: height * k + 'px' });
    const path = [];
    for (let i = 0; i < this.sheet.outline.length; i += 2) {
      path.push((this.sheet.outline[i] - left) * density + ',' + (top - this.sheet.outline[i + 1]) * density);
    }
    this.outline.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    line.setAttribute('points', path.join(' '));
    line.setAttribute('style', 'fill:none;stroke:#f2c14e;stroke-width:1.5px;vector-effect:non-scaling-stroke');
    this.outline.replaceChildren(line);
  }

  async loadImage() {
    if (!this.sheet) return;
    const response = await fetch('/api/paint/image');
    if (response.ok) await this.patch(response, true);
  }

  async patch(response, whole) {
    const [x, y, w, h] = response.headers.get('X-Area').split(',').map(Number);
    if (!w || !h) return;
    const pixels = new Uint8ClampedArray(await response.arrayBuffer());
    if (whole && (this.canvas.width !== w || this.canvas.height !== h)) Object.assign(this.canvas, { width: w, height: h });
    this.context.putImageData(new ImageData(pixels, w, h), x, y);
  }

  at(e) {
    const box = this.canvas.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * this.canvas.width, (e.clientY - box.top) / box.height * this.canvas.height];
  }

  /** Đổi pixel sang mét trên mặt giấy, dạng chữ cho dòng lệnh. */
  meters([x, y]) {
    const { left, top, density } = this.sheet.paint;
    return (left + x / density).toFixed(3) + ',' + (top - y / density).toFixed(3);
  }

  get isBrush() { return ['brush', 'dry', 'spray', 'eraser'].includes(this.tool); }

  down(e) {
    if (!this.sheet || e.button) return;
    this.canvas.setPointerCapture(e.pointerId);
    const p = this.at(e);
    if (this.isBrush) {
      this.drawing = true;
      this.stroke({ brush: this.brushSettings(), points: p });
    } else if (this.tool === 'bucket') this.run(`paint.bucket ${this.meters(p)} ${this.fillOptions()}`);
    else if (this.tool === 'pick') this.pickColor(p);
    else if (this.tool === 'poly') this.points.push(p);
    else this.points = [p];
    this.preview(p);
  }

  move(e) {
    if (!this.sheet) return;
    const p = this.at(e);
    if (this.drawing) {
      const all = e.getCoalescedEvents?.() ?? [];
      this.stroke({ points: (all.length ? all : [e]).flatMap(x => this.at(x)) });
    } else if (this.points.length) this.preview(p);
  }

  up(e) {
    if (this.drawing) {
      this.drawing = false;
      this.stroke({ points: [], end: true });
      return;
    }
    if (this.tool === 'poly' || this.points.length !== 1) return;
    const a = this.points[0], b = this.at(e);
    this.points = [];
    const w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]), density = this.sheet.paint.density;
    const size = (w / density).toFixed(3) + 'x' + (h / density).toFixed(3);
    const corner = this.meters([Math.min(a[0], b[0]), Math.max(a[1], b[1])]);
    if (this.tool === 'line') {
      this.run(`paint.brush ${this.meters(a)} ${this.meters(b)} size=${(this.value('size') * 2 / density).toFixed(3)} hardness=${this.value('hard') / 100} color=${this.value('color')} opacity=${this.value('opacity') / 100}`);
    } else if (w < 1 || h < 1) this.refresh();
    else if (this.tool === 'rect') this.run(`paint.rect ${corner} ${size} ${this.fillOptions()}`);
    else if (this.tool === 'ellipse') this.run(`paint.ellipse ${this.meters([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])} ${size} ${this.fillOptions()}`);
    else if (this.tool === 'window') this.run(`paint.window ${corner} ${size} color=${this.value('color')}`);
  }

  finishPolygon() {
    // Nhấp đúp tạo hai điểm trùng nhau ở cuối, bỏ bớt một điểm.
    const points = this.points.slice(0, -1);
    this.points = [];
    if (this.tool === 'poly' && points.length >= 3) this.run(`paint.poly ${points.map(p => this.meters(p)).join(' ')} ${this.fillOptions()}`);
    else this.refresh();
  }

  fillOptions() {
    const fade = document.getElementById('b-fade').checked ? ` to=${this.value('to')}` : '';
    return `color=${this.value('color')}${fade} pattern=${this.value('pattern')} opacity=${this.value('opacity') / 100}`;
  }

  brushSettings() {
    return { tip: { dry: 'dry', spray: 'spray' }[this.tool] ?? 'round', eraser: this.tool === 'eraser', radius: +this.value('size'),
      hardness: this.value('hard') / 100, opacity: this.value('opacity') / 100, color: this.value('color') };
  }

  /** Gửi lần lượt để các đoạn của nét cọ không bị đảo thứ tự. */
  stroke(body) {
    this.queue = this.queue.then(async () => this.patch(await postJson('/api/paint/stroke', body), false)).catch(console.error);
  }

  async preview(p) {
    if (!this.points.length) return;
    await this.loadImage();
    if (!this.points.length) return;
    const g = this.context, [a] = this.points;
    g.strokeStyle = '#f2c14e';
    g.lineWidth = Math.max(1, this.canvas.width / 300);
    g.beginPath();
    if (this.tool === 'ellipse') g.ellipse((a[0] + p[0]) / 2, (a[1] + p[1]) / 2, Math.abs(a[0] - p[0]) / 2, Math.abs(a[1] - p[1]) / 2, 0, 0, 7);
    else if (this.tool === 'rect' || this.tool === 'window') g.rect(a[0], a[1], p[0] - a[0], p[1] - a[1]);
    else [...this.points, p].forEach(q => g.lineTo(...q));
    g.stroke();
  }

  async pickColor(p) {
    const result = await this.run(`paint.pick ${this.meters(p)}`);
    if (result.ok) this.value('color', result.message);
    this.selectTool('brush');
  }

  async importImage(input) {
    const file = input.files[0];
    if (!file || !this.sheet) return;
    const response = await fetch('/api/paint/import', { method: 'POST', body: file });
    if (!response.ok) this.run.fail((await response.json()).message);
    input.value = '';
    this.refresh();
  }
}

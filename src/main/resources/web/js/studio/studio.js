import { command, getJson } from '../api.js';
import { button, make, quote } from './dom.js';
import { TreeEditor } from './editor.js';

const $ = id => document.getElementById(id);
const TITLES = {
  'behavior/actions': 'Hành động', 'behavior/expressions': 'Biểu cảm', 'behavior/poses': 'Tư thế', 'behavior/events': 'Sự kiện',
  'behavior/groups': 'Nhóm biểu cảm theo hoàn cảnh', 'behavior/vocabulary': 'Từ vựng và bối cảnh', 'style/drawing': 'Nét vẽ (chì hoặc màu)', 'behavior/facs': 'Đơn vị cơ mặt', 'behavior/visemes': 'Khẩu hình',
};

/**
 * Chế độ Nhân vật: chọn một tài liệu, một mục, rồi sửa. Mọi thay đổi đi qua lệnh data.*, nên CLI làm được y hệt,
 * hoàn tác được và chỉ ghi file khi bấm Lưu.
 */
export class Studio {
  constructor(app) {
    this.app = app;
    this.doc = 'behavior/actions';
    this.entry = '';
    this.data = {};
    this.schema = { options: {} };
    this.raw = false;
    this.editor = new TreeEditor({
      set: (path, value) => this.set(path, value),
      remove: path => this.send(`data.delete ${this.doc} ${quote(path.join('.'))}`),
      options: () => this.schema.options,
    });
    $('doc-select').onchange = e => {
      this.doc = e.target.value;
      this.entry = '';
      this.refresh();
    };
    $('entry-filter').oninput = () => this.drawEntries();
    $('entry-new').onclick = () => this.create();
  }

  send(line) { return this.app.run(line, true); }

  set(path, value) { return this.send(`data.set ${this.doc} ${quote(path.join('.'))} ${JSON.stringify(value)}`); }

  async read(line) {
    const result = await command(line);
    if (!result.ok) throw new Error(result.message);
    return result.message;
  }

  /** Đọc lại từ engine. Gọi sau mọi lệnh, kể cả hoàn tác, nên màn hình không bao giờ lệch với engine. */
  async refresh() {
    if (this.app.mode !== 'ACTOR') return;
    const ticket = this.ticket = (this.ticket || 0) + 1;
    try {
      const names = (await this.read('data.list')).split('\n');
      if (!names.includes(this.doc)) this.doc = names[0];
      const [data, schema, own] = await Promise.all([this.read(`data.get ${this.doc}`), getJson('/api/schema'), this.read(`data.own ${this.doc}`)]);
      if (ticket !== this.ticket) return;
      this.data = JSON.parse(data);
      /* phần nhân vật tự khai; null là hồ sơ không kế thừa ai */
      this.own = this.doc.startsWith('characters/') && this.data.base ? JSON.parse(own) : null;
      this.schema = schema;
      $('doc-select').replaceChildren(...names.map(n => new Option(TITLES[n] || n.replace('characters/', 'Nhân vật: '), n)));
      $('doc-select').value = this.doc;
      if (!(this.entry in this.data)) this.entry = Object.keys(this.data)[0] || '';
      this.drawEntries();
      this.drawEditor();
    } catch (e) {
      this.app.showError(e.message);
    }
  }

  drawEntries() {
    const needle = $('entry-filter').value.toLowerCase();
    $('entries').replaceChildren(...Object.entries(this.data).flatMap(([id, value]) => {
      const name = value && typeof value === 'object' && typeof value.name === 'string' ? value.name : '';
      const label = name ? `${name} · ${id}` : id;
      if (!label.toLowerCase().includes(needle)) return [];
      const li = make('li', { onclick: () => this.select(id) }, make('span', { textContent: label }));
      li.classList.toggle('on', id === this.entry);
      li.classList.toggle('inherited', !!this.own && !(id in this.own));
      return [li];
    }));
  }

  select(id) {
    this.entry = id;
    this.raw = false;
    this.drawEntries();
    this.drawEditor();
  }

  drawEditor() {
    const box = $('editor'), focus = document.activeElement?.dataset?.path, scroll = box.scrollTop;
    const value = this.data[this.entry];
    const head = make('header', {}, make('b', { textContent: this.entry || '(trống)' }), ...this.actions(),
      button(this.raw ? 'Biểu mẫu' : 'JSON', () => {
        this.raw = !this.raw;
        this.drawEditor();
      }, 'Đổi cách sửa'));
    let body = null;
    if (this.raw) {
      const area = make('textarea', { className: 'raw', spellcheck: false, value: JSON.stringify(value, null, 2) });
      body = make('div', {}, area, button('Áp dụng', () => {
        try {
          this.set([this.entry], JSON.parse(area.value));
        } catch (e) {
          this.app.showError('JSON sai: ' + e.message);
        }
      }));
    } else if (value !== undefined) {
      const control = this.editor.node(value, [this.entry], this.entry, 0);
      body = control.classList.contains('group') ? control : make('div', { className: 'field wide' }, control);
    }
    box.replaceChildren(head, ...(body ? [body] : []));
    box.scrollTop = scroll;
    if (focus) box.querySelector(`[data-path="${CSS.escape(focus)}"]`)?.focus();
  }

  /** Những nút hợp với loại tài liệu đang mở: xem thử, đóng vai, nhân bản, xóa. */
  actions() {
    const out = [], id = this.entry;
    if (!id) return out;
    const kind = this.doc.split('/')[1];
    if (kind === 'actions' || kind === 'expressions') out.push(button('Xem thử', () => this.send(`act ${id}`), 'Làm hoặc thôi việc này'));
    if (kind === 'events') out.push(button('Xem thử', () => this.send(`event ${id}`), 'Cho sự kiện xảy ra'));
    if (kind === 'poses') out.push(button('Xem thử', () => this.previewPose(id), 'Làm một hành động dùng tư thế này'));
    if (this.doc.startsWith('characters/')) {
      const who = this.doc.split('/')[1];
      out.push(button('Đóng vai', () => this.send(`hero.character ${who}`)), button('Nhân vật mới', () => this.newCharacter(who), 'Tạo nhân vật kế thừa hồ sơ này'),
        button('Bản chép rời', () => this.newCharacter(who, 'from'), 'Chép cả hồ sơ, không kế thừa'));
      if (this.own && id in this.own && !['id', 'name', 'base'].includes(id)) out.push(button('Lấy lại của gốc', () => this.send(`data.reset ${this.doc} ${quote(id)}`), 'Bỏ phần tự khai ở mục này'));
    } else {
      out.push(button('Nhân bản', () => this.copy()), button('Xóa', () => {
        if (confirm(`Xóa ${id}?`)) this.send(`data.delete ${this.doc} ${quote(id)}`);
      }));
    }
    return out;
  }

  async previewPose(pose) {
    const actions = JSON.parse(await this.read('data.get actions'));
    const found = Object.entries(actions).find(([, a]) => a.ways.some(w => w.pose === pose));
    if (found) this.send(`act ${found[0]}`);
    else this.app.showError('Chưa có hành động nào dùng tư thế này; thêm một hành động trỏ tới nó để xem.');
  }

  async copy() {
    const name = prompt('Mã của bản sao', this.entry + '_2');
    if (!name) return;
    if (name in this.data) return this.app.showError(`Đã có mục ${name}`);
    const result = await this.send(`data.copy ${this.doc} ${quote(this.entry)} ${quote(name)}`);
    if (result.ok) this.select(name);
  }

  async create() {
    if (this.doc.startsWith('characters/')) return this.newCharacter(this.doc.split('/')[1]);
    if (!this.entry) return;
    // Mục mới bắt đầu từ mục đang chọn để luôn đủ trường bắt buộc.
    await this.copy();
  }

  /** link: 'base' là kế thừa (gốc đổi thì đổi theo), 'from' là chép rời. */
  async newCharacter(from, link = 'base') {
    const id = prompt('Mã nhân vật mới (chữ không dấu, số, _ hoặc -)');
    if (!id) return;
    const name = prompt('Tên hiển thị', id) || id;
    const result = await this.send(`character.new ${id} ${link}=${from} name=${quote(name)}`);
    if (!result.ok) return;
    this.doc = `characters/${id}`;
    this.entry = '';
    this.refresh();
  }
}

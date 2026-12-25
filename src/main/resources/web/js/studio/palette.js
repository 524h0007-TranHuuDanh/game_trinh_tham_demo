import { command, getJson } from '../api.js';
import { button, make, quote } from './dom.js';

/**
 * Bảng lệnh (Ctrl+K): danh sách lấy thẳng từ engine nên thêm lệnh mới là có ngay ở đây, không phải viết giao diện.
 * Ô nhập được dựng từ dòng cú pháp của lệnh; dòng lệnh ghép ra vẫn sửa tay được.
 */
export class Palette {
  constructor(app) {
    this.app = app;
    this.box = document.getElementById('palette');
    this.commands = [];
    this.current = null;
    this.search = this.box.querySelector('input[type=search]');
    this.list = this.box.querySelector('nav');
    this.form = this.box.querySelector('form');
    this.search.oninput = () => this.draw();
    this.search.onkeydown = e => {
      if (e.key !== 'Enter') return;
      // Không chặn thì chính phím Enter này sẽ gửi luôn biểu mẫu vừa dựng ra.
      e.preventDefault();
      this.list.querySelector('button')?.click();
    };
    this.form.onsubmit = e => {
      e.preventDefault();
      this.run();
    };
    document.getElementById('toggle-palette').onclick = () => this.toggle();
    this.box.querySelector('[data-close]').onclick = () => this.toggle(false);
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault();
        this.toggle();
      } else if (e.code === 'Escape' && !this.box.hidden) this.toggle(false);
    });
  }

  async toggle(open = this.box.hidden) {
    this.box.hidden = !open;
    if (!open) return this.app.canvas.focus();
    this.commands = await getJson('/api/commands');
    this.draw();
    this.search.focus();
  }

  draw() {
    const needle = this.search.value.trim().toLowerCase(), groups = new Map();
    for (const c of this.commands) {
      if (needle && ![c.name, c.help, c.group].some(t => t.toLowerCase().includes(needle))) continue;
      if (!groups.has(c.group)) groups.set(c.group, []);
      groups.get(c.group).push(c);
    }
    this.list.replaceChildren(...[...groups].flatMap(([group, commands]) => [make('h2', { textContent: group }),
      ...commands.map(c => {
        const b = button(c.name, () => this.pick(c), c.help);
        b.classList.toggle('on', c === this.current);
        return b;
      })]));
  }

  /** Tách cú pháp "tên <bắt buộc> [tùy chọn] khóa=ví_dụ a|b|c" thành các ô nhập. */
  fields(usage) {
    const parts = usage.match(/<[^>]*>|\[[^\]]*\]|[^\s=]+="[^"]*"|\S+/g) || [];
    return parts.slice(1).map(part => {
      const optional = part.startsWith('['), text = part.replace(/^[<[]|[>\]]$/g, '');
      const named = text.match(/^([\w-]+)=(.*)$/);
      if (named) return { key: named[1], label: named[1], hint: named[2].replace(/"/g, ''), optional: true };
      const choices = /^[\w.-]+(\|[\w.-]+)+$/.test(text) ? text.split('|') : null;
      return { label: text.replace(/"/g, ''), choices, optional };
    });
  }

  pick(c) {
    this.current = c;
    this.draw();
    const inputs = this.fields(c.usage).map(f => {
      const input = f.choices
        ? make('select', {}, ...(f.optional ? [new Option('', '')] : []), ...f.choices.map(v => new Option(v, v)))
        : make('input', { placeholder: f.hint || (f.optional ? 'để trống cũng được' : '') });
      input.dataset.key = f.key || '';
      return make('label', {}, make('span', { textContent: f.label + (f.optional ? '' : ' *') }), input);
    });
    this.line = make('textarea', { rows: 2, spellcheck: false, value: c.name });
    this.output = make('pre');
    this.form.replaceChildren(make('h3', { textContent: c.usage }), make('p', { textContent: c.help }), ...inputs,
      make('label', {}, make('span', { textContent: 'Dòng lệnh' }), this.line), make('button', { textContent: 'Chạy' }), this.output);
    this.form.oninput = e => {
      if (e.target !== this.line) this.compose(c);
    };
    (this.form.querySelector('input, select') || this.form.querySelector('button')).focus();
  }

  compose(c) {
    const words = [c.name];
    for (const input of this.form.querySelectorAll('input, select')) {
      const value = input.value.trim();
      if (!value) continue;
      // JSON của lệnh dữ liệu giữ nguyên văn, còn lại thì bọc ngoặc kép khi cần.
      const text = /^[[{]/.test(value) ? value : quote(value);
      words.push(input.dataset.key ? `${input.dataset.key}=${text}` : text);
    }
    this.line.value = words.join(' ');
  }

  async run() {
    const line = this.line.value.trim();
    if (!line) return;
    const result = await command(line);
    this.output.textContent = result.message;
    this.output.classList.toggle('bad', !result.ok);
    this.app.changed();
  }
}

import { button, make } from './dom.js';

const COLOUR = /^#[0-9a-fA-F]{6}$/;
const isPlain = v => v === null || typeof v !== 'object';
/* Tên trường hiện bằng tiếng Việt; rê chuột thấy tên thật (dùng trong CLI). Trường chưa có ở đây thì giữ nguyên tên. */
const LABELS = { name: 'Tên', code: 'Mã', group: 'Nhóm', means: 'Ý nghĩa', never: 'Không đi cùng', ways: 'Cách làm', uses: 'Bắt buộc dùng', likes: 'Dùng thêm', pose: 'Dáng' };

/**
 * Biểu mẫu sinh ra từ chính dữ liệu: số, chữ, màu, công tắc, bảng số, nhóm lồng nhau.
 * Không biết trước trường nào tồn tại, nên dữ liệu có thêm gì thì sửa được cái đó.
 * set(path, value) và remove(path) do bên ngoài lo; options cho biết trường nào chọn từ danh sách.
 */
export class TreeEditor {
  constructor({ set, remove, options }) {
    Object.assign(this, { set, remove, options });
    this.open = new Set();
  }

  /** key: tên trường gần nhất, dùng để tra danh sách chọn. */
  node(value, path, key, depth = 0) {
    const choices = this.options()[key];
    if (Array.isArray(value)) {
      if (choices && value.every(v => typeof v === 'string')) return this.chips(value, path, choices);
      if (value.every(isPlain)) return this.row(value, path, choices);
      if (value.every(v => Array.isArray(v) && v.every(isPlain))) return this.table(value, path);
      return this.group(value.map((v, i) => [String(i), v]), path, key, depth, value);
    }
    if (value && typeof value === 'object') return this.group(Object.entries(value), path, key, depth, value);
    return this.leaf(value, path, choices);
  }

  leaf(value, path, choices) {
    let input;
    if (typeof value === 'boolean') {
      input = make('input', { type: 'checkbox', checked: value });
      input.onchange = () => this.set(path, input.checked);
    } else if (typeof value === 'number') {
      const size = Math.abs(value);
      input = make('input', { type: 'number', value, step: size >= 20 ? 1 : size >= 2 ? 0.1 : 0.01 });
      input.onchange = () => input.value !== '' && this.set(path, +input.value);
    } else if (choices) {
      const list = choices.includes(value) ? choices : [value, ...choices];
      input = make('select', {}, ...list.map(c => new Option(c, c)));
      input.value = value;
      input.onchange = () => this.set(path, input.value);
    } else if (COLOUR.test(value)) {
      input = make('input', { type: 'color', value });
      input.onchange = () => this.set(path, input.value);
    } else {
      input = make('input', { type: 'text', value: value ?? '' });
      input.onchange = () => this.set(path, input.value);
    }
    input.dataset.path = path.join('.');
    return input;
  }

  /** Danh sách chọn nhiều, ví dụ những phần cơ thể một việc cần dùng. */
  chips(value, path, choices) {
    const chip = choice => {
      const b = button(choice, () => this.set(path, value.includes(choice) ? value.filter(v => v !== choice) : [...value, choice]));
      b.classList.toggle('on', value.includes(choice));
      b.dataset.path = `${path.join('.')}.${choice}`;
      return b;
    };
    if (choices.length <= 8) return make('div', { className: 'chips' }, ...choices.map(chip));
    // Danh sách dài: chỉ bày cái đang chọn, phần còn lại gập sau "Thêm…".
    const id = path.join('.') + '#', rest = choices.filter(c => !value.includes(c));
    const more = make('details', { open: this.open.has(id) }, make('summary', { textContent: `Thêm… (${rest.length})` }),
      make('div', { className: 'chips' }, ...rest.map(chip)));
    more.ontoggle = () => more.open ? this.open.add(id) : this.open.delete(id);
    return make('div', {}, make('div', { className: 'chips' }, ...value.map(chip)), more);
  }

  row(value, path, choices) {
    return make('div', { className: 'row-values' }, ...value.map((v, i) => this.leaf(v, [...path, i], choices)));
  }

  /** Bảng số (bảng số đo theo độ cao, đường tóc…): mỗi hàng một bộ, thêm bớt được. */
  table(rows, path) {
    return make('div', { className: 'table-values' },
      ...rows.map((row, i) => make('div', { className: 'row-values' }, ...row.map((v, j) => this.leaf(v, [...path, i, j])),
        button('×', () => this.remove([...path, i]), 'Bỏ hàng này'))),
      button('+ hàng', () => this.set([...path, rows.length], rows.length ? rows[rows.length - 1] : [0, 0, 0])));
  }

  group(entries, path, key, depth, value) {
    const body = make('div', { className: 'group' });
    for (const [name, child] of entries) {
      const at = [...path, name];
      const control = this.node(child, at, /^\d+$/.test(name) ? key : name, depth + 1);
      const remove = button('×', () => this.remove(at), `Bỏ ${name}`);
      const label = () => make('span', { textContent: LABELS[name] ?? name, title: name });
      if (control.tagName === 'DETAILS') {
        control.querySelector('summary').append(label(), remove);
        body.append(control);
      } else {
        const wide = control.tagName === 'DIV';
        body.append(make('div', { className: 'field' + (wide ? ' wide' : '') }, label(), control, remove));
      }
    }
    body.append(this.adder(value, path));
    if (depth === 0) return body;
    const id = path.join('.');
    const details = make('details', { open: this.open.has(id) }, make('summary'), body);
    details.ontoggle = () => details.open ? this.open.add(id) : this.open.delete(id);
    return details;
  }

  /** Thêm trường (hoặc phần tử) mới bằng cách gõ tên và giá trị JSON. */
  adder(value, path) {
    const list = Array.isArray(value);
    const name = list ? null : make('input', { placeholder: 'tên trường', className: 'small' });
    const text = make('input', { placeholder: list ? 'phần tử mới (JSON)' : 'giá trị (JSON)', className: 'small' });
    const add = button('+', () => {
      const key = list ? value.length : name.value.trim();
      if (key === '' || text.value.trim() === '') return;
      let parsed = text.value.trim();
      try {
        parsed = JSON.parse(parsed);
      } catch {
        // Không phải JSON thì coi là chữ.
      }
      this.set([...path, key], parsed);
    }, 'Thêm');
    return make('div', { className: 'adder' }, name, text, add);
  }
}

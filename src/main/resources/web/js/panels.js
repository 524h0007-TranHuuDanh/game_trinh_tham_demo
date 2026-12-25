/** Các bảng danh sách và thuộc tính. Mọi thao tác đều gửi lệnh giống như gõ trong CLI. */
const $ = id => document.getElementById(id);

function fillSelect(select, values, current) {
  const key = values.join('|');
  if (select.dataset.key !== key) {
    select.replaceChildren(...values.map(v => new Option(v, v)));
    select.dataset.key = key;
  }
  select.value = current;
}

function listItem(label, active, onClick, buttons = []) {
  const li = document.createElement('li');
  li.classList.toggle('on', active);
  const text = li.appendChild(document.createElement('span'));
  text.textContent = label;
  li.onclick = onClick;
  for (const [symbol, title, action] of buttons) {
    const b = li.appendChild(document.createElement('button'));
    b.textContent = symbol;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onclick = e => { e.stopPropagation(); action(); };
  }
  return li;
}

function field(label, type, value, onChange, extra = {}) {
  const row = document.createElement('label');
  row.append(label);
  const input = row.appendChild(document.createElement('input'));
  Object.assign(input, { type, ...extra });
  if (type === 'checkbox') input.checked = value;
  else input.value = typeof value === 'number' ? +value.toFixed(3) : value;
  input.onchange = () => onChange(type === 'checkbox' ? (input.checked ? 1 : 0) : input.value);
  return row;
}

/** Các phép biến tờ giấy phẳng thành khối: tham số lệnh, nhãn, tên trong dữ liệu. */
const FORMS = [['puff', 'Phồng'], ['soft', 'Bo mép'], ['crease', 'Nhăn'], ['creasesize', 'Cỡ nếp nhăn', 'creaseSize'], ['creaseangle', 'Hướng nhăn', 'creaseAngle'],
  ['wave', 'Gấp nếp'], ['waves', 'Số nếp'], ['bend', 'Cuộn tròn (độ)'], ['taper', 'Thon / loe']];

export class Panels {
  constructor(app) {
    this.app = app;
    const { run } = app;
    $('map-select').onchange = e => run(`map.open ${e.target.value}`);
    $('theme-select').onchange = e => run(`map.theme ${e.target.value}`);
    $('save').onclick = () => run('save');
    $('undo').onclick = () => run('undo');
    $('redo').onclick = () => run('redo');
    $('item-filter').oninput = () => this.drawItems();
    $('place').onclick = () => {
      const [x, y] = app.camera.map.focus;
      run(`map.place ${$('place-model').value} at=${x.toFixed(2)},${y.toFixed(2)},0`);
    };
    $('model-select').onchange = e => run(`use ${e.target.value}`);
    $('model-new').onclick = () => {
      const name = prompt('Tên mô hình (chữ không dấu, số, _ hoặc -)');
      if (!name) return;
      if (app.project.models.includes(name) && !confirm(`Mô hình ${name} đã có. Thay bằng mô hình trống?`)) return;
      run(`model.new ${name}`);
    };
    $('sheet-form').onsubmit = e => this.submit(e, f => `sheet.add ${f.name} shape=${f.shape} size=${f.w}x${f.h} face=${f.face} at=0,0,0`
      + (f.blank ? ' jitter=0' : ' color=#6a5248 pattern=planks'));
    $('attach-form').onsubmit = e => this.submit(e, f => `sheet.attach ${f.name} base=${app.project.selection.sheet} edge=${f.edge} angle=${f.angle} len=${f.len} color=#6a5248 pattern=planks`);
  }

  async submit(event, toLine) {
    event.preventDefault();
    const form = event.target, data = Object.fromEntries(new FormData(form));
    const result = await this.app.run(toLine(data));
    if (result.ok) form.elements.name.value = data.name.replace(/\d+$/, '') + (parseInt(data.name.match(/\d+$/) ?? 1) + 1);
  }

  draw() {
    const p = this.app.project;
    fillSelect($('map-select'), p.maps, p.map);
    $('theme-select').value = p.theme;
    fillSelect($('place-model'), p.models, $('place-model').value || p.models[0]);
    fillSelect($('model-select'), p.models, p.selection.model);
    this.drawItems();
    this.drawSheets();
    this.drawLayers();
    if (!$('props').contains(document.activeElement)) this.drawProperties();
  }

  drawItems() {
    const { project, run, selectItem } = this.app, filter = $('item-filter').value;
    $('items').replaceChildren(...project.items.filter(i => i.id.includes(filter)).map(i => listItem(i.id, i.id === this.app.selectedItem,
      () => selectItem(i.id), [['×', 'Bỏ khỏi map', () => run(`map.remove ${i.id}`)]])));
  }

  drawSheets() {
    const { project: p, run } = this.app;
    $('sheets').replaceChildren(...p.sheets.map(s => listItem(s.name, s.name === p.selection.sheet, () => run(`use ${p.selection.model}/${s.name}`),
      [[s.visible ? '●' : '○', s.visible ? 'Ẩn' : 'Hiện', () => run(`sheet.set ${s.name} visible=${s.visible ? 0 : 1}`)],
        ['↑', 'Đưa ra trước', () => run(`sheet.set ${s.name} by=-0.1,0,0`)], ['↓', 'Đưa ra sau', () => run(`sheet.set ${s.name} by=0.1,0,0`)]])));
  }

  drawLayers() {
    const { project: p, run } = this.app, sheet = p.sheets.find(s => s.name === p.selection.sheet), list = $('layers');
    if (!sheet) return list.replaceChildren();
    const rows = sheet.layers.toReversed().map(l => listItem(l.name + (l.glow ? ' (phát sáng)' : ''), l.name === p.selection.layer,
      () => run(`use ${p.selection.model}/${sheet.name}/${l.name}`),
      [[l.visible ? '●' : '○', l.visible ? 'Ẩn' : 'Hiện', () => run(`layer.set ${l.name} visible=${l.visible ? 0 : 1}`)],
        ['☀', 'Bật hoặc tắt phát sáng', () => run(`layer.set ${l.name} glow=${l.glow ? 0 : 1}`)],
        ['↑', 'Lên trên', () => run(`layer.set ${l.name} move=1`)], ['↓', 'Xuống dưới', () => run(`layer.set ${l.name} move=-1`)],
        ['×', 'Xóa lớp', () => run(`layer.delete ${l.name}`)]]));
    const add = document.createElement('button');
    add.textContent = 'Thêm lớp';
    add.onclick = () => run(`layer.add lop_${sheet.layers.length + 1}`);
    list.replaceChildren(...rows, add);
  }

  drawProperties() {
    const { project: p, run, mode, selectedItem } = this.app, out = [];
    const title = text => { const h = document.createElement('h2'); h.textContent = text; out.push(h); };
    const vector = (value, send) => ['Sâu X', 'Ngang Y', 'Cao Z'].forEach((label, i) => out.push(field(label, 'number', value[i],
      v => send(value.map((old, k) => k === i ? v : old).join(',')), { step: 0.05 })));
    const item = mode === 'MAP' && p.items.find(i => i.id === selectedItem);
    const sheet = mode === 'WORKSHOP' && p.sheets.find(s => s.name === p.selection.sheet);
    if (item) {
      title(item.id);
      vector(item.at, v => run(`map.move ${item.id} at=${v}`));
      out.push(field('Xoay', 'number', item.yaw, v => run(`map.move ${item.id} yaw=${v}`), { step: 5 }));
      out.push(field('Phóng', 'number', item.scale, v => run(`map.move ${item.id} scale=${v}`), { step: 0.05, min: 0.05 }));
    } else if (sheet) {
      title(sheet.name);
      vector(sheet.at, v => run(`sheet.set ${sheet.name} at=${v}`));
      ['yaw', 'pitch', 'roll'].forEach((key, i) => out.push(field(['Xoay', 'Gập', 'Nghiêng'][i], 'number', sheet.rot[i],
        v => run(`sheet.set ${sheet.name} ${key}=${v}`), { step: 5 })));
      out.push(field('Cứng (va chạm)', 'checkbox', sheet.solid, v => run(`sheet.set ${sheet.name} solid=${v}`)));
      out.push(field('Màu mép cắt', 'color', sheet.rim, v => run(`sheet.set ${sheet.name} rim=${v}`)));
      title('Hình khối');
      for (const [key, label, name] of FORMS) out.push(field(label, 'number', sheet.form[name ?? key], v => run(`sheet.set ${sheet.name} ${key}=${v}`), { step: 0.01 }));
      const snap = document.createElement('button');
      snap.textContent = 'Hút vào mép gần nhất';
      snap.onclick = () => run(`sheet.snap ${sheet.name} radius=0.5`);
      const remove = document.createElement('button');
      remove.textContent = 'Bỏ tờ này';
      remove.onclick = () => run(`sheet.delete ${sheet.name}`);
      out.push(snap, remove);
    } else if (mode === 'MAP' || mode === 'WORKSHOP') {
      title('Thuộc tính');
      const note = document.createElement('p');
      note.textContent = mode === 'MAP' ? 'Bấm vào một vật để chọn.' : 'Bấm vào một tờ giấy để chọn.';
      out.push(note);
    }
    if (mode === 'WORKSHOP' && p.clips.length) {
      title('Chuyển động');
      for (const clip of p.clips) out.push(listItem(clip, clip === p.selection.clip, () => run(`anim.play ${clip === p.selection.clip ? '' : clip}`)));
    }
    $('props').replaceChildren(...out);
  }
}

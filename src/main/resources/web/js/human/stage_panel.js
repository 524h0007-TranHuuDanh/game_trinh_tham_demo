/** Bảng điều khiển diễn viên và hộp thoại. Mọi nút đều gửi lệnh giống như gõ trong CLI. */
const $ = id => document.getElementById(id);

export class StagePanel {
  constructor(app) {
    this.app = app;
    this.state = null;
    this.line = '';
    for (const tab of document.querySelectorAll('[data-tab]')) tab.onclick = () => this.open(tab.dataset.tab);
    $('actor-stop').onclick = () => this.send('act.stop');
    $('actor-talk').onclick = () => this.send('talk');
    $('actor-say').onsubmit = e => {
      e.preventDefault();
      const text = e.target.elements.text.value.trim().replaceAll('"', "'");
      if (text) this.send(`talk "${text}"`);
    };
    $('talk-close').onclick = () => this.send('talk.end');
    for (const turn of document.querySelectorAll('[data-turn]')) turn.onclick = () => this.send(`actor.turn ${turn.dataset.turn}`);
    addEventListener('keydown', e => { if (e.code === 'Escape' && this.line) this.send('talk.end'); });
    this.open('acts');
  }

  async send(line) {
    await this.app.run(line, true);
    this.app.canvas.focus();
  }

  open(name) {
    for (const tab of document.querySelectorAll('[data-tab]')) {
      tab.classList.toggle('on', tab.dataset.tab === name);
      $('tab-' + tab.dataset.tab).hidden = tab.dataset.tab !== name;
    }
  }

  button(box, label, title, line) {
    const b = $(box).appendChild(document.createElement('button'));
    b.textContent = label;
    b.title = title;
    b.onclick = () => this.send(line);
    return b;
  }

  /** Dựng nút từ danh sách engine gửi: thêm hành vi trong data là có nút ngay. */
  build({ sheet, acts, events, situations }) {
    for (const box of ['tab-acts', 'tab-faces', 'events', 'situations']) $(box).replaceChildren();
    $('actor-name').textContent = sheet.name;
    this.buttons = new Map();
    for (const a of acts) {
      if (a.auto) continue; // đi, chạy, nhảy đã gắn với phím
      this.buttons.set(a.id, this.button(a.action ? 'tab-acts' : 'tab-faces', a.name, a.facs ? `${a.code} · FACS ${a.facs}` : a.code, `act ${a.id}`));
    }
    for (const e of events) this.button('events', e.name, e.code, `event ${e.id}`);
    this.situations = new Map(situations.map(s => [s.id, this.button('situations', s.name, 'Bối cảnh', `situation ${s.id}`)]));
    this.name = sheet.name;
    this.state = null;
  }

  /** Nút sáng: đang làm. Viền đứt: bấm thì phải dừng việc khác. Mờ: bối cảnh không cho phép. */
  update(human) {
    const line = human?.line || '';
    if (line !== this.line) {
      this.line = line;
      $('talk').hidden = !line;
      $('talk-name').textContent = this.name || '';
      $('talk-line').textContent = line;
    }
    const key = human && JSON.stringify(human.state);
    if (!this.buttons || key === this.state) return;
    this.state = key;
    if (!human) return;
    const { doing, fit, on, text } = human.state;
    for (const [id, b] of this.buttons) {
      b.classList.toggle('on', doing.includes(id));
      b.dataset.fit = doing.includes(id) ? '' : fit[id] || '';
    }
    for (const [id, b] of this.situations) b.classList.toggle('on', on.includes(id));
    $('actor-doing').textContent = text || 'Đứng thư thả';
  }
}

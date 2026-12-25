import { button, make } from './studio/dom.js';
import { caseData } from './paper.js';
import { slipFace } from './casewall.js';

/**
 * Lời thoại lúc đang chơi (frame.talk) và việc cần làm của chương (frame.chapter).
 * Chỗ hỏi tự do (talk.ask): tự gõ câu hỏi, chạm chữ đã nhặt trong sổ tay, làm một cử chỉ, hay đưa một mẩu giấy.
 * Lúc nghe, chạm vào chữ nào là nhặt chữ đó; không có gì được tô sẵn. Q khi đang nghe: "Khoan đã".
 * Chữ đặt thẳng lên cảnh như phụ đề, không khung hộp. Space/E: câu kế; phím số: chọn câu đáp.
 */
export class Dialog {
  constructor(stage, run) {
    this.run = run;
    this.box = make('div', { id: 'dialog', hidden: true });
    this.goal = make('div', { id: 'chapter', hidden: true });
    this.aside = make('p', { id: 'aside', hidden: true });
    stage.append(this.box, this.goal, this.aside);
    this.seen = '';
    addEventListener('keyup', e => { if (e.code === 'KeyE' && this.talk?.hold) this.release(); });
    addEventListener('keydown', e => {
      if (!this.talk) return;
      if (this.talk.ask) return this.typing(e);
      if (this.talk.hold) {
        if (e.code !== 'KeyE') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) this.grip();
        return;
      }
      const number = Number(e.key), choices = this.talk.choices.length;
      if (choices && number >= 1 && number <= choices) this.run(`talk.choose ${number}`);
      else if (this.talk.doubt && e.code === 'KeyQ') { if (!e.repeat) this.run('talk.doubt'); }
      else if (!choices && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) this.run('talk.next');
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }

  show(talk, chapter, aside) {
    this.talk = talk;
    const key = JSON.stringify([talk, chapter, aside]);
    if (key === this.seen) return;
    this.seen = key;
    this.goal.hidden = !chapter || !!talk;
    this.aside.hidden = !aside || !!talk;
    if (aside) this.aside.replaceChildren(...(aside.who ? [make('b', { textContent: aside.who })] : []), aside.text);
    if (chapter) this.goal.replaceChildren(make('b', { textContent: chapter.title }), make('span', { textContent: chapter.goal }));
    this.box.hidden = !talk;
    if (!talk) return;
    this.box.classList.toggle('asking', !!talk.ask);
    this.box.classList.toggle('giving', !!talk.show);
    this.box.classList.toggle('rushed', !!talk.limit);
    this.box.classList.toggle('holding', !!talk.hold);
    this.box.style.setProperty('--limit', `${talk.limit}s`);
    if (talk.show) return void this.give(talk);
    if (talk.hold) return this.hand(talk);
    if (talk.ask) return this.desk(talk);
    this.box.replaceChildren(...(talk.choices.length
      ? [...(talk.limit ? [make('i', { className: 'clock' })] : []), ...talk.choices.map((text, i) => button(`${i + 1}. ${text}`, () => this.run(`talk.choose ${i + 1}`)))]
      : [make('b', { textContent: talk.who }), ...(talk.struck ? [make('s', { textContent: talk.struck })] : []), this.words(talk), this.foot(talk)]));
    this.box.onclick = talk.choices.length ? null : () => this.run('talk.next');
  }

  /** Câu đang nghe, chữ nào cũng chạm được. */
  words(talk) {
    const p = make('p', { className: talk.struck ? 'other' : '' });
    if (!talk.bits) p.textContent = talk.text;
    else p.append(...talk.bits.flatMap((bit, i) => {
      const word = make('span', { textContent: bit });
      word.onclick = e => {
        e.stopPropagation();
        word.classList.toggle('kept');
        this.run(`talk.keep ${bit.replace(/["=;]/g, '')}`);
      };
      return i ? [' ', word] : [word];
    }));
    return p;
  }

  foot(talk) {
    const hint = make('small', { textContent: 'Space · tiếp' });
    if (!talk.doubt) return hint;
    const wait = button('Khoan đã', () => this.run('talk.doubt'));
    wait.addEventListener('click', e => e.stopPropagation());
    return make('div', { className: 'foot' }, wait, hint);
  }

  /** Phím bấm ở chỗ hỏi: gõ thẳng vào ô, Enter là hỏi; game không được nghe ké. */
  typing(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.key === 'Enter' && e.target === this.field) {
      e.preventDefault();
      this.askNow();
    } else if (e.target !== this.field && e.key.length === 1) this.field?.focus();
  }

  askNow() {
    const text = this.field.value.replace(/["=\n;]+/g, ' ').trim();
    if (!text) return;
    this.field.value = '';
    this.run(`talk.ask ${text}`);
  }

  desk(talk) {
    this.box.onclick = null;
    const typed = this.field?.isConnected ? this.field.value : '';
    this.field = make('input', { type: 'text', maxLength: 90, autocomplete: 'off', placeholder: 'Hỏi bằng lời của mình', value: typed, enterKeyHint: 'send' });
    this.field.setAttribute('aria-label', 'Câu hỏi');
    const { words, ways, slips } = talk.ask;
    const notes = words.map(w => button(w, () => {
      this.field.value = `${this.field.value.trim()} ${w}`.trim();
      this.field.focus();
    }));
    this.box.replaceChildren(
      make('div', { className: 'say' }, this.field, button('Hỏi', () => this.askNow())),
      ...(notes.length ? [make('div', { className: 'notes' }, ...notes)] : []),
      make('div', { className: 'ways' }, ...ways.map((w, i) => button(w, () => this.run(`talk.gesture ${i + 1}`))),
        ...(slips ? [button('Đưa một mẩu giấy', () => this.run('talk.offer'))] : []), button('Thôi, không hỏi nữa', () => this.run('talk.next'))));
    if (matchMedia('(pointer: fine)').matches) this.field.focus(); // điện thoại thì đừng bật bàn phím che mất mặt người ta
  }

  /** Giữ phím E (hay giữ ngón tay): đủ giây thì là câu một, buông sớm là câu hai. */
  hand(talk) {
    const press = button(`Giữ E · ${talk.choices[0]}`, () => {});
    press.style.setProperty('--hold', `${talk.hold}s`);
    press.onpointerdown = () => this.grip();
    press.onpointerup = press.onpointerleave = () => this.release();
    this.box.onclick = null;
    this.box.replaceChildren(press);
  }

  grip() {
    if (this.gripping) return;
    this.box.classList.add('gripped');
    this.gripping = setTimeout(() => this.settle(1), this.talk.hold * 1000);
  }

  release() { if (this.gripping) this.settle(2); }

  settle(number) {
    clearTimeout(this.gripping);
    this.gripping = 0;
    this.box.classList.remove('gripped');
    this.run(`talk.choose ${number}`);
  }

  /** Chìa giấy: những mẩu đang ghim cầm xoè ra, bấm mẩu nào là đưa mẩu đó. Câu chót trong danh sách là để thôi. */
  async give(talk) {
    this.box.onclick = null;
    const asked = this.seen, data = await caseData();
    if (this.seen !== asked) return; // mỗi khung hình gửi một bản lời thoại mới, nên so theo nội dung
    const last = talk.choices.length, pick = i => () => this.run(`talk.choose ${i + 1}`);
    const slips = data.slips.slice(0, last - 1).map((slip, i) => {
      const node = slipFace(slip, data.hands, i);
      Object.assign(node, { onclick: pick(i), tabIndex: 0, onkeydown: e => { if (e.key === 'Enter') pick(i)(); } });
      node.setAttribute('role', 'button');
      return node;
    });
    this.box.replaceChildren(make('div', { className: 'fan' }, ...slips), button(talk.choices[last - 1], pick(last - 1)));
  }
}

/**
 * Lựa chọn lúc cảnh đang đợi: chữ trần ở đáy màn hình như phụ đề, bấm vào hoặc gõ số.
 * run: hàm gửi lệnh cho engine.
 */
export class Talk {
  constructor(run) {
    this.run = run;
    this.list = Object.assign(document.createElement('ol'), { id: 'choices', hidden: true });
    document.body.append(this.list);
    this.choices = [];
    this.shown = '';
  }

  show(choices) {
    const text = choices.map(c => c.id).join();
    if (text === this.shown) return;
    this.shown = text;
    this.choices = choices;
    this.list.hidden = !choices.length;
    this.list.replaceChildren(...choices.map((c, i) => {
      const item = document.createElement('li'), pick = Object.assign(document.createElement('button'), { textContent: c.text, onclick: () => this.pick(i) });
      pick.type = 'button';
      pick.dataset.key = i + 1;
      item.append(pick);
      return item;
    }));
  }

  pick(i) {
    const choice = this.choices[i];
    if (!choice) return;
    this.show([]);
    this.run(`cut.choose ${choice.id}`);
  }

  /** Phím số 1..9 chọn luôn; trả về true nếu đã dùng phím này. */
  key(e) {
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (!n || !this.choices[n - 1]) return false;
    e.preventDefault();
    if (!e.repeat) this.pick(n - 1);
    return true;
  }
}

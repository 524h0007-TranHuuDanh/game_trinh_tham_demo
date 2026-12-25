import { make } from './studio/dom.js';

/** Điện thoại giơ lên chụp lén lúc đang bám theo người khác (frame.tail): nút chụp, số kiểu còn lại, tấm vừa chụp. */
export class Lens {
  constructor(stage, run) {
    this.run = run;
    this.shutter = make('button', { type: 'button', title: 'Chụp (C)' });
    this.shutter.setAttribute('aria-label', 'Chụp một kiểu');
    this.shutter.onclick = () => this.shoot();
    this.left = make('span');
    this.note = make('p');
    this.flash = make('i');
    this.box = make('div', { id: 'lens', hidden: true }, this.flash, this.note, this.shutter, this.left);
    stage.append(this.box);
    this.taken = 0;
  }

  show(tail) {
    this.tail = tail;
    this.box.hidden = !tail;
    if (!tail) return void (this.taken = 0);
    this.box.classList.toggle('watched', tail.watched);
    this.shutter.disabled = tail.shots <= 0;
    this.left.textContent = tail.shots > 0 ? `C · còn ${tail.shots} kiểu` : 'Hết chỗ lưu';
    if (tail.taken === this.taken) return;
    this.taken = tail.taken;
    if (!tail.taken) return;
    this.note.textContent = tail.text;
    for (const node of [this.flash, this.note]) { // chạy lại hiệu ứng từ đầu
      node.classList.remove('on');
      void node.offsetWidth;
      node.classList.add('on');
    }
  }

  shoot() {
    if (!this.tail || this.tail.shots <= 0) return false;
    this.run('tail.shoot');
    return true;
  }
}

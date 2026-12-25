import { command } from './api.js';
import { make } from './studio/dom.js';

/** Màn kết (data/story/ket.json): khung hình mở ra hết cỡ, rồi từng câu đếm lại những gì người chơi đã làm. */
export class Ending {
  constructor() { this.seen = undefined; }

  /** tally chỉ có khi truyện đã hết; trang mở lại sau khi đã xem thì không chiếu nữa. */
  watch(tally, talking) {
    const over = !!tally;
    if (this.seen === undefined) this.seen = over;
    if (!over) this.seen = false;
    if (!over || this.seen || talking) return;
    this.seen = true;
    this.play(tally);
  }

  async play(tally) {
    const said = await command('data.get story/ket');
    if (!said.ok) return;
    const { wait, lines } = JSON.parse(said.message), page = make('div', { id: 'ending' }), sleep = s => new Promise(r => { setTimeout(r, s * 1000); });
    document.body.classList.add('ending'); // hết truyện rồi: dọn hết nút, chỉ còn con hẻm
    await sleep(wait);
    document.body.append(page);
    for (const l of lines) {
      if (l.need && !tally[l.need]) continue;
      if (l.ket && !l.ket.split(' ').includes(tally.ket)) continue;
      const p = make('p', { textContent: l.text.replace(/\{(\w+)\}/g, (_, k) => Number(tally[k] ?? 0).toLocaleString('vi-VN')), className: l.last ? 'last' : '' });
      page.replaceChildren(p);
      await sleep(l.last ? 7 : 2.6 + l.text.length * 0.06);
    }
    page.classList.add('gone');
    await sleep(3);
    page.remove();
    document.body.classList.remove('ending');
  }
}

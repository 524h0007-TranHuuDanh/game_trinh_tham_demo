import { make } from './studio/dom.js';

const ARRIVE = 24000; // chừng này mili giây sau màn tên thì mọi thứ trên màn hình mới hiện đủ

/** Màn mở đầu phủ lên căn phòng đang sống: tên game và một câu dẫn; bấm hay gõ phím bất kỳ thì vào chơi. */
export function titleScreen(life) {
  const node = make('div', { id: 'title-screen' },
    make('h1', { textContent: 'Phòng của Khải' }),
    make('p', { textContent: 'Có những người, mình cứ tưởng lúc nào cũng còn đó.' }),
    make('span', { textContent: `Ngày ${life.day} · ${life.time}` }),
    make('small', { textContent: 'Bấm để vào' }));
  const stage = document.body.classList;
  stage.add('titled');
  const leave = e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    removeEventListener('keydown', leave, true);
    node.classList.add('gone');
    // căn phòng trước, rồi mới tới nút bấm, tên chương, đồng hồ, sau cùng là thanh chỉ số
    stage.replace('titled', 'arriving');
    setTimeout(() => stage.remove('arriving'), ARRIVE);
    setTimeout(() => node.remove(), 900);
  };
  node.onclick = leave;
  addEventListener('keydown', leave, true);
  document.body.append(node);
}

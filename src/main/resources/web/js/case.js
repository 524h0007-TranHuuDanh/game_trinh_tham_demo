import { button, make } from './studio/dom.js';
import { write } from './hand.js';
import { caseData } from './paper.js';

const SVG = 'http://www.w3.org/2000/svg';

/** Bảng ghim lúc đã có chuyện để tìm: các mối ghim bằng kim, chọn mối đầu tiên là bắt đầu điều tra. */
export function caseBoard(room, board, marks) {
  const said = make('p', { className: 'case-said', textContent: marks.includes(board.mark) ? board.begun ?? '' : board.ask ?? '' });
  const cork = make('div', { className: 'cork' }, make('h3', { textContent: board.head ?? '' }), ...board.leads.map((lead, i) => {
    const card = button('', () => {
      for (const other of cork.querySelectorAll('.lead')) other.classList.remove('on');
      card.classList.add('on');
      said.textContent = lead.say;
      if (!marks.includes(board.mark)) {
        marks.push(board.mark);
        room.run(`story.mark ${board.mark}`);
      }
    });
    card.className = 'lead';
    card.style.setProperty('--tilt', `${(i * 47 % 9) - 4}deg`);
    card.append(make('b', { textContent: lead.name }), make('small', { textContent: lead.note }));
    return card;
  }));
  return { title: 'Bảng ghim', kind: 'case', body: make('div', { className: 'case' }, cork, said), hint: 'Chọn một tờ để lần theo' };
}

/** Hình một món: d là nét chính có tô màu, lines là nét mảnh vẽ thêm bên trong. */
const sketch = item => {
  const g = document.createElementNS(SVG, 'g');
  for (const [d, cls] of [[item.draw, ''], [item.lines, 'thin']]) {
    if (!d) continue;
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', cls);
    if (!cls) path.setAttribute('fill', item.color);
    g.append(path);
  }
  return g;
};

/**
 * Bày lại một góc bàn: cầm món nào rồi đặt đâu cũng được, món tự trượt về đúng chỗ cũ.
 * Không ai nói vì sao; xong thì người nhờ mới lên tiếng.
 * desk.plan: nét vẽ sẵn trên giấy (tường, cửa, gạch); có thì cả tấm thành tờ sơ đồ vẽ tay thay cho mặt bàn.
 */
export function rebuild(room, desk, marks) {
  const sheet = document.createElementNS(SVG, 'svg'), tray = make('nav'), said = make('p', { className: 'case-said', textContent: desk.ask ?? '' });
  sheet.setAttribute('viewBox', `0 0 ${desk.w} ${desk.h}`);
  sheet.setAttribute('class', `desk-top${desk.plan ? ' plan' : ''}`);
  for (const [cls, d] of Object.entries(desk.plan ?? {})) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('class', cls);
    path.setAttribute('d', d);
    sheet.append(path);
  }
  const done = marks.includes(desk.mark);
  let held = null, left = desk.items.length;
  const hands = caseData().then(d => d.hands);
  const label = text => { const span = make('span'); hands.then(h => write(span, text, h.toi)); return span; };

  const put = (item, from) => {
    const g = sketch(item), name = document.createElementNS(SVG, 'title');
    name.textContent = item.name;
    g.prepend(name);
    g.style.transform = `translate(${from[0]}px, ${from[1]}px)`;
    sheet.append(g);
    requestAnimationFrame(() => requestAnimationFrame(() => g.style.transform = `translate(${item.at[0]}px, ${item.at[1]}px)`));
  };
  sheet.addEventListener('click', e => {
    if (!held) return;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(sheet.getScreenCTM().inverse());
    put(held.item, [at.x, at.y]);
    held.chip.remove();
    held = null;
    if (--left) return;
    said.textContent = desk.done;
    if (!marks.includes(desk.mark)) room.run(`story.mark ${desk.mark}`);
  });
  if (done) {
    for (const item of desk.items) put(item, item.at);
    said.textContent = desk.after ?? desk.done;
  } else for (const item of [...desk.items].sort((a, b) => a.name.localeCompare(b.name))) {
    const chip = button('', () => {
      for (const other of tray.children) other.classList.remove('on');
      chip.classList.add('on');
      held = { item, chip };
    });
    const icon = document.createElementNS(SVG, 'svg');
    icon.setAttribute('viewBox', '-40 -32 80 64');
    icon.append(sketch(item));
    chip.append(icon, label(item.name));
    tray.append(chip);
  }
  return { title: desk.title, kind: 'case', body: make('div', { className: `case rebuild${desk.plan ? ' planned' : ''}` }, sheet, tray, said), hint: done ? '' : desk.plan ? 'Chọn một món rồi chạm lên tờ giấy' : 'Chọn một món rồi chạm lên bàn' };
}

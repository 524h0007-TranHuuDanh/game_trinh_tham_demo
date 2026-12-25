import { button, make } from './studio/dom.js';
import { desktop } from './games/desktop.js';
import { phone } from './phone.js';
import { icon } from './icons.js';
import { caseBoard, rebuild } from './case.js';
import { basket, paperPanel, readPaper } from './paper.js';
import { caseWall } from './casewall.js';


/**
 * Những thứ Khải cầm lên xem. Mỗi thứ tự vẽ đúng hình dạng món đồ (điện thoại, máy tính, tấm ảnh, tờ giấy, sách),
 * không có khung hộp thoại. Chữ, ảnh, danh sách đều lấy từ data/room nên sửa được trên engine.
 */
export function panelBody(room, type, id) {
  const data = room.data, panels = data.panels ?? {};
  if (type === 'computer') return laptop(desktop(room, panels.computer ?? { apps: [], pages: [] }, id));
  if (type === 'photo') return photo(room, { ...(panels[id] ?? panels.photo), ...room.app.frame?.story?.photo }); // truyện đổi chữ sau ảnh
  if (type === 'books') return books(room, panels.books ?? { books: [] });
  if (type === 'doc') return paperPanel(room, data.objects[id].doc);
  if (type === 'basket') return basket(room);
  if (type === 'phone') return phone(room, panels.phone ?? { contacts: [] });
  if (type === 'bag') {
    const body = make('div', { className: 'bag' }, ...Object.entries(data.items ?? {}).map(([item, info]) => {
      const pick = button('', () => room.useItem(item));
      pick.append(icon(info.icon), make('small', { textContent: info.name }));
      return pick;
    }));
    return { title: 'Túi đồ', body, keys: code => code === 'KeyE' && room.close() };
  }
  const note = panels[id] ?? {}, marks = room.app.frame?.marks ?? [];
  if (type === 'rebuild') return rebuild(room, note, marks);
  if (note.case && marks.includes(note.mark)) return caseWall(room);
  if (note.leads && marks.includes(note.after)) return caseBoard(room, note, marks);
  return { title: data.objects?.[id]?.name ?? 'Ghi chép', kind: 'poster',
    body: make('article', {}, make('h3', { textContent: note.title ?? '' }), ...(note.lines ?? []).map(t => make('p', { textContent: t }))) };
}

/** Bọc màn hình máy vào thân laptop: nắp có mắt camera, đế máy bên dưới. */
function laptop(screen) {
  const body = make('div', { className: 'laptop' }, make('div', { className: 'laptop-lid' }, screen.body), make('div', { className: 'laptop-base' }));
  return { ...screen, body };
}

/** Tấm ảnh trên bàn: chỉ có tấm ảnh, bấm thì lật ra mặt sau. */
function photo(room, info) {
  let back = false;
  const front = make('div', { className: 'face' }), rear = make('div', { className: 'face back' }, make('p', { textContent: info.back ?? '' }));
  const image = make('img', { src: `/api/sprite/${info.front}`, alt: info.name ?? 'Khải và Linh', title: info.date ?? '' });
  image.onerror = () => front.replaceChildren(make('p', { textContent: 'Chưa có ảnh ở data/sprites/' + info.front }));
  front.append(image);
  const card = make('div', { className: 'snapshot' }, front, rear);
  const flip = () => { back = !back; card.classList.toggle('turned', back); };
  const recall = () => {
    if (back) return;
    if (!info.cutscene) return;
    room.close();
    room.run(`cut.play ${info.cutscene}`);
  };
  card.onclick = flip;
  return { title: 'Bức ảnh', body: card, hint: 'E · lật ảnh' + (info.cutscene ? '     R · nhớ lại' : ''), keys: code => { if (code === 'KeyE') flip(); if (code === 'KeyR') recall(); } };
}

/** Kệ sách: các gáy sách dựng thành hàng, chọn cuốn nào thì cuốn đó mở ra bên dưới. */
function books(room, { books = [] }) {
  const left = make('h3'), right = make('p'), open = make('div', { className: 'open-book', hidden: true }, make('div', {}, left), make('div', {}, right));
  const loose = make('div');
  const shelf = make('nav', {}, ...books.map((b, i) => {
    const spine = button(b.title, () => {
      left.textContent = b.title;
      right.textContent = b.text;
      open.hidden = !!b.doc;
      loose.replaceChildren();
      if (b.doc) readPaper(room, b.doc, loose); // cuốn này đọc được từng dòng
      for (const other of shelf.children) other.classList.toggle('on', other === spine);
    });
    spine.style.setProperty('--hue', (i * 67 + 12) % 360);
    return spine;
  }));
  return { title: 'Kệ sách', body: make('div', { className: 'shelf' }, shelf, open, loose), hint: 'Chọn một gáy sách' };
}

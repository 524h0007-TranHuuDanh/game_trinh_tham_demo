import { button, make } from './studio/dom.js';
import { icon } from './icons.js';
import { cityMap } from './citymap.js';
import { caseData, readPaper } from './paper.js';

/* Ứng dụng: tên và hình nét. */
const APPS = { messages: ['Tin nhắn', 'chat'], food: ['Đặt món', 'food'], shop: ['Mua đồ', 'shop'], contacts: ['Danh bạ', 'person'], map: ['Bản đồ', 'map'], web: ['Tra cứu', 'globe'], notes: ['Hồ sơ', 'page'] };

/**
 * Điện thoại của Khải: màn hình chính với các ứng dụng, tin nhắn của mạch truyện, đặt món, mua đồ, danh bạ.
 * Nội dung vẽ lại theo khung hình mới nhất của engine.
 */
export function phone(room, { contacts = [] }) {
  const frame = () => room.app.frame ?? {};
  const clock = make('time'), view = make('div', { className: 'phone-view' }), note = make('p', { className: 'phone-note' });
  let app = 'home';

  const send = async line => {
    const result = await room.run(line);
    if (result?.message && !line.startsWith('story.')) note.textContent = result.message; // câu trả lời đã hiện trong hộp tin
    draw();
  };
  const go = next => {
    app = next;
    note.textContent = '';
    draw();
  };
  const row = (title, detail, side, act) => {
    const node = act ? button('', act) : make('div');
    node.className = 'phone-row';
    node.append(make('span', {}, make('b', { textContent: title }), make('small', { textContent: detail ?? '' })), make('em', { textContent: side ?? '' }));
    return node;
  };
  const empty = text => [make('p', { className: 'phone-empty', textContent: text })];

  let mapParts = null; // giữ nguyên tờ bản đồ (và chỗ đang chọn) khi điện thoại vẽ lại
  const typed = {}; // tin -> những chữ đã chọn
  // bàn phím: mỗi lượt ba chữ Khải hay gõ, ghép thành câu rồi gửi
  const keyboard = m => {
    const words = typed[m.id] ??= [];
    const line = make('p', { className: 'sms-draft', textContent: words.join(' ') });
    const bar = make('div', { className: 'sms-keys' }, ...(m.words[words.length] ?? []).map(w => button(w, () => { words.push(w); draw(); })));
    const act = make('div', { className: 'sms-act' },
      ...(words.length ? [button('⌫', () => { words.pop(); draw(); }, 'Xoá chữ'), button('Gửi', () => send(`story.type ${m.id} ${words.join(' ')}`))] : []));
    return [line, bar, act];
  };
  // tra cứu: gõ chữ, bấm một trang để đọc, đọc rồi thì trang nằm lại trong hồ sơ
  const word = make('input', { type: 'search', placeholder: 'Gõ để tìm', autocomplete: 'off' }), page = make('div', { className: 'phone-page' });
  word.setAttribute('aria-label', 'Tìm trên mạng');
  const look = async () => {
    if (word.value.trim().length < 2) return;
    const said = await room.app.run(`case.search ${word.value.trim()}`, true), found = (await caseData()).results;
    page.replaceChildren(...(found.length ? found.map(r => row(r.title, r.site, '', () => readPaper(room, r.id, page))) : empty(said.message)));
  };
  word.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') look(); });
  const findBar = make('div', { className: 'phone-find' }, word, button('Tìm', look));
  const stack = make('div', { className: 'phone-page' });
  const papers = async () => {
    const docs = (await caseData()).docs;
    stack.replaceChildren(...(docs.length ? docs.toReversed().map(d => row(d.title, d.site, '', () => readPaper(room, d.id, stack))) : empty('Chưa có gì.')));
  };
  let digits = '';
  const screens = {
    web: () => [findBar, page],
    notes: () => { papers(); return [stack]; },
    dial: () => [make('p', { className: 'phone-digits', textContent: digits || ' ' }),
      make('div', { className: 'phone-keys' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'Gọi'].map(k => button(k, async () => {
        if (k === '⌫') digits = digits.slice(0, -1);
        else if (k !== 'Gọi') digits = (digits + k).slice(0, 11);
        else if (digits) {
          room.run('room.idle Nghe điện thoại');
          const said = await room.app.run(`case.dial ${digits}`, true);
          if (room.app.frame?.talk || said.message === 'Có người bắt máy') return room.close();
          note.textContent = said.message;
          return;
        }
        note.textContent = '';
        draw();
      })))],
    map: () => mapParts ??= cityMap(door => { room.close(); room.run(`room.use ${door}`); }, id => { room.close(); room.run(`city.go ${id}`); }),
    home: () => {
      const unread = frame().story?.unread;
      return [make('div', { className: 'phone-date' }, make('b', { textContent: frame().life?.time ?? '' }), make('span', { textContent: `Ngày ${frame().life?.day ?? 1}` })),
        make('nav', { className: 'phone-apps' }, ...Object.entries(APPS).map(([id, [name, drawing]]) => {
          const tile = make('i', {}, icon(drawing));
          if (id === 'messages' && unread) tile.append(make('u', { textContent: unread }));
          const open = button('', () => go(id));
          open.append(tile, make('span', { textContent: name }));
          return open;
        }))];
    },
    messages: () => {
      const inbox = frame().story?.inbox ?? [];
      if (!inbox.length) return empty('Chưa có tin nhắn.');
      return inbox.flatMap(m => [make('small', { className: 'sms-head', textContent: `${m.from} · ngày ${m.day}` }),
        make('p', { className: 'sms', textContent: m.text }),
        ...(!m.mine && m.answer && !m.choices.length && !m.words ? [make('small', { className: 'sms-head', textContent: 'Chưa trả lời' }), make('p', { className: 'sms', textContent: m.answer })] : m.mine ? [make('p', { className: 'sms mine', textContent: m.mine }), make('p', { className: 'sms', textContent: m.answer })]
          : m.words ? keyboard(m)
          : [make('div', { className: 'sms-choices' }, ...m.choices.map(c => button(c.text, () => send(`story.reply ${m.id} ${c.id}`))))])]);
    },
    food: () => {
      const life = frame().life;
      return [...empty(life?.order || `Ví còn ${life?.wallet}k`),
        ...(life?.menu ?? []).map(d => row(d.name, d.note ?? 'Giao tận cửa', `${d.price}k`, () => send(`food.order ${d.id}`)))];
    },
    shop: () => {
      const life = frame().life;
      return [...empty(`Ví còn ${life?.wallet}k. ${life?.bills ?? ''}`),
        ...(life?.debt ? [row('Trả nợ tiền nhà', 'Trả để có mạng lại', `${life.debt}k`, () => send('bills.pay'))] : []),
        ...(life?.shop ?? []).map(i => i.owned ? row(i.name, i.note, '✓ đã có') : row(i.name, i.note, `${i.price}k`, () => send(`shop.buy ${i.id}`)))];
    },
    contacts: () => [row('Bàn phím số', '', '', () => go('dial')), ...contacts.map(c => {
      const line = row(c.name, '', '', () => {
        note.textContent = `Đang gọi ${c.name}… không ai bắt máy.`;
        room.run('room.idle Nghe điện thoại');
      });
      line.lastChild.append(icon('call'));
      return line;
    })],
  };

  const title = make('header', {}, button('‹', () => go('home'), 'Về màn hình chính'), make('b'));
  const draw = () => {
    clock.textContent = frame().life?.time ?? '';
    title.hidden = app === 'home';
    title.lastChild.textContent = app === 'dial' ? 'Bàn phím số' : APPS[app]?.[0] ?? '';
    view.dataset.app = app;
    view.replaceChildren(...screens[app]());
    if (app === 'messages') {
      view.scrollTop = view.scrollHeight;
      if (frame().story?.unread) room.run('story.read');
    }
  };
  draw();
  // tin mới, giờ hay đơn hàng đổi trong lúc đang mở thì vẽ lại
  const key = () => JSON.stringify([frame().story, frame().life?.time, frame().life?.wallet, frame().life?.order]);
  let seen = key();
  const timer = setInterval(() => { if (key() !== seen) { seen = key(); if (!['web', 'notes', 'dial'].includes(app)) draw(); } }, 500);

  const body = make('div', { className: 'phone' }, make('div', { className: 'phone-screen' },
    make('div', { className: 'phone-status' }, clock, make('i'), make('span', { textContent: '▂▄▆  ▮' })),
    title, view, note, button('', () => go('home'), 'Về màn hình chính')));
  body.firstChild.lastChild.className = 'phone-home';
  return {
    title: 'Điện thoại', body,
    escape: () => app !== 'home' && (go('home'), true),
    dispose: () => clearInterval(timer),
  };
}

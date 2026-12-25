import { button, make, quote } from '../studio/dom.js';

/**
 * Cột lên sóng bên phải màn hình máy tính: mở đầu thì chọn lời chào và trò, đang phát thì khung chat,
 * thử thách, tắt sóng; hết sóng thì bảng tổng kết. Luật nằm ở engine, ở đây chỉ vẽ frame.stream và gửi lệnh.
 */
export function livePanel(room, cam) {
  const body = make('div', { className: 'live-body' }), said = make('p', { className: 'live-said' });
  const node = make('aside', { className: 'pc-live' }, cam, said, body);
  let seen = '', chosen = '', menu = 0;

  const send = line => room.run(line);
  const row = (...items) => make('div', { className: 'live-row' }, ...items);

  /** Đoạn dẫn vào vai: chào khán giả bằng câu nào, rồi chơi trò gì. */
  const intro = s => {
    const openers = s.openers.map(o => button(o.label, () => { chosen = o.id; draw(s); }));
    openers.forEach((b, i) => b.classList.toggle('on', s.openers[i].id === chosen));
    const games = s.games.map(g => button(g.name, () => send(`stream.start ${chosen} ${g.id}`)));
    games.forEach(b => { b.disabled = !chosen; });
    return [make('h4', { textContent: 'Sắp lên sóng' }),
      make('p', { textContent: `${s.followers} người theo dõi · ví ${s.money}k. Hít một hơi… chào khán giả sao đây?` }),
      ...openers, make('p', { textContent: chosen ? 'Rồi chơi gì?' : 'Chọn lời chào trước.' }), ...games];
  };

  const summary = s => {
    const x = s.summary;
    const line = (name, value) => row(make('span', { textContent: name }), make('b', { textContent: value }));
    return [make('h4', { textContent: 'Hết sóng' }), line('Đỉnh người xem', x.peak), line('Trung bình', x.average), line('Donate', `${x.money}k`),
      line('Tin nhắn', x.messages), line('Cấm đúng', x.right), line('Cấm nhầm', x.wrong),
      line('Theo dõi', `${x.followers} (${x.gained >= 0 ? '+' : ''}${x.gained})`), line('Ví', `${x.total}k`)];
  };

  const live = s => {
    const list = make('div', { className: 'live-chat' }, ...s.chat.map(m => {
      const line = make('div', { className: m.amount ? 'live-msg gift' : 'live-msg' });
      if (m.name) {
        const who = button(m.name, () => { menu = menu === m.id ? 0 : m.id; draw(s); });
        who.style.color = m.colour;
        who.disabled = m.banned;
        line.append(who);
      }
      if (m.amount) line.append(make('b', { textContent: ` ${m.amount}k ` }));
      line.append(make('span', { textContent: m.text }));
      if (menu === m.id && !m.banned) line.append(row(...[['Trả lời', 'reply'], ['Cảnh cáo', 'warn'], ['Cấm', 'ban']]
        .map(([label, verb]) => button(label, () => { menu = 0; send(`stream.${verb} ${quote(m.name)}`); }))));
      return line;
    }));
    const c = s.challenge;
    const challenge = c && make('div', { className: 'live-challenge' },
      make('b', { textContent: `${c.from} · ${c.amount}k` }), make('p', { textContent: c.text }),
      c.accepted ? make('p', { textContent: `Đang làm ${c.done}/${c.count} · còn ${c.left}s` })
        : row(button('Nhận', () => send('stream.donate accept')), button('Thôi', () => send('stream.donate refuse'))));
    queueMicrotask(() => { list.scrollTop = list.scrollHeight; });
    return [row(make('b', { className: 'live-on', textContent: '● LIVE' }), make('span', { textContent: `${s.viewers} đang xem · ${s.money}k` }),
      button('Tắt sóng', () => send('stream.end'))), challenge || '', list];
  };

  const draw = s => body.replaceChildren(...(s.phase === 'live' ? live(s) : s.phase === 'summary' && !chosen ? [...summary(s), button('Buổi mới', () => { chosen = s.openers[0].id; draw(s); })] : intro(s)));

  return {
    node,
    update(s) {
      if (!s) return;
      if (said.textContent !== s.said) said.textContent = s.said;
      // chỉ vẽ lại khi có gì đổi, để nút đang bấm không bị thay giữa chừng
      const key = JSON.stringify([s.phase, s.viewers, s.money, s.chat?.at(-1)?.id, s.challenge, s.chat?.filter(m => m.banned).length]);
      if (key === seen) return;
      seen = key;
      if (s.phase === 'live') chosen = '';
      draw(s);
    },
  };
}

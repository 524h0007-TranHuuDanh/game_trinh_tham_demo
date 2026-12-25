import { button, make } from '../studio/dom.js';

const face = name => make('i', { className: 'face', textContent: name.split(' ').at(-1)[0] ?? '?', style: `--hue:${[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)}` });

/** Mạng xã hội trên máy Khải (data/story/xa_hoi): bài có "after" chỉ hiện khi mốc truyện đã qua. */
export function social(body, app) {
  const view = make('div', { className: 'case-view feed' });
  body.classList.add('web');
  body.append(view);
  app.run('data.get story/xa_hoi', true).then(result => {
    if (!result?.ok) return;
    const posts = JSON.parse(result.message).posts.filter(p => !p.after || app.frame?.marks?.includes(p.after));
    view.replaceChildren(...posts.map(p => {
      let liked = !!p.seen?.includes('thích');
      const like = button('', () => { liked = !liked; name(); });
      const name = () => { like.textContent = `${liked ? '♥' : '♡'} ${p.likes + (liked ? 1 : 0)}`; };
      name();
      return make('article', {}, make('header', {}, face(p.who), make('b', { textContent: p.who }), make('small', { textContent: p.when })),
        make('p', { textContent: p.text }), like, ...(p.seen ? [make('small', { className: 'seen', textContent: p.seen })] : []),
        ...(p.said ?? []).map(([who, text]) => make('p', { className: 'reply' }, make('b', { textContent: who + ' ' }), text)));
    }));
  });
  return {};
}

/** Trò chuyện trên máy: cùng hộp tin với điện thoại, chia theo người gửi. */
export function chat(body, room) {
  const people = make('nav'), talk = make('div', { className: 'chat-lines' });
  let who = null, seen = '';
  body.classList.add('web', 'pc-chat');
  body.append(people, talk);
  const draw = () => {
    const inbox = room.app.frame?.story?.inbox ?? [], names = [...new Set(inbox.map(m => m.from))];
    who ??= names.at(-1);
    people.replaceChildren(...names.toReversed().map(n => {
      const node = button('', () => { who = n; draw(); });
      node.append(face(n), n);
      node.classList.toggle('on', n === who);
      return node;
    }));
    talk.replaceChildren(...(names.length ? inbox.filter(m => m.from === who).flatMap(m => [
      make('small', { textContent: `Ngày ${m.day}` }), make('p', { className: 'sms', textContent: m.text }),
      ...(m.mine ? [make('p', { className: 'sms mine', textContent: m.mine }), make('p', { className: 'sms', textContent: m.answer })]
        : m.words ? [make('small', { textContent: 'Tin này trả lời bằng điện thoại.' })]
        : [make('div', { className: 'sms-choices' }, ...(m.choices ?? []).map(c => button(c.text, async () => { await room.run(`story.reply ${m.id} ${c.id}`); setTimeout(draw, 200); })))]),
    ]) : [make('p', { className: 'muted', textContent: 'Chưa ai nhắn.' })]));
    talk.scrollTop = talk.scrollHeight;
    if (room.app.frame?.story?.unread) room.run('story.read');
  };
  const key = () => JSON.stringify(room.app.frame?.story?.inbox);
  const timer = setInterval(() => { if (key() !== seen) { seen = key(); draw(); } }, 400);
  return { stop: () => clearInterval(timer) };
}

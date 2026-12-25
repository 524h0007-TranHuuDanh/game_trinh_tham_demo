import { button, make } from '../studio/dom.js';

const SAVED = 'paperstage.thamtu';
const solved = () => new Set(JSON.parse(localStorage.getItem(SAVED) ?? '[]'));

/**
 * "Thám Tử Phố Bảy": những vụ nhỏ trong máy (data/story/tham_tu). Kiểu "lie": chọn câu nói không thật và món đồ cãi lại;
 * kiểu "order": bấm các tờ theo đúng giờ. Vụ có "after" chỉ hiện khi mốc truyện đã qua.
 */
export function detective(body, app) {
  const view = make('div', { className: 'case-view' });
  let cases = [];
  body.classList.add('web', 'sleuth');
  body.append(view);

  const menu = () => {
    const done = solved(), known = cases.filter(c => !c.after || app.frame?.marks?.includes(c.after));
    view.replaceChildren(make('h2', { textContent: 'Thám Tử Phố Bảy' }),
      make('p', { className: 'muted', textContent: `Đã phá ${known.filter(c => done.has(c.id)).length}/${known.length} vụ` }),
      ...known.map(c => button(`${done.has(c.id) ? '✓ ' : ''}${c.title}`, () => play(c))));
  };

  const play = c => {
    let line = null, thing = null, chain = [];
    const said = make('p', { className: 'verdict' });
    const finish = () => {
      const done = solved();
      done.add(c.id);
      localStorage.setItem(SAVED, JSON.stringify([...done]));
      said.textContent = c.right;
      said.classList.add('won');
    };
    const card = ([id, name, text]) => {
      const node = make('button', { type: 'button', className: 'sleuth-thing' }, make('b', { textContent: name }), make('span', { textContent: text }));
      node.onclick = () => {
        if (said.classList.contains('won')) return;
        if (c.kind === 'order') {
          if (chain.includes(id)) return;
          chain.push(id);
          node.dataset.n = chain.length;
          if (chain.length < c.order.length) return;
          if (chain.join() === c.order.join()) return finish();
          said.textContent = 'Có chỗ không khớp: thử đọc lại xem cái nào phải xảy ra trước.';
          chain = [];
          view.querySelectorAll('[data-n]').forEach(n => delete n.dataset.n);
          return;
        }
        thing = id;
        view.querySelectorAll('.sleuth-thing').forEach(n => n.classList.toggle('on', n === node));
        judge();
      };
      return node;
    };
    const judge = () => {
      if (!line || !thing) return;
      if (line === c.answer[0] && thing === c.answer[1]) return finish();
      said.textContent = line === c.answer[0] ? 'Đúng người rồi, mà món này chưa cãi được câu đó.' : 'Câu này đứng được. Coi lại mấy món đồ.';
    };
    const lines = (c.lines ?? []).map(([who, text]) => {
      const node = make('button', { type: 'button', className: 'sleuth-line' }, make('b', { textContent: who }), make('span', { textContent: `“${text}”` }));
      node.onclick = () => {
        if (said.classList.contains('won')) return;
        line = who;
        view.querySelectorAll('.sleuth-line').forEach(n => n.classList.toggle('on', n === node));
        judge();
      };
      return node;
    });
    view.replaceChildren(button('‹ Các vụ', menu), make('h3', { textContent: c.title }), make('p', { textContent: c.intro }),
      ...lines, make('div', { className: 'sleuth-things' }, ...c.things.map(card)), said);
    view.scrollTop = 0;
  };

  app.run('data.get story/tham_tu', true).then(result => {
    if (!result?.ok) return;
    cases = JSON.parse(result.message).cases;
    menu();
  });
  return {};
}

import { button, make } from '../studio/dom.js';

const plain = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();

/**
 * Trình duyệt trên máy Khải: thanh địa chỉ, lùi tới, dấu trang, tìm kiếm, bài báo và lịch sử (data/story/web).
 * Trang và dòng lịch sử có "after" chỉ hiện khi mốc truyện đã qua.
 */
export function browser(body, app) {
  const trail = [''], address = make('input', { type: 'search', placeholder: 'Tìm hoặc gõ địa chỉ…' });
  const view = make('div', { className: 'web-view' }), marks = make('nav', { className: 'web-marks' });
  let at = 0, data = { pages: [], history: [], bookmarks: [] };
  const known = entry => !entry.after || app.frame?.marks?.includes(entry.after);
  const pages = () => data.pages.filter(known);
  const find = url => pages().find(p => p.url === url);
  const go = where => {
    if (where !== trail[at]) trail.splice(++at, Infinity, where);
    show();
  };
  const step = by => { at = Math.max(0, Math.min(trail.length - 1, at + by)); show(); };
  const back = button('‹', () => step(-1), 'Lùi'), forward = button('›', () => step(1), 'Tới');
  const bar = make('form', { className: 'web-bar' }, back, forward, button('⌂', () => go(''), 'Trang chủ'), address,
    button('Lịch sử', () => go('lichsu:')));
  bar.onsubmit = e => {
    e.preventDefault();
    const text = address.value.trim();
    go(!text ? '' : find(text) ? text : 'tim:' + text);
  };

  const card = p => make('article', { className: 'web-hit', onclick: () => go(p.url) },
    make('small', { textContent: `${p.site}${p.date ? ' · ' + p.date : ''}` }), make('h3', { textContent: p.title }),
    make('p', { textContent: p.body[0] }));
  const line = h => make('li', { onclick: () => go(h.url && find(h.url) ? h.url : 'tim:' + h.q) },
    make('time', { textContent: h.when }), make('span', { textContent: h.q }));
  const history = () => data.history.filter(known);

  const views = {
    home: () => [
      make('h2', { className: 'web-logo', textContent: 'Tìm' }),
      ...['Tin phố', 'Đời sống', 'Bếp', 'Trò chơi', 'Sức khoẻ'].flatMap(tag => {
        const list = pages().filter(p => p.tag === tag);
        return list.length ? [make('h4', { textContent: tag }), ...list.slice(0, 3).map(card)] : [];
      }),
    ],
    search: needle => {
      const words = plain(needle).split(/\s+/).filter(Boolean);
      const score = p => words.filter(w => plain(`${p.title} ${p.keys ?? ''} ${p.body.join(' ')}`).includes(w)).length;
      const hits = pages().map(p => [score(p), p]).filter(([n]) => n >= Math.max(1, Math.ceil(words.length * 0.6))).sort((a, b) => b[0] - a[0]);
      return [make('p', { className: 'muted', textContent: `${hits.length} kết quả cho “${needle}”` }), ...hits.map(([, p]) => card(p))];
    },
    history: () => [make('h3', { textContent: 'Lịch sử' }), make('ul', { className: 'web-history' }, ...history().map(line))],
    page: p => [
      make('small', { textContent: `${p.site}${p.date ? ' · ' + p.date : ''}` }), make('h2', { textContent: p.title }),
      ...p.body.map(text => make('p', { textContent: text })),
      ...(p.links ?? []).map(find).filter(Boolean).map(card),
    ],
  };

  function show() {
    const where = trail[at], p = where && find(where);
    address.value = where.startsWith('tim:') ? where.slice(4) : where === 'lichsu:' ? '' : where;
    view.replaceChildren(...(!where ? views.home() : where === 'lichsu:' ? views.history()
      : p ? views.page(p) : views.search(where.replace(/^tim:/, ''))));
    view.scrollTop = 0;
    back.disabled = !at;
    forward.disabled = at === trail.length - 1;
  }

  body.classList.add('web');
  body.append(bar, marks, view);
  app.run('data.get story/web', true).then(result => {
    if (!result?.ok) return;
    data = JSON.parse(result.message);
    marks.replaceChildren(...data.bookmarks.map(find).filter(Boolean).map(p => button(p.title.split(':')[0], () => go(p.url), p.title)));
    show();
  });
  return {};
}

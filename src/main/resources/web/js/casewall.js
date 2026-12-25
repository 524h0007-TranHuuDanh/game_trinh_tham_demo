import { button, make } from './studio/dom.js';
import { caseData, readPaper } from './paper.js';
import { write } from './hand.js';

const SVG = 'http://www.w3.org/2000/svg', W = 1000, H = 640, CELLS = ['', 'có', 'không', '?'];
const make2 = (tag, cls) => { const node = document.createElementNS(SVG, tag); node.setAttribute('class', cls); return node; };
const string = (a, b, cls) => {
  const node = make2('path', cls), sag = 14 + Math.abs(a[0] - b[0]) * 0.04;
  node.setAttribute('d', `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + sag} ${b[0]} ${b[1]}`);
  return node;
};

/** Một mẩu giấy xé: đúng loại giấy, đúng nét chữ của người viết. Dùng trên bảng và lúc cầm chìa ra cho người ta coi. */
export function slipFace(slip, hands, i, ...inside) {
  const node = make('div', { className: `slip ${slip.kind} ${slip.style.form ?? ''}` }, ...inside);
  write(node, slip.text, hands[slip.hand || slip.style.hand], !!slip.hand || !!slip.style.written);
  node.style.setProperty('--tilt', `${(i * 53 % 7) - 3}deg`);
  return node;
}

/**
 * Bảng ghim: mẩu nào lên bảng, nối với mẩu nào, nối vì sao đều do người chơi. Không chỗ nào báo đúng hay sai.
 * Kéo mẩu giấy để dời; kéo từ cây kim sang mẩu khác để căng chỉ.
 */
export function caseWall(room) {
  const body = make('div', { className: 'case wall-case' }), tabs = make('nav'), stage = make('div', { className: 'case' });
  let data = null, drag = null, picked = null, tab = 'board';
  const run = async line => {
    const result = await room.app.run(line, true);
    data = await caseData();
    return result;
  };

  // ───── tấm bảng ─────
  const cork = make('div', { className: 'wall' }), read = make('div', { className: 'wall-read' });
  const spot = e => { const r = cork.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const place = (node, [x, y]) => { node.style.left = `${x / W * 100}%`; node.style.top = `${y / H * 100}%`; };
  const slipOf = key => data.slips.find(s => s.key === key);
  const act = (name, line) => button(name, async () => { await run(line); picked = null; read.replaceChildren(); board(); });

  const tell = slip => {
    picked = slip.key;
    const paper = slip.key.slice(0, slip.key.lastIndexOf(':'));
    read.replaceChildren(make('b', { textContent: slip.from }), make('p', { textContent: slip.text }), make('nav', {},
      button('Mở cả tờ', () => { tab = 'papers'; draw(); readPaper(room, paper, stage); }), act('Gỡ xuống', `case.circle ${slip.key}`)));
    board();
  };
  const ask = link => {
    picked = `${link.a} ${link.b}`;
    read.replaceChildren(make('b', { textContent: 'Sợi chỉ này nghĩa là' }), make('nav', {},
      ...data.tags.map(tag => {
        const pick = act(tag, `case.link ${link.a} ${link.b} ${tag}`);
        pick.classList.toggle('on', tag === link.tag);
        return pick;
      }), act('Gỡ chỉ', `case.unlink ${link.a} ${link.b}`)));
    board();
  };
  const board = () => {
    const threads = make2('svg', '');
    threads.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const tags = [];
    for (const link of data.strings) {
      const a = slipOf(link.a)?.at, b = slipOf(link.b)?.at;
      if (!a || !b) continue;
      const line = string(a, b, `string${picked === `${link.a} ${link.b}` ? ' on' : ''}`), tag = make('span', { className: 'tag' });
      line.addEventListener('click', () => ask(link));
      threads.append(line);
      if (!link.tag) continue;
      write(tag, link.tag, data.hands.toi); // mẩu băng keo ghi tay dán trên sợi chỉ
      place(tag, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4]);
      tags.push(tag);
    }
    cork.replaceChildren(...data.holes.map(h => { const pin = make('span', { className: 'hole' }); place(pin, h.at); return pin; }), ...data.slips.map((slip, i) => {
      const pin = make('i'), node = slipFace(slip, data.hands, i, pin);
      if (picked === slip.key) node.classList.add('on');
      place(node, slip.at);
      node.dataset.key = slip.key;
      node.addEventListener('pointerdown', e => {
        e.preventDefault();
        node.releasePointerCapture?.(e.pointerId);
        drag = { slip, node, thread: e.target === pin, from: spot(e), string: null, moved: false };
      });
      return node;
    }), ...tags, threads);
    if (!data.slips.length && !read.childElementCount) read.replaceChildren(make('p', { textContent: 'Bảng còn trống. Mở một tờ giấy, khoanh dòng nào đáng nhớ.' }));
  };
  body.addEventListener('pointermove', e => {
    if (!drag) return;
    const at = spot(e);
    if (!drag.moved && Math.hypot(at[0] - drag.from[0], at[1] - drag.from[1]) < 12) return;
    drag.moved = true;
    if (drag.thread) {
      drag.string?.remove();
      cork.lastChild.append(drag.string = string(drag.slip.at, at, 'string loose'));
    } else place(drag.node, [drag.slip.at[0] + at[0] - drag.from[0], drag.slip.at[1] + at[1] - drag.from[1]]);
  });
  body.addEventListener('pointerup', async e => {
    if (!drag) return;
    const { slip, thread, moved, from } = drag, at = spot(e);
    drag.string?.remove();
    drag = null;
    if (!moved) return tell(slip);
    if (!thread) {
      await run(`case.move ${slip.key} ${Math.round(slip.at[0] + at[0] - from[0])} ${Math.round(slip.at[1] + at[1] - from[1])}`);
      return board();
    }
    const other = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slip')?.dataset.key;
    if (!other || other === slip.key) return;
    await run(`case.link ${slip.key} ${other}`);
    ask(data.strings.find(s => [s.a, s.b].includes(slip.key) && [s.a, s.b].includes(other)));
  });
  body.addEventListener('pointercancel', () => { drag = null; board(); });

  // ───── giấy tờ, tờ kẻ ô, mấy câu tự hỏi ─────
  const papers = () => stage.replaceChildren(make('div', { className: 'desk' }, ...data.docs.map((d, i) => {
    const pick = button('', () => { readPaper(room, d.id, stage); }), look = d.style;
    pick.className = `leaf ${d.kind} ${look.form ?? ''}`;
    pick.style.setProperty('--tilt', `${(i * 47 % 9) - 4}deg`);
    if (look.image) pick.style.backgroundImage = `url(/api/sprite/${look.image})`;
    pick.append(make('b', { textContent: d.title }), ...(d.kind === 'photo' ? [] : [write(make('small'), d.lines.slice(0, 4).map(l => l.t).join(' ').slice(0, 90), data.hands[look.hand], !!look.written)]));
    return pick;
  })));
  const grid = () => {
    const { title, cols, rows, marks, name, smudge } = data.grid, names = [...cols, ''];
    const who = make('input', { value: name, maxLength: 14, placeholder: smudge ? '' : '…' });
    who.setAttribute('aria-label', 'Viết một cái tên');
    who.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') who.blur(); });
    who.addEventListener('change', () => run(`case.name ${who.value}`));
    stage.replaceChildren(make('div', { className: 'table' }, make('table', {},
      make('tr', {}, write(make('th'), title, data.hands.toi), ...cols.map(c => write(make('th'), c, data.hands.toi)), make('th', { className: smudge ? 'smudge' : '' }, who)),
      ...rows.map((r, y) => make('tr', {}, write(make('th'), r, data.hands.toi), ...names.map((_, x) => {
        const cell = button('', async () => {
          const next = CELLS[(CELLS.indexOf(cell.querySelector('.read').textContent.trim()) + 1) % CELLS.length];
          cell.textContent = '';
          write(cell, next || ' ', data.hands.toi);
          await run(`case.grid ${x} ${y} ${next}`);
        }, `${r}: ${cols[x] ?? 'cột trống'}`);
        write(cell, marks[`${x}|${y}`] || ' ', data.hands.toi);
        return make('td', {}, cell);
      }))))));
  };
  const asks = () => stage.replaceChildren(make('div', { className: 'asks' }, ...data.asks.map(a => make('section', {}, write(make('p'), a.ask, data.hands.toi), make('nav', {}, ...a.options.map(option => {
    const pick = button(option, async () => { await run(`case.answer ${a.id} ${option}`); asks(); });
    pick.classList.toggle('on', option === a.answer);
    pick.disabled = !a.open;
    return pick;
  }))))));

  // ───── nói ra một cái tên: không chỗ nào báo đúng sai ─────
  const said = { who: '', when: 0, way: '', proof: [] };
  const blame = () => {
    const { who, when, ways } = data.blame;
    said.proof = said.proof.filter(slipOf);
    const row = (title, ...buttons) => make('section', {}, write(make('p'), title, data.hands.toi), make('nav', {}, ...buttons));
    const choice = (label, on, pickIt) => {
      const node = button(label, () => { pickIt(); blame(); });
      node.classList.toggle('on', on);
      return node;
    };
    const go = button('Nói ra', async () => {
      const result = await run(`case.accuse ${said.who} ${said.when} ${said.proof[0]} ${said.proof[1]} ${said.way}`);
      if (room.app.frame?.talk || result.message === 'Đã nói ra') return room.close();
      note.textContent = result.message;
    });
    const note = make('p');
    go.disabled = !(said.who && said.when && said.way && said.proof.length === 2);
    stage.replaceChildren(make('div', { className: 'asks' },
      row('Ai?', ...who.map(p => { const node = choice(p.name, said.who === p.id, () => said.who = p.id); node.disabled = !!p.said; return node; })),
      row('Lúc nào?', ...when.map((w, i) => choice(w, said.when === i + 1, () => said.when = i + 1))),
      row('Dựa vào hai mẩu nào?', ...data.slips.map(s => choice(s.text.replace(/[{}]/g, '').slice(0, 44), said.proof.includes(s.key),
        () => said.proof = said.proof.includes(s.key) ? said.proof.filter(k => k !== s.key) : [...said.proof, s.key].slice(-2)))),
      row('Nói kiểu gì?', ...ways.map(w => choice(w.name, said.way === w.id, () => said.way = w.id))),
      make('section', {}, make('nav', {}, go), note)));
  };

  const TABS = { board: ['Bảng', () => { stage.replaceChildren(cork, read); board(); }], papers: ['Giấy tờ', papers], grid: ['Tờ kẻ ô', grid], asks: ['Chưa biết', asks], blame: ['Nói tên', blame] };
  const draw = () => {
    tabs.replaceChildren(...Object.entries(TABS).filter(([id]) => id === 'grid' ? data.grid : id === 'blame' ? data.blame : id !== 'asks' || data.asks.length).map(([id, [name]]) => {
      const pick = button(name, async () => { tab = id; data = await caseData(); draw(); });
      pick.classList.toggle('on', id === tab);
      return pick;
    }));
    TABS[tab][1]();
  };
  body.append(tabs, stage);
  caseData().then(d => { data = d; draw(); });
  return { title: 'Bảng ghim', kind: 'case', body, hint: 'Trên giấy: chạm một dòng để khoanh     Trên bảng: kéo để dời, kéo từ cây kim để căng chỉ' };
}

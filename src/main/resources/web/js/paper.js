import { button, make } from './studio/dom.js';
import { write } from './hand.js';

const SVG = 'http://www.w3.org/2000/svg';
const node = (tag, attributes) => {
  const out = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) out.setAttribute(name, value);
  return out;
};

/** Hồ sơ điều tra lúc này. */
export const caseData = async () => (await fetch('/api/case')).json();

/** Một dòng đọc được: chạm vào là khoanh bút chì đỏ, chạm lần nữa là gỡ. Tờ có cột thì mỗi " · " là một ô. */
function row(room, line, said, look = {}) {
  const p = make('p', { tabIndex: 0, className: [line.ink, line.side, line.pinned ? 'on' : ''].filter(Boolean).join(' ') });
  const hand = look.hands?.[line.hand || (line.side === 'margin' ? look.margin : '') || look.hand], all = line.side === 'margin' || !!line.hand || !!look.written;
  p.dataset.text = line.t;
  if (look.cols && !line.side) {
    p.classList.add('cells');
    const parts = line.t.split(' · ');
    look.cols.forEach((_, i) => write(p.appendChild(make('span')), i === look.cols.length - 1 ? parts.slice(i).join(' · ') : parts[i] ?? '', hand, all));
  } else write(p, line.t, hand, all);
  const circle = async () => {
    const result = await room.app.run(`case.circle ${line.key}`, true);
    if (!result.ok) return;
    said.textContent = result.message;
    p.classList.toggle('on', result.message.startsWith('Đã ghim'));
    line.pinned = p.classList.contains('on');
  };
  p.onclick = circle;
  p.onkeydown = e => e.key === 'Enter' && circle();
  return p;
}

/** Phần đầu một giấy hành chính: cơ quan bên trái, quốc hiệu bên phải, số, ngày, tên giấy. written: tờ đơn tự viết tay. */
function letterhead(look) {
  const { head, hand, hands, written } = look, ink = written ? hands?.[hand] : null;
  const put = (cls, text) => write(make('div', { className: cls }), text, ink);
  const nation = make('div', { className: 'nation' }, put('b', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'), put('b motto', 'Độc lập - Tự do - Hạnh phúc'));
  const top = make('header', { className: head.org ? 'two' : '' }, ...(head.org ? [make('div', { className: 'org' }, ...head.org.map((o, i) => put(i === head.org.length - 1 ? 'b last' : '', o)), ...(head.no ? [put('no', head.no)] : []))] : []), nation);
  return [top, ...(head.date ? [put('date', head.date)] : []), put('name', head.title), ...(head.sub ? [put('sub', head.sub)] : []), ...(head.to ? [put('to', head.to)] : [])];
}

/** Con dấu tròn mực đỏ của đơn vị trong truyện. */
function seal(text) {
  const id = 'dau' + text.length + text.charCodeAt(0), view = node('svg', { viewBox: '0 0 120 120', class: 'seal' });
  view.append(node('path', { id, d: 'M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1 -86 0', fill: 'none' }), node('circle', { cx: 60, cy: 60, r: 56 }), node('circle', { cx: 60, cy: 60, r: 52.5 }), node('circle', { cx: 60, cy: 60, r: 33 }), node('path', { class: 'star', d: 'M60 42l5 12.500 13.500 1-10.300 8.700 3.300 13.100L60 70.200 48.500 77.300l3.300-13.100L41.500 55.500l13.500-1Z' }));
  const label = node('text', {}), path = node('textPath', { href: '#' + id, startOffset: '2%' });
  path.textContent = text;
  label.append(path);
  view.append(label);
  return view;
}

const sign = (s, look) => write(make('div', { className: 'signed' }, make('b', { textContent: s.role }), make('i', { textContent: s.note ?? '(Ký, ghi rõ họ tên)' }), s.mark ? write(make('div', { className: 'flourish' }), s.mark, { ...look.hands?.[s.hand], size: 1.7, gap: -.1, slant: .42 }) : make('div', { className: 'flourish' }), ...(s.seal ? [seal(s.seal)] : [])), s.name ?? '', look.hands?.[s.hand], true);

/** Tấm ảnh: chạm chỗ nào thì soi chỗ đó, soi ra gì thì chữ hiện bên dưới. */
function picture(room, doc, said) {
  const [w, h] = doc.size, view = node('svg', { viewBox: `0 0 ${w} ${h}` }), seen = make('div', { className: 'seen' });
  if (doc.style.image) view.append(node('image', { href: `/api/sprite/${doc.style.image}`, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' }));
  for (const [d, fill, opacity = 1] of doc.draw) view.append(node('path', { d, fill, opacity }));
  if (doc.style.stamp) { const stamp = node('text', { x: w - 118, y: h - 16, class: 'stamp' }); stamp.textContent = doc.style.stamp; view.append(stamp); }
  for (const line of doc.lines) {
    if (line.pinned || !line.spot.length) seen.append(row(room, line, said, doc.style));
    if (!line.spot.length) continue;
    const [cx, cy, r] = line.spot, spot = node('circle', { cx, cy, r, class: 'spot', tabindex: 0 });
    const look = () => {
      if (![...seen.children].some(p => p.dataset.text === line.t)) seen.append(row(room, line, said, doc.style));
      view.setAttribute('viewBox', `${Math.max(0, Math.min(w * 0.55, cx - w * 0.225))} ${Math.max(0, Math.min(h * 0.55, cy - h * 0.225))} ${w * 0.45} ${h * 0.45}`);
    };
    spot.addEventListener('click', e => { e.stopPropagation(); look(); });
    spot.addEventListener('keydown', e => e.key === 'Enter' && look());
    view.append(spot);
  }
  view.addEventListener('click', () => view.setAttribute('viewBox', `0 0 ${w} ${h}`));
  return [view, seen];
}

/** Mở một tờ vào trong chỗ cho sẵn; mở ra đọc là nó nằm trong hồ sơ. */
export async function readPaper(room, id, into, said = make('small')) {
  await room.app.run(`case.read ${id}`, true);
  const data = await caseData(), doc = data.docs.find(d => d.id === id);
  if (!doc) return;
  into.replaceChildren(sheet(room, doc, data.hands, said), said);
}

/** Dựng nguyên tờ theo mẫu của nó: giấy hành chính, vở ô ly, sổ kẻ cột, màn hình điện thoại, trang web, tấm ảnh. */
export function sheet(room, doc, hands, said) {
  const look = doc.style = { ...doc.style, hands }, rows = () => doc.lines.map(line => row(room, line, said, look));
  const body = doc.kind === 'photo' ? picture(room, doc, said) : rows(), title = make('h3', { textContent: doc.title }), site = make('small', { textContent: doc.site });
  const cls = `paper ${doc.kind} ${look.form ?? ''}${look.tape ? ' tape' : ''}${look.written ? ' written' : ''}`;
  if (look.cols) {
    const count = look.widths ?? look.cols.map(() => '1fr').join(' ');
    body.unshift(make('div', { className: 'cells heads' }, ...look.cols.map(c => make('b', { textContent: c }))));
    body.forEach(b => b.style.setProperty('--cols', count));
  }
  const signs = look.signs ? [make('footer', {}, ...look.signs.map(s => sign(s, look)))] : [];
  if (look.head) return make('article', { className: cls + ' state' }, ...letterhead(look), ...body, ...signs);
  if (doc.kind === 'chat') return make('article', { className: cls }, make('div', { className: 'status' }, make('span', { textContent: look.clock ?? '22:41' }), make('span', { className: 'bars' })), make('header', {}, make('i', { textContent: doc.title[0] }), title, site), ...body);
  if (doc.kind === 'web' || doc.kind === 'post') return make('article', { className: cls }, make('div', { className: 'address' }, make('span', { textContent: look.url ?? 'trangcu.vn' })), make('header', {}, make('b', { textContent: look.brand ?? doc.site.split(' · ')[0] }), site), title, ...body);
  const label = look.written || look.form === 'vo' ? write(make('h3'), look.heading ?? doc.title, hands[look.hand]) : title;
  return make('article', { className: cls }, ...(look.bare ? [] : [label, site]), ...body, ...signs);
}

export function paperPanel(room, id) {
  const body = make('div', { className: 'case' }), said = make('p', { className: 'case-said' });
  readPaper(room, id, body, said);
  return { title: 'Giấy tờ', kind: 'case', body, hint: 'Chạm một dòng để khoanh · ảnh thì chạm vào chỗ muốn soi' };
}

/** Sọt rác: những mẩu bị gỡ khỏi bảng, vò lại. */
export function basket(room) {
  const pile = make('div', { className: 'asks' }), said = make('p', { className: 'case-said' });
  const draw = async () => {
    const { holes, hands } = await caseData();
    if (!holes.length) said.textContent ||= 'Toàn vỏ mì gói.';
    pile.replaceChildren(...holes.map((h, i) => {
      const ball = button('', async () => {
        const result = await room.app.run(`case.restore ${h.key}`, true);
        said.textContent = result.message;
        draw();
      }, 'Vuốt thẳng, ghim lại lên bảng');
      ball.className = 'crumpled';
      write(ball, h.text, hands[h.hand || h.style.hand], !!h.hand || !!h.style.written);
      ball.style.setProperty('--tilt', `${(i * 53 % 7) - 3}deg`);
      return ball;
    }));
  };
  draw();
  return { title: 'Sọt rác', kind: 'case', body: make('div', { className: 'case' }, pile, said), hint: 'Chạm một mẩu để vuốt thẳng, ghim lại' };
}

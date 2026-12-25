import { button, make } from './studio/dom.js';

const SVG = 'http://www.w3.org/2000/svg';
const shape = (tag, attrs, text) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * Ứng dụng Bản đồ: tờ bản đồ phường vẽ nét mực, chọn một chỗ thì đường đi hiện bằng nét bút đỏ.
 * Lộ trình do engine tính (data/city); go(mã đồ vật) là đi tới đó thật.
 */
export function cityMap(go, ride) {
  const paper = make('div', { className: 'city' }), about = make('div', { className: 'city-about' });
  let city = null, chosen = '';

  const draw = () => {
    const at = id => city.nodes[id], line = ids => ids.map(at).map(([x, y]) => `${x},${y}`).join(' ');
    const svg = shape('svg', { viewBox: '6 4 100 122', class: 'city-sheet' });
    const pick = city.places.find(p => p.id === chosen);
    for (const s of city.streets) {
      svg.append(shape('polyline', { points: line(s.path), class: s.closed ? 'road closed' : 'road' }));
      // tên đường đặt giữa đoạn dài nhất, nghiêng theo đoạn đó
      const legs = s.path.slice(1).map((id, i) => [at(s.path[i]), at(id)]);
      const [[x1, y1], [x2, y2]] = legs.sort((a, b) => Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]))[0];
      let turn = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
      if (turn > 90) turn -= 180;
      if (turn < -90) turn += 180;
      const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
      svg.append(shape('text', { x, y: y - 1.6, class: 'street', transform: `rotate(${turn} ${x} ${y})` }, s.closed ? `${s.name} — ${s.closed}` : s.name));
    }
    if (pick) svg.append(shape('polyline', { points: line(pick.path), class: 'route' }));
    for (const p of city.places) {
      const [x, y] = at(p.node), mark = shape('g', { class: p.id === chosen ? 'spot on' : 'spot' });
      mark.append(shape('circle', { cx: x, cy: y, r: 5.5, class: 'touch' }), shape('circle', { cx: x, cy: y, r: p.id === chosen ? 2.2 : 1.5 }),
        shape('text', { x: Math.min(92, Math.max(20, x)), y: y + 5.4 }, p.name));
      mark.onclick = () => { chosen = p.id; draw(); };
      svg.append(mark);
    }
    const [hx, hy] = at(city.here);
    svg.append(shape('circle', { cx: hx, cy: hy, r: 3.4, class: 'me' }));
    paper.replaceChildren(svg);
    const walk = pick?.door ? button('Đi tới', () => go(pick.door)) : null;
    const bike = !walk && pick?.ride ? button('Bắt xe tới đó', () => ride(pick.id)) : null;
    for (const b of [walk, bike]) if (b) b.className = 'city-go';
    about.replaceChildren(...(pick
      ? [make('b', { textContent: pick.name }), make('small', { textContent: pick.note }), make('span', { textContent: pick.node === city.here ? 'Đang ở đây.' : pick.say }), ...(walk ? [walk] : []), ...(bike ? [bike] : [])]
      : [make('small', { textContent: 'Chạm vào một chỗ để xem đường.' })]));
  };
  fetch('/api/city').then(r => r.json()).then(data => { city = data; draw(); });
  return [paper, about];
}

const SVG = 'http://www.w3.org/2000/svg';

/* Bộ hình nét mảnh một màu, khung 24×24. Dữ liệu trong data/ gọi theo tên; muốn hình riêng thì ghi thẳng nét vẽ (bắt đầu bằng M). */
const PATHS = {
  cigarette: 'M3 15.5h15v3H3zM14 15.5v3M20.5 15.5v3M17 12c0-2.5-3-2.5-3-4.5S16 5.5 16 3',
  phone: 'M8.5 2.5h7A1.5 1.5 0 0117 4v16a1.5 1.5 0 01-1.5 1.5h-7A1.5 1.5 0 017 20V4a1.5 1.5 0 011.5-1.5zM10.5 18.5h3',
  bag: 'M6.5 10a5.5 5.5 0 0111 0v9a2 2 0 01-2 2h-7a2 2 0 01-2-2zM10 4.6V3h4v1.6M9.5 14h5v3.5h-5zM9.5 9.5h5',
  live: 'M12 10a2 2 0 110 4 2 2 0 010-4zM8.5 8.5a5 5 0 000 7M15.5 8.5a5 5 0 010 7M5.6 5.6a9 9 0 000 12.8M18.4 5.6a9 9 0 010 12.8',
  globe: 'M12 3a9 9 0 110 18 9 9 0 010-18zM3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18',
  chat: 'M4 5h16v11H10l-5 4v-4H4zM8 9.5h8M8 12.5h5',
  people: 'M9 5a3 3 0 110 6 3 3 0 010-6zM3 20c0-4 2.700-6 6-6s6 2 6 6M16 6a2.500 2.500 0 010 5M17.500 14.500c2.300.700 3.500 2.700 3.500 5.500',
  sticks: 'M5 20L18 5M19 20L6 5M17 3.500l2.500 2M7 3.500l-2.500 2',
  target: 'M12 5a7 7 0 110 14 7 7 0 010-14zM12 2v6M12 16v6M2 12h6M16 12h6',
  food: 'M4 12h16a8 8 0 01-16 0zM9 8.500c-1-2 1-3 0-5M14 8.500c-1-2 1-3 0-5',
  shop: 'M5 8h14l-1 12H6zM9 9V7a3 3 0 016 0v2',
  person: 'M12 4a4 4 0 110 8 4 4 0 010-8zM4 21c1-5 4-7 8-7s7 2 8 7',
  call: 'M6 3h3l1.500 5-2 1.500a12 12 0 006 6l1.500-2 5 1.500v3a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z',
  map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  page: 'M6 3h9l3 3v15H6zM15 3v3h3M9 11h6M9 14.500h6M9 18h4',
  dot: 'M12 9a3 3 0 110 6 3 3 0 010-6z',
};

export function icon(name = 'dot') {
  const svg = document.createElementNS(SVG, 'svg'), line = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ink-icon');
  svg.setAttribute('aria-hidden', 'true');
  line.setAttribute('d', name.startsWith('M') ? name : PATHS[name] ?? PATHS.dot);
  svg.append(line);
  return svg;
}

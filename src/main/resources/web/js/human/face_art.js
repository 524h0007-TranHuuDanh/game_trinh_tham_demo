/* Miệng và lông mày vẽ đè lên đầu tranh theo nét mặt: nhép theo âm đang nói, cười, mếu, nhướng hay chau mày.
   Mỗi góc đầu khai trong headTurn.views[].face:
   mouth: { at: [x, y] giữa miệng trên tờ tranh, half: nửa bề rộng, tilt: đầu phải cao thấp hơn giữa bao nhiêu,
            side: 1 | -1 nếu nhìn nghiêng (mép môi nằm về phía +x hay -x) }
   brows: [ [[x, y], ...] mỗi hàng mày, kể từ đuôi vào đầu mày ], browWidth: nét mày dày bao nhiêu điểm; browMove: nhân biên độ mày dời (mặc định 1)
   Nét mặt bình thường thì giữ nguyên nét tranh, không vẽ gì thêm. */
import { mienOf, curve, patchSkin, stroke } from './head_art.js';
import { fine, frontLips, mouthOf, ramp, sideLips } from './mouth_shapes.js';
import { brush } from './bare_face.js';
import { withoutMouth } from './clean_plate.js';
import { eyeState, eyeKey, drawEyes, drawFlush, drawTears, drawGloom } from './eye_art.js';

const INK = '#4a2a28', INSIDE = '#6e3034', TONGUE = '#c9736c', TOOTH = '#f4ece6';

/** Một bên mày: đầu mày và đuôi mày dời bao nhiêu điểm. */
export function browOf(mien, side) {
  const of = name => mienOf(mien, name, side), lift = v => Math.abs(v) < 0.75 ? 0 : fine(v, 0.5), low = of('LOWER_BROW');
  const inner = -6 * of('INNER_BROW') + 6 * low + 5 * of('FROWN');
  // cau thật (đầu mày hạ xuống) thì đuôi mày xếch lên, chứ không nằm yên
  return { inner: lift(inner), outer: lift(-6 * of('OUTER_BROW') + 1.5 * low + 4 * of('DROOP_BROW') - 0.45 * Math.max(0, inner - 2)) };
}

/** view: một góc trong headTurn; x, y: góc trên trái của tấm đầu trên tờ tranh. */
export function faceArt(view, x, y, { ink = INK, blush = '#e59a95' } = {}) {
  const spec = view.face, local = points => points.map(([px, py, ...more]) => [px - x, py - y, ...more]);
  const eyes = view.eyes?.map(e => ({ ...e, top: local(e.top), bottom: local(e.bottom), iris: [e.iris[0] - x, e.iris[1] - y, e.iris[2], e.iris[3]] }));
  const blink = view.blink?.map(e => ({ ...e, patch: local(e.patch), line: local(e.line) }));
  // mặt sạch: nếp mí do ta kẻ nên dời được theo mí, và mắt luôn vẽ từ các lớp tách rời
  const creases = view.creases && { lines: view.creases.lines.map(local), ink: view.creases.ink };
  if (!spec && !eyes) return null;
  // mắt, mày nằm bên nào của màn hình; nhìn nghiêng chỉ còn một bên thì là bên khuất sống mũi
  const near = spec?.mouth?.side ? (spec.mouth.side > 0 ? 0 : 1) : null;
  const sides = xs => xs.map(v => xs.length === 1 ? near : v > Math.min(...xs) ? 1 : 0);
  const eyeSides = sides((eyes ?? []).map(e => e.iris[0])), browSides = sides((spec?.brows ?? []).map(line => line[0][0]));
  let canvas = null, drawn = null, from = null;
  const parts = mien => {
    const s = mouthOf(mien), e = eyes && eyeSides.map(side => eyeState(mien, side)), lines = browSides.map(side => browOf(mien, side));
    return { s, e, lines, mouth: !!spec?.mouth && s.show > 0, brows: lines.some(b => b.inner || b.outer), eyes: e && (creases || e.some(eyeKey)) ? e.map(eyeKey).join('/') || 'mo' : '' };
  };
  return {
    /** Khoá của hình ứng với nét mặt; rỗng nghĩa là giữ nguyên tranh gốc. */
    key(mien) {
      const p = parts(mien);
      return p.mouth || p.brows || p.eyes ? [p.mouth ? Object.values(p.s).map(v => v.toFixed(2)).join() : '', p.brows ? p.lines.map(b => `${b.inner},${b.outer}`).join('/') : '', p.eyes].join('|') : '';
    },
    /** base: tấm đầu đang mở hoặc nhắm mắt; flat: vẽ cho khung cận mặt phẳng, bóng mái tóc in luôn vào tranh. Chỉ có một tấm vẽ, lần sau vẽ đè lên: dùng xong phải chép đi ngay. */
    draw(base, mien, shut, flat = false) {
      const { s, e, lines, mouth: speak, brows } = parts(mien), gloom = flat && eyes ? fine(Math.min(1, mienOf(mien, 'GLOOM')), 1 / 24) : 0, id = `${shut}:${gloom}:${this.key(mien)}`;
      if (drawn === id && from === base) return canvas;
      drawn = id;
      from = base;
      canvas ??= document.createElement('canvas');
      if (canvas.width !== base.width || canvas.height !== base.height) [canvas.width, canvas.height] = [base.width, base.height];
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.globalCompositeOperation = 'copy';
      g.drawImage(base, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.lineCap = g.lineJoin = 'round';
      if (e) {
        drawEyes(g, base, eyes, blink, e, ink, creases);
        drawFlush(g, eyes, e, blush);
      }
      if (brows) spec.brows.forEach((line, n) => { if (lines[n].inner || lines[n].outer) { const k = spec.browMove ?? 1; brow(g, base, local(line), { inner: lines[n].inner * k, outer: lines[n].outer * k }, spec.browWidth ?? 3, ink); } });
      if (speak) mouth(g, base, { ...spec.mouth, at: local([spec.mouth.at])[0] }, s, ink);
      if (e) drawTears(g, eyes, blink, e);
      if (gloom) drawGloom(g, eyes, gloom);
      return canvas;
    },
  };
}

const browInks = new WeakMap();

function browInk(base, line) {
  const data = base.getContext('2d', { willReadFrequently: true });
  const found = line.map(([x, y]) => data.getImageData(Math.round(x), Math.round(y) - 3, 1, 7).data)
    .flatMap(c => Array.from({ length: 7 }, (_, i) => [c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]]))
    .filter(c => c[3] > 200).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  return found.length ? `rgb(${found[found.length >> 3].slice(0, 3)})` : null;
}

function brow(g, base, line, { inner, outer }, width, ink) {
  const reach = width / 2 + 2, last = line.length - 1;
  // vẽ lại đúng màu mày của tranh, mỗi hàng mày dò một lần
  const kept = browInks.get(base) ?? browInks.set(base, new Map()).get(base), id = line.flat().join();
  const own = kept.get(id) ?? kept.set(id, browInk(base, line) ?? ink).get(id);
  // Cau mày thì cơ kéo cả hàng sụp sát mắt và gần thẳng: giữ nguyên vòng cung mà chỉ hạ đầu mày sẽ đọc ra ngạc nhiên chứ không ra giận.
  const flat = 0.8 * Math.min(1, Math.max(0, inner - outer) / 12), chord = i => line[0][1] + (line[last][1] - line[0][1]) * i / last;
  const moved = line.map(([x, y, wide], i) => [x, y + (chord(i) - y + 7) * flat + outer + (inner - outer) * i / last, wide]);
  if (line[0].length > 2) { // hàng mày của mặt sạch: đủ cả hàng, có độ dày từng điểm
    patchSkin(g, base, [...line.map(([x, y, wide]) => [x, y - wide / 2 - 2]), ...line.map(([x, y, wide]) => [x, y + wide / 2 + 2]).reverse()], 170);
    return brush(g, moved, own);
  }
  patchSkin(g, base, [...line.map(([x, y]) => [x, y - reach]), ...line.map(([x, y]) => [x, y + reach]).reverse()]);
  stroke(g, moved.map(([x, y]) => [x, y]), width, own);
}

/** Một nét môi: dày ở giữa, thon hai đầu; full: 0 nét ngậm miệng … 1 viền miệng há, hai đầu bớt thon để khép góc. */
const lipLine = (g, points, width, full, ink) => brush(g, points.map(([x, y], i) => [x, y, width * (0.3 + 0.35 * full + (0.7 - 0.35 * full) * Math.sin(Math.PI * i / (points.length - 1)))]), ink);

function mouth(g, base, { at: [cx, cy], half, tilt = 0, side = 0 }, s, ink) {
  const clean = withoutMouth(base, { at: [cx, cy], half, tilt, side }), { upper, lower, gap, tall = 0, w = half, smile = 0 } = side ? sideLips(half, side, s) : frontLips(half, s);
  g.save();
  g.globalAlpha = s.show; // miệng của tranh nhường dần cho miệng tự vẽ
  if (clean) g.drawImage(clean.canvas, clean.left, clean.top);
  g.translate(cx + s.skew * half * 0.35, cy);
  g.rotate(Math.atan2(tilt, half));
  if (gap > 0) {
    const lips = new Path2D();
    [...upper, ...[...lower].reverse()].forEach(p => lips.lineTo(...p));
    lips.closePath();
    g.fillStyle = INSIDE;
    g.fill(lips);
    if (!side) inside(g, lips, { tall, w, smile, half, ...s });
    // mép ngoài lúc nhìn nghiêng đã có viền mặt, kẻ thêm môi dưới là thành viền đôi
    if (!side) lipLine(g, lower, 2 * gap, gap, ink);
  }
  lipLine(g, upper, side ? 2.4 - 0.7 * gap : 2.4, gap, ink);
  if (s.lip && !side && gap < 1) { // trề môi dưới: thêm nét mép môi
    g.globalAlpha *= s.lip * (1 - gap);
    brush(g, [[-half * 0.35, half * 0.3, 0.5], [0, half * 0.42, 1.6], [half * 0.35, half * 0.3, 0.5]], ink);
  }
  g.restore();
}

/* Trong miệng: lưỡi, hàng răng trên hạ dần khi há to, hai hàm răng khi nghiến. */
function inside(g, lips, { tall, w, smile, half, open, round, teeth }) {
  const oval = (y, rx, ry, colour) => { g.fillStyle = colour; g.beginPath(); g.ellipse(0, y, rx, Math.max(0.01, ry), 0, 0, Math.PI * 2); g.fill(); };
  const show = g.globalAlpha, bite = ramp(1, 2, open) * (1 - round);
  g.save();
  g.clip(lips);
  if (tall > 1) oval(tall * 1.15, w * 0.7, tall * 0.55, TONGUE);
  if (bite > 0) oval(-tall * (0.4 - 0.28 * smile) - (1 - bite) * tall * 0.4, w * 1.1, tall * (0.55 - 0.05 * smile), TOOTH);
  if (teeth > 0) {
    const h = half * 0.3;
    g.globalAlpha = show * teeth;
    g.fillStyle = TOOTH;
    g.fill(lips);
    g.strokeStyle = INSIDE;
    g.lineWidth = 1.1;
    curve(g, [[-w * 0.85, h * 0.1], [0, h * 0.2], [w * 0.85, h * 0.1]]);
    g.stroke();
  }
  g.restore();
}

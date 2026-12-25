import { make, button } from './studio/dom.js';
import { project } from './camera.js';

const QUIET = 7; // có việc mới thì để yên chừng này giây rồi mới chỉ đường
const ARRIVING = 17; // vừa vào game thì để người chơi nhìn quanh lâu hơn
const EDGE = 56; // nhãn ngoài khung hình bị kéo về cách mép chừng này

/** Đường chỉ dưới chân, mũi tên nhiệm vụ và nhãn cầu thang, cửa ra: engine tính (frame.guide), ở đây chỉ vẽ. */
export class Wayfinding {
  constructor(hud, run) {
    this.run = run;
    this.line = make('canvas', { id: 'way-line' });
    this.marks = make('div', { id: 'way-marks' });
    this.goal = button('', () => this.goalId && run(`room.use ${this.goalId}`));
    this.goal.id = 'way-goal';
    this.arrow = make('i');
    this.words = make('span');
    this.goal.append(this.words, this.arrow);
    this.marks.append(this.goal);
    this.exits = new Map();
    this.flow = 0;
    hud.prepend(this.line, this.marks);
  }

  /** view: ma trận máy quay; busy: đang mở màn hình khác thì giấu hết. */
  draw(view, guide, seconds, hero, busy) {
    const canvas = this.line, w = canvas.clientWidth, h = canvas.clientHeight, ctx = canvas.getContext('2d');
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    ctx.clearRect(0, 0, w, h);
    this.marks.hidden = busy || !guide;
    if (busy || !guide) return;
    const screen = p => { const q = project(view, p); return q && [(q[0] + 1) * w / 2, (1 - q[1]) * h / 2]; };
    this.flow = (this.flow + seconds * 26) % 24;
    if (guide.goal?.id !== this.goalSeen) {
      this.goalSeen = guide.goal?.id;
      this.quiet = QUIET;
    }
    if (document.body.classList.contains('titled')) this.quiet = ARRIVING;
    this.quiet = Math.max(0, (this.quiet ?? 0) - seconds);
    canvas.style.opacity = this.goal.style.opacity = Math.min(1, Math.max(0, 1 - (this.quiet - 1.5) / 1.5));
    this.goal.style.pointerEvents = this.quiet > 1.5 ? 'none' : '';
    this.night = !!guide.stamps?.length;
    this.path(ctx, guide.path, screen);
    this.stamps(ctx, guide.stamps ?? [], screen, hero);
    this.sign(guide.goal, screen, w, h, hero);
    this.doors(guide.exits.filter(e => e.id !== guide.goal?.id), screen, w, h);
  }

  path(ctx, points, screen) {
    if (points.length < 2) return;
    // chia nhỏ để nét bám sàn đúng phối cảnh, chừa một khoảng quanh chân cho khỏi đè lên người
    const dots = [];
    let walked = 0;
    for (let i = 1; i < points.length && walked < 16; i++) {
      const a = points[i - 1], b = points[i], length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (let k = 0; k < Math.ceil(length / 0.15); k++) {
        const t = k * 0.15 / length, far = walked + k * 0.15;
        if (far < 0.45 || far > 16) continue;
        const at = screen([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 0.015]);
        if (at) dots.push([at, far]);
      }
      walked += length;
    }
    if (dots.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([11, 13]);
    ctx.lineDashOffset = -this.flow;
    ctx.shadowColor = this.night ? '#000' : '#2a9df4';
    ctx.shadowBlur = 8;
    const fade = ctx.createLinearGradient(...dots[0][0], ...dots.at(-1)[0]);
    fade.addColorStop(0, '#8fd8ffe0');
    fade.addColorStop(1, dots.at(-1)[1] > 14 ? '#8fd8ff00' : '#8fd8ffb0');
    ctx.strokeStyle = this.night ? '#c9d2dcb0' : fade;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    dots.forEach(([p], i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
    ctx.restore();
  }

  /** Khung hình khép vào hai bên bao nhiêu phần: nét vẽ trên đường cũng bị che theo. */
  narrow(part) {
    if (Math.abs(part - (this.inset ?? 0)) < 0.0005) return;
    this.inset = part;
    document.querySelectorAll('#way-line, #way-marks').forEach(e => { e.style.clipPath = part ? `inset(0 ${(part * 100).toFixed(2)}%)` : ''; });
  }

  /** Giờ viết trên mặt đường, tới gần mới đọc được. */
  stamps(ctx, list, screen, hero) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const { at, text } of list) {
      const p = screen(at), far = hero ? Math.hypot(at[0] - hero[0], at[1] - hero[1]) : 0, seen = Math.min(1, Math.max(0, (13 - far) / 5));
      if (!p || !seen) continue;
      ctx.font = 'italic 600 21px "Segoe Script", "Segoe Print", cursive';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 7;
      ctx.fillStyle = `rgba(232, 238, 244, ${(0.92 * seen).toFixed(2)})`;
      ctx.fillText(text, p[0], p[1] - 10);
    }
    ctx.restore();
  }

  /** Mũi tên trên đầu chỗ cần tới; chỗ đó nằm ngoài khung thì mũi tên bám mép, chỉ về phía nó. */
  sign(goal, screen, w, h, hero) {
    this.goalId = goal?.id;
    this.goal.hidden = !goal;
    if (!goal) return;
    const side = EDGE + w * (this.inset ?? 0); // khung khép vào thì mũi tên cũng lùi vào theo
    const far = hero ? Math.hypot(goal.at[0] - hero[0], goal.at[1] - hero[1]) : 0;
    let at = screen(goal.at);
    const inside = at && at[0] > side && at[0] < w - side && at[1] > EDGE && at[1] < h - 120;
    let turn = 0;
    if (!inside) {
      // sau lưng máy quay thì chiếu không ra: chỉ theo hướng trên sàn so với người
      const from = hero && screen(hero);
      if (!at && from) {
        const near = screen([hero[0] + (goal.at[0] - hero[0]) / far, hero[1] + (goal.at[1] - hero[1]) / far, hero[2]]);
        at = near && [from[0] + (near[0] - from[0]) * 1e4, from[1] + (near[1] - from[1]) * 1e4];
      }
      if (!at) { this.goal.hidden = true; return; }
      const dx = at[0] - w / 2, dy = at[1] - h / 2, k = Math.min((w / 2 - side) / Math.abs(dx || 1), (h / 2 - 110) / Math.abs(dy || 1));
      at = [w / 2 + dx * k, h / 2 + dy * k];
      turn = Math.atan2(dy, dx) * 180 / Math.PI - 90;
    }
    const words = `${goal.verb ? goal.verb + ' · ' : ''}${goal.name}${far > 5 ? ` · ${Math.round(far)} m` : ''}`;
    if (this.words.textContent !== words) this.words.textContent = words;
    const half = this.goal.offsetWidth / 2;
    Object.assign(this.goal.style, { left: Math.max(half + 6 + side - EDGE, Math.min(w - half - 6 - side + EDGE, at[0])) + 'px', top: at[1] + 'px' });
    this.arrow.style.setProperty('--turn', turn + 'deg');
  }

  doors(list, screen, w, h) {
    const seen = new Set();
    for (const exit of list) {
      const at = screen(exit.at);
      if (!at || at[0] < 30 + w * (this.inset ?? 0) || at[0] > w - 30 - w * (this.inset ?? 0) || at[1] < 40 || at[1] > h - 90) continue;
      let node = this.exits.get(exit.id);
      if (!node) {
        node = button('', () => this.run(`room.use ${exit.id}`), exit.name);
        node.className = 'way-exit';
        this.exits.set(exit.id, node);
        this.marks.append(node);
      }
      const words = exit.verb || exit.name;
      if (node.textContent !== words) node.textContent = words;
      Object.assign(node.style, { left: at[0] + 'px', top: at[1] + 'px' });
      seen.add(exit.id);
    }
    for (const [id, node] of this.exits) node.hidden = !seen.has(id);
  }
}

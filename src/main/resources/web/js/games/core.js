/* Lõi chung của hai trò trong máy: nhịp cố định 60 lần một giây, đệm phím, bộ hạt, rung, khựng hình.
   Không đụng tới trang web, nên chạy được cả trong node để kiểm thử. */

export const STEP = 1 / 60;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Số ngẫu nhiên có hạt giống: cùng hạt thì ván diễn ra y như nhau. */
export function random(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Phím đang giữ và phím vừa bấm. Vừa bấm được nhớ vài nhịp, nên bấm sớm một chút vẫn ăn. */
export class Input {
  constructor(buffer = 8) {
    this.buffer = buffer;
    this.held = new Set();
    this.fresh = new Map();
    this.aim = [0, 0];
  }

  down(action) {
    if (!this.held.has(action)) this.fresh.set(action, this.buffer);
    this.held.add(action);
  }

  up(action) { this.held.delete(action); }
  has(action) { return this.held.has(action); }

  /** Lấy một lần bấm còn trong đệm. */
  take(action) { return this.fresh.delete(action); }

  tick() {
    for (const [action, left] of this.fresh) {
      if (left <= 1) this.fresh.delete(action);
      else this.fresh.set(action, left - 1);
    }
  }

  release() {
    this.held.clear();
    this.fresh.clear();
  }
}

/** Phản hồi khi trúng đòn: khựng hình, rung (bình phương độ mạnh), chớp, hạt, số. */
export class Fx {
  constructor(rand = random(7)) {
    this.rand = rand;
    this.stop = 0;
    this.trauma = 0;
    this.flash = 0;
    this.parts = [];
    this.texts = [];
  }

  hit(x, y, { stop = 4, shake = 0.3, count = 8, colour = '#ffd9a0', speed = 5 } = {}) {
    this.stop = Math.max(this.stop, stop);
    this.trauma = Math.min(1, this.trauma + shake);
    for (let i = 0; i < count; i++) {
      const a = this.rand() * Math.PI * 2, v = speed * (0.4 + this.rand());
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 14 + this.rand() * 14, colour });
    }
    if (this.parts.length > 300) this.parts.splice(0, this.parts.length - 300);
  }

  text(x, y, value, colour = '#fff') { this.texts.push({ x, y, value, colour, life: 40 }); }

  /** Một nhịp; trả true nếu đang khựng hình, lúc đó trò chơi đứng yên. */
  tick() {
    this.trauma = Math.max(0, this.trauma - 0.03);
    this.flash = Math.max(0, this.flash - 0.08);
    if (this.stop > 0) {
      this.stop--;
      return true;
    }
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy = p.vy * 0.9 + 0.2; p.life--;
    }
    for (const t of this.texts) { t.y -= 0.8; t.life--; }
    this.parts = this.parts.filter(p => p.life > 0);
    this.texts = this.texts.filter(t => t.life > 0);
    return false;
  }

  offset() {
    const k = this.trauma * this.trauma * 16;
    return [(this.rand() - 0.5) * k, (this.rand() - 0.5) * k];
  }

  draw(g) {
    for (const p of this.parts) {
      g.strokeStyle = p.colour;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      g.stroke();
    }
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'center';
    for (const t of this.texts) {
      g.globalAlpha = Math.min(1, t.life / 15);
      g.fillStyle = t.colour;
      g.fillText(t.value, t.x, t.y);
    }
    g.globalAlpha = 1;
  }
}

/** Chạy trò chơi theo nhịp cố định, vẽ mỗi khung hình. Khung hình chậm thì chạy bù, nhưng không quá 5 nhịp. */
export function run(game, draw) {
  let last = performance.now(), rest = 0, id = 0;
  const frame = now => {
    rest = Math.min(rest + (now - last) / 1000, STEP * 5);
    last = now;
    for (; rest >= STEP; rest -= STEP) game.step();
    draw();
    id = requestAnimationFrame(frame);
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}

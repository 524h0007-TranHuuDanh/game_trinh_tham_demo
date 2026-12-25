const TICKS_PER_SECOND = 60, DELAY = 2, KEEP = 30, JUMP = 1;

const between = (a, b, k) => a && b && Math.hypot(...b.map((v, i) => v - a[i])) < JUMP ? a.map((v, i) => v + (b[i] - v) * k) : b;

/**
 * Vị trí nhân vật theo số nhịp của engine. Trình duyệt phát lại chậm hai nhịp và nội suy,
 * nên bước đi đều dù gói tin tới sớm muộn khác nhau.
 */
export class Track {
  constructor() { this.points = []; }

  /** room: [đã tì vào đồ vật tới đâu, nhích ra bao nhiêu, đang nâng bao nhiêu], null khi không ở trong phòng. */
  push(tick, hero, partner, room = null, third = null) {
    const newest = this.points.at(-1);
    if (newest && tick < newest.tick) this.points = []; // engine khởi động lại
    if (newest && tick === newest.tick) this.points.pop();
    this.points.push({ tick, hero, partner, room, third });
    if (this.points.length > KEEP) this.points.shift();
  }

  /** Tiến đầu phát thêm chừng này giây rồi trả về { hero, partner }. */
  advance(seconds) {
    const list = this.points, newest = list.at(-1);
    this.head = (this.head ?? newest.tick - DELAY) + seconds * TICKS_PER_SECOND;
    const late = newest.tick - DELAY - this.head;
    // Lệch ít thì chỉnh từ từ cho khỏi thấy, lệch nhiều (vừa mở lại tab) thì nhảy thẳng tới.
    this.head += Math.abs(late) > 10 ? late : late * Math.min(1, seconds * 3);
    this.head = Math.min(this.head, newest.tick);
    const next = list.findIndex(p => p.tick >= this.head), a = list[next - 1], b = list[next];
    if (!a) return b;
    const k = (this.head - a.tick) / (b.tick - a.tick);
    return { hero: between(a.hero, b.hero, k), partner: between(a.partner, b.partner, k), room: between(a.room, b.room, k), third: between(a.third, b.third, k) };
  }
}

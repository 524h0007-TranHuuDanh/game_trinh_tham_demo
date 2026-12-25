import { button, make } from './dom.js';

/** Dải khung hình: nấc giây, các khóa hình thoi, vạch đỏ là lúc đang xem. Bấm vào dải để tua, bấm khóa để tới đúng khóa. */
export class KeyStrip {
  /** onSeek(giây), onRemove(giây). */
  constructor({ onSeek, onRemove }) {
    this.onSeek = onSeek;
    this.seconds = 3;
    this.time = 0;
    this.keys = [];
    this.track = make('div', { className: 'strip-track', title: 'Bấm hoặc kéo để tua' });
    this.head = make('div', { className: 'strip-head' });
    this.clock = make('output', { textContent: '0.00' });
    this.remove = button('Bỏ khung', () => { const key = this.current(); if (key) onRemove(key.t); });
    this.root = make('div', { className: 'strip' }, this.track, make('div', { className: 'strip-row' }, this.clock, this.remove));
    this.track.onpointerdown = e => { this.track.setPointerCapture(e.pointerId); this.pick(e); };
    this.track.onpointermove = e => { if (this.track.hasPointerCapture(e.pointerId)) this.pick(e); };
  }

  pick(e) {
    const box = this.track.getBoundingClientRect(), raw = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * this.seconds;
    const near = this.keys.find(k => Math.abs(k.t - raw) < this.seconds * 0.025);
    this.time = Math.round((near ? near.t : raw) * 100) / 100;
    this.draw();
    this.onSeek(this.time);
  }

  current() { return this.keys.find(k => Math.abs(k.t - this.time) < 0.02); }

  set({ keys = this.keys, seconds = this.seconds, time = this.time }) {
    Object.assign(this, { keys, seconds: Math.max(0.5, seconds), time });
    this.draw();
  }

  draw() {
    const at = t => `${Math.min(100, t / this.seconds * 100)}%`, step = [0.25, 0.5, 1, 2, 5, 10, 30].find(s => this.seconds / s <= 12) ?? 60;
    const nodes = [];
    for (let t = 0; t <= this.seconds + 1e-6; t += step) nodes.push(make('i', { textContent: String(Math.round(t * 100) / 100), style: `left:${at(t)}` }));
    for (const k of this.keys) nodes.push(make('b', { title: `${k.t} giây: ${k.label}`, style: `left:${at(k.t)}`, className: k.off ? 'off' : '' }));
    this.head.style.left = at(this.time);
    this.track.replaceChildren(...nodes, this.head);
    this.clock.textContent = `${this.time.toFixed(2)} giây${this.current() ? ' · ' + this.current().label : ''}`;
    this.remove.disabled = !this.current();
  }
}

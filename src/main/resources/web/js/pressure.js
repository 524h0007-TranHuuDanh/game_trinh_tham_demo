import { make } from './studio/dom.js';

const EASE = t => t * t * (3 - 2 * t);
const HOLD = 2.6; // giữ phím chừng này giây là đủ một hơi

/**
 * Cảm giác ngộp: hai mép khung hình khép lại, viền tối đập theo nhịp tim, ý nghĩ chen vào quanh mép,
 * máy quay nghiêng, tiến sát hay "dolly zoom" theo câu đang nói. Engine tính mức (frame.pressure, frame.talk.cam), ở đây chỉ vẽ.
 */
export class PressureView {
  constructor(app) {
    this.app = app;
    this.level = this.close = this.tilt = this.push = this.vertigo = this.air = 0;
    this.nextThought = 3;
    this.root = make('div', { id: 'pressure' });
    this.root.setAttribute('aria-hidden', 'true');
    this.bars = [make('i', { className: 'bar left' }), make('i', { className: 'bar right' })];
    this.edge = make('i', { className: 'edge' });
    this.words = make('div', { className: 'words' });
    this.root.append(this.edge, this.words, ...this.bars);
    this.hint = make('button', { id: 'breathe', type: 'button', hidden: true });
    this.hint.append(make('i'), make('span', { textContent: 'Giữ Q · hít một hơi' }));
    app.canvas.parentElement.append(this.root, this.hint);
    addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat && this.ready && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) this.inhale(); });
    addEventListener('keyup', e => { if (e.code === 'KeyQ') this.exhale(); });
    addEventListener('blur', () => this.exhale());
    this.hint.addEventListener('pointerdown', () => this.inhale());
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) this.hint.addEventListener(type, () => this.exhale());
  }

  get ready() { return this.able; }

  inhale() { this.breathing = true; }

  /** Thả ra: đủ hơi thì mới tính. */
  async exhale() {
    if (!this.breathing) return;
    this.breathing = false;
    const full = this.air >= 1;
    if (full) this.app.room.say((await this.app.run('pressure.breathe', true)).message);
  }

  /** Gọi mỗi khung hình, sau khi máy quay đã đặt xong. */
  frame(seconds) {
    const { frame, room, camera } = this.app, playing = this.app.mode === 'PLAY', inside = playing && !!frame.room;
    const want = inside ? frame.pressure : null, cam = playing && frame.talk?.cam || {};
    const near = (v, goal, speed) => v + (goal - v) * (1 - Math.exp(-seconds * speed));
    this.air = this.breathing ? Math.min(1, this.air + seconds / HOLD) : Math.max(0, this.air - seconds / 1.2);
    this.level = near(this.level, want?.level ?? 0, 1.2);
    // màn kết mở khung ra thật chậm, còn lại thì khép dần không ai để ý
    this.close = near(this.close, (want?.close ?? 0) * (1 - 0.35 * EASE(this.air)), frame.ending ? 0.35 : 0.8);
    this.tilt = near(this.tilt, cam.tilt ?? 0, 1.1);
    this.push = near(this.push, cam.push ?? 0, 0.8);
    this.vertigo = near(this.vertigo, cam.vertigo ?? 0, 1.4);
    this.shoot(camera.play, seconds);
    this.paint(room, frame, seconds);
  }

  /** Dolly zoom: máy lao vào mà góc mở nới ra vừa đủ để người giữ nguyên cỡ, chỉ có phố sau lưng trôi xa đi. */
  shoot(play, seconds) {
    this.clock = (this.clock ?? 0) + seconds * (0.9 + this.level * 1.6);
    if (this.vertigo > 0.005) {
      const k = 1 - this.vertigo;
      play.fov = 2 * Math.atan(Math.tan((play.fov ?? this.app.camera.wide) / 2) / k);
      play.distance *= k;
    }
    if (this.push > 0.005) play.distance *= 1 - this.push;
    // hơi thở của chính máy quay: đứng yên mà khung hình vẫn phập phồng
    if (this.level > 0.25) play.pitch += Math.sin(this.clock) * 0.0035 * this.level;
    const canvas = this.app.canvas, turn = Math.abs(this.tilt) > 0.05 ? `rotate(${this.tilt.toFixed(2)}deg) scale(${(1 + Math.abs(this.tilt) * 0.026).toFixed(3)})` : '';
    if (canvas.style.transform !== turn) canvas.style.transform = turn;
  }

  paint(room, frame, seconds) {
    const upright = this.app.camera.aspect < 1.2; // màn hình dọc thì không còn chỗ mà khép
    const wide = `${(this.close * (upright ? 4 : 17)).toFixed(2)}%`;
    if (wide !== this.wide) {
      this.wide = wide;
      this.root.style.setProperty('--close', wide);
    }
    const level = Math.round(this.level * 20) / 20;
    if (level !== this.shown) {
      this.shown = level;
      this.root.style.setProperty('--level', level);
      this.root.style.setProperty('--beat', `${(1.35 - 0.7 * level).toFixed(2)}s`);
      this.root.classList.toggle('beating', level >= 0.3);
    }
    this.able = this.level > 0.28 && !room.open && !frame.talk && !frame.cutscene && room.active;
    // chỉ nhắc một lúc mỗi khi nặng thêm một nấc; biết rồi thì thôi, phím Q lúc nào cũng dùng được
    if (this.able && this.level > (this.told ?? 0) + 0.12) Object.assign(this, { told: this.level, remind: 9 });
    this.remind = Math.max(0, (this.remind ?? 0) - (this.able ? seconds : 0));
    this.hint.hidden = !(this.able && (this.remind || this.air || matchMedia('(pointer: coarse)').matches));
    room.way.narrow(this.close * (upright ? 0.04 : 0.17));
    this.hint.style.setProperty('--air', this.air.toFixed(2));
    if ((this.nextThought -= seconds) > 0) return;
    const crowd = frame.talk?.limit ? 2 : 1, list = room.active ? frame.pressure?.thoughts ?? [] : [];
    this.nextThought = (7.5 - 5.5 * this.level) / crowd * (0.7 + Math.random() * 0.6);
    if (this.level > 0.1 && list.length && !room.open && this.words.childElementCount < 1 + this.level * 8) this.think(list[Math.floor(Math.random() * list.length)]);
  }

  /** Một ý nghĩ hiện quanh mép khung, đứng một lúc rồi loãng đi; càng ngộp càng lấn vào giữa. */
  think(text) {
    const side = Math.random() < 0.5 ? -1 : 1, deep = 6 + Math.random() * (12 + 16 * this.level), node = make('span', { textContent: text });
    const edge = this.close * 17 + (this.app.frame.talk ? Math.min(deep, 12) : deep);
    Object.assign(node.style, { [side < 0 ? 'left' : 'right']: `${edge}%`, top: `${(this.app.frame.talk ? 10 : 14) + Math.random() * (this.app.frame.talk ? 34 : 54)}%`, fontSize: `${15 + Math.random() * (6 + 16 * this.level)}px` });
    node.style.setProperty('--turn', `${(Math.random() * 14 - 7).toFixed(1)}deg`);
    node.addEventListener('animationend', () => node.remove());
    this.words.append(node);
  }
}

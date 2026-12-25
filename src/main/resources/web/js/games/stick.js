import { Fx, Input, clamp, random } from './core.js';

/* Người que đấu boss. step() là luật chơi (không đụng tới trang web), draw() chỉ vẽ. Mọi số đo lấy từ data/games. */

export const W = 960, H = 540;
const FLOOR = 450, GRAVITY = 0.75;

export class Stick {
  constructor(data, emit = () => {}, seed = 1) {
    this.data = data;
    this.emit = emit;
    this.seed = seed;
    this.input = new Input();
    this.choose();
  }

  /** Về màn chọn tướng. */
  choose() {
    this.hero = null;
    this.stage = 0;
    this.score = 0;
    this.over = '';
    this.time = 0;
    this.rand = random(this.seed++);
    this.fx = new Fx(random(this.seed * 7));
  }

  /** Thẻ tướng để vẽ và để bấm chuột. */
  cards() {
    if (this.hero) return [];
    return this.data.heroes.map((h, i) => ({ x: 36 + i * 228, y: 150, w: 204, h: 300, name: h.name }));
  }

  pick(i) {
    if (this.hero || !this.data.heroes[i]) return;
    this.hero = this.data.heroes[i];
    this.fight();
  }

  fight() {
    const hero = this.hero, boss = this.boss_ = this.data.bosses[this.stage];
    const kept = this.p && this.stage ? this.p.energy : 0;
    this.p = { x: 220, y: FLOOR, vy: 0, face: 1, hp: hero.hp, energy: kept, state: 'idle', t: 0, combo: 0, dash: 0, safe: 0, shield: 0, shieldT: 0, cool: [0, 0, 0], cast: null, leap: null, bonus: 1 };
    this.b = { x: 720, y: FLOOR, face: -1, hp: boss.hp, state: 'idle', t: 90, move: null, phase: 1, hurt: 0, last: '', stun: 0, burn: 0 };
    this.shots = [];
    this.hostile = [];
    this.drops = [];
    this.waves = [];
    this.ghosts = [];
    this.zones = [];
    this.meteors = [];
    this.beam = 0;
    this.chain = 0;
    this.chainLeft = 0;
    this.over = '';
    this.clock = 0;
    this.fx.text(W / 2, 200, boss.name, '#ffd166');
  }

  step() {
    const stopped = this.fx.tick(), input = this.input;
    this.time++;
    if (!this.hero) {
      const n = [1, 2, 3, 4].find(i => input.take('pick' + i));
      if (n) this.pick(n - 1);
      input.tick();
      return;
    }
    if (this.over) {
      if (input.take('again')) {
        if (this.over === 'next') { this.stage++; this.fight(); } else this.choose();
      }
      input.tick();
      return;
    }
    if (stopped) return; // khựng hình: phím vẫn nằm trong đệm
    this.clock++;
    this.player();
    this.boss();
    this.fly();
    this.magic();
    if (this.chainLeft > 0 && --this.chainLeft === 0) this.chain = 0;
    input.tick();
    this.ghosts = this.ghosts.filter(g => --g.life > 0);
  }

  player() {
    const p = this.p, hero = this.hero, common = this.data.common, input = this.input;
    p.safe = Math.max(0, p.safe - 1);
    p.dash = Math.max(0, p.dash - 1);
    p.cool = p.cool.map(c => Math.max(0, c - 1));
    if (p.shieldT > 0 && --p.shieldT === 0) p.shield = 0;
    p.t++;
    const grounded = p.y >= FLOOR;
    const move = (input.has('right') ? 1 : 0) - (input.has('left') ? 1 : 0);
    if (p.state === 'hurt' && p.t > 18) p.state = 'idle';
    if (p.state === 'dash') {
      p.x += p.face * common.dash.speed;
      if (p.t % 2 === 0) this.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 12 });
      if (p.t >= common.dash.frames) p.state = 'idle';
    } else if (p.state === 'attack') {
      const hit = common.combo[p.combo];
      if (p.t === hit.windup) this.strike(hit);
      if (p.t >= hit.windup + 2 && p.combo < common.combo.length - 1 && input.take('attack')) this.begin('attack', p.combo + 1);
      else if (p.t >= hit.windup + hit.recover) p.state = 'idle';
      else if (p.t < hit.windup) p.x += p.face * 1.6;
    } else if (p.state === 'skill') {
      if (p.t === 8) this.release(p.cast);
      if (p.t > 22) p.state = 'idle';
    } else if (p.state === 'cut') {
      p.x += p.face * p.cast.speed;
      this.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 14 });
      if (!p.cast.done && Math.abs(p.x - this.b.x) < 55) { p.cast.done = true; this.wound(p.cast.damage, this.b.x, p.y - 70, true); }
      if (p.t >= p.cast.frames) p.state = 'idle';
    } else if (p.state === 'leap') {
      p.x += p.face * 6;
      if (p.t > 6 && p.y >= FLOOR) { this.slam(p.cast, p.x, p.cast.reach); p.state = 'idle'; }
    } else if (p.state === 'flurry') {
      p.safe = 2;
      if (p.t % 5 === 0) {
        const side = p.t % 10 ? 1 : -1;
        this.ghosts.push({ x: this.b.x + side * 60, y: FLOOR - this.rand() * 90, face: -side, life: 12 });
        this.wound(p.cast.damage, this.b.x + side * 20, FLOOR - 40 - this.rand() * 110, false);
      }
      if (p.t >= p.cast.count * 5) p.state = 'idle';
    }
    if (p.state === 'idle' || p.state === 'guard' || p.state === 'run') {
      if (move) p.face = move;
      const n = [0, 1, 2].find(i => !p.cool[i] && input.take('s' + (i + 1)));
      if (input.take('dash') && !p.dash) {
        p.safe = common.dash.frames + 2;
        p.dash = common.dash.cooldown;
        this.begin('dash');
      } else if (p.energy >= 100 && input.take('ult')) {
        p.energy = 0;
        p.safe = 30;
        this.fx.flash = 0.7;
        this.cast(hero.skills[3]);
      } else if (n !== undefined) {
        p.cool[n] = hero.skills[n].cooldown;
        this.cast(hero.skills[n]);
      } else if (input.take('attack')) this.begin('attack', 0);
      else if (input.has('guard') && grounded) {
        if (p.state !== 'guard') this.begin('guard');
      } else {
        p.state = move ? 'run' : 'idle';
        p.x += move * hero.speed;
      }
      if (grounded && input.take('jump')) p.vy = -hero.jump;
    }
    p.vy += GRAVITY;
    p.y += p.vy;
    if (p.y >= FLOOR) { p.y = FLOOR; p.vy = 0; }
    p.x = clamp(p.x, 40, W - 40);
  }

  begin(state, combo = 0) {
    Object.assign(this.p, { state, t: 0, combo });
  }

  /** Bắt đầu một chiêu: chiêu di chuyển thì vào thế ngay, còn lại lấy đà vài nhịp rồi tung. */
  cast(skill) {
    const p = this.p, own = { ...skill };
    p.cast = own;
    this.fx.text(p.x, p.y - 150, own.name, this.hero.colour);
    if (own.kind === 'cut') { p.safe = own.frames + 4; this.begin('cut'); }
    else if (own.kind === 'leap') { p.vy = -13; p.safe = 14; this.begin('leap'); }
    else if (own.kind === 'flurry') this.begin('flurry');
    else this.begin('skill');
  }

  release(s) {
    const p = this.p, b = this.b, colour = this.hero.colour;
    if (s.kind === 'wave') this.shots.push({ x: p.x + p.face * 40, y: p.y - 60, vx: p.face * s.speed, damage: s.damage, size: s.size, pierce: s.pierce, burn: s.burn, colour });
    else if (s.kind === 'burst') this.slam(s, p.x, s.reach);
    else if (s.kind === 'shield') Object.assign(p, { shield: s.hits, shieldT: s.frames });
    else if (s.kind === 'trap') this.zones.push({ x: clamp(p.x + p.face * 150, 60, W - 60), w: s.width, life: s.frames, damage: s.damage, colour });
    else if (s.kind === 'blink') {
      this.ghosts.push({ x: p.x, y: p.y, face: p.face, life: 18 });
      p.x = clamp(b.x - b.face * 80, 40, W - 40);
      p.face = Math.sign(b.x - p.x) || 1;
      p.safe = 24;
      p.bonus = s.bonus;
    } else if (s.kind === 'meteor') for (let i = 0; i < s.count; i++) this.meteors.push({ wait: i * 9, x: 0, y: -60, damage: s.damage, colour });
    else if (s.kind === 'quake') {
      for (let i = 0; i < 9; i++) this.fx.hit(60 + i * 105, FLOOR, { stop: 10, shake: 0.4, count: 8, colour });
      this.wound(s.damage, b.x, b.y - 120, true);
      b.stun = s.stun;
      this.hostile = this.drops = this.waves = [];
    } else if (s.kind === 'beam') {
      this.beam = 24;
      if ((b.x - p.x) * p.face > -30) this.wound(s.damage, b.x, p.y - 60, true);
    }
  }

  /** Đòn quét quanh một điểm: gây sát thương, làm boss choáng và đứt đòn đang lấy đà. */
  slam(s, x, reach) {
    const b = this.b;
    this.fx.hit(x, FLOOR - 10, { stop: 6, shake: 0.7, count: 22, colour: this.hero.colour });
    this.waves.push({ x, vx: -11, mine: true }, { x, vx: 11, mine: true });
    if (Math.abs(b.x - x) > reach) return;
    this.wound(s.damage, b.x, FLOOR - 90, true);
    if (s.stun) { b.stun = s.stun; Object.assign(b, { state: 'idle', t: 20, move: null }); }
  }

  /** Đòn đánh thường của người chơi: trúng nếu boss ở trước mặt, trong tầm. */
  strike(hit) {
    const p = this.p, b = this.b, gap = (b.x - p.x) * p.face;
    if (gap < -20 || gap > hit.reach + 34 || p.y < FLOOR - 140) return;
    const damage = Math.round(hit.damage * (this.hero.power ?? 1) * p.bonus);
    p.bonus = 1;
    this.wound(damage, p.x + p.face * Math.min(gap, hit.reach), p.y - 70, p.combo === this.data.common.combo.length - 1);
  }

  wound(damage, x, y, heavy) {
    const b = this.b, p = this.p;
    if (b.hp <= 0) return;
    this.chain++;
    this.chainLeft = 100;
    const real = Math.round(damage * (1 + Math.min(20, this.chain) * 0.015));
    b.hp = Math.max(0, b.hp - real);
    b.hurt = 8;
    if (p.state !== 'flurry') p.energy = Math.min(100, p.energy + real * 0.42);
    this.score += real;
    this.fx.hit(x, y, heavy ? { stop: 7, shake: 0.55, count: 16, colour: this.hero.colour } : { stop: 3, shake: 0.22, count: 7 });
    this.fx.text(x, y - 24, String(real), heavy ? '#ffb347' : '#fff');
    if (b.hp <= 0) return this.finish('win');
    if (b.phase === 1 && b.hp <= this.boss_.hp / 2) {
      Object.assign(b, { phase: 2, state: 'roar', t: 70, move: null, stun: 0 });
      this.fx.flash = 0.8;
      this.fx.trauma = 1;
      this.emit('phase');
    }
  }

  /** Boss đánh trúng: đỡ đúng lúc thì phản đòn, đỡ thường thì mất ít máu, đang lướt thì trượt qua, có khiên thì khiên chịu. */
  struck(damage, from) {
    const p = this.p;
    if (this.over) return;
    if (p.safe > 0) {
      if (p.state === 'dash') {
        this.fx.text(p.x, p.y - 130, 'Né đẹp!', '#9fe8ff');
        p.energy = Math.min(100, p.energy + 12);
        p.safe = 1;
        this.emit('perfect');
      }
      return;
    }
    const guarding = p.state === 'guard' && Math.sign(from - p.x || p.face) === p.face;
    if (guarding && p.t <= this.data.common.parry) {
      this.fx.hit(p.x + p.face * 30, p.y - 70, { stop: 9, shake: 0.5, count: 18, colour: '#9fe8ff' });
      this.fx.text(p.x, p.y - 130, 'Phản đòn!', '#9fe8ff');
      p.energy = Math.min(100, p.energy + 28);
      p.safe = 20;
      Object.assign(this.b, { state: 'recover', t: 70, move: null });
      return this.emit('perfect');
    }
    if (p.shield > 0) {
      p.shield--;
      p.safe = 30;
      this.fx.hit(p.x, p.y - 70, { stop: 3, shake: 0.2, count: 10, colour: this.hero.colour });
      return this.fx.text(p.x, p.y - 120, 'Khiên!', this.hero.colour);
    }
    const taken = guarding ? Math.ceil(damage * 0.25) : damage;
    p.hp = Math.max(0, p.hp - taken);
    p.safe = 40;
    this.chain = 0;
    this.fx.hit(p.x, p.y - 70, { stop: guarding ? 3 : 6, shake: guarding ? 0.25 : 0.6, count: 10, colour: '#ff6b6b' });
    this.fx.text(p.x, p.y - 110, '-' + taken, '#ff6b6b');
    if (!guarding) {
      this.begin('hurt');
      p.x += Math.sign(p.x - from || 1) * 46;
      this.emit('hurt');
    }
    if (p.hp <= 0) this.finish('lose');
  }

  boss() {
    const b = this.b, p = this.p, cfg = this.boss_, fast = b.phase === 2;
    b.hurt = Math.max(0, b.hurt - 1);
    if (b.burn > 0 && --b.burn % 20 === 0) this.wound(2, b.x, b.y - 60, false);
    if (b.stun > 0) { b.stun--; return; }
    const zone = this.zones.find(z => Math.abs(z.x - b.x) < z.w / 2), drag = zone ? 0.4 : 1;
    b.t--;
    const gap = p.x - b.x, haste = fast ? cfg.phase2.haste : 1;
    if (b.state === 'idle' || b.state === 'roar') {
      b.face = Math.sign(gap) || b.face;
      if (b.state === 'idle' && Math.abs(gap) > 110) b.x += b.face * cfg.speed * drag * (fast ? cfg.phase2.speed : 1);
      if (b.t > 0) return;
      // chọn đòn: hợp tầm, không lặp đòn vừa dùng
      const choices = cfg.moves.filter(m => (!m.phase || m.phase <= b.phase) && m.id !== b.last && (m.kind !== 'slash' || Math.abs(gap) < m.reach + 70));
      const move = choices[Math.floor(this.rand() * choices.length)];
      Object.assign(b, { state: 'windup', t: Math.round(move.windup * haste), move, last: move.id });
    } else if (b.state === 'windup') {
      if (b.t > 0) return;
      Object.assign(b, { state: 'active', t: b.move.active, done: false });
      if (b.move.kind === 'slam') {
        this.waves.push({ x: b.x, vx: -7, damage: b.move.damage }, { x: b.x, vx: 7, damage: b.move.damage });
        this.fx.hit(b.x + b.face * 50, FLOOR, { stop: 4, shake: 0.8, count: 20, colour: '#c9b8a0' });
      }
    } else if (b.state === 'active') {
      const m = b.move;
      if (m.kind === 'slash' || m.kind === 'slam') {
        const ahead = gap * b.face;
        if (!b.done && ahead > -40 && ahead < m.reach && p.y > FLOOR - 110) {
          b.done = true;
          this.struck(m.damage, b.x);
        }
      } else if (m.kind === 'charge') {
        b.x = clamp(b.x + b.face * 12 * drag, 60, W - 60);
        if (b.t % 3 === 0) this.ghosts.push({ x: b.x, y: b.y, face: b.face, life: 10, big: true });
        if (!b.done && Math.abs(p.x - b.x) < m.reach && p.y > FLOOR - 100) {
          b.done = true;
          this.struck(m.damage, b.x - b.face * 30);
        }
      } else if (m.kind === 'throw') {
        if (b.t % m.every === 0) {
          b.face = Math.sign(gap) || b.face;
          const x = b.x + b.face * 40, y = b.y - 90, dx = p.x - x, dy = p.y - 55 - y, far = Math.hypot(dx, dy) || 1;
          this.hostile.push({ x, y, vx: dx / far * 9, vy: dy / far * 9, damage: m.damage });
        }
      } else if (b.t % 9 === 0) this.drops.push({ x: clamp(p.x + (this.rand() - 0.5) * 260, 40, W - 40), y: -40, wait: 26, damage: m.damage });
      if (b.t <= 0) Object.assign(b, { state: 'recover', t: Math.round(m.recover * haste) });
    } else if (b.state === 'recover' && b.t <= 0) Object.assign(b, { state: 'idle', t: Math.round((26 + this.rand() * 30) * haste), move: null });
  }

  fly() {
    const p = this.p, b = this.b;
    for (const s of this.shots) {
      s.x += s.vx;
      if (!s.done && Math.abs(s.x - b.x) < 30 + s.size) {
        s.done = true;
        if (s.burn) b.burn = s.burn * 10;
        this.wound(s.damage, b.x, s.y, true);
      }
    }
    for (const s of this.hostile) {
      s.x += s.vx;
      s.y += s.vy;
      if (!s.done && Math.abs(s.x - p.x) < 18 && s.y > p.y - 105 && s.y < p.y + 5) { s.done = true; this.struck(s.damage, s.x - s.vx * 4); }
    }
    for (const w of this.waves) { // sóng đất của boss: phải nhảy qua; sóng của mình chỉ là hiệu ứng
      w.x += w.vx;
      if (!w.mine && !w.done && Math.abs(w.x - p.x) < 22 && p.y > FLOOR - 30) {
        w.done = true;
        this.struck(w.damage, w.x - w.vx * 4);
      }
    }
    for (const d of this.drops) {
      if (d.wait-- > 0) continue;
      d.y += 16;
      if (!d.done && Math.abs(d.x - p.x) < 24 && d.y > p.y - 100 && d.y < p.y) {
        d.done = true;
        this.struck(d.damage, d.x);
      }
    }
    this.shots = this.shots.filter(s => (!s.done || s.pierce) && s.x > -50 && s.x < W + 50);
    this.hostile = this.hostile.filter(s => !s.done && s.x > -30 && s.x < W + 30 && s.y < FLOOR + 10);
    this.waves = this.waves.filter(w => w.x > -30 && w.x < W + 30);
    this.drops = this.drops.filter(d => d.y < FLOOR && !d.done);
  }

  /** Sao rơi, vũng mực, nét bút. */
  magic() {
    const b = this.b;
    if (this.beam > 0) this.beam--;
    for (const z of this.zones) if (--z.life % 30 === 0 && Math.abs(z.x - b.x) < z.w / 2) this.wound(z.damage, b.x, b.y - 30, false);
    this.zones = this.zones.filter(z => z.life > 0);
    for (const m of this.meteors) {
      if (m.wait-- > 0) continue;
      if (!m.x) m.x = b.x + (this.rand() - 0.5) * 110;
      m.y += 22;
      if (m.y > FLOOR - 40) { m.done = true; this.wound(m.damage, m.x, FLOOR - 50, false); }
    }
    this.meteors = this.meteors.filter(m => !m.done);
  }

  finish(result) {
    if (this.over) return;
    const bonus = result === 'win' ? Math.max(1, Math.round(100000 / (this.clock / 60 + 30)) + this.p.hp * 10) : 0;
    this.score += bonus;
    this.over = result === 'win' && this.stage < this.data.bosses.length - 1 ? 'next' : result;
    this.fx.stop = 20;
    this.fx.flash = 1;
    this.fx.trauma = 1;
    this.emit(result, result === 'win' ? this.score : 0);
  }

  draw(g) {
    const [sx, sy] = this.fx.offset();
    g.save();
    this.backdrop(g);
    if (!this.hero) {
      this.roster(g);
      g.restore();
      return;
    }
    const p = this.p, b = this.b, boss = this.boss_, colour = this.hero.colour;
    g.translate(sx, sy);
    for (const z of this.zones) {
      g.fillStyle = z.colour + '55';
      g.beginPath();
      g.ellipse(z.x, FLOOR + 4, z.w / 2, 10, 0, 0, 7);
      g.fill();
    }
    this.warn(g);
    for (const ghost of this.ghosts) {
      g.globalAlpha = ghost.life / 30;
      figure(g, ghost.x, ghost.y, ghost.face, ghost.big ? boss.scale : 1, ghost.big ? boss.blade : colour, POSE.run(0));
    }
    g.globalAlpha = 1;
    figure(g, b.x, b.y, b.face, boss.scale, b.hurt ? '#fff' : b.state === 'windup' && b.t % 8 < 4 ? '#ff6b6b' : '#08080d', this.bossPose(), boss.blade, boss.length);
    if (b.stun > 0) for (let i = 0; i < 3; i++) {
      const a = this.time * 0.12 + i * 2.1;
      g.fillStyle = '#ffd166';
      g.fillRect(b.x + Math.cos(a) * 30 - 3, b.y - 108 * boss.scale + Math.sin(a) * 8 - 3, 6, 6);
    }
    g.shadowColor = colour;
    g.shadowBlur = p.energy >= 100 ? 14 : 0;
    figure(g, p.x, p.y, p.face, 1, p.safe && p.state !== 'dash' && p.state !== 'flurry' && this.time % 6 < 3 ? '#777' : '#f4f1ea', this.playerPose(), colour, 62);
    g.shadowBlur = 0;
    if (p.shield > 0) {
      g.strokeStyle = colour;
      g.lineWidth = 3;
      g.globalAlpha = 0.45 + 0.2 * Math.sin(this.time * 0.2);
      g.beginPath();
      g.arc(p.x, p.y - 55, 62, 0, 7);
      g.stroke();
      g.globalAlpha = 1;
    }
    if (p.state === 'attack') {
      const hit = this.data.common.combo[p.combo];
      if (p.t >= hit.windup && p.t < hit.windup + 7) arc(g, p.x, p.y - 66, p.face, hit.reach, p.combo, 1 - (p.t - hit.windup) / 7, colour);
    }
    if (b.state === 'active' && b.move.kind === 'slash') arc(g, b.x, b.y - 100, b.face, b.move.reach, 0, 0.9, '#ff8a8a');
    for (const s of this.shots) {
      g.fillStyle = g.shadowColor = s.colour;
      g.shadowBlur = 18;
      g.beginPath();
      g.ellipse(s.x, s.y, s.size * 1.4, s.size, 0, 0, 7);
      g.fill();
      for (let k = 1; k < 4; k++) { g.globalAlpha = 0.4 / k; g.beginPath(); g.arc(s.x - s.vx * k * 2, s.y, s.size * (1 - k * 0.2), 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.shadowBlur = 0;
    }
    g.strokeStyle = boss.blade;
    g.lineWidth = 4;
    for (const s of this.hostile) {
      const a = this.time * 0.5;
      g.beginPath();
      g.moveTo(s.x - Math.cos(a) * 12, s.y - Math.sin(a) * 12);
      g.lineTo(s.x + Math.cos(a) * 12, s.y + Math.sin(a) * 12);
      g.moveTo(s.x - Math.cos(a + 1.3) * 12, s.y - Math.sin(a + 1.3) * 12);
      g.lineTo(s.x + Math.cos(a + 1.3) * 12, s.y + Math.sin(a + 1.3) * 12);
      g.stroke();
    }
    for (const w of this.waves) { g.strokeStyle = w.mine ? colour : '#c9b8a0'; g.beginPath(); g.moveTo(w.x - 16, FLOOR); g.lineTo(w.x, FLOOR - 30); g.lineTo(w.x + 16, FLOOR); g.stroke(); }
    for (const d of this.drops) {
      g.strokeStyle = d.wait > 0 ? '#ff6b6b88' : '#ffd0d0';
      g.lineWidth = d.wait > 0 ? 2 : 4;
      g.beginPath();
      g.moveTo(d.x, d.wait > 0 ? FLOOR - 4 : d.y - 40);
      g.lineTo(d.x + (d.wait > 0 ? 18 : 0), d.wait > 0 ? FLOOR - 4 : d.y);
      g.stroke();
    }
    for (const m of this.meteors) {
      if (!m.x) continue;
      g.strokeStyle = m.colour;
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(m.x - 26, m.y - 60); g.lineTo(m.x, m.y); g.stroke();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(m.x, m.y, 9, 0, 7); g.fill();
    }
    if (this.beam) {
      g.globalAlpha = this.beam / 24;
      g.fillStyle = colour;
      g.fillRect(p.face > 0 ? p.x + 30 : 0, p.y - 78 - this.beam / 2, p.face > 0 ? W - p.x : p.x - 30, 36 + this.beam);
      g.fillStyle = '#fff';
      g.fillRect(p.face > 0 ? p.x + 30 : 0, p.y - 66, p.face > 0 ? W - p.x : p.x - 30, 12);
      g.globalAlpha = 1;
    }
    this.fx.draw(g);
    g.restore();
    this.hud(g);
    if (this.fx.flash) { g.fillStyle = 'rgba(255,255,255,' + this.fx.flash * 0.6 + ')'; g.fillRect(0, 0, W, H); }
    if (this.over === 'next') banner(g, 'Hạ được ' + boss.name + '!', 'Enter để đấu ' + this.data.bosses[this.stage + 1].name);
    else if (this.over) banner(g, this.over === 'win' ? 'Sạch bóng!' : 'Gục rồi…', 'Điểm ' + this.score + ' · Enter để chọn lại tướng');
  }

  /** Trời đêm, trăng, hai lớp mái nhà và tàn lửa bay. */
  backdrop(g) {
    const boss = this.hero ? this.boss_ : this.data.bosses[0], late = this.hero && this.b.phase === 2;
    const sky = g.createLinearGradient(0, 0, 0, FLOOR);
    sky.addColorStop(0, boss.sky);
    sky.addColorStop(1, late ? '#5c2b3a' : '#2e3354');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = late ? '#ff9a8a' : '#e8ecff';
    g.shadowColor = g.fillStyle;
    g.shadowBlur = 30;
    g.beginPath();
    g.arc(760, 110, 46, 0, 7);
    g.fill();
    g.shadowBlur = 0;
    for (const [colour, base, step, tall] of [['#161a30', FLOOR, 74, 130], ['#0f1120', FLOOR, 118, 80]]) {
      g.fillStyle = colour;
      for (let i = 0, x = 0; x < W; i++, x += step) {
        const h = 40 + ((i * 53 + step) % tall);
        g.fillRect(x, base - h, step - 6, h);
        g.fillStyle = '#ffd98a55';
        for (let k = 0; k < 3; k++) if ((i * 7 + k * 5) % 4 === 0) g.fillRect(x + 12 + k * 18, base - h + 14, 7, 9);
        g.fillStyle = colour;
      }
    }
    g.fillStyle = '#0a0b13';
    g.fillRect(0, FLOOR, W, H - FLOOR);
    g.fillStyle = late ? '#e8485a66' : '#6fd3ff33';
    g.fillRect(0, FLOOR, W, 3);
    g.fillStyle = late ? '#ff7a52' : '#9fb4ff';
    for (let i = 0; i < 26; i++) g.fillRect((i * 137 + this.time * (0.3 + i % 3 * 0.2)) % W, FLOOR - ((i * 71 + this.time * (0.4 + i % 4 * 0.15)) % 380), 2, 2);
  }

  /** Màn chọn tướng. */
  roster(g) {
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = 'bold 40px sans-serif';
    g.fillText('CHỌN TƯỚNG', W / 2, 78);
    g.font = '15px sans-serif';
    g.fillStyle = '#c9cfe8';
    g.fillText('Bấm vào thẻ hoặc gõ 1–4 · ba trận liền, máu đầy lại sau mỗi trận', W / 2, 108);
    this.cards().forEach((c, i) => {
      const hero = this.data.heroes[i], hover = this.input.aim[0] > c.x && this.input.aim[0] < c.x + c.w && this.input.aim[1] > c.y && this.input.aim[1] < c.y + c.h;
      const lift = hover ? 10 : 0, x = c.x + c.w / 2;
      g.fillStyle = hover ? '#232744ee' : '#14172bdd';
      g.fillRect(c.x, c.y - lift, c.w, c.h);
      g.strokeStyle = hero.colour;
      g.lineWidth = hover ? 3 : 1;
      g.strokeRect(c.x, c.y - lift, c.w, c.h);
      figure(g, x - 8, c.y + 128 - lift, 1, 1, '#f4f1ea', hover ? POSE.strike(1, Math.floor(this.time / 16) % 2) : POSE.idle(this.time * 0.05 + i), hero.colour, 56);
      g.textAlign = 'center';
      g.fillStyle = hero.colour;
      g.font = 'bold 24px sans-serif';
      g.fillText((i + 1) + ' · ' + hero.name, x, c.y + 164 - lift);
      g.fillStyle = '#c9cfe8';
      g.font = '12px sans-serif';
      g.fillText(hero.note, x, c.y + 184 - lift);
      g.fillText('Máu ' + hero.hp + ' · Tốc ' + hero.speed, x, c.y + 201 - lift);
      g.textAlign = 'left';
      hero.skills.forEach((s, k) => {
        g.fillStyle = k === 3 ? '#ffd166' : hero.colour;
        g.font = 'bold 13px sans-serif';
        g.fillText('QWER'[k], c.x + 24, c.y + 228 + k * 19 - lift);
        g.fillStyle = '#eef0fa';
        g.font = '13px sans-serif';
        g.fillText(s.name, c.x + 46, c.y + 228 + k * 19 - lift);
      });
    });
  }

  hud(g) {
    const p = this.p, b = this.b, boss = this.boss_, hero = this.hero;
    bar(g, 24, 22, 260, p.hp / hero.hp, '#6fd3ff', hero.name + ' · ' + p.hp);
    bar(g, 24, 42, 190, p.energy / 100, '#ffd166', '');
    bar(g, W - 424, 22, 400, b.hp / boss.hp, '#e8485a', boss.name + (b.phase === 2 ? ' · nổi điên' : ''));
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = 'bold 13px sans-serif';
    g.fillText('Trận ' + (this.stage + 1) + '/' + this.data.bosses.length + ' · ' + this.score, W / 2, 33);
    if (this.chain > 2) {
      g.fillStyle = '#ffd166';
      g.font = 'italic bold ' + Math.min(44, 22 + this.chain) + 'px sans-serif';
      g.textAlign = 'right';
      g.fillText('×' + this.chain, W - 30, 100);
    }
    hero.skills.forEach((s, k) => {
      const x = 24 + k * 62, y = H - 68, left = k < 3 ? p.cool[k] / s.cooldown : 1 - p.energy / 100;
      g.fillStyle = '#000000b0';
      g.fillRect(x, y, 54, 54);
      g.strokeStyle = left <= 0 ? (k === 3 ? '#ffd166' : hero.colour) : '#555a70';
      g.lineWidth = left <= 0 ? 2.5 : 1;
      g.strokeRect(x, y, 54, 54);
      g.textAlign = 'center';
      g.fillStyle = left <= 0 ? '#fff' : '#777c94';
      g.font = 'bold 22px sans-serif';
      g.fillText('QWER'[k], x + 27, y + 28);
      g.font = '9px sans-serif';
      g.fillText(s.name, x + 27, y + 46);
      if (left > 0) {
        g.fillStyle = '#000000a0';
        g.fillRect(x, y, 54, 54 * Math.min(1, left));
        if (k < 3) { g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText(Math.ceil(p.cool[k] / 60) + 's', x + 27, y + 14); }
      }
    });
  }

  /** Vùng sắp bị đánh, hiện trong lúc boss lấy đà. */
  warn(g) {
    const b = this.b;
    if (b.state !== 'windup') return;
    const m = b.move;
    g.fillStyle = 'rgba(255, 80, 90, .18)';
    if (m.kind === 'slash' || m.kind === 'slam') g.fillRect(b.face > 0 ? b.x : b.x - m.reach, FLOOR - 120, m.reach, 120);
    else if (m.kind === 'charge') g.fillRect(b.face > 0 ? b.x : 0, FLOOR - 90, b.face > 0 ? W - b.x : b.x, 90);
    g.fillStyle = '#ffb3b3';
    g.font = 'bold 18px sans-serif';
    g.textAlign = 'center';
    g.fillText(m.name, b.x, b.y - 120 * this.boss_.scale - 14);
  }

  playerPose() {
    const p = this.p;
    if (p.state === 'attack') {
      const hit = this.data.common.combo[p.combo], k = p.t < hit.windup ? 0 : 1;
      return POSE.strike(p.combo, k);
    }
    if (p.state === 'skill') return POSE.strike(2, p.t < 8 ? 0 : 1);
    if (p.state === 'cut') return POSE.strike(1, 1);
    if (p.state === 'leap') return POSE.strike(2, p.vy < 2 ? 0 : 1);
    if (p.state === 'flurry') return POSE.strike(Math.floor(p.t / 5) % 3, 1);
    if (p.state === 'guard') return POSE.guard();
    if (p.state === 'hurt') return POSE.hurt();
    if (p.y < FLOOR) return POSE.jump();
    return p.state === 'run' || p.state === 'dash' ? POSE.run(this.time * 0.35) : POSE.idle(this.time * 0.05);
  }

  bossPose() {
    const b = this.b;
    if (b.stun > 0) return POSE.hurt();
    if (b.state === 'windup') return b.move.kind === 'charge' ? POSE.guard() : POSE.strike(b.move.kind === 'slash' ? 0 : 2, 0);
    if (b.state === 'active') return b.move.kind === 'charge' ? POSE.run(b.t * 0.6) : POSE.strike(b.move.kind === 'slash' ? 0 : 2, 1);
    if (b.state === 'roar') return POSE.roar();
    return Math.abs(this.p.x - b.x) > 110 && b.state === 'idle' ? POSE.run(this.time * 0.18) : POSE.idle(this.time * 0.04);
  }
}

/* Dáng que: [hông y, ngực x, ngực y, tay trước, tay sau, chân trước, chân sau, góc vũ khí], toạ độ theo chân, quay mặt sang phải. */
export const POSE = {
  idle: t => [-44, 2, -80 + Math.sin(t) * 2, [22, -56], [-14, -52], [14, 0], [-14, 0], -0.9],
  run: t => [-42 + Math.abs(Math.sin(t)) * 4, 12, -76, [20 - Math.sin(t) * 16, -58], [-4 + Math.sin(t) * 16, -56], [Math.sin(t) * 28, -Math.max(0, Math.cos(t)) * 14], [-Math.sin(t) * 28, -Math.max(0, -Math.cos(t)) * 14], -0.3],
  jump: () => [-48, 6, -84, [26, -90], [-22, -76], [18, -20], [-12, -14], -1.2],
  guard: () => [-40, -2, -74, [24, -78], [18, -62], [20, 0], [-22, 0], -1.55],
  hurt: () => [-40, -16, -70, [-6, -50], [-30, -60], [6, 0], [-22, 0], 0.8],
  roar: () => [-46, 0, -86, [34, -100], [-34, -100], [24, 0], [-24, 0], -1.3],
  strike: (combo, k) => [
    [-42, -4, -78, [-18, -92], [-12, -56], [20, 0], [-20, 0], -2.5], [-40, 16, -74, [46, -60], [-20, -50], [30, 0], [-24, 0], 0.25],
    [-42, 0, -80, [-20, -44], [8, -60], [18, 0], [-18, 0], 2.4], [-42, 14, -78, [40, -90], [-16, -52], [28, 0], [-22, 0], -0.7],
    [-38, -6, -74, [-4, -118], [-14, -110], [16, 0], [-18, 0], -2.2], [-30, 20, -60, [46, -30], [30, -38], [36, 0], [-30, 0], 0.75],
  ][combo * 2 + k],
};

export function figure(g, x, y, face, scale, colour, pose, blade = null, length = 62) {
  const [hip, cx, cy, front, back, footF, footB, angle] = pose;
  g.save();
  g.translate(x, y);
  g.scale(face * scale, scale);
  g.strokeStyle = g.fillStyle = colour;
  g.lineWidth = 6;
  g.lineCap = g.lineJoin = 'round';
  const limb = (from, to, bend) => {
    g.beginPath();
    g.moveTo(...from);
    g.quadraticCurveTo((from[0] + to[0]) / 2 + bend, (from[1] + to[1]) / 2, ...to);
    g.stroke();
  };
  limb([0, hip], footF, 10);
  limb([0, hip], footB, 10);
  limb([0, hip], [cx, cy], 0);
  limb([cx, cy + 6], back, -8);
  limb([cx, cy + 6], front, -8);
  g.beginPath();
  g.arc(cx + 2, cy - 16, 13, 0, 7);
  g.fill();
  if (blade) {
    g.strokeStyle = blade;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(...front);
    g.lineTo(front[0] + Math.cos(angle) * length / scale, front[1] + Math.sin(angle) * length / scale);
    g.stroke();
  }
  g.restore();
}

/** Vệt chém hình lưỡi liềm. */
function arc(g, x, y, face, reach, combo, alpha, colour) {
  const [from, to] = [[-2.3, 0.7], [1.9, -1], [-2.6, 1.2]][combo];
  g.save();
  g.translate(x, y);
  g.scale(face, 1);
  g.globalAlpha = alpha;
  g.fillStyle = colour;
  g.beginPath();
  g.arc(0, 0, reach, from, to, to < from);
  g.arc(reach * 0.12, 0, reach * 0.68, to, from, to > from);
  g.fill();
  g.restore();
}

export function bar(g, x, y, w, share, colour, label) {
  g.fillStyle = '#00000088';
  g.fillRect(x, y, w, 14);
  g.fillStyle = colour;
  g.fillRect(x + 2, y + 2, (w - 4) * clamp(share, 0, 1), 10);
  if (!label) return;
  g.fillStyle = '#fff';
  g.font = '13px sans-serif';
  g.textAlign = 'left';
  g.fillText(label, x + 6, y + 11);
}

export function banner(g, title, hint) {
  g.fillStyle = '#000000aa';
  g.fillRect(0, H / 2 - 70, W, 140);
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.font = 'bold 48px sans-serif';
  g.fillText(title, W / 2, H / 2 + 4);
  g.font = '18px sans-serif';
  g.fillText(hint, W / 2, H / 2 + 42);
}

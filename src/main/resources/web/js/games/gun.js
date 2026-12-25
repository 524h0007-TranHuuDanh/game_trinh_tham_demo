import { Fx, Input, clamp, random } from './core.js';
import { H, W, banner, bar } from './stick.js';

/* Bắn súng theo đợt nhìn từ trên xuống. step() là luật chơi, draw() chỉ vẽ. Địch, đợt, nâng cấp lấy từ data/games. */

export class Gun {
  constructor(data, emit = () => {}, seed = 1) {
    this.data = data;
    this.emit = emit;
    this.seed = seed;
    this.input = new Input();
    this.input.aim = [W / 2 + 100, H / 2];
    this.reset();
  }

  reset() {
    this.rand = random(this.seed++);
    this.fx = new Fx(random(this.seed * 7));
    this.hero = null;
    this.stats = { ...this.data.heroes[0], max: this.data.heroes[0].hp };
    this.p = { x: W / 2, y: H / 2, hp: this.stats.hp, ammo: this.stats.mag, reload: 0, cool: 0, safe: 0, angle: 0, kick: 0, dash: 0, rolling: 0, bomb: 0, flash: 0 };
    this.bombs = [];
    this.stains = [];
    this.wave = -1;
    this.score = 0;
    this.streak = 0;
    this.streakLeft = 0;
    this.bullets = [];
    this.spits = [];
    this.enemies = [];
    this.queue = [];
    this.choices = null;
    this.over = '';
    this.time = 0;
    this.choices = this.data.heroes; // chọn người trực trước, rồi đợt một mới tới
  }

  next() {
    const wave = this.data.waves[++this.wave];
    if (!wave) return this.finish('win');
    this.queue = Object.entries(wave).flatMap(([kind, n]) => Array(n).fill(kind)).sort(() => this.rand() - 0.5);
    if (wave.chu) this.queue.sort((a, b) => (a === 'chu') - (b === 'chu')); // boss ra trước tiên (lấy từ cuối)
    this.gap = 60;
    this.fx.text(W / 2, H / 2 - 120, `Đợt ${this.wave + 1}`, '#ffd166');
  }

  step() {
    const stopped = this.fx.tick(), input = this.input;
    if (this.over) {
      if (input.take('again')) this.reset();
      input.tick();
      return;
    }
    if (this.choices) { // nghỉ giữa hai đợt: chọn một nâng cấp
      const n = [1, 2, 3].find(i => input.take(`pick${i}`));
      if (n) this.pick(n - 1);
      input.tick();
      return;
    }
    if (stopped) return;
    this.time++;
    this.player();
    this.spawn();
    this.swarm();
    this.fire();
    if (this.streakLeft > 0 && --this.streakLeft === 0) this.streak = 0;
    input.tick();
    if (!this.over && !this.queue.length && !this.enemies.length) this.rest();
  }

  rest() {
    this.emit('wave');
    if (this.wave + 1 >= this.data.waves.length) return this.next();
    const pool = [...this.data.upgrades].sort(() => this.rand() - 0.5);
    this.choices = pool.slice(0, 3);
    this.spits = [];
    this.bullets = [];
    this.input.release();
  }

  pick(i) {
    const up = this.choices?.[i];
    if (!up) return;
    if (!this.hero) {
      this.hero = up;
      this.stats = { ...up, max: up.hp };
      Object.assign(this.p, { hp: up.hp, ammo: up.mag });
      this.choices = null;
      return this.next();
    }
    const s = this.stats;
    if (up.stat === 'hp') this.p.hp = Math.min(s.max, this.p.hp + up.add);
    else s[up.stat] = up.mul ? s[up.stat] * up.mul : s[up.stat] + up.add;
    this.p.ammo = Math.round(s.mag);
    this.p.reload = 0;
    this.choices = null;
    this.next();
  }

  player() {
    const p = this.p, s = this.stats, input = this.input;
    let dx = (input.has('right') ? 1 : 0) - (input.has('left') ? 1 : 0), dy = (input.has('down') ? 1 : 0) - (input.has('up') ? 1 : 0);
    const long = Math.hypot(dx, dy) || 1;
    const roll = this.data.dash;
    p.dash = Math.max(0, p.dash - 1);
    p.bomb = Math.max(0, p.bomb - 1);
    p.flash = Math.max(0, p.flash - 1);
    if (input.take('dash') && !p.dash && (dx || dy)) Object.assign(p, { rolling: roll.frames, dash: roll.cooldown, safe: roll.frames + 6, roll: [dx / long, dy / long] });
    if (p.rolling > 0) {
      p.rolling--;
      [dx, dy] = p.roll;
      this.fx.parts.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 10, colour: s.colour });
    }
    const pace = p.rolling ? roll.speed : s.speed, far = Math.hypot(dx, dy) || 1;
    p.x = clamp(p.x + dx / far * pace, 20, W - 20);
    p.y = clamp(p.y + dy / far * pace, 20, H - 20);
    if (input.take('skill') && !p.bomb) {
      const g = this.data.grenade;
      p.bomb = g.cooldown;
      this.bombs.push({ x: p.x, y: p.y, tx: input.aim[0], ty: input.aim[1], left: g.fuse });
    }
    p.angle = Math.atan2(input.aim[1] - p.y, input.aim[0] - p.x);
    p.safe = Math.max(0, p.safe - 1);
    p.cool = Math.max(0, p.cool - 1);
    p.kick *= 0.8;
    if (p.reload > 0 && --p.reload === 0) p.ammo = Math.round(s.mag);
    if (input.take('reload') && p.ammo < s.mag && !p.reload) p.reload = Math.round(s.reload);
    if (input.has('fire') && !p.cool && !p.reload) {
      if (p.ammo <= 0) { p.reload = Math.round(s.reload); return; }
      p.ammo--;
      p.cool = Math.round(s.rate);
      p.kick = s.rate > 20 ? 11 : 6;
      p.flash = 4;
      for (let i = 0; i < s.pellets; i++) {
        const a = p.angle + (this.rand() - 0.5) * s.spread;
        this.bullets.push({ x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24, vx: Math.cos(a) * s.bullet, vy: Math.sin(a) * s.bullet, left: Math.round(s.pierce), life: s.life ?? 200, seen: new Set() });
      }
      this.fx.trauma = Math.min(1, this.fx.trauma + (s.rate > 20 ? 0.24 : 0.08));
    }
  }

  spawn() {
    if (!this.queue.length || --this.gap > 0) return;
    this.gap = Math.max(14, 40 - this.wave * 5);
    const kind = this.queue.pop(), e = this.data.enemies[kind], side = Math.floor(this.rand() * 4), t = this.rand();
    const [x, y] = [[t * W, -30], [W + 30, t * H], [t * W, H + 30], [-30, t * H]][side];
    this.enemies.push({ kind, x, y, hp: e.hp, hurt: 0, cool: e.shoot?.every ?? 0 });
  }

  swarm() {
    const p = this.p;
    for (const a of this.enemies) {
      const e = this.data.enemies[a.kind], dx = p.x - a.x, dy = p.y - a.y, far = Math.hypot(dx, dy) || 1;
      a.hurt = Math.max(0, a.hurt - 1);
      const inside = a.x > 0 && a.x < W && a.y > 0 && a.y < H;
      const go = e.shoot && far < e.shoot.range && inside ? 0 : e.speed;
      a.x += dx / far * go;
      a.y += dy / far * go;
      for (const other of this.enemies) { // không chồng lên nhau
        if (other === a) continue;
        const ox = a.x - other.x, oy = a.y - other.y, gap = Math.hypot(ox, oy), need = e.size + this.data.enemies[other.kind].size;
        if (gap > 0 && gap < need) { a.x += ox / gap * (need - gap) * 0.1; a.y += oy / gap * (need - gap) * 0.1; }
      }
      if (e.shoot && inside && --a.cool <= 0) {
        a.cool = e.shoot.every;
        this.spits.push({ x: a.x, y: a.y, vx: dx / far * e.shoot.speed, vy: dy / far * e.shoot.speed, damage: e.damage });
      }
      if (e.ring && inside && this.time % e.ring.every === 0) for (let i = 0; i < e.ring.count; i++) {
        const at = i / e.ring.count * Math.PI * 2 + this.time * 0.01;
        this.spits.push({ x: a.x, y: a.y, vx: Math.cos(at) * e.ring.speed, vy: Math.sin(at) * e.ring.speed, damage: 12 });
      }
      if (e.brood && inside && this.time % e.brood.every === 0) this.queue.push(...Array(e.brood.count).fill(e.brood.kind));
      if (far < e.size + 14) this.struck(e.damage, a);
    }
    for (const s of this.spits) {
      s.x += s.vx;
      s.y += s.vy;
      if (Math.hypot(s.x - p.x, s.y - p.y) < 16) { s.done = true; this.struck(s.damage, s); }
    }
    this.spits = this.spits.filter(s => !s.done && s.x > -20 && s.x < W + 20 && s.y > -20 && s.y < H + 20);
  }

  struck(damage, from) {
    const p = this.p;
    if (p.safe || this.over) return;
    p.hp = Math.max(0, p.hp - damage);
    p.safe = 45;
    this.streak = 0;
    this.fx.hit(p.x, p.y, { stop: 4, shake: 0.55, count: 12, colour: '#ff6b6b' });
    this.fx.flash = 0.4;
    const far = Math.hypot(p.x - from.x, p.y - from.y) || 1;
    p.x = clamp(p.x + (p.x - from.x) / far * 24, 20, W - 20);
    p.y = clamp(p.y + (p.y - from.y) / far * 24, 20, H - 20);
    this.emit('hurt');
    if (p.hp <= 0) this.finish('lose');
  }

  /** Lựu đạn bay tới chỗ ngắm rồi nổ, hất mọi thứ quanh đó. */
  blast() {
    const g = this.data.grenade;
    for (const b of this.bombs) {
      b.x += (b.tx - b.x) * 0.12;
      b.y += (b.ty - b.y) * 0.12;
      if (--b.left > 0) continue;
      this.fx.hit(b.x, b.y, { stop: 7, shake: 0.85, count: 40, colour: '#ffb347', speed: 9 });
      this.fx.flash = 0.5;
      this.stains.push({ x: b.x, y: b.y, r: g.radius * 0.45, colour: '#000000' });
      for (const a of this.enemies) {
        const far = Math.hypot(a.x - b.x, a.y - b.y) || 1, e = this.data.enemies[a.kind];
        if (far > g.radius + e.size) continue;
        a.hp -= g.damage;
        a.hurt = 10;
        if (a.kind !== 'chu') { a.x += (a.x - b.x) / far * 40; a.y += (a.y - b.y) / far * 40; }
        if (a.hp <= 0) this.kill(a, e);
      }
    }
    this.bombs = this.bombs.filter(b => b.left > 0);
  }

  fire() {
    this.blast();
    for (const b of this.bullets) {
      if (--b.life <= 0) b.left = 0;
      // viên đạn nhanh hơn người địch: xét vài điểm dọc đường bay
      for (let k = 0; k < 3 && b.left > 0; k++) {
        b.x += b.vx / 3;
        b.y += b.vy / 3;
        for (const a of this.enemies) {
          const e = this.data.enemies[a.kind];
          if (a.hp <= 0 || b.seen.has(a) || Math.hypot(a.x - b.x, a.y - b.y) > e.size + 3) continue;
          b.seen.add(a);
          b.left--;
          a.hp -= this.stats.damage;
          a.hurt = 6;
          a.x += b.vx * 0.3;
          a.y += b.vy * 0.3;
          this.fx.hit(b.x, b.y, { stop: 0, shake: 0.05, count: 4, colour: e.colour, speed: 3 });
          if (a.hp <= 0) this.kill(a, e);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter(b => b.left > 0 && b.x > 0 && b.x < W && b.y > 0 && b.y < H);
    this.enemies = this.enemies.filter(a => a.hp > 0);
  }

  kill(a, e) {
    this.streak++;
    this.streakLeft = 150;
    const gain = e.score * Math.min(5, 1 + Math.floor(this.streak / 4));
    this.score += gain;
    this.stains.push({ x: a.x, y: a.y, r: e.size * 0.9, colour: e.colour });
    if (this.stains.length > 90) this.stains.shift();
    this.fx.hit(a.x, a.y, { stop: e.size > 20 ? 6 : 2, shake: e.size > 20 ? 0.45 : 0.15, count: 14, colour: e.colour });
    this.fx.text(a.x, a.y - 16, `+${gain}`, '#ffd166');
    this.emit('kill');
    if (this.streak % 6 === 0) this.emit('streak');
  }

  finish(result) {
    if (this.over) return;
    this.over = result;
    this.fx.flash = 0.8;
    this.emit(result, this.score);
  }

  draw(g) {
    const [sx, sy] = this.fx.offset(), p = this.p;
    g.save();
    g.fillStyle = '#15131d';
    g.fillRect(0, 0, W, H);
    g.translate(sx, sy);
    g.strokeStyle = '#242031';
    g.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y <= H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (const s of this.stains) { // vết còn lại trên sàn
      g.fillStyle = s.colour;
      g.globalAlpha = s.colour === '#000000' ? 0.35 : 0.16;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(s.x + Math.cos(k * 2.3) * s.r * 0.6, s.y + Math.sin(k * 1.7) * s.r * 0.45, s.r * (0.7 - k * 0.11), s.r * (0.5 - k * 0.08), k, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#ffe9a8';
    g.lineWidth = 3;
    for (const b of this.bullets) { g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 1.3, b.y - b.vy * 1.3); g.stroke(); }
    for (const b of this.bombs) {
      g.strokeStyle = '#ffb34788';
      g.lineWidth = 2;
      g.beginPath(); g.arc(b.tx, b.ty, this.data.grenade.radius * (1 - b.left / this.data.grenade.fuse), 0, 7); g.stroke();
      g.fillStyle = b.left % 8 < 4 ? '#ff6b6b' : '#3b3f55';
      g.beginPath(); g.arc(b.x, b.y, 7, 0, 7); g.fill();
    }
    g.fillStyle = '#b6e06a';
    for (const s of this.spits) { g.beginPath(); g.arc(s.x, s.y, 6, 0, 7); g.fill(); }
    for (const a of this.enemies) {
      const e = this.data.enemies[a.kind], look = Math.atan2(p.y - a.y, p.x - a.x);
      g.fillStyle = a.hurt ? '#fff' : e.colour;
      g.strokeStyle = '#08070c';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(a.x, a.y, e.size, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = '#08070c';
      for (const side of [-0.45, 0.45]) { g.beginPath(); g.arc(a.x + Math.cos(look + side) * e.size * 0.55, a.y + Math.sin(look + side) * e.size * 0.55, Math.max(2, e.size * 0.13), 0, 7); g.fill(); }
    }
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.angle);
    g.fillStyle = '#3b3f55';
    g.fillRect(8 - p.kick, -4, 24, 8);
    g.fillStyle = p.safe && this.time % 6 < 3 ? '#777' : '#e8e2da';
    g.beginPath();
    g.arc(0, 0, 14, 0, 7);
    g.fill();
    g.fillStyle = '#3a2620';
    g.beginPath();
    g.arc(-3, 0, 10, 0, 7);
    g.fill();
    g.restore();
    if (p.flash) { g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(p.x + Math.cos(p.angle) * 36, p.y + Math.sin(p.angle) * 36, 6 + p.flash * 2, 0, 7); g.fill(); }
    this.torch(g);
    this.fx.draw(g);
    g.restore();
    const boss = this.enemies.find(a => a.kind === 'chu');
    if (boss) bar(g, W / 2 - 210, H - 34, 420, boss.hp / this.data.enemies.chu.hp, '#c9a0ff', this.data.enemies.chu.name);
    bar(g, 24, 22, 240, p.hp / this.stats.max, '#6fd3ff', this.hero?.name ?? 'Khải');
    if (this.hero) {
      g.font = '13px sans-serif';
      g.textAlign = 'left';
      g.fillStyle = p.bomb ? '#777c94' : '#ffb347';
      g.fillText('E lựu đạn ' + (p.bomb ? Math.ceil(p.bomb / 60) + 's' : 'sẵn'), 24, 80);
      g.fillStyle = p.dash ? '#777c94' : '#9fe8ff';
      g.fillText('Space né ' + (p.dash ? '…' : 'sẵn'), 150, 80);
    }
    g.fillStyle = '#fff';
    g.font = 'bold 18px sans-serif';
    g.textAlign = 'left';
    g.fillText(p.reload ? 'Đang nạp…' : `Đạn ${p.ammo}/${Math.round(this.stats.mag)}`, 24, 60);
    g.textAlign = 'right';
    g.fillText(`Đợt ${Math.min(this.wave + 1, this.data.waves.length)}/${this.data.waves.length} · ${this.score}${this.streak > 1 ? ` · chuỗi ${this.streak}` : ''}`, W - 24, 34);
    g.strokeStyle = '#ffffffaa';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(...this.input.aim, 9, 0, 7);
    g.stroke();
    if (this.fx.flash) { g.fillStyle = `rgba(255,120,120,${this.fx.flash * 0.35})`; g.fillRect(0, 0, W, H); }
    if (this.choices) this.drawChoices(g);
    if (this.over) banner(g, this.over === 'win' ? 'Trời sáng rồi!' : 'Bị nuốt mất…', `Điểm ${this.score} · Enter để chơi lại`);
  }

  /** Trời tối: chỉ quanh người và trong vệt đèn pin là rõ, ngoài đó còn thấy lờ mờ. */
  torch(g) {
    const p = this.p;
    g.save();
    g.fillStyle = 'rgba(4, 3, 10, .62)';
    g.beginPath();
    g.rect(-40, -40, W + 80, H + 80);
    g.moveTo(p.x, p.y);
    g.arc(p.x, p.y, 420, p.angle - 0.42, p.angle + 0.42);
    g.closePath();
    g.moveTo(p.x + 90, p.y);
    g.arc(p.x, p.y, 90, 0, Math.PI * 2);
    g.fill('evenodd');
    g.restore();
  }

  /** Chỗ của ba thẻ nâng cấp, để vẽ và để bấm. */
  cards() { return this.choices?.map((c, i) => ({ x: W / 2 - 330 + i * 230, y: H / 2 - 60, w: 200, h: 120, name: c.name })) ?? []; }

  drawChoices(g) {
    g.fillStyle = '#000000b0';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = 'bold 28px sans-serif';
    g.fillText(this.hero ? 'Chọn một nâng cấp' : 'Đêm nay ai trực?', W / 2, H / 2 - 100);
    this.cards().forEach((c, i) => {
      g.fillStyle = '#2a2740';
      g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = '#fff';
      g.font = 'bold 20px sans-serif';
      g.fillText(c.name, c.x + c.w / 2, c.y + (this.hero ? 62 : 44));
      g.font = '14px sans-serif';
      if (!this.hero) {
        g.fillStyle = this.choices[i].colour;
        g.fillText(this.choices[i].note, c.x + c.w / 2, c.y + 68);
        g.fillStyle = '#fff';
      }
      g.fillText(`phím ${i + 1}`, c.x + c.w / 2, c.y + 98);
    });
  }
}

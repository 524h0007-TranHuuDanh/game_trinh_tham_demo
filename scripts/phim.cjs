// Đồ nghề làm cắt cảnh cho mọi kịch bản scripts/dung_*.cjs: tư thế (still, play, breath, savePoses) và bàn dựng Film.
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, '..', 'data'), r2 = v => +v.toFixed(3);

const still = (o, seconds = 1) => ({ seconds, loop: false, frames: [{ t: 0, ...o }] });
const play = (seconds, ...frames) => ({ seconds, loop: false, frames });
const breath = (seconds, a, b) => ({ seconds, frames: [{ t: 0, ...a }, { t: 0.5, ...a, ...b }] });
/** Ghi các tư thế có tên bắt đầu bằng prefix vào data/behavior/poses.json; tên cũ cùng prefix thì bỏ. */
function savePoses(prefix, poses) {
  const file = path.join(DATA, 'behavior/poses.json'), all = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const name of Object.keys(all)) if (name.startsWith(prefix)) delete all[name];
  fs.writeFileSync(file, '{\n' + Object.entries({ ...all, ...poses }).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
}

// ═════ BÀN DỰNG ═════
const ease01 = u => u * u * (3 - 2 * u), mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const headingTo = (from, to) => Math.atan2(to[1] - from[1], -(to[0] - from[0])) * 180 / Math.PI;
class Film {
  constructor(name, setting, cast) {
    Object.assign(this, { name, setting, t: 0, cuts: [], free: {}, spot: {}, face_: {} });
    this.lanes = Object.fromEntries(Object.keys(cast).map(k => [k, { poses: [], events: [], faces: [], tracks: {} }]));
    this.cast = cast;
    for (const [who, c] of Object.entries(cast)) { this.put(who, c.at, c.turn ?? 0); if (c.shown !== undefined) this.key(who, 'shown', c.shown); }
  }
  at(t) { this.t = t; return this; }
  wait(s) { this.t += s; return this; }
  key(who, track, v, ease = 'hold') { const list = who ? (this.lanes[who].tracks[track] ??= []) : (this.free[track] ??= []); const t = r2(this.t), old = list.findIndex(k => k.t === t); const k = { t, v: v === null ? null : [].concat(v).map(r2), ease }; if (old >= 0) list[old] = k; else list.push(k); return this; }
  /** Từ giá trị a tới b trong s giây, tính từ bây giờ; không đẩy thời gian. */
  ramp(who, track, a, b, s, ease = 'inout') { const t = this.t; this.key(who, track, a, ease); this.t = t + s; this.key(who, track, b); this.t = t; return this; }
  /** Chuỗi [giây kể từ bây giờ, giá trị] nối đều. */
  curve(who, track, list, ease = 'linear') { const t = this.t; list.forEach(([s, v], i) => { this.t = t + s; this.key(who, track, v, i + 1 < list.length ? ease : 'hold'); }); this.t = t; return this; }
  put(who, [x, y, z = 0], turn) { this.key(who, 'place', this.spot[who] = [x, y, z]); if (turn !== undefined) this.key(who, 'turn', this.face_[who] = turn); return this; }
  go(who, to, s, ease = 'inout') { const from = this.spot[who]; to = [to[0], to[1], to[2] ?? 0]; this.ramp(who, 'place', from, to, s, ease); this.spot[who] = to; return this; }
  turn(who, to, s = 0.3) { if (Array.isArray(to)) to = headingTo(this.spot[who], to); const from = this.face_[who]; while (to - from > 180) to -= 360; while (to - from < -180) to += 360; this.ramp(who, 'turn', from, to, s); this.face_[who] = to; return this; }
  pose(who, name) { this.lanes[who].poses.push({ t: r2(this.t), name }); return this; }
  face(who, face, amount = 0.9) { this.lanes[who].faces.push({ t: r2(this.t), face, amount }); return this; }
  event(who, o) { this.lanes[who].events.push({ t: r2(this.t), ...o }); return this; }
  look(who, other, amount = 1) { if (other) this.key(who, 'gaze', Object.keys(this.cast).indexOf(other)); return this.key(who, 'watch', other ? amount : 0); }
  /** Quay đầu về một người hay một điểm [x, y, z] (m); bỏ trống là thôi. cao: tầm mắt của người được nhìn (m), k: ngoái mấy phần. */
  nhin(who, target, { cao = 1.55, k = 0.8 } = {}) {
    if (!target) return this.key(who, 'look', null).look(who, '');
    const me = this.spot[who], at = Array.isArray(target) ? target : [...this.spot[target].slice(0, 2), this.spot[target][2] + cao], a = -this.face_[who] * Math.PI / 180;
    const xa = Math.hypot(at[0] - me[0], at[1] - me[1]) || 1, truoc = [me[0] - Math.cos(a) * xa, me[1] - Math.sin(a) * xa], g = [0, 1].map(i => truoc[i] + (at[i] - truoc[i]) * k);
    if (!Array.isArray(target)) this.look(who, target);
    return this.key(who, 'look', [(g[1] - me[1]) * 100, (at[2] - me[2]) * 100, -(g[0] - me[0]) * 100], 'inout');
  }
  /** react: { người: nét mặt } đổi mặt người nghe khi câu nói đi được quá nửa. */
  say(who, text, o = {}) {
    this.event(who, { say: text }); const dai = o.for ?? 0.95 + text.length * 0.058;
    if (o.react) { this.wait(dai * 0.55); for (const [k, f] of Object.entries(o.react)) this.face(k, f, 1); this.wait(dai * 0.45); } else this.wait(dai);
    this.event(who, { hush: true }); return this.wait(o.pause ?? 0.45);
  }
  /** Giọng ngoài khung hình. */
  voice(text, o = {}) { const k = Object.keys(this.cast)[0]; this.event(k, { voice: text }); this.wait(o.for ?? 1.1 + text.length * 0.058); this.event(k, { voice: '' }); return this.wait(o.pause ?? 0.4); }
  /** Máy đứng ở eye nhìn tới target; zoom > 1 là ống kính dài hơn. shake là rung tay (m). */
  cut(eye, target, o = {}) { this.cuts.push({ t: this.t, from: [eye, target, o.zoom ?? 1], to: null, seconds: 0, shake: o.shake ?? 0 }); return this; }
  /** Máy đi từ chỗ đang đứng tới chỗ mới trong s giây. */
  dolly(eye, target, s, o = {}) { const last = this.cuts.at(-1), at = this.view(last, this.t); this.cuts.push({ t: this.t, from: at, to: [eye, target, o.zoom ?? at[2]], seconds: s, shake: o.shake ?? last.shake, ease: o.ease, joined: true }); return this; }
  view(c, t) { if (!c.to) return c.from; const k = Math.min(1, (t - c.t) / c.seconds), u = c.ease === 'out' ? 1 - (1 - k) ** 3 : c.ease === 'linear' ? k : ease01(k); return [mix(c.from[0], c.to[0], u), mix(c.from[1], c.to[1], u), c.from[2] + (c.to[2] - c.from[2]) * u]; }
  /** Va chạm: nét gió bùng rồi tắt, thời gian khựng lại một nhịp. */
  hit(power = 0.8, slow = 0.25, hold = 0.07) { this.curve('', 'impact', [[0, power], [0.05 + hold, power * 0.7], [0.22 + hold, 0]]); return this.curve('', 'rate', [[0, slow], [hold, slow], [hold + 0.12, 1]]); }
  camera(end) {
    const cam = [], aim = [], shot = []; let yawBefore;
    const push = (t, [eye, target, zoom], ease, shake) => {
      const wob = k => shake * (Math.sin(t * 7.3 + k * 2.1) * 0.6 + Math.sin(t * 12.7 + k * 4.4) * 0.4), e = eye.map((v, i) => v + wob(i)), g = target.map((v, i) => v + wob(i + 3) * 0.6);
      const d = g.map((v, i) => v - e[i]), far = Math.hypot(...d), reach = Math.max(1, far), dir = d.map(v => v / far);
      let yaw = Math.atan2(dir[1], dir[0]) * 180 / Math.PI; const pitch = -Math.asin(dir[2]) * 180 / Math.PI;
      if (yawBefore !== undefined && ease !== 'cut') { while (yaw - yawBefore > 180) yaw -= 360; while (yaw - yawBefore < -180) yaw += 360; }
      yawBefore = yaw; const k = { t: r2(t), ease: ease === 'cut' ? 'linear' : ease };
      cam.push({ ...k, v: [yaw, pitch, reach].map(r2) }); aim.push({ ...k, v: e.map((v, i) => r2(v + dir[i] * reach)) }); shot.push({ ...k, v: [r2(reach / zoom), r2(g[2]), 0] });
    };
    this.cuts.forEach((c, i) => {
      const stop = this.cuts[i + 1]?.t ?? end, moving = c.shake ? stop : Math.min(stop, c.t + c.seconds), step = c.seconds && c.seconds < 0.6 ? 0.04 : 0.1;
      if (moving <= c.t + 0.02) return push(c.t, this.view(c, c.t), 'hold', c.shake);
      const n = Math.max(1, Math.round((moving - c.t) / step));
      for (let k = 0; k <= n; k++) { const t = c.t + (moving - c.t) * k / n; if (k === n && stop - moving < 0.02) { if (!this.cuts[i + 1]?.joined) push(t - 0.012, this.view(c, t), 'hold', c.shake); } else push(t, this.view(c, t), k === n ? 'hold' : k ? 'linear' : c.joined ? 'linear' : 'cut', c.shake); }
    });
    return { camera: cam, aim, shot };
  }
  save(extra = {}) {
    const lane = who => { const { tracks, poses, events, faces } = this.lanes[who]; for (const k of Object.values(tracks)) k.sort((a, b) => a.t - b.t); return { tracks, poses, events, faces }; };
    const [lead, partner, third] = Object.keys(this.cast), main = lane(lead); for (const k of Object.values(this.free)) k.sort((a, b) => a.t - b.t);
    Object.assign(main.tracks, this.free, this.camera(this.t));
    const doc = { seconds: r2(this.t), lead: this.cast[lead].id, start: [0, 0], ...this.setting, ...extra, ...main, ...(partner && { partner: { character: this.cast[partner].id, at: this.cast[partner].at.slice(0, 2), ...lane(partner) } }), ...(third && { third: { character: this.cast[third].id, at: this.cast[third].at.slice(0, 2), ...lane(third) } }) };
    const compact = JSON.stringify(doc).replace(/("(?:seconds|tracks|things|poses|events|faces|partner|third|extras)":)/g, '\n$1').replace(/("[\w:]+":\[\{"t")/g, '\n $1');
    fs.writeFileSync(path.join(DATA, 'cutscene', this.name + '.json'), compact + '\n');
    console.log(this.name, r2(this.t) + ' giây,', this.cuts.length, 'cú máy');
  }
}

module.exports = { DATA, r2, still, play, breath, savePoses, Film, headingTo };

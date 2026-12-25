/*
 * Khớp bộ tóc giả với tranh theo từng điểm ảnh: mỗi góc tranh (và bản soi gương) có mặt nạ tóc, mỗi lọn được thử nắn nhiều lần,
 * lần nào làm bớt số điểm lệch thì giữ. Kết quả là danh sách headMesh.hair.wig.locks, ghi lại bằng data.set và sửa tay được.
 * Che khuất: tóc nằm sau sọ hoặc sau cổ thì không tính là nhìn thấy; chỗ mũ che và chỗ thấp hơn floor thì không xét.
 * Cái mũ (headMesh.hair.hat) khớp cùng cách: mỗi cột của dải mũ được nắn cho trùng mặt nạ mũ của tranh.
 */
import { barber, TURNED } from './wig.js';
import { hatPoint, HAT_GRID } from './hat.js';

const RAD = Math.PI / 180, RINGS = 11, SKIP = 2, FAR = 0.5, STRAY = 5, CLEAR = 14; // want: 0 không có, 1 có, SKIP không xét; xa tranh quá FAR cm thì một ô lệch tính bằng STRAY ô
const sidesOf = view => view.yaw % 180 ? [1, -1] : [1];

/** So bóng của lưới 3D với mặt nạ của tranh ở nhiều góc cùng lúc, đếm số ô lệch (wrong). */
class Silhouette {
  /** layer: phần tranh cần khớp ('hair' hay 'hat'). */
  constructor(views, layer, { cell = 0.2, seed = 1, only = null, floor = -99 } = {}) {
    Object.assign(this, { cell, floor, w: Math.ceil(32 / cell), h: Math.ceil(30 / cell), random: seed });
    this.angles = views.filter(v => !v.when && v[layer]).flatMap(v => sidesOf(v).filter(side => only === null || v.yaw * side === only).map(side => this.angle(v, side, layer)));
    this.wrong = 0;
    for (const a of this.angles) for (const v of a.want) this.wrong += v === 1 ? 1 : 0;
    for (const a of this.angles) a.cost = this.costs(a.want).map((c, k) => a.clear[k] ? CLEAR : c);
  }

  /** Giá của mỗi ô lệch: lọn lạc giữa trán hay bay ngoài mái tóc nhìn thấy ngay, nên đắt hơn lệch sát mép. */
  costs(want) {
    const { w, h } = this, near = Math.round(FAR / this.cell), cost = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (want[k] === SKIP) continue;
      let close = want[k] === 1;
      for (let v = Math.max(0, y - near); v <= Math.min(h - 1, y + near) && !close; v++) for (let u = Math.max(0, x - near); u <= Math.min(w - 1, x + near); u++) if (want[v * w + u]) close = true;
      cost[k] = close ? 1 : STRAY;
    }
    return cost;
  }

  /** Một góc đo: want = 1 ô nào tranh có; wall = độ sâu của vật che. */
  angle(view, side, layer) {
    const { w, h, cell } = this, phi = view.yaw * side * RAD, a = { cos: Math.cos(phi), sin: Math.sin(phi), name: view.yaw * side, want: new Uint8Array(w * h), wall: new Float32Array(w * h).fill(-99), count: new Uint16Array(w * h) };
    const { anchor: [ax, ay], cm } = view.place, face = view.bare?.open.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, view.width, view.height).data, slant = view.yaw % 180 && Math.abs(view.yaw) <= 90;
    a.clear = new Uint8Array(w * h);
    a.cut = new Uint8Array(w * h); // chỗ khối sọ thừa ra ngoài khuôn mặt tranh, SKIN_FS cắt bỏ nên không che được tóc phía sau
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = Math.round(ax + side * ((i + 0.5) * cell - 16) / cm), y = Math.round(ay - ((j + 0.5) * cell - 4) / cm);
      if (x < 0 || y < 0 || x >= view.width || y >= view.height) continue;
      const high = (j + 0.5) * cell - 4, ahead = ((i + 0.5) * cell - 16) * Math.sign(view.yaw * side);
      a.cut[j * w + i] = face && face[(y * view.width + x) * 4 + 3] < 128 && (high < 6.2 || (slant && ahead > 3 && high < 14)) ? 1 : 0;
      const k = y * view.width + x, hidden = layer !== 'hat' && view.hat?.mask[k];
      if (layer === 'hair' && view.hair.clear?.[k]) { a.clear[j * w + i] = 1; a.want[j * w + i] = 0; continue; }
      a.want[j * w + i] = hidden || (j + 0.5) * cell - 4 < this.floor ? SKIP : view[layer].mask[k];
    }
    return a;
  }

  /* Trong game máy nhìn hơi chúc xuống, mái tóc nhô trước mặt vì thế trễ xuống so với mắt: đo như đã trễ để mái vẫn chừa đúng chỗ tranh chừa. */
  seen(a, [x, y, z]) { const deep = z * a.cos - x * a.sin; return [(x * a.cos + z * a.sin + 16) / this.cell, (y - Math.max(0, deep - 8) * 0.14 + 4) / this.cell, deep]; }

  fill(A, B, C, hit) {
    const { w, h } = this, area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (Math.abs(area) < 1e-6) return;
    const x0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(A[0], B[0], C[0]) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(A[1], B[1], C[1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, u = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / area, v = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / area, s = 1 - u - v;
      if (u >= 0 && v >= 0 && s >= 0) hit(y * w + x, u * A[2] + v * B[2] + s * C[2]);
    }
  }

  /** Những ô mà một mảnh lưới che được, theo từng góc. */
  trace(rows, cols, point) {
    const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => point(r, c)));
    return this.angles.map(a => {
      const cells = new Set(), hit = (k, z) => { if (z > a.wall[k]) cells.add(k); }, q = grid.map(row => row.map(p => this.seen(a, p)));
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) {
        const d = (c + 1) % cols;
        this.fill(q[r][c], q[r + 1][c], q[r][d], hit);
        this.fill(q[r][d], q[r + 1][c], q[r + 1][d], hit);
      }
      return cells;
    });
  }

  put(cells, sign) {
    this.angles.forEach((a, i) => { for (const k of cells[i]) { const had = a.count[k] > 0; a.count[k] += sign; const has = a.count[k] > 0; if (had !== has) this.wrong += has === !!a.want[k] ? -a.cost[k] : a.cost[k]; } });
  }

  /** Tỉ lệ khớp (giao chia hợp) của từng góc. */
  score() { return Object.fromEntries(this.angles.map(a => { let both = 0, any = 0; a.want.forEach((v, i) => { if (v === SKIP) return; const c = a.count[i] > 0; both += v && c ? 1 : 0; any += v || c ? 1 : 0; }); return [a.name, +(both / any).toFixed(3)]; })); }

  chance() { this.random = (this.random * 16807) % 2147483647; return this.random / 2147483647; }
}

/** views: headTurn đã nạp ({ yaw, when, hair.mask, hat.mask, width, height, place }); cell: cạnh một ô đo (cm); floor: chỉ khớp tóc cao hơn mức này (tóc dài thì phần dưới do hair.locks lo). */
export class WigFit extends Silhouette {
  constructor(skull, views, config, options) {
    super(views, 'hair', options);
    Object.assign(this, barber(skull, config));
    for (const a of this.angles) this.block(a, skull, this.wig.neck.body ?? 5);
    const rows = 14, cols = 48, dome = this.cap(rows, cols);
    this.put(this.trace(rows, cols, dome), 1);
  }

  /** Sọ và cổ (bán kính neck) che những gì nằm sau nó. */
  block(a, { positions: P, triangles: T }, neck) {
    const { w, h, cell } = this;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const off = (i + 0.5) * cell - 16 + 2 * a.sin;
      if ((j + 0.5) * cell < 8 && Math.abs(off) < neck) a.wall[j * w + i] = Math.sqrt(neck * neck - off * off) - 2 * a.cos;
    }
    const seen = i => this.seen(a, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    for (let i = 0; i < T.length; i += 3) this.fill(seen(T[i]), seen(T[i + 1]), seen(T[i + 2]), (k, z) => { if (z > a.wall[k] && !a.cut[k]) a.wall[k] = z; });
  }

  lock(spec) { const along = this.strand(spec), ring = Array.from({ length: RINGS }, (_, r) => along(r / (RINGS - 1))); return this.trace(RINGS, 6, (r, c) => ring[r](c * Math.PI / 3)); }

  /** Tỉa: lọn còn lấn vào vùng phải chừa thì ngắn dần (ngọn kéo lên) tới khi hết, ngắn quá thì giấu. */
  trim(locks) {
    const hits = lock => this.lock(lock).reduce((n, cells, i) => { let c = 0; for (const k of cells) c += this.angles[i].clear[k]; return n + c; }, 0);
    return locks.map(l => {
      const out = [...l];
      while (out[6] && hits(out) > 1) if (out[1] - out[3] > 16) out[3] += 4; else out[6] = 0;
      return out;
    });
  }

  /** Nắn trong ms mili giây; progress được gọi đều để giao diện không đứng. reach: chỉ cho xê dịch từng số quanh lọn đã cho chừng ấy (khớp riêng một góc); flare: ngọn được hất xa sọ tối đa bao nhiêu cm; slim: lọn mảnh nhất (mảnh quá thì lọt giữa các ô đo và thành sợi đứt khi vẽ); lọn chỉ làm sai hình thì rộng 0, tức là giấu đi. */
  async run(locks, ms, progress = () => {}, reach = null, { flare = 6, slim = 0.8, lift = 4.5 } = {}) {
    const list = locks.map(l => l.map((v, k) => k === 6 && v ? Math.max(slim, v) : k === 5 ? Math.min(v, flare) : k === 4 ? Math.min(v, lift) : v)), cells = list.map(l => this.lock(l)), size = [10, 8, 12, 12, 0.6, 0.8, 0.6, 0.1, 8];
    const low = [-400, -30, -400, -75, 0.2, -1.5, slim, 0.1, -25], high = [400, 88, 400, 75, lift, flare, 6, 0.75, 25];
    cells.forEach(c => this.put(c, 1));
    const free = k => !reach || TURNED.includes(k);
    const start = performance.now();
    let tries = 0;
    for (let now = start; now - start < ms; now = performance.now()) {
      const heat = reach ? 0 : 1 - (now - start) / ms;
      for (let n = 0; n < 40; n++, tries++) {
        const i = Math.floor(this.chance() * list.length), was = this.wrong, scale = reach ? 0.5 : 0.15 + heat * (this.chance() < 0.15 ? 2.5 : 1);
        const next = list[i].map((v, k) => free(k) && (k !== 6 || v) && this.chance() < 0.4 ? Math.max(reach ? Math.max(k === 6 ? slim : -Infinity, locks[i][k] - reach[k]) : low[k], Math.min(reach ? locks[i][k] + reach[k] : high[k], v + (this.chance() + this.chance() - 1) * size[k] * scale)) : v);
        if (this.chance() < (next[6] ? 0.06 : 0.5)) next[6] = next[6] ? 0 : Math.max(slim, locks[i][6]);
        if (Math.abs(next[2] - next[0]) > 50 || next[1] - next[3] < 12) continue; // lọn phải rủ xuống và không quấn ngang đầu
        const drawn = this.lock(next);
        this.put(cells[i], -1);
        this.put(drawn, 1);
        if (this.wrong <= was + heat * heat * 6 * this.chance()) { list[i] = next; cells[i] = drawn; } else { this.put(drawn, -1); this.put(cells[i], 1); }
      }
      progress({ wrong: this.wrong, tries });
      await new Promise(done => setTimeout(done));
    }
    return { locks: list.map(l => l.map(v => +v.toFixed(2))), score: this.score(), tries };
  }
}

/** fit.crown { el, lift }: lọn nào có phần giữa nằm cao hơn el độ thì ở mọi góc nhìn chỉ được phồng, hất tối đa lift cm, nên đỉnh đầu tròn chứ không chìa gai. */
export function settleCrown(locks, turns, { el, lift }) {
  const high = (from, to) => from + (to - from) * 0.6 > el;
  locks.forEach((l, i) => {
    const was = [l[4], l[5]];
    if (high(l[1], l[3])) { l[4] = Math.min(l[4], lift); l[5] = Math.min(l[5], lift); }
    for (const t of turns) {
      const d = t.locks[i], cap = high(l[1], l[3] + d[1]);
      [2, 3].forEach((k, n) => { const v = was[n] + d[k]; d[k] = +((cap ? Math.min(v, lift) : v) - l[4 + n]).toFixed(2); });
    }
  });
}

/** Khớp trọn bộ: một khối chung cho mọi góc, rồi độ xê dịch của từng lọn ở mỗi góc. Trả về { locks, turns, score } để ghi vào wig. */
export async function fitWig(skull, views, config, locks, options = {}) {
  // config.fit { flare, lift, slim }: tóc được xa sọ tối đa bao nhiêu và lọn mảnh nhất, khai trong dữ liệu nên khớp lại lần nào cũng giữ
  const { common = 60000, each = 7000, cell = 0.2, floor = -99, flare = 6, slim = 0.8, lift = 4.5, progress = () => {} } = { ...options, ...config.fit };
  const whole = common ? (await new WigFit(skull, views, config, { cell, floor }).run(locks, common, progress, null, { flare, slim, lift })).locks : locks, turns = [], score = {};
  const reach = [0, 0, 14, 16, 1.2, 2.2, 0.8, 0, 10], names = views.filter(v => !v.when && v.hair).flatMap(v => sidesOf(v).map(side => v.yaw * side));
  for (const yaw of names) {
    const fit = new WigFit(skull, views, config, { only: yaw, cell, floor }), done = await fit.run(whole, each, progress, reach, { flare, slim, lift });
    done.locks = fit.trim(done.locks);
    Object.assign(score, done.score);
    turns.push({ yaw, locks: done.locks.map((l, i) => TURNED.map(k => +(l[k] - whole[i][k]).toFixed(k < 4 || k === 8 ? 0 : 1))) });
  }
  if (config.fit?.crown) settleCrown(whole, turns, config.fit.crown);
  // config.face { az, el }: lọn nào ở một góc nào có ngọn rủ xuống trước mặt (lệch trước mặt dưới az độ, thấp hơn el) thì giấu hẳn
  if (config.face) whole.forEach((l, i) => {
    const hangs = turns.some(t => { const az = l[2] + t.locks[i][0], el = l[3] + t.locks[i][1], width = l[6] + t.locks[i][4]; return width > 0.3 && el < config.face.el && Math.abs(((az % 360) + 540) % 360 - 180) < config.face.az; });
    if (hangs) { l[6] = 0; for (const t of turns) t.locks[i][4] = 0; }
  });
  return { locks: whole.map(l => l.map((v, k) => +v.toFixed(k < 4 || k === 8 ? 1 : 2))), turns, score };
}

/** Nắn từng cột của dải mũ; reach: biên xê dịch (cm) quanh hình đã cho. */
class HatFit extends Silhouette {
  constructor(views, config, options) { super(views, 'hat', options); this.config = config; }

  async run(columns, ms, reach) {
    const flat = this.angles.length === 1 ? this.angles[0] : null, shape = list => this.trace(...HAT_GRID, hatPoint({ ...this.config, columns: list }));
    let best = columns.map(c => [...c]), cells = shape(best);
    this.put(cells, 1);
    for (const start = performance.now(); performance.now() - start < ms; await new Promise(done => setTimeout(done))) for (let n = 0; n < 20; n++) {
      const was = this.wrong, at = Math.floor(this.chance() * best.length), next = best.map(c => [...c]);
      const step = () => this.chance() < 0.5 ? (this.chance() + this.chance() - 1) * 0.8 : 0, move = [0, 1].flatMap(() => {
        const side = step(), up = step();
        return flat ? [side * flat.cos, up, side * flat.sin] : [side, up, step()]; // khớp riêng một góc: chỉ dời trong mặt tranh, không trôi theo chiều sâu
      });
      next[at] = next[at].map((v, k) => Math.max(columns[at][k] - reach, Math.min(columns[at][k] + reach, v + move[k])));
      const drawn = shape(next);
      this.put(cells, -1);
      this.put(drawn, 1);
      if (this.wrong <= was) { best = next; cells = drawn; } else { this.put(drawn, -1); this.put(cells, 1); }
    }
    return { columns: best, score: this.score() };
  }
}

/** Khớp mũ: một hình chung rồi độ xê dịch ở mỗi góc. Trả về { columns, turns, score } để ghi vào headMesh.hair.hat. */
export async function fitHat(views, config, { common = 6000, each = 2500, cell = 0.2 } = {}) {
  const round = (list, from) => list.map((c, i) => c.map((v, k) => +(v - (from?.[i][k] ?? 0)).toFixed(2)));
  const columns = round((await new HatFit(views, config, { cell }).run(config.columns, common, 1.2)).columns), turns = [], score = {};
  for (const yaw of views.filter(v => !v.when && v.hat).flatMap(v => sidesOf(v).map(side => v.yaw * side))) {
    const done = await new HatFit(views, config, { only: yaw, cell }).run(columns, each, 4);
    Object.assign(score, done.score);
    turns.push({ yaw, columns: round(done.columns, columns) });
  }
  return { columns, turns, score };
}

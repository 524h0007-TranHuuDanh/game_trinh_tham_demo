/* Tóc dài: các lọn tóc là ống dẹt vuốt nhọn, gốc giấu trong vỏ tóc của đầu, thân rủ theo lưng hoặc trước ngực.
   Mỗi lọn là một chuỗi đốt có đà: gốc bám đầu, phần dưới bám ngực, không chui vào thân. Hồ sơ: headMesh.hair.locks. */
import { surfacePoint } from './skull.js';

const NODES = 10, RINGS = 28, SIDES = 10, CHEST = 2;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
/* Số giả ngẫu nhiên cố định theo thứ tự lọn, để lần nào dựng cũng ra cùng một mái tóc. */
const chance = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

const spin = (q, v) => {
  const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
/** Khung của một xương: đổi điểm giữa tư thế gốc và tư thế hiện tại. */
function boneFrame(dq, bone) {
  const [x, y, z, w, dx, dy, dz, dw] = dq.subarray(bone * 8, bone * 8 + 8), back = [-x, -y, -z, w];
  const move = [2 * (w * dx - dw * x + y * dz - z * dy), 2 * (w * dy - dw * y + z * dx - x * dz), 2 * (w * dz - dw * z + x * dy - y * dx)];
  return { out: v => spin([x, y, z, w], v).map((a, i) => a + move[i]), into: v => spin(back, v.map((a, i) => a - move[i])) };
}

/** Bề ngang, trước, sau của thân ở độ cao y (tư thế gốc), kể cả ngực. */
function torsoAt({ torso, bust }, y) {
  let k = torso.findIndex(row => row[0] <= y);
  if (k < 0) k = torso.length - 1;
  const a = torso[Math.max(0, k - 1)], b = torso[k], t = a === b ? 0 : Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0])));
  const [w, f, r] = [1, 2, 3].map(i => mix(a[i], b[i], t));
  return [w, f + (bust ? 3.2 * Math.exp(-(((y - bust[1]) / bust[2]) ** 2)) : 0), r];
}

export class HairLocks {
  /** config: { length, width, wave (hệ số chung), pad, groups }; hair: cấu hình vỏ tóc (các vòng); body: số đo thân. */
  constructor(config, hair, body) {
    this.config = { length: 1, width: 1, wave: 1, pad: 1.6, stiffness: 70, damping: 9, wind: 0.5, ...config };
    this.body = body;
    this.locks = [];
    for (const group of config.groups ?? []) this.addGroup(group, hair);
    this.last = 0;
    const n = this.locks.length * RINGS * SIDES;
    this.positions = new Float32Array(n * 3);
    this.normals = new Float32Array(n * 3);
    this.buildStatic();
  }

  /** Một nhóm lọn rải đều từ góc from tới to (độ, 0 là chính diện, 180 sau gáy); mirror: thêm nhóm đối xứng. */
  addGroup(group, hair) {
    const { from, to = from, count = 1, root = 6, inset = 0.92, length = 40, width = 5, thick = 0.35, spread = 9, wave = 1, jitter = 0.12, tone = 1, taper = 0.5, layer = 0, front } = group;
    const rings = hair.rings, row = Math.max(0, rings.findIndex(r => r[0] >= root)), low = Math.max(0, row - 1);
    const at = rings[row][0] === rings[low][0] ? row : low + (root - rings[low][0]) / (rings[row][0] - rings[low][0]);
    for (const side of group.mirror ? [1, -1] : [1]) for (let i = 0; i < count; i++) {
      const id = this.locks.length + 1, deg = side * (count > 1 ? mix(from, to, i / (count - 1)) : from), angle = deg * Math.PI / 180;
      const p = surfacePoint(hair, at, angle), odd = k => chance(id, k) * 2 - 1;
      this.locks.push({
        root: [p[0] * inset, p[1], p[2] * inset], front: front ?? Math.cos(angle) > 0, x: spread * Math.sin(angle) + odd(5) * 0.6, layer,
        length: length * this.config.length * (1 + jitter * odd(1)), width: width * this.config.width * (1 + 0.18 * odd(2)), thick, taper, tone: tone * (1 + 0.06 * odd(3)),
        wave: wave * this.config.wave, phase: chance(id, 4) * 6.28, seed: chance(id, 6), nodes: null, speed: null,
      });
    }
  }

  buildStatic() {
    const extra = [], indices = [];
    this.locks.forEach((lock, l) => {
      for (let r = 0; r < RINGS; r++) for (let s = 0; s < SIDES; s++) {
        const a = 2 * Math.PI * s / SIDES, base = (l * RINGS + r) * SIDES, next = (s + 1) % SIDES;
        extra.push(Math.cos(a) * lock.width / 2, lock.length * r / (RINGS - 1), lock.seed, lock.tone);
        if (r < RINGS - 1) indices.push(base + s, base + SIDES + s, base + next, base + next, base + SIDES + s, base + SIDES + next);
      }
    });
    this.extra = new Float32Array(extra);
    this.indices = new Uint32Array(indices);
  }

  /** Đẩy điểm (hệ ngực, tư thế gốc) ra ngoài thân; lọn sau chỉ ra phía lưng, lọn trước ra phía ngực. */
  clear(p, lock) {
    const [w, f, r] = torsoAt(this.body, p[1]), pad = this.config.pad + lock.layer, wide = w + pad + 3;
    if (Math.abs(p[0]) >= wide || p[1] > this.body.shoulder[1] + 8) return p;
    const round = Math.max(0.72, Math.sqrt(1 - (p[0] / wide) ** 2)), wall = ((lock.front ? f : r) + pad) * round;
    p[2] = lock.front ? Math.max(p[2], wall) : Math.min(p[2], -wall);
    return p;
  }

  /** head: { at, right, up, fore } chưa xoay theo máy quay; dq: xương; drift: độ lệch của chuỗi tóc máy chủ (gió, đà). */
  step(head, dq, drift) {
    const now = performance.now() / 1000, dt = Math.min(now - this.last, 1 / 20), chest = boneFrame(dq, CHEST), { stiffness, damping, wind } = this.config;
    if (dt < 0.002) return false;
    this.last = now;
    const world = l => [0, 1, 2].map(i => head.at[i] + head.right[i] * l[0] + head.up[i] * l[1] + head.fore[i] * l[2]);
    for (const lock of this.locks) {
      const root = world(lock.root), top = chest.into(root), segment = lock.length / (NODES - 1);
      const goals = Array.from({ length: NODES }, (_, i) => {
        const s = i * segment, t = i / (NODES - 1), fall = smooth(2, 20, s), curl = lock.wave * t * Math.sin(s * 0.22 + lock.phase);
        const y = top[1] - s, [w, f, r] = torsoAt(this.body, y), rest = lock.front ? f + this.config.pad : -(r + this.config.pad + lock.layer);
        const goal = this.clear([mix(top[0], lock.x, fall) + curl, y, mix(top[2], lock.front ? Math.max(rest, 0) : Math.min(rest, -w * 0.4), fall)], lock);
        const out = chest.out(i ? goal : top), d = Math.min(3.99, s / 9), k = Math.floor(d);
        return out.map((v, c) => v + wind * mix(drift[k * 3 + c], drift[Math.min(4, k + 1) * 3 + c], d - k) * (c === 1 ? 0 : 1) * smooth(4, 24, s));
      });
      const fresh = !lock.nodes || Math.hypot(...goals[0].map((v, i) => v - lock.nodes[0][i])) > 40;
      if (fresh) { lock.nodes = goals; lock.speed = goals.map(() => [0, 0, 0]); } else this.swing(lock, goals, segment, dt, stiffness, damping, chest);
    }
    this.loft(chest);
    return true;
  }

  swing(lock, goals, segment, dt, stiffness, damping, chest) {
    const steps = 3, h = dt / steps, { nodes, speed } = lock;
    for (let n = 0; n < steps; n++) for (let i = 0; i < NODES; i++) {
      const k = i ? stiffness * mix(3, 0.7, i / (NODES - 1)) : 0;
      for (let c = 0; c < 3; c++) {
        if (!i) { nodes[0][c] = goals[0][c]; continue; }
        speed[i][c] = (speed[i][c] + k * (goals[i][c] - nodes[i][c]) * h) / (1 + damping * h);
        nodes[i][c] += speed[i][c] * h;
      }
    }
    for (let i = 1; i < NODES; i++) { // tóc không giãn, không chui vào người
      const a = nodes[i - 1], free = nodes[i], d = free.map((v, c) => v - a[c]), size = Math.hypot(...d) || 1, k = Math.min(1.08, Math.max(0.92, size / segment)) * segment / size;
      nodes[i] = chest.out(this.clear(chest.into(a.map((v, c) => v + d[c] * k)), lock));
    }
  }

  /** Dựng ống quanh chuỗi đốt. */
  loft(chest) {
    const { positions, normals } = this;
    const forward = chest.out([0, 0, 1]).map((v, i) => v - chest.out([0, 0, 0])[i]), across = chest.out([1, 0, 0]).map((v, i) => v - chest.out([0, 0, 0])[i]);
    let at = 0;
    for (const lock of this.locks) {
      const { nodes } = lock, node = i => nodes[Math.min(NODES - 1, Math.max(0, i))], turn = lock.x / 14, away = lock.front ? 1 : -1;
      const face = across.map((v, i) => v * turn + forward[i] * away * Math.sqrt(Math.max(0.1, 1 - turn * turn)));
      for (let r = 0; r < RINGS; r++) {
        const t = r / (RINGS - 1), u = t * (NODES - 1), i = Math.min(NODES - 2, Math.floor(u)), f = u - i;
        const [a, b, c, d] = [node(i - 1), node(i), node(i + 1), node(i + 2)];
        const p = b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f * f * f));
        const down = c.map((v, k) => v - b[k]), n0 = Math.hypot(...down) || 1;
        for (let k = 0; k < 3; k++) down[k] /= n0;
        const dot = face[0] * down[0] + face[1] * down[1] + face[2] * down[2], out = face.map((v, k) => v - down[k] * dot), n1 = Math.hypot(...out) || 1;
        for (let k = 0; k < 3; k++) out[k] /= n1;
        const side = [down[1] * out[2] - down[2] * out[1], down[2] * out[0] - down[0] * out[2], down[0] * out[1] - down[1] * out[0]];
        const slim = (0.12 + 0.88 * smooth(0, 0.26, t)) * (1 - Math.pow(smooth(lock.taper, 1.02, t), 1.2)) + 0.04, half = lock.width / 2 * slim, deep = half * lock.thick;
        for (let s = 0; s < SIDES; s++, at += 3) {
          const angle = 2 * Math.PI * s / SIDES, x = Math.cos(angle), z = Math.sin(angle);
          for (let k = 0; k < 3; k++) {
            positions[at + k] = p[k] + side[k] * x * half + out[k] * z * deep;
            normals[at + k] = side[k] * x * lock.thick + out[k] * z;
          }
        }
      }
    }
  }
}

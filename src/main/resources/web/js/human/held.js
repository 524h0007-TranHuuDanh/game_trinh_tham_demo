import { loadPicture } from '../api.js';
import { colour } from './gl_kit.js';

/* Đồ cầm trên tay: khối thật gắn vào xương bàn tay, vẽ chung lượt với thân nên ngón tay che được nó và nó che được áo.
   Mỗi món khai trong data/room/<phòng>.json, mục things: shape ("card" hộp dẹt, "stick" que tròn, "cup" ly có quai: size là [miệng, cao, đáy], fill màu nước), size [ngang, dọc, dày] cm,
   at [dọc theo ngón, về phía lòng bàn tay, ngang về phía ngón cái], turn [quanh trục ngang, dọc, dày] độ, color, image, glow, ember, flame. */

const HAND = 8, SIDE = 24, ARM = 42 * Math.PI / 180, SIDES = 10;
/* Cột u của lưới nói mặt đó là gì: 0..1 là mặt có ảnh. */
const PLAIN = -1, EMBER = -2, FLAME = -3, FILL = -4, BAND = -5, RIM = 24, RIM_KIND = -1;

function turned([x, y, z], [a, b, c]) {
  const spin = (p, q, deg) => { const r = deg * Math.PI / 180, k = Math.cos(r), s = Math.sin(r); return [p * k - q * s, p * s + q * k]; };
  [y, z] = spin(y, z, a);
  [z, x] = spin(z, x, b);
  [x, y] = spin(x, y, c);
  return [x, y, z];
}

/** Ly: thành ngoài loe dần, miệng có bề dày, mặt nước thấp hơn miệng một chút, quai ở phía lưng bàn tay. */
function cup(list, top, h, base, can) {
  const n = 18, turn = i => i / n * 2 * Math.PI, at = (t, y, r) => [Math.cos(t) * r, y, Math.sin(t) * r], wide = y => base + (top - base) * (y + h) / (2 * h);
  const wall = (y0, r0, y1, r1, way, kind = PLAIN) => {
    for (let i = 0; i < n; i++) {
      const a = turn(i), b = turn(i + 1), m = (a + b) / 2, points = [at(b, y0, r0), at(a, y0, r0), at(a, y1, r1), at(b, y1, r1)];
      list.push({ normal: [Math.cos(m) * way, way ? 0 : 1, Math.sin(m) * way], points: way < 0 ? points.reverse() : points, uvs: Array(4).fill([kind, 0]) });
    }
  };
  const disc = (y, r, up, kind) => list.push({ normal: [0, up, 0], points: Array.from({ length: n }, (_, i) => at(-up * turn(i), y, r)), uvs: Array(n).fill([kind, 0]) });
  const [low, high] = [0.18, 0.34].map(v => v * 2 * h - h); // vạch màu quanh thân, giống ly nằm trên bàn
  wall(-h, base, low, wide(low), 1);
  wall(low, wide(low), high, wide(high), 1, BAND);
  wall(high, wide(high), h, top, 1);
  wall(h, top, h, top - 0.35, 0);
  wall(-h + 0.5, base - 0.35, h, top - 0.35, -1);
  disc(-h, base, -1, PLAIN);
  if (can) return void disc(h - 0.4, top - 0.35, 1, RIM_KIND); // lon: nắp kín, không quai
  const arc = Array.from({ length: 9 }, (_, i) => { const a = -1.35 + i * 0.3375; return [0, Math.sin(a) * h * 0.62, -wide(0) + 0.25 - Math.cos(a) * 2.3]; }), thick = 0.42;
  for (let i = 1; i < arc.length; i++) for (let k = 0; k < 6; k++) {
    const ring = (p, t) => { const out = [0, p[1], p[2] + wide(0)], l = Math.hypot(...out) || 1; return [p[0] + Math.cos(t) * thick, p[1] + out[1] / l * Math.sin(t) * thick, p[2] + out[2] / l * Math.sin(t) * thick]; };
    const a = k * Math.PI / 3, b = a + Math.PI / 3, m = ring(arc[i], (a + b) / 2), normal = m.map((v, j) => (v - arc[i][j]) / thick);
    list.push({ normal, points: [ring(arc[i - 1], a), ring(arc[i], a), ring(arc[i], b), ring(arc[i - 1], b)], uvs: Array(4).fill([PLAIN, 0]) });
  }
}

/** Khối tròn (mảnh của thú bông): bán trục là nửa kích thước. */
function ball(list, rx, ry, rz) {
  const n = 12, m = 8, at = (i, j) => { const t = i / n * 2 * Math.PI, f = j / m * Math.PI - Math.PI / 2; return [Math.cos(t) * Math.cos(f), Math.sin(f), Math.sin(t) * Math.cos(f)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const unit = [at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)], mid = at(i + 0.5, j + 0.5);
    list.push({ normal: mid, points: unit.map(([x, y, z]) => [x * rx, y * ry, z * rz]), uvs: Array(4).fill([PLAIN, 0]) });
  }
}

/**
 * Mặt nước trong ly: luôn nằm ngang dù ly nghiêng, dâng tới sát mép thấp nhất thì dừng.
 * up: hướng lên trời trong hệ của ly. Trả về các điểm quanh mép nước, điểm đầu là tâm.
 */
function waterline([w, tall, d], up) {
  const h = tall / 2, top = w / 2 - 0.35, base = d / 2 - 0.35, rise = Math.max(0.25, up[1]), slope = [up[0] / rise, up[2] / rise], lean = Math.hypot(...slope);
  const level = Math.min(h - 1, h - 0.35 - lean * top), wide = y => base + (top - base) * (Math.max(-h, Math.min(h, y)) + h) / (2 * h), out = [[0, Math.max(level, 0.5 - h), 0]];
  for (let i = 0; i < RIM; i++) {
    const t = i / RIM * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    let y = level;
    for (let k = 0; k < 3; k++) y = Math.max(0.5 - h, level - (c * slope[0] + s * slope[1]) * wide(y));
    out.push([c * wide(y), y, s * wide(y)]);
  }
  return out;
}

const spin = (q, v) => { const [x, y, z, w] = q, c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]]; return [v[0] + 2 * (y * c[2] - z * c[1]), v[1] + 2 * (z * c[0] - x * c[2]), v[2] + 2 * (x * c[1] - y * c[0])]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Các mặt của món đồ quanh tâm nó: x ngang, y dọc, z mặt ngửa về phía lòng bàn tay. Mỗi mặt { normal, points, uvs }. */
function faces({ shape, size, ember, flame }) {
  const [w, h, d] = size.map(v => v / 2), list = [], plain = n => Array(n).fill([PLAIN, 0]);
  const box = (x0, x1, y0, y1, z0, z1, kind, front) => {
    const face = (normal, points, uvs = points.map(() => [kind, 0])) => list.push({ normal, points, uvs });
    face([0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], front && [[0, 1], [1, 1], [1, 0], [0, 0]]);
    face([0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    face([1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    face([-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    face([0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    face([0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
  };
  if (shape === 'ball') ball(list, w, h, d);
  else if (shape === 'cup' || shape === 'can') cup(list, w, h, d, shape === 'can');
  else if (shape !== 'stick') box(-w, w, -h, h, -d, d, PLAIN, true);
  else {
    const ring = (y0, y1, r, kind) => {
      for (let i = 0; i < SIDES; i++) {
        const a = i / SIDES * 2 * Math.PI, b = (i + 1) / SIDES * 2 * Math.PI, m = (a + b) / 2, at = (t, y) => [Math.cos(t) * w * r, y, Math.sin(t) * d * r];
        list.push({ normal: [Math.cos(m), 0, Math.sin(m)], points: [at(b, y0), at(a, y0), at(a, y1), at(b, y1)], uvs: Array(4).fill([kind, 0]) });
      }
      for (const [y, way] of [[y0, -1], [y1, 1]]) {
        const cap = Array.from({ length: SIDES }, (_, i) => { const t = -way * i / SIDES * 2 * Math.PI; return [Math.cos(t) * w * r, y, Math.sin(t) * d * r]; });
        list.push({ normal: [0, way, 0], points: cap, uvs: cap.map(() => [kind, 0]) });
      }
    };
    ring(ember ? -h + 0.9 : -h, h, 1, PLAIN);
    if (ember) ring(-h, -h + 0.9, 1.04, EMBER);
    if (flame) ring(h, h + 2.2, 0.45, FLAME);
  }
  return list;
}

export class HeldThings {
  constructor(kit) {
    this.kit = kit;
    this.cache = new Map();
    this.images = new Map();
  }

  image(name) {
    if (!name) return null;
    if (!this.images.has(name)) {
      const gl = this.kit.gl, entry = { texture: gl.createTexture(), ready: false };
      loadPicture(name).then(picture => { this.kit.upload(entry.texture, picture); entry.ready = true; }).catch(console.error);
      this.images.set(name, entry);
    }
    const entry = this.images.get(name);
    return entry.ready ? entry.texture : null;
  }

  /** side: -1 tay phải, 1 tay trái; body: số đo người trong hồ sơ. */
  mesh(thing, side, body, offset = [0, 0, 0]) {
    const key = JSON.stringify([thing, side, offset, body.shoulder, body.armUpper, body.armLower]);
    if (this.cache.has(key)) return this.cache.get(key);
    const along = [side * Math.sin(ARM), -Math.cos(ARM), 0], palm = [-side * Math.cos(ARM), -Math.sin(ARM), 0], across = [0, 0, 1];
    const reach = (body.armUpper ?? 26) + (body.armLower ?? 24);
    const wrist = [side * body.shoulder[0], body.shoulder[1], body.shoulder[2]].map((v, i) => v + along[i] * reach);
    const axes = p => across.map((_, i) => across[i] * p[0] + along[i] * p[1] + palm[i] * p[2]);
    const [far, deep, wide] = thing.at, positions = [], normals = [], uvs = [], triangles = [];
    for (const face of faces(thing)) {
      const first = positions.length / 3, turn = thing.turn ?? [0, 0, 0];
      face.points.forEach((p, i) => {
        const [x, y, z] = turned(p, turn);
        const [ox, oy, oz] = turned(offset, turn);
        positions.push(...axes([x + ox + wide, y + oy + far, z + oz + deep]).map((v, k) => v + wrist[k]));
        normals.push(...axes(turned(face.normal, turn)));
        uvs.push(...face.uvs[i]);
      });
      for (let i = 2; i < face.points.length; i++) triangles.push(first, first + i - 1, first + i);
    }
    const mesh = this.kit.uploadMesh({ positions, normals, uvs, triangles, edges: [] });
    const built = { ...mesh, wrist, bone: HAND + (side < 0 ? 0 : SIDE) };
    if (thing.shape === 'cup') {
      const turn = thing.turn ?? [0, 0, 0], place = p => { const [x, y, z] = turned(p, turn); return axes([x + wide, y + far, z + deep]).map((v, k) => v + wrist[k]); };
      const frame = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => axes(turned(v, turn))), n = RIM + 1;
      const surface = this.kit.uploadMesh({ positions: Array(n * 3).fill(0), normals: Array(n).fill(frame[1]).flat(), uvs: Array(n).fill([FILL, 0]).flat(), edges: [],
        triangles: Array.from({ length: RIM }, (_, i) => [0, 1 + (i + 1) % RIM, 1 + i]).flat() });
      built.water = { ...surface, pour: up => waterline(thing.size, frame.map(a => dot(a, up))).flatMap(place) };
    }
    this.cache.set(key, built);
    return built;
  }

  /** held: { right, left } là hồ sơ món đồ; u: các biến của bộ đổ màu thân, đang được dùng; pose: tư thế đang vẽ. */
  draw(held, body, u, pose) {
    const gl = this.kit.gl;
    // thú bông (shape "doll") là nhiều khối tròn gộp lại, mỗi khối một màu
    const pieces = [[held.right, -1], [held.left, 1]].flatMap(([thing, side]) => !thing ? [] : !thing.parts ? [[thing, side]]
      : thing.parts.map(p => [{ shape: p.shape ?? 'ball', size: p.size ?? p.r.map(v => v * 2), at: thing.at, turn: thing.turn, color: p.color }, side, p.at]));
    for (const [thing, side, offset] of pieces) {
      const mesh = this.mesh(thing, side, body, offset), picture = this.image(thing.image);
      gl.uniform1i(u.uMat, 18);
      gl.uniform1i(u.uSkin, 1);
      gl.uniform3fv(u.uDo, colour(thing.color ?? '#888888'));
      gl.uniform4f(u.uDoSang, ...colour(thing.glow ?? thing.flame ?? thing.ember ?? thing.fill ?? '#000000'), thing.glow ? 1 : 0);
      gl.uniform1i(u.uCoAnh, picture ? 1 : 0);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.bindVertexArray(mesh.vao);
      gl.vertexAttrib4f(3, mesh.bone, 0, 0, 0);
      gl.vertexAttrib4f(4, 1, 0, 0, 0);
      gl.vertexAttrib3f(5, ...mesh.wrist);
      gl.drawElements(gl.TRIANGLES, mesh.triangles, gl.UNSIGNED_INT, 0);
      if (mesh.water) {
        const at = mesh.bone * 8, [x, y, z, w] = pose.dq.slice(at, at + 4);
        gl.bindVertexArray(mesh.water.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.water.buffers[0]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(mesh.water.pour(spin([-x, -y, -z, w], [0, 1, 0]))));
        gl.drawElements(gl.TRIANGLES, mesh.water.triangles, gl.UNSIGNED_INT, 0);
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }
}

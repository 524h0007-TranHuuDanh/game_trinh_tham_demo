/** Camera: bám nhân vật khi chơi, xoay tự do quanh một điểm khi dựng. Trục khớp với Camera.java. */
export class Camera {
  constructor() {
    this.wide = 0.62;       // góc mở dọc mặc định; phòng có thể đặt góc riêng
    this.near = 0.3;
    this.far = 220;
    this.aspect = 1.6;
    this.play = { focus: [0, 0, 1.5], yaw: 0, pitch: 0.08, distance: 11 };
    this.map = { focus: [4, 0, 2], yaw: 0.3, pitch: 0.45, distance: 24 };
    this.shop = { focus: [0, 0, 1.2], yaw: 0.45, pitch: 0.35, distance: 9 };
    this.studio = { focus: [0, 0, 1], yaw: 0, pitch: 0.06, distance: 4.6 };
    this.state = this.play;
  }

  get fov() { return this.state.fov ?? this.wide; }

  setMode(mode) { this.state = { PLAY: this.play, MAP: this.map, WORKSHOP: this.shop, ACTOR: this.studio }[mode]; }

  follow(hero, seconds) {
    const k = 1 - Math.exp(-seconds * 7);
    const target = [hero[0], hero[1], hero[2] + 1.75];
    this.play.focus = this.play.focus.map((v, i) => v + (target[i] - v) * k);
  }

  zoom(factor) {
    const limit = this.state === this.play ? [5, 18] : this.state === this.studio ? [0.5, 14] : [1.5, 90];
    this.state.distance = Math.min(limit[1], Math.max(limit[0], this.state.distance * factor));
  }

  orbit(dx, dy) {
    this.state.yaw += dx * 0.006;
    this.state.pitch = Math.min(Math.PI / 2, Math.max(-0.2, this.state.pitch + dy * 0.006));
  }

  pan(dx, dy) {
    const k = this.unitsPerPixel(this.state.distance);
    const { right, up } = this.basis();
    this.state.focus = this.state.focus.map((v, i) => v - right[i] * dx * k + up[i] * dy * k);
  }

  unitsPerPixel(depth) { return 2 * Math.tan(this.fov / 2) * depth / this.height; }

  basis() {
    const { yaw, pitch } = this.state;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    return { forward: [cp * cy, cp * sy, -sp], right: [-sy, cy, 0], up: [sp * cy, sp * sy, cp] };
  }

  eye() {
    const { forward } = this.basis();
    const { focus, distance } = this.state;
    return focus.map((v, i) => v - forward[i] * distance);
  }

  /** Ma trận nhìn × phối cảnh, xếp theo cột cho WebGL. */
  matrix() {
    const { forward: f, right: r, up: u } = this.basis();
    const e = this.eye(), t = Math.tan(this.fov / 2), { near, far } = this;
    const sx = 1 / (t * this.aspect), sy = 1 / t, a = (far + near) / (far - near), b = -2 * far * near / (far - near);
    const dot = v => v[0] * e[0] + v[1] * e[1] + v[2] * e[2];
    const m = [];
    for (let i = 0; i < 3; i++) m.push(r[i] * sx, u[i] * sy, f[i] * a, f[i]);
    m.push(-dot(r) * sx, -dot(u) * sy, -dot(f) * a + b, -dot(f));
    return m;
  }

  /** Giao của tia qua điểm màn hình [-1, 1] với mặt ngang ở độ cao z. */
  planePoint(x, y, z) {
    const { forward: f, right: r, up: u } = this.basis();
    const t = Math.tan(this.fov / 2), e = this.eye();
    const d = f.map((v, i) => v + r[i] * x * t * this.aspect + u[i] * y * t);
    const k = (z - e[2]) / d[2];
    return k > 0 && k < 200 ? e.map((v, i) => v + d[i] * k) : null;
  }
}

export function project(m, p) {
  const c = [0, 1, 2, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
  return c[3] > 0 ? [c[0] / c[3], c[1] / c[3]] : null;
}

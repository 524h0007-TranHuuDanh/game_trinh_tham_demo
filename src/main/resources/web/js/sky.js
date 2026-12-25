/**
 * Bầu trời vẽ tay ngoài phố: mây dồn từng đụn, dãy nhà và rặng cây xa, sao, trăng, mưa.
 * Mọi con số nằm trong tông của map (look): clouds, stars, city, orb, rain, cloudLight, cloudDark.
 */
export const paintedSky = `#version 300 es
precision highp float;
uniform vec3 uTop, uBottom, uLight, uDark, uOrbColor;
uniform vec4 uOrb;            /* hướng ngang, độ cao, bán kính (radian), độ toả */
uniform vec3 uAmount;         /* mây, sao, thành phố: 0..1 */
uniform vec2 uLens;           /* tang nửa góc mở ngang, dọc */
uniform float uHorizon, uVignette, uYaw, uTime, uWalk;
in vec2 vAt;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* Rặng cây xa: nhiều hình tròn to nhỏ chồng nhau. */
float heap(float x, float size, float seed) {
  float top = 0.0;
  for (int o = 0; o < 2; o++) {
    float s = size / pow(2.1, float(o)), c = floor(x / s);
    for (int j = -1; j <= 1; j++) {
      float id = c + float(j), h = hash(id + seed + float(o) * 57.0), r = s * (0.45 + 0.5 * h), dx = x - (id + 0.5 + (hash(id * 1.7 + seed) - 0.5) * 0.6) * s;
      float lift = o == 0 ? s * 0.7 * (h - 0.4) : top * 0.72;
      if (abs(dx) < r) top = max(top, lift + sqrt(r * r - dx * dx) * (o == 0 ? 0.8 : 0.62));
    }
  }
  return top;
}
float smoothNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
/**
 * Một đám mây bông trong ô rộng wide: mười hai cục tròn, cục sau vẽ trước, mỗi cục ba nấc sáng phẳng như tô tay.
 * Trả về độ sáng (0 sẫm .. 1 sáng) và độ phủ.
 */
vec2 puffs(vec2 q, float wide, float seed) {
  float id = floor(q.x / wide), mid = (id + 0.5) * wide, tone = 0.0, cover = 0.0, grow = 0.75 + 0.45 * hash(id * 3.3 + seed);
  float wobble = (smoothNoise(q * 95.0 + seed) - 0.5) * 0.05 * wide;
  for (int j = 0; j < 12; j++) {
    float n = float(j), h = hash(id * 13.0 + n * 7.0 + seed), front = step(6.0, n), t = (fract(n * 0.618 + h * 0.2) * 2.0 - 1.0) * (0.62 + 0.38 * front);
    float r = wide * grow * mix(0.17, 0.105, front) * (1.0 - 0.5 * t * t) * (0.8 + 0.4 * h);
    vec2 c = vec2(mid + t * wide * 0.32, r * 0.55 + (1.0 - front) * (1.0 - t * t) * wide * grow * 0.15 * (0.5 + h)), d = (q - c) / r;
    float l = length(d) + wobble / r;
    if (l > 1.0) continue;
    /* hai vòng sáng lệch về phía nắng: mép mỗi nấc cong theo cục mây */
    float glow = length(d - vec2(-0.22, 0.4)) + wobble / r, half_ = length(d - vec2(-0.12, 0.2)) + wobble / r;
    tone = glow < 0.72 ? 1.0 : half_ < 0.92 ? 0.62 : 0.28;
    cover = 1.0;
  }
  return vec2(tone, cover * smoothstep(-0.004, 0.012, q.y + wobble * 0.4));
}
void main() {
  outSurface = vec4(0.0);
  float up = (vAt.y - uHorizon) * uLens.y, side = uYaw + atan(vAt.x * uLens.x);
  vec3 sky = mix(uBottom, uTop, smoothstep(0.0, 0.42, up));
  if (uAmount.y > 0.0 && up > 0.02) {
    vec2 q = vec2(side, up) * 70.0, c = floor(q), f = fract(q) - 0.5;
    float h = hash2(c);
    vec2 o = (vec2(hash2(c + 3.0), hash2(c + 9.0)) - 0.5) * 0.7;
    sky += uAmount.y * step(0.86, h) * smoothstep(0.09 * h, 0.0, length(f - o)) * (0.65 + 0.35 * sin(uTime * (1.0 + h * 2.0) + h * 40.0));
  }
  if (uOrb.z > 0.0) {
    float d = length(vec2(side - uOrb.x, up - uOrb.y));
    /* quầng toả kéo màu trời về phía màu nắng, không cộng dồn, để đĩa mặt trời luôn là chỗ sáng nhất */
    sky = mix(sky, uOrbColor, min(uOrb.w * exp(-d * 7.0) * 0.5, 0.6));
    sky = mix(sky, mix(uOrbColor, vec3(1.0), 0.35), smoothstep(uOrb.z, uOrb.z * 0.92, d));
  }
  /* mây trải mỏng trên cao; trời xấu thì kín hết */
  float veil = smoothNoise(vec2(side * 3.0 + uTime * 0.002, up * 16.0)) * 0.65 + smoothNoise(vec2(side * 8.0 - uTime * 0.003, up * 42.0)) * 0.35, dull = smoothstep(0.86, 1.0, uAmount.x);
  sky = mix(sky, uLight, smoothstep(0.62, 0.7, veil) * 0.28 * smoothstep(0.02, 0.2, up) * (1.0 - dull));
  if (dull > 0.0) sky = mix(sky, mix(uDark, uLight, floor(veil * 5.0) / 5.0), dull * smoothstep(0.0, 0.14, up) * 0.85);
  /* ba tầng mây bông, xa nhỏ và nhạt, gần to và trôi nhanh hơn */
  for (int i = 0; i < 3; i++) {
    float k = float(i), wide = 0.26 + 0.2 * k, x = side + uTime * (0.0008 + 0.0011 * k) + k * 3.7 + uWalk * (0.0003 + 0.0003 * k), id = floor(x / wide);
    float here = step(1.0 - uAmount.x * 0.9, hash(id * 5.1 + k * 23.0)), base = 0.035 + 0.075 * k + 0.03 * hash(id * 2.3 + k);
    vec2 p = puffs(vec2(x, up - base), wide, k * 41.0);
    vec3 cloud = p.x > 0.8 ? uLight : p.x > 0.5 ? mix(uDark, uLight, 0.55) : uDark;
    sky = mix(sky, mix(cloud, uBottom, 0.42 - 0.16 * k), p.y * here * (1.0 - 0.45 * dull));
  }
  /* hai dãy nhà xa rồi rặng cây, càng gần càng sẫm */
  for (int i = 0; i < 2 && uAmount.z > 0.0; i++) {
    float k = float(i), w = 0.034 + 0.012 * k, x = side + k * 9.0 + uWalk * (0.0012 + 0.0016 * k), id = floor(x / w), h = hash(id + k * 31.0);
    float tall = (0.02 + 0.075 * h * h) * (1.1 - 0.25 * k) + 0.012 * step(0.7, hash(id * 3.1)) * step(abs(fract(x / w) - 0.5), 0.08);
    if (up < tall) {
      vec3 wall = mix(uBottom, uDark * 0.55, 0.42 + 0.26 * k);
      vec2 win = vec2(fract(x / w) * 5.0, up * 150.0);
      float on = step(0.72, hash2(floor(win) + id * 7.0)) * step(abs(fract(win.x) - 0.5), 0.28) * step(abs(fract(win.y) - 0.5), 0.3) * step(up, tall - 0.012);
      sky = mix(wall, vec3(1.0, 0.8, 0.5), on * uAmount.z * 0.75);
    }
  }
  if (uAmount.z > 0.0) {
    float x = side + uWalk * 0.004, tree = 0.006 + heap(x, 0.045, 71.0) * 0.62;
    if (up < tree) sky = mix(uDark * vec3(0.42, 0.55, 0.5), uBottom, 0.18 + 0.2 * step(tree - 0.006, up));
  }
  vec2 c = vAt * 0.5;
  outColor = vec4(sky * (1.0 - dot(c, c) * uVignette), 1.0);
}`;

const rainFragment = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime, uRain;
out vec4 outColor;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 at = gl_FragCoord.xy / uSize.y;
  float drop = 0.0;
  for (int i = 0; i < 3; i++) { /* ba lớp: gần thì hạt dài, thưa và nhanh */
    float k = float(i), scale = 88.0 - 24.0 * k;
    vec2 q = vec2(at.x + at.y * 0.09, at.y) * vec2(scale, scale * 0.1);
    q.y += uTime * (2.0 + 0.7 * k) + hash(vec2(floor(q.x), k)) * 9.0;
    vec2 c = floor(q), f = fract(q);
    drop += step(1.0 - 0.5 * uRain, hash(c + k * 17.0)) * smoothstep(0.09 + 0.02 * k, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.3, f.y) * smoothstep(0.75, 0.3, f.y) * (0.11 + 0.055 * k);
  }
  outColor = vec4(vec3(0.72, 0.8, 0.95) * drop, drop * 0.6);
}`;
const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

/** Màn mưa phủ lên khung hình đã vẽ xong. */
export class Rain {
  constructor(gl, Program) {
    this.gl = gl;
    this.program = new Program(gl, FULL, rainFragment);
    this.empty = gl.createVertexArray();
  }

  draw(amount, time) {
    const gl = this.gl, p = this.program.use();
    p.vec2('uSize', [gl.canvas.width, gl.canvas.height]);
    p.float('uTime', time % 1000);
    p.float('uRain', amount);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }
}

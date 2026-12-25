/**
 * Vẽ cả cảnh thành tranh chì. Cảnh được vẽ trước vào một bộ đệm gồm sắc độ, pháp tuyến + loại bề mặt và độ sâu;
 * một lượt toàn màn hình sau đó "vẽ lại" bằng chì:
 *
 *  - sắc độ → số lớp nét chồng nhau trong bảng nét, cộng một lớp chì miết mịn;
 *  - tọa độ nét lấy từ điểm thật trong không gian (dựng lại từ độ sâu) nên nét dính vào vật khi camera chạy,
 *    hướng nét đổi theo mặt tường, mặt đất hay người;
 *  - cỡ nét giữ gần cố định trên màn hình bằng cách pha hai quãng tám theo khoảng cách;
 *  - viền lấy từ chỗ gãy độ sâu, gãy pháp tuyến và gãy sắc độ, vẽ hai lần hơi lệch tay;
 *  - vật xa nhạt dần (phối cảnh không khí) và mọi vết chì ăn theo vân giấy.
 *
 * Mọi con số đến từ data/style/drawing.json.
 */
import { Program } from '../gl.js';

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DArray;
uniform sampler2D uColor, uSurface, uDepth, uGrain;
uniform sampler2DArray uStrokes;
uniform mat4 uInverse;
uniform vec3 uEye, uFeet, uRight, uUp, uPaper, uGraphite;
uniform float uPixel;             /* mét trên một điểm ảnh ở khoảng cách 1 m */
uniform float uDpr;
uniform float uLineWidth, uDetail, uActorGamma, uActorLine, uContrast, uPatch, uBlack, uWhite, uGamma, uStroke, uHatch, uSmudge, uGrainAmount, uLine, uWobble;
uniform float uFade, uFadeFrom, uFadeTo, uActorBlack, uActorWhite, uActorHatch, uAngleWall, uAngleGround, uAngleActor;
out vec4 outColor;

const float LEVELS = 6.0, TILE = 512.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float luma(vec2 at) { return dot(texture(uColor, at).rgb, vec3(0.299, 0.587, 0.114)); }

/* Sắc độ của điểm bên cạnh, chỉ tính khi nó cùng một mặt; khác mặt thì coi như bằng chính điểm đang vẽ.
   Không chặn thế này thì nền sát một vật sáng bị ép tối thành quầng đen như bóng đổ. */
float beside(vec2 at, float own, float depth, float kind) {
  bool same = abs(texture(uDepth, at).r - depth) < 0.02 * max(1.0 - depth, 1e-6) && abs(texture(uSurface, at).a - kind) < 0.1;
  return same ? luma(at) : own;
}

vec3 worldAt(vec2 at, float depth) {
  vec4 p = uInverse * vec4(vec3(at, depth) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}

mat2 turn(float degrees) {
  float a = radians(degrees);
  return mat2(cos(a), -sin(a), sin(a), cos(a));
}

/* Lượng chì của bảng nét tại uv cho sắc độ d: pha hai mức kề nhau, mức 0 là giấy trắng. */
float hatchAt(vec2 uv, float d) {
  float level = d * LEVELS, low = floor(level);
  float a = low < 0.5 ? 0.0 : textureLod(uStrokes, vec3(uv, low - 1.0), 0.0).r;
  float b = textureLod(uStrokes, vec3(uv, min(low, LEVELS - 1.0)), 0.0).r;
  return mix(a, b, level - low);
}

/* uv tính bằng mét trên bề mặt. Chọn cỡ lát sao cho một điểm trên tấm nét xấp xỉ một điểm ảnh. */
float hatch(vec2 metres, float distance, float d) {
  float octave = log2(max(distance * uPixel * TILE * uStroke * uDpr, 0.02));
  float low = floor(octave), t = octave - low;
  float a = hatchAt(metres / exp2(low), d), b = hatchAt(metres / exp2(low + 1.0) + 0.37, d);
  return mix(a, b, smoothstep(0.2, 0.8, t));
}

/* Độ mạnh của đường viền tại một điểm: gãy độ sâu, gãy mặt và gãy sắc độ. */
float edge(vec2 at, vec2 px, out float nearest) {
  vec2 o[4] = vec2[4](vec2(1, 0), vec2(0, 1), vec2(1, 1), vec2(1, -1));
  float z = texture(uDepth, at).r;
  vec4 s = texture(uSurface, at);
  nearest = z;
  float depthGap = 0.0, faceGap = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 d = o[i] * px;
    float za = texture(uDepth, at + d).r, zb = texture(uDepth, at - d).r;
    nearest = min(nearest, min(za, zb));
    /* Đạo hàm bậc hai của độ sâu bằng 0 trên mọi mặt phẳng, chỉ khác 0 ở chỗ vật này che vật kia. */
    depthGap = max(depthGap, abs(za + zb - 2.0 * z) / max(1.0 - z, 1e-6));
    vec4 a = texture(uSurface, at + d);
    faceGap = max(faceGap, max(length(a.xyz - s.xyz), step(0.1, abs(a.a - s.a))));
  }
  float tl = luma(at + px * vec2(-1, 1)), tr = luma(at + px * vec2(1, 1)), bl = luma(at + px * vec2(-1, -1)), br = luma(at + px * vec2(1, -1));
  float l = luma(at - vec2(px.x, 0)), r = luma(at + vec2(px.x, 0)), u = luma(at + vec2(0, px.y)), b = luma(at - vec2(0, px.y));
  float gx = tr + 2.0 * r + br - tl - 2.0 * l - bl, gy = tl + 2.0 * u + tr - bl - 2.0 * b - br;
  float tone = smoothstep(0.16, 0.75, length(vec2(gx, gy)) / max(uWhite - uBlack, 0.1));
  return max(max(smoothstep(0.02, 0.12, depthGap), smoothstep(0.35, 0.8, faceGap)), tone * uDetail);
}

void main() {
  vec2 size = vec2(textureSize(uColor, 0)), at = gl_FragCoord.xy / size, px = vec2(1.0) / size;
  vec2 page = gl_FragCoord.xy / uDpr;           /* tọa độ trên trang giấy, đứng yên */
  float depth = texture(uDepth, at).r;
  vec4 surface = texture(uSurface, at);
  float kind = floor(surface.a * 4.0 + 0.5);     /* 0 trời, 1 đất, 2 giấy, 3 người */
  float grain = texture(uGrain, page / TILE).r - 0.5;
  bool actor = kind > 2.5;

  /* Người vẽ luôn đẩy chỗ sáng sáng thêm, chỗ tối tối thêm ở quanh mỗi ranh giới: tương phản cục bộ. */
  vec2 spread = px * 7.0 * uDpr;
  float y = luma(at);
  vec2 other = spread * vec2(1, -1);
  float around = 0.25 * (beside(at + spread, y, depth, surface.a) + beside(at - spread, y, depth, surface.a)
      + beside(at + other, y, depth, surface.a) + beside(at - other, y, depth, surface.a));
  y += (y - around) * uContrast * (actor ? 0.25 : 1.0);
  float black = actor ? uActorBlack : uBlack, white = actor ? uActorWhite : uWhite;
  float dark = pow(clamp((white - y) / max(white - black, 0.05), 0.0, 1.0), actor ? uActorGamma : uGamma);

  float distance = 60.0, strokes = 0.0, far = 0.0;
  if (kind < 0.5) {
    /* Trời: chì miết nhẹ và vài mảng quét dài, lỏng tay. */
    vec2 uv = turn(12.0) * page / (TILE * 2.2);
    float cloud = noise(page / 190.0) * 0.6 + noise(page / 57.0) * 0.4;
    dark *= 0.30 + 0.35 * smoothstep(0.35, 0.75, cloud);
    strokes = hatchAt(uv, clamp(dark * 1.3, 0.0, 0.55)) * 0.6;
  } else {
    vec3 p = worldAt(at, depth), n = normalize(surface.xyz * 2.0 - 1.0);
    distance = length(p - uEye);
    vec2 uv;
    float angle;
    if (actor) {
      uv = vec2(dot(p - uFeet, uRight), dot(p - uFeet, uUp));
      angle = uAngleActor;
    } else if (abs(n.z) > 0.72) {
      uv = vec2(p.y, p.x);
      angle = uAngleGround;
    } else {
      vec3 tangent = normalize(cross(vec3(0, 0, 1), n));
      uv = vec2(dot(p, tangent), p.z);
      /* Hai mặt tường quay khác hướng được đan nghiêng khác nhau để tách khối. */
      angle = abs(n.x) > abs(n.y) ? uAngleWall : -uAngleWall + 20.0;
    }
    far = smoothstep(uFadeFrom, uFadeTo, distance);
    dark *= 1.0 - uFade * far;
    /* Người vẽ bớt nét ở da và áo, chủ yếu miết chì; nét đan chỉ rõ ở mảng tối. */
    float amount = actor ? uActorHatch * smoothstep(0.25, 0.8, dark) : 1.0;
    /* Đan từng mảng: mỗi mảng lệch tay một góc khác, chỗ giáp nhau hai lớp chồng nhẹ lên nhau. */
    float patchy = smoothstep(0.38, 0.62, noise(uv * 1.15 + 5.0));
    float one = hatch(turn(angle) * uv, distance, dark), two = hatch(turn(angle - uPatch) * uv + 0.61, distance, dark);
    strokes = mix(one, two, patchy) * amount;
  }

  float smear = dark * uSmudge * (actor ? 1.0 + (1.0 - uActorHatch) * 0.6 : 1.0);
  smear *= 0.92 + 0.16 * noise(page / 23.0);
  float lead = 1.0 - (1.0 - clamp(smear, 0.0, 1.0)) * (1.0 - clamp(strokes * uHatch * (0.55 + 0.6 * dark), 0.0, 1.0));
  lead = max(lead, smoothstep(0.86, 1.0, dark) * 0.93);

  /* Viền: nét chính lệch nhẹ theo tay, nét phác thứ hai mờ hơn và lệch nhiều hơn. */
  vec2 wobble = vec2(noise(page / 9.0), noise(page / 9.0 + 41.0)) - 0.5;
  vec2 loose = vec2(noise(page / 33.0 + 7.0), noise(page / 33.0 + 91.0)) - 0.5;
  float near1, near2;
  float first = edge(at + wobble * uWobble * uDpr * px, px * uDpr * uLineWidth, near1);
  float second = edge(at + loose * uWobble * 3.5 * uDpr * px, px * uDpr * uLineWidth * 0.8, near2);
  float press = 0.55 + 0.9 * noise(page / 27.0 + 13.0);       /* lực tay đổi dọc đường */
  float line = clamp(first * press + second * 0.25 * smoothstep(0.35, 0.65, noise(page / 61.0)), 0.0, 1.0);
  line *= uLine * (1.0 - 0.65 * far) * (actor ? uActorLine : 1.0);
  lead = 1.0 - (1.0 - lead) * (1.0 - line);

  /* Đầu chì chỉ chạm chỗ gồ của giấy; chỗ càng nhạt càng lộ hạt. */
  lead = clamp(lead * (1.0 + grain * uGrainAmount * (2.2 - 1.6 * lead)), 0.0, 0.96);

  vec3 paper = uPaper * (1.0 + grain * 0.05);
  vec2 v = gl_FragCoord.xy / size - 0.5;
  paper *= 1.0 - dot(v, v) * 0.12;
  /* Chì dày có ánh than hơi sáng ở hạt, không đen kịt như mực. */
  vec3 ink = uGraphite * (1.0 + max(grain, 0.0) * 0.9);
  outColor = vec4(mix(paper, ink, lead), 1.0);
}`;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Nghịch đảo ma trận 4×4 xếp theo cột. */
function invert(m) {
  const a = [...Array(4)].map((_, r) => [...Array(8)].map((_, c) => c < 4 ? m[c * 4 + r] : +(c - 4 === r)));
  for (let col = 0; col < 4; col++) {
    let pivot = col;
    for (let r = col + 1; r < 4; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const scale = a[col][col];
    for (let c = 0; c < 8; c++) a[col][c] /= scale;
    for (let r = 0; r < 4; r++) {
      if (r === col) continue;
      const k = a[r][col];
      for (let c = 0; c < 8; c++) a[r][c] -= k * a[col][c];
    }
  }
  return Array.from({ length: 16 }, (_, i) => a[i % 4][4 + (i >> 2)]);
}

const NUMBERS = ['lineWidth', 'detail', 'actorGamma', 'actorLine', 'contrast', 'patch', 'black', 'white', 'gamma', 'stroke', 'hatch', 'smudge', 'grain', 'line', 'wobble', 'fade', 'fadeFrom', 'fadeTo',
  'actorBlack', 'actorWhite', 'actorHatch', 'angleWall', 'angleGround', 'angleActor'];
const DEFAULTS = { lineWidth: 0.6, detail: 0.45, actorGamma: 1.15, actorLine: 0.4, contrast: 0.9, patch: 28, black: 0.02, white: 0.46, gamma: 1.45, stroke: 1, hatch: 0.9, smudge: 0.55, grain: 0.45, line: 0.85, wobble: 1.4,
  fade: 0.6, fadeFrom: 12, fadeTo: 45, actorBlack: 0.05, actorWhite: 0.8, actorHatch: 0.35, angleWall: 58, angleGround: 4, angleActor: 48 };

export class PencilPass {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.empty = gl.createVertexArray();
    this.width = this.height = 0;
    const { SIZE, LEVELS, strokes, grain } = window.PencilMaterial;
    const layers = strokes((w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.strokes = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.strokes);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, SIZE, SIZE, LEVELS);
    layers.forEach((data, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, SIZE, SIZE, 1, gl.RED, gl.UNSIGNED_BYTE, data));
    this.sampling(gl.TEXTURE_2D_ARRAY, gl.LINEAR, gl.REPEAT);
    this.grain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.grain);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, SIZE, SIZE, 0, gl.RED, gl.UNSIGNED_BYTE, grain());
    this.sampling(gl.TEXTURE_2D, gl.LINEAR, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  sampling(target, filter, wrap) {
    const gl = this.gl;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
  }

  resize(width, height) {
    if (width === this.width && height === this.height) return;
    const gl = this.gl;
    this.width = width;
    this.height = height;
    for (const old of [this.color, this.surface, this.depth]) if (old) gl.deleteTexture(old);
    if (!this.frame) this.frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    const attach = (point, format, filter) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
      this.sampling(gl.TEXTURE_2D, filter, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, point, gl.TEXTURE_2D, texture, 0);
      return texture;
    };
    this.color = attach(gl.COLOR_ATTACHMENT0, gl.RGBA8, gl.LINEAR);
    this.surface = attach(gl.COLOR_ATTACHMENT1, gl.RGBA8, gl.NEAREST);
    this.depth = attach(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24, gl.NEAREST);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Từ đây cảnh được vẽ vào bộ đệm. */
  begin(width, height) {
    this.resize(width, height);
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.frame);
  }

  /** Vẽ chì từ bộ đệm ra màn hình. */
  end(style, { view, camera, hero }) {
    const gl = this.gl, p = this.program;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    p.use();
    const units = [[gl.TEXTURE_2D, this.color, 'uColor'], [gl.TEXTURE_2D, this.surface, 'uSurface'], [gl.TEXTURE_2D, this.depth, 'uDepth'],
      [gl.TEXTURE_2D, this.grain, 'uGrain'], [gl.TEXTURE_2D_ARRAY, this.strokes, 'uStrokes']];
    units.forEach(([target, texture, name], i) => {
      gl.activeTexture(gl.TEXTURE4 + i);
      gl.bindTexture(target, texture);
      p.int(name, 4 + i);
    });
    const { right, up } = camera.basis(), dpr = this.width / Math.max(1, gl.canvas.clientWidth);
    p.mat4('uInverse', invert(view));
    p.vec3('uEye', camera.eye());
    p.vec3('uFeet', hero);
    p.vec3('uRight', right);
    p.vec3('uUp', up);
    p.vec3('uPaper', rgb(style.paper || '#f4f1ea'));
    p.vec3('uGraphite', rgb(style.graphite || '#222126'));
    p.float('uPixel', 2 * Math.tan(camera.fov / 2) / this.height);
    p.float('uDpr', dpr);
    for (const key of NUMBERS) p.float(key === 'grain' ? 'uGrainAmount' : 'u' + key[0].toUpperCase() + key.slice(1), style[key] ?? DEFAULTS[key]);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    // Gỡ bộ đệm khỏi đơn vị texture để lượt vẽ sau không đọc và ghi cùng một tấm.
    units.forEach(([target], i) => {
      gl.activeTexture(gl.TEXTURE4 + i);
      gl.bindTexture(target, null);
    });
    gl.activeTexture(gl.TEXTURE0);
  }
}

import { Program } from './gl.js';

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }`;

/* Nét nằm ở chỗ vật này che vật kia (gãy độ sâu) và ở nếp gập (gãy pháp tuyến). Nhân vật đã có nét riêng nên bỏ qua. */
const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D; // không khai thì card điện thoại đọc độ sâu bằng số 16 bit: mặt phẳng thành bậc thang, kín sọc mực
uniform sampler2D uColor, uSurface, uDepth;
uniform vec3 uInk;
uniform vec2 uRange;
uniform float uWidth, uStrength, uFocus, uBlur, uPaint, uMood, uDetail; /* uDetail: giữ lại bao nhiêu chi tiết của tranh trên nền màu nước, quá 1 là tô đậm thêm */ /* uPaint: cỡ nhát cọ (điểm ảnh), 0 là tắt; */ /* uBlur: bán kính nhoè lớn nhất (điểm ảnh) của vật ở rất xa, uFocus: tầm nét (m) */
out vec4 outColor;
float far(vec2 at) { float d = texture(uDepth, at).r * 2.0 - 1.0; return 2.0 * uRange.x * uRange.y / (uRange.y + uRange.x - d * (uRange.y - uRange.x)); }
/* Gom màu quanh điểm này trong một hình tròn, chừa nhân vật ra để màu áo không loang vào hậu cảnh. */
vec3 softly(vec2 at, vec2 r, vec3 self) {
  vec4 sum = vec4(self, 1.0);
  for (int i = 0; i < 28; i++) {
    float k = sqrt((float(i) + 0.5) / 28.0), a = float(i) * 2.39996;
    vec2 q = at + vec2(cos(a), sin(a)) * k * r;
    sum += vec4(texture(uColor, q).rgb, 1.0) * step(texture(uSurface, q).a, 0.6);
  }
  return sum.rgb / sum.a;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/* Màu nước: chia vùng quanh điểm thành 6 nan quạt, lấy màu của nan đồng màu nhất. Chi tiết vụn tan thành mảng, mép mảng vẫn giữ và hơi lượn như tay tô. */
vec3 wash(vec2 at, vec2 px, vec3 self) {
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 mean = self, square = self * self;
    float n = 1.0;
    for (int j = 0; j < 7; j++) {
      float a = (float(i) + (float(j - j / 3 * 3) + 0.5) / 3.0) * 1.0472, r = uPaint * (0.3 + 0.7 * float(j) / 6.0);
      vec2 q = at + vec2(cos(a), sin(a)) * r * px;
      float w = step(texture(uSurface, q).a, 0.6);
      vec3 c = texture(uColor, q).rgb;
      mean += c * w; square += c * c * w; n += w;
    }
    mean /= n;
    vec3 spread = abs(square / n - mean * mean);
    float w = 1.0 / (0.00002 + pow(spread.r + spread.g + spread.b, 2.0) * 40.0);
    sum += mean * w; total += w;
  }
  return sum / total;
}
void main() {
  vec2 px = 1.0 / vec2(textureSize(uColor, 0)), at = gl_FragCoord.xy * px;
  vec4 color = texture(uColor, at), here = texture(uSurface, at);
  float z = far(at), gap = 0.0, fold = 0.0, person = step(0.65, here.a);
  vec2 o[4] = vec2[4](vec2(1, 0), vec2(0, 1), vec2(0.7, 0.7), vec2(0.7, -0.7));
  for (int i = 0; i < 4; i++) {
    vec2 d = o[i] * px * uWidth;
    vec4 a = texture(uSurface, at + d), b = texture(uSurface, at - d);
    person = max(person, max(step(0.65, a.a), step(0.65, b.a)));
    gap = max(gap, abs(far(at + d) + far(at - d) - 2.0 * z) / z);
    fold = max(fold, length(a.xyz - b.xyz));
  }
  // viền mờ của người nhoè: độ sâu ở đó là của người, nhưng màu phần lớn là hậu cảnh nên phải nhoè theo hậu cảnh, và không kẻ nét
  float rim = uBlur > 0.0 && here.a > 0.505 && here.a < 0.65 ? 1.0 : 0.0;
  float soft = rim > 0.5 ? uBlur * 0.6 : here.a > 0.65 ? 0.0 : uBlur * clamp(1.0 - uFocus * 1.12 / z, 0.0, 1.0);
  if (soft > 0.7) color.rgb = softly(at, px * soft, color.rgb);
  else if (uPaint > 0.5 && here.a < 0.65) {
    vec3 flat_ = wash(at, px, color.rgb), fine = color.rgb - flat_;
    color.rgb = max(flat_ + fine * uDetail * (1.0 + 0.5 * step(dot(fine, vec3(1.0)), 0.0)), 0.0); // nét sẫm trong tranh (gáy sách, thớ gỗ, chỉ may) được nhấn hơn chỗ sáng
  }
  if (uPaint > 0.5 && person < 0.5) { // sắc loang đậm nhạt và thớ giấy
    vec2 p = gl_FragCoord.xy / uWidth;
    color.rgb *= 0.965 + 0.05 * noise(p / 46.0) + 0.03 * noise(p / 13.0) + 0.018 * (noise(p / 1.7) - 0.5);
  }
  if (uDetail > 0.0 && person < 0.5 && soft < 0.7) { // cạnh trên của đồ vật hắt một vệt sáng mảnh nằm sát nét, như hoạ sĩ nền đi cọ sáng
    vec4 up_ = texture(uSurface, at + vec2(0.0, 2.6) * px * uWidth);
    color.rgb *= 1.0 + 0.55 * min(uDetail, 1.0) * smoothstep(0.3, 0.65, length(up_.xyz - here.xyz)) * step(up_.a, 0.6);
  }
  float line = max(smoothstep(0.0025, 0.009, gap), 0.7 * smoothstep(0.32, 0.7, fold)) * (1.0 - max(person, rim));
  vec3 ink = uPaint > 0.5 ? mix(color.rgb * 0.5, uInk, 0.25) : uInk; // tranh màu: nét ngả theo màu mảng bên cạnh
  vec3 done = mix(color.rgb, ink, line * uStrength * (1.0 - smoothstep(0.7, 4.0, soft)));
  if (uMood > 0.0) { // cảnh trầm xuống: hậu cảnh bạc màu, ngả lạnh trước, người chỉ dịu đi; mép khung khép lại
    vec3 cold = mix(done, vec3(dot(done, vec3(0.3, 0.59, 0.11))), 0.45) * vec3(0.6, 0.64, 0.78);
    done = mix(done, cold, uMood * mix(0.85, 0.28, step(0.65, here.a)));
    done *= 1.0 - uMood * 0.45 * smoothstep(0.3, 0.85, length(at - 0.5));
  }
  outColor = vec4(done, 1.0);
}`;

/** Vẽ nét mực quanh đồ vật: cảnh vào bộ đệm khử răng cưa, rồi dò mép và tô nét khi đưa ra màn hình. */
export class InkPass {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.empty = gl.createVertexArray();
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  }

  resize(width, height) {
    if (width === this.width && height === this.height) return;
    const gl = this.gl;
    Object.assign(this, { width, height });
    for (const b of this.buffers ?? []) gl.deleteRenderbuffer(b);
    for (const t of this.textures ?? []) gl.deleteTexture(t);
    for (const f of this.frames ?? []) gl.deleteFramebuffer(f);
    const points = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT], formats = [gl.RGBA8, gl.RGBA8, gl.DEPTH_COMPONENT24];
    const drawTo = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
    const scene = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene);
    this.buffers = points.map((point, i) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, formats[i], width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, buffer);
      return buffer;
    });
    gl.drawBuffers(drawTo);
    gl.activeTexture(gl.TEXTURE4);
    this.textures = formats.map(format => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return texture;
    });
    // Mỗi lần gộp mẫu chỉ chép được một ảnh màu, nên mỗi ảnh một khung.
    const single = (point, texture, depth) => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, point, gl.TEXTURE_2D, texture, 0);
      if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      return f;
    };
    const colour = single(gl.COLOR_ATTACHMENT0, this.textures[0], this.textures[2]);
    const surface = single(gl.COLOR_ATTACHMENT1, this.textures[1]);
    gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1]);
    this.frames = [scene, colour, surface];
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  begin(width, height) {
    this.resize(width, height);
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.frames[0]);
  }

  end({ color = [0.03, 0.026, 0.035], strength = 0.85, width = 1 }, camera, { focus = 1, blur = 0, paint = 0, detail = 0, mood = 0 } = {}) {
    const gl = this.gl, p = this.program, [scene, colour, surface] = this.frames, w = this.width, h = this.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, colour);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, surface);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    p.use();
    this.textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE4 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      p.int(['uColor', 'uSurface', 'uDepth'][i], 4 + i);
    });
    p.vec3('uInk', color);
    p.vec2('uRange', [camera.near, camera.far]);
    p.float('uStrength', strength);
    p.float('uFocus', focus);
    p.float('uMood', mood);
    p.float('uDetail', detail);
    p.float('uBlur', blur * h);
    p.float('uPaint', paint * h / 1080);
    p.float('uWidth', width * w / Math.max(1, gl.canvas.clientWidth));
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    this.textures.forEach((_, i) => { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, null); });
    gl.activeTexture(gl.TEXTURE0);
  }
}

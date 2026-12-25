import { loadPicture } from './api.js';
import { Program } from './gl.js';

const HEAD = '#version 300 es\nprecision highp float;\n';
const VERTEX = HEAD + `
uniform mat4 uView;
uniform vec3 uAt;
uniform vec2 uSize;
uniform float uFlat;
uniform float uDepth;
out vec2 vUv;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec3 upright = vec3(0.0, (c.x - 0.5) * uSize.x, c.y * uSize.y);
  vec3 lying = vec3((c.y - 0.5) * uSize.y, (c.x - 0.5) * uSize.x, 0.0);
  vUv = c;
  gl_Position = uView * vec4(uAt + mix(upright, lying, uFlat), 1.0);
}`;
const FRAGMENT = HEAD + `
uniform sampler2D uImage;
uniform float uDepth;
uniform float uCinematic;
in vec2 vUv;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() {
  vec4 c = texture(uImage, vUv);
  if (c.a < 0.02) discard;
  // Atmospheric perspective: distant painted layers lose a little contrast and
  // pick up the warm light of the market. Keep the treatment subtle so line art
  // remains crisp and the original palette still reads clearly.
  float far = smoothstep(-2.0, 25.0, uDepth);
  vec3 haze = vec3(0.96, 0.91, 0.86);
  c.rgb = mix(c.rgb, c.rgb * haze + vec3(0.035, 0.024, 0.018), far * 0.16);
  float luma = dot(c.rgb / max(c.a, 0.001), vec3(0.2126, 0.7152, 0.0722));
  vec3 split = mix(vec3(0.94, 0.98, 1.045), vec3(1.075, 1.0, 0.905), smoothstep(0.08, 0.82, luma));
  vec3 film = (c.rgb * split - 0.5 * c.a) * 1.045 + 0.5 * c.a;
  float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(127.1, 311.7))) * 43758.5453) - 0.5;
  film += grain * 0.018 * c.a;
  c.rgb = mix(c.rgb, film, uCinematic);
  outColor = c;
  outSurface = vec4(0.0);
}`;

const PLATE_VERTEX = HEAD + `
out vec2 vScreen;
void main() {
  vScreen = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(vScreen * 2.0 - 1.0, 0.0, 1.0);
}`;
const PLATE_FRAGMENT = HEAD + `
uniform sampler2D uImage;
uniform vec4 uCrop;
uniform float uBlur;
in vec2 vScreen;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() {
  vec2 uv = uCrop.xy + vScreen * uCrop.zw;
  vec3 c = vec3(0.0);
  float total = 0.0;
  // nhoè kiểu xoá phông: lấy mẫu theo xoắn ốc trên mức mipmap phù hợp
  for (int i = 0; i < 12; i++) {
    float r = sqrt((float(i) + 0.5) / 12.0), a = float(i) * 2.39996;
    vec2 d = vec2(cos(a), sin(a) * 1.78) * r * uBlur * 0.012 * uCrop.z;
    c += textureLod(uImage, uv + d, log2(1.0 + uBlur * 3.0)).rgb;
    total += 1.0;
  }
  outColor = vec4(uBlur > 0.01 ? c / total : texture(uImage, uv).rgb, 1.0);
  outSurface = vec4(0.0);
}`;

/** Các lớp phông vẽ tay của map: ảnh phẳng đặt trong không gian nên tự có thị sai khi máy quay chạy. */
export class BackdropPass {
  constructor(gl) {
    this.gl = gl;
    this.program = new Program(gl, VERTEX, FRAGMENT);
    this.textures = new Map();
    this.plate = new Program(gl, PLATE_VERTEX, PLATE_FRAGMENT);
  }

  /** Tranh phông trải kín màn hình; view là {tâm x, tâm y, độ phóng, độ nhoè} tính theo phần của tranh. */
  drawPlate({ image, view }, aspect) {
    const gl = this.gl, texture = this.texture(image);
    if (!texture) return;
    const size = this.textures.get(image).size, [cx, cy, zoom, blur] = view;
    // phủ kín màn hình mà không méo tranh
    const wide = aspect / (size[0] / size[1]), w = Math.min(1, wide) / zoom, h = Math.min(1, 1 / wide) / zoom;
    const x = Math.min(1 - w, Math.max(0, cx - w / 2)), y = Math.min(1 - h, Math.max(0, 1 - cy - h / 2));
    const p = this.plate.use();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    p.int('uImage', 7);
    p.vec4('uCrop', [x, y, w, h]);
    p.float('uBlur', blur);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.DEPTH_TEST);
  }

  /** Còn ảnh phông nào đang tải không. */
  get loading() { return [...this.textures.values()].some(t => !t.ready && !t.failed); }

  texture(path) {
    let entry = this.textures.get(path);
    if (entry) return entry.ready ? entry.texture : null;
    const gl = this.gl;
    entry = { ready: false, texture: gl.createTexture() };
    this.textures.set(path, entry);
    loadPicture(path).then(img => {
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
      entry.size = [img.width, img.height];
      entry.ready = true;
    }).catch(error => {
      entry.failed = true;
      console.error(error);
    });
    return null;
  }

  /** Vẽ từ xa tới gần để mép mờ của lớp trước chồng đúng lên lớp sau. */
  draw(layers, view, cinematic = false) {
    if (!layers?.length) return;
    const gl = this.gl, p = this.program.use();
    const depth = l => l.flat ? l.at[0] + l.size[1] / 2 - 0.01 : l.at[0];
    p.mat4('uView', view);
    p.int('uImage', 7);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(null);
    for (const layer of [...layers].sort((a, b) => depth(b) - depth(a))) {
      const texture = this.texture(layer.image);
      if (!texture) continue;
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      p.vec3('uAt', layer.at);
      p.vec2('uSize', layer.size);
      p.float('uFlat', layer.flat ? 1 : 0);
      p.float('uDepth', layer.at[0]);
      p.float('uCinematic', cinematic ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
  }
}

/** Việc WebGL dùng chung cho bộ vẽ thân và bộ vẽ đầu: chương trình đổ màu, ảnh, bộ đệm, lưới. */
import { programsOf } from '../programs.js';

export const colour = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
export const rotate = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};

export class GlKit {
  constructor(gl) { this.gl = gl; }

  /** Bắt đầu biên dịch ngay; { p, u } (chương trình, chỗ của từng biến) chỉ đợi khi được đọc tới. */
  program(vertex, fragment) {
    const gl = this.gl, head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n', build = programsOf(gl).get(head + vertex, head + fragment);
    let places = null;
    return {
      get p() { return build.id; },
      get u() {
        if (places) return places;
        const p = build.id;
        places = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
          const name = gl.getActiveUniform(p, i).name;
          places[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
        }
        return places;
      },
    };
  }

  /** Việc hiếm khi dùng: đợi tới lần đọc đầu tiên mới biên dịch. */
  lazyProgram(vertex, fragment) {
    let made = null;
    const get = () => made ??= this.program(vertex, fragment);
    return { get p() { return get().p; }, get u() { return get().u; } };
  }

  texture(w, h, internal, format, type, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    this.sampling(filter, filter);
    return t;
  }

  sampling(min, mag) {
    const gl = this.gl;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
  }

  framebuffer(textures, depth) {
    const gl = this.gl, f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Máy không tạo được bộ đệm vẽ diễn viên');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return f;
  }

  upload(texture, image, mipmaps = true) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    this.sampling(mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /** Đẩy một lưới { positions, normals, uvs, triangles, edges } lên GPU: { vao, buffers, triangles, edges }. */
  uploadMesh(mesh) {
    const gl = this.gl, buffers = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer(), gl.createBuffer(), gl.createBuffer()];
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    [[mesh.positions, 0, 3, 0], [mesh.normals, 1, 3, 1], [mesh.uvs, 2, 2, 4]].forEach(([data, location, size, slot]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[slot]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[3]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.edges), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[2]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.triangles), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, buffers, triangles: mesh.triangles.length, edges: mesh.edges.length };
  }

  freeMesh(mesh) {
    if (!mesh) return;
    this.gl.deleteVertexArray(mesh.vao);
    mesh.buffers.forEach(b => this.gl.deleteBuffer(b));
  }
}

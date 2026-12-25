import { programsOf } from './programs.js';

/** Lớp bọc mỏng cho WebGL2. */
export class Program {
  constructor(gl, vertex, fragment) {
    this.gl = gl;
    this.build = programsOf(gl).get(vertex, fragment);
    this.uniforms = new Map();
  }

  get id() { return this.build.id; }

  use() { this.gl.useProgram(this.id); return this; }

  at(name) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.id, name));
    return this.uniforms.get(name);
  }

  int(name, v) { this.gl.uniform1i(this.at(name), v); }
  float(name, v) { this.gl.uniform1f(this.at(name), v); }
  vec2(name, v) { this.gl.uniform2fv(this.at(name), v); }
  vec3(name, v) { this.gl.uniform3fv(this.at(name), v); }
  vec4(name, v) { this.gl.uniform4fv(this.at(name), v); }
  mat4(name, v) { this.gl.uniformMatrix4fv(this.at(name), false, v); }
}

/** Lưới tam giác theo định dạng đỉnh của MeshBuffer.java (10 số thực mỗi đỉnh). */
/** Lưới đứng yên gửi gọn: đỉnh 24 byte rồi chỉ mục (xem MeshBuffer.toIndexedBytes). */
export class PackedMesh {
  constructor(gl, bytes) {
    const [vertices, count] = new Uint32Array(bytes, 0, 2), end = 8 + vertices * 24;
    Object.assign(this, { gl, count, vao: gl.createVertexArray(), buffer: gl.createBuffer(), order: gl.createBuffer() });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bytes, 8, vertices * 24), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.order);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bytes, end), gl.STATIC_DRAW);
    [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [2, gl.UNSIGNED_SHORT, true, 16], [1, gl.UNSIGNED_BYTE, false, 15], [1, gl.FLOAT, false, 20]].forEach(([size, type, unit, at], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, type, unit, 24, at);
    });
    gl.bindVertexArray(null);
  }

  draw() {
    if (!this.count) return;
    this.gl.bindVertexArray(this.vao);
    this.gl.drawElements(this.gl.TRIANGLES, this.count, this.gl.UNSIGNED_INT, 0);
  }

  dispose() {
    for (const b of [this.buffer, this.order]) this.gl.deleteBuffer(b);
    this.gl.deleteVertexArray(this.vao);
  }
}

export class Mesh {
  constructor(gl, floats) {
    this.gl = gl;
    this.count = floats.length / 10;
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STATIC_DRAW);
    let offset = 0;
    [3, 3, 2, 1, 1].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset * 4);
      offset += size;
    });
    gl.bindVertexArray(null);
  }

  draw(first = 0, count = this.count) {
    if (!count) return;
    this.gl.bindVertexArray(this.vao);
    this.gl.drawArrays(this.gl.TRIANGLES, first, count);
  }

  dispose() {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteVertexArray(this.vao);
  }
}

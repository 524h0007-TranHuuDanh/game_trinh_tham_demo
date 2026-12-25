/** Một chương trình đổ màu đang được biên dịch. Đọc id là đợi cho xong; muốn không phải đợi thì hỏi done trước. */
class Build {
  constructor(gl, vertex, fragment, parallel) {
    Object.assign(this, { gl, parallel, checked: false, program: gl.createProgram() });
    this.shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(this.program, shader);
      return shader;
    });
    gl.linkProgram(this.program); // chưa hỏi kết quả: hỏi ngay là trang đứng hình và các shader phải xếp hàng từng cái
  }

  get done() { return this.checked || !this.parallel || this.gl.getProgramParameter(this.program, this.parallel.COMPLETION_STATUS_KHR); }

  get id() {
    if (this.checked) return this.program;
    const gl = this.gl;
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      throw new Error(this.shaders.map(s => gl.getShaderInfoLog(s)).find(Boolean) || gl.getProgramInfoLog(this.program) || 'Card đồ hoạ không dựng được bộ đổ màu');
    }
    this.shaders.forEach(s => gl.deleteShader(s));
    this.checked = true;
    return this.program;
  }
}

/** Kho chương trình đổ màu của một khung vẽ: cùng mã nguồn thì dùng chung một bản, mọi bản biên dịch song song ở nền. */
class ProgramPool {
  constructor(gl) {
    this.gl = gl;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.builds = new Map();
  }

  get(vertex, fragment) {
    const key = vertex + '\0' + fragment;
    if (!this.builds.has(key)) this.builds.set(key, new Build(this.gl, vertex, fragment, this.parallel));
    return this.builds.get(key);
  }

  /** Phần đã xong, 0..1. Máy không biên dịch song song được thì mỗi lần gọi chỉ nghiệm thu một bản, để còn kịp vẽ màn hình chờ. */
  progress() {
    const waiting = [...this.builds.values()].filter(b => !b.checked);
    for (const build of this.parallel ? waiting.filter(b => b.done) : waiting.slice(0, 1)) build.id;
    return 1 - waiting.filter(b => !b.checked).length / Math.max(1, this.builds.size);
  }
}

const pools = new WeakMap();
export function programsOf(gl) {
  if (!pools.has(gl)) pools.set(gl, new ProgramPool(gl));
  return pools.get(gl);
}

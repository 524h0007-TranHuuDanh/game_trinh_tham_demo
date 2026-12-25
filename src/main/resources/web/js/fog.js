/** Đơn vị ảnh dành cho tấm che; 0..4 là tan hình, bóng, atlas, diễn viên, pháp tuyến. */
const UNIT = 5;
const OFF = [0, 0, 0, 0];

/**
 * Sương mù do engine giữ (frame.fog): một lưới ô trên mặt sàn, ô nào chưa thấy thì tô phẳng một màu.
 * Ô mới mở hiện dần, không bật cái một.
 */
export class FogVeil {
  constructor(gl) {
    this.gl = gl;
    this.texture = gl.createTexture();
    this.data = null;
    this.key = '';
  }

  update(fog, seconds) {
    this.fog = fog;
    if (!fog) return;
    const [cols, rows] = fog.grid, same = fog.key === this.key && this.levels?.length === cols * rows;
    if (fog.seen !== this.seen || !same) {
      this.seen = fog.seen;
      this.goal = Uint8Array.from(atob(fog.seen), c => c.charCodeAt(0));
      this.settled = false;
    }
    if (!same) { // sang khu khác thì hiện đúng ngay
      this.key = fog.key;
      this.levels = Float32Array.from(this.goal);
      this.data = Uint8Array.from(this.goal);
      this.upload(cols, rows);
      this.settled = true;
      return;
    }
    if (this.settled) return;
    const k = 1 - Math.exp(-seconds * 6);
    this.settled = true;
    this.goal.forEach((goal, i) => {
      if (this.data[i] === goal) return;
      this.levels[i] = Math.abs(goal - this.levels[i]) < 3 ? goal : this.levels[i] + (goal - this.levels[i]) * k;
      this.data[i] = this.levels[i];
      this.settled = false;
    });
    this.upload(cols, rows);
  }

  upload(cols, rows) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, this.data);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Gắn tấm che vào một chương trình tô có khai uSeen, uSeenAt, uHide. */
  apply(program) {
    const gl = this.gl;
    program.int('uSeen', UNIT);
    program.vec4('uSeenAt', this.fog ? this.fog.at : OFF);
    if (!this.fog) return;
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    const c = parseInt(this.fog.color.slice(1), 16);
    program.vec3('uHide', [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]);
  }

  /** Điểm này trên mặt sàn đã lộ ra chưa (quầng đèn trong chỗ che thì không vẽ). */
  shows(x, y) { return this.level(x, y) > 0.5; }

  /** Lộ ra bao nhiêu phần, 0..1. */
  level(x, y) {
    if (!this.fog) return 1;
    const [left, low, wide, tall] = this.fog.at, [cols, rows] = this.fog.grid;
    const i = Math.max(0, Math.min(cols - 1, Math.floor((x - left) / wide * cols)));
    const j = Math.max(0, Math.min(rows - 1, Math.floor((y - low) / tall * rows)));
    return this.data[j * cols + i] / 255;
  }
}

/** Màu sương sáng tới mức chữ trắng đọc không ra. */
export const isBright = color => !!color && [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16), 0) > 480;

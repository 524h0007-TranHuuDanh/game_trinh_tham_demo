const DEFAULT_FPS = 60, CALM_FPS = 30, WAKE_MS = 700, SCALES = [1, 0.85, 0.7, 0.6], SAMPLE_EVERY = 6, REST_MS = 20000, WINDOW = 60, MEMORY = 20;

const middle = list => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * Giữ nhịp vẽ đều. Màn hình nhanh hơn mức cần thì vẽ cách khung cho máy mát;
 * GPU vẽ không kịp thì hạ độ phân giải từng nấc, rảnh lâu mới nâng lại.
 */
export class Pacer {
  constructor(gl) {
    this.gl = gl;
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.gaps = [];
    this.refresh = 1000 / DEFAULT_FPS;
    this.level = 0;
    this.costs = [];
    this.query = null;
    this.drawn = 0;
    this.lowered = -REST_MS;
  }

  /** Tỉ lệ độ phân giải đang dùng, từ 0.6 tới 1. */
  get scale() { return this.fixed ?? SCALES[this.level]; }

  /** style.fps là nhịp mong muốn, style.renderScale khóa cứng độ phân giải; bỏ trống thì tự chỉnh. */
  setStyle(style) {
    this.fps = style?.fps > 0 ? style.fps : DEFAULT_FPS;
    this.calm = style?.calmFps > 0 ? style.calmFps : CALM_FPS;
    this.fixed = style?.renderScale > 0 ? Math.min(1, style.renderScale) : null;
  }

  /** Có chuyện đang động (bước đi, lia máy, người chơi bấm): vẽ đủ nhịp; yên quá WAKE_MS thì chỉ vẽ CALM_FPS cho máy mát. */
  wake(now = performance.now()) { this.woke = now; }

  /** Gọi ở mỗi nhịp màn hình; trả về true nếu khung này cần vẽ. */
  due(now) {
    const gap = now - (this.last ?? now);
    this.last = now;
    if (gap > 2 && gap < 100) this.gaps.push(gap);
    if (this.gaps.length >= WINDOW) this.findRefresh();
    // Chọn bội số của nhịp màn hình gần mức mong muốn nhất mà không chậm hơn; cộng 0.1 vì màn 60 Hz thường chạy 59.9.
    const fps = this.limit ? this.limit : now - (this.woke ?? now) > WAKE_MS ? Math.min(this.calm ?? CALM_FPS, this.fps ?? DEFAULT_FPS) : this.fps ?? DEFAULT_FPS;
    // màn 165 Hz lấy một phần ba (55 hình) chứ không một nửa (82 hình): cộng 0.3 rồi mới làm tròn xuống
    const every = Math.max(1, Math.floor(1000 / this.refresh / fps + 0.3));
    if (now - (this.drew ?? -Infinity) < (every - 0.5) * this.refresh) return false;
    this.drew = now;
    return true;
  }

  /** Máy bận thì khoảng cách bị giãn, nên nhịp thật của màn hình là nhóm khoảng ngắn nhất trong vài lượt đo gần đây. */
  findRefresh() {
    const sorted = this.gaps.sort((a, b) => a - b);
    this.recent = [...(this.recent ?? []), sorted[Math.floor(WINDOW / 10)]].slice(-MEMORY);
    this.refresh = Math.min(...this.recent);
    this.gaps = [];
  }

  /** Vẽ một khung, thỉnh thoảng đo xem GPU mất bao lâu. */
  measure(draw) {
    this.collect();
    const gl = this.gl, sample = this.timer && !this.query && this.drawn++ % SAMPLE_EVERY === 0;
    if (sample) gl.beginQuery(this.timer.TIME_ELAPSED_EXT, this.query = gl.createQuery());
    try {
      draw();
    } finally {
      if (sample) gl.endQuery(this.timer.TIME_ELAPSED_EXT);
    }
  }

  collect() {
    const gl = this.gl;
    if (!this.query || !gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) return;
    if (!gl.getParameter(this.timer.GPU_DISJOINT_EXT)) this.costs.push(gl.getQueryParameter(this.query, gl.QUERY_RESULT) / 1e6);
    gl.deleteQuery(this.query);
    this.query = null;
    if (this.costs.length === 12) this.adjust();
  }

  adjust() {
    const cost = middle(this.costs), budget = 1000 / (this.fps ?? DEFAULT_FPS), now = performance.now();
    this.cost = cost;
    this.costs = [];
    if (cost > budget * 0.8 && this.level < SCALES.length - 1) {
      this.level++;
      this.lowered = now;
    } else if (this.level > 0 && now - this.lowered > REST_MS && cost * (SCALES[this.level - 1] / SCALES[this.level]) ** 2 < budget * 0.6) {
      this.level--;
      this.lowered = now;
    }
  }
}

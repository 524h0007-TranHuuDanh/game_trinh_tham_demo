import { command } from './api.js';
import { programsOf } from './programs.js';

const $ = id => document.getElementById(id);
/** Cắt cảnh mới chạy chưa quá chừng này giây thì còn kéo về đầu để đợi. */
const JUST_BEGUN = 3;
/** Vẽ thử chừng này khung dưới màn hình chờ rồi mới mở: khung đầu tiên bao giờ cũng khựng vì card đồ hoạ còn nhận ảnh. */
const WARM_FRAMES = 12, WARM_LIMIT = 3000, SMOOTH = 60, PATIENCE = 30000;

/**
 * Màn hình chờ mỗi lần mở trang, và mỗi lần vào ra cắt cảnh vì phải thay phông, thay trang phục. Tiến độ là việc thật: shader, căn phòng, từng nhân vật, rồi vài khung vẽ thử.
 * Hình và chữ nằm sẵn trong index.html nên hiện trước cả khi mã JS tải về; ở đây chỉ báo tiến độ và mở màn.
 */
export class Loading {
  constructor(app) {
    this.app = app;
    this.box = $('loading');
    this.title = this.box.querySelector('h1').textContent;
    this.pool = programsOf(app.renderer.gl);
    /** Cắt cảnh đang chiếu ('' là không có, null là chưa biết). */
    this.scene = null;
    $('loading-skip').onclick = () => this.open();
    this.cover();
  }

  /** Buông màn, bắt đầu đợi lại từ đầu. */
  cover() {
    Object.assign(this, { warm: 0, warmFrom: null, shown: 0, started: performance.now() });
    clearTimeout(this.hiding);
    clearInterval(this.timer);
    this.box.querySelector('h1').textContent = this.scene ? this.sceneTitle || this.scene.replaceAll('_', ' ') : this.title;
    this.box.classList.remove('gone');
    this.box.hidden = false;
    $('loading-skip').hidden = true;
    // Trình duyệt ngưng vẽ khi tab bị che, nên tiến độ chạy bằng đồng hồ riêng.
    this.timer = setInterval(() => {
      try {
        this.update();
      } catch (error) { // máy không dựng được shader
        clearInterval(this.timer);
        Loading.fail(error.message);
        throw error;
      }
    }, 50);
  }

  /** Vào hay ra cắt cảnh mà đồ chưa tải kịp thì buông màn; cảnh vừa bắt đầu thì giữ ở giây 0, tải xong mới chiếu. */
  async watch({ cutscene }) {
    this.sceneTitle = cutscene?.title;
    const scene = cutscene?.name ?? '', first = this.scene === null;
    if (scene === this.scene) return;
    this.scene = scene;
    if (first || this.steps().slice(0, -1).every(s => s[1] >= 1) && !this.missingPlate(cutscene)) return;
    this.cover();
    if (!cutscene || cutscene.paused || cutscene.time > JUST_BEGUN) return;
    this.held = scene;
    await command('cut.seek 0');
  }

  missingPlate(cutscene) { return !!cutscene?.plate && !this.app.renderer.backdrop.texture(cutscene.plate.image); }

  get active() { return !!this.timer; }

  /** Shader dựng xong mới được vẽ; vẽ sớm là trang đứng hình để chờ. */
  get mayDraw() { return !this.active || this.painted; }

  /** [tên việc, phần đã xong 0..1, sức nặng] */
  steps() {
    const { frame, assets, human, partner, renderer } = this.app, person = layer => layer.settled ? 1 : layer.key ? 0.4 : 0;
    const shaders = this.painted ? 1 : this.pool.progress();
    if (shaders === 1) this.painted = true;
    return [
      ['Gọt bút, pha màu', shaders, 4],
      ['Dựng cảnh', frame ? (0.3 + 0.7 * assets.progress(frame)) : 0, 2],
      ['Gọi Khải dậy', frame && !frame.human ? 1 : person(human), 3],
      ['Đợi Linh thay đồ', frame && !frame.partner ? 1 : person(partner), 3],
      ['Kéo rèm', this.painted ? Math.min(1, this.warm / WARM_FRAMES) * (renderer.backdrop.loading ? 0.5 : 1) : 0, 1],
    ];
  }

  update() {
    const steps = this.steps(), whole = steps.reduce((sum, s) => sum + s[2], 0), done = steps.reduce((sum, s) => sum + s[1] * s[2], 0) / whole;
    this.shown = Math.max(this.shown, done); // thanh chỉ tiến, không lùi
    this.box.style.setProperty('--done', this.shown);
    this.box.setAttribute('aria-valuenow', Math.round(this.shown * 100));
    $('loading-step').textContent = (steps.find(s => s[1] < 1) ?? steps.at(-1))[0];
    if (steps.every(s => s[1] >= 1)) this.open();
    else if (performance.now() - this.started > PATIENCE && this.painted) $('loading-skip').hidden = false;
  }

  /** Gọi sau mỗi khung vẽ thử: đếm khung êm, máy yếu không bao giờ êm thì cũng chỉ đợi tới hạn. */
  drew(seconds) {
    if (!this.active) return;
    if (this.steps().slice(0, -1).some(s => s[1] < 1)) return;
    this.warmFrom ??= performance.now();
    this.warm = performance.now() - this.warmFrom > WARM_LIMIT ? WARM_FRAMES : seconds * 1000 < SMOOTH ? this.warm + 1 : 0;
  }

  open() {
    if (!this.active) return;
    clearInterval(this.timer);
    this.timer = null;
    this.painted = true;
    this.box.style.setProperty('--done', 1);
    this.box.classList.add('gone');
    this.hiding = setTimeout(() => { this.box.hidden = true; }, 450);
    const { cutscene } = this.app.frame ?? {};
    if (this.held && cutscene?.name === this.held && cutscene.paused) command('cut.pause off'); // gõ lại là chạy tiếp
    this.held = '';
  }

  /** Hỏng hẳn thì nói rõ trên màn hình chờ, đừng để thanh chạy mãi. */
  static fail(message) {
    $('loading').classList.add('failed');
    $('loading-step').textContent = message;
    $('loading-retry').hidden = false;
  }
}

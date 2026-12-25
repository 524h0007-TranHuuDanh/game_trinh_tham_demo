import { pickView, shutNow } from './head_art.js';

/* Cận mặt khi thoại: chính tranh đầu đang dán trên người, chọn theo nét mặt của hội thoại. */
export class Portrait {
  constructor(canvas) {
    this.canvas = canvas;
    this.views = null;
  }

  setViews(views) {
    this.views = views;
  }

  draw(mien) {
    if (!this.views) return;
    const c = this.canvas.getContext('2d'), { width: W, height: H } = this.canvas;
    this.canvas.style.filter = this.pencil ? 'grayscale(1)' : '';
    const glow = c.createRadialGradient(W * .3, H * .3, 10, W * .5, H * .5, H);
    glow.addColorStop(0, '#8a5d48');
    glow.addColorStop(1, '#3a2527');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    const view = pickView(this.views, 0, 0, mien), shut = !view.living && shutNow(view, mien);
    const image = view.face?.key(mien) ? view.face.draw(shut ? view.lids : view.open, mien, shut, true) : shut ? view.shut : view.bitmap;
    const scale = Math.min(W * .92 / view.width, H * .92 / view.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, (W - view.width * scale) / 2, H - view.height * scale, view.width * scale, view.height * scale);
  }
}

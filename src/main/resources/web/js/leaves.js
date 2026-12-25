/** Lá bay theo gió trong cắt cảnh. Vị trí chỉ phụ thuộc thời gian của cảnh nên tua tới đâu cũng ra một hình. */
const COLOURS = ['#b9a24e', '#8f9a4a', '#c88a3e', '#a7b262', '#d4b35a'];
const rnd = n => { const v = Math.sin(n * 91.73 + 4.1) * 43758.5453; return v - Math.floor(v); };

export class Leaves {
  constructor(view) {
    this.canvas = Object.assign(document.createElement('canvas'), { id: 'leaves' });
    this.canvas.style.cssText = 'position:absolute;pointer-events:none';
    view.insertAdjacentElement('afterend', this.canvas);
    this.view = view;
    this.travel = 0;
    this.time = 0;
  }

  /** close: đang quay cận mặt. */
  draw(scene, seconds, close) {
    const { canvas, view } = this, g = canvas.getContext('2d');
    if (!scene?.wind) { canvas.hidden = true; return; }
    canvas.hidden = false;
    const w = view.clientWidth, h = view.clientHeight;
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    Object.assign(canvas.style, { left: view.offsetLeft + 'px', top: view.offsetTop + 'px', width: w + 'px', height: h + 'px' });
    // gió đổi thì lá tăng giảm tốc từ từ, không nhảy chỗ
    this.strength = (this.strength ?? 0) + ((scene.wind ?? 0) - (this.strength ?? 0)) * Math.min(1, seconds * 2);
    g.clearRect(0, 0, w, h);
    const t = scene.time, gust = Math.abs(this.strength) / 600, way = Math.sign(this.strength) || 1;
    const count = Math.round(10 + gust * 34);
    for (let i = 0; i < count; i++) {
      const near = rnd(i + 3), speed = 0.07 + rnd(i) * 0.1 + near * 0.06;
      const u = (rnd(i + 7) + t * speed * (0.6 + Math.min(1.4, gust))) % 1;
      const x = (way > 0 ? u * 1.2 - 0.1 : 1.1 - u * 1.2) * w;
      const fall = (rnd(i + 11) + t * (0.035 + rnd(i + 13) * 0.05)) % 1;
      const y = (fall * 1.15 - 0.08 + Math.sin(t * (1.2 + rnd(i + 17)) + i) * 0.028) * h;
      const size = h * (0.008 + near * near * 0.016), spin = t * (1.4 + rnd(i + 19) * 2.6) * way + i;
      g.save();
      g.translate(x, y);
      g.rotate(spin);
      g.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(t * 2.2 + i * 1.7))); // lá lật trong gió
      // cận mặt thì lá không được che gương mặt đang diễn ở giữa khung
      const face = close ? Math.hypot((x / w - 0.55) / 0.26, (y / h - 0.42) / 0.4) : 2;
      g.globalAlpha = 0.9 * Math.min(1, Math.max(0, (face - 0.8) * 3));
      g.fillStyle = COLOURS[i % COLOURS.length];
      g.strokeStyle = '#4b3b28';
      g.lineWidth = Math.max(0.6, size * 0.07);
      g.beginPath();
      g.moveTo(-size, 0);
      g.quadraticCurveTo(-size * 0.2, -size * 0.72, size, 0);
      g.quadraticCurveTo(-size * 0.2, size * 0.72, -size, 0);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-size * 1.25, 0);
      g.lineTo(size * 0.6, 0);
      g.stroke();
      g.restore();
    }
  }
}

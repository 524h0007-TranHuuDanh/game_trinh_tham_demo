/** Nét gió toả từ giữa khung lúc va chạm, kiểu khung hình truyện tranh (đường impact của cắt cảnh). Mỗi lần gọi là một bộ nét khác nên nhìn như vẽ tay. */
export class ImpactLines {
  constructor(below) {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'impact';
    below.before(this.canvas);
    this.on = false;
  }

  draw(amount) {
    if (amount < 0.02) {
      if (this.on) this.canvas.hidden = true;
      this.on = false;
      return;
    }
    const { canvas } = this, w = canvas.width = Math.round(canvas.clientWidth / 2) || 640, h = canvas.height = Math.round(canvas.clientHeight / 2) || 360, g = canvas.getContext('2d');
    canvas.hidden = false;
    this.on = true;
    const reach = Math.hypot(w, h) / 2, step = Math.floor(performance.now() / 45); // đổi nét chừng hai chục lần một giây
    const rand = k => { const v = Math.sin(k * 127.1 + step * 311.7) * 43758.5453; return v - Math.floor(v); };
    g.translate(w / 2, h / 2);
    for (let k = 0; k < 70; k++) {
      const a = (k + rand(k)) / 70 * Math.PI * 2, from = reach * (1.02 - amount * (0.32 + 0.3 * rand(k + 90))), wide = (0.004 + 0.012 * rand(k + 200)) * amount;
      g.fillStyle = k % 3 ? `rgba(12,9,14,${0.85 * amount})` : `rgba(246,240,226,${0.8 * amount})`;
      g.beginPath();
      g.moveTo(Math.cos(a) * from, Math.sin(a) * from);
      g.lineTo(Math.cos(a - wide) * reach * 1.1, Math.sin(a - wide) * reach * 1.1);
      g.lineTo(Math.cos(a + wide) * reach * 1.1, Math.sin(a + wide) * reach * 1.1);
      g.fill();
    }
  }
}

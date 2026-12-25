'use strict';
/*
 * Vật liệu của nét chì, dựng một lần bằng mã và dùng cho bộ vẽ cảnh (pass.js).
 *
 * Bảng nét theo sắc độ (Tonal Art Map, Praun và cộng sự 2001): LEVELS tấm lát liền mép, tấm sau chứa
 * nguyên mọi nét của tấm trước rồi thêm nét mới. Nhờ lồng nhau như vậy, chuyển sắc độ là nét mới hiện dần
 * chứ không nhấp nháy. Cách đan giống người vẽ: một lớp chéo, dày dần, rồi đan chéo lớp hai, lớp ba.
 */
(function () {
  const SIZE = 512, LEVELS = 6;

  /** Số giả ngẫu nhiên có hạt giống để mọi lần mở đều ra cùng một nét. */
  function random(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /** Một nét chì: thuôn hai đầu, hơi cong, lực tay đổi dọc đường, gồm vài sợi mảnh của đầu chì. */
  function stroke(c, rand, x, y, angle, length, width, press) {
    const dx = Math.cos(angle), dy = Math.sin(angle), bend = (rand() - 0.5) * length * 0.1;
    const steps = Math.max(8, length / 7 | 0), fibres = [-0.34, 0, 0.3];
    for (const f of fibres) {
      let px = null, py = null;
      const off = f * width + (rand() - 0.5) * width * 0.25;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, arc = Math.sin(Math.PI * t), along = (t - 0.5) * length;
        const side = bend * arc + off * (0.35 + 0.65 * arc);
        const qx = x + dx * along - dy * side, qy = y + dy * along + dx * side;
        if (px !== null) {
          // Đầu nét đặt mạnh tay hơn đuôi nét, như khi quét tay.
          c.globalAlpha = press * Math.pow(arc, 0.45) * (1.08 - 0.45 * t) * (0.75 + 0.5 * rand());
          c.lineWidth = Math.max(0.5, width * 0.5 * (0.45 + 0.55 * arc));
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(qx, qy);
          c.stroke();
        }
        px = qx;
        py = qy;
      }
    }
  }

  /* Mỗi mức: góc lệch so với hướng chính (độ), số nét, chiều dài, bề rộng, lực tay. */
  const LAYERS = [
    { turn: 0, count: 200, length: 64, width: 1.25, press: 0.5 },
    { turn: 4, count: 330, length: 72, width: 1.3, press: 0.58 },
    { turn: -3, count: 520, length: 78, width: 1.35, press: 0.66 },
    { turn: 52, count: 560, length: 66, width: 1.35, press: 0.64 },
    { turn: -48, count: 800, length: 60, width: 1.55, press: 0.72 },
    { turn: 86, count: 1700, length: 52, width: 2.2, press: 0.85 },
  ];

  /** Trả về LEVELS mảng Uint8 SIZE×SIZE, 0 là giấy trắng, 255 là chì đặc. */
  function strokes(make) {
    const canvas = make(SIZE, SIZE), c = canvas.getContext('2d', { willReadFrequently: true }), rand = random(20261218);
    c.strokeStyle = '#000';
    c.lineCap = 'round';
    return LAYERS.map(layer => {
      // Xếp theo ô lưới có xê dịch: ngẫu nhiên nhưng không bị vón thành đám.
      const side = Math.ceil(Math.sqrt(layer.count));
      for (let i = 0; i < layer.count; i++) {
        const x = (i % side + rand()) * SIZE / side, y = (Math.floor(i / side) + rand()) * SIZE / side;
        const angle = (layer.turn + (rand() - 0.5) * 9) * Math.PI / 180;
        const length = layer.length * (0.55 + 0.9 * rand()), width = layer.width * (0.7 + 0.6 * rand());
        const seed = rand() * 1e9 | 0;
        // Vẽ lặp qua các mép để tấm lát không lộ đường nối.
        for (const ox of [-SIZE, 0, SIZE]) {
          for (const oy of [-SIZE, 0, SIZE]) {
            const reach = length / 2 + 8;
            if (x + ox + reach < 0 || x + ox - reach > SIZE || y + oy + reach < 0 || y + oy - reach > SIZE) continue;
            stroke(c, random(seed), x + ox, y + oy, angle, length, width, layer.press);
          }
        }
      }
      const pixels = c.getImageData(0, 0, SIZE, SIZE).data, out = new Uint8Array(SIZE * SIZE);
      for (let i = 0; i < out.length; i++) out[i] = pixels[i * 4 + 3];
      return out;
    });
  }

  /** Vân giấy lát liền mép: hạt li ti cộng gợn thưa hơn. 128 là mặt phẳng, lớn hơn là chỗ gồ bắt chì. */
  function grain() {
    const rand = random(7), out = new Uint8Array(SIZE * SIZE);
    const octaves = [[2, 0.5], [4, 0.3], [16, 0.2]].map(([cell, weight]) => {
      const n = SIZE / cell, values = Float32Array.from({ length: n * n }, rand);
      return { cell, weight, n, values };
    });
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        let v = 0;
        for (const { cell, weight, n, values } of octaves) {
          const gx = x / cell, gy = y / cell, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy;
          const at = (a, b) => values[(b % n) * n + (a % n)];
          const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx, low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
          v += weight * (top + (low - top) * fy);
        }
        out[y * SIZE + x] = Math.max(0, Math.min(255, 128 + (v - 0.5) * 340));
      }
    }
    return out;
  }

  self.PencilMaterial = { SIZE, LEVELS, strokes, grain };
})();

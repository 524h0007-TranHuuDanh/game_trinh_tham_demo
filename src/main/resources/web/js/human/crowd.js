import { HumanLayer } from './human.js';

/** Người ngoài phố bắt đầu với tấm vẽ nhỏ; ai chưa dùng tới nữa thì giữ lại thêm chừng này người, đi ra đi vào khỏi tải lại. */
const SMALL = 0.35, SPARE = 4;
/** Người đi đường vẽ chừng này hình một giây là đủ mượt. */
const STRIDE = 30, IDLE = 15;

/** Đám đông phía trình duyệt: mỗi hồ sơ một lớp vẽ, tải sẵn từng người một để không khựng hình. */
export class CrowdLayers {
  constructor(gl, onError) {
    this.gl = gl;
    this.onError = onError;
    this.layers = new Map();
    this.here = [];
  }

  /** Những người đã sẵn sàng hiện ra, báo lại cho engine. */
  get ready() { return [...this.layers].filter(([, layer]) => layer.loaded).map(([id, layer]) => `${id}:${layer.key}`); }

  has(layer) { return this.here.some(person => this.layers.get(person.cast) === layer); }

  receive(crowd, tick, style) {
    const want = crowd?.want ?? [];
    this.here = crowd?.here ?? [];
    if (![...this.layers.values()].some(layer => !layer.loaded)) {
      const next = want.find(([id, key]) => this.layers.get(id)?.key !== key);
      if (next) this.layer(next[0]).prepare(next[1]);
    }
    for (const person of this.here) {
      const layer = this.layer(person.cast);
      layer.receive(person, tick);
      layer.trail = [...(layer.trail ?? []).filter(p => p.tick > tick - 40 && p.tick < tick), { tick, at: person.at }];
    }
    for (const layer of this.layers.values()) layer.setStyle(style);
    this.tidy(want);
  }

  layer(id) {
    let layer = this.layers.get(id);
    if (!layer) {
      layer = new HumanLayer(this.gl, () => {}, this.onError, `/api/crowd/${id}/`, SMALL);
      layer.live = IDLE;
      layer.stride = STRIDE;
      this.layers.set(id, layer);
    }
    return layer;
  }

  tidy(want) {
    const spare = [...this.layers.keys()].filter(id => !want.some(([w]) => w === id));
    for (const id of spare.slice(0, Math.max(0, spare.length - SPARE))) {
      const layer = this.layers.get(id);
      if (!layer.loaded) continue;
      layer.painter.dispose();
      this.layers.delete(id);
    }
  }

  /** [lớp vẽ, chỗ đứng ở nhịp head, dữ liệu]: chỗ đứng nội suy cùng nhịp với tư thế nên chân không trượt. */
  people(head) {
    return this.here.map(person => {
      const layer = this.layer(person.cast), trail = layer.trail, i = trail.findIndex(p => p.tick >= head), b = trail[i < 0 ? trail.length - 1 : i], a = trail[Math.max(0, (i < 0 ? trail.length : i) - 1)];
      const k = b.tick > a.tick ? Math.max(0, Math.min(1, (head - a.tick) / (b.tick - a.tick))) : 1;
      return [layer, a.at.map((v, j) => v + (b.at[j] - v) * k), person];
    });
  }
}

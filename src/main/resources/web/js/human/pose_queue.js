const KEEP = 12;

const mix = (out, a, b, k) => { for (let i = 0; i < b.length; i++) out[i] = a[i] + (b[i] - a[i]) * k; };

/** Trộn các nhóm số mà nhóm và nhóm đối dấu là cùng một hướng xoay (quaternion, quaternion kép). */
function mixTurns(out, a, b, k, size) {
  for (let i = 0; i < b.length; i += size) {
    const s = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0 ? -1 : 1;
    for (let j = i; j < i + size; j++) out[j] = s * a[j] + (b[j] - s * a[j]) * k;
    const n = Math.hypot(out[i], out[i + 1], out[i + 2], out[i + 3]) || 1;
    for (let j = i; j < i + size; j++) out[j] /= n;
  }
}

/** Các tư thế vừa nhận kèm số nhịp; hỏi nhịp lẻ thì trộn hai tư thế kề bên, cùng đồng hồ với đường đi (Track) nên thân và chân khớp nhau. */
export class PoseQueue {
  constructor() { this.clear(); }

  clear() {
    this.list = [];
    this.out = null;
  }

  /** read: hàm đọc tư thế từ gói tin, chỉ gọi khi thật sự cần vẽ nhịp đó (cắt cảnh giữ hình thì phần lớn nhịp không phải đọc). */
  push(tick, read, mien) {
    const newest = this.list.at(-1);
    if (newest && tick < newest.tick) this.list = [];
    if (newest?.tick === tick) this.list.pop();
    this.list.push({ tick, mien, get pose() { return this.kept ??= read(); } });
    if (this.list.length > KEEP) this.list.shift();
  }

  get any() { return this.list.length > 0; }

  at(head) {
    const { list } = this, next = list.findIndex(p => p.tick >= head);
    if (next < 0) return list.at(-1)?.pose ?? null;
    if (next === 0) return list[0].pose;
    const a = list[next - 1], b = list[next], k = (head - a.tick) / (b.tick - a.tick);
    if (k > 0.999 || b.tick - a.tick > 6 || a.pose.cloths.length !== b.pose.cloths.length) return b.pose;
    return this.blend(a.pose, b.pose, k);
  }

  /** Nét mặt ở nhịp lẻ, cùng đồng hồ với thân: mạng hay máy trễ một nhịp thì miệng, mí vẫn đi liền mạch. */
  mien(head) {
    const { list } = this, next = list.findIndex(p => p.tick >= head), b = list[next < 0 ? list.length - 1 : next], a = list[next - 1];
    if (!a?.mien || !b.mien || b.tick - a.tick > 6) return b?.mien;
    const k = (head - a.tick) / (b.tick - a.tick);
    return b.mien.map((v, i) => a.mien[i] + (v - a.mien[i]) * k);
  }

  blend(a, b, k) {
    const out = this.out ??= { ...Object.fromEntries(['dq', 'bend', 'headPos', 'headQuat', 'hair'].map(n => [n, new Float32Array(b[n].length)])),
      cloths: b.cloths.map(c => ({ positions: new Float32Array(c.positions.length), normals: new Float32Array(c.normals.length) })) };
    mixTurns(out.dq, a.dq, b.dq, k, 8);
    mixTurns(out.headQuat, a.headQuat, b.headQuat, k, 4);
    for (const name of ['bend', 'headPos', 'hair']) mix(out[name], a[name], b[name], k);
    b.cloths.forEach((c, i) => {
      mix(out.cloths[i].positions, a.cloths[i].positions, c.positions, k);
      mix(out.cloths[i].normals, a.cloths[i].normals, c.normals, k);
    });
    return out;
  }
}

/*
 * Bộ tóc giả đội lên đầu: một mũ tóc ôm sát da đầu và nhiều lọn 3D mọc từ đó (headMesh.hair.wig).
 * Mọi thứ đo trên chính lưới sọ nên đầu nắn thế nào tóc theo thế ấy, quay góc nào cũng là cùng một khối.
 * Hướng tính từ tâm sọ: az 0 là trước mặt, dương về phía +x; el 0 là ngang, 90 là đỉnh đầu (độ).
 */
const RAD = Math.PI / 180, AZ = 48, EL = 24, RINGS = 14, SIDES = 8, HIDDEN = 0.3, BLUNT = 0.35; // lọn mảnh hơn HIDDEN (cm) thì coi như giấu
const WIG = {
  center: [0, 10, -0.5], neck: { at: [0, -2], r: 6, top: 7, core: 0 }, cap: 0.7, length: 1, width: 1, volume: 1, thick: 0.34, seed: 1,
  line: [[0, 33], [35, 32], [58, 18], [72, -12], [86, 6], [105, 2], [125, -32], [150, -50], [180, -54]],
  groups: [], under: [], locks: [], turns: [],
};

const mix = (a, b, t) => a + (b - a) * t;
const dirOf = (az, el) => [Math.cos(el * RAD) * Math.sin(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD) * Math.cos(az * RAD)];
const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* Số giả ngẫu nhiên cố định theo thứ tự lọn: lần nào dựng cũng ra cùng một mái tóc. */
const chance = (i, k, seed) => { const v = Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Bán kính da đầu theo mọi hướng, đo từ các đỉnh của lưới sọ; hướng nào không có đỉnh thì mượn hàng xóm. */
function scalp(positions, center) {
  const table = new Float32Array(AZ * (EL + 1));
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] - center[0], y = positions[i + 1] - center[1], z = positions[i + 2] - center[2], r = Math.hypot(x, y, z);
    const a = Math.round((Math.atan2(x, z) / RAD + 360) / (360 / AZ)) % AZ, e = Math.round((Math.asin(y / (r || 1)) / RAD + 90) / (180 / EL));
    table[e * AZ + a] = Math.max(table[e * AZ + a], r);
  }
  for (let pass = 0; pass < EL && table.includes(0); pass++) {
    const old = table.slice();
    for (let e = 0; e <= EL; e++) for (let a = 0; a < AZ; a++) {
      if (old[e * AZ + a]) continue;
      const near = [old[e * AZ + (a + 1) % AZ], old[e * AZ + (a + AZ - 1) % AZ], old[Math.min(EL, e + 1) * AZ + a], old[Math.max(0, e - 1) * AZ + a]].filter(v => v);
      if (near.length) table[e * AZ + a] = near.reduce((s, v) => s + v, 0) / near.length;
    }
  }
  return (az, el) => {
    const a = (((az % 360) + 360) % 360) / (360 / AZ), e = Math.max(0, Math.min(EL - 1e-6, (el + 90) / (180 / EL)));
    const a0 = Math.floor(a), e0 = Math.floor(e), a1 = (a0 + 1) % AZ;
    return mix(mix(table[e0 * AZ + a0 % AZ], table[e0 * AZ + a1], a - a0), mix(table[(e0 + 1) * AZ + a0 % AZ], table[(e0 + 1) * AZ + a1], a - a0), e - e0);
  };
}

/** Chân tóc: độ cao el thấp nhất mọc tóc ở hướng az, nội suy theo |az|. */
function hairline(line, az) {
  const a = Math.abs(((az + 540) % 360) - 180), i = line.findIndex(p => p[0] >= a);
  if (i <= 0) return line[i < 0 ? line.length - 1 : 0][1];
  const [a0, e0] = line[i - 1], [a1, e1] = line[i];
  return mix(e0, e1, (a - a0) / (a1 - a0));
}

/** Gom đỉnh và mặt. uv: x gói số thứ tự lọn (bội 4) với vị trí ngang -1..1, y chạy từ gốc (0) tới ngọn (1). */
export class Sheet {
  positions = []; normals = []; uvs = []; triangles = []; edges = [];

  /** Lưới rows × cols điểm; wrap: cột cuối nối về cột đầu. */
  grid(rows, cols, wrap, point) {
    const first = this.positions.length / 3;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const { p, uv } = point(r, c);
      this.positions.push(...p);
      this.uvs.push(...uv);
    }
    const from = this.triangles.length;
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (wrap ? cols : cols - 1); c++) {
      const a = first + r * cols + c, b = first + r * cols + (c + 1) % cols;
      this.triangles.push(a, a + cols, b, b, a + cols, b + cols);
      this.edges.push(a, b, a, a + cols);
    }
    return from;
  }

  /** Pháp tuyến theo mặt; inside(p) cho hướng ra ngoài, mặt nào quay ngược thì đảo chiều để cắt mặt sau đúng. */
  finish() {
    const { positions: P, triangles: T } = this, N = new Array(P.length).fill(0);
    for (let i = 0; i < T.length; i += 3) {
      const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3];
      const n = cross([0, 1, 2].map(j => P[b + j] - P[a + j]), [0, 1, 2].map(j => P[c + j] - P[a + j]));
      for (const o of [a, b, c]) for (let j = 0; j < 3; j++) N[o + j] += n[j];
    }
    for (let i = 0; i < N.length; i += 3) {
      const n = unit([N[i], N[i + 1], N[i + 2]]);
      this.normals.push(...n);
    }
    return { positions: P, normals: this.normals, uvs: this.uvs, triangles: T, edges: this.edges };
  }
}

/** Các lọn khai theo nhóm trải ra thành từng lọn: [az gốc, el gốc, az ngọn, el ngọn, phồng giữa, hất ngọn, bề rộng, chỗ bắt đầu thuôn, uốn ngang (độ)]. */
export function sprout(config) {
  const wig = { ...WIG, ...config }, locks = [];
  for (const group of wig.groups) {
    const { from = 0, to = from, count = 1, el = 60, tip = 0, sweep = 0, lift = 1.5, flare = 0, width = 3.5, taper = 0.45, jitter = 1, mirror = false } = group;
    for (const side of mirror ? [1, -1] : [1]) for (let i = 0; i < count; i++) {
      const id = locks.length + 1, odd = k => (chance(id, k, wig.seed) * 2 - 1) * jitter, az = side * (count > 1 ? mix(from, to, i / (count - 1)) : from) + odd(1) * 6;
      locks.push([az, el + odd(2) * 6, az + side * sweep + odd(3) * 9, tip + odd(4) * 7, lift * (1 + 0.3 * odd(6)), flare * (1 + 0.4 * odd(7)), width * (1 + 0.2 * odd(5)), taper, 0]);
    }
  }
  return locks;
}

/** Thợ làm tóc cho một cái sọ: at(az, el, cao) là điểm trên da đầu, strand(lọn) là hàm (t, góc) ra điểm trên mặt lọn. */
export function barber(skull, config) {
  const wig = { ...WIG, ...config }, radius = scalp(skull.positions, wig.center), { at: [nx, nz], r: snug, top, core } = { ...WIG.neck, ...wig.neck };
  const at = (az, el, out) => { const d = dirOf(az, el), r = radius(az, el) + out; return d.map((v, i) => wig.center[i] + v * r); };
  // dưới gáy tóc không xoè theo tâm sọ nữa mà ôm vào cổ: từ độ cao neck.top xuống đáy cằm, bề ngang tối đa co dần về neck.r
  // core: bán kính cổ; ngọn tóc lọt vào trong cổ thì uốn vòng ra sau gáy, không đâm xuyên họng
  const behind = ([x, y, z]) => {
    const far = Math.hypot(x - nx, z - nz);
    if (!core || y > top || far >= core + 1) return [x, y, z];
    const k = Math.min(1, core + 1 - far), turn = Math.max(Math.abs(Math.atan2(x - nx, z - nz)), 115 * RAD), side = x < nx ? -1 : 1, reach = core + 0.4;
    return [mix(x, nx + side * Math.sin(turn) * reach, k), y, mix(z, nz + Math.cos(turn) * reach, k)];
  };
  const hug = ([x, y, z]) => {
    const far = Math.hypot(x - nx, z - nz), k = Math.max(0, Math.min(1, (top - y) / top)) ** 0.7, most = mix(Math.max(far, snug), snug + 0.8, k);
    return far <= most ? [x, y, z] : [nx + (x - nx) * most / far, y, nz + (z - nz) * most / far];
  };
  const strand = ([az0, el0, az1, el1, lift, flare, width, taper, bend = 0]) => {
    if (width < HIDDEN) { const root = at(az0, el0, -0.5); return () => () => root; } // lọn giấu: thu về chân tóc, quay sang góc khác thì mọc ra
    const { size = 0, waves = 1.5 } = wig.curl ?? {};
    const half = width * wig.width / 2, high = lift * wig.volume, out = flare * wig.volume;
    const path = t => {
      const s = t * wig.length;
      const el = Math.max(-88, Math.min(89, mix(el0, el1, s)));
      return behind(hug(at(mix(az0, az1, s * s) + bend * Math.sin(Math.PI * Math.min(1, s)), el, wig.cap * 0.6 + high * Math.sin(Math.PI * Math.min(1, s) * 0.72) + out * s * s)));
    };
    // fringe { y, az, jag }: cắt mái — ở trước mặt (lệch dưới az độ) lọn dừng lại khi xuống tới cao độ y cm, mỗi lọn so le ±jag cho mép tự nhiên
    let end = 1;
    if (wig.fringe) {
      const { y, az = 55, jag = 0.5 } = wig.fringe, edge = y + jag * Math.sin(az0 * 12.9 + el0 * 78.2);
      for (let i = 1; i <= 40; i++) { const [x, h, z] = path(i / 40); const off = Math.abs(Math.atan2(x, z)), side = Math.max(0, Math.min(1, (off - az * RAD + 0.45) / 0.45)); // gần thái dương thì đường cắt lượn xuống
        if (off < az * RAD && h < edge - 2.8 * side * side * (3 - 2 * side)) { end = (i - 1) / 40; break; } }
      if (end < 0.1) { const root = at(az0, el0, -0.5); return () => () => root; }
    }
    // tips { y, back, az: [a, b], jag }: ngọn lọn dừng ở cao độ y, từ hướng a sang b (độ) hạ dần tới back. Tính một lần cho cả lọn nên lọn luôn liền một ngọn
    if (wig.tips) {
      const { y, back = y, az: [a, b] = [100, 150], jag = 1 } = wig.tips, k = Math.max(0, Math.min(1, (Math.abs(((az1 + 540) % 360) - 180) - a) / (b - a)));
      const edge = mix(y, back, k * k * (3 - 2 * k)) + jag * Math.sin(az0 * 12.9 + el0 * 78.2);
      for (let i = 1, last = path(0)[1]; i <= 40; i++) { const h = path(i / 40)[1]; if (h < edge && last >= edge) { end = Math.min(end, (i - 1 + (last - edge) / (last - h)) / 40); break; } last = h; }
    }
    return t => {
      const p = path(t * end), next = path((t + 0.02) * end), prev = path((t - 0.02) * end), down = unit(next.map((v, k) => v - prev[k])), away = unit(p.map((v, k) => v - wig.center[k]));
      const across = unit(cross(down, away)), up = cross(across, down);
      // tóc xoăn: lọn lượn theo hình xoắn, gốc đứng yên, mỗi lọn lệch pha nhau
      if (size) { const turn = 2 * Math.PI * waves * t + az0 * 0.37 + el0 * 0.83, grow = size * Math.min(1, t * 2.5); p.forEach((v, j) => { p[j] = v + grow * (across[j] * Math.sin(turn) + up[j] * 0.6 * Math.max(0, Math.cos(turn))); }); }
      // gốc hẹp, giữa phình, ngọn nhọn hẳn
      const k = Math.max(0, (t - taper) / (1 - taper)), slim = half * ((0.55 + 0.45 * Math.min(1, t / 0.25)) * (1 - k ** 1.6) + 0.02);
      return angle => p.map((v, j) => v + across[j] * slim * Math.cos(angle) + up[j] * slim * wig.thick * Math.sin(angle));
    };
  };
  /** Mũ tóc: che kín da đầu trên đường chân tóc, khe giữa các lọn không lộ da. */
  const cap = (rows, cols) => (r, c) => {
    const az = c * 360 / cols, t = r / (rows - 1);
    return at(az, mix(hairline(wig.line, az), 89.5, t), wig.cap * Math.min(1, 0.25 + t * 5));
  };
  return { wig, strand, cap };
}

/* turns[].locks chỉ ghi phần chênh của [az ngọn, el ngọn, phồng, hất, rộng, uốn] so với lọn gốc. */
export const TURNED = [2, 3, 4, 5, 6, 8];

/** Các dáng của bộ tóc theo góc nhìn, xếp theo yaw tăng dần: tranh mỗi góc vẽ tóc một khác nên từng lọn xê dịch chút ít khi quay. */
export function wigTurns(skull, config) {
  const locks = [...sprout(config), ...(config.locks ?? [])];
  return (config.turns ?? []).map(({ yaw, locks: shift }) => {
    const moved = locks.map((lock, i) => { const l = [...lock]; if (l.length < 9) l.push(0); TURNED.forEach((k, n) => { l[k] += shift[i]?.[n] ?? 0; }); return l; });
    return { yaw, ...buildWig(skull, { ...config, groups: [], locks: moved }) };
  }).sort((a, b) => a.yaw - b.yaw);
}

/** skull: lưới sọ { positions }; config: headMesh.hair.wig. */
export function buildWig(skull, config) {
  const { wig, strand, cap } = barber(skull, config), sheet = new Sheet(), cols = 72, rows = 18, dome = cap(rows, cols);
  sheet.grid(rows, cols, true, (r, c) => ({ p: dome(r, c), uv: [0, r / (rows - 1) * 0.35] }));
  // under: lớp lọn lót theo nhóm, không đem khớp nên bộ khớp không tắt mất — chỗ mũ đã che đủ hình vẫn còn thớ tóc
  const all = [...sprout(wig), ...wig.locks, ...sprout({ groups: wig.under, seed: wig.seed })], locks = all.length;
  all.forEach((lock, i) => {
    const along = strand(lock), rings = Array.from({ length: RINGS }, (_, r) => along(r / (RINGS - 1)));
    // ngọn mảnh hơn BLUNT thì tụ lại một điểm: sợi nhỏ hơn điểm ảnh chỉ hiện thành lấm tấm
    const wide = ring => { const a = ring(0), b = ring(Math.PI); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, thin = rings.findIndex((ring, r) => r > RINGS / 2 && wide(ring) < BLUNT);
    if (thin > 0) { const a = rings[thin](0), b = rings[thin](Math.PI), tip = a.map((v, k) => (v + b[k]) / 2); rings.fill(() => tip, thin); }
    sheet.grid(RINGS, SIDES, true, (r, c) => { const angle = 2 * Math.PI * c / SIDES; return { p: rings[r](angle), uv: [(i + 1) * 4 + Math.cos(angle), r / (RINGS - 1)] }; });
  });
  if (wig.bun) bun(sheet, wig.bun, locks);
  return sheet.finish();
}

/* bun { at: tâm (cm), r: [ngang, cao, sâu], strands, twist, width }: búi tóc sau gáy, một lõi bầu dục quấn các lọn xoắn quanh trục trước sau. */
function bun(sheet, { at, r: [rx, ry, rz], strands = 7, twist = 2.4, width = 2 }, first) {
  const point = (theta, phi, out) => [at[0] + (rx + out) * Math.sin(theta) * Math.cos(phi), at[1] + (ry + out) * Math.sin(theta) * Math.sin(phi), at[2] - (rz + out) * Math.cos(theta)];
  sheet.grid(12, 20, true, (row, c) => ({ p: point(Math.PI * (0.02 + 0.96 * row / 11), -2 * Math.PI * c / 20, -0.2), uv: [0, 0.3] }));
  for (let i = 0; i < strands; i++) {
    const path = t => point(Math.PI * (0.06 + 0.8 * t), 2 * Math.PI * i / strands + twist * t, 0);
    sheet.grid(RINGS, SIDES, true, (row, c) => {
      const t = row / (RINGS - 1), p = path(t), along = unit(path(t + 0.02).map((v, k) => v - path(t - 0.02)[k])), away = unit(p.map((v, k) => v - at[k]));
      const across = unit(cross(along, away)), up = cross(across, along), angle = 2 * Math.PI * c / SIDES, slim = width / 2 * (0.25 + 0.75 * Math.sin(Math.PI * (0.08 + 0.84 * t)));
      return { p: p.map((v, j) => v + across[j] * slim * Math.cos(angle) + up[j] * slim * 0.3 * Math.sin(angle)), uv: [(first + i + 1) * 4 + Math.cos(angle), t] };
    });
  }
}

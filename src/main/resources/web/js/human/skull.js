/**
 * Khung sọ mẫu của đầu: một lưới đa giác dựng từ các vòng cắt ngang, đơn vị cm trong hệ đầu (gốc ở cằm, y lên, z ra trước).
 * Mỗi vòng: [y, w, f, r, mũi, tai, hốc mắt, gờ mày]
 *   w = nửa bề rộng, f = độ nhô ra trước, r = độ lùi ra sau; mũi, tai, hốc mắt, gờ mày là độ nhô/lõm thêm tại đúng chỗ đó.
 * Hồ sơ nhân vật ghi đè bằng headMesh.skull = { rings, scale: [x, y, z], offset: [x, y, z], segments }.
 */
export const SKULL = {
  segments: 72,
  scale: [1, 1, 1],
  offset: [0, 0, -0.6],
  rings: [
    [0.0, 1.6, 5.6, 1.0, 0, 0, 0, 0],   // đáy cằm
    [0.8, 2.6, 5.9, 2.4, 0, 0, 0, 0],   // cằm
    [2.0, 3.6, 5.2, 4.6, 0, 0, 0, 0],   // dưới hàm
    [3.6, 5.0, 5.0, 6.4, 0, 0.0, 0, 0], // góc hàm
    [4.4, 5.3, 5.4, 7.2, 0.6, 1.0, 0, 0],   // dưới mũi, má
    [5.4, 5.6, 5.7, 7.8, 1.6, 2.0, 0, 0],   // đầu mũi
    [6.6, 5.9, 6.2, 8.2, 2.6, 2.6, 0, 0],   // cánh mũi, gò má
    [7.8, 6.1, 6.7, 8.5, 2.8, 2.8, 0.2, 0], // sống mũi
    [9.0, 6.2, 7.0, 8.8, 2.0, 2.6, 0.9, 0], // hốc mắt
    [10.4, 6.3, 7.3, 9.0, 1.0, 1.8, 1.1, 0.4], // ngang mắt
    [11.8, 6.4, 7.6, 9.1, 0.3, 0.8, 0.5, 0.8],
    [13.0, 6.4, 7.8, 9.2, 0, 0, 0.2, 0.9],  // gờ mày
    [15.5, 6.4, 7.3, 9.4, 0, 0, 0, 0],      // trán
    [18.0, 5.9, 6.4, 9.2, 0, 0, 0, 0],
    [20.5, 4.8, 5.0, 8.2, 0, 0, 0, 0],
    [22.3, 3.2, 3.2, 6.0, 0, 0, 0, 0],
    [23.4, 1.2, 1.4, 2.8, 0, 0, 0, 0],      // đỉnh sọ
  ],
};

const bump = (x, mid, width) => Math.exp(-(((x - mid) / width) ** 2));

/** Điểm trên vòng: góc 0 là chính diện, đi về phía +x (bên phải của đầu). */
function ringPoint(ring, theta) {
  const [y, w, f, r, nose, ear, eye, brow] = ring, c = Math.cos(theta), s = Math.sin(theta), a = Math.abs(theta > Math.PI ? 2 * Math.PI - theta : theta);
  let x = w * s, z = (c >= 0 ? f : r) * c;
  z += nose * bump(a, 0, 0.24) - eye * bump(a, 0.55, 0.22) + brow * bump(a, 0.25, 0.7) * (c > 0 ? 1 : 0);
  x += Math.sign(s || 1) * ear * bump(a, 1.7, 0.32);
  return [x, y, z];
}

/** Điểm trên mặt lưới ở vòng thứ k (có thể lẻ) và góc theta, đã nhân tỉ lệ và dời gốc. */
export function surfacePoint(config, k, theta) {
  const rings = config.rings ?? SKULL.rings, scale = config.scale ?? SKULL.scale, offset = config.offset ?? SKULL.offset;
  const k0 = Math.max(0, Math.min(rings.length - 2, Math.floor(k))), f = k - k0;
  const p = ringPoint(rings[k0], theta), q = ringPoint(rings[k0 + 1], theta);
  return [0, 1, 2].map(i => (p[i] + (q[i] - p[i]) * f) * scale[i] + offset[i]);
}

/** Dựng lưới: { positions, normals, uvs, triangles, edges } (mảng phẳng). Mỗi vòng có segments + 1 đỉnh, đỉnh cuối trùng đỉnh đầu nhưng u = 1 để tấm UV khép kín. */
/** Chia nhỏ khoảng giữa các vòng bằng nội suy Catmull-Rom để mặt cong mượt hơn (n lần chia mỗi khoảng). */
export function refineRings(rings, n) {
  if (!n || n < 1) return rings;
  const out = [], at = i => rings[Math.max(0, Math.min(rings.length - 1, i))];
  for (let i = 0; i < rings.length - 1; i++) {
    out.push(rings[i]);
    for (let j = 1; j <= n; j++) {
      const t = j / (n + 1), t2 = t * t, t3 = t2 * t;
      out.push(rings[i].map((_, k) => 0.5 * (2 * at(i)[k] + (-at(i - 1)[k] + at(i + 1)[k]) * t + (2 * at(i - 1)[k] - 5 * at(i)[k] + 4 * at(i + 1)[k] - at(i + 2)[k]) * t2 + (-at(i - 1)[k] + 3 * at(i)[k] - 3 * at(i + 1)[k] + at(i + 2)[k]) * t3)));
    }
  }
  out.push(rings[rings.length - 1]);
  return out;
}

/** Lắp lưới từ một lưới điểm: rows hàng, mỗi hàng S + 1 điểm (điểm cuối trùng điểm đầu nhưng u = 1). Thêm hai điểm nắp đáy và đỉnh, tính pháp tuyến, cạnh khung dây. */
export function gridMesh(positions, uvs, rows, S, lineEvery = 4) {
  const W = S + 1, first = positions.length / 3, last = first + 1;
  const mean = k => { const out = [0, 0, 0]; for (let s = 0; s < S; s++) for (let i = 0; i < 3; i++) out[i] += positions[(k * W + s) * 3 + i] / S; return out; };
  positions.push(...mean(0), ...mean(rows - 1));
  uvs.push(0.5, 0, 0.5, 1);
  const triangles = [], edges = [], top = (rows - 1) * W;
  for (let k = 0; k < rows - 1; k++) {
    for (let s = 0; s < S; s++) {
      const a = k * W + s, b = a + 1, c = a + W, d = b + W;
      triangles.push(a, b, c, b, d, c);
      edges.push(a, b);
      if (s % lineEvery === 0) edges.push(a, c);
    }
  }
  for (let s = 0; s < S; s++) {
    triangles.push(first, s + 1, s, last, top + s, top + s + 1);
    edges.push(top + s, top + s + 1);
  }
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = [triangles[i], triangles[i + 1], triangles[i + 2]].map(v => v * 3);
    const u = [0, 1, 2].map(j => positions[b + j] - positions[a + j]), v = [0, 1, 2].map(j => positions[c + j] - positions[a + j]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const o of [a, b, c]) for (let j = 0; j < 3; j++) normals[o + j] += n[j];
  }
  for (let k = 0; k < rows; k++) { // đường nối của tấm UV: hai đỉnh trùng nhau dùng chung pháp tuyến
    const p = (k * W) * 3, q = (k * W + S) * 3;
    for (let j = 0; j < 3; j++) normals[p + j] = normals[q + j] = normals[p + j] + normals[q + j];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let j = 0; j < 3; j++) normals[i + j] /= n;
  }
  return { positions, normals, uvs, triangles, edges };
}

/** Dựng lưới từ các vòng cắt: { positions, normals, uvs, triangles, edges } (mảng phẳng). */
export function buildSkull(config = {}) {
  const rings = refineRings(config.rings ?? SKULL.rings, config.refine ?? 0), S = config.segments ?? SKULL.segments, W = S + 1;
  const positions = [], uvs = [];
  rings.forEach((_, k) => {
    for (let s = 0; s <= S; s++) {
      positions.push(...surfacePoint({ ...config, rings }, k, 2 * Math.PI * (s % S) / S));
      uvs.push(s / S, k / (rings.length - 1));
    }
  });
  return gridMesh(positions, uvs, rings.length, S, config.lineEvery ?? 4);
}

/** Chế độ hiện khung sọ do trình duyệt đặt mỗi nhịp theo view.skull: off | wire | solid | both. */
export const skullView = { mode: 'off' };

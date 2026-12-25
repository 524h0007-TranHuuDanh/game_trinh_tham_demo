/**
 * Đầu dựng từ một lưới có sẵn (tệp OBJ trong data/heads) nắn theo mốc trên tranh của nhân vật.
 * Hồ sơ khai báo headMesh.skull = {
 *   model: 'nguoi.obj',
 *   landmarks: { 'đầu mũi': { from: [x, y, z] trên lưới gốc, to: [x, y, z] trên đầu nhân vật }, ... },
 *   cut: { y, slope },   // bỏ phần cổ: giữ mặt có y > y0 + slope * z
 *   subdivide: 1,        // số lần chia mịn (Loop)
 * }
 * Hệ trục như đầu tranh: cm, gốc ở đáy cằm, x sang bên, y lên, z ra trước. Mốc có x khác 0 tự đối xứng sang bên kia.
 */

/** Đọc OBJ: đỉnh, toạ độ UV và tam giác (mỗi góc là cặp [đỉnh, uv]). */
export function parseObj(text) {
  const points = [], uvs = [], faces = [];
  for (const line of text.split(/\r?\n/)) {
    const [kind, ...rest] = line.trim().split(/\s+/);
    if (kind === 'v') points.push(rest.slice(0, 3).map(Number));
    else if (kind === 'vt') uvs.push(rest.slice(0, 2).map(Number));
    else if (kind === 'f') {
      const corners = rest.map(c => c.split('/').map(n => Number(n) - 1));
      for (let i = 2; i < corners.length; i++) faces.push([corners[0], corners[i - 1], corners[i]].map(([p, t]) => [p, t ?? 0]));
    }
  }
  if (!uvs.length) uvs.push([0, 0]);
  return { points, uvs, faces };
}

/** Phép nắn mượt đưa đúng mỗi điểm from tới to: phần affine cộng tổng các nhân |r| (spline song điều hoà trong không gian). */
export function warpThrough(pairs) {
  const n = pairs.length, size = n + 4, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const rows = Array.from({ length: size }, () => new Float64Array(size + 3));
  pairs.forEach(({ from, to }, i) => {
    pairs.forEach((other, j) => { rows[i][j] = dist(from, other.from); });
    [1, ...from].forEach((v, k) => { rows[i][n + k] = rows[n + k][i] = v; });
    to.forEach((v, k) => { rows[i][size + k] = v; });
  });
  for (let c = 0; c < size; c++) { // khử Gauss–Jordan, chọn trụ lớn nhất
    let best = c;
    for (let r = c + 1; r < size; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[best][c])) best = r;
    [rows[c], rows[best]] = [rows[best], rows[c]];
    if (Math.abs(rows[c][c]) < 1e-9) throw new Error('Các mốc đầu trùng nhau hoặc nằm trên một mặt phẳng');
    for (let r = 0; r < size; r++) {
      const f = r === c ? 0 : rows[r][c] / rows[c][c];
      if (f) for (let k = c; k < size + 3; k++) rows[r][k] -= f * rows[c][k];
    }
  }
  const weight = rows.map((row, i) => [0, 1, 2].map(k => row[size + k] / row[i]));
  return p => {
    const out = [0, 1, 2].map(k => weight[n][k] + weight[n + 1][k] * p[0] + weight[n + 2][k] * p[1] + weight[n + 3][k] * p[2]);
    pairs.forEach(({ from }, i) => { const r = dist(p, from); for (let k = 0; k < 3; k++) out[k] += weight[i][k] * r; });
    return out;
  };
}

/** Bung mốc sang hai bên. */
const mirrored = landmarks => Object.values(landmarks).flatMap(({ from, to }) => {
  const flip = ([x, y, z]) => [-x, y, z];
  return from[0] === 0 ? [{ from, to }] : [{ from, to }, { from: flip(from), to: flip(to) }];
});

/** Một lần chia mịn Loop: mỗi tam giác thành bốn, đỉnh cũ được kéo về trung bình hàng xóm; mép hở giữ hình mép. */
function subdivide({ points, uvs, faces }) {
  const edges = new Map(), key = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, nextUvs = uvs.slice(), uvMid = new Map();
  for (const f of faces) for (let i = 0; i < 3; i++) {
    const a = f[i][0], b = f[(i + 1) % 3][0], k = key(a, b);
    if (!edges.has(k)) edges.set(k, { a, b, across: [], id: 0 });
    edges.get(k).across.push(f[(i + 2) % 3][0]);
  }
  const around = points.map(() => []), rim = points.map(() => []), next = [];
  for (const e of edges.values()) {
    around[e.a].push(e.b); around[e.b].push(e.a);
    if (e.across.length !== 2) { rim[e.a].push(e.b); rim[e.b].push(e.a); }
  }
  const blend = (p, own, list, each) => [0, 1, 2].map(k => p[k] * own + list.reduce((s, i) => s + points[i][k] * each, 0));
  points.forEach((p, i) => {
    const n = around[i].length;
    if (rim[i].length === 2) next.push(blend(p, 0.75, rim[i], 0.125));
    else if (rim[i].length || n < 3) next.push(p.slice());
    else { const beta = n === 3 ? 3 / 16 : 3 / (8 * n); next.push(blend(p, 1 - n * beta, around[i], beta)); }
  });
  for (const e of edges.values()) {
    const a = points[e.a], b = points[e.b], inner = e.across.length === 2, c = points[e.across[0]], d = points[e.across[1]];
    e.id = next.length;
    next.push([0, 1, 2].map(k => inner ? (a[k] + b[k]) * 0.375 + (c[k] + d[k]) * 0.125 : (a[k] + b[k]) / 2));
  }
  const middle = (a, b) => {
    const k = key(a[1], b[1]);
    if (!uvMid.has(k)) { uvMid.set(k, nextUvs.length); nextUvs.push([0, 1].map(i => (uvs[a[1]][i] + uvs[b[1]][i]) / 2)); }
    return [edges.get(key(a[0], b[0])).id, uvMid.get(k)];
  };
  const split = faces.flatMap(([a, b, c]) => { const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
  return { points: next, uvs: nextUvs, faces: split };
}

/** Pháp tuyến trơn theo đỉnh, trọng số diện tích. */
function vertexNormals(points, faces) {
  const normals = points.map(() => [0, 0, 0]);
  for (const f of faces) {
    const [a, b, c] = f.map(([p]) => points[p]), u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const [p] of f) for (let k = 0; k < 3; k++) normals[p][k] += n[k];
  }
  return normals.map(n => { const size = Math.hypot(...n) || 1; return n.map(v => v / size); });
}

/** Phép nắn theo mốc của một nhân vật (điểm trên lưới gốc -> điểm trên mặt đã nắn); chưa đủ mốc thì null. */
export function landmarkWarp(landmarks) {
  const pairs = mirrored(landmarks ?? {});
  return pairs.length >= 4 ? warpThrough(pairs) : null;
}

/** Lưới đầu hoàn chỉnh từ nội dung OBJ và hồ sơ: { positions, normals, uvs, triangles, edges } (mảng phẳng như skull.js). */
export function buildHeadModel(text, config = {}) {
  let model = parseObj(text);
  const warp = landmarkWarp(config.landmarks);
  if (warp) model.points = model.points.map(warp);
  for (let i = 0; i < (config.subdivide ?? 0); i++) model = subdivide(model);
  const normal = vertexNormals(model.points, model.faces), { y = -Infinity, slope = 0 } = config.cut ?? {};
  const kept = model.faces.filter(f => f.some(([p]) => model.points[p][1] > y + slope * model.points[p][2]));
  const positions = [], normals = [], uvs = [], triangles = [], edges = [], index = new Map();
  for (const face of kept) {
    const ids = face.map(([p, t]) => {
      const k = p + '/' + t;
      if (!index.has(k)) { index.set(k, positions.length / 3); positions.push(...model.points[p]); normals.push(...normal[p]); uvs.push(...model.uvs[t]); }
      return index.get(k);
    });
    triangles.push(...ids);
    for (let i = 0; i < 3; i++) if (face[i][0] < face[(i + 1) % 3][0]) edges.push(ids[i], ids[(i + 1) % 3]);
  }
  plugMouth(config.landmarks, positions, normals, uvs, triangles);
  return { positions, normals, uvs, triangles, edges };
}

/** Miếng lót ngay sau môi: khe môi của lưới không nhìn xuyên ra sau đầu, tranh vẫn in liền qua khe. */
function plugMouth(landmarks, positions, normals, uvs, triangles) {
  const [corner, upper, lower] = ['khoé miệng', 'môi trên', 'môi dưới'].map(name => landmarks?.[name]?.to);
  if (!corner || !upper || !lower) return;
  const first = positions.length / 3, x = corner[0] * 1.3, z = corner[2] - 0.35;
  for (const [px, py] of [[-x, lower[1]], [x, lower[1]], [x, upper[1]], [-x, upper[1]]]) {
    positions.push(px, py, z);
    normals.push(0, 0, 1);
    uvs.push(0, 0);
  }
  triangles.push(first, first + 1, first + 2, first, first + 2, first + 3);
}

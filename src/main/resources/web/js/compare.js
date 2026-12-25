/* So góc: ghép tranh gốc cạnh mô hình ở các góc có tranh (0, 45, 90, 135, 180), thêm hàng chồng viền tranh lên mô hình.
   Mỗi góc chỉ dùng lệnh có sẵn (hero.character, actor.turn, view.focus, view.plain); ảnh lưu ở data/sprites/so_goc/<mã>.png.
   Căn: cùng tỉ lệ cm; đặt đỉnh đầu trùng nhau rồi dịch tranh tới chỗ màu khớp mô hình nhất (mặt, tóc), nên lệch còn thấy là lệch hình thật. */
const CELL = 420, SPAN = 40 /* cm trong một ô */, FOV = 10 * Math.PI / 180, DISTANCE = 4, HEAD = 14 /* cm trên cùng dùng để căn ngang */, MARGIN = 3 /* cm chừa trên đỉnh đầu */;
const wait = ms => new Promise(done => setTimeout(done, ms));
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/* Đỉnh và tâm ngang phần trên của hình (điểm nào inside trả về đúng). */
function crown(canvas, inside, band) {
  const { width: w, height: h } = canvas, p = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let top = -1, left = w, right = 0;
  for (let y = 0; y < h && (top < 0 || y < top + band); y++) for (let x = 0; x < w; x++) {
    if (!inside(p, (y * w + x) * 4)) continue;
    if (top < 0) top = y;
    left = Math.min(left, x); right = Math.max(right, x);
  }
  return top < 0 ? null : { x: (left + right) / 2, y: top };
}

/* Dịch tranh quanh chỗ đặt ban đầu, lấy độ lệch màu nhỏ nhất giữa các điểm của tranh và mô hình bên dưới (dò thưa rồi dò kỹ). */
function settle(flat, model, start, reach) {
  const a = flat.getContext('2d').getImageData(0, 0, flat.width, flat.height).data, m = model.getContext('2d').getImageData(0, 0, model.width, model.height).data;
  const cost = (dx, dy) => {
    let sum = 0, count = 0;
    for (let y = 0; y < flat.height; y += 3) for (let x = 0; x < flat.width; x += 3) {
      const k = (y * flat.width + x) * 4, u = x + dx, v = y + dy;
      if (a[k + 3] < 200) continue;
      const j = (v * model.width + u) * 4, out = u < 0 || v < 0 || u >= model.width || v >= model.height;
      sum += out ? 200 : Math.abs(a[k] - m[j]) + Math.abs(a[k + 1] - m[j + 1]) + Math.abs(a[k + 2] - m[j + 2]);
      count++;
    }
    return sum / count;
  };
  let best = { x: Math.round(start.x), y: Math.round(start.y) }, low = cost(best.x, best.y);
  for (const [range, step] of [[reach, 4], [4, 1]]) {
    const from = { ...best };
    for (let dy = -range; dy <= range; dy += step) for (let dx = -range; dx <= range; dx += step) {
      const c = cost(from.x + dx, from.y + dy);
      if (c < low) { low = c; best = { x: from.x + dx, y: from.y + dy }; }
    }
  }
  return best;
}

/* Viền ngoài và các nét trong (chỗ sáng tối đổi gắt: hàm, mắt, mép tóc) của tranh, tô màu nổi để chồng lên mô hình. */
function outline(art) {
  const { width: w, height: h } = art, from = art.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvasOf(w, h), g = out.getContext('2d'), to = g.createImageData(w, h);
  const solid = (x, y) => from[(y * w + x) * 4 + 3] > 128;
  const light = (x, y) => { const k = (y * w + x) * 4; return from[k] * .3 + from[k + 1] * .6 + from[k + 2] * .1; };
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    if (!solid(x, y)) continue;
    const edge = !(solid(x - 2, y) && solid(x + 2, y) && solid(x, y - 2) && solid(x, y + 2));
    const line = !edge && light(x, y) < 110 && Math.max(light(x - 2, y), light(x + 2, y), light(x, y - 2), light(x, y + 2)) - light(x, y) > 70;
    if (edge || line) to.data.set([0, 230, 255, edge ? 255 : 190], (y * w + x) * 4);
  }
  g.putImageData(to, 0, 0);
  return out;
}

export async function compareAngles(app, id) {
  const run = line => app.run(line, true);
  const before = (await run('hero.character')).message; // mã vai đang giao, để trả lại
  const mode = app.mode, camera = { ...app.camera.studio }, focus = app.frame?.viewer?.focus ?? 92, plain = !!app.frame?.viewer?.plain;
  const set = await run(`hero.character ${id}`);
  if (!set.ok) throw new Error(set.message);
  try {
    app.setMode('ACTOR');
    await run('view.plain on');
    await run('view.focus 165');
    for (let i = 0; i < 100 && !app.human?.painter?.head.turn; i++) await wait(200);
    await wait(3000);
    const head = app.human.painter.head, views = head.turn?.map(v => v.full); // full: tranh còn tóc
    if (!views) throw new Error(`${id} chưa có tranh đầu (headTurn)`);
    const scale = head.config.scale ?? 1, perCm = CELL / SPAN;
    const angles = [0, 45, 90, 135, 180].map(yaw => views.find(v => !v.when && Math.abs(v.yaw) === yaw)).filter(Boolean);
    const sheet = canvasOf(CELL * angles.length, CELL * 3), g = sheet.getContext('2d');
    g.fillStyle = '#a3a3a8';
    g.fillRect(0, 0, sheet.width, sheet.height);
    for (const [i, view] of angles.entries()) {
      const yaw = view.yaw; // dấu theo tranh: tranh quay bên nào thì mô hình quay bên đó
      await run(`actor.turn ${yaw}`);
      Object.assign(app.camera.studio, { yaw: 0, pitch: 0, distance: DISTANCE, fov: FOV });
      await wait(3500);
      const shot = await new Promise(done => { app.grab = source => {
        const copy = canvasOf(source.width, source.height);
        copy.getContext('2d').drawImage(source, 0, 0);
        done(copy);
      }; });
      // mô hình: cắt một ô giữa màn hình, đỉnh đầu cách mép trên MARGIN, đưa về cùng số điểm ảnh mỗi cm
      const screen = shot.height / (2 * DISTANCE * Math.tan(FOV / 2) * 100), side = Math.round(SPAN * screen), left = Math.round((shot.width - side) / 2);
      const bg = (p, j) => Math.abs(p[j] - 163) + Math.abs(p[j + 1] - 163) + Math.abs(p[j + 2] - 168) <= 30;
      const strip = canvasOf(side, shot.height);
      strip.getContext('2d').drawImage(shot, -left, 0);
      const found = crown(strip, (p, j) => !bg(p, j), 1);
      if (!found || found.y === 0) throw new Error(`Góc ${yaw}°: đầu không nằm trọn trong màn hình, chỉnh view.focus`);
      const model = canvasOf(CELL, CELL), m = model.getContext('2d');
      m.fillStyle = 'rgb(163,163,168)';
      m.fillRect(0, 0, CELL, CELL);
      m.drawImage(shot, left, found.y - MARGIN * screen, side, side, 0, 0, CELL, CELL);
      const k = view.place.cm * scale * perCm, art = canvasOf(CELL, CELL), a = art.getContext('2d');
      const flat = canvasOf(Math.round(view.width * k), Math.round(view.height * k));
      flat.getContext('2d').drawImage(view.open, 0, 0, flat.width, flat.height);
      const paint = crown(flat, (p, j) => p[j + 3] > 128, HEAD * perCm), solid = crown(model, (p, j) => !bg(p, j), HEAD * perCm);
      const at = settle(flat, model, { x: solid.x - paint.x, y: solid.y - paint.y }, Math.round(5 * perCm));
      a.drawImage(flat, at.x, at.y);
      g.drawImage(art, i * CELL, 0);
      g.drawImage(model, i * CELL, CELL);
      g.drawImage(model, i * CELL, CELL * 2);
      g.drawImage(outline(art), i * CELL, CELL * 2);
      g.fillStyle = '#111';
      g.font = '16px sans-serif';
      g.fillText(`${yaw}°`, i * CELL + 8, 20);
    }
    g.fillStyle = '#111';
    ['tranh', 'mô hình', 'viền tranh chồng lên'].forEach((text, row) => g.fillText(text, 8, row * CELL + CELL - 10));
    const path = `so_goc/${id}.png`;
    const saved = await fetch('/api/sprite/' + path, { method: 'POST', body: await new Promise(done => sheet.toBlob(done, 'image/png')) });
    if (!saved.ok) throw new Error('Không lưu được ảnh');
    return path;
  } finally {
    await run('actor.turn 0');
    Object.assign(app.camera.studio, camera);
    if (!camera.fov) delete app.camera.studio.fov;
    await run(`view.focus ${focus}`);
    await run(`view.plain ${plain ? 'on' : 'off'}`);
    await run(`hero.character ${before || 'none'}`);
    app.setMode(mode);
  }
}

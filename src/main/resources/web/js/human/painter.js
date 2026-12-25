import * as shader from './shaders.js';
import { BONES, PAPER } from './shaders.js';
import { GlKit, colour } from './gl_kit.js';
import { HeldThings } from './held.js';
import { HeadPainter } from './head_painter.js';
import { mienOf } from './head_art.js';
import { activePulls, compileMuscles, lashLine } from './face_muscles.js';

/* Vẽ diễn viên ra một tấm ảnh trong suốt:
   lượt 1: lưới da (cơ mặt kéo ngay trên lưới), áo, váy, rồi đầu tranh và tóc -> màu + mã vùng, pháp tuyến + độ sâu;
   lượt 2: tô màu kèm nét viền.
   Cảnh chỉ việc dán tấm ảnh này như mọi mảnh giấy khác. */

const SKIN = 1;
/* Các nấc cỡ tấm vẽ diễn viên, so với PAPER. */
const DETAILS = [0.35, 0.42, 0.5, 0.6, 0.7, 0.85, 1];
const MAX_ZOOM = 9;
/* gl -> người đang mặc đồ trên shader thân dùng chung, xem HumanPainter.wear */
const wearers = new WeakMap();

/** Tư thế với riêng cái đầu xoay thêm một góc (radian) quanh trục đứng. */
const turnHead = (pose, angle) => {
  const [x, y, z, w] = pose.headQuat, s = Math.sin(angle / 2), c = Math.cos(angle / 2);
  return { ...pose, headQuat: [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y] };
};

export class HumanPainter {
  /** detail: cỡ tấm vẽ lúc đầu; người trong đám đông bắt đầu nhỏ cho nhẹ bộ nhớ, tới gần thì tự lớn. */
  constructor(gl, detail = 1) {
    this.gl = gl;
    this.detail = detail;
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    this.offAxis = [0, 0, 1, 0]; // xem uXa trong shaders.js
    this.window = [0, 0, 1]; // phần của người mà tấm vẽ đang ôm, xem setWindow
    this.kit = new GlKit(gl);
    this.body = this.kit.program(shader.BODY_VS, shader.BODY_FS);
    this.ink = this.kit.program(shader.FULL_VS, shader.INK_FS);
    this.head = new HeadPainter(this.kit);
    this.things = new HeldThings(this.kit);
    this.held = {}; // { right, left }: hồ sơ món đang cầm mỗi tay
    this.empty = gl.createVertexArray();
    this.parts = [];
    this.muscles = [];
    this.createTargets();
  }

  /** Mức co cơ mặt lúc này (thứ tự MIEN), dùng chung cho lưới mặt và tranh đầu. */
  get mien() { return this.head.mien; }
  set mien(value) { this.head.mien = value; }

  /** Đã có gì để vẽ đầu chưa: tranh, đầu liền thân, hoặc lưới sọ. */
  get headReady() { return !!this.head.turn || this.whole || !!this.head.skull; }

  createTargets() {
    const gl = this.gl, w = Math.round(PAPER.w * this.detail), h = Math.round(PAPER.h * this.detail);
    gl.activeTexture(gl.TEXTURE4); // không đụng các ô ảnh của cảnh
    this.colors = this.kit.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
    this.normals = this.kit.texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST);
    this.output = this.kit.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const depth = this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
    this.gBuffer = this.kit.framebuffer([this.colors, this.normals], depth);
    this.outBuffer = this.kit.framebuffer([this.output]);
    this.size = { w, h };
    this.anchored = 0; // 1 là đang tì, bám vào đồ vật: thân phải thẳng hàng với nó nên chỉ đầu xoay theo góc tranh
    this.follow = 0; // thân đang xoay theo góc tranh tới đâu (radian)
    this.floor = 0; // sin góc chúc của máy trừ sin góc đang vẽ, xem human.js
  }

  /** Người này không còn dùng nữa: trả bộ nhớ đồ hoạ. */
  dispose() {
    const gl = this.gl;
    for (const part of this.parts) { gl.deleteVertexArray(part.vao); part.buffers.forEach(b => gl.deleteBuffer(b)); }
    this.parts = [];
    [this.colors, this.normals, this.output].forEach(t => gl.deleteTexture(t));
    gl.deleteRenderbuffer(this.depth);
    gl.deleteFramebuffer(this.gBuffer);
    gl.deleteFramebuffer(this.outBuffer);
    this.head.setTurn(null);
    this.head.setHair(null);
    this.head.setGear(null);
    this.kit.freeMesh(this.head.skull);
    this.head.skullToken = null;
    if (wearers.get(gl) === this) wearers.delete(gl);
  }

  /**
   * Cỡ tấm vẽ theo độ lớn nhân vật trên màn hình: need là số điểm ảnh cần cho mỗi điểm của tấm đầy đủ.
   * Vẽ 2048×2432 cho một người cao vài trăm điểm là phí gần hết công của card đồ hoạ.
   */
  setDetail(need) {
    const next = DETAILS.find(d => d >= need) ?? 1;
    // hạ cỡ chỉ khi đã nhỏ hẳn, khỏi cấp lại bộ đệm liên tục lúc đứng ở ranh giới
    if (next === this.detail || (next < this.detail && need > next * 0.9)) return;
    this.detail = next;
    const gl = this.gl, w = Math.round(PAPER.w * next), h = Math.round(PAPER.h * next);
    this.size = { w, h };
    gl.activeTexture(gl.TEXTURE4);
    for (const [texture, internal, type] of [[this.colors, gl.RGBA8, gl.UNSIGNED_BYTE], [this.normals, gl.RGBA16F, gl.HALF_FLOAT], [this.output, gl.RGBA8, gl.UNSIGNED_BYTE]]) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
  }

  /**
   * Quay cận thì tấm vẽ chỉ ôm phần người trong khung hình, nên mặt được trọn số điểm ảnh thay vì vài trăm điểm của cả tấm.
   * view: {tâm x, tâm y, nửa ngang, nửa dọc} tính bằng phần nửa tấm (-1..1); null là cả người.
   */
  setWindow(view) {
    this.seen = view;
    const zoom = view ? Math.min(MAX_ZOOM, 1 / Math.max(view[2], view[3])) : 1;
    if (zoom < 1.15) this.window = [0, 0, 1];
    else {
      const room = 1 - 1 / zoom, inside = v => Math.max(-room, Math.min(room, v));
      this.window = [inside(view[0]), inside(view[1]), zoom];
    }
  }

  /** Ô điểm ảnh của tấm vẽ lọt vào khung hình {x, y, rộng, cao}; ngoài ô thì khỏi tô. null là cả tấm, rộng hoặc cao bằng 0 là người này không có trong khung. */
  get slot() {
    if (!this.seen) return null;
    const [x, y, zoom] = this.window, { w, h } = this.size;
    const span = (at, half, middle, size) => [-1, 1].map(s => Math.round(Math.max(0, Math.min(1, ((at + s * half * 1.04 - middle) * zoom + 1) / 2)) * size));
    const [left, right] = span(this.seen[0], this.seen[2], x, w), [low, high] = span(this.seen[1], this.seen[3], y, h);
    return [left, low, right - left, high - low];
  }

  /** Phần tấm đang vẽ nằm đâu trong tấm cả người: {trái, dưới, rộng, cao} từ 0 tới 1. */
  get box() {
    const [x, y, zoom] = this.window;
    return [(x - 1 / zoom + 1) / 2, (y - 1 / zoom + 1) / 2, 1 / zoom, 1 / zoom];
  }

  /** Độ mịn thật của nét vẽ so với tấm cả người. */
  get fineness() { return this.detail * this.window[2]; }

  /** Máy vừa cắt sang góc khác, xem HeadPainter.cut. */
  cut() {
    this.rush = true;
    this.head.cut();
  }

  /** sheet: hồ sơ nhân vật; model: ArrayBuffer từ /api/human/model. */
  setModel(sheet, model) {
    const gl = this.gl;
    for (const part of this.parts) {
      gl.deleteVertexArray(part.vao);
      part.buffers.forEach(b => gl.deleteBuffer(b));
    }
    this.parts = [];
    let at = 0;
    const take = (Type, count) => {
      const out = new Type(model, at, count);
      at += count * Type.BYTES_PER_ELEMENT;
      return out;
    };
    const [garments] = take(Int32Array, 1);
    for (let g = 0; g < garments; g++) {
      const [material, vertices, indices, flags, rows, columns] = take(Int32Array, 6);
      const part = { material, cloth: !!(flags & 1), skinned: !!(flags & 4), rows, columns, vertices, count: indices, vao: gl.createVertexArray(), buffers: [] };
      gl.bindVertexArray(part.vao);
      const attribute = (location, data, size, type = gl.FLOAT, usage = gl.STATIC_DRAW) => {
        const buffer = gl.createBuffer();
        part.buffers.push(buffer);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, type, false, 0, 0);
        return buffer;
      };
      const usage = part.cloth ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
      part.positions = attribute(0, take(Float32Array, vertices * 3), 3, gl.FLOAT, usage);
      part.normals = attribute(1, take(Float32Array, vertices * 3), 3, gl.FLOAT, usage);
      part.face = material === SKIN && !!(flags & 2) && !(flags & 8);
      part.fine = !!(flags & 8);
      if (flags & 2) attribute(2, take(Float32Array, vertices * 2), 2);
      if (flags & 4) {
        attribute(3, take(Uint8Array, vertices * 4), 4, gl.UNSIGNED_BYTE);
        attribute(4, take(Float32Array, vertices * 4), 4);
        attribute(5, take(Float32Array, vertices * 3), 3);
      }
      part.buffers.push(gl.createBuffer());
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.buffers.at(-1));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, take(Uint32Array, indices), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.parts.push(part);
    }
    this.head.setSheet(sheet);
    this.measures = sheet.body;
    this.muscles = compileMuscles(sheet);
    this.iris = sheet.face?.iris;
    this.lash = lashLine(sheet);
    /* thân đã liền cả đầu (body.upper) thì không vẽ lưới đầu rời */
    this.whole = !!sheet.body.upper && !sheet.headTurn;
    this.sheet = sheet;
    wearers.delete(gl);
  }

  /** Màu da, quần áo, số đo của người này. Khải và Linh dùng chung một shader nên đổi người vẽ là phải mặc lại. */
  wear() {
    const gl = this.gl;
    if (wearers.get(gl) === this) return;
    wearers.set(gl, this);
    const sheet = this.sheet, c = sheet.colors, u = this.body.u;
    gl.useProgram(this.body.p);
    gl.uniform1i(u.uAnh, 6);
    for (const [name, key] of [['uDa', 'skin'], ['uDaToi', 'skinShade'], ['uHong', 'blush'], ['uAo', 'cloth'], ['uAoToi', 'clothShade'], ['uVien', 'trim'], ['uGiay', 'shoe']]) {
      gl.uniform3fv(u[name], colour(c[key]));
    }
    gl.uniform3fv(u.uVai, sheet.body.shoulder);
    const wear = sheet.wear || {};
    gl.uniform2f(u.uSleeve, wear.sleeve ?? 13.5, wear.sleeveUneven ?? 0);
    const tail = wear.shirtTail; // số mặc định như ShirtTail.java
    gl.uniform4f(u.uGau, tail ? tail.hem ?? 84 : 0, tail?.side ?? 5, tail?.drop ?? 1.5, tail?.slant ?? 0);
    gl.uniform4f(u.uGau2, tail?.notch ?? 3, 0, 0, 0);
    for (const [name, key] of [['uQuan', 'trousers'], ['uQuanToi', 'trousersShade'], ['uSoMi', 'shirt'], ['uCaVat', 'tie'], ['uKhoac', 'coat'], ['uKhoacToi', 'coatShade'], ['uCuc', 'button']]) {
      gl.uniform3fv(u[name], colour(c[key] || '#888888'));
    }
    const jeans = wear.jeans, ankle = 91 - (sheet.body.legUpper ?? 41) - (sheet.body.legLower ?? 41); // số mặc định như Jeans.java
    gl.uniform4f(u.uJean, jeans ? 1 : 0, ankle - 8.8, jeans?.hem ?? 1.2, jeans?.lift ?? 5);
    gl.uniform3fv(u.uPhai, colour(c.denimFade || c.trousers || '#888888'));
    gl.uniform3fv(u.uChi, colour(c.denimThread || '#b08a58'));
    gl.uniform1i(u.uSeam, wear.seams ? 1 : 0);
    gl.uniform1f(u.uWaist, wear.waist ?? 95.6);
    gl.uniform1f(u.uSock, wear.sock ?? -9);
    gl.uniform4f(u.uThun, ...colour(c.tee || '#2b272e'), wear.tee ?? 0);
    gl.uniform1f(u.uNepDam, wear.creases ?? 1);
    gl.uniform2f(u.uKhoiAo, wear.formShade ?? 0.35, wear.aoDai?.waist ?? -999);
    this.setFolds(u, wear);
    gl.uniform4fv(u.uMay, sheet.face?.brow ?? [0, 0, 0, 0]);
    gl.uniform1i(u.uBare, wear.bare ? 1 : 0);
    gl.uniform1i(u.uChanTran, wear.barefoot ? 1 : 0);
    gl.uniform3f(u.uKhop, sheet.body.armUpper ?? 27, (sheet.body.armUpper ?? 27) + (sheet.body.armLower ?? 27), 91 - (sheet.body.legUpper ?? 41));
    gl.uniform1i(u.uWhole, this.whole ? 1 : 0);
    gl.uniform1f(u.uAnkle, ankle);
    gl.uniform3f(u.uTrimOn, ...[wear.buttons, wear.pocket, wear.badge].map(on => on === false ? 0 : 1));
  }

  /**
   * Nếp của bộ đồ: mảng bóng (folds), nét nhăn (lines), chỉ may (stitches).
   * Mỗi nhóm là danh sách [x gốc, y gốc, x ngọn, y ngọn, bề rộng, bên] tính bằng cm; bên -1 hoặc 1 là chỉ một phía người, bỏ trống là cả hai.
   */
  setFolds(u, wear) {
    const list = [wear.folds, wear.lines, wear.stitches].flatMap((kind, k) => ['body', 'back', 'arm', 'legs', 'tail'].flatMap((group, id) =>
      (kind?.[group] || []).filter(line => line.length >= 5).map(([ax, ay, bx, by, wide, side = 0]) => [ax, ay, bx, by, wide, k * 10 + id, side]))).slice(0, 64);
    this.gl.uniform1i(u.uNepSo, list.length);
    if (!list.length) return;
    this.gl.uniform4fv(u.uNep, new Float32Array(list.flatMap(f => f.slice(0, 4))));
    this.gl.uniform3fv(u.uNepRong, new Float32Array(list.flatMap(f => f.slice(4, 7))));
  }

  /** pose: tư thế một nhịp; cameraYaw, pitch tính bằng radian. */
  draw(pose, cameraYaw, pitch) {
    const gl = this.gl, half = cameraYaw / 2, tilt = [Math.cos(pitch), Math.sin(pitch)];
    let turn = [0, Math.sin(half), 0, Math.cos(half)];
    const bind = (unit, t) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    let headPose = pose;
    if (this.head.turn && this.head.config.follow.snap > 0) {
      const extra = this.head.snapTurn(pose, cameraYaw);
      // đầu xoay sang nấc mới, thân theo sau một nhịp
      const now = performance.now(), goal = extra * (1 - this.anchored);
      this.follow += (goal - this.follow) * (this.rush ? 1 : 1 - Math.exp(-Math.min(100, now - (this.followAt ?? 0)) / 90));
      this.rush = false;
      this.followAt = now;
      headPose = turnHead(pose, extra - this.follow);
      turn = [0, Math.sin(half + this.follow / 2), 0, Math.cos(half + this.follow / 2)];
    }
    const { slot } = this;
    gl.viewport(0, 0, this.size.w, this.size.h);
    for (const unit of [4, 5, 6, 7]) bind(unit, null);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.outBuffer);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (slot && !(slot[2] && slot[3])) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return this.output;
    }
    if (slot) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...slot);
    }
    this.drawBody(pose, headPose, turn, tilt);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.outBuffer);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.empty);
    bind(4, this.colors);
    bind(5, this.normals);
    this.inkPass();
    gl.disable(gl.SCISSOR_TEST);
    bind(7, this.output);
    gl.generateMipmap(gl.TEXTURE_2D);
    bind(7, null);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    return this.output;
  }

  drawBody(pose, headPose, turn, tilt) {
    this.wear();
    const gl = this.gl, { p, u } = this.body;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.gBuffer);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(p);
    gl.uniform4fv(u.uDQ, pose.dq, 0, BONES * 8);
    gl.uniform4fv(u.uBend, pose.bend);
    gl.uniform1f(u.uPencil, this.style?.mode === 'pencil' ? 1 : 0);
    gl.uniform1f(u.uModel, this.style?.actorModel ?? 0.7);
    gl.uniform1f(u.uHat, this.style?.actorGrain ?? 1);
    gl.uniform2f(u.uNhan, this.style?.actorFolds ?? 1, PAPER.k * this.fineness);
    gl.uniform4fv(u.uTurn, turn);
    gl.uniform2fv(u.uTilt, tilt);
    gl.uniform4fv(u.uXa, this.offAxis);
    gl.uniform3fv(u.uKhung, this.window);
    gl.uniform1f(u.uSan, this.floor);
    let cloth = 0;
    for (const part of this.parts) {
      if (part.cloth) {
        const data = pose.cloths[cloth++];
        gl.bindBuffer(gl.ARRAY_BUFFER, part.positions);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.positions);
        gl.bindBuffer(gl.ARRAY_BUFFER, part.normals);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.normals);
      }
      gl.uniform1i(u.uMat, part.material);
      gl.uniform1i(u.uSkin, part.skinned ? 1 : 0);
      gl.uniform1i(u.uChiTiet, part.fine ? 1 : 0);
      this.pullFace(u, part.face);
      gl.bindVertexArray(part.vao);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_INT, 0);
    }
    this.things.draw(this.held, this.measures, u, pose);
    this.head.offAxis = this.offAxis;
    this.head.hairLine = this.style?.actorHairLine ?? 1;
    this.head.inkTint = this.style?.actorHairInk ?? 0;
    this.head.window = this.window;
    this.head.draw(headPose, turn, tilt, this.fineness, this.whole);
  }

  /** Ánh nhìn và con ngươi của mặt trơn (face.iris: [x, y, bán kính] trên lưới gốc). */
  lookFace(u) {
    const [x, y, r] = this.iris ?? [0, 0, 0], of = (name, side) => mienOf(this.mien, name, side);
    this.gl.uniform4f(u.uMi, ...this.lash.curve);
    this.gl.uniform2f(u.uMiX, ...this.lash.span);
    this.gl.uniform4f(u.uMong, x, y, r, mienOf(this.mien, 'PUPIL', null, 1));
    this.gl.uniform4f(u.uNhin, of('GAZE_X', 0), of('GAZE_Y', 0), of('GAZE_X', 1), of('GAZE_Y', 1));
  }

  /** Cơ mặt kéo lưới da của đầu ma-nơ-canh; mảnh khác thì tắt. */
  pullFace(u, on) {
    const gl = this.gl, pulls = on ? activePulls(this.muscles, this.mien) : [];
    gl.uniform1i(u.uCoMat, on ? 1 : 0);
    gl.uniform1i(u.uKeoSo, pulls.length);
    if (on) this.lookFace(u);
    if (!pulls.length) return;
    gl.uniform4fv(u.uKeoO, new Float32Array(pulls.flatMap(p => p.spot)));
    gl.uniform4fv(u.uKeoDi, new Float32Array(pulls.flatMap(p => p.move)));
  }

  /** Tô màu và nét mực viền quanh mọi mảng. */
  inkPass() {
    const { gl, ink } = this;
    gl.useProgram(ink.p);
    gl.uniform1i(ink.u.uC, 4);
    gl.uniform1i(ink.u.uN, 5);
    gl.uniform2f(ink.u.uPx, 1 / this.size.w, 1 / this.size.h);
    gl.uniform1i(ink.u.uLien, this.head.turn ? 0 : 1);
    const net = this.style || {}, k = PAPER.k * this.fineness / 5.6;
    gl.uniform4f(ink.u.uNet, Math.max(0.75, (net.actorInkWidth ?? 0.98) * k), (net.actorInkWobble ?? 0.28) * k, net.actorInkStrength ?? 0.92, net.actorInkTint ?? 0.5);
    gl.uniform1f(ink.u.uPhang, (net.actorFlat ?? 0) * k);
    gl.uniform2f(ink.u.uChiTiet, net.actorHairDetail ?? 0, net.actorClothDetail ?? 0);
    gl.uniform3fv(ink.u.uMuc, colour(net.actorInk ?? '#302121'));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

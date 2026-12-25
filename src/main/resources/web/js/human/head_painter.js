import { download, loadPicture } from '../api.js';
import * as shader from './shaders.js';
import { colour, rotate } from './gl_kit.js';
import { MIEN, flipMien, mienOf, headQuad, shutNow } from './head_art.js';

import { buildHeadModel } from './head_model.js';
import { buildSkull, skullView, surfacePoint } from './skull.js';
import { HairLocks } from './locks.js';
import { buildWig, wigTurns } from './wig.js';
import { buildHat, hatTurns } from './hat.js';
import { buildGear } from './gear.js';

/* Kích thước tấm UV nướng: ngang chạy một vòng quanh đầu, dọc chạy từ cổ lên đỉnh. */
const BAKE_SIZE = { w: 2048, h: 1024 };
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;

/** Người nằm thì mặt chỉ xoay ngang chừng này độ so với máy quay. */
const REST_YAW = 9;
/** Tấm in tóc lùi sau tâm đầu chừng này cm, để nằm sau má và cổ. */
const CARD_BACK = 2;
/** Tranh mặt lấy nét hơn cỡ tấm vẽ chừng này nấc mip. */
const CRISP = 0.6;
/* Mục headMesh của hồ sơ; ma-nơ-canh khai đủ, đây là số dùng khi một hồ sơ đứng riêng bỏ trống. */
const FOLLOW = { fade: 0, hold: 2, turns: [22, 67, 112, 157], snap: 0, settle: 0.26, free: 0.2, neck: 10, throat: 2.2, crown: 16, inner: 0.7, deep: '#3a2c28' };
const HEAD = { scale: 1, blend: 8, frontHold: 62, frontEdge: 62, frontZone: 99, join: 7, joinTop: 2.5, ahead: 0, tilt: 0.3, pitchMax: 8, nape: 7.2, nose: 0.06, relief: 0, shift: [0, 0, 0] };

/**
 * Đầu của nhân vật có tranh: lưới sọ ma-nơ-canh đã nắn và vỏ tóc, tô bằng tranh của góc đang nhìn (headTurn), thêm lọn tóc dài.
 * Nhân vật không có tranh thì đầu nằm liền trong lưới thân (body.upper), ở đây chỉ còn khung sọ để soi.
 */
export class HeadPainter {
  constructor(kit) {
    this.kit = kit;
    this.gl = kit.gl;
    this.window = [0, 0, 1]; // xem HumanPainter.setWindow
    // mỗi việc một bản biên dịch riêng, xem skinShader; vỏ tóc in tranh và nướng UV hiếm dùng nên cần mới dựng
    this.wiggedSkin = kit.program(shader.HEAD_VS, shader.skinShader({ uHair: '0.', uBake: '0.', uBare: '1.', uKeep: 'false' }));
    this.plainSkin = kit.lazyProgram(shader.HEAD_VS, shader.skinShader({ uHair: '0.', uBake: '0.', uBare: '0.', uKeep: 'false' }));
    this.shellSkin = kit.lazyProgram(shader.HEAD_VS, shader.skinShader({ uHair: '1.', uBare: '0.' }));
    this.bakeProgram = kit.lazyProgram(shader.BAKE_VS, shader.skinShader({ uBake: '1.', uFade: '(-1.)', uBare: '0.' }));
    this.overlay = kit.program(shader.FULL_VS, shader.OVERLAY_FS);
    this.skullProgram = kit.program(shader.SKULL_VS, shader.SKULL_FS);
    this.lockProgram = kit.program(shader.LOCK_VS, shader.LOCK_FS);
    this.wigProgram = kit.program(shader.WIG_VS, shader.WIG_FS);
    this.wig = this.hat = this.wigConfig = this.hatConfig = this.skullData = null;
    this.empty = this.gl.createVertexArray();
    this.bakes = new Map();
    this.paint = {};
    this.turn = this.skull = this.hair = this.locks = this.strips = null;
    this.setConfig();
  }

  /** Dựng lại đầu và tóc theo hồ sơ (kéo thanh nắn tóc thì không phải may lại quần áo). */
  setSheet({ headMesh = {}, body }) {
    this.setConfig(headMesh);
    this.setSkull(headMesh.skull);
    this.setGear(headMesh.gear);
    this.setHair(headMesh.hair, body);
    this.loadUvPaint(headMesh.uvPaint);
  }

  setConfig({ follow, ...mesh } = {}) {
    const given = Object.fromEntries(Object.keys(HEAD).filter(key => mesh[key] !== undefined).map(key => [key, mesh[key]]));
    this.config = { ...HEAD, ...given, follow: { ...FOLLOW, ...follow } };
    this.followed = this.snapped = null;
  }

  /** Bộ đầu tranh theo góc. Ảnh được giữ lại cho khung cận mặt nên không đóng ở đây. */
  setTurn(views) {
    const gl = this.gl, wigged = !!this.wigConfig;
    this.views = views;
    this.wigged = wigged; // đội tóc giả thì mặt dùng bản đã bóc tóc
    this.tone = wigged ? views?.find(v => v.bare?.tone)?.bare.tone ?? null : null;
    for (const v of this.turn ?? []) {
      gl.deleteTexture(v.texture);
      if (v.closed) gl.deleteTexture(v.closed);
      if (v.hair) gl.deleteTexture(v.hair);
      if (v.hat) gl.deleteTexture(v.hat);
      if (v.live) gl.deleteTexture(v.live);
    }
    const hold = bitmap => {
      if (!bitmap) return null;
      const texture = gl.createTexture();
      this.kit.upload(texture, bitmap);
      return texture;
    };
    this.turn = views?.map(whole => {
      const v = wigged && whole.bare ? { ...whole, ...whole.bare } : whole;
      return { yaw: v.yaw, when: v.when, shut: v.shut, art: v, full: whole, texture: hold(v.bitmap), closed: hold(v.shut), hair: wigged ? hold(whole.hair?.bitmap) : null, hat: wigged ? hold(whole.hat?.bitmap) : null,
        quad: headQuad(v.place, v.width, v.height, false), mirror: headQuad(v.place, v.width, v.height, true) };
    }) ?? null;
  }

  /** Tấm vẽ bù (headMesh.uvPaint: { skull, hair } đường dẫn PNG trong data/sprites). Không có file thì bỏ qua. */
  loadUvPaint(config) {
    for (const old of Object.values(this.paint)) this.gl.deleteTexture(old.texture);
    this.paint = {};
    const token = this.paintToken = {};
    for (const [name, path] of Object.entries(config ?? {})) {
      loadPicture(path).then(async image => {
        if (this.paintToken !== token) return;
        const texture = this.gl.createTexture();
        this.kit.upload(texture, await createImageBitmap(image, { premultiplyAlpha: 'premultiply' }), false);
        this.paint[name] = { texture };
      }).catch(() => {});
    }
  }

  /** Lưới đầu của nhân vật này: khung vòng cắt, hoặc lưới OBJ trong data/heads (headMesh.skull.model) nắn theo mốc; trong lúc tải thì chưa có đầu. */
  async setSkull(config = {}) {
    const token = this.skullToken = {}, show = mesh => { this.kit.freeMesh(this.skull); this.skull = mesh && this.kit.uploadMesh(mesh); this.skullData = mesh; this.dress(); };
    if (!config.model) { this.skullModel = null; return show(buildSkull(config)); }
    // Cùng lưới gốc thì giữ đầu cũ tới khi nắn xong, kéo thanh nắn không bị nháy.
    if (this.skullModel !== config.model) show(null);
    this.skullModel = config.model;
    try {
      const reply = await download('/api/head/' + encodeURIComponent(config.model));
      if (!reply.ok) throw new Error('Không có lưới đầu ' + config.model);
      const mesh = buildHeadModel(await reply.text(), config);
      if (this.skullToken === token) show(mesh);
    } catch (error) {
      console.error(error);
      if (this.skullToken === token) show(buildSkull());
    }
  }

  /** Nón, mũ, khẩu trang tô màu phẳng (headMesh.gear). */
  setGear(pieces) {
    for (const { mesh } of this.gear ?? []) this.kit.freeMesh(mesh);
    this.gear = buildGear(pieces).map(({ mesh, piece }) => ({ mesh: this.kit.uploadMesh(mesh), piece }));
  }

  /** Vẽ ngay sau bộ tóc, dùng lại chương trình tô tóc với mọi phần riêng của tóc đã tắt. */
  drawGear(u) {
    const gl = this.gl;
    for (const name of ['uArt', 'uTurned', 'uExact', 'uClear', 'uGather', 'uGrain', 'uStubble', 'uEdge']) gl.uniform1f(u[name], 0);
    gl.uniform1f(u.uHem, -999);
    gl.uniform1f(u.uBand, -99);
    gl.uniform2f(u.uJaw, -999, 0);
    gl.uniform3f(u.uSwayCfg, 0, 1, 0);
    for (const { mesh, piece } of this.gear) {
      gl.uniform1f(u.uOver, (piece.over ?? 2) / 520);
      gl.uniform3fv(u.uBase, colour(piece.colour));
      gl.uniform3fv(u.uShade, colour(piece.shade ?? piece.colour));
      gl.uniform3fv(u.uInk, colour(piece.ink ?? '#241c20'));
      gl.bindVertexArray(mesh.vao);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniform1f(u.uGrow, (piece.outline ?? 0.12) * (this.hairLine ?? 1));
      gl.drawElements(gl.TRIANGLES, mesh.triangles, gl.UNSIGNED_INT, 0);
      gl.cullFace(gl.BACK);
      gl.disable(gl.CULL_FACE);
      gl.uniform1f(u.uGrow, 0);
      gl.drawElements(gl.TRIANGLES, mesh.triangles, gl.UNSIGNED_INT, 0);
    }
  }

  /** Lưới tóc (headMesh.hair, cùng dạng với sọ nhưng bao ngoài và rủ xuống). Lọn dài nối tiếp khai ở hair.locks, dải đung đưa ở hair.sway. */
  setHair(config, body) {
    this.setLocks(config, body);
    this.kit.freeMesh(this.hair);
    this.wigConfig = config?.wig ?? null;
    this.hatConfig = config?.hat ?? null;
    this.sway = config?.sway;
    this.dress();
    if (this.views && this.wigged !== !!this.wigConfig) this.setTurn(this.views);
    this.hair = config?.rings ? this.kit.uploadMesh(buildSkull(config)) : null;
    this.strips = this.hair && this.makeStrips(config);
  }

  /** Đội bộ tóc giả (headMesh.hair.wig) và mũ (headMesh.hair.hat) lên lưới sọ đang có; không khai wig thì vẫn dùng vỏ tóc tô tranh. */
  dress() {
    const skull = this.skullData, { wigConfig: wig, hatConfig: hat } = this;
    for (const old of [this.wig, this.hat]) this.takeOff(old);
    this.wig = wig && skull ? this.putOn(buildWig(skull, wig), wigTurns(skull, wig)) : null;
    this.hat = this.wig && hat?.columns?.length ? this.putOn(buildHat(hat), hatTurns(hat)) : null;
  }

  /** Lưới đội đầu có nhiều dáng theo góc nhìn: turns là [{ yaw, positions, normals }]. */
  putOn(mesh, turns) {
    const gl = this.gl, hold = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
    return { ...this.kit.uploadMesh(mesh), turns: turns.map(({ yaw, positions, normals }) => ({ yaw, positions: hold(positions), normals: hold(normals) })) };
  }

  takeOff(mesh) {
    this.kit.freeMesh(mesh);
    for (const turn of mesh?.turns ?? []) { this.gl.deleteBuffer(turn.positions); this.gl.deleteBuffer(turn.normals); }
  }

  /** Lọn tóc dài (headMesh.hair.locks) nối tiếp vỏ tóc. */
  setLocks(config, body) {
    const gl = this.gl;
    if (this.locks) {
      gl.deleteVertexArray(this.locks.vao);
      this.locks.buffers.forEach(b => gl.deleteBuffer(b));
      this.locks = null;
    }
    if (!config?.locks?.groups?.length || !config.rings) return;
    const model = new HairLocks(config.locks, config, body), vao = gl.createVertexArray(), buffers = [0, 1, 2, 3].map(() => gl.createBuffer());
    gl.bindVertexArray(vao);
    [[model.positions, 3, gl.DYNAMIC_DRAW], [model.normals, 3, gl.DYNAMIC_DRAW], [model.extra, 4, gl.STATIC_DRAW]].forEach(([data, size, usage], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[3]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const { art = {}, tips = [26, 6], colour: base = '#3a2c28' } = config.locks;
    this.locks = { model, vao, buffers, art: { yaw: art.yaw ?? 180, box: art.box ?? [-6, -10, 6, -1] }, tips, base: colour(base), low: config.rings[0][0] };
  }

  /** Các dải tóc đung đưa: mỗi dải là một con lắc lò xo trong không gian thế giới, đầu dải bám theo điểm gốc của nó trên đầu. Cấu hình headMesh.hair.sway: { top, length, stiffness: [nhỏ, lớn], damping, reach }. */
  makeStrips(config) {
    const sway = config.sway;
    if (!sway) return null;
    const count = 12, [lo, hi] = sway.stiffness ?? [50, 90];
    return { top: sway.top ?? 6, length: sway.length ?? 16, damping: sway.damping ?? 6, reach: sway.reach ?? 4, last: 0, ready: false,
      rest: Array.from({ length: count }, (_, i) => surfacePoint(config, 0, 2 * Math.PI * i / count)),
      k: Array.from({ length: count }, (_, i) => lo + (hi - lo) * (0.5 + 0.5 * Math.sin(i * 2.399))),
      tip: new Array(count).fill(null), speed: Array.from({ length: count }, () => [0, 0, 0]),
      offset: new Float32Array(count * 2) };
  }

  /** Bên đang nhìn có phải bản lật gương của tranh không. to: [thứ tự góc, bên] từ followView. */
  flipped([index, side]) {
    const view = this.turn.find(v => !v.when && Math.abs(v.yaw) === index * 45);
    return !!view && Math.sign(view.yaw) * side > 0;
  }

  /** Máy vừa cắt sang góc khác: đầu, tranh đứng ngay vào góc mới, không xoay dần tới. */
  cut() {
    this.snapped = this.followed = null;
  }

  /** Tấm đầu đúng với mí mắt và nét mặt lúc này. Mỗi góc có một tấm sống: nét mặt nhích tới đâu vẽ lại ngay tới đó, nên miệng, mí, mày chuyển liền mạch. */
  headTexture(view) {
    const mien = this.mirrored && Math.abs(view.yaw) % 180 !== 0 ? flipMien(this.mien) : this.mien;
    // mắt sống tự lo việc nhắm mở; tranh chưa đánh dấu mắt thì vẫn đổi giữa tấm mở và tấm nhắm
    const { art } = view, shut = !art.living && shutNow(view, mien), key = art.face?.key(mien);
    if (!key) return view.last = shut ? view.closed : view.texture;
    const id = `${shut}:${key}`;
    if (view.shown !== id) {
      const { gl } = this;
      view.live ??= gl.createTexture();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.kit.upload(view.live, art.face.draw(shut ? art.lids : art.open, mien, shut));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      view.shown = id;
    }
    return view.last = view.live;
  }

  /** Tranh cùng góc nhưng đúng nét mặt lúc này (cười, cau mày...) nếu có, không thì chính nó. */
  variant(v) {
    return this.turn.find(w => w.when && Math.abs(w.yaw) === Math.abs(v.yaw) && this.mien
      && Object.entries(w.when).every(([channel, over]) => this.mien[MIEN[channel]] > over)) ?? v;
  }

  /** Năm tranh gốc theo góc 0, 45, 90, 135, 180 (đúng nét mặt lúc này) ; thiếu góc nào thì mượn tranh góc gần nhất. Gồm texture, ô tranh thường và ô lật gương. seen: những góc đang hiện, chỉ các góc này mới vẽ lại nét mặt. */
  skinViews(seen = [0, 1, 2, 3, 4]) {
    const base = this.turn.filter(v => !v.when);
    return [0, 45, 90, 135, 180].map(deg => {
      const near = base.reduce((a, b) => Math.abs(Math.abs(b.yaw) - deg) < Math.abs(Math.abs(a.yaw) - deg) ? b : a), view = this.variant(near);
      // near: tranh gốc của góc; tóc, mũ 3D nắn theo nó nên màu cũng lấy từ nó, chỉ khuôn mặt đổi theo nét mặt
      return { view, near, yaw: Math.abs(near.yaw) === deg ? view.yaw : (Math.sign(near.yaw) || -1) * deg, texture: seen.includes(deg / 45) ? this.headTexture(view) : view.last ?? view.texture };
    });
  }

  /** Hướng đầu so với góc nhìn (độ) và vị trí, hướng lên của đầu trong khung đã xoay. */
  headPose(pose, turn) {
    const forward = rotate(turn, rotate(pose.headQuat, [0, 0, 1])), up = rotate(turn, rotate(pose.headQuat, [0, 1, 0]));
    const at = rotate(turn, pose.headPos).map((v, i) => v - up[i] * 0.4);
    return { yaw: Math.atan2(forward[0], forward[2]) * 180 / Math.PI, up, at };
  }

  /** Hệ trục của đầu với cúi, ngửa và nghiêng chỉ còn một phần (tilt 0..1), còn xoay ngang giữ nguyên: đầu tranh quay quanh cằm nên cúi đủ độ thì búi tóc trên đỉnh bật ra sau như cái đuôi. */
  softHead(pose, turn, tilt) {
    const fore = rotate(turn, rotate(pose.headQuat, [0, 0, 1])), right = rotate(turn, rotate(pose.headQuat, [1, 0, 0]));
    const yaw = Math.atan2(fore[0], fore[2]), pitch = Math.asin(Math.max(-1, Math.min(1, fore[1]))) * tilt;
    const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
    const r0 = norm(cross([0, 1, 0], f)), u0 = cross(f, r0);
    const roll = Math.atan2(right[0] * u0[0] + right[1] * u0[1] + right[2] * u0[2], right[0] * r0[0] + right[1] * r0[1] + right[2] * r0[2]) * tilt;
    const c = Math.cos(roll), s = Math.sin(roll);
    return { fore: f, right: r0.map((v, i) => v * c + u0[i] * s), up: u0.map((v, i) => v * c - r0[i] * s) };
  }

  /**
   * Tranh đầu vẽ ở góc nhìn ngang, máy chúc xuống mà ép đầu chúi theo đủ độ thì cổ mất, cằm gãy, hở đỉnh tóc.
   * Nên đầu chỉ chúc theo máy tới pitchMax độ, phần dư ngẩng bù lại quanh khớp cổ; axes ở trong khung đã xoay theo máy.
   */
  liftHead(axes, tilt) {
    const angle = Math.max(0, Math.atan2(tilt[1], tilt[0]) - this.config.pitchMax * Math.PI / 180), c = Math.cos(angle), s = Math.sin(angle);
    const raise = ([x, y, z]) => [x, y * c + z * s, z * c - y * s];
    return { right: raise(axes.right), up: raise(axes.up), fore: raise(axes.fore) };
  }

  /**
   * Người nằm: mặt nhìn trời, tranh không có góc đó. Đỉnh đầu chạy theo trục thân thấy trên màn hình,
   * mặt quay về phía máy và chỉ xoay ngang tối đa 12 độ, xa hơn là lộ mép tranh chính diện.
   */
  restHead(pose, turn, tilt) {
    const [c, s] = tilt, seen = v => { const [x, y, z] = rotate(turn, rotate(pose.headQuat, v)); return [x, y * c - z * s, z * c + y * s]; };
    const back = ([x, y, z]) => [x, y * c + z * s, z * c - y * s];
    const top = seen([0, 1, 0]), face = seen([0, 0, 1]), size = Math.hypot(top[0], top[1]) || 1, up = [top[0] / size, top[1] / size, 0];
    const side = [up[1], -up[0], 0], swing = Math.max(-0.2, Math.min(0.2, face[0] * side[0] + face[1] * side[1]));
    const k = Math.sqrt(1 - swing * swing), fore = [side[0] * swing, side[1] * swing, k], right = [side[0] * k, side[1] * k, -swing];
    return { right: back(right), up: back(up), fore: back(fore) };
  }

  /** Mặt đang quay ngang bao nhiêu độ so với mắt máy quay, đo trong hệ của chính cái đầu nên nằm hay nghiêng đầu vẫn đúng. */
  seenYaw({ right, fore }, [c, s]) { return Math.atan2(-(right[1] * s + right[2] * c), fore[1] * s + fore[2] * c) * 180 / Math.PI; }

  /** Phóng cả đầu (sọ, tóc, tranh) quanh đáy cằm theo headMesh.scale. */
  scaled(axes) {
    const grow = v => v.map(x => x * this.config.scale);
    return { right: grow(axes.right), up: grow(axes.up), fore: grow(axes.fore) };
  }

  /** Ba trục dùng để dán tranh đầu: đứng, ngồi, cúi thì theo softHead; mặt càng ngửa lên trời càng chuyển sang restHead. */
  headAxes(pose, turn, tilt) {
    const sky = rotate(pose.headQuat, [0, 0, 1])[1], w = Math.max(0, Math.min(1, (sky - 0.5) / 0.2));
    const level = this.liftHead(this.softHead(pose, turn, this.config.tilt), tilt);
    if (w === 0) return level;
    const rest = this.restHead(pose, turn, tilt);
    if (w === 1) return rest;
    const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const mix = key => level[key].map((v, i) => v + (rest[key][i] - v) * w);
    const fore = unit(mix('fore')), right = unit(cross(mix('up'), fore));
    // càng nằm ngửa thì mặt càng phải giữ gần chính diện, tranh chéo không có góc nhìn từ trên xuống
    const up = cross(fore, right), yaw = this.seenYaw({ right, fore }, tilt), spare = (yaw - Math.max(-REST_YAW, Math.min(REST_YAW, yaw))) * w * Math.PI / 180;
    const cs = Math.cos(spare), sn = Math.sin(spare);
    return { fore: fore.map((v, i) => v * cs - right[i] * sn), right: right.map((v, i) => v * cs + fore[i] * sn), up };
  }

  /**
   * headMesh.follow.snap (độ): góc (radian) phải xoay thêm để đầu nghỉ ở nấc có tranh. Đổi nấc thì đầu xoay liền mạch sang,
   * lấy đà rồi hãm lại trong chừng settle giây như đầu thật có sức nặng; free: phần xoay nhỏ quanh nấc vẫn cho thấy.
   */
  snapTurn(pose, cameraYaw) {
    const { snap, settle, free } = this.config.follow, quat = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], yaw = this.headPose(pose, quat(cameraYaw)).yaw;
    const s = this.snapped ??= { step: Math.round(yaw / snap), shown: null, speed: 0, at: 0 }, now = performance.now() / 1000;
    // đang ở nấc nào thì giữ thêm vài độ, đứng ở ranh giới khỏi quay qua quay lại
    if (Math.abs(wrap(yaw - s.step * snap)) > snap / 2 + 3) s.step = Math.round(yaw / snap);
    const goal = s.step * snap + wrap(yaw - s.step * snap) * free, rate = 4.7 / Math.max(0.05, settle);
    let left = now - s.at;
    if (s.shown === null || left > 0.5) { s.shown = goal; s.speed = 0; left = 0; }
    s.at = now;
    for (; left > 0; left -= 1 / 120) { // lò xo tắt dần vừa đủ, bước nhỏ để máy chậm vẫn êm
      const dt = Math.min(left, 1 / 120);
      s.speed += (wrap(goal - s.shown) * rate * rate - 2 * rate * s.speed) * dt;
      s.shown += s.speed * dt;
    }
    return wrap(s.shown - yaw) * Math.PI / 180;
  }

  /** whole: đầu đã có trong lưới thân. detail: cỡ tấm vẽ so với tấm đầy đủ. */
  draw(pose, turn, tilt, detail, whole) {
    const { mode } = skullView, bare = mode === 'solid' || mode === 'both';
    if (this.turn && !bare) this.drawArt(pose, turn, tilt, detail);
    if (!this.turn && !whole && !bare) this.drawSkull(pose, turn, tilt, 'solid');
    else if (mode !== 'off' && mode !== 'face') this.drawSkull(pose, turn, tilt, mode);
  }

  drawArt(pose, turn, tilt, detail) {
    const { at } = this.headPose(pose, turn), { right, up, fore } = this.scaled(this.headAxes(pose, turn, tilt));
    const [sx, sy, sz] = this.config.shift; // dời cả đầu trong hệ đầu: x phải, y lên, z ra trước (cm)
    const frame = { tilt, at: at.map((v, i) => v + right[i] * sx + up[i] * sy + fore[i] * sz), right, up, fore };
    if (this.strips) this.stepStrips(frame);
    if (this.locks && skullView.mode !== 'face') this.drawLocks(pose, turn, tilt);
    this.drawFollowed(frame, detail, pose);
  }

  /** Tranh hợp góc nhìn nhất theo headMesh.follow { fade: giây hoà hai tranh (0: đổi dứt khoát, hoà thì mắt miệng hai tranh đè lên nhau), hold: số độ giữ tranh cũ, turns: góc đổi từ mỗi tranh sang tranh kế, neck, throat: dưới độ cao và sau độ nhô này (cm) là cổ và tai, nhường khối 3D; crown: từ độ cao này (cm) là mũ, đỉnh đầu; inner, deep: cỡ và màu lớp tóc trong sau gáy }. Trả về { from, to, t }: mỗi tranh là [thứ tự, bên]. */
  followView(yaw) {
    const { fade, hold, turns } = this.config.follow, now = performance.now() / 1000, angle = Math.abs(yaw);
    if (angle > 8 && angle < 172) this.turnSide = Math.sign(yaw);
    const side = -(this.turnSide || 1), last = this.followed;
    const held = last?.to[0], stay = last && angle > (turns[held - 1] ?? -99) - hold && angle < (turns[held] ?? 999) + hold;
    const index = stay ? held : turns.filter(edge => angle >= edge).length;
    // chính diện và sau lưng không có bản lật nên đổi bên không phải là đổi tranh
    const same = last && last.to[0] === index && (last.to[1] === side || index % 4 === 0);
    if (!last) this.followed = { from: [index, side], to: [index, side], since: -Infinity };
    else if (!same) this.followed = { from: last.to, to: [index, side], since: now };
    const { from, to, since } = this.followed;
    return { from, to, t: fade > 0 ? Math.min(1, (now - since) / fade) : 1 };
  }

  /**
   * Bóng tóc mái đổ xuống mặt (GLOOM): {đậm bao nhiêu, mép bóng xuống tới đâu}. Đầu cúi tới đâu bóng tràn từ trán xuống mắt tới đó;
   * không cúi mà vẫn bật thì bóng chỉ nằm trên trán.
   */
  gloomOf({ headQuat }) {
    const down = -Math.asin(Math.max(-1, Math.min(1, rotate(headQuat, [0, 0, 1])[1]))) * 180 / Math.PI, bow = Math.max(0, Math.min(1, (down - 6) / 22));
    return [Math.min(1, mienOf(this.mien, 'GLOOM')) * (0.35 + 0.65 * bow), bow * bow * (3 - 2 * bow)];
  }

  /** Đầu và tóc dựng khối nhưng tô thẳng bằng tranh của góc đang nhìn: nhìn đúng góc nào có tranh thì ra đúng tranh góc đó. */
  drawFollowed(frame, detail, pose) {
    const gl = this.gl, yaw = this.seenYaw(frame, frame.tilt);
    const { from, to, t } = this.followView(yaw), s = this.strips;
    // tranh góc chéo vẽ một phía; đang dùng bản lật thì nét mặt cũng phải soi gương, không thì mắt liếc ngược
    this.mirrored = to[0] % 4 !== 0 && this.flipped(to);
    const list = this.skinViews([from[0], to[0]]);
    if (!this.skull || !this.hair) return;
    const off = Math.abs(Math.abs(yaw) - to[0] * 45);
    const dress = ({ p, u }) => {
      gl.useProgram(p);
      this.projectionUniforms(u, list);
      gl.uniform4f(u.uFollow, ...from, ...to);
      gl.uniform1f(u.uFade, t);
      gl.uniform1f(u.uBake, 0);
      gl.uniform1f(u.uLod, Math.max(0, Math.log2(1 / detail) - CRISP)); // tấm vẽ nhỏ thì lấy tranh ở mức mip nhỏ, khỏi rỗ; bớt CRISP nấc cho mắt, hàng mi còn sắc
      gl.uniform1f(u.uJoin, this.config.join);
      gl.uniform1f(u.uJoinTop, this.config.joinTop);
      // cm sang độ sâu, xem clip() trong shaders.js; nhìn từ sau lưng thì thôi đẩy, không thì quai hàm xuyên qua cổ
      gl.uniform1f(u.uAhead, this.config.ahead / 520 * Math.max(0, Math.min(1, (125 - Math.abs(yaw)) / 25)));
      gl.uniform2fv(u.uTilt, frame.tilt);
      gl.uniform4fv(u.uXa, this.offAxis);
      gl.uniform3fv(u.uKhung, this.window);
      gl.uniform3fv(u.uAt, frame.at);
      gl.uniform3fv(u.uR, frame.right);
      gl.uniform3fv(u.uU, frame.up);
      gl.uniform3fv(u.uF, frame.fore);
      if (s) gl.uniform2fv(u.uSway, s.offset);
      gl.uniform1i(u.uPatch, 13);
      gl.uniform2f(u.uNeck, this.config.follow.neck, this.config.follow.throat);
      const slant = to[0] === 1; // tranh chéo có tóc mái bên xa nằm ngay cạnh mặt: quay quá góc thì bỏ sớm và nhiều hơn
      gl.uniform1f(u.uOff, Math.max(0, Math.min(1, (off - 2) / 4)) + Math.max(0, Math.min(1, slant ? (off - 6) / 6 : (off - 10) / 8)));
      gl.uniform2f(u.uPast, to[0] > 1 ? 0.45 : slant && Math.abs(yaw) > 45 ? 0.57 : 0, this.config.follow.crown);
      gl.uniform3fv(u.uDeep, colour(this.config.follow.deep));
      gl.uniform1f(u.uInner, 0);
      gl.uniform2fv(u.uTips, this.locks?.tips ?? [0, 0]);
      gl.uniform1f(u.uLow, this.locks?.low ?? 0);
      const tone = this.wigConfig?.skin ? colour(this.wigConfig.skin) : this.tone ?? [0.88, 0.75, 0.67];
      gl.uniform1f(u.uBorrow, Math.abs(Math.abs(list[to[0]].near.yaw) - to[0] * 45) > 1 ? 1 : 0);
      gl.uniform1f(u.uSlack, 0.3 * Math.max(0, Math.min(1, (off - 3) / 15)));
      gl.uniform3fv(u.uSkin, tone);
      gl.uniform1f(u.uTuck, this.wig && skullView.mode !== 'face' ? 1 : 0);
      gl.uniform1f(u.uNape, this.config.nape);
      gl.uniform1f(u.uRelief, this.config.relief);
      gl.uniform1f(u.uNose, this.config.nose);
      gl.uniform2fv(u.uGloom, this.gloomOf(pose));
      return u;
    };
    const draw = (u, mesh, name, hair, keep) => {
      const patch = this.paint[name];
      gl.activeTexture(gl.TEXTURE13);
      gl.bindTexture(gl.TEXTURE_2D, patch?.texture ?? null);
      gl.uniform1i(u.uPatched, patch ? 1 : 0);
      gl.uniform1i(u.uKeep, keep ? 1 : 0);
      gl.uniform3f(u.uSwayCfg, s?.top ?? 0, s?.length ?? 1, hair && s ? 1 : 0);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.triangles, gl.UNSIGNED_INT, 0);
    };
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.ALWAYS, 1, 0xff);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    draw(dress(this.wig ? this.wiggedSkin : this.plainSkin), this.skull, 'skull', false, false);
    if (this.wig && skullView.mode !== 'face') {
      gl.disable(gl.STENCIL_TEST);
      this.drawWig(frame, list, [...from, ...to], t, detail);
      if (this.gear?.length) this.drawGear(this.wigProgram.u);
    } else if (skullView.mode !== 'face') {
      const u = dress(this.shellSkin);
      gl.enable(gl.CULL_FACE); // chỉ nửa vỏ quay về máy: khe hở giữa lọn tóc nhìn thông ra nền, không thấy tranh in lại ở vách sau
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.stencilFunc(gl.EQUAL, 1, 0xff); // trước mặt: tóc nhường chỗ cho da
      draw(u, this.hair, 'hair', true, false);
      gl.stencilFunc(gl.NOTEQUAL, 1, 0xff); // ngoài khuôn mặt: giữ trọn tranh, má tranh rộng hơn sọ chút nào vẫn còn
      // chỉ khi nhìn gần đúng góc tranh thấy mặt; góc khác thì mặt khối đã đủ, vá thêm là thành hai viền mặt
      draw(u, this.hair, 'hair', true, off < 13 && to[0] < 3);
      if (this.config.follow.inner > 0) { // khe giữa mặt và tóc nhìn thấy tóc tối phía trong, không thủng ra nền (tóc ngắn thì đặt inner 0)
        gl.cullFace(gl.FRONT);
        gl.stencilFunc(gl.ALWAYS, 0, 0xff);
        gl.uniform1f(u.uBake, -1);
        gl.uniform1f(u.uInner, this.config.follow.inner);
        draw(u, this.hair, 'hair', true, false);
        gl.cullFace(gl.BACK);
      }
      gl.disable(gl.CULL_FACE);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.STENCIL_TEST);
  }

  /** Tấm phẳng qua giữa đầu, quay mặt về góc yaw (độ). */
  card(yaw) {
    const cards = this.cards ??= new Map(), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180);
    if (!cards.has(yaw)) cards.set(yaw, this.kit.uploadMesh({
      positions: [[-14, -2], [14, -2], [14, 23], [-14, 23]].flatMap(([x, y]) => [x * c + CARD_BACK * s, y, x * s - CARD_BACK * c]),
      normals: [0, 1, 2, 3].flatMap(() => [-s, 0, c]), uvs: new Array(8).fill(0), triangles: [0, 1, 2, 0, 2, 3], edges: [] }));
    return cards.get(yaw);
  }

  /** Đặt dáng tóc, mũ giữa hai góc kề góc đang nhìn vào lưới; trả về phần của dáng sau. */
  poseWorn({ turns }, yaw) {
    const gl = this.gl, n = turns.length;
    if (!n) return 0;
    const at = turns.findIndex(t => t.yaw > yaw), next = turns[at < 0 ? 0 : at], last = turns[(at < 0 ? n : at || n) - 1];
    const span = ((next.yaw - last.yaw) % 360 + 360) % 360 || 360, part = ((yaw - last.yaw) % 360 + 360) % 360 / span;
    [[0, last.positions], [1, last.normals], [3, next.positions], [4, next.normals]].forEach(([slot, buffer]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
    });
    return part * part * (3 - 2 * part);
  }

  /** Bộ tóc giả: vỏ nét mực (mặt sau, phồng ra) rồi tới các lọn, sau cùng là mũ. */
  drawWig(frame, list, views, fade, detail) {
    const gl = this.gl, { p, u } = this.wigProgram, s = this.strips, c = this.wigConfig;
    gl.useProgram(p);
    // nét tóc lấy từ tranh của góc đang nhìn; tranh nào chưa tách được tóc thì tô màu khai trong wig
    const worn = layer => list.map(({ near }, i) => ({ view: near, yaw: Math.abs(near.yaw) === i * 45 ? near.yaw : list[i].yaw, texture: near[layer] }));
    const drawn = c.art !== false && list.every(v => v.near.hair);
    if (drawn) this.projectionUniforms(u, worn('hair'));
    gl.uniform1f(u.uArt, drawn ? 1 : 0);
    gl.uniform4f(u.uFollow, ...views);
    gl.uniform1f(u.uFade, fade);
    gl.uniform1f(u.uLod, Math.max(0, Math.log2(1 / detail)));
    gl.uniform2fv(u.uTilt, frame.tilt);
    gl.uniform4fv(u.uXa, this.offAxis);
    gl.uniform3fv(u.uKhung, this.window);
    gl.uniform3fv(u.uAt, frame.at);
    gl.uniform3fv(u.uR, frame.right);
    gl.uniform3fv(u.uU, frame.up);
    gl.uniform3fv(u.uF, frame.fore);
    if (s) gl.uniform2fv(u.uSway, s.offset);
    gl.uniform3f(u.uSwayCfg, s?.top ?? 0, s?.length ?? 1, s ? 1 : 0);
    gl.uniform3fv(u.uBase, colour(c.colour ?? '#43333a'));
    gl.uniform3fv(u.uShade, colour(c.shade ?? '#2f242a'));
    gl.uniform3fv(u.uShine, colour(c.shine ?? '#6d5450'));
    const soft = this.inkTint ?? 0, base = colour(c.colour ?? '#43333a');
    gl.uniform3fv(u.uInk, colour(c.ink ?? '#1d1519').map((v, i) => v + (base[i] - v) * soft)); // nét ngả theo màu tóc, bớt đen
    gl.uniform1f(u.uBand, c.band ?? 17);
    gl.uniform1f(u.uEdge, c.edge ?? 0.5);
    gl.uniform1f(u.uGrain, c.grain ?? 0);
    gl.uniform1f(u.uStubble, c.stubble ?? 0);
    gl.uniform2f(u.uJaw, c.jaw?.y ?? -999, c.jaw?.back ?? 0);
    gl.uniform4f(u.uTuft, c.tuft?.z ?? 0, c.tuft?.top ?? 0, c.tuft?.tip ?? 0, (c.tuft?.width ?? 0) / 2);
    gl.uniform2f(u.uFringe, c.fringe?.y ?? 0, (c.fringe?.az ?? 55) * Math.PI / 180);
    // nhìn đúng góc có tranh thì mép tóc gọt theo tranh, quay lệch thì để khối 3D tự lo dáng
    const yaw = this.seenYaw(frame, frame.tilt), close = Math.abs(Math.abs(yaw) - views[2] * 45) < (c.exact ?? 0) && fade >= 1;
    gl.uniform1f(u.uExact, drawn && close ? 1 : 0);
    gl.uniform1f(u.uFloor, c.floor ?? -1);
    gl.uniform1f(u.uClear, drawn && c.clear ? 1 : 0);
    gl.uniform1f(u.uGather, c.gather ?? (c.clear ? 0.4 : 0));
    gl.uniform1f(u.uHem, Math.abs(Math.abs(list[views[2]].near.yaw) - views[2] * 45) > 1 ? -999 : c.hem ?? -99); // đang mượn tranh góc khác thì không gọt theo viền của nó
    gl.uniform1f(u.uAhead, this.config.ahead / 520);
    gl.uniform1f(u.uJoinTop, this.config.joinTop);
    gl.uniform1i(u.uPrint, 0);
    gl.uniform1f(u.uOver, 0); // khung hình trước có thể còn để số của mũ
    gl.bindVertexArray(this.wig.vao);
    gl.uniform1f(u.uTurned, this.poseWorn(this.wig, this.seenYaw(frame, frame.tilt)));
    if (c.outline !== 0) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniform1f(u.uGrow, (c.outline ?? 0.16) * (this.hairLine ?? 1));
      gl.drawElements(gl.TRIANGLES, this.wig.triangles, gl.UNSIGNED_INT, 0);
      gl.cullFace(gl.BACK);
      gl.disable(gl.CULL_FACE);
    }
    gl.uniform1f(u.uGrow, 0);
    gl.uniform1f(u.uOver, 0);
    gl.drawElements(gl.TRIANGLES, this.wig.triangles, gl.UNSIGNED_INT, 0);
    if (drawn) this.printStrands(u, close ? views[2] * 45 * (yaw < 0 ? -1 : 1) : null);
    if (!this.hat || !list.every(v => v.near.hat)) return;
    gl.uniform1f(u.uExact, 0);
    gl.uniform1f(u.uHem, -999); // khối mũ giữ nguyên dáng, không gọt
    this.projectionUniforms(u, worn('hat'));
    gl.uniform1f(u.uArt, 1);
    gl.uniform1f(u.uOver, (this.hatConfig.over ?? 1.5) / 520); // cm sang độ sâu như ahead
    gl.bindVertexArray(this.hat.vao);
    gl.uniform1f(u.uTurned, this.poseWorn(this.hat, this.seenYaw(frame, frame.tilt)));
    gl.drawElements(gl.TRIANGLES, this.hat.triangles, gl.UNSIGNED_INT, 0);
  }

  /** Sợi mái, tóc mai mảnh hơn lọn 3D: in thẳng nét tóc của tranh lên da mặt, và lên tấm phẳng xuyên giữa đầu để lấp kẽ lọn phía sau má (yaw null: đang lệch góc tranh, bỏ tấm phẳng). */
  printStrands(u, yaw) {
    const gl = this.gl;
    gl.uniform1i(u.uPrint, 1);
    gl.uniform1f(u.uTurned, 0);
    gl.uniform1f(u.uOver, 0.15 / 520);
    gl.bindVertexArray(this.skull.vao);
    gl.drawElements(gl.TRIANGLES, this.skull.triangles, gl.UNSIGNED_INT, 0);
    if (yaw !== null) {
      gl.uniform1i(u.uPrint, 2);
      gl.uniform1f(u.uOver, 0);
      gl.bindVertexArray(this.card(yaw).vao);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0);
    }
    gl.uniform1i(u.uPrint, 0);
  }

  drawLocks(pose, turn, tilt) {
    const gl = this.gl, { model, vao, buffers, art, base } = this.locks, { p, u } = this.lockProgram, still = [0, 0, 0, 1], shift = this.config.shift;
    const { at } = this.headPose(pose, still), lifted = this.scaled(this.headAxes(pose, turn, tilt));
    const back = [-turn[0], -turn[1], -turn[2], turn[3]], axes = Object.fromEntries(Object.entries(lifted).map(([k, v]) => [k, rotate(back, v)]));
    const head = { ...axes, at: at.map((v, i) => v + axes.right[i] * shift[0] + axes.up[i] * shift[1] + axes.fore[i] * shift[2]) };
    if (model.step(head, pose.dq, pose.hair)) {
      [model.positions, model.normals].forEach((data, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      });
    }
    const view = this.turn.find(v => !v.when && Math.abs(v.yaw) === art.yaw) ?? this.turn[0], q = view.quad;
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D, view.hair ?? view.texture); // mặt đã bóc tóc thì sợi tóc nằm ở tấm tóc riêng
    gl.uniform1i(u.uT, 8);
    gl.uniform4f(u.uBox, q.x, q.y, q.w, q.h);
    gl.uniform4f(u.uRect, q.u, q.v, q.uw, q.vh);
    gl.uniform4fv(u.uArt, art.box);
    gl.uniform1f(u.uPhi, view.yaw * Math.PI / 180);
    gl.uniform3fv(u.uBase, base);
    gl.uniform2fv(u.uTilt, tilt);
    gl.uniform4fv(u.uXa, this.offAxis);
    gl.uniform3fv(u.uKhung, this.window);
    gl.uniform4fv(u.uTurn, turn);
    gl.uniform3fv(u.uAt, rotate(turn, head.at));
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, model.indices.length, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }

  /** Đẩy các đầu dải theo khung đầu hiện tại (thế giới) và tính độ lệch trong khung đầu. */
  stepStrips(frame) {
    const s = this.strips, now = performance.now() / 1000, dt = Math.min(now - s.last, 1 / 20);
    const dot = (v, a) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2];
    const world = l => [0, 1, 2].map(i => frame.at[i] + frame.right[i] * l[0] + frame.up[i] * l[1] + frame.fore[i] * l[2]);
    const advance = dt > 0.002 && s.ready;
    s.rest.forEach((local, i) => {
      const goal = world(local), tip = s.tip[i];
      if (!tip || Math.hypot(goal[0] - tip[0], goal[1] - tip[1], goal[2] - tip[2]) > 40) { s.tip[i] = goal.slice(); s.speed[i] = [0, 0, 0]; return; }
      if (advance) for (let step = 0; step < 4; step++) {
        const h = dt / 4;
        for (let a = 0; a < 3; a++) {
          s.speed[i][a] += (s.k[i] * (goal[a] - tip[a]) - s.damping * s.speed[i][a]) * h;
          tip[a] += s.speed[i][a] * h;
        }
      }
      const d = [0, 1, 2].map(a => tip[a] - goal[a]), size = Math.hypot(d[0], d[1], d[2]);
      if (size > s.reach) d.forEach((_, a) => d[a] *= s.reach / size);
      s.offset[i * 2] = dot(d, frame.right);
      s.offset[i * 2 + 1] = dot(d, frame.fore);
    });
    if (dt > 0.002 || !s.ready) s.last = now;
    s.ready = true;
  }

  /** Khung sọ theo đúng hướng đầu (không giảm cúi, ngửa như đầu tranh) để soi cổ và đầu xoay đúng. */
  drawSkull(pose, turn, tilt, mode) {
    const gl = this.gl, { p, u } = this.skullProgram, skull = this.skull;
    if (!skull) return;
    const { at } = this.headPose(pose, turn);
    const axis = v => rotate(turn, rotate(pose.headQuat, v)), { right, up, fore } = this.scaled({ right: axis([1, 0, 0]), up: axis([0, 1, 0]), fore: axis([0, 0, 1]) });
    gl.useProgram(p);
    gl.uniform2fv(u.uTilt, tilt);
    gl.uniform4fv(u.uXa, this.offAxis);
    gl.uniform3fv(u.uKhung, this.window);
    gl.uniform3fv(u.uAt, at);
    gl.uniform3fv(u.uR, right);
    gl.uniform3fv(u.uU, up);
    gl.uniform3fv(u.uF, fore);
    gl.uniform3fv(u.uSang, [.86, .82, .74]);
    gl.uniform3fv(u.uToi, [.5, .47, .42]);
    gl.bindVertexArray(skull.vao);
    if (mode === 'solid' || mode === 'both') {
      gl.uniform1f(u.uLine, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(2, 2);
      gl.drawElements(gl.TRIANGLES, skull.triangles, gl.UNSIGNED_INT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (mode === 'wire' || mode === 'both') {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, skull.buffers[3]);
      gl.uniform1f(u.uLine, 1);
      if (mode === 'wire') gl.disable(gl.DEPTH_TEST);
      gl.drawElements(gl.LINES, skull.edges, gl.UNSIGNED_INT, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, skull.buffers[2]);
    }
    gl.bindVertexArray(null);
  }

  /** Nướng một lưới ra tấm UV (BAKE_SIZE). Chỉ nướng lại khi bộ tranh đổi (chớp mắt, miệng, nét mặt), còn lại dùng tấm cũ. */
  bakeTexture(mesh, name, list, hair) {
    const gl = this.gl, id = tex => (this.textureIds ??= new Map()).get(tex) ?? (this.textureIds.set(tex, this.textureIds.size + 1), this.textureIds.size);
    const paint = this.paint[name], key = list.map(v => `${id(v.texture)}${v.view.shown ?? ''}`).join(',') + (paint ? ':' + id(paint.texture) : '');
    let bake = this.bakes.get(name);
    if (bake?.key === key && bake.mesh === mesh) return bake.texture;
    const { w, h } = BAKE_SIZE;
    if (!bake || bake.mesh !== mesh) {
      if (bake) { gl.deleteTexture(bake.texture); gl.deleteTexture(bake.spare); gl.deleteFramebuffer(bake.fbo); }
      const make = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
      bake = { texture: make(), spare: make(), fbo: gl.createFramebuffer(), mesh };
      gl.bindFramebuffer(gl.FRAMEBUFFER, bake.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bake.texture, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, bake.spare, 0);
      this.bakes.set(name, bake);
    }
    bake.key = key;
    const { p, u } = this.bakeProgram, previous = gl.getParameter(gl.FRAMEBUFFER_BINDING), view = gl.getParameter(gl.VIEWPORT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bake.fbo);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p);
    this.projectionUniforms(u, list);
    gl.uniform1f(u.uHair, hair ? 1 : 0);
    gl.uniform1i(u.uKeep, 0);
    gl.uniform2f(u.uTips, 0, 0);
    gl.uniform1i(u.uPatched, 0);
    gl.uniform1i(u.uPatch, 13);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.triangles, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    if (paint) { // lớp vẽ bù đè lên chỗ nó có màu
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.overlay.p);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D, paint.texture);
      gl.uniform1i(this.overlay.u.uTex, 8);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, previous);
    gl.drawBuffers(previous ? [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1] : [gl.BACK]);
    gl.viewport(...view);
    gl.enable(gl.DEPTH_TEST);
    return bake.texture;
  }

  /** Uniform chọn tranh theo hướng pháp tuyến, dùng chung cho vẽ và nướng. */
  projectionUniforms(u, list) {
    const gl = this.gl;
    list.forEach(({ texture }, i) => {
      gl.activeTexture(gl.TEXTURE8 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(u['uT' + i], 8 + i);
    });
    const boxes = [], rects = [];
    for (const { view } of list) for (const q of [view.quad, view.mirror ?? view.quad]) { boxes.push(q.x, q.y, q.w, q.h); rects.push(q.u, q.v, q.uw, q.vh); }
    gl.uniform4fv(u.uBox, new Float32Array(boxes));
    gl.uniform4fv(u.uRect, new Float32Array(rects));
    gl.uniform1fv(u.uYaw, new Float32Array(list.map(({ yaw }) => yaw * Math.PI / 180)));
    gl.uniform1f(u.uBlend, this.config.blend);
    gl.uniform3f(u.uFront, this.config.frontHold, this.config.frontEdge, this.config.frontZone);
  }

  /** Các tấm UV đã nướng dưới dạng ảnh PNG (để xem trong màn Nhân vật hoặc lưu ra file). */
  bakeImages() {
    if (!this.turn) return {};
    const list = this.skinViews();
    for (const [name, mesh] of [['skull', this.skull], ['hair', this.hair]]) if (mesh) this.bakeTexture(mesh, name, list, name === 'hair');
    const gl = this.gl, { w, h } = BAKE_SIZE, out = {}, previous = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    for (const [name, bake] of this.bakes) {
      const pixels = new Uint8Array(w * h * 4), canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, bake.fbo);
      gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const image = new ImageData(new Uint8ClampedArray(pixels.buffer), w, h), g = canvas.getContext('2d');
      g.putImageData(image, 0, 0);
      g.save(); g.scale(1, -1); g.globalCompositeOperation = 'copy'; g.drawImage(canvas, 0, -h); g.restore();
      out[name] = canvas.toDataURL('image/png');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, previous);
    return out;
  }
}

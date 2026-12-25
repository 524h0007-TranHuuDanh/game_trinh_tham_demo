import { BONES, PAPER } from './shaders.js';
import { download, getJson } from '../api.js';
import { loadHeadTurn } from './head_art.js';
import { HumanPainter } from './painter.js';
import { PoseQueue } from './pose_queue.js';
import { Portrait } from './portrait.js';

/* Thứ tự các trường phải khớp với HumanWriter.java. */
const DUAL = BONES * 8, HEADER = DUAL + 4 + 3 + 4 + 15, CLOTH_SCALE = 100;

/** Engine chạy bao nhiêu nhịp một giây. */
const TICKS = 60;
/** Không bước đi thì người chỉ cần vẽ lại chừng này lần một giây (style.actorFps đổi được): đây là phần tốn GPU nhất. */
const LIVE_FPS = 30;

function bytes(text) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text).buffer;
  const raw = atob(text), out = new Uint8Array(raw.length);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
}

/** Diễn viên phía trình duyệt: tải lưới một lần, nhận tư thế mỗi nhịp, vẽ cận mặt khi thoại. */
const tailoring = sheet => JSON.stringify([sheet?.body, sheet?.wear, sheet?.colors, sheet?.face]);

/* Tranh đầu cắt ra sao: đổi tranh, đội hay bỏ mũ thì phải nạp lại. */
const headKey = sheet => JSON.stringify([sheet?.headTurn ?? null, !!sheet?.headMesh?.hair?.hat]);

export class HumanLayer {
  /** api: gốc đường dẫn của vai này ('/api/human/' cho vai chính, '/api/partner/' cho người đi cùng). */
  constructor(gl, onSheet, onError, api = '/api/human/', detail = 1) {
    this.api = api;
    this.gl = gl;
    this.portrait = null;
    this.painter = new HumanPainter(gl, detail);
    this.onSheet = onSheet;
    this.onError = onError;
    this.key = null;
    this.data = null;
    this.ready = false;
    this.poses = new PoseQueue();
    this.drop = 0;
    this.settle = 0; // 0 đang đứng .. 1 đã tì hẳn vào ghế, giường
    this.pitchShare = 1;
    this.stride = 0; // đang bước thì vẽ mấy hình một giây, 0 là khung hình nào cũng vẽ
    this.live = LIVE_FPS; // người đi cùng vẽ thưa hơn vai chính cho nhẹ máy
  }

  /** Người này đã sẵn sàng để vẽ, hoặc hỏng hẳn nên khỏi đợi. */
  get settled() { return this.failed || this.ready && this.posed && this.painter.headReady && (!this.painter.head.turn || !!this.painter.head.skull); }

  /** Đã tải đủ để hiện ra ngay khi có tư thế. */
  get loaded() { return this.failed || this.ready && this.painter.headReady && (!this.painter.head.turn || !!this.painter.head.skull); }

  /** Tải sẵn khi người này còn chưa bước vào khung hình. */
  prepare(key) {
    if (key === this.key) return;
    this.key = key;
    this.ready = this.posed = this.failed = false;
    this.poses.clear();
    this.load(key).catch(e => { this.failed = true; this.onError(e.message); });
  }

  sheetUrl() { return this.api === '/api/human/' ? '/api/character' : this.api + 'character'; }

  givePortrait(canvas) {
    this.portrait = new Portrait(canvas);
  }

  async load(key) {
    const sheet = await getJson(this.sheetUrl());
    if (key !== this.key || !sheet.sheet) return;
    const response = await download(this.api + 'model');
    if (!response.ok) throw new Error((await response.json()).message);
    const model = await response.arrayBuffer();
    if (key !== this.key || !sheet.sheet) return;
    this.data = sheet.data;
    this.light = sheet.sheet.light ?? null;
    this.cut = tailoring(sheet.sheet);
    const turn = sheet.sheet.headTurn ? await loadHeadTurn(sheet.sheet.headTurn, sheet.sheet.colors?.blush, !sheet.sheet.headMesh?.hair?.hat) : null;
    this.headTurn = headKey(sheet.sheet);
    this.headMesh = JSON.stringify(sheet.sheet.headMesh ?? null);
    if (key !== this.key) return;
    this.painter.setModel(sheet.sheet, model);
    this.painter.head.setTurn(turn);
    this.portrait?.setViews(turn);
    this.ready = true;
    this.onSheet(sheet);
  }

  receive(human, tick) {
    if (!human) {
      this.poses.clear();
      return;
    }
    if (human.key !== this.key) this.prepare(human.key);
    else if (this.ready && human.data !== this.data) {
      // Chỉ bộ hành vi đổi: dựng lại các nút, không phải tải lưới.
      this.data = human.data;
      getJson(this.sheetUrl()).then(sheet => {
        // số đo người, quần áo, màu đổi thì may lại
        if (tailoring(sheet.sheet) !== this.cut) return this.load(this.key);
        // đầu tranh đổi (ảnh, đường cắt, cỡ) cũng phải nạp lại
        if (headKey(sheet.sheet) !== this.headTurn) return this.load(this.key);
        // tóc, sọ đổi thì chỉ dựng lại đầu
        const mesh = JSON.stringify(sheet.sheet?.headMesh ?? null);
        if (mesh !== this.headMesh) { this.headMesh = mesh; this.painter.head.setSheet(sheet.sheet); }
        this.onSheet(sheet);
      }).catch(e => this.onError(e.message));
    }
    if (!this.ready) return;
    this.posed = true;
    this.poses.push(tick, () => this.decode(bytes(human.body)), human.mien);
    if (human.portrait) this.portrait?.draw(human.portrait);
  }

  setStyle(style) {
    this.painter.style = style;
    if (this.portrait) this.portrait.pencil = style?.mode === 'pencil';
  }

  decode(buffer) {
    const f = new Float32Array(buffer, 0, HEADER), cloths = [];
    let at = HEADER * 4;
    for (const part of this.painter.parts) {
      if (!part.cloth) continue;
      const n = part.vertices * 3, raw = new Int16Array(buffer.slice(at, at + n * 2)), normals = new Int8Array(buffer, at + n * 2, n);
      const cloth = { positions: new Float32Array(n), normals: new Float32Array(n) };
      for (let i = 0; i < n; i++) {
        cloth.positions[i] = raw[i] / CLOTH_SCALE;
        cloth.normals[i] = normals[i] / 127;
      }
      cloths.push(cloth);
      at += n * 3;
    }
    return {
      dq: f.subarray(0, DUAL), bend: f.subarray(DUAL, DUAL + 4), headPos: f.subarray(DUAL + 4, DUAL + 7),
      headQuat: f.subarray(DUAL + 7, DUAL + 11), hair: f.subarray(DUAL + 11, HEADER), cloths,
    };
  }

  /** Vẽ tấm ảnh diễn viên ở nhịp head của engine (có thể lẻ); null nếu chưa có gì để vẽ. */
  paint(camera, feet, scale = 1, head = Infinity) {
    // Chờ in xong đầu rồi mới hiện, để không thấy người cụt đầu.
    if (!this.ready || !this.painter.headReady || !this.poses.any) return null;
    this.fresh = false;
    if (this.holds(camera, head, feet)) return this.drawn;
    const pose = this.poses.at(head);
    this.painter.mien = this.poses.mien(head);
    if (feet) { // tấm vẽ chỉ cần lớn hơn cỡ người trên màn hình một chút; style.actorDetail hạ xuống cho máy yếu
      const eye = camera.eye(), far = Math.hypot(...feet.map((v, i) => v + (i === 2 ? 0.9 * scale : 0) - eye[i]));
      const onScreen = 0.01 * scale / camera.unitsPerPixel(far);
      this.painter.setWindow(this.tight ? this.inView(camera, feet, scale) : null);
      this.painter.setDetail(onScreen / PAPER.k * 1.35 * (this.painter.style?.actorDetail ?? 1) / this.painter.window[2]);
    }
    if (Math.abs(camera.state.yaw - (this.seenFrom ?? camera.state.yaw)) > 0.12) this.painter.cut();
    this.seenFrom = camera.state.yaw;
    const real = Math.min(0.65, Math.max(0, camera.state.pitch)), drawn = real * this.easePitch();
    this.painter.floor = Math.sin(real) - Math.sin(drawn);
    this.painter.offAxis = feet ? this.offAxis(camera, feet, scale) : [0, 0, 1, 0];
    this.fresh = true;
    return this.drawn = this.painter.draw(pose, camera.state.yaw, drawn);
  }

  /**
   * Phim vẽ tay chỉ có chừng 12 hình một giây: trong cắt cảnh mỗi hình được giữ vài nhịp (style.actorFps), máy đổi khung thì vẽ hình mới ngay.
   * Hai người cùng đổi hình một lúc vì cùng đếm theo nhịp của engine.
   */
  holds(camera, head, feet) {
    const walking = this.walks(head, feet), rate = walking ? this.stride : this.painter.style?.actorFps || this.live;
    // máy quay, chỗ đứng làm tròn tới milimét: đang đuổi theo từng li thì coi như đứng yên
    const mark = rate ? [Math.floor(head * rate / TICKS), ...[...camera.eye(), camera.state.yaw, camera.fov, camera.aspect, ...(feet ?? [])].map(v => Math.round(v * 500))].join() : null;
    const same = mark !== null && mark === this.mark && !!this.drawn;
    this.mark = mark;
    return same;
  }

  /** Đang bước đi, hay mới dừng chưa tới nửa giây: giữ hình lúc này thì cả người nhảy từng quãng, nhìn thành giật. */
  walks(head, feet) {
    const was = this.walked, far = was && feet ? Math.hypot(...feet.map((v, i) => v - was.feet[i])) : 0;
    if (feet && (!was || Math.abs(head - was.head) > 3)) {
      if (was && head > was.head && far / (head - was.head) * TICKS > 0.15 && far < 1) this.movedAt = head;
      this.walked = { head, feet: [...feet] };
    }
    return Math.abs(head - (this.movedAt ?? -Infinity)) < TICKS / 2;
  }

  /** Chỗ đứng đi cùng hình đang giữ, để chân không trượt giữa hai hình. */
  stand(feet) { return this.fresh || !this.stood ? this.stood = [...feet] : this.stood; }

  /** Khung hình trùm lên phần nào của tấm vẽ người này, nới thêm chút lề; xem HumanPainter.setWindow. */
  inView(camera, feet, scale) {
    const eye = camera.eye(), axes = camera.basis(), to = eye.map((v, i) => v - feet[i]), dot = axis => axis.reduce((sum, v, i) => sum + v * to[i], 0);
    const cm = 100 / scale, half = Math.tan(camera.fov / 2) * Math.max(0.3, -dot(axes.forward)) * cm, wide = PAPER.w / PAPER.k / 2, tall = PAPER.h / PAPER.k / 2;
    return [dot(axes.right) * cm / wide, (dot(axes.up) * cm + PAPER.foot) / tall - 1, half * camera.aspect * 1.06 / wide, half * 1.06 / tall];
  }

  /** Chỗ đứng nằm lệch trục máy quay bao xa (cm); đang tì vào ghế, giường mới áp phối cảnh, đứng thì giữ nét phẳng như tranh. */
  offAxis(camera, feet, scale) {
    const eye = camera.eye(), { right, up, forward } = camera.basis(), to = feet.map((v, i) => (v - (i === 2 ? this.drop : 0) - eye[i]) * 100 / scale);
    return [...[right, up, forward].map(axis => axis.reduce((sum, v, i) => sum + v * to[i], 0)), this.settle];
  }

  /** Vẽ ít nghiêng hơn máy thì người cao lên trên màn hình: thu lại nửa phần chênh để vẫn vừa tầm đồ đạc. */
  fit(pitch) {
    const p = Math.min(0.65, Math.max(0, pitch));
    return Math.sqrt(Math.cos(p) / Math.cos(p * this.pitchShare));
  }

  /**
   * Máy chúc xuống thì người đứng chỉ vẽ nghiêng theo một phần (style.actorPitch), không thì vai trước tụt thấp, trông như chúi tới.
   * Ngồi, nằm thì theo đủ để khớp với ghế, giường. Đổi dáng thì chuyển dần.
   */
  easePitch() {
    const now = performance.now(), standing = this.painter.style?.actorPitch ?? 0.45, goal = standing + (1 - standing) * this.settle;
    this.pitchShare += (goal - this.pitchShare) * (1 - Math.exp(-(now - (this.pitchAt ?? 0)) / 50));
    this.pitchAt = now;
    return this.pitchShare;
  }
}

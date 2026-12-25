import { command, getJson, latestOnly, listen, postJson } from './api.js';
import { Assets } from './assets.js';
import { Camera, project as toScreen } from './camera.js';
import { Dialog } from './dialog.js';
import { Console } from './console.js';
import { AXIS_LABELS, guideLines } from './guides.js';
import { HumanLayer } from './human/human.js';
import { StagePanel } from './human/stage_panel.js';
import { Painter } from './painter.js';
import { Pacer } from './pacer.js';
import { Talk } from './talk.js';
import { Lens } from './lens.js';
import { Panels } from './panels.js';
import { Pointer } from './pointer.js';
import { Renderer } from './renderer.js';
import { Palette } from './studio/palette.js';
import { Studio } from './studio/studio.js';
import { Inspector } from './studio/inspector.js';
import { skullView } from './human/skull.js';
import { CrowdLayers } from './human/crowd.js';
import { GestureStudio } from './studio/gesture.js';
import { FaceRig } from './studio/face_rig.js';
import { Shell } from './shell.js';
import { RoomView } from './room.js';
import { PressureView } from './pressure.js';
import { ImpactLines } from './impact.js';
import { Ending } from './ending.js';
import { Track } from './track.js';
import { Leaves } from './leaves.js';
import { applyLook } from './look.js';
import { Loading } from './loading.js';
import { isBright } from './fog.js';

const HINTS = {
  PLAY: 'WASD hoặc phím mũi tên để đi, Shift để chạy, Space để nhảy, lăn chuột để phóng',
  MAP: 'Kéo vật để dời, kéo nền hoặc chuột phải để xoay, Shift + kéo để dời camera',
  WORKSHOP: 'Kéo tờ giấy để dời, Shift + kéo để đổi chiều sâu, chuột phải để xoay',
  ACTOR: 'Kéo chuột để xoay quanh nhân vật, lăn chuột để phóng',
};

/** Engine tự dừng nhân vật nếu 600 ms không nghe gì, nên nhịp báo phải ngắn hơn. */
const VIEW_HEARTBEAT = 250, STATS_EVERY = 250;

/** Điều phối: nhận trạng thái từ engine, gửi phím và camera, vẽ mỗi khung hình. */
const CLOSEST = 0.9; // m, máy quay cắt cảnh không tới gần mặt hơn chừng này

class App {
  constructor() {
    this.canvas = document.getElementById('view');
    this.camera = new Camera();
    this.renderer = new Renderer(this.canvas);
    this.pacer = new Pacer(this.renderer.gl);
    this.track = new Track();
    this.leaves = new Leaves(this.canvas);
    this.assets = new Assets(this.renderer.gl);
    this.mode = 'PLAY';
    this.keys = new Set();
    this.frame = null;
    this.project = null;
    this.selectedItem = '';
    this.hero = null;
    this.actors = new Map();
    this.run = this.run.bind(this);
    this.run.fail = message => this.showError(message);
    this.selectItem = this.selectItem.bind(this);
    this.console = new Console(this.run);
    this.painter = new Painter(this.run);
    this.panels = new Panels(this);
    this.pointer = new Pointer(this);
    this.gestures = new GestureStudio(this);
    this.faceRig = new FaceRig(this);
    this.stagePanel = new StagePanel(this);
    this.human = new HumanLayer(this.renderer.gl, sheet => this.stagePanel.build(sheet), message => this.showError(message));
    this.human.givePortrait(document.getElementById('portrait'));
    this.partner = new HumanLayer(this.renderer.gl, () => {}, message => this.showError(message), '/api/partner/');
    this.third = new HumanLayer(this.renderer.gl, () => {}, message => this.showError(message), '/api/third/');
    this.partner.live = this.third.live = 20;
    this.crowd = new CrowdLayers(this.renderer.gl, message => this.showError(message));
    this.spy = new Lens(this.canvas.parentElement, line => this.run(line, true));
    this.talk = new Talk(line => this.run(line, true));
    this.dialog = new Dialog(this.canvas.parentElement, line => this.run(line, true));
    this.partnerFeet = null;
    this.studio = new Studio(this);
    this.inspector = new Inspector(this);
    this.palette = new Palette(this);
    this.shell = this.buildShell();
    this.room = new RoomView(this);
    this.pressure = new PressureView(this);
    this.impact = new ImpactLines(document.getElementById('fade'));
    this.ending = new Ending();
    this.loading = new Loading(this);
    this.viewSeen = null;
    this.shot = '';
    this.pushView = latestOnly(() => this.sendView());
    this.refreshProject = latestOnly(() => this.loadProject());
    this.lastPush = 0;
    this.last = performance.now();
    this.bindKeys();
    document.querySelectorAll('#modes button').forEach(b => { b.onclick = () => (b.dataset.mode === this.mode ? this.shell.toggleSidebar() : this.setMode(b.dataset.mode)); });
    this.setMode('PLAY');
    listen(frame => this.receive(frame), () => this.showError('Mất kết nối với engine, đang thử lại'));
    this.pushView();
    requestAnimationFrame(t => this.render(t));
    // Lỗi lúc chạy phải hiện ra: trên điện thoại không ai mở được bảng lỗi của trình duyệt.
    addEventListener('error', e => this.showError(e.message));
    addEventListener('unhandledrejection', e => this.showError(e.reason?.message ?? String(e.reason)));
  }

  /** Đưa từng công cụ vào một tab của bảng bên phải. */
  buildShell() {
    const shell = new Shell(this), $ = id => document.getElementById(id);
    const rig = (id, title, modes, node) => ({ id, title, modes, node, show: () => this.faceRig.setVisible(id, true), hide: () => this.faceRig.setVisible(id, false) });
    shell.add({ id: 'actor', title: 'Diễn xuất', modes: ['PLAY', 'ACTOR'], node: $('actor') });
    shell.add(rig('face', 'Cơ mặt', ['ACTOR'], this.faceRig.root));
    shell.add(rig('scene', 'Cắt cảnh', ['PLAY', 'ACTOR'], this.faceRig.sceneRoot));
    shell.add({ id: 'shape', title: 'Vóc dáng', modes: ['ACTOR'], node: this.inspector.shapeBox, show: () => this.inspector.setShape(true), hide: () => this.inspector.setShape(false) });
    shell.add({ id: 'pose', title: 'Dựng cử chỉ', modes: ['ACTOR'], node: this.gestures.box, show: () => this.gestures.setVisible(true), hide: () => this.gestures.setVisible(false) });
    shell.add({ id: 'studio', title: 'Dữ liệu', modes: ['ACTOR'], node: $('studio') });
    shell.add({ id: 'paint', title: 'Bàn vẽ', modes: ['WORKSHOP'], node: $('paint') });
    shell.add({ id: 'props', title: 'Thuộc tính', modes: ['MAP', 'WORKSHOP'], node: $('right') });
    return shell;
  }

  async run(line, quiet = false, group = '') {
    const result = await command(line, group);
    if (!quiet || !result.ok) this.console.print(line, result);
    if (result.ok) document.getElementById('error').hidden = true;
    else this.showError(result.message);
    await this.changed();
    return result;
  }

  /** Engine vừa đổi: đọc lại các bảng đang mở. */
  async changed() {
    await this.loadProject();
    await this.studio.refresh();
  }

  showError(message) {
    const box = document.getElementById('error');
    box.textContent = message;
    box.hidden = false;
    clearTimeout(this.errorTimer);
    this.errorTimer = setTimeout(() => { box.hidden = true; }, 6000);
  }

  setMode(mode) {
    this.mode = mode;
    this.camera.setMode(mode);
    document.body.dataset.mode = mode;
    document.getElementById('hint').textContent = HINTS[mode];
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    this.shell.setMode(mode);
    if (mode === 'WORKSHOP' && this.project && !this.project.selection.model && this.project.models.length) this.run(`use ${this.project.models[0]}`);
    if (this.project) this.panels.draw();
    this.studio.refresh();
    this.canvas.focus();
  }

  selectItem(id) {
    this.selectedItem = id;
    this.panels.draw();
  }

  async loadProject() {
    this.project = await getJson('/api/project');
    this.panels.draw();
    this.painter.show(this.project.sheets.find(s => s.name === this.project.selection.sheet));
  }

  receive(frame) {
    this.frame = frame;
    this.track.push(frame.tick, frame.hero, frame.partner?.at, frame.room && [frame.room.settle, frame.room.pull, frame.room.raised], frame.third?.at);
    this.pacer.setStyle(frame.style);
    document.body.classList.toggle('cinematic', !!frame.cutscene);
    this.assets.sync(frame);
    this.dialog.show(frame.talk, frame.cutscene ? null : frame.chapter, frame.aside);
    applyLook(frame, frame.backdrop?.look); // tông của map trước, phòng có tông riêng thì đè lên
    const weather = this.room.weather(frame);
    if (weather) applyLook(frame, weather);
    this.room.receive(frame);
    this.spy.show(frame.talk ? null : frame.tail);
    this.ending.watch(frame.ending, !!frame.talk);
    this.human.receive(frame.human, frame.tick);
    this.human.setStyle(frame.style);
    this.partner.receive(frame.viewer?.plain && this.mode === 'ACTOR' ? null : frame.partner, frame.tick); // soi một mình thì người đi cùng ẩn đi
    this.partner.setStyle(frame.style);
    this.third.receive(frame.third, frame.tick);
    this.third.setStyle(frame.style);
    this.crowd.receive(frame.crowd, frame.tick, frame.style);
    this.talk.show(frame.cutscene?.choices ?? []);
    this.loading.watch(frame);
    document.body.classList.toggle('bright', isBright(frame.fog?.color)); // sương trắng thì chữ phải đổi sang màu mực
    this.caption(frame);
    this.stagePanel.update(frame.human);
    this.obey(frame.view);
    frame.viewer.active = this.mode === 'ACTOR' && frame.viewer.plain;
    skullView.mode = this.mode === 'ACTOR' ? frame.viewer.skull ?? 'off' : 'off';
    this.inspector.update(frame);
    if (frame.doc !== this.project?.doc && frame.doc !== this.requestedDoc) {
      this.requestedDoc = frame.doc;
      this.refreshProject();
    }
  }

  /** Phụ đề trò chuyện: ai đang nói thì hiện tên và câu của người đó. */
  caption(frame) {
    // người ngoài khung hình (cắt cảnh) hay lời nhủ thầm trong phòng: "Tên: câu"
    const [, voice, line] = /^([^:]*): ([^]*)$/.exec(frame.cutscene?.voice || frame.room?.voice || '') ?? [];
    const who = [frame.human, frame.partner, frame.third].find(p => p?.caption) ?? (line ? { name: voice, caption: line } : undefined);
    document.getElementById('caption').classList.toggle('offscreen', !!line && who?.caption === line);
    const box = document.getElementById('caption'), text = who ? who.name + '\n' + who.caption : '';
    document.getElementById('fade').style.opacity = frame.cutscene?.fade ?? 0;
    const hint = document.getElementById('hint');
    hint.hidden = !!who && !frame.cutscene;
    const nearLinh = frame.human?.at && frame.partner?.at
      && Math.hypot(...frame.human.at.slice(0, 2).map((v, i) => v - frame.partner.at[i])) < 3;
    hint.textContent = frame.cutscene?.playing ? ''
      : frame.cutscene ? 'E · bỏ qua đoạn cắt cảnh'
      : this.mode === 'PLAY' && frame.room ? 'WASD hoặc bấm chuột để đi · bấm vào đồ vật để dùng · E dùng đồ kề bên hoặc mở túi · 1-9 lấy đồ'
      : this.mode === 'PLAY' && nearLinh && frame.meet ? 'E · trò chuyện'
        : HINTS[this.mode];
    if (box.dataset.text === text) return;
    box.dataset.text = text;
    box.hidden = !who;
    if (who) box.replaceChildren(Object.assign(document.createElement('b'), { textContent: who.name }), who.caption);
  }

  /** Làm theo lệnh view.* gõ từ CLI, mỗi yêu cầu đúng một lần. */
  obey(view) {
    if (!view) return; // engine vừa khởi động lại thì chưa có yêu cầu nào
    const number = view.number ?? 0;
    if (this.viewSeen === null || number === this.viewSeen) {
      this.viewSeen = number;
      return;
    }
    this.viewSeen = number;
    if (view.mode) this.setMode(view.mode);
    const state = this.camera.state, radians = Math.PI / 180;
    if (view.yaw !== null) state.yaw = view.yaw * radians;
    if (view.pitch !== null) state.pitch = view.pitch * radians;
    if (view.distance !== null) state.distance = view.distance;
    if (view.panel) {
      if (view.panel === 'actor') this.shell.show('actor');
      else if (this.shell.isShowing('actor')) this.shell.setOpen(false);
      document.getElementById('console').hidden = view.panel !== 'console';
      this.palette.toggle(view.panel === 'commands');
    }
    if (view.shot) this.shot = view.shot;
  }

  /** Chụp ngay sau khi vẽ, lúc khung hình còn nguyên trong bộ đệm. */
  capture() {
    const name = this.shot;
    this.shot = '';
    this.canvas.toBlob(blob => fetch('/api/shot?name=' + encodeURIComponent(name), { method: 'POST', body: blob }));
  }

  bindKeys() {
    addEventListener('keydown', e => {
      if (this.undoShortcut(e)) return;
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (this.talk.key(e)) return;
      if (e.code === 'KeyC' && !e.repeat && this.spy.shoot()) return;
      if (e.code === 'KeyE' && this.frame?.cutscene && !this.frame.cutscene.playing && !e.repeat) {
        e.preventDefault();
        this.run('cut.stop', true);
        return;
      }
      if (e.code === 'KeyE' && !e.repeat && this.mode === 'PLAY' && this.frame?.meet && this.frame?.human?.at && this.frame?.partner?.at
          && Math.hypot(...this.frame.human.at.slice(0, 2).map((v, i) => v - this.frame.partner.at[i])) < 3) {
        e.preventDefault();
        this.run(`cut.play ${this.frame.meet}`, true);
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
    });
    for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(type, () => this.pacer.wake(), { passive: true });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  /** Ctrl+Z hoàn tác, Ctrl+Y hoặc Ctrl+Shift+Z làm lại. Trong ô gõ chữ thì để trình duyệt tự xử lý. */
  undoShortcut(e) {
    if (!(e.ctrlKey || e.metaKey) || !['KeyZ', 'KeyY'].includes(e.code)) return false;
    if (e.target.matches('textarea, input[type=text], input[type=number], input:not([type])')) return false;
    e.preventDefault();
    this.run(e.code === 'KeyY' || e.shiftKey ? 'redo' : 'undo');
    return true;
  }

  direction() {
    const held = (...codes) => codes.some(c => this.keys.has(c)) ? 1 : 0;
    return { forward: held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'), side: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') };
  }

  /** Gửi camera và phím; engine dùng camera để chọn ô cần tải và tìm vật che nhân vật. */
  async sendView() {
    const { forward, side } = this.mode === 'ACTOR' || this.room?.open || this.frame?.talk ? { forward: 0, side: 0 } : this.direction(), { yaw, pitch } = this.camera.state;
    const view = {
      eye: this.camera.eye(), yaw, pitch, fov: this.camera.fov, aspect: this.camera.aspect, mode: this.mode === 'ACTOR' ? 'PLAY' : this.mode, cast: this.crowd.ready,
      moveX: forward * Math.cos(yaw) - side * Math.sin(yaw), moveY: forward * Math.sin(yaw) + side * Math.cos(yaw),
      run: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), jump: this.mode !== 'ACTOR' && this.keys.has('Space'),
    }, text = JSON.stringify(view), now = performance.now();
    // Đứng yên thì chỉ báo thưa thớt để engine biết trình duyệt còn đó.
    if (text === this.sentView && now - this.sentAt < VIEW_HEARTBEAT) return;
    this.sentView = text;
    this.sentAt = now;
    await postJson('/api/view', { ...view, fps: Math.round(this.fps ?? 0), sharp: this.pacer.scale }) // hai số cuối chỉ để soi nhật ký khi máy người xem chạy chậm
      .catch(() => {});
  }

  /** Cảnh có gì đang động không: máy quay, chỗ đứng, cửa và ghế đang xê dịch, đang diễn. Yên hết thì Pacer vẽ thưa lại. */
  stir(now) {
    const things = this.frame.actors.reduce((sum, a) => sum + a.m.reduce((s, v, i) => s + v * (i % 12 + 1), 0), 0);
    const scene = [...this.camera.eye(), this.camera.state.yaw, ...this.hero, ...(this.partnerFeet ?? []), things].map(v => Math.round(v * 200)).join();
    if (scene !== this.scene || this.frame.cutscene || this.room.state?.acting || this.keys.size) this.pacer.wake(now);
    this.scene = scene;
    this.pacer.limit = this.room.open ? 15 : 0; // laptop, điện thoại, tờ giấy đang che cảnh: phía sau vẽ thưa cho máy mát
  }

  render(now) {
    requestAnimationFrame(t => this.render(t));
    if (!this.pacer.due(now)) return;
    const seconds = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (now - this.lastPush > 25) {
      this.lastPush = now;
      this.pushView();
    }
    if (!this.frame || !this.loading.mayDraw) return;
    this.follow(seconds);
    this.pressure.frame(seconds);
    this.stir(now);
    this.pacer.measure(() => this.drawScene(now, seconds));
    if (this.shot) this.capture();
    this.drawLabels();
    this.gestures.draw();
    this.impact.draw(this.frame.cutscene?.impact ?? 0);
    this.leaves.draw(this.frame.cutscene, seconds, this.reach < 2);
    this.room.draw(seconds);
    this.showStats(now, seconds);
    this.loading.drew(seconds);
  }

  drawScene(now, seconds) {
    const people = [], filming = this.filming && !!this.frame.cutscene;
    if (this.mode !== 'WORKSHOP') {
      const roles = [[this.human, this.hero, this.frame.human], [this.partner, this.partnerFeet, this.frame.partner], [this.third, this.thirdFeet, this.frame.third], ...this.crowd.people(this.track.head)];
      for (const [layer, feet, spoken] of roles) {
        const own = layer === this.human;
        layer.settle = own && this.room.active ? this.room.body?.[0] ?? 0 : 0;
        layer.drop = own && this.room.active ? this.room.body?.[2] ?? 0 : 0; // người nằm được nhấc lên trong tấm vẽ chừng này
        layer.painter.anchored = this.gestures.state?.open || own && this.room.active && this.room.state.acting ? 1 : layer.settle;
        layer.painter.held = spoken?.held ?? (own ? this.room.held() : {});
        const staged = !!this.frame.cutscene && !!spoken, laid = staged ? spoken.raised ?? 0 : 0; // cắt cảnh: ai cũng ngã, nằm được chứ không riêng vai chính
        if (staged) [layer.drop, layer.settle] = [laid, Math.min(1, laid / 0.5)];
        if (staged && !(spoken.shown > 0.01)) continue;
        const scale = (spoken?.scale || 1) * layer.fit(this.camera.state.pitch);
        // Chỉ quay cận mới vẽ riêng phần trong khung: bóng đổ cần cả người. Người đang nằm thì vẽ cả tấm, vì khung tính cho người đứng sẽ cắt cụt chân.
        layer.tight = (filming || !!this.frame.viewer?.active) && laid <= 0.12;
        const image = feet && layer.paint(this.camera, feet, scale, this.track.head);
        if (image) {
          const entry = { image, normals: layer.painter.normals, box: layer.painter.box, blur: filming ? this.softness(feet) : 0, feet: layer.stand(feet), scale, light: layer.light };
          if (staged) Object.assign(entry, { shown: spoken.shown, ghost: Math.min(0.6, (1 - spoken.shown) * 1.6) });
          if (laid > 0.01) Object.assign(entry, { feet: [entry.feet[0], entry.feet[1], entry.feet[2] - laid], lying: laid > 0.12 });
          // Tấm vẽ người nằm là tờ giấy đứng, phần dưới sẽ chìm vào mặt nệm: kéo lại gần máy thêm một đoạn (vẫn sau người ngồi trước mặt).
          if (staged && laid > 0.12) entry.pull = 0.75;
          people.push(own && !staged ? this.room.person(entry) : this.room.lit(entry, this.crowd.has(layer)));
        };
      }
    }
    if (this.frame.backdrop?.front < 0) people.reverse(); // ngang hàng thì người sau trong danh sách nằm trên
    this.renderer.draw({ people, frame: this.frame, assets: this.assets, camera: this.camera, actors: this.smoothActors(seconds), hero: this.hero,
      lines: guideLines(this.mode === 'ACTOR' ? 'PLAY' : this.mode, this.project, this.selectedItem),
      mode: this.mode === 'ACTOR' ? 'PLAY' : this.mode, time: now / 1000, seconds, scale: this.pacer.scale, lens: this.lensBlur() });
    if (this.grab) { const take = this.grab; this.grab = null; take(this.canvas); } // chụp ngay sau khi vẽ (compare.js)
  }

  showStats(now, seconds) {
    this.fps = (this.fps ?? 60) * 0.95 + 0.05 / Math.max(seconds, 0.001);
    if (now - (this.statsAt ?? 0) < STATS_EVERY) return;
    this.statsAt = now;
    const detail = this.pacer.scale < 1 ? ` · nét ${Math.round(this.pacer.scale * 100)}%` : '';
    const text = `${Math.round(this.fps)} hình/giây${detail} · ${this.frame.chunks.length} ô · ${this.frame.hero.map(v => v.toFixed(1)).join(', ')}`;
    document.getElementById('stats').textContent = text;
  }

  follow(seconds) {
    if (this.wideShot) Object.assign(this.camera.play, this.wideShot); // trả lại khung rộng để đường lướt của máy không bị cộng dồn
    this.wideShot = null;
    const { hero: target, partner, room, third } = this.track.advance(seconds);
    this.thirdFeet = third ? [...third] : null;
    this.room.body = room;
    this.partnerFeet = partner ? [...partner] : null;
    const indoors = this.room.frame(this.hero ?? target, seconds), framed = indoors || this.frameShot(seconds);
    if (indoors) this.lens = ''; // ra khỏi phòng thì đặt lại khoảng cách máy, đừng giữ khoảng cách trong nhà
    // Dịch chuyển xa thì nhảy thẳng tới, không trượt qua cả map.
    if (!this.hero || Math.hypot(...target.map((v, i) => v - this.hero[i])) > 6) {
      this.hero = [...target];
      if (!framed) this.camera.play.focus = [target[0], target[1], target[2] + 1.75];
      return;
    }
    this.hero = [...target];
    if (framed) this.lean(seconds);
    // Hai người đi cùng thì máy quay ngắm giữa hai người.
    const near = this.partnerFeet && Math.hypot(...this.partnerFeet.map((v, i) => v - this.hero[i])) < 3;
    if (!framed) this.camera.follow(near ? this.hero.map((v, i) => (v + this.partnerFeet[i]) / 2) : this.hero, seconds);
    this.camera.studio.focus = [this.hero[0], this.hero[1], this.hero[2] + (this.frame?.viewer?.focus ?? 92) / 100];
    if (this.mode === 'MAP' && !this.keys.has('ControlLeft')) {
      const { forward, side } = this.direction(), step = seconds * this.camera.state.distance * 0.8, { yaw, focus } = this.camera.state;
      focus[0] += (forward * Math.cos(yaw) - side * Math.sin(yaw)) * step;
      focus[1] += (forward * Math.sin(yaw) + side * Math.cos(yaw)) * step;
    }
  }

  /**
   * Map có khung máy quay riêng thì máy giữ một góc (có thể xoay chếch 3/4), chỉ lướt theo nhân vật.
   * Cắt cảnh đặt thêm khung hình: khoảng cách, độ cao ngắm và lệch về phía ai.
   */
  frameShot(seconds) {
    const back = this.frame.backdrop, view = back?.view;
    if (!view?.length || !this.hero) return false;
    const play = this.camera.play, [pitch, distance, height, turn = 0, lens = 0] = view, shot = back.shot;
    if (this.lens !== view.join()) {
      this.lens = view.join();
      Object.assign(play, { distance, focus: [0, this.hero[1], height] });
    }
    // A cutscene can own the camera path; keep the map's own fixed angle in ordinary play.
    if (!this.frame.cutscene) {
      play.yaw = turn * Math.PI / 180;
      play.pitch = pitch * Math.PI / 180;
    }
    if (back.look?.follow && !this.frame.cutscene) { // phố rộng: máy đi theo cả hai chiều, ngắm hơi vượt lên trước
      const spot = this.room.data?.views?.find(v => this.hero[0] >= v.box[0] && this.hero[0] <= v.box[1] && this.hero[1] >= v.box[2] && this.hero[1] <= v.box[3]);
      const near = 1 - Math.exp(-seconds * 1.8), want = { pitch: spot?.pitch ?? pitch, distance: spot?.distance ?? distance, turn: spot?.turn ?? turn, lens: spot?.lens ?? lens, height: spot?.height ?? height };
      this.eased = Object.fromEntries(Object.entries(want).map(([key, v]) => [key, (this.eased?.[key] ?? v) + (v - (this.eased?.[key] ?? v)) * near]));
      return this.walkAlong(this.eased, seconds);
    }
    // Khi cắt cảnh đặt khung hình thì máy được phép tới người kia dù ở xa; ngoài ra chỉ bám khi còn gần.
    const partner = this.partnerFeet && (shot || Math.abs(this.partnerFeet[1] - this.hero[1]) < 6) ? this.partnerFeet[1] : this.hero[1];
    const mid = (this.hero[1] + partner) / 2, bias = shot?.[2] ?? 0;
    const y = mid + ((bias < 0 ? this.hero[1] : partner) - mid) * Math.abs(bias);
    // Trong cắt cảnh máy đi đúng đường đã dựng: nhát cắt là nhảy ngay, muốn lia thì dữ liệu tự có đường lia.
    const k = shot ? 1 : 1 - Math.exp(-seconds * 6);
    const depth = shot && this.room.data ? this.hero[0] : 0; // trong nhà thì người đứng chỗ nào máy ngắm chỗ đó
    play.focus = [depth, play.focus[1] + (y - play.focus[1]) * k, play.focus[2] + ((shot?.[1] ?? height) - play.focus[2]) * k];
    if (back.aim) play.focus = [...back.aim];
    if (shot) {
      const [yaw, pitch, away] = back.angle ?? [0, 0, 0];
      this.reach = shot[0];
      if (back.angle) [play.yaw, play.pitch] = [yaw * Math.PI / 180, pitch * Math.PI / 180];
      // Cỡ khung (shot) và chỗ đứng của máy (camera) tách nhau: đứng xa thì ống kính tự thu hẹp cho vừa khung,
      // nhờ vậy quay qua vai được mà mặt không phình, tóc mũi không lẹm vào mặt cắt gần.
      play.distance = Math.max(CLOSEST, this.reach, away);
      play.fov = this.reach < play.distance ? 2 * Math.atan(Math.tan(this.camera.wide / 2) * this.reach / play.distance) : undefined;
      this.offCentre(back.frame);
    } else if (this.filming) {
      play.distance = distance;
      play.fov = undefined;
    }
    this.filming = !!shot;
    return true;
  }

  /** Đang nói chuyện thì máy ghé lại vừa khung hai người cho thấy nét mặt, nói xong lùi ra. Cỡ khung ghi ở style/drawing, mục talkShot. */
  lean(seconds) {
    const { facing, talk, cutscene, style } = this.frame, set = style?.talkShot, play = this.camera.play;
    const gap = facing && Math.hypot(facing[0] - this.hero[0], facing[1] - this.hero[1]);
    const on = !!(set && talk && !cutscene && this.mode === 'PLAY' && !this.room.open && facing && gap < set.reach);
    if (on) this.pair = this.pair && this.close > 0.01 ? this.pair.map((v, i) => v + (facing[i] - v) * (1 - Math.exp(-seconds * 3))) : [...facing];
    this.close = cutscene || !set ? 0 : (this.close ?? 0) + ((on ? 1 : 0) - (this.close ?? 0)) * (1 - Math.exp(-seconds * set.speed));
    if (this.close < 0.002 || !this.pair) return;
    const { focus, distance, yaw } = play, k = this.close, aim = this.pair.map((v, i) => (v + this.hero[i]) / 2);
    aim[2] += set.height;
    const half = Math.max(set.half, Math.min(gap || 0, set.reach) * set.spread / this.camera.aspect);
    const near = Math.min(distance, half / Math.tan((play.fov ?? this.camera.wide) / 2));
    // đứng thẳng hàng với máy thì lưng Khải che mất người kia: xoay chéo ra cho thấy cả hai mặt
    const rad = Math.PI / 180, line = Math.atan2(this.pair[1] - this.hero[1], this.pair[0] - this.hero[0]) - yaw, off = Math.atan2(Math.sin(line), Math.cos(line));
    const miss = set.aside * rad - Math.min(Math.abs(off), Math.PI - Math.abs(off)), side = Math.sin(2 * off) < 0 ? 1 : -1;
    const turn = side * Math.min(set.turn * rad, Math.max(0, miss));
    this.wideShot = { focus, distance, yaw };
    Object.assign(play, { yaw: yaw + turn * k, distance: distance + (near - distance) * k, focus: focus.map((v, i) => v + (aim[i] - v) * k) });
  }

  /** Ngoài phố: máy lướt theo người, ngắm vượt lên trước một chút. */
  walkAlong({ pitch, distance, turn, lens, height }, seconds) {
    const play = this.camera.play, rad = Math.PI / 180, k = 1 - Math.exp(-seconds * 5);
    const aim = [this.hero[0] + 1.6 * Math.cos(turn * rad), this.hero[1] + 1.6 * Math.sin(turn * rad), height];
    const far = Math.hypot(aim[0] - play.focus[0], aim[1] - play.focus[1]) > 8; // qua cửa thì nhảy thẳng tới
    Object.assign(play, { yaw: turn * rad, pitch: pitch * rad, distance, fov: lens ? this.room.fit(lens * rad) : undefined,
      focus: far ? aim : play.focus.map((v, i) => v + (aim[i] - v) * k) });
    return true;
  }

  /** Người đứng lệch khỏi chỗ lấy nét thì nhoè đi, như ống kính mở lớn; trả về bán kính nhoè theo phần chiều cao khung. */
  softness(feet) {
    const { focus } = this.camera.play, { forward } = this.camera.basis(), eye = this.camera.eye();
    const along = p => (p[0] - eye[0]) * forward[0] + (p[1] - eye[1]) * forward[1];
    const near = along(feet), far = along(focus);
    const most = near < far ? 0.032 : 0.02; // người đứng trước (quay qua vai) chỉ là mảng tối sáng dẫn mắt, nhoè hẳn
    return this.reach > 1.6 ? 0 : Math.min(most, Math.max(0, Math.abs(far / Math.max(near, 0.2) - 1) - 0.1) * most * 2.5);
  }

  /** Hậu cảnh dựng thật cũng nhoè theo ống kính: khung càng sát mặt càng nhoè, khung rộng thì nét hết. */
  lensBlur() {
    const look = this.room.active ? this.room.data?.look : this.frame.backdrop?.look, amount = this.filming && this.frame.cutscene ? this.frame.backdrop?.look?.blur ?? 0 : 0;
    return { mood: this.frame.cutscene?.mood ?? 0, focus: this.camera.play.distance, paint: look?.paint ?? 0, detail: look?.detail ?? 0, blur: amount * 0.018 * Math.min(1, Math.max(0, 1.3 - this.reach / 2.6)) };
  }

  /** Đẩy điểm ngắm ra khỏi giữa khung: frame là {ngang, dọc} từ -1 tới 1. */
  offCentre([x, y] = [0, 0]) {
    const { play } = this.camera, half = Math.tan((play.fov ?? this.camera.wide) / 2) * play.distance;
    const sin = Math.sin(play.yaw), cos = Math.cos(play.yaw), aside = x * half * this.camera.aspect;
    play.focus = [play.focus[0] + sin * aside, play.focus[1] - cos * aside, play.focus[2] - y * half];
  }

  /** Làm mượt giữa hai nhịp engine để chuyển động không giật khi màn hình nhanh hơn 60 Hz. */
  smoothActors(seconds) {
    const k = 1 - Math.exp(-seconds * 30), next = new Map();
    for (const actor of this.frame.actors) {
      const old = this.actors.get(actor.id);
      const keep = old && old.rev === actor.rev && Math.abs(old.m[9] - actor.m[9]) + Math.abs(old.m[10] - actor.m[10]) < 4;
      next.set(actor.id, { ...actor, m: keep ? actor.m.map((v, i) => old.m[i] + (v - old.m[i]) * k) : actor.m });
    }
    this.actors = next;
    return [...next.values()];
  }

  drawLabels() {
    const box = document.getElementById('labels');
    if (this.mode === 'PLAY' || this.mode === 'ACTOR') return box.replaceChildren();
    const view = this.camera.matrix();
    box.replaceChildren(...AXIS_LABELS.flatMap(([name, at]) => {
      const p = toScreen(view, at);
      if (!p || Math.abs(p[0]) > 1 || Math.abs(p[1]) > 1) return [];
      const label = document.createElement('span');
      label.textContent = name;
      Object.assign(label.style, { left: (p[0] + 1) * 50 + '%', top: (1 - p[1]) * 50 + '%' });
      return [label];
    }));
  }
}

try {
  window.app = new App();
} catch (error) {
  Loading.fail(error.message);
  throw error;
}

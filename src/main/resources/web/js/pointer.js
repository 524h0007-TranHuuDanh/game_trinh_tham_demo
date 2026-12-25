import { postJson } from './api.js';

/** Chuột trong khung 3D: chọn, kéo vật, xoay và dời camera. */
export class Pointer {
  constructor(app) {
    this.app = app;
    this.canvas = app.canvas;
    this.drag = null;
    this.next = null;
    this.last = [];
    this.busy = false;
    this.drags = 0;
    this.session = Date.now().toString(36);
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    this.canvas.addEventListener('pointerdown', e => this.down(e));
    this.canvas.addEventListener('pointermove', e => this.move(e));
    this.canvas.addEventListener('pointerup', () => this.up());
    this.canvas.addEventListener('pointercancel', () => this.up());
    this.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      app.camera.zoom(Math.exp(e.deltaY * 0.001));
    }, { passive: false });
  }

  /** Đang gửi thì chỉ giữ vị trí mới nhất; lệnh cuối lần kéo luôn đi sau cùng và không bị bỏ. */
  async pump() {
    if (this.busy) return;
    this.busy = true;
    while (this.next || this.last.length) {
      const [line, group] = this.next ?? this.last.shift();
      this.next = null;
      await this.app.run(line, true, group).catch(console.error);
    }
    this.busy = false;
  }

  /** Mọi lệnh của một lần kéo mang cùng group nên hoàn tác một lần là về chỗ cũ. */
  send(line) {
    this.next = [line, this.drag.group];
    this.pump();
  }

  screen(e) {
    const box = this.canvas.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2];
  }

  async down(e) {
    this.canvas.focus();
    this.canvas.setPointerCapture(e.pointerId);
    const { mode } = this.app;
    if (mode === 'PLAY') return;
    if (mode === 'ACTOR') {
      this.drag = { group: '', x: e.clientX, y: e.clientY, kind: 'orbit' };
      return;
    }
    const drag = this.drag = { group: `${this.session}-${++this.drags}`, x: e.clientX, y: e.clientY, kind: e.button === 2 ? 'orbit' : e.button === 1 || e.shiftKey && mode === 'MAP' ? 'pan' : 'pending' };
    if (drag.kind !== 'pending') return;
    const [x, y] = this.screen(e);
    await this.app.sendView();
    const hit = await (await postJson('/api/pick', { x, y })).json();
    if (mode === 'MAP') this.grabItem(drag, hit, [x, y]);
    else await this.grabSheet(drag, hit);
  }

  grabItem(drag, hit, [x, y]) {
    const item = this.app.project.items.find(i => i.id === hit.placement);
    this.app.selectItem(item?.id ?? '');
    drag.kind = 'orbit';
    const start = item && this.app.camera.planePoint(x, y, item.at[2]);
    if (start) Object.assign(drag, { kind: 'item', item, offset: item.at.map((v, i) => v - start[i]) });
  }

  async grabSheet(drag, hit) {
    if (!hit.sheet) {
      drag.kind = 'orbit';
      return;
    }
    const { project, run, camera } = this.app;
    const sheet = project.sheets.find(s => s.name === hit.sheet), eye = camera.eye(), { forward } = camera.basis();
    if (project.selection.sheet !== hit.sheet) await run(`use ${project.selection.model}/${hit.sheet}`);
    Object.assign(drag, { kind: 'sheet', sheet, at: [...sheet.at], depth: hit.point.reduce((s, v, i) => s + (v - eye[i]) * forward[i], 0) });
  }

  move(e) {
    const { drag } = this, { camera } = this.app;
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.kind === 'pending' || !drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    if (drag.kind === 'orbit') camera.orbit(dx, dy);
    else if (drag.kind === 'pan') camera.pan(dx, dy);
    else if (drag.kind === 'item') {
      const p = camera.planePoint(...this.screen(e), drag.item.at[2]);
      if (p) this.send(`map.move ${drag.item.id} at=${[p[0] + drag.offset[0], p[1] + drag.offset[1], drag.item.at[2]].map(v => v.toFixed(3)).join(',')}`);
    } else this.moveSheet(drag, dx, dy, e.shiftKey);
  }

  /** Kéo thường: ngang và cao. Giữ Shift: dời theo chiều sâu. */
  moveSheet(drag, dx, dy, deep) {
    const { camera } = this.app, k = camera.unitsPerPixel(drag.depth);
    if (deep) drag.at[0] -= dy * k;
    else {
      drag.at[1] += dx * k * Math.sign(Math.cos(camera.state.yaw) || 1);
      drag.at[2] -= dy * k;
    }
    this.send(`sheet.set ${drag.sheet.name} at=${drag.at.map(v => v.toFixed(3)).join(',')}`);
  }

  up() {
    const { drag } = this;
    this.drag = null;
    if (drag?.kind !== 'sheet' || !drag.moved) return;
    this.last.push([`sheet.snap ${drag.sheet.name} radius=0.15`, drag.group]);
    this.pump();
  }
}

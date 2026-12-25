import { command } from './api.js';
import { button, make } from './studio/dom.js';

const SIDES = {
  PLAY: ['Chơi', 'Sống trong phòng của Khải: đi lại, dùng đồ, ngồi, nằm.'],
  MAP: ['Dựng map', 'Đặt đồ vật vào cảnh. Chọn một vật để chỉnh ở bảng bên phải.'],
  WORKSHOP: ['Xưởng', 'Cắt tờ giấy, vẽ lên đó để làm mô hình mới.'],
  ACTOR: ['Nhân vật', 'Chọn nhân vật và góc soi. Chỉnh mặt, dáng, hành động ở bảng bên phải.'],
};
/** Màn hình điện thoại: cột trái là ngăn kéo, đóng sẵn. Cùng điều kiện với style.css. */
const small = matchMedia('(max-width: 900px), (max-height: 500px)');
const $ = id => document.getElementById(id);

/**
 * Khung giao diện kiểu trình soạn thảo: thanh chế độ, cột trái, cảnh ở giữa, bảng công cụ dạng tab bên phải.
 * Công cụ không tự nổi lên cảnh nữa; mỗi cái là một tab, chỉ chạy khi đang được nhìn thấy.
 */
export class Shell {
  constructor(app) {
    this.app = app;
    this.views = [];
    this.current = { PLAY: 'actor', MAP: 'props', WORKSHOP: 'paint', ACTOR: 'actor' };
    this.open = { PLAY: false, MAP: true, WORKSHOP: true, ACTOR: true };
    this.sidebar = true;
    this.studio = false; // chế độ chơi mặc định trọn màn hình, bấm nút góc mới hiện công cụ
    $('toggle-dock').onclick = () => this.setOpen(!this.open[app.mode]);
    for (const b of document.querySelectorAll('#sidebar [data-view]')) b.onclick = () => this.show(b.dataset.view);
    addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || !['KeyB', 'KeyJ'].includes(e.code)) return;
      e.preventDefault();
      if (this.immersive) this.setStudio(true);
      else if (e.code === 'KeyB') this.toggleSidebar();
      if (e.code === 'KeyB') return;
      $('toggle-console').click();
    });
    $('menu-open').onclick = () => small.matches ? this.toggleSidebar() : this.setStudio(!this.studio);
    $('cut-skip').onclick = () => app.run('cut.stop', true);
    app.canvas.addEventListener('pointerdown', () => { if (small.matches && this.sidebar) this.toggleSidebar(false); });
    small.addEventListener('change', () => this.toggleSidebar(!small.matches));
    if (small.matches) this.toggleSidebar(false);
    this.resizable();
  }

  /** view: { id, title, modes, node, show?, hide? }. node chưa nằm trong trang thì được gắn vào bảng. */
  add(view) {
    if (!view.node.isConnected) $('dock-body').append(view.node);
    view.node.hidden = true;
    this.views.push(view);
  }

  /** Xếp tab theo thứ tự này. */
  order(...ids) { this.views.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); }

  get immersive() { return !small.matches && document.body.classList.contains('immersive'); }

  setStudio(studio) {
    this.studio = studio;
    document.body.classList.toggle('immersive', this.app.mode === 'PLAY' && !studio);
  }

  setMode(mode) {
    document.body.classList.toggle('immersive', mode === 'PLAY' && !this.studio);
    $('side-title').textContent = SIDES[mode][0];
    $('side-help').textContent = SIDES[mode][1];
    if (mode === 'PLAY') this.listScenes();
    this.sync();
  }

  show(id) {
    this.current[this.app.mode] = id;
    this.setOpen(true);
  }

  isShowing(id) { return this.views.some(v => v.id === id && v.on); }

  setOpen(open) {
    this.open[this.app.mode] = open;
    this.sync();
  }

  toggleSidebar(open = !this.sidebar) {
    this.sidebar = open;
    $('sidebar').hidden = !open;
  }

  sync() {
    const mode = this.app.mode, list = this.views.filter(v => v.modes.includes(mode));
    const current = list.find(v => v.id === this.current[mode]) ?? list[0], open = this.open[mode] && !!current;
    for (const view of this.views) {
      const on = open && view === current;
      view.node.hidden = !on;
      if (on === !!view.on) continue;
      view.on = on;
      if (on) view.show?.();
      else view.hide?.();
    }
    $('dock').hidden = $('splitter').hidden = !open;
    $('toggle-dock').classList.toggle('on', open);
    $('dock-tabs').replaceChildren(...list.map(v => {
      const tab = button(v.title, () => this.show(v.id));
      tab.classList.toggle('on', v === current);
      return tab;
    }));
  }

  /** Danh sách cắt cảnh ở cột trái: bấm một cái là xem. */
  async listScenes() {
    const result = await command('cut.list').catch(() => null);
    if (!result?.ok) return;
    const names = result.message.split(/\s+/).filter(Boolean);
    $('play-scenes-title').hidden = !names.length;
    $('play-scenes').replaceChildren(...names.map(name =>
      make('button', { type: 'button', textContent: '▶ ' + name.replaceAll('_', ' '), onclick: async () => {
        if (small.matches) this.toggleSidebar(false);
        await this.app.run(`cut.play ${name}`, true);
        this.app.canvas.focus();
      } })));
  }

  /** Kéo vạch giữa cảnh và bảng để đổi bề rộng; trình duyệt nhớ lại lần sau. */
  resizable() {
    const bar = $('splitter'), set = width => document.documentElement.style.setProperty('--dock', width + 'px');
    const saved = Number(localStorage.getItem('dock'));
    if (saved) set(saved);
    bar.onpointerdown = e => bar.setPointerCapture(e.pointerId);
    bar.onpointermove = e => {
      if (!bar.hasPointerCapture(e.pointerId)) return;
      const width = Math.round(Math.min(innerWidth * 0.6, Math.max(300, innerWidth - e.clientX)));
      set(width);
      localStorage.setItem('dock', width);
    };
  }
}

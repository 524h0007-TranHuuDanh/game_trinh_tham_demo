/** Ô dòng lệnh trong trang, dùng chung bộ lệnh với paper.cmd. */
export class Console {
  constructor(run) {
    this.panel = document.getElementById('console');
    this.log = document.getElementById('log');
    this.input = document.getElementById('line');
    this.history = [];
    this.index = 0;
    document.getElementById('toggle-console').onclick = () => {
      this.panel.hidden = !this.panel.hidden;
      if (!this.panel.hidden) this.input.focus();
    };
    document.getElementById('command').onsubmit = async e => {
      e.preventDefault();
      const line = this.input.value.trim();
      if (!line) return;
      this.history.push(line);
      this.index = this.history.length;
      this.input.value = '';
      await run(line);
    };
    this.input.onkeydown = e => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!step) return;
      e.preventDefault();
      this.index = Math.min(this.history.length, Math.max(0, this.index + step));
      this.input.value = this.history[this.index] ?? '';
    };
  }

  print(line, result) {
    const row = this.log.appendChild(document.createElement('div'));
    row.className = result.ok ? '' : 'bad';
    row.textContent = `> ${line}\n${result.message}`;
    while (this.log.childElementCount > 200) this.log.firstChild.remove();
    this.log.scrollTop = this.log.scrollHeight;
  }
}

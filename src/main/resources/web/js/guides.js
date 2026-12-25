/** Đường hướng dẫn: ba trục ảo và viền của thứ đang chọn. */
const AXIS = 40;
const YELLOW = [1, 0.8, 0.2];

export const AXIS_LABELS = [['X', [3.5, 0, 0]], ['Y', [0, 3.5, 0]], ['Z', [0, 0, 3.5]]];

export function guideLines(mode, project, selectedItem) {
  if (mode === 'PLAY' || !project) return [];
  const lines = [
    { color: [0.75, 0.15, 0.12], points: [[-AXIS, 0, 0.01], [AXIS, 0, 0.01]] },
    { color: [0.1, 0.35, 0.15], points: [[0, -AXIS, 0.01], [0, AXIS, 0.01]] },
    { color: [0.12, 0.25, 0.75], points: [[0, 0, 0], [0, 0, AXIS / 4]] },
  ];
  if (mode === 'WORKSHOP') {
    const sheet = project.sheets.find(s => s.name === project.selection.sheet);
    if (sheet) lines.push({ color: YELLOW, loop: true, points: sheetOutline(sheet) });
  }
  const item = mode === 'MAP' && project.items.find(i => i.id === selectedItem);
  if (item) {
    const [x, y, z] = item.at, ring = [];
    for (let i = 0; i < 32; i++) ring.push([x + Math.cos(i * Math.PI / 16), y + Math.sin(i * Math.PI / 16), z + 0.03]);
    lines.push({ color: YELLOW, loop: true, points: ring }, { color: YELLOW, points: [[x, y, z], [x, y, z + 3]] });
  }
  return lines;
}

function sheetOutline({ frame: f, outline }) {
  const points = [];
  for (let i = 0; i < outline.length; i += 2) {
    points.push([0, 1, 2].map(k => f[k] * outline[i] + f[3 + k] * outline[i + 1] + f[9 + k]));
  }
  return points;
}

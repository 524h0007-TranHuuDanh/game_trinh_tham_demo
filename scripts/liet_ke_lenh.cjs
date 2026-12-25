// Ghi docs/lenh.md từ engine đang chạy: node scripts/liet_ke_lenh.cjs [cổng=8090]
const fs = require('fs'), path = require('path');
fetch(`http://127.0.0.1:${process.argv[2] || 8090}/api/commands`).then(r => r.json()).then(d => {
  const list = Array.isArray(d) ? d : d.commands, groups = {};
  for (const c of list) (groups[c.group ?? (c.name ?? c.usage).split(/[. ]/)[0]] ??= []).push(c);
  const out = ['# Mọi lệnh của engine', '', 'Sinh bằng `node scripts/liet_ke_lenh.cjs`, đừng sửa tay. Gửi bằng `paper <lệnh>` hoặc `POST /api/command` (thân là một dòng lệnh).', ''];
  for (const [g, cs] of Object.entries(groups)) out.push(`## ${g}`, '', '| Lệnh | Việc |', '|---|---|', ...cs.map(c => `| \`${(c.usage ?? c.name).replaceAll('|', '\\|')}\` | ${(c.help ?? c.summary ?? c.description ?? '').replaceAll('|', '\\|')} |`), '');
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'lenh.md'), out.join('\n'));
  console.log(list.length, 'lệnh');
});

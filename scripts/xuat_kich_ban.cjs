// Xuất toàn bộ kịch bản đọc được: docs/kich_ban_day_du.md. Thoại đã có lấy thẳng từ data/, đoạn mới lấy từ docs/kich_ban_moi.md.
// Chạy: node scripts/xuat_kich_ban.cjs
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f)));
const has = f => fs.existsSync(path.join(root, f));

const beats = read('data/story/khai.json').beats;
const spots = read('data/story/ky_uc.json').spots;
const caseFile = read('data/case/khai.json');
const docs = Object.fromEntries(caseFile.docs.map(d => [d.id, d]));
const fresh = {};
for (const part of fs.readFileSync(path.join(root, 'docs/kich_ban_moi.md'), 'utf8').replace(/\r/g, '').split(/^<!-- /m).slice(1)) {
  const [key, ...body] = part.split(' -->\n');
  fresh[key] = body.join(' -->\n').trim();
}
const used = { talk: new Set(), cut: new Set(), doc: new Set(), beat: new Set(), echo: new Set(), fresh: new Set() };
const out = [];
const say = (...lines) => out.push(...lines);

// ───── thoại trong lúc chơi ─────
const MARKS = { ngoi_ban_bay: 'đã ngồi bàn số bảy', lo_som: 'bị Vy phát hiện sớm', xong_vy: 'đã gặp Vy', xong_loan: 'đã xong cô Loan', gap_hau: 'đã gặp Hậu', xong_tro: 'đã điền xong tờ kẻ ô', di_gio: 'đã đi đám giỗ', tin_minh: 'đã vào tiệm Minh', dua_bai: 'đã đưa bài đăng' };
const cond = l => l.need ? ` *(chỉ khi ${MARKS[l.need] ?? 'đã qua đoạn “' + l.need + '”'})*` : l.not ? ` *(chỉ khi chưa: ${MARKS[l.not] ?? l.not})*` : '';
const speech = (who, text) => {
  const m = !who && text.match(/^([^:“”.!?]{1,14}): (.*)$/s);
  if (m) [, who, text] = m;
  return who ? `**${who}:** ${text}` : `*${text}*`;
};
const title = key => docs[key.split(':')[0]]?.title ?? key;
function lines(list, depth) {
  const q = '> '.repeat(depth), blank = depth ? '> '.repeat(depth).trimEnd() : '';
  const put = s => say(q + s, blank);
  for (const l of list) {
    if (l.ask) {
      const a = l.ask;
      put('▶ **Chỗ này bạn tự hỏi** (gõ câu hỏi, làm cử chỉ, hoặc đưa một mẩu giấy). Hỏi trúng chuyện nào thì nghe chuyện đó:');
      for (const t of a.topics) {
        put(t.words.length ? `**Hỏi về: ${t.words.slice(0, 3).join(', ')}**${t.trust !== undefined ? ' *(phải được tin đủ mới kể)*' : ''}` : `**Đưa giấy: ${(t.of ?? []).map(title).join(', ')}**`);
        if (t.guard) lines(t.guard, depth + 1);
        lines(t.lines, depth + 1);
      }
      for (const g of a.gestures) { put(`**Cử chỉ: ${g.text}**`); lines(g.lines, depth + 1); }
      put('**Hỏi lạc đề:**'); a.vague.forEach(v => lines(v, depth + 1));
      put('**Hỏi quá nhiều, họ nản:**'); lines([...a.restless, ...a.tired], depth + 1);
    } else if (l.show) {
      put('▶ **Bạn chìa một mẩu giấy đang ghim ra:**');
      for (const s of l.show) { put(`**Đưa: ${[...new Set(s.of.map(title))].join(' / ')}**${cond(s)}`); lines(s.lines, depth + 1); }
      put('**Đưa sai:**'); l.else.forEach(e => lines(e, depth + 1));
    } else if (l.choices && l.hold) {
      put(`▶ **Giữ phím hay buông (${l.hold} giây):**`);
      lines(l.choices.flatMap((c, i) => [{ text: i ? 'Nếu buông:' : 'Nếu giữ:' }, c]).filter(x => !x.lines), depth + 1);
      for (const c of l.choices) if (c.lines) { put(`**${c.text || 'buông ra'}**`); lines(c.lines, depth + 1); }
    } else if (l.hold) {
      put(`▶ **Giữ phím hay buông (${l.hold} giây):**`);
    } else if (l.choices) {
      put(`▶ **Bạn chọn${l.limit ? ` (có ${l.limit} giây)` : ''}:**${cond(l)}`);
      for (const c of l.choices) {
        put(`**${c.text}**${cond(c)}${c.instead ? ` → nhưng miệng Khải nói: “${c.instead}”` : ''}`);
        lines(c.lines, depth + 1);
      }
      if (l.silence?.length) { put('**Im lặng tới hết giờ:**'); lines(l.silence, depth + 1); }
    } else if (l.text !== undefined) {
      put(speech(l.who, l.text) + cond(l));
      if (l.doubt) { put('⟂ *Bấm “Khoan đã” đúng chỗ này thì:*'); lines(l.doubt.lines, depth + 1); }
    }
  }
}
function talk(id, heading) {
  if (!has(`data/talk/${id}.json`)) return;
  used.talk.add(id);
  if (heading) say(`#### ${heading}`, '');
  lines(read(`data/talk/${id}.json`).lines, 0);
}

// ───── cắt cảnh ─────
const who = id => !id ? '?' : /^detective|^khai/.test(id) ? 'Khải' : /^an/.test(id) ? 'An' : /^duc/.test(id) ? 'Đức' : /^linh/.test(id) ? 'Linh' : id === 'ns_hanh' ? 'Cô Hạnh' : id === 'ns_vy' ? 'Vy' : id;
function cut(id, heading) {
  if (!has(`data/cutscene/${id}.json`)) return;
  used.cut.add(id);
  const d = read(`data/cutscene/${id}.json`), all = [];
  for (const lane of [{ ...d, character: d.lead }, d.partner, d.third]) for (const e of lane?.events ?? []) {
    const text = e.say ?? e.chat;
    if (text) all.push([e.t, `**${who(lane.character)}:** ${text}`]);
    if (e.voice) all.push([e.t, speech('', e.voice)]);
  }
  all.sort((a, b) => a[0] - b[0]);
  if (heading) say(`#### ${heading}`, '');
  say(`🎬 *Cắt cảnh${d.title ? ` “${d.title}”` : ''}, ${Math.round(d.seconds)} giây.*`, '');
  for (const [, text] of all) say(text, '');
  if (d.choices?.length) say(`▶ **Bạn chọn:** ${d.choices.map(c => c.next ? `${c.text} → *${c.next.replace('nhau_', 'đoạn ')}*` : c.text).join(' · ')}`, '');
}

// ───── giấy tờ, tin nhắn, ký ức ─────
function paper(...ids) {
  for (const id of ids) {
    const d = docs[id];
    if (!d) continue;
    used.doc.add(id);
    say(`📄 **${d.title}** *(${d.site})*`, '');
    for (const l of d.lines) say(`> ${l.ink === 'struck' ? '~~' : ''}${l.t.replace(/[{}]/g, '').replace(/\n/g, ' — ')}${l.ink === 'struck' ? '~~' : ''}${l.spot ? ' *(chỗ soi trong ảnh)*' : ''}  `);
    say('');
  }
}
function message(b) {
  used.beat.add(b.id);
  if (b.kind === 'photo') return say(`🖼️ **Tấm ảnh** — ${b.date ?? ''}${b.back ? `. Mặt sau: “${b.back.replace(/\n/g, ' ')}”` : ''}${b.note ? ` *${b.note}*` : ''}`, '');
  say(`📱 **${b.from}:** ${String(b.text ?? '').replace(/\n/g, ' ')}`, '');
  for (const r of b.replies ?? []) say(`> ▶ “${r.text}” → ${r.answer}  `);
  if (b.words) say(`> ▶ Bạn ghép câu trả lời từ: ${b.words.map(w => w.join(' / ')).join(' + ')} → ${b.answer}  `);
  if (b.missed) say(`> *Không trả lời kịp:* ${b.missed}  `);
  say('');
}
const messagesFor = marks => { const list = beats.filter(b => marks.includes(b.mark) && !used.beat.has(b.id)); if (list.length) { say('#### Điện thoại', ''); list.forEach(message); } };
function echoesFor(marks) {
  const list = spots.filter(s => !used.echo.has(s.id) && s.lines && marks.includes(s.after ?? ''));
  if (!list.length) return;
  say('#### Đi ngang thì ký ức rỉ ra', '');
  for (const s of list) { used.echo.add(s.id); for (const l of s.lines) say(speech('', l) + '  '); say(''); }
}
const chapter = (heading, tag, scene) => say('', '---', '', `## ${heading} \`[${tag}]\``, '', scene, '');
const add = key => { used.fresh.add(key); say(fresh[key], ''); };

// ═════ KỊCH BẢN ═════
/** Đoạn Khải đi một mình: bỏ lời An, Đức trong thoại cũ. */
const alone = o => Array.isArray(o) ? o.filter(x => !(x && (x.who === 'An' || x.who === 'Đức'))).map(alone) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, alone(v)])) : o;
function solo(id, heading) { used.talk.add(id); say('#### ' + heading, ''); lines(alone(read(`data/talk/${id}.json`).lines), 0); }
const act = (name, goal) => say('', '---', '', '# ' + name, '', goal, '');
const scene = (name, tag, text) => say('', '## ' + name + ' `[' + tag + ']`', '', text || '', '');

say('# TỚI NHÀ NHỚ NHẮN — kịch bản đầy đủ, từ login tới kết', '',
  'Đọc từ trên xuống là đúng thứ tự chơi. `[CÓ]` đã chơi được (thoại trích nguyên văn) · `[SỬA]` có rồi, sẽ làm lại · `[MỚI]` chưa dựng.', '',
  '**Ký hiệu:** **Tên:** lời nói · *chữ nghiêng* là dẫn cảnh · ▶ chỗ bạn quyết định, khối thụt vào ngay dưới là chuyện xảy ra nếu chọn câu đó · ⟂ ngắt lời · 📱 tin nhắn · 📄 giấy tờ · 🎬 cắt cảnh.', '',
  '⚠️ Lộ hết cốt truyện. Người chơi không bao giờ được đọc.', '');
add('SODO');

act('HỒI I — CÒN NHAU', '*Người chơi tưởng đây là game về đời một thằng streamer và hai đứa bạn.*');
scene('1. Vào game', 'CÓ'); add('LOGIN');
scene('2. Sống trong phòng', 'CÓ', 'Vài ngày đầu không ai bắt làm gì. Khải sống, lên sóng, tin nhắn lạ tới lẻ tẻ.');
say('#### Vụ án khán giả đố trên sóng', '');
for (const c of read('data/story/tham_tu.json').cases) say(`**${c.title}.** ${c.intro ?? ''}${c.right ? ` *Đáp án: ${c.right}*` : ''}`, '');
echoesFor(['']);
say('#### Tin tới rải rác nhiều ngày: `mây_trắng` và tấm ảnh', '');
beats.filter(b => !b.mark && !b.id.startsWith('nhom_')).forEach(message);

scene('3. Sinh nhật 26 tuổi', 'SỬA', '**Cảnh.** Khuya, bàn nhậu trước tiệm sửa xe của An: dây đèn vàng, ghế nhựa đỏ, hột vịt lộn, bánh kem giấu dưới gầm bàn.');
messagesFor(['nhau']); add('NHAU2');
for (const id of ['1', '2a', '2b', 'tha', '3a', '3b', '4a', '4b', 'cung', 'dui', 'ho', '5', '6', '6b', '7', '8a', '8b', '9a', '9b']) cut('nhau_' + id, `Đoạn ${id}`);
talk('an_ke', 'Ghé An đang rửa tay ngoài tiệm (đi lúc nào cũng được)');
talk('tu', 'Bà Tư bán hột vịt, má An'); talk('bun', 'Cô bán bún đầu chợ'); talk('cho', 'Chị bán hàng ở chợ'); talk('banh_bo', 'Sạp bánh bò');
echoesFor(['nhau']);

scene('4. Cuối hành lang bên trái', 'CÓ', '**Cảnh.** Sáng, An lôi cả đám đi. Nhà cô Hạnh cổng xanh: phòng khách, bàn thờ, cầu thang, phòng Linh còn nguyên.\n\n**Đây là lúc người chơi biết Linh đã chết bảy năm.**');
messagesFor(['anh_tho']); cut('anh_tho', 'Tấm hình sau ba cây nhang'); cut('chia_tay', 'Gốc bàng: ngày chia tay, lớp Mười hai');

act('HỒI II — NGƯỜI QUANH CÔ', '*Người chơi nghi: Minh, rồi người lạ nào đó.*');
scene('5. Bảng ghim và người thứ nhất', 'CÓ', '**Bạn làm:** ghim giấy, đọc, căng chỉ đỏ, qua cầu gặp Minh, rồi vào trong tiệm hỏi tiếp.');
messagesFor(['dieu_tra']); paper('khai_tu', 'so_linh', 'tin_bao');
talk('minh', 'Gặp Minh trước cửa'); talk('minh_trong', 'Vào trong tiệm'); add('MINH2');
talk('ao_mua', 'Cái áo mưa vàng'); paper('tin_minh', 'anh_gio'); messagesFor(['xong_minh']); talk('ran_1', 'An gọi lại ăn trứng');
echoesFor(['dieu_tra', 'lech_bang']);

scene('6. Ba thằng núp góc', 'CÓ', '**Cảnh.** Phố trước phòng giao dịch: tấm bảng khai trương, chồng két, xe ba gác, xe bánh mì, ghế đá.');
talk('rinh', 'Ngồi xuống cạnh An và Đức');
const tail = read('data/tail/vy.json');
say('#### Theo Vy', '', '**Bạn làm:** đi theo, giữ khoảng cách; đứng yên thì tự ngồi thụp; cô ngoái lại thì phải có vật che; bấm chụp (5 kiểu). Bị thấy lâu thì lộ sớm.', '');
for (const p of tail.path) { if (p.say) say(speech('', p.say), ''); if (p.sight) say(`📷 *Chụp ở đây được:* ${p.sight.text}`, ''); }
say(`📷 *Chụp đúng lúc cô ngoái lại:* ${tail.turned.text}`, '', `**Cô sắp ngoái:** ${tail.warn.join(' · ')}`, '', `**Cô đang nhìn:** ${tail.tense.join(' · ')}`, '', `**Đi chậm quá:** ${tail.lost.join(' · ')}`, '', '**Đi hết đường thì mất dấu:**', '');
say(...tail.gone.map(s => speech('', s) + '  '), '');
cut('bat_qua_tang', 'Bị bắt quả tang'); talk('vy', 'Nói chuyện với Vy'); paper('ghi_am'); messagesFor(['xong_vy']);
talk('giup_1', 'Đức đem biên bản photo tới'); paper('bien_ban'); echoesFor(['xong_vy', 'lech_cau']);

act('HỒI III — BÊN KIA CẦU', '*Người chơi nghi: anh pha chế. Và thương ba đứa này.*');
scene('7. Thuê phòng', 'MỚI'); add('C15b');
scene('8. Hát tới sáng', 'MỚI'); add('C15c');
scene('9. Đêm nằm chiếu', 'MỚI'); add('C15d');
scene('10. Bàn số bảy', 'CÓ', '**Cảnh.** Quán Mưa: quầy gỗ, cây cột, bàn khuất sau cột, cửa sổ mưa.');
talk('ngoi_ban_bay', 'Kéo ghế bàn góc'); talk('loan', 'Cô Loan'); paper('so_xanh', 'cham_cong', 'trang_so');
messagesFor(['gap_loan', 'xong_loan', 'ran_2']); talk('ran_2', 'An bán xe'); talk('gio_ngoai', 'Đám giỗ ông ngoại An'); talk('giup_2', 'Ba đứa một xe đi tìm người'); echoesFor(['gap_loan']);
scene('11. Người đứng ca', 'CÓ', '**Cảnh.** Xe cà phê của Hậu.');
talk('hau', 'Hậu, xe cà phê'); paper('so_no'); messagesFor(['gap_hau', 'xong_hau']); echoesFor(['gap_hau', 'dem_1']);
scene('12. Mỗi đứa một việc', 'MỚI'); add('C16b');

act('HỒI IV — MỘT MÌNH', '*Người chơi nghi: kẻ đứng đầu hẻm. Lần đầu thấy có gì đó không ổn với chính Khải, nhưng chưa rõ.*');
scene('13. Cái nơ trắng, chỉ Khải thấy', 'MỚI'); add('C16c');
scene('14. Cô gái ở bến xe', 'SỬA', 'Đi một mình, không có An và Đức.');
solo('co_chin', 'Cô chủ tạp hoá'); paper('trang_thao'); solo('goi_thao', 'Gọi số trên trang'); solo('thao', 'Gặp Thảo ở bến xe'); paper('ve_xe', 'anh_quan'); messagesFor(['gap_thao', 'xong_thao', 'ran_3']); echoesFor(['xong_thao']);
scene('15. An quay lại', 'MỚI'); add('C17b');

act('HỒI V — PHÁ XONG ÁN', '*Người chơi chắc chắn: là Minh.*');
scene('16. Giảng đường', 'CÓ', '**Cảnh.** Phòng khoa thầy Quân, giảng đường cô Nga. An đi cùng trở lại.');
talk('quan', 'Thầy Quân'); paper('trang_quan', 'trang_tamsu', 'anh_dalat', 'don_nhap', 'tin_in', 'so_sim');
talk('nga', 'Cô Nga'); paper('phieu_hoi', 'the_muon', 'sach_tamly'); messagesFor(['xong_quan', 'xong_nga']); echoesFor(['so_khach_x', 'dem_2']);
scene('17. Gỡ từng người', 'MỚI'); add('GO');
scene('18. Bảng buộc tội', 'MỚI'); add('BUOCTOI');
scene('19. Phá xong án', 'MỚI'); add('MUNG');
scene('20. Cú lật', 'MỚI'); add('LAT');

act('HỒI VI — AI NHẮN', '*Lúc này người chơi mới nhìn lại nhóm bạn.*');
scene('21. Ai lấy giấy', 'MỚI'); add('C17c');
scene('22. Tiệm trả mặt bằng', 'CÓ'); talk('ran_3', 'Ba đứa cãi nhau');
scene('23. Giọng văn', 'CÓ', '**Cảnh.** Bếp nhà Khải. Đức rửa chén, vòi mở lớn. An đứng dựa cửa.');
paper('bai_1', 'bai_2', 'bai_3', 'bai_4', 'tap_duc', 'so_truc'); talk('duc', 'Đối chất Đức'); messagesFor(['xong_duc', 'dung_tro']); echoesFor(['xong_duc', 'dem_3']);
say('', '### Ba hiệp `[MỚI]`', ''); add('C19b');
scene('24. Viên gạch', 'CÓ', '**Cảnh.** Phòng số 2 dựng lại theo trí nhớ, đúng tới viên gạch mẻ. Bà Sáu đứng nép ngoài cửa. *Ở đây Hậu được gỡ.*');
talk('sau', 'Bà Sáu'); paper('hop_dong', 'soi_day', 'so_khach'); messagesFor(['gap_sau']); talk('ran_4', 'An hỏi'); echoesFor(['so_khach', 'gap_sau', 'xong_tro']);
scene('25. An nói', 'MỚI'); add('C20b');
scene('26. Mẹ', 'CÓ', '**Cảnh.** Hiên nhà mẹ, chiều. Sau đó đường về đêm, đồng hồ dừng ở 23:47.');
talk('me'); messagesFor(['xong_me']); echoesFor(['xong_me']);

act('HỒI VII — TỚI NHÀ', '*Người chơi nhớ ra cùng lúc với Khải.*');
scene('27. Ngăn kéo', 'CÓ', '**Cảnh.** Phòng Khải. Ngăn dưới cùng, bảy năm chưa mở.'); talk('ngan_keo');
scene('28. Dưới gầm cầu thang', 'CÓ', '**Cảnh.** Kho tối, một sợi dây kẹp bảy tấm ảnh.'); talk('mo_kho'); cut('ket_doi_mat', 'Kho ảnh');
say('', '### Đốt hay giữ `[MỚI]`', ''); add('C23b');
scene('29. Cổng xanh và nghĩa trang — Kết A, Tới nhà', 'CÓ', '**Cảnh.** Sáng sớm cô Hạnh quét sân. Rồi nghĩa trang, trời đổ mưa.');
talk('cong_xanh'); cut('ket_nghia_trang', 'Nghĩa trang');
say('#### Màn chữ cuối', ''); for (const l of read('data/story/ket.json').lines) say(l.text + '  ');
scene('30. Năm kết còn lại', 'MỚI'); for (const k of ['KETB', 'KETC', 'KETD', 'KETE', 'KETF']) add(k);
say('---', ''); add('COVI');

fs.writeFileSync(path.join(root, 'docs/kich_ban_day_du.md'), out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n');
const rest = (name, all, set) => { const left = all.filter(x => !set.has(x)); if (left.length) console.log('Chưa đưa vào', name + ':', left.join(' ')); };
const ids = dir => fs.readdirSync(path.join(root, 'data', dir)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
rest('thoại', ids('talk'), used.talk); rest('cắt cảnh', ids('cutscene'), used.cut); rest('giấy', Object.keys(docs), used.doc);
rest('tin', beats.map(b => b.id), used.beat); rest('ký ức', spots.filter(s => s.lines).map(s => s.id), used.echo); rest('đoạn mới', Object.keys(fresh), used.fresh);
console.log(out.length, 'dòng', out.join('\n').split(/\s+/).length, 'chữ');

// Lời thoại và mốc chương của cuộc điều tra, viết theo docs/tieu_thuyet.md chương 14–24 (trong game đánh số lại từ 1).
// Chạy: node scripts/viet_chuong.cjs rồi gõ load. Sửa lời ở đây, không sửa tay file sinh ra.
// Quy tắc: trong game không câu nào nói thẳng thay người chơi trước chương 22.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), OUT = path.join(root, 'data', 'talk');
fs.mkdirSync(OUT, { recursive: true });
const { dien } = require('./net_mat.cjs');

// "Tên: lời" một dòng; [câu chọn, ...lời theo sau] là một chỗ cho người chơi chọn.
// { show: [{ of: [tờ hoặc tờ:dòng], need?, done?, lines }], else: [[...]] } là chỗ chìa một mẩu đang ghim ra cho người ta coi.
const line = s => { if (s.text !== undefined || s.ask) return s; const hidden = typeof s === 'string' && s.match(/^!(\S+) /); if (hidden) return { not: hidden[1], ...line(s.slice(hidden[0].length)) }; if (s.show) return { show: s.show.map(o => ({ ...o, lines: o.lines.map(line) })), else: s.else.map(l => l.map(line)) }; const need = typeof s === 'string' && s.match(/^\?(\S+) /); if (need) return { need: need[1], ...line(s.slice(need[0].length)) }; if (Array.isArray(s)) return { choices: s.map(([head, ...then]) => { const { text, need: only, not } = line(head); return { text, ...(not ? { not } : {}), ...(only ? { need: only } : {}), lines: then.map(line) }; }) }; const i = s.indexOf(': '); return i < 0 || i > 14 ? { who: '', text: s } : { who: s.slice(0, i), text: s.slice(i + 2) }; };
/** "Câu chọn ⇒ câu nói ra": người chơi chọn một đằng, miệng Khải nói một nẻo. */
const swap = l => {
  for (const c of l.choices ?? []) {
    const [said, instead] = c.text.split(' ⇒ ');
    if (instead) Object.assign(c, { text: said, instead });
    c.lines.forEach(swap);
  }
  l.silence?.forEach(swap);
  return l;
};
const ready = l => typeof l === 'object' && !Array.isArray(l) && (l.choices || l.cam || l.limit || l.ask) ? l : line(l);
/** Mục đầu tiên là { doubts: [...] } thì câu nào của người ta cũng ngắt lời được. */
const talk = (id, mark, ...lines) => fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ mark, ...(lines[0]?.doubts ? { doubts: dien(lines.shift().doubts.map(line)) } : {}), lines: dien(lines.map(ready).map(swap)) }, null, 1) + '\n');
/** Nói xong thì chiếu luôn một cắt cảnh. */
const film = (id, map, cutscene) => { const file = path.join(OUT, id + '.json'); fs.writeFileSync(file, JSON.stringify({ film: { map, cutscene }, ...JSON.parse(fs.readFileSync(file, 'utf8')) }, null, 1) + '\n'); };
const { hold, cam } = require('./viet_ap_luc.cjs')(talk, line);
const hoi = require('./viet_hoi.cjs')(line), { say } = hoi;
require('./viet_canh_moi.cjs')(talk, line, hoi);
/** Lúc mới bị lôi ra: hai đứa kia đứng thẳng hàng, giơ tay. */
const LINED = { An: { act: 'GIO_HAI_TAY', feel: 'CUOI_GUONG' }, 'Đức': { act: 'GIO_HAI_TAY', feel: 'SO_HAI' } };

talk('minh', 'gap_minh',
  'Minh đang lau một cái quạt máy. Nghe tới tên Linh, mặt anh đổi hẳn.',
  'Minh: Đi đi. Tao không muốn dính gì tới chuyện đó nữa.',
  [['“Chuyện gì?”', 'An: Chuyện gì? Nói rõ coi.'], ['“Tôi chỉ hỏi về Linh.”', 'Khải: Tôi chỉ hỏi về Linh thôi.', 'Minh: Ai tới cũng nói “chỉ”.']],
  'Cánh cửa sắt kéo xuống nửa chừng thì dừng. Minh nhìn từng đứa một.',
  'Minh: Ai biểu tụi bây tới?',
  'An: Không ai biểu. Ông sợ ai dữ vậy?',
  'Minh: …',
  'Cửa đóng sầm.',
  'An: Thằng này giấu cái gì đó.',
  'An: Năm đó tao nghe người ta đồn nó la con Linh om sòm ngoài tiệm.');

// ba đứa núp trước phòng giao dịch, bàn kế hoạch; xong thì bắt đầu theo Vy (data/tail/vy)
talk('rinh', 'rinh',
  '?buoc_vy Vy: Ông nêu tên tui xong rồi còn đi theo tui?',
  say('An: Cúi xuống. Cúi nữa. Cái đầu mày cao quá.', '', 'NGHIEM_NGHI'),
  say('Đức: Sao không vô hỏi thẳng cho rồi?', '', 'KHO_CHIU'),
  say('An: Hỏi thẳng thì cổ đóng cửa cái rầm như thằng Minh. Phải coi cổ đi đâu, gặp ai trước đã.', '', 'QUYET_TAM'),
  say('An: Tao cá là thằng sửa quạt. Nhắc tên con nhỏ cái mặt nó đổi màu.', '', 'NGHI_NGO'),
  [['“Tao đi đầu. Tụi bây cách tao vài bước.”', 'Khải: Cách cổ hai chục bước. Đừng nhìn gáy người ta, nhìn gót giày. Người ta biết khi bị nhìn gáy.', say('An: Sao mày rành vậy?', '', 'NGHI_NGO'), 'Khải: …Coi phim.'], ['“Tụi mình giống ba thằng ăn trộm quá.”', say('Đức: Giống thiệt.', '', 'CUOI_GUONG'), 'An: Vậy nên mới phải cúi. Cách bao nhiêu thì vừa?', 'Khải: Hai chục bước. Nhìn gót giày thôi, đừng nhìn gáy.', 'An: Coi phim cho cố vô.'], ['“Đức có gì ăn không?”', say('Đức: Có gói bánh tráng.', '', 'XAU_HO'), say('An: Rình người ta mà ăn bánh tráng? Nghe rột rột cả con đường!', 'BIT_MIENG', 'GIAN'), 'Khải: Cách cổ hai chục bước thì không nghe đâu.']],
  say('Đức: Có chuyện gì thì chụp hình lại. Máy mày còn chỗ chừng năm tấm.', 'CAM_MOT_TAY_XEM'),
  say('An: Ra rồi kìa! Áo trắng.', '', 'NGAC_NHIEN'));

talk('vy', 'gap_vy', { doubts: ['Vy: Khoan gì? Tui nói thiệt mà.', 'Vy: Ông làm như công an.', 'Vy: Để tui nói hết đã.'] },
  say('?lo_som Vy: Mới ra khỏi chỗ làm có chút xíu. Theo dõi gì mà dở ẹc.', '', 'KHINH_BI', LINED),
  say('!lo_som Vy: Từ phòng giao dịch tới giờ. Ba cái đầu, một tấm bảng.', '', 'KHINH_BI', LINED),
  say('Vy: Tui bấm số sẵn rồi. Nói nghe coi, mấy ông là ai?', 'CAM_MOT_TAY_XEM', 'NGHIEM_NGHI'),
  { ...line([['“Tụi tui đi thu tiền điện.”', say('Vy: Ba người thu một cái đồng hồ?', 'CHONG_HONG', 'KHINH_BI'), say('Đức: Tại… đồng hồ nặng.', '', 'CUOI_GUONG')], ['“Thằng Đức là chủ mưu.”', say('Đức: Ê!', 'NE_NGUOI', 'SUNG_SO'), say('An: Dạ đúng rồi đó cô. Nhìn mặt nó là biết.', 'CHI_TAY', 'CUOI_KHAY')], ['Giơ hai tay cao thêm chút nữa', say('Vy: Bỏ xuống. Người ta nhìn kìa.', '', 'XAU_HO')], ['“Tụi tui hỏi chuyện về Linh.”', say('Ngón tay cái của Vy dừng lại trên màn hình.', '', 'SUNG_SO')]]), limit: 11, silence: [say('Trong điện thoại, chuông đổ tới tiếng thứ ba.', '', '', { An: { feel: 'HOANG_HOT' }, 'Đức': { feel: 'SO_HAI' } }), 'An: Khải! Nói gì đi cha!'] },
  say('Vy: Khoan. An? An 12A3? Cái thằng ăn hết hũ mứt tết của lớp?', 'CHI_TAY', 'NGAC_NHIEN'),
  say('An: Hũ đó còn có ba miếng mà.', 'GAI_DAU', 'XAU_HO'),
  say('Vy: Alo, dạ không có gì anh. Dạ, tưởng trộm. Dạ, bạn học cũ, còn tệ hơn trộm.', 'CAM_MOT_TAY_XEM', 'CUOI_GUONG', { An: { act: 'CHAP_TAY', feel: 'CUOI_GUONG' }, 'Đức': { act: 'THO_DAI', feel: 'THO_DAI' } }),
  say('Vy: Bảy năm không họp lớp, bữa nay họp sau tấm bảng khai trương.', 'KHOANH_TAY', 'CUOI_KHAY'),
  say('Vy: Muốn biết gì thì hỏi. Hỏi đàng hoàng. Rình người ta coi chừng người ta sợ thiệt đó.', '', 'NGHIEM_NGHI', { An: { act: '', feel: '' }, 'Đức': { act: '', feel: '' } }),
  say('Vy: Hồi đó Linh cũng nói có người đi theo.', '', 'BUON'),
  hoi.vy,
  say('Vy mở một đoạn ghi âm cũ. Có tiếng xe phía sau.', 'CAM_MOT_TAY_XEM', 'BUON'),
  'Linh: Vy ơi, tối nay cho tui ngủ nhờ một bữa được không. Một bữa thôi. Tui không muốn ở phòng.',
  { ...say('Vy: Tui trả lời là kẹt rồi.', '', 'NUOT_NUOC_MAT'), doubt: { mood: 1, mark: 'vy_ket', lines: [line('Khải: Bữa đó bà kẹt gì?'), line('Vy: Kẹt gì đâu. Kẹt cái mùng chưa giăng.')] } },
  'Vy: Tui không kẹt gì hết. Tui nằm coi phim.',
  'Đoạn ghi âm hết. Không ai bấm nghe lại.',
  'An: Nó sợ cái gì ở phòng?',
  'Vy: Nó nói có người biết phòng nó. Nói ra cũng không ai tin, vì người đó hiền lắm.',
  say('Vy: Linh làm thêm ở Quán Mưa, ngay kia. Cô Loan giữ sổ kỹ lắm. Bả nói ngược thì lật sổ ra.', 'CHI_TAY', ''),
  say('An: Người hiền. Đụ má, thằng Minh hiền chớ ai.', '', 'GIAN'),
  say('Vy: Có gì nhắn tui. Đừng có rình nữa. Mấy ông rình dở lắm.', 'VAY_TAY', 'MIM_CUOI'),
  say('Vy: Muốn rình thì mua cái bảng bự hơn.', '', 'NHIN_TRAN'));

talk('ngoi_ban_bay', 'ngoi_ban_bay',
  'Khải đi một mạch tới cái bàn góc sau cây cột, kéo cái ghế quay ra quầy, ngồi xuống.',
  'An: Uống gì?',
  [['“Cà phê sữa. Nhiều sữa.”', 'Khải không nhìn bảng.'], ['“Gì cũng được.”', 'Lúc ly bưng ra, nó tự với tay múc thêm hai muỗng sữa.']],
  'Sau quầy, cô Loan gỡ kính xuống lau, đeo vô, rồi nhìn nữa.');



talk('loan', 'gap_loan', { doubts: ['Cô Loan: Khoan cái gì. Tui nói có sổ sách.', 'Cô Loan: Cậu để tui nói cho hết câu.'] },
  '?buoc_loan Cô Loan: Cậu nói tui làm hại con nhỏ. Tui nuôi nó ba tháng cơm đó.',
  '?buoc_loan_dang Cô Loan: Quán tui từ bữa đó vắng hoe. Đứng đó mà hỏi.',
  '?ngoi_ban_bay Cô Loan bưng bình trà đá ra, ngồi đối diện. Bà nhìn cái ghế trước khi nhìn mặt nó.',
  'Cô Loan: Con Linh hả. Tui cho nó nghỉ. Đừng nhìn tui kiểu đó.',
  'An: Mắc gì cô cho nó nghỉ?',
  'Cô Loan: Vì tui phải giữ cái quán. Đêm nào cũng có điện thoại. Con trai, trẻ, lễ phép lắm. Lễ phép mà tui nổi da gà.',
  'Cô Loan: Bữa cuối nó trả đồng phục giặt sạch, hỏi tui có cần người rửa ly ban đêm không. Rửa ở trong, không ai thấy mặt.',
  'Cô Loan: Tui nói không cần. Tui có cần.',
  hoi.loan,
  'Bà đẩy cuốn sổ bìa xanh lên mặt quầy, kế cuốn chấm công. “Giờ giấc tui ghi hết. Tui già rồi, tui tin giấy hơn tin mình.”',
  'Lúc đứng dậy, Khải đẩy ghế vô ngay ngắn.',
  'Cô Loan: Hồi đó có một cậu hay ngồi đúng chỗ đó, uống đúng món đó. Gầy. Đội nón. Ngồi từ lúc lên đèn, không kêu thêm gì.',
  'An: Gầy. Thấy chưa, gầy!',
  'Cô Loan: Pha chế hồi đó là thằng Hậu. Giờ nó bán xe cà phê ngay dưới kia.');

talk('minh_trong', 'tin_minh',
  '?buoc_minh Minh: Mày tới nữa hả. Bữa trước mày nói tao làm, tao nhớ nguyên văn.',
  '?buoc_minh_dang Minh: Người ta chọi đá bể cái tủ kính. Hỏi lẹ rồi đi.',
  'Minh không đuổi. Anh kéo cửa xuống thêm một nấc, cho hàng xóm khỏi dòm.',
  [['?xong_vy “Nó nói người biết phòng nó hiền lắm.”', 'Minh: Rồi tụi bây nghĩ là tao? Tao còn không biết phòng cổ ở đâu.'], ['“Anh quen Linh sao?”', 'Minh: Cho mượn cái áo mưa. Rồi quen mấy tháng. Rồi tao mệt.']],
  hoi.minh,
  'Minh lấy cái máy cũ trong ngăn quầy, để lên mặt kính, đẩy qua.',
  'Minh: Tự coi đi. Tao đọc tới thuộc rồi.');

// ───── nêu tên một người: mỗi người đáp một kiểu, không ai được game xác nhận ─────
const blamed = (who, private_, public_, posted) => talk('toi_' + who, '',
  ...[['rieng', private_], ['truocmat', public_], ['dang', posted]].flatMap(([way, lines]) => lines.map(t => ({ ...line(t), need: `buoc_${who}_${way}` }))));
blamed('minh',
  ['Khải nói hết một lượt, không ngừng. Minh nghe, tay vẫn lau cái quạt.', 'Minh: Tao treo tấm hình đó để khỏi phải nghe câu này.', 'Minh: Đi về đi.'],
  ['Khải nói giữa tiệm, có người đang đứng mua dây điện.', 'Người khách bỏ cuộn dây xuống, không mua nữa.', 'Minh: …Ừ. Nói cho lớn vô. Cả phường nghe luôn đi.'],
  ['Bài lên lúc chín giờ. Mười giờ đã hai ngàn người coi.', 'Nửa đêm có người gửi hình cửa tiệm Minh: sơn đỏ, chữ viết còn chảy.', 'Vy nhắn một dòng: “Ông làm cái gì vậy?”']);
blamed('vy',
  ['Vy không cãi. Cô nghe hết, rồi cúp máy.'],
  ['Vy đứng nghe hết trước mặt ba thằng. Môi cô run.', 'Vy: Tui nói “bữa nay kẹt”, tui nhận. Cái đó đủ cho tui mất ngủ bảy năm rồi. Đừng nhét thêm vô.'],
  ['Một tiếng sau, trang của Vy khoá.', 'Phòng giao dịch đăng thông báo nhân viên tạm nghỉ.']);
blamed('loan',
  ['Cô Loan lật cuốn sổ, đẩy qua.', 'Cô Loan: Con coi đi. Bữa đó cô đứng quầy tới đóng cửa. Coi xong thì trả lời cô: tối đó con ở đâu?'],
  ['Cả quán ngừng muỗng.', 'Cô Loan: Cô nuôi nó ba bữa một tuần. Còn con, tối đó con ở đâu?'],
  ['Quán Mưa bị chấm một sao liền bốn chục cái.', 'Cô Loan không nghe máy nữa.']);
blamed('hau',
  ['Hậu đứng im. Rồi nó lặng lẽ gấp ghế, chằng thùng đá lên xe.', 'Hậu: Tui đợi bảy năm coi có ai hỏi. Hỏi kiểu này thì thôi.'],
  ['Hậu nhìn quanh mấy người khách.', 'Hậu: Anh nói xong chưa? Nói xong thì tránh cho tui dắt xe.'],
  ['Người ta kéo tới chỗ xe cà phê quay phim.', 'Hôm sau góc đường đó trống.']);
blamed('quan',
  ['Thầy Quân: Em đủ bằng chứng thì ra phường.', 'Thầy mở cửa, đứng đợi.'],
  ['Thầy Quân gọi bảo vệ. Không lớn tiếng.', 'Thầy Quân: Mời mấy cậu này ra. Lần sau tới thì giữ lại.'],
  ['Khoa ra thông báo. Trang trường khoá bình luận.', 'Cô Nga nhắn: “Cậu có chắc không? Ổng có con đang học lớp Chín.”']);

// ───── cái khung có hai tấm ─────
talk('lat_khung', '',
  'Cái khung nặng hơn một tấm hình. Nẹp sau lỏng, có vết móng tay cạy.',
  [['Tháo nẹp', { ...line('Kẹp phía sau có tấm thứ hai. Cũng mâm giỗ, cũng tờ lịch đó, trời tối.'), mark: 'lat_khung' }, { ...line('Đồng hồ chỉ mười một giờ năm. Minh còn đứng bên bàn thờ, mắt díp lại.'), mark: 'thay_2305' }, 'Khải lắp lại, treo đúng chỗ cũ, lệch một chút rồi chỉnh cho thẳng.'], ['Treo lại', 'Khải treo lại. Tay còn nhớ sức nặng của nó.']]);

// ───── khớp hết rồi ─────
talk('pha_an', 'pha_an',
  '!lat_khung An đã ngồi sẵn dưới sàn, mấy tờ giấy bày thành hàng. Đức đứng dựa cửa.',
  '!lat_khung An: Khớp hết rồi. Ổng nói ổng đi giỗ, mà hình chụp mười giờ mấy sáng. Xe hai tiếng là về tới.',
  '!lat_khung Đức: Đúng. Tao cũng nghĩ là nó. Đem lên phường đi.',
  [['!lat_khung Công bố trên kênh', { ...line('Ba ngàn người coi trong một tiếng. Tiền vô nhiều hơn cả tháng.'), mark: 'buoc_minh' }, { ...line('Gần nửa đêm, người ta gửi hình cửa tiệm Minh bị ném đá.'), mark: 'dang_minh' }],
    ['!lat_khung Đem lên phường', { ...line('Cán bộ nhận tập giấy, đóng dấu đến, hẹn một tuần.'), mark: 'buoc_minh' }],
    ['!lat_khung “Để tao coi lại một đêm.”', 'Đức đang cười thì khựng lại.', 'Đức: Coi gì nữa?', 'An: Nó nói coi lại thì để nó coi.']],
  '!lat_khung Tối đó ba đứa ngồi trước tiệm An. Ốc, bia, cái loa rè mở lại bài hát bữa trước.',
  '!lat_khung Đức hát. Lâu lắm rồi mới nghe nó hát, sai nhịp mà không chịu ngừng.',
  '!lat_khung An: Xong rồi đó mày. Từ mai ngủ đi.',
  '!lat_khung Ba giờ sáng, điện thoại rung. Minh gửi một tấm hình, không chữ.',
  { ...line('!lat_khung Cũng mâm giỗ đó, trời tối. Đồng hồ mười một giờ năm. Minh còn đứng bên bàn thờ, mắt díp lại.'), mark: 'thay_2305' },
  '!lat_khung Minh: Tao không định đưa. Đưa thì tụi bây biết tối đó tao ở tuốt dưới quê, bỏ cổ một mình.',
  '!lat_khung Sợi chỉ còn thừa trong tay. Phải làm gì với cái tên vừa nói ra?',
  [['!lat_khung Nhắn xin lỗi Minh', { ...line('Minh: Xin lỗi xong thì kiếm cho ra.'), mark: 'xin_loi_minh' }],
    ['?dang_minh Gỡ bài trên kênh', { ...line('Bài xuống. Một nửa người theo dõi đi theo nó. Tiền phòng tháng này thành chuyện thật.'), mark: 'go_bai' }],
    ['!lat_khung Để nguyên', { ...line('Khải tắt màn hình. Sáng ra, tiệm Minh dán giấy sang mặt bằng.'), mark: 'minh_dep' }]],
  '?lat_khung An đã ngồi sẵn dưới sàn, mấy tờ giấy bày thành hàng.',
  '?lat_khung An: Khớp hết rồi, là thằng Minh. Hình chụp buổi sáng, chiều nó thừa sức về.',
  '?lat_khung Khải rút trong hồ sơ ra tấm thứ hai, đặt đè lên tấm thứ nhất. Mười một giờ năm.',
  '?lat_khung An: Mày có cái này hồi nào?',
  '?lat_khung Khải: Từ bữa ở tiệm nó.',
  '?lat_khung Đức nhìn Khải rất lâu.',
  '?lat_khung An: Được. Mày nhìn kỹ hơn tao. Vậy ai nhắn tin dọa nó?');

talk('ao_mua', '',
  'Cái áo mưa vàng, loại phát không theo nồi cơm điện.',
  '?tin_minh Minh: Cổ trả lại, gấp vuông vức. Tao không dám mặc, cũng không dám bỏ.');

talk('hau', 'gap_hau', { doubts: ['Hậu: Khoan… khoan gì anh?', 'Hậu: Tui nói thiệt đó.'] },
  '?buoc_hau Hậu: Anh còn dám ghé? Uống thì trả tiền, hỏi thì tui nghĩ lại.',
  'Nghe tới Linh, Hậu đứng khựng, ca sữa rót tràn ra ngoài. Trong ngăn xe, bọc ni lông, có một cái bảng tên: LINH.',
  [['Hỏi về cái bảng tên', 'Khải: Sao anh còn giữ cái này?'], ['Để An hỏi', 'An: Sao mày giữ cái này?']],
  'Hậu: Tại không có ai giữ!',
  'Hậu: Cổ mượn tui hai triệu, hẹn tháng Bảy trả. Người tính chết không ai hẹn tháng Bảy.',
  'Hậu: Tui nói với công an vậy. Ảnh cười, nói em trai đọc nhiều truyện quá.',
  'Hậu: Máy cổ mà kêu đúng hai tiếng liền nhau là vai cổ rụt lại.',
  [['“Tối đó anh ở đâu?”', 'Hậu: Đứng ca. Sổ chấm công còn ở quán đó.', 'Hậu nhìn xuống ca sữa.'], ['“Còn ai biết chuyện này?”', 'Hậu: Thảo, đứng ca tối. Đúng bữa đó nó nghỉ luôn, về Cái Bè. Tui không có số.']],
  hoi.hau,
  'Hậu quay đi lau xe. Cuốn sổ tay để hờ trên nắp thùng đá.',
  'Hậu: Thảo hồi đó bán khô cá trên mạng, nghe đâu giờ còn bán.');

talk('goi_thao', 'hen_thao',
  'Đổ chuông năm tiếng.',
  'Thảo: Dạ khô Thảo Cái Bè nghe.',
  [['“Tôi hỏi về Linh.”', 'Bên kia có tiếng con nít. Rồi tiếng đóng cửa.'], ['“Cho tôi đặt nửa ký khô.”', 'Thảo: Anh lấy loại nào… Mà giọng anh quen quen.', 'Khải: Tôi hỏi về Linh.']],
  'Thảo: Tui đợi có người hỏi. Lâu quá tui tưởng khỏi đợi rồi.',
  'Thảo: Thứ Bảy, bến xe miền Tây. Đừng gọi số này nữa.');

talk('thao', 'gap_thao',
  'Thảo đứng giữ túi, mắt canh đứa nhỏ đang ăn bánh ở ghế chờ phía trong. Thấy người xăm trổ thì định bỏ đi, nghe tên Linh thì đứng im.',
  'Thảo: Một tối dọn quán, đèn tắt hết, nó nói: “Thảo, nếu tui có chuyện gì, bà đừng tin là tui tự làm. Tui còn mẹ.”',
  [['“Sao chị không nói với ai?”', 'Thảo: Tui hai mươi tuổi. Lỡ có người làm thật, thì người đó biết nó làm ở đâu, chắc biết luôn tui.'], ['“Chị về quê đúng bữa đó.”', 'Thảo: Chín giờ sáng. Vé tui còn giữ. Tui giữ để tự nhắc là tui bỏ nó lại.']],
  hoi.thao,
  'Chị lấy trong giỏ ra một tấm ảnh, bốn góc còn băng keo, với cái vé xe.',
  'Thảo: Đem đi giùm. Tui để trong nhà không ngủ được.',
  'Đứa nhỏ chạy ra nhìn Khải, đưa cho nó nửa cái bánh. Khải bẻ làm đôi, trả lại một nửa.',
  '!an_di An đứng hút hết hai điếu liền, không nói gì.');

talk('quan', 'mo_tu',
  '?buoc_quan Thầy Quân: Em nói thầy vậy trước người ta. Thầy không quên đâu.',
  'Nghe tên Linh, việc đầu tiên thầy Quân làm là đứng dậy đóng cửa.',
  'Thầy Quân: Chuyện cũ rồi. Hai cậu cần gì thì gửi đơn lên văn phòng.',
  'Tay thầy đặt lên ổ khóa cái tủ sắt, rồi bỏ xuống.',
  { show: [
    { of: ['trang_tamsu', 'bai_4'], lines: ['Thầy Quân: Tôi đọc rồi. Đọc hết hai trăm bình luận.', 'Thầy Quân: Đóng cửa là vì em ấy khóc. Tôi đâu có nói được câu đó với ai.'] },
    { of: ['trang_quan', 'anh_dalat'], lines: ['Thầy Quân: Tối đó tôi ở Đà Lạt. Tôi biết cậu hỏi vì chuyện gì.', 'Thầy Quân: Sáng Chủ nhật về tới, tôi khóa cái tủ này. Tháng sau tôi được biên chế.'] },
    { of: ['thao', 'ghi_am', 'so_no', 'so_linh', 'hau'], done: true, lines: ['Thầy đọc mẩu giấy. Đọc xong, thầy gỡ kính ra, rồi không biết để đâu.', 'Thầy Quân: Em ấy có nói với người khác nữa. Vậy mà tôi cứ tưởng chỉ có mình tôi biết.', 'Ổ khóa kẹt. Thầy vặn tới lần thứ ba mới được.', 'An nhổ xuống ngay cạnh giày thầy, đứng chờ. Thầy không nói gì.', 'Thầy Quân: Hai cậu đọc ở đây. Tôi ra ngoài một lát.'] },
  ], else: [['Thầy Quân: Cái này thì liên quan gì tới tôi?'], ['Thầy nhìn mẩu giấy, rồi nhìn đồng hồ.', 'Thầy Quân: Ai đưa cậu tới đây? Em ấy có nói với ai đâu.']] });

talk('nga', 'xong_nga',
  'Cô Nga đang xóa bảng.',
  'Cô Nga: Mỗi năm tôi dạy sáu trăm em. Tôi không nhớ tên. Tôi nhớ câu hỏi.',
  { show: [
    { of: ['phieu_hoi:1', 'phieu_hoi:2'], done: true, lines: ['Cô Nga: Câu này. Có em ở lại cầm phấn giùm tôi, hỏi xong thì đứng im rất lâu.', 'Cô Nga: Tôi nói đừng cố làm cho họ hiểu. Hãy giữ khoảng cách, và nhờ người khác.'] },
    { of: ['phieu_hoi:3', 'phieu_hoi:5'], lines: ['Cô Nga: Cậu này không có tên trong lớp. Dự thính, bàn cuối, chép bài kỹ hơn sinh viên của tôi.', 'Cô Nga: Có bữa cậu ấy ở lại xếp ghế.'] },
    { of: ['tin_in', 'don_nhap', 'so_linh', 'ghi_am'], lines: ['Cô Nga: Người viết mấy câu này không thấy mình đang dọa ai. Cái đó mới khó.', 'Cô Nga: Hộp phiếu năm đó còn trên bàn. Tôi không vứt câu hỏi của ai hết.'] },
  ], else: [['Cô Nga: Tôi dạy đại cương thôi, không đoán được.'], ['Cô Nga: Hồi đó em ấy có bỏ câu hỏi vô hộp không?']] },
  [['“Đứa làm chuyện này giờ chắc mất ăn mất ngủ?”', 'Cô Nga: Chưa chắc. Có người chịu không nổi thì đầu óc cất nó đi. Họ sống bình thường, có khi còn tử tế.', 'Cô Nga: Có điều cái gì cất đi vẫn rỉ ra. Một thói quen. Một món đồ không dám vứt.', 'Khải: Ghê vậy.'], ['“Cảm ơn cô.”', 'Cô Nga: Cậu nhớ ngủ. Cậu nhìn như lâu rồi chưa ngủ.']],
  'Cô Nga: …Cậu có học tôi hồi nào chưa?',
  'Điện thoại rung. Vy gửi bốn tấm ảnh chụp màn hình, không kèm chữ nào.');

talk('co_chin', 'mo_so_sim',
  'Cô chủ tiệm: Mua gì em?',
  { show: [
    { of: ['don_nhap:5', 'tin_in', 'so_xanh', 'tin_minh', 'trang_so'], done: true, lines: ['Cô chủ tiệm: Số này lô của tiệm mình nè. Hồi đó má chồng chị còn, bả bán cái gì cũng ghi.', 'Cô chủ tiệm: Chị mới về đây ba năm, chị đâu biết ai với ai.', 'Cô kéo dưới gầm quầy lên một cuốn tập bìa ố dầu, để đó cho coi.'] },
  ], else: [['Cô chủ tiệm: Cái này chị chịu. Có cái gì ghi số má không?'], ['Cô chủ tiệm: Thôi mua giùm chị gói mì đi.']] });

talk('duc', 'xong_duc',
  'Đức đang rửa chén. Vòi nước mở lớn. An đứng dựa cửa bếp.',
  'Đức: Về rồi hả. Cơm còn trong nồi đó.',
  { show: [
    { of: ['bai_1', 'bai_2', 'bai_3', 'bai_4'], not: 'dua_bai', lines: [{ text: 'Đức liếc qua, rồi rửa lại cái chén vừa rửa xong.', mark: 'dua_bai' }, 'Đức: Ờ, tao có đọc. Hồi đó cả trường đọc.', 'Đức: Ai viết chẳng được. Câu ngắn thì đứa nào không viết được.'] },
    { of: ['bai_1', 'bai_2', 'bai_3', 'bai_4'], need: 'dua_bai', lines: ['Đức: Mày đưa rồi. Rồi sao?'] },
    { of: ['tap_duc'], not: 'dua_bai', lines: ['Đức: Trời, mày còn giữ cuốn này. Dở ẹc.', 'Tay nó dừng lại dưới vòi nước.'] },
    { of: ['tap_duc'], need: 'dua_bai', done: true, lines: ['Khải để hai thứ cạnh nhau trên bệ bếp. Không ai nói gì một lúc.', 'Cái chén tuột khỏi tay Đức, vỡ trong bồn.', 'An xách cổ áo Đức ấn vô tường, đúng cái kiểu năm lớp Bốn. Rồi nó khựng lại, và buông ra.', 'Đức: Tao viết. Bốn bài. Bảy năm nay đêm nào tao cũng xóa lại một lần.'] },
    { of: ['tin_minh'], lines: ['Đức nhìn hai dấu chấm cuối câu rất lâu.', 'Đức: …Ừ. Mấy tin gửi thằng sửa quạt là tao.', 'An: Mày quen nó hồi nào?', 'Đức: Không quen. Tao chỉ cần nó đừng lại gần.', 'Đức: Mấy tin khác thì đừng hỏi tao.'] },
    { of: ['so_sim'], lines: ['Đức: Mắt kiếng thì cả phường này thiếu gì.', 'Đức: …Tao có mua giùm một lần. Bạn nhờ thì mua.', 'An: Bạn nào?', 'Đức không trả lời. Nó nhìn Khải.'] },
    { of: ['so_truc'], lines: ['Đức: Ai cho mày coi cái đó?', 'An: Ai gọi mày lúc mười một giờ năm mươi?', 'Đức: Nó không nói gì hết. Nó chỉ báo là về tới rồi.'] },
  ], else: [['Đức: Đưa tao coi cái này chi?'], ['Đức: Tao không biết. Mày lau giùm cái bàn đi.'], ['An: Đưa thứ khác coi.']] },
  'Đức: Rồi. Giờ tao hỏi. Mày. Tối mùng bảy tháng Sáu, mày ở đâu?',
  [['“Ở nhà.”', 'Khải: Tao ở nhà.'], ['“Tao không nhớ.” ⇒ Tao ở nhà.'], ['“Mày đừng có lảng.” ⇒ Tao ở nhà.']],
  'An quay qua nhìn Khải, lâu hơn cần thiết.',
  'Đức: Đó. Giỏi vậy sao không điều tra cái đó?',
  'Khải: Sao mày làm vậy?',
  'Đức nhìn nó rất lâu, và cái nhìn đó đổi dần, từ hối lỗi sang một thứ khác.',
  'Đức: Tao biết viết thôi. Mẹ nó bán chè, nó thiếu học phí bao nhiêu, nó sợ cái gì nhất… mấy cái đó tao đâu có biết.',
  [['“Vậy ai nói cho mày?”', 'Đức: Mày hỏi thiệt hả?', 'Đức: …Mày hỏi thiệt.'], ['“Mày đừng có kéo ai vô.”', 'Đức: Được. Tao viết thì tao chịu.', 'Đức: Mày quên đi. Mày quên giỏi lắm.']],
  'Đức: Mày ngừng đi. Tao xin mày. Tao mất việc, tao mất ngủ, tao nuốt cái này bảy năm…',
  [['Dồn tiếp', { ...line('Đức: Được. Mày muốn tới cùng thì tao đi tới cùng.'), mark: 'don_duc' }],
    ['Tắt vòi nước, ngồi xuống nền bếp đợi', 'Im rất lâu.', 'Đức: …Mày không hỏi nữa hả.', 'Khải: Chừng nào mày nói được thì nói.', { ...line('Đức lau tay, cất dao lên giá, đủ năm cây.'), mark: 'doi_duc' }, 'Đức: Đừng mở cái ngăn đó một mình. Kêu tao.']],
  'Đức: Tụi bây cứ đi tới cuối đi. Tới cuối thì có ba đứa mình ở đó, chớ có ai đâu.',
  'An mở cửa. Đức đi ra, không lấy áo khoác.',
  '?don_duc Đi ngang giá dao, nó vuốt lại cho mấy cái cán thẳng hàng. Thiếu một cây.',
  'An lượm từng miếng chén bể. Nó lượm rất kỹ, như sợ sót.',
  'An: Còn cái phòng trọ. Chưa ai vô lại đó.');

talk('sau', 'gap_sau',
  'Bà Sáu: Sao cậu biết chỗ đó có viên gạch mẻ? Tui thay nguyên cái nền từ năm đó rồi.',
  [['“Đoán. Nền cũ hay mẻ mà.”', 'An: Nó làm nghề đoán mò đó cô.'], ['Không trả lời', 'Căn phòng im tới mức nghe tiếng nước rỏ.']],
  'Bà Sáu: Tối đó tui thấy một cậu tới lúc nhá nhem. Gầy nhom, cúi gằm, xách bịch bánh mì. Gần nửa đêm mới đi.',
  'Bà Sáu: Đó là lần đầu tui thấy vô được trong phòng. Chớ đứng ngoài đầu hẻm thì tui thấy hoài.',
  '?gap_hau An: Cô có thấy anh nào bán cà phê không?',
  '?gap_hau Bà Sáu: Có một anh, đứng ngoài cổng chừng năm phút rồi về. Lúc đó cậu kia còn ở trong.',
  'Bà Sáu: Người ta ghi sao thì tui ký vậy. Có một chuyện tui nói mà không ai chép.',
  'Bà Sáu: Cái ghế. Sáng đó cái ghế nằm trong gầm bàn, đẩy vô ngay ngắn. Vậy thì ai đẩy?',
  'An: Bà có nói với công an không?',
  'Bà Sáu: Có chớ. Người ta kêu chắc tui đẩy mà tui quên. Tui già chớ tui đâu có lẫn.',
  hoi.sau,
  'Bà mở hộp bánh, lấy ra một khúc dây dù xanh, thứ dây người ta cột thùng sách.',
  'Bà Sáu: Nút gì mà cả xóm này không ai gỡ ra. Tìm không thấy cái đầu dây nằm đâu. Phải cắt.',
  [['Cầm khúc dây lên', 'Ngón tay cái của Khải tự lần tới một chỗ, đẩy nhẹ. Đầu dây ló ra.', 'Nó nhét trở vô trước khi ai kịp thấy.'], ['Không đụng vô', 'Khải bỏ hai tay vô túi áo. Trong túi, ngón tay nó đang quấn ba vòng quanh không khí.']],
  'Trên đường về, Khải ngửi thấy mùi sữa, mà quanh đó không ai bán gì có sữa.');

talk('me', 'xong_me',
  'Mẹ đang gấp quần áo ngoài hiên.',
  'Khải: Năm đó mẹ đi đám ai?',
  'Tay mẹ dừng giữa cái áo. Bà gấp cho xong, vuốt thẳng, đặt lên chồng, rồi mới trả lời.',
  'Mẹ: Mẹ đã mất một người. Mẹ không chịu mất người nữa.',
  [['“Con hỏi mẹ đi đám ai.”', 'Mẹ: Con hỏi chi, con biết rồi mà.'], ['“Mẹ biết từ hồi nào?”', 'Mẹ: Con biết trước mẹ.']],
  'Mẹ: Cái quần bữa đó con mặc, hai đầu gối dính bột gạch. Mẹ giặt rồi.',
  'Mẹ: Giặt xong mẹ mới nghe tin.',
  'Bà vô buồng, đóng cửa. Trong đó có tiếng mõ.',
  'Tối đó, bà Sáu đem tới tiệm An một cuốn sổ. Bà không chịu gặp Khải.',
  'Cái ngăn kéo dưới cùng trong phòng mình, bảy năm rồi chưa mở.');

talk('ngan_keo', 'xong_ngankeo',
  'Cái điện thoại cũ nằm ngay ngắn, dây sạc quấn đúng ba vòng kế bên.',
  [['Cắm sạc', 'Cái quạt kêu lạch cạch ở nấc số hai. Màn hình sáng.'], ['Đóng ngăn kéo lại', 'Tay đóng được nửa chừng thì tự mở ra. Bàn tay nhớ. Nó cắm sạc. Màn hình sáng.']],
  'Linh · 18:02: Qua đi. Nói lần cuối.',
  'Tui · 18:05: Ờ. Tui qua.',
  cam('Mùi sữa. Nền gạch lạnh. Mấy thùng sách của Linh mới cột được một nửa.', { vertigo: 0.35, hit: 0.3 }),
  cam('Linh: Ông về đi. Lần này tui không chờ ông nhắn nữa.', { vertigo: 0.35 }),
  cam('Cuộn dây cột thùng nằm kế bên. Tay nó cầm sợi dây từ lúc nào.', { vertigo: 0.4, push: 0.15 }),
  { ...hold(4, ['nắm chặt', 'Cái hất tay.', 'Hai bàn tay vẫn còn nắm.'], ['', 'Bạn buông ra rồi.', 'Bảy năm trước thì không.', 'Cái hất tay.']), cam: { vertigo: 0.45, tilt: 5 } },
  cam('Viên gạch mẻ góc cấn vô đầu gối.', { tilt: 7, push: 0.3 }),
  cam('Rồi im. Im tới mức nghe được cái quạt phòng bên.', { tilt: 7, push: 0.36 }),
  cam('Lúc đó trong phòng có thêm một người nữa. Người đó bình tĩnh lắm.', { tilt: 3, push: 0.4 }),
  'Người đó rửa hai cái ly, úp lên kệ. Gấp hai tờ giấy bánh mì cho vuông.',
  'Người đó cột một cái nút, giấu đầu dây vô trong. Nút ba dạy, để giàn không sập.',
  'Người đó làm cho căn phòng kể một chuyện khác.',
  'Trước khi về, người đó đẩy cái ghế vô gầm bàn cho ngay. Quen tay.',
  cam('Tui · 23:47: Tui tới nhà rồi.', { vertigo: 0.45, hit: 0.3 }),
  'Tất cả về cùng một lúc, không thiếu một giây, đúng thứ tự.',
  'Dưới cái điện thoại còn một chìa khóa nhỏ, buộc dây dù xanh. Cái nút không thấy đầu.',
  'Dưới gầm cầu thang có một cánh cửa. Bảy năm ở đây, nó chưa từng hỏi cánh cửa đó để làm gì.');

talk('mo_kho', '',
  'Cánh cửa ván thấp ngang ngực. Ổ khóa không dính một hạt bụi.',
  'Chìa khóa vừa khít. Tất nhiên là vừa khít.',
  [['Mở', 'Mùi nước rửa ảnh. Mùi sữa.'], ['!gat_an Gọi cho An', 'Chuông reo một tiếng thì có người bắt máy.', 'An: Mày đang ở đâu?', 'Khải: Dưới gầm cầu thang.', 'An: Đứng yên đó. Đừng có mở. Tao tới liền.', 'Tay nó đã mở rồi.'], ['?gat_an Gọi cho An', 'Chuông đổ tới hết. Không ai bắt máy.', 'Tay nó đã mở rồi.']],
  'Trong đó tối. Có một sợi dây căng ngang, kẹp đầy ảnh.',
  '!doi_duc Phía sau lưng, bậc cầu thang thứ ba kêu một tiếng. Khải không nghe thấy.',
  '?doi_duc Đức xuống. Trong tay không có dao, chỉ có cái quẹt lửa của An.',
  '?doi_duc Đức: Đốt đi. Đốt là xong. Công an đóng hồ sơ rồi. Mẹ nó tin rồi. Lần này tao quên chung.',
  [['?doi_duc Đốt', { ...line('Ảnh cong mép. Tấm cuối cùng cháy là cái nơ trắng.'), mark: 'dot_anh', film: false }, { ...line('Đen. Tiếng quạt.'), mark: 'het', film: false }],
    ['?doi_duc Giữ', { ...line('Khải gỡ từng tấm, xếp theo thứ tự, không thiếu tấm nào.'), mark: 'giu_anh' }, 'Khải: Đem theo. Cho má nó coi.', 'Đức gật. Nó ngồi bệt xuống, khóc không ra tiếng.']]);
film('mo_kho', 'kho_anh', 'ket_doi_mat');

talk('cong_xanh', '',
  'Cô Hạnh: Trời đất, đi đâu sớm dữ? Tới rồi đó hả con? Vô ăn sáng.',
  '!gat_an Cô Hạnh: Ba đứa đánh lộn hả? Lớn hết rồi mà còn. Đứng đó, bác lấy dầu.',
  '?gat_an Cô Hạnh: Đi có một mình hả con? Hai đứa kia đâu? Thôi đứng đó, bác lấy dầu.',
  '!gat_an An nhìn xuống đất. Đức đứng sau lưng An, đúng một bước, như hồi lớp Bốn.',
  '?gat_an Sau lưng không có ai đứng.',
  'Tới rồi đó hả con.',
  'Chân nó muốn quay đi. Còn kịp: mỉm cười, đặt mọi thứ lại đúng chỗ, cứ để bà tin như cũ.',
  [['!gat_an ?coi_so_truc “Bác ơi. Thằng Đức biết hết. Bác hỏi nó.”', 'Cô Hạnh không hỏi lại. Bà nhìn Đức.', 'Đức đứng đúng một bước sau lưng An. Nó nhìn Khải. Gõ ngón tay lên khung cổng, ba cái.', 'Đức: …Dạ. Con biết.', { ...line('Nó nhận hết. Không kéo theo ai một chữ.'), mark: 'do_duc', film: false }, { ...line('Mấy tháng sau.'), mark: 'het', film: false }],
    ['“Bác ơi. Linh không có tự đi.”', 'Cây chổi trong tay bà dừng lại.'], ['Mỉm cười, quay đi', 'Được ba bước thì nó đứng lại. Phía sau không ai nói đỡ, không ai nắm vai.', 'Khải: Bác ơi. Linh không có tự đi.']],
  '!do_duc Cổng còn mở. Cây nhang đầu ngày vừa bén, khói đi thẳng lên rồi ngoặt ra phía cửa, chỗ có người.',
  '!do_duc Nó hít một hơi, và bắt đầu kể từ đầu, theo đúng thứ tự, lần này không xóa một thứ gì.',
  '!do_duc Bà nghe hết. Bà không đánh, không la. Bà tháo tạp dề, xếp lại làm tư, rồi ngồi xuống bậc thềm.',
  '!do_duc Rất lâu sau bà mới nói được một câu.',
  '!do_duc Cô Hạnh: Con ra ngoài đó nói với nó đi. Nói với bác thì bác nghe rồi.',
  '!do_duc Cô Hạnh: Nói xong thì đi tới chỗ phải tới.',
  '!do_duc Trời kéo mây từ phía chợ.');
film('cong_xanh', 'nghia_trang', 'ket_nghia_trang');

talk('cho', '',
  '?buoc_minh_dang Chị bán hàng: Nghe em đăng thằng sửa quạt lên mạng. Nó sửa giùm cả chợ, chưa lấy ai đồng công.',
  '?buoc_loan_dang Chị bán hàng: Cô Loan khóc ngoài chợ sáng nay. Em coi lại mình đi.', 'Chị bán hàng: Lâu quá mới thấy em ra chợ. Hồi đó đi với con nhỏ cột nơ trắng, hai đứa giành nhau bịch chè.');
talk('tu', '',
  '?buoc_hau_dang Bà Tư: Thằng Hậu dọn xe đi rồi. Người ta kéo tới chỉ mặt. Mày làm chi vậy con?',
  '?buoc_quan_dang Bà Tư: Ông thầy gì đó kêu phường hỏi nhà mày ở đâu.',
  'Bà Tư: Cái thằng ốm tong teo! Ngồi đó, hai trứng, khỏi cãi.',
  'Bà Tư: Hồi ba mày mất, mày ngủ bộ ván nhà tao hai đêm. Nằm quay mặt vô vách, ai kêu gì cũng ừ.',
  [['Lột trứng, không nói gì', 'Nó lột sạch vỏ, đẩy cái chén qua chỗ trống bên cạnh. Rồi kéo lại.'], ['“Con không nhớ rõ.”', 'Bà Tư: Ờ. Con nít mà.']],
  'Bà Tư: Cái giàn trầu ba mày cột cho tao nè, mười mấy năm gió không tuột. Nút ổng cột, thợ cả đội không ai gỡ nổi. Ổng chỉ có mình mày.',
  'Bà Tư: Bà Hạnh về lại đầu đường rồi đó, cái cổng sơn xanh.');
talk('bun', '',
  'Cô bán bún: Tô đầy hả? Ngồi đi con.',
  'Cô bán bún: Hồi đó bà Hạnh gánh chè đậu chỗ này. Con nhỏ cột nơ trắng ngồi phụ, mà mắt cứ ngó coi thằng nhà cô Thu đi học về chưa.',
  '?xong_vy Cô bán bún: Năm đó hai mẹ con dọn qua bên kia cầu, gấp lắm. Bỏ luôn mối chè hai chục năm.',
  '?xong_vy Cô bán bún: Con nhỏ nói cho gần trường. Trường nó đâu có đổi.',
  '?xong_tro Cô bán bún: Đám con nhỏ, má con đi một mình. Nói con bệnh nặng, nằm liệt.',
  'Khải ăn hết tô. Không nhớ là nó ngon hay không.');
talk('banh_bo', '',
  'Chị bán bánh: Bánh bò bông hông em? Xanh hay trắng?',
  [['“Trắng.”', 'Trả tiền xong, nó cầm bịch bánh đi một quãng xa, không ăn miếng nào.', 'Nó không bao giờ ăn loại trắng. Nó chỉ mua.'], ['“Xanh.”', 'Loại xanh xanh mắc lắm, một giọng đàn ông giả bộ suy nghĩ rất lâu trong đầu nó.', 'Chiều đó ông không về.']]);
talk('an_ke', '',
  'An: Gì nữa đây thám tử?',
  [['Nhắc chuyện cái cán chổi',
      'An: Đụ má, còn nhắc. Tao đấm mày năm lần.',
      'An: Đứa nào đau đủ thì nằm. Mày không nằm. Mày đâu có đánh với tao, mày chỉ thấy cái cửa.',
      'An: Con Linh nó nhón chân lên tát tao. Tao đứng yên cho nó tát.'],
    ['?xong_vy Hỏi lần cuối An gặp Linh',
      'An: Tháng Ba. Ở trạm xe. Nó ốm nhom, mất cái nơ, hai đứa đứng ăn hai ổ bánh mì.',
      'An: Tao leo lên xe rồi nó còn nói với theo cái gì đó. Xe nổ máy, tao gật đại.',
      'An: …Phải chi bữa đó tao xuống xe.'],
    ['?xong_loan Hỏi chuyện hồi mới chia tay',
      'An: Lúc đó tao chạy xe ngoài Trung. Tết về hỏi thằng Đức, nó nói mày “đang đỡ”.',
      'An: Nó đâu có biết xạo. Tao tin liền.']],
  'An: Thôi đi đi. Đứng đó dòm tao nổi da gà.');

// Mục tiêu là điều Khải đang thắc mắc, không phải lệnh. Gợi ý (các câu sau) chỉ rơi ra khi đứng lâu một chỗ, mỗi câu một nấc.
const chapters = [
  ['nhau', 'CHƯƠNG 1 · SINH NHẬT', 'Hai thằng đang đợi ở tiệm An, đầu hẻm.'],
  ['anh_tho', 'CHƯƠNG 2 · CUỐI HÀNH LANG BÊN TRÁI', 'Nhà cô Hạnh. Cổng xanh.'],
  ['dieu_tra', 'CHƯƠNG 3 · BẢNG GHIM', 'Trong phòng mình còn một tấm bảng trống.'],
  ['gap_minh', 'CHƯƠNG 3 · NGƯỜI THỨ NHẤT', 'Trong sổ Linh chỉ có một cái tên.', 'Cuốn sổ nằm trong hồ sơ, chưa đọc kỹ.', 'Tên đó giờ bán quạt máy, bên kia cầu.'],
  ['xong_minh', 'CHƯƠNG 3 · SỢI CHỈ ĐỎ', 'Anh ta nhớ cái gì mà mình không nhớ?', 'Mấy câu vừa nghe, viết ra giấy thì dễ nghĩ hơn.', 'Tấm bảng ở nhà còn cuộn chỉ đỏ chưa dùng.'],
  ['rinh', 'CHƯƠNG 4 · ĐỨA BẠN THÂN NHẤT', 'Vy, ngồi cùng bàn với Linh, giờ làm ở phòng giao dịch. An với Đức núp sẵn bên kia đường.'],
  ['gap_vy', 'CHƯƠNG 4 · HAI CHỤC BƯỚC', 'Theo Vy coi cô đi đâu. Đừng để cô thấy.', 'Cô ngoái lại thì đứng sau cái gì đó.', 'Cái gì đáng nhớ thì chụp. Máy còn năm tấm.'],
  ['xong_vy', 'CHƯƠNG 4 · BỮA NAY KẸT RỒI', 'Có phòng mà không muốn ở. Vì sao?', 'Nghe lại cái ghi âm một lần nữa coi.', 'Hai thứ để cạnh nhau trên bảng thì khác với để riêng.'],
  ['gap_loan', 'CHƯƠNG 5 · BÀN SỐ BẢY', 'Quán Mưa. Tháng Ba Linh nghỉ ở đó.'],
  ['xong_loan', 'CHƯƠNG 5 · NHỮNG CUỘC GỌI', 'Cô Loan tin giấy hơn tin mình.', 'Trên quầy có tới hai cuốn sổ.', 'Mấy số máy này hình như thấy ở đâu rồi.'],
  ['gap_hau', 'CHƯƠNG 6 · NHỮNG NGƯỜI ĐỨNG CA', 'Pha chế hồi đó giờ có xe cà phê riêng.'],
  ['xong_hau', 'CHƯƠNG 6 · HAI TIẾNG CHUÔNG', 'Người giữ cái bảng tên có kể hết không?', 'Lời nói thì coi trên miệng, giờ giấc thì coi trong sổ.', 'Hậu có sổ của Hậu, quán có sổ của quán.', 'Trên bảng ghim có một tờ hỏi mà mình chưa trả lời.'],
  ['hen_thao', 'CHƯƠNG 6 · THẢO', 'Người đứng ca tối đã về quê. Không ai có số.', 'Người ta về quê thì vẫn phải bán cái gì đó để sống.', 'Điện thoại tra được nhiều thứ hơn là đường đi.', 'Khô cá. Cái Bè.', 'Trang nào có số thì bấm gọi thử.'],
  ['gap_thao', 'CHƯƠNG 6 · THẢO', 'Sáng thứ Bảy. Ghế chờ bến xe miền Tây.'],
  ['xong_thao', 'CHƯƠNG 6 · CHỮ THỨ HAI', 'Tờ giấy hỏi “Ai ép?” không còn đúng nữa.', 'Tấm ảnh Thảo đưa, chưa soi hết các góc.', 'Trên bảng có một câu, viết được một nửa.'],
  ['mo_tu', 'CHƯƠNG 7 · GIẢNG ĐƯỜNG', 'Chiều nào Linh cũng vô phòng thầy cố vấn, đóng cửa.', 'Trên mạng chắc còn người nhớ chuyện đó.', 'Thầy cứ tưởng chỉ có mình thầy biết Linh sợ.', 'Có người khác từng nghe Linh nói. Đưa thầy coi.'],
  ['xong_quan', 'CHƯƠNG 7 · DÒNG ĐỂ TRỐNG', 'Tủ mở rồi.', 'Đọc cả xấp, đừng chỉ đọc trang đầu.'],
  ['xong_nga', 'CHƯƠNG 7 · CÂU HỎI SAU GIỜ', 'Sáng thứ Tư, Linh học cô Nga.', 'Cô nhớ câu hỏi chứ không nhớ người hỏi.', 'Ghim câu hỏi đó lên, rồi đưa cô coi.'],
  ['pha_an', 'CHƯƠNG 8 · KHỚP HẾT RỒI', 'Hai đứa đang đợi ở nhà.', 'Gặp đủ Minh, Vy, Hậu, cô Nga thì về phòng.', 'Cái khung ảnh trên quầy Minh có mặt sau.'],
  ['doan_ai_viet', 'CHƯƠNG 8 · GIỌNG VĂN', 'Vy gửi bốn tấm ảnh. Bốn bài, một giọng.', 'Đọc lớn lên coi. Nghe giống ai?', 'Trên kệ sách phòng mình có mấy thứ lâu rồi không mở.', 'Câu hỏi nằm trên bảng, chờ một cái tên.'],
  ['xong_duc', 'CHƯƠNG 8 · TIẾNG CHÉN DƯỚI BẾP', 'Đức đang rửa chén dưới nhà.', 'Nói không thì nó cãi. Đưa hai thứ nằm cạnh nhau thì khó cãi hơn.', 'Bài đăng. Rồi cuốn tập.'],
  ['dung_tro', 'CHƯƠNG 9 · VIÊN GẠCH', 'Phòng số 2, trọ bà Sáu.'],
  ['gap_sau', 'CHƯƠNG 9 · BÀ CHỦ TRỌ', 'Bà Sáu đứng nép ngoài cửa.'],
  ['xong_tro', 'CHƯƠNG 9 · NHỮNG TẤM HÌNH', 'Ai có mặt, ai không? Ai đẩy cái ghế vô?', 'Tờ kẻ ô còn mấy ô trống.', 'Khung ảnh của Minh, sổ chấm công, bảng chương trình ở Đà Lạt, sổ trực ký túc xá.', 'Tờ kẻ ô có một cột chưa ai viết tên.'],
  ['xong_me', 'CHƯƠNG 10 · MẸ', 'Đám tang đó, mẹ đi với ai?'],
  ['xong_ngankeo', 'CHƯƠNG 11 · NGĂN KÉO', 'Bàn làm việc của mình có ba ngăn. Mình hay mở hai.'],
  ['xong_dung', 'CHƯƠNG 12 · DƯỚI GẦM CẦU THANG', 'Một chìa khóa nhỏ, buộc dây dù xanh.', 'Dưới nhà có một cánh cửa mình chưa hỏi tới bao giờ.'],
  ['het', 'CHƯƠNG 13 · CỔNG XANH', 'Cô Hạnh quét sân từ sớm.'],
];
fs.writeFileSync(path.join(root, 'data/story/chuong.json'), JSON.stringify({ chapters: chapters.map(([mark, title, goal, ...hints]) => ({ mark, title, goal, ...(hints.length ? { hints } : {}) })) }, null, 1) + '\n');
// đường chỉ dưới chân: chương nào tới đâu (cái đầu tiên đang dùng được), không có thì ra cửa
const targets = {
  nhau: ['nhau_o_an', 'di_nhau'], anh_tho: ['vao_nha_hanh', 'di_nha_linh', 'ban_tho'], dieu_tra: ['bang_manh_moi'],
  gap_minh: ['minh'], xong_minh: ['bang_manh_moi'], rinh: ['rinh'], gap_vy: [], xong_vy: ['bang_manh_moi'],
  gap_loan: ['loan', 'vao_quan'], xong_loan: ['bang_manh_moi'], gap_hau: ['hau'], xong_hau: ['so_no', 'bang_manh_moi'],
  hen_thao: ['so_sim', 'co_chin', 'bang_manh_moi'], gap_thao: ['thao'], xong_thao: ['bang_manh_moi'],
  mo_tu: ['tu_sat', 'vao_phong_quan'], xong_quan: ['bia_ho_so', 'vao_giang_duong'], xong_nga: ['nga', 'vao_giang_duong'],
  doan_ai_viet: ['bang_manh_moi'], xong_duc: ['duc_bep'], dung_tro: ['dung_phong', 'vao_tro'], gap_sau: ['sau'],
  xong_tro: ['hop_dong', 'bang_manh_moi'], xong_me: ['me'], xong_ngankeo: ['ngan_keo'], xong_dung: ['cua_kho'], het: ['cong_xanh'],
};
// có đoạn đường bẻ qua một chỗ rồi mới đi tiếp: chân Khải nhớ cái đầu Khải không nhớ
const drift = [
  { map: 'pho', after: 'dieu_tra', mark: 'lech_bang', via: [-4.4, 79.2] },
  { map: 'pho', after: 'xong_vy', mark: 'lech_cau', via: [-3.1, 111] },
];
// về từ nhà mẹ: dọc đường hiện giờ của một đêm khác, tới cửa phòng thì đúng 23:47. Sau khi đứng dậy thì không còn đường nào dưới chân.
const nights = [{ map: 'pho', after: 'xong_me', until: 'xong_ngankeo', arrive: '23:47', pace: 0.45, every: 4.5 }];
fs.writeFileSync(path.join(root, 'data/story/guide.json'), JSON.stringify({ alone: 'xong_dung', nights, targets, home: ['ra_pho', 've_phong', 'ra_ngoai', 'cua_ve'], drift }, null, 1) + '\n');
console.log('Đã viết', fs.readdirSync(OUT).length, 'đoạn nói chuyện,', chapters.length, 'mục chương');

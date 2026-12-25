// Hồ sơ vụ án: giấy tờ, trang mạng, số gọi được, tờ kẻ ô, những đêm. Chạy: node scripts/viet_ho_so.cjs rồi gõ load.
// Trục thời gian (thứ trong tuần khớp lịch 2019): Linh nghỉ Quán Mưa T7 16/3, dọn trọ 1/4, mất tối T6 7/6/2019.
// Không tờ nào nói thẳng. Mỗi điều quan trọng phải nằm ở ít nhất hai chỗ để người chơi tự đối chiếu.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'data', 'case', 'khai.json');

// "~" gạch bỏ, ">" ghi chú bên lề, "<" tin mình gửi, "@" giờ giấc; [x, y, r, chữ] là chỗ soi trong ảnh
const SIDE = { '>': { side: 'margin' }, '~': { ink: 'struck' }, '<': { side: 'mine' }, '@': { side: 'time' } };
// "&ai|" ở đầu dòng: dòng đó do người khác viết
const line = l => typeof l === 'string' && l[0] === '&' ? { ...line(l.slice(l.indexOf('|') + 1)), hand: l.slice(1, l.indexOf('|')) } : Array.isArray(l) ? { t: l[3], spot: l.slice(0, 3) } : SIDE[l[0]] ? { t: l.slice(1), ...SIDE[l[0]] } : { t: l };
const docs = [];
const doc = (id, kind, title, site, lines, o = {}) => docs.push({ id, kind, title, site, ...o, lines: lines.map(line) });

// ───── có từ đầu ─────
doc('so_linh', 'page', 'Sổ của Linh', 'Bìa vải, viết tới tháng Tư', [
  'Tháng Hai. Nó lại đứng bên kia đường. Không làm gì hết. Chỉ đứng.',
  'Đổi số lần thứ ba. Yên được sáu ngày.',
  'Minh hỏi hoài, hỏi tới lúc mình quạu. Chắc Minh giận.',
  'Không viết tên. Viết ra là thành thiệt.',
  'Tháng Ba. Nó tới tận nhà mới rồi. Cái ghế trong phòng lệch nửa gang tay.',
  'Mẹ vẫn chưa biết gì.',
  'Tháng Tư. Dọn ra. Thùng sách cột sẵn từ đợt trước, cái nút gỡ hoài không ra, phải lấy kéo.',
  'Không ghi chỗ mới vô đây.',
  'Thầy hẹn lên phòng khoa lúc sáu giờ. Không muốn đi một mình.',
  'Anh pha chế lại đi theo tới đầu hẻm. Nói không cần mà ảnh vẫn đi.'], { style: { form: 'vo', hand: 'linh', written: true }, own: true, after: 'dieu_tra' });
doc('tin_bao', 'web', 'Nữ sinh viên năm nhất tử vong trong phòng trọ', 'Tin phố · 9/6/2019', [
  'Sáng thứ Bảy 8/6, chủ trọ phát hiện cửa phòng số 2 chỉ khép, không khóa.',
  'Nạn nhân được phát hiện trong tư thế treo cổ. Phòng rất ngăn nắp, hai cái ly đã rửa, úp trên kệ.',
  'Trong giỏ rác có hai tờ giấy gói bánh mì, gấp vuông.',
  'Theo cơ quan chức năng, không có dấu hiệu xô xát. Nạn nhân từng bị bàn tán trên mạng.'],
  { style: { url: 'tinpho.vn/phap-luat/2019/06', brand: 'TIN PHỐ' }, after: 'dieu_tra', find: ['linh', 'nữ sinh viên', 'sinh viên', 'phòng trọ', 'trọ', 'bà sáu', 'tự tử', '8/6', '7/6', '2019'] });

// ───── chương 14–16 ─────
doc('tin_minh', 'chat', 'Máy cũ của Minh', 'Tin từ số lạ', [
  '@0452 113 018 · T5 10/1/2019', 'Cảm ơn anh đã lo cho bạn em. Từ nay để tụi em lo được rồi..', '<Ai vậy?',
  '@0452 113 018 · T3 22/1', 'Chỉ hay buồn. Chỉ cũng nói vậy về người trước..',
  '@0452 113 025 · T7 9/3', 'Anh khỏi trả lời cũng được. Em chỉ lo cho anh thôi..'], { style: { clock: '15:07' }, own: true, after: 'tin_minh' });
doc('anh_gio', 'photo', 'Khung ảnh trên quầy', 'Đám giỗ, chụp bằng máy có in ngày', [
  [289, 178, 40, 'Minh đứng giữa mấy ông bác. Trên bàn thờ, nhang mới cháy.'],
  [233, 96, 32, 'Lịch bloc trên vách: thứ Sáu, 7 tháng 6.'],
  [124, 84, 32, 'Đồng hồ treo tường: mười một giờ kém hai mươi. Ngoài cửa trời nắng.'],
  [427, 290, 34, 'Tấm vé xe để hờ trên mép bàn: chuyến về, 6 giờ sáng 8/6.']], { size: [640, 360], mark: 'coi_khung', style: { image: 'ho_so/anh_gio.webp', stamp: "'19  6  7" } });
// tấm kẹp phía sau khung: cũng mâm giỗ đó, ban đêm
doc('anh_dem', 'photo', 'Tấm thứ hai sau khung', 'Cũng mâm giỗ đó, trời đã tối', [
  [262, 200, 40, 'Minh còn đứng bên bàn thờ, mắt díp lại. Mấy ông bác về hết rồi.'],
  [233, 96, 32, 'Lịch bloc trên vách: vẫn thứ Sáu, 7 tháng 6.'],
  [124, 84, 32, 'Đồng hồ treo tường: mười một giờ năm phút. Ngoài cửa tối đen.']], { size: [640, 360], own: true, after: 'thay_2305', style: { image: 'ho_so/anh_dem.png', stamp: "'19  6  7" } });
doc('ghi_am', 'chat', 'Ghi âm Vy gửi', 'T5 16/5/2019 · 0:19', [
  '@Có tiếng xe phía sau', 'Vy ơi, tối nay cho tui ngủ nhờ một bữa được không. Một bữa thôi. Tui không muốn ở phòng.', '<Bữa nay kẹt rồi bà.', '@Đã xem 22:41'], { style: { clock: '22:41' }, own: true, after: 'gap_vy' });
doc('so_xanh', 'ledger', 'Sổ bìa xanh', 'Cô Loan ghi cuộc gọi tới quán', [
  'T3 12/2 · 22:58 · 0452 113 018 · xin gặp L.',
  'T5 14/2 · 23:30 · 0452 113 018 · cúp',
  'T6 1/3 · 23:00 · 0452 113 025 · con trai, trẻ, lễ phép',
  'T2 11/3 · 23:00 · 0452 113 031 · “bạn con về chưa cô”',
  'T7 16/3 · L. trả đồng phục. Giặt sạch.',
  'T4 20/3 · khách bàn 7 hỏi L. đâu. Hết ai gọi từ bữa đó.',
  '>Gọi 23:00 mà 23:05 mới đóng cửa. Sao nó biết giờ?'], { style: { form: 'so', hand: 'loan', written: true }, mark: 'so_xanh' });
doc('cham_cong', 'ledger', 'Sổ chấm công Quán Mưa', 'Tháng Sáu 2019', [
  'T5 6/6 · Hậu 17:00–24:00 · ký', 'T5 6/6 · Thảo 17:00–24:00 · ký · trả áo',
  'T6 7/6 · Hậu 17:00–24:00 · ký', '>22:10 Hậu đi lấy đá. 22:50 mới về.',
  'T6 7/6 · Thảo: nghỉ luôn, về quê', 'T7 8/6 · Hậu: không tới', 'CN 9/6 · Đóng quán'], { style: { form: 'so', hand: 'loan', written: true, cols: ['Ngày', 'Tên, giờ, ký'], widths: '100px 1fr' } });

// Đức đi xin về; một dòng mờ, Đức dặn khỏi coi
doc('bien_ban', 'print', 'Biên bản, bản photo của Đức', 'Trang 2, máy photo dơ', [
  'Hiện trường: {phòng số 2, dãy trọ khu phố 4}. Cửa {khép, không khóa}.',
  'Đồ đạc: {xếp ngay ngắn, không có dấu hiệu xô xát}.',
  'Trong góc phòng có {04} thùng giấy đựng sách, {02} thùng đã cột dây.',
  'Dây: {dây dù màu xanh, cùng loại với dây cột thùng}. Nút {chặt, phải cắt}.',
  '~Ghế: {01} chiếc, vị trí: {…… gầm bàn ……}',
  'Người chứng kiến: {Nguyễn Thị Sáu}, chủ nhà trọ. Ý kiến: {“cái ghế” ……… (mờ)}',
  '>Máy photo dơ, thông cảm. Đức'], { own: true, after: 'giup_1', style: { hand: 'ho_tich', margin: 'duc', head: { org: ['CÔNG AN PHƯỜNG BẢY'], no: 'Trang 2/3', title: 'BIÊN BẢN GHI NHẬN HIỆN TRƯỜNG', sub: 'Ngày 08 tháng 6 năm 2019' } } });

// ───── chương 17 ─────
doc('so_no', 'ledger', 'Sổ tay của Hậu', 'Trong ngăn xe cà phê', [
  '1/4 · Linh mượn 2.000.000, đóng tiền trọ. Tháng Bảy trả. Ký: Linh',
  '15/5 · Linh trả trước 200.000',
  '18/5 · Đi sau nó một khúc, tới đầu hẻm trọ. Có người đứng đó trước mình.',
  '18/5 · Người đó thấy mình thì gật đầu chào.',
  '7/6 · Mua đá 40.000',
  '~7/6 · Ghé trọ. Đèn còn sáng. Thôi.'], { style: { form: 'so', hand: 'hau', written: true }, after: 'gap_hau' });
doc('trang_thao', 'web', 'Khô cá lóc nhà làm, Thảo Cái Bè', 'Chợ quê online', [
  'Khô nhà em phơi, không hàn the. Đứa nhỏ nhà em ăn được là ai cũng ăn được.',
  'Hồi trước em làm Quán Mưa gần Sư phạm, khách quen ủng hộ em nha.',
  'Sáng thứ Bảy em có lên bến xe miền Tây giao hàng, tiện chở con đi khám.',
  'Đặt hàng gọi 0458 220 746.'], { after: 'gap_hau', find: ['thảo', 'cái bè', 'khô cá', 'khô', 'quán mưa', 'bến xe', 'miền tây', '0458 220 746'] });
doc('ve_xe', 'print', 'Vé xe Thảo giữ', 'Nhà xe Tám Lành', [
  'Bến xe Miền Tây → Cái Bè', 'Thứ Sáu 07/06/2019 · chuyến 09:00', '01 khách · 01 thùng', '>Về luôn.'], { style: { form: 've', hand: 'thao' }, own: true, after: 'gap_thao' });
doc('anh_quan', 'photo', 'Tấm ảnh gỡ khỏi tường', 'Quán Mưa, tháng Ba. Bốn góc còn băng keo', [
  [252, 150, 40, 'Ai cũng nhìn ống kính, trừ Linh. Cô quay đi đúng lúc bấm máy, về phía cây cột.'],
  [343, 142, 26, 'Hậu không nhìn ống kính. Hậu nhìn Linh.'],
  [430, 110, 24, 'Sau cây cột: nửa cái nón đen.'],
  [448, 206, 26, 'Bàn số bảy. Ly cà phê màu rất nhạt, nhiều sữa.'],
  [474, 240, 26, 'Cái ghế bàn bảy kéo ra, quay về phía quầy.'],
  [40, 325, 36, 'Mặt sau, chữ Thảo: “Linh xin gỡ. Nó nói: có nó trong đó.”']], { own: true, after: 'gap_thao', size: [640, 360], style: { image: 'ho_so/anh_quan.webp', tape: true } });

// ───── chương 18 ─────
doc('trang_quan', 'web', 'ThS. Nguyễn Minh Quân, phó trưởng khoa', 'Đại học Sư phạm', [
  'Cố vấn học tập khóa 44.', 'Phòng khoa ở tầng trệt, mở cửa giờ hành chính.', 'Báo cáo viên hội thảo Tâm lý học đường, Đà Lạt, 6–8/6/2019.', 'Được xét biên chế: tháng 7/2019.'],
  { after: 'gap_thao', find: ['quân', 'thầy quân', 'cố vấn', 'sư phạm', 'đà lạt', 'hội thảo', 'khoa'] });
doc('trang_tamsu', 'web', 'Chuyện con nhỏ khóa 44 với thầy cố vấn', 'Tâm sự Sư phạm · bản lưu', [
  'Chiều nào cũng thấy vô phòng thầy, đóng cửa.', 'Bạn cùng lớp: chắc xin điểm chớ gì.', 'Bạn ẩn danh: xin điểm mà ôm theo xấp giấy in dày cộm?', 'Bình luận đã khóa.'],
  { after: 'gap_thao', find: ['tâm sự', 'cố vấn', 'thầy quân', 'quân', 'khóa 44', 'k44', 'linh', 'sư phạm'] });
doc('anh_dalat', 'photo', 'Ảnh hội thảo treo tường', 'Đà Lạt', [
  [192, 114, 60, 'Tấm phông: “Tâm lý học đường, Đà Lạt, 6–8/6/2019”.'],
  [208, 178, 36, 'Thầy Quân đứng trước micro. Ngoài cửa kính trời tối.'],
  [412, 110, 34, 'Bảng chương trình: “T6 7/6, 19:30, giao lưu. Dẫn: M. Quân”.']], { size: [640, 360], style: { image: 'ho_so/anh_dalat.webp' } });
doc('don_nhap', 'page', 'Đơn trình báo, nháp lần ba', 'Chữ Linh, bìa hồ sơ ố vàng', [
  'Tôi tên Trần Ngọc Linh, sinh viên năm nhất, khóa 44.',
  'Người tôi trình báo: ……………………………………',
  '~Chúng tôi quen nhau từ nhỏ.',
  'Người này không bao giờ lớn tiếng. Vì vậy tôi rất khó giải thích.',
  'Tôi đã đổi số nhiều lần. Người này dùng mười một số khác nhau.',
  'Nhà mạng trả lời: các số đó chung một lô, giao cho tiệm tạp hoá ở Phường Bảy.',
  'Người này biết giờ tôi học, giờ tôi tan ca, và tìm ra nhà mới của mẹ tôi sau mười bốn ngày.',
  '~Tôi không muốn bạn ấy bị bắt.', 'Tôi chỉ muốn được ngủ.',
  '>Chừng nào nộp mới điền. Mẹ thương nó.'], { style: { hand: 'linh', written: true, head: { title: 'ĐƠN TRÌNH BÁO', to: 'Kính gửi: Công an Phường Bảy' }, signs: [{ role: 'Người trình báo', hand: 'linh' }] }, after: 'mo_tu' });
doc('tin_in', 'print', 'Xấp tin nhắn in ra', 'Linh đánh số từng số máy', [
  'số 1 · 0452 113 018 · T5 14/2 18:20\nĐứng ngoài nè, ra lấy áo mưa đi.',
  'số 2 · 0452 113 025 · T6 1/3 23:06\nĂn gì chưa.',
  'số 3 · 0452 113 031 · T2 11/3 23:04\nHỏi cô chủ rồi, bà còn dọn quán.',
  'số 4 · 0452 113 037 · CN 24/3 21:10\nGiận cũng được, tới nhà nhớ nhắn.',
  'số 6 · 0452 113 058 · T4 17/4 06:55\nNay bà học cô Nga. Phòng đó lạnh, đem áo khoác.',
  'số 9 · 0452 113 079 · T7 18/5 23:15\nCó anh kia đi theo bà. Tui chào ảnh rồi, đừng sợ.',
  'số 11 · 0452 113 102 · T3 4/6 20:00\nTui có làm gì bà đâu.',
  '>Sau mỗi tin là một tin nữa. Chỉ có hai dấu chấm.'], { style: { form: 'kim', margin: 'linh', hand: 'linh' }, after: 'mo_tu', mark: 'xong_quan' });
doc('phieu_hoi', 'notes', 'Hộp phiếu hỏi cuối giờ', 'Cô Nga giữ theo năm', [
  '&vy|17/4/2019 · Môn này có điểm chuyên cần không cô?',
  '17/4/2019 · Nếu một người cứ làm khổ mình mà họ thật lòng không nghĩ mình sai, thì nói sao cho họ hiểu?',
  '24/4/2019 · Nhưng đường nào con đi thì bạn ấy cũng đã biết.',
  '&khai|24/4/2019 · Làm sao để một người chịu nghe mình nói một lần cho hết?',
  '>Hai phiếu 24/4 lấy từ cùng một dãy bàn.',
  '2/5/2019 · Cô ơi quên thiệt với giả bộ quên khác nhau chỗ nào?'], { style: { form: 'phieu', hand: 'linh', written: true, margin: 'nga' } });
doc('the_muon', 'web', 'Sách quá hạn chưa trả', 'Thư viện Đại học Sư phạm', [
  'VH-1102 · Tuyển tập truyện ngắn · hạn 20/5/2019 · đã đền',
  'TL-0417 · Tâm lý học đại cương · mượn 2/5/2019 · thẻ Trần Ngọc Linh · chưa trả',
  'GD-0093 · Giáo dục học · hạn 1/6/2019 · đã trả',
  '“Ghi chú: gia đình báo không tìm thấy sách TL-0417 trong đồ để lại.”'],
  { after: 'xong_quan', find: ['thư viện', 'quá hạn', 'mượn sách', 'sách', 'tâm lý', 'tâm lý học', 'TL-0417', 'TL 0417', 'linh'] });
doc('sach_tamly', 'page', 'Tâm lý học đại cương', 'Sách cũ, mất bìa', [
  'Trang lót có miếng giấy trắng dán đè lên một con dấu tròn.',
  'Nhãn gáy, mực gần phai: TL-0417.',
  'Trang 212 gạch chân: “Người bám theo thường tin là mình đang giữ cho người kia được yên.”',
  'Kẹp giữa trang 212 và 213: một tờ giấy dầu gói đồ ăn, gấp vuông.'], { style: { form: 'sach' } });

// ───── chương 19 ─────
const post = (n, date, ...lines) => doc('bai_' + n, 'post', `Bài ${n}`, `Tâm sự Sư phạm · ẩn danh · ${date}`, lines, { own: true, after: 'xong_nga' });
post(1, 'T6 8/2/2019 23:40', 'Mình không ghét bạn ấy. Mình chỉ kể lại.', 'Lớp Văn khóa 44, cột nơ trắng, làm thêm ở quán nước gần cổng.', 'Có một người chờ bạn ấy, chờ rất lâu, còn bạn ấy thì đi với người khác.');
post(2, 'T6 22/2/2019 23:52', 'Công bằng mà nói, bạn ấy học giỏi.', 'Giỏi thì được mượn tiền không trả, được khóc trước, được người ta tin.', 'Học phí còn thiếu ba triệu hai.');
post(3, 'T6 8/3/2019 23:47', 'Mẹ bạn ấy bán chè, một mình nuôi con, chuyện đó đáng thương thiệt.', 'Thương mẹ thì phải khác, phải biết giữ mình, phải biết xấu hổ.', 'Bạn ấy sợ nhất là người ta biết nhà bạn ấy nghèo..');
post(4, 'T6 22/3/2019 23:45', 'Ai cũng có lúc yếu lòng, mình hiểu.', 'Nhưng chiều nào cũng vô phòng thầy cố vấn, đóng cửa, thì yếu lòng hơi nhiều.', 'Mất việc cũng đừng trách ai.');
doc('tap_duc', 'page', 'Cuốn tập quăn của Đức', 'Truyện viết hồi lớp Mười một', [
  'Ông thầy không xấu. Ông chỉ dạy tụi tôi im lặng, dạy rất kỹ, dạy tới lúc không đứa nào khóc ra tiếng.',
  'Nói cho công bằng, thằng đó có thương mẹ. Thương thì phải về, phải gọi, phải biết mắc cỡ.',
  'Đêm nào cũng có một người chờ, chờ rất lâu, còn đèn thì tắt trước.',
  '>Cô chấm: Văn có giọng. Dấu câu sạch, không dư một chấm.'], { style: { form: 'vo', hand: 'duc', written: true, margin: 'nga' } });
doc('so_sim', 'ledger', 'Sổ bán sim, tạp hoá đầu hẻm', 'Lô 0452 113, năm 2019', [
  '9/1 · 018 · thằng nhỏ nón đen. Trả tiền lẻ, xếp cùng một chiều',
  '28/2 · 025 · nón đen. Mua thêm hai ổ mì',
  '9/3 · 031 · thằng mắt kiếng, nói mua giùm bạn',
  '20/3 · 037, 044 · nón đen',
  '12/5 · 079 · nón đen. Hỏi keo dán đồng hồ',
  '2/6 · 102 · nón đen. Bữa nay không nói gì'], { style: { form: 'so dau', hand: 'chin', written: true }, after: 'mo_so_sim' });
doc('so_truc', 'ledger', 'Sổ trực ký túc xá, tầng 3', 'Thứ Sáu 7/6/2019', [
  '18:00 · {Đức nhận ca.}', '22:30 · {Điểm danh đủ.}',
  '&nga|23:50 · {Máy bàn reo. Có người xin gặp Đức, không xưng tên. Đức nghe chừng nửa phút.}',
  '&nga|23:55 · {Đức xin nước uống. Tay run.}', '06:00 · {T7 8/6. Đức giao ca.}'], { mark: 'coi_so_truc', style: { hand: 'duc', written: false, cols: ['Giờ', 'Việc trong ca'], widths: '110px 1fr', head: { org: ['ĐẠI HỌC SƯ PHẠM', 'BAN QUẢN LÝ KÝ TÚC XÁ'], no: 'Mẫu: 04/KTX', title: 'SỔ TRỰC', sub: 'Tầng 3 · Thứ Sáu, ngày 07 tháng 6 năm 2019' }, signs: [{ role: 'NGƯỜI TRỰC', hand: 'duc', mark: 'Đức' }, { role: 'TRƯỞNG BAN', name: '', hand: 'nga', mark: 'Hg', seal: 'BAN QUẢN LÝ KÝ TÚC XÁ • SƯ PHẠM • ' }] }, after: 'xong_nga' });

// ───── giấy hành chính: khai tử, hợp đồng, sổ khách ─────
doc('khai_tu', 'print', 'Trích lục khai tử', 'Cô Hạnh đưa bản sao', [
  'Họ, chữ đệm, tên người chết: {TRẦN NGỌC LINH}',
  'Giới tính: {Nữ}.   Dân tộc: {Kinh}.   Quốc tịch: {Việt Nam}',
  'Đã chết vào lúc: {khoảng 22 giờ đến 24 giờ, ngày 07 tháng 6 năm 2019}',
  'Nơi chết: {Phòng số 2, nhà trọ khu phố 4, Phường Bảy}',
  'Nguyên nhân chết: {Ngạt, do treo cổ}',
  'Người đi khai tử: {Lê Thị Hạnh}.   Quan hệ: {Mẹ}'], { own: true, after: 'dieu_tra', style: { hand: 'ho_tich', head: { org: ['ỦY BAN NHÂN DÂN', 'PHƯỜNG BẢY'], no: 'Số: …/TLKT-BS', date: 'Phường Bảy, ngày 11 tháng 6 năm 2019', title: 'TRÍCH LỤC KHAI TỬ', sub: '(Bản sao)' }, signs: [{ role: 'NGƯỜI KÝ TRÍCH LỤC', note: '(Ký, ghi rõ họ tên, chức vụ, đóng dấu)', hand: 'quan', mark: 'Vân', name: '', seal: 'UBND PHƯỜNG BẢY • TƯ PHÁP HỘ TỊCH • ' }] } });
doc('hop_dong', 'print', 'Hợp đồng thuê phòng số 2', 'Bà Sáu cất trong hộp bánh', [
  'Hôm nay, ngày {01} tháng {4} năm {2019}, tại nhà trọ bà Sáu, hai bên gồm có:',
  'BÊN A (bên cho thuê): Bà {Nguyễn Thị Sáu}, chủ nhà trọ.',
  'BÊN B (bên thuê): {Trần Ngọc Linh}. Nghề nghiệp: {sinh viên}.',
  'Người liên hệ khi cần: {(để trống được không cô?)}',
  'Điều 1. Bên A cho Bên B thuê phòng số {2}, giá {1.200.000} đồng một tháng, cọc {500.000} đồng.',
  'Điều 2. Khách tới thăm phải ghi tên vào sổ. Không tiếp khách sau 22 giờ.',
  'Điều 3. Chìa khóa phòng gồm {02} chiếc: Bên B giữ {01}, Bên A giữ {01}. Không tự ý đánh thêm.',
  'Điều 4. Thỏa thuận khác: {Con xin đổi ổ khóa mới, tiền con tự trả.}',
  '>14/5 nó hỏi có ai mượn chìa của tui không. Đâu có ai.',
  '>Tháng Sáu nó đóng trước rồi. Tiền cọc tui gửi lại má nó.'], { style: { hand: 'linh', margin: 'sau', head: { title: 'HỢP ĐỒNG THUÊ PHÒNG TRỌ' }, signs: [{ role: 'BÊN A', hand: 'sau', mark: 'Sáu', name: 'Nguyễn Thị Sáu' }, { role: 'BÊN B', hand: 'linh', mark: 'Linh', name: 'Trần Ngọc Linh' }] } });
doc('soi_day', 'photo', 'Khúc dây bà Sáu giữ', 'Trong hộp bánh, gói bằng giấy báo', [
  [300, 176, 52, 'Dây dù xanh, loại cột thùng sách. Hai đầu cắt bằng kéo.'],
  [336, 214, 40, 'Cái nút vẫn còn nguyên. Quấn ba vòng, không thấy đầu dây nằm đâu.'],
  [128, 92, 40, 'Miếng giấy, chữ bà Sáu: “Ghế trong gầm bàn. Ai đẩy vô?”']], { own: true, after: 'gap_sau', size: [640, 360], style: { image: 'ho_so/soi_day.webp' } });
doc('so_khach', 'print', 'Sổ khách tới thăm', 'Ai vô cũng phải tự ghi', [
  '&vy|{T7 4/5} · {19:05} · {2} · {Vy, bạn học} · {20:30}',
  '&minh|{CN 19/5} · {09:10} · {4} · {Tuấn, em ruột} · {11:00}',
  '&thao|{T4 22/5} · {18:40} · {1} · {Dì Út} · {19:15}',
  '&khai|{T6 7/6} · {18:50} · {2} · {An, bạn học} · ',
  '>Cậu này ghi xong còn vuốt lại cái mép giấy.'], { mark: 'so_khach', style: { hand: 'sau', margin: 'sau', cols: ['Ngày', 'Giờ tới', 'Phòng', 'Khách ghi tên', 'Giờ về'], widths: '1.1fr .9fr .7fr 2fr .8fr', head: { org: ['NHÀ TRỌ BÀ SÁU', 'KHU PHỐ 4, PHƯỜNG BẢY'], title: 'SỔ THEO DÕI KHÁCH', sub: 'Tháng 5, tháng 6 năm 2019' } } });

// ───── trang đọc cho biết, không dính gì tới vụ này ─────
const DU = { after: 'dieu_tra' };
doc('trang_quat', 'web', 'Quạt kêu lạch cạch ở nấc hai, sửa sao?', 'Hỏi đáp điện máy', ['Tra dầu cốt quạt. Kêu hoài thì đem tới Điện máy Minh, khu Đại học.'], { ...DU, find: ['quạt', 'minh', 'điện máy'] });
doc('trang_nut', 'web', 'Sao đi ngang chỗ lạ mà thấy quen?', 'Góc tâm lý', ['Ai cũng có lúc vậy, thường do thiếu ngủ.', 'Nếu bạn biết trước sau khúc quẹo có gì thì nên hỏi lại mình đã tới đó chưa.'], { ...DU, find: ['ký ức', 'quên', 'mất trí nhớ', 'trí nhớ', 'mơ', 'tâm lý'] });
doc('trang_so', 'web', 'Số lạ nhá máy lúc 23 giờ là ai?', 'Diễn đàn số lạ', ['Đầu 0452 113 là sim lô, bán ở tiệm tạp hoá, không cần giấy tờ.', 'Lô đó khóa hết từ 2020.'], { ...DU, after: 'gap_loan', find: ['0452', '0452 113', '0452 113 018', '0452 113 025', '0452 113 031', 'số lạ', 'sim'] });

const SETS = { thue_phong: 'canh_tro_chieu', hat: 'canh_karaoke', dem_nam: 'canh_tro_dem', an_di: 'canh_tro_sang', no_trang: 'canh_pho_dem', an_noi: 'canh_noc', gia_ngu: 'canh_gia_ngu' };
const file = {
  docs,
  // nét chữ từng người. "toi" là chữ trên bảng ghim, trên tờ kẻ ô; không chỗ nào nói nó giống chữ ai
  hands: {
    linh: { size: 1, slant: .3, wide: .95, wobble: .05, pen: 0.15, round: 1.15, tall: 1.05, bar: 1, loop: true, ink: '#2b3f8c' },
    toi: { size: .98, slant: 0, wide: .78, gap: .14, wobble: .035, pen: 0.181, round: .75, tall: .8, bar: 2, loop: false, drift: .01, ink: '#26262e' },
    khai: { size: .98, slant: 0, wide: .78, gap: .14, wobble: .035, pen: 0.181, round: .75, tall: .8, bar: 2, loop: false, drift: .01, ink: '#26262e' },
    duc: { size: .92, slant: .12, wide: .92, gap: .05, wobble: .02, pen: 0.143, round: 1.05, tall: 1.12, bar: .9, loop: true, drift: .01, ink: '#1f2f6a' },
    loan: { size: 1.05, slant: .22, wide: 1.12, gap: .02, wobble: .07, pen: 0.181, round: 1.3, tall: 1.1, bar: 1.2, loop: true, ink: '#3a2a6a' },
    hau: { size: 1, slant: -.12, wide: 1.05, gap: .1, wobble: .15, pen: 0.226, round: .5, tall: .85, bar: 1.3, loop: false, drift: .12, ink: '#1d1d24' },
    chin: { size: 1.02, slant: .06, wide: 1.1, gap: .08, wobble: .12, pen: 0.196, round: 1, tall: .9, bar: 1, loop: true, drift: .09, ink: '#23408c' },
    sau: { size: 1.12, slant: .1, wide: 1.15, gap: .12, wobble: .2, pen: 0.196, round: .9, tall: .95, bar: 1.2, loop: true, drift: .14, ink: '#23408c' },
    nga: { size: .92, slant: .38, wide: .85, gap: .03, wobble: .04, pen: 0.15, round: 1.2, tall: 1.15, bar: 1.1, loop: true, ink: '#a8322a' },
    ho_tich: { size: .94, slant: .34, wide: .9, gap: .04, wobble: .03, pen: 0.15, round: 1.15, tall: 1.1, bar: 1.1, loop: true, ink: '#1f2a52' },
    vy: { size: .95, slant: -.05, wide: 1.12, gap: .1, wobble: .05, pen: 0.166, round: 1.4, tall: .75, bar: .9, loop: true, ink: '#5a3a8a' },
    thao: { size: 1, slant: .18, wide: 1, gap: .06, wobble: .1, pen: 0.181, round: 1.1, tall: .95, bar: 1, loop: true, ink: '#23408c' },
    minh: { size: 1, slant: .24, wide: 1, gap: .08, wobble: .09, pen: 0.196, round: .8, tall: 1, bar: 1.1, loop: false, ink: '#1d1d24' },
    quan: { size: .95, slant: .5, wide: .8, gap: 0, wobble: .06, pen: 0.166, round: 1.2, tall: 1.25, bar: 1.5, loop: true, ink: '#1f2f6a' },
  },
  // đoạn nói chuyện nào thì lời nghe được chép lại vào hồ sơ
  voices: { minh: 'Minh nói', minh_trong: 'Minh nói, trong tiệm', theo_vy: 'Ảnh chụp lúc theo Vy', vy: 'Vy nói', loan: 'Cô Loan nói', hau: 'Hậu nói', goi_thao: 'Gọi cho Thảo', thao: 'Thảo nói', quan: 'Thầy Quân nói', nga: 'Cô Nga nói', co_chin: 'Tiệm tạp hoá', duc: 'Đức nói', sau: 'Bà Sáu nói', bun: 'Cô bán bún nói', tu: 'Bà Tư nói', an_ke: 'An kể', me: 'Mẹ nói' },
  // căng một sợi chỉ có dính tới những tờ này là chuyện đi tiếp; nối với gì, nghĩa gì thì tuỳ người chơi
  steps: [
    { mark: 'xong_minh', after: 'gap_minh', from: ['minh', 'so_linh', 'tin_minh'] },
    { mark: 'xong_vy', after: 'gap_vy', from: ['vy', 'ghi_am'] },
    { mark: 'xong_loan', after: 'gap_loan', from: ['so_xanh', 'loan', 'cham_cong'] },
  ],
  tags: ['cùng một người', 'cùng một lúc', 'nói khác nhau', 'chưa hiểu'],
  asks: [
    { id: 'hau', after: 'gap_hau', until: 'xong_duc', ask: 'Hậu kể hết chưa?', options: ['Kể hết rồi', 'Còn giấu', 'Chưa dám nói'], mark: 'xong_hau' },
    { id: 'vy_ngoi', after: 'gap_vy', until: 'xong_duc', ask: 'Vy bỏ chỗ ngồi vì cái gì?', options: ['Tin mấy bài đăng', 'Sợ bị vạ lây', 'Có người biểu', 'Chưa dám nói'] },
    { id: 'dau_hem', after: 'gap_hau', until: 'xong_ngankeo', ask: 'Người đứng đầu hẻm là gì của Linh?', options: ['Người lạ', 'Khách của quán', 'Người quen lâu năm', 'Chưa dám nói'] },
    { id: 'an_mang', after: 'gap_thao', until: 'xong_ngankeo', ask: 'Linh tự làm?', options: ['Tự làm', 'Bị dồn tới đó', 'Có người làm', 'Chưa dám nói'], mark: 'xong_thao' },
    { id: 'ai_viet', after: 'xong_nga', until: 'xong_duc', ask: 'Bốn bài đăng, ai viết?', options: ['Vy', 'Minh', 'Hậu', 'Thầy Quân', 'Người chưa gặp', 'Nhiều người'] },
    { id: 'hai_nguoi', after: 'xong_duc', until: 'xong_ngankeo', ask: 'Người viết bài với người nhắn tin là một hay hai?', options: ['Một', 'Hai', 'Chưa dám nói'] },
    { id: 'cai_nut', after: 'gap_sau', until: 'xong_ngankeo', ask: 'Cái nút đó, ai cột?', options: ['Linh', 'Hậu', 'Minh', 'Thầy Quân', 'Bà Sáu', 'Chưa biết tên'] },
    { id: 'ai_den', after: 'gap_sau', until: 'xong_ngankeo', ask: 'Tối 7/6, ai ngồi trong phòng số 2?', options: ['Minh', 'Hậu', 'Thầy Quân', 'Thảo', 'Vy', 'Chưa biết tên'], mark: 'xong_tro' },
  ],
  grid: { after: 'gap_loan', title: 'Ai?', cols: ['Minh', 'Vy', 'Hậu', 'Thảo', 'Thầy Quân', 'Cô Loan', 'Bà Sáu'],
    rows: ['Biết chỗ ở của Linh', 'Biết giờ tan ca', 'Quen từ nhỏ', 'Gầy, đội nón', 'Tối 7/6 ở chỗ khác'] },
  names: ['khai', 'khải', 'toi', 'minh khai', 'nguyen khai', 'tui', 'tao'],
  numbers: [
    { number: '0458220746', after: 'gap_hau', until: 'hen_thao', talk: 'goi_thao' },
    { number: '0458220746', say: 'Thảo: Thứ Bảy nha anh. Em ở ghế chờ.' },
    ...['018', '025', '031', '037', '044', '058', '079', '102'].map(n => ({ number: '0452113' + n, say: 'Thuê bao này đã ngưng sử dụng.' })),
  ],
  // nói ra một cái tên: ai cũng nêu được, không ai chấm
  blame: {
    after: 'xong_minh',
    who: [{ id: 'minh', name: 'Minh' }, { id: 'vy', name: 'Vy', after: 'gap_vy' }, { id: 'loan', name: 'Cô Loan', after: 'gap_loan' }, { id: 'hau', name: 'Hậu', after: 'gap_hau' }, { id: 'quan', name: 'Thầy Quân', after: 'mo_tu' }],
    when: ['7/6 · chừng 8 giờ tối', '7/6 · chừng 11 giờ đêm', '7/6 · gần nửa đêm', '8/6 · sáng sớm'],
    ways: [{ id: 'rieng', name: 'Nói riêng' }, { id: 'truocmat', name: 'Nói trước mặt cả đám', cost: 18 }, { id: 'dang', name: 'Đăng lên kênh', cost: 35 }],
  },
  // đủ chuyện thì về tới phòng là hai đứa kia đã đợi sẵn
  visits: [ // cảnh có trong SETS thì sang bối cảnh đó mà nói (scripts/dung_canh.cjs), còn lại nói ngay trong phòng
    ['ngoi_lai', ['nhau'], 'dieu_tra'], ['thue_phong', ['xong_vy'], 'gap_loan'], ['hat', ['thue_phong'], 'gap_hau'], ['dem_nam', ['hat'], 'xong_hau'],
    ['an_di', ['xong_hau'], 'gap_thao'], ['no_trang', ['an_di'], 'gap_thao'], ['an_ve', ['an_di', 'gap_thao']],
    ['gia_ngu', ['an_ve', 'xong_quan'], 'pha_an'], ['go_vy', ['xong_vy', 'xong_nga'], 'buoc_vy_dang'],
    ['pha_an', ['xong_minh', 'tin_minh', 'xong_vy', 'xong_hau', 'xong_nga']], ['an_noi', ['xong_tro', 'coi_vi']],
  ].map(([talk, needs, until]) => ({ talk, mark: talk, needs, ...(until ? { until } : {}), ...(SETS[talk] ? { set: SETS[talk] } : {}) })),
  // đêm về nhà: một mẩu đang ghim biến mất, nằm trong sọt rác; không ai giải thích
  nights: [
    { id: 'dem_1', after: 'gap_hau', take: ['tin_minh', 'loan', 'so_no', 'hau', 'so_xanh'] },
    { id: 'dem_2', after: 'xong_quan', take: ['sach_tamly', 'the_muon', 'anh_quan', 'tin_in', 'so_sim', 'phieu_hoi'] },
    { id: 'dem_3', after: 'xong_duc', take: ['so_khach', 'so_sim', 'sach_tamly', 'the_muon', 'so_truc', 'bai_3', 'don_nhap'] },
  ],
};
fs.writeFileSync(OUT, JSON.stringify(file, null, 1) + '\n');
// thứ trong tuần phải khớp lịch thật: sai một ngày là người chơi kỹ tính suy sai
const DAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
for (const m of JSON.stringify(file).matchAll(/(CN|T[2-7]) (\d+)\/(\d+)(?!\/20[^1])/g)) if (DAY[new Date(2019, m[3] - 1, +m[2]).getDay()] !== m[1]) throw new Error('Sai thứ: ' + m[0]);
console.log('Đã viết', docs.length, 'tờ giấy');

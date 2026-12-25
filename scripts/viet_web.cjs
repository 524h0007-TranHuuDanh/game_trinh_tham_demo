// Mạng trên máy Khải: trang chủ, báo phường, hỏi đáp và lịch sử duyệt web. Chạy: node scripts/viet_web.cjs rồi gõ load.
// Tên người, tên báo, tên trang đều đặt ra. Không trang nào nói thẳng chuyện gì: chỉ có lịch sử duyệt web nhớ giùm Khải.
const fs = require('fs'), path = require('path');
const pages = [], history = [];
const page = (url, site, title, date, body, o = {}) => pages.push({ url, site, title, date, body, ...o });
const seen = (when, q, o = {}) => history.push({ when, q, ...o });

// ───── báo phường ─────
page('phobay.vn/cup-dien', 'Phố Bảy Hôm Nay', 'Cúp điện khu Bờ Kênh từ 18 đến 22 giờ', 'Hôm nay', [
  'Điện lực báo cắt điện để thay trụ trên đường Bờ Kênh, từ hẻm 7 tới hẻm 61.',
  'Bà con nhớ rút phích đồ điện, ai nuôi cá thì chuẩn bị máy sục chạy pin.',
  'Bình luận: “Cúp điện vầy nhớ hồi nhỏ xách đèn cầy đi đưa bạn về.”',
], { keys: 'cup dien bo kenh den', tag: 'Tin phố' });
page('phobay.vn/cho-dem', 'Phố Bảy Hôm Nay', 'Chợ đêm Lò Gốm mở lại cuối tuần', '2 ngày trước', [
  'Các quầy ăn hoạt động từ chiều tối tới gần nửa đêm. Gian bánh ướt đầu chợ vẫn của cô Tư.',
  'Ban quản lý nhắc bà con để xe đúng vạch, đừng dựng trước cửa hẻm 45.',
], { keys: 'cho dem an banh uot lo gom', tag: 'Tin phố', links: ['anngon.vn/mi-trung'] });
page('phobay.vn/lan-can-cau', 'Phố Bảy Hôm Nay', 'Cầu kênh sẽ được sơn lại lan can', '1 tuần trước', [
  'Lan can phía bắc cầu kênh bị tróc sơn nhiều chỗ, có chỗ nhẵn lên vì người đứng tựa. Phường hẹn sơn lại trước mùa mưa.',
  'Một người dân giấu tên cho biết tối nào cũng thấy có người đứng ở đúng một chỗ, lâu lắm mới đi.',
], { keys: 'cau kenh lan can son', tag: 'Đời sống', after: 'nhau' });
page('phobay.vn/bang-lang', 'Phố Bảy Hôm Nay', 'Phượng, bàng và những cái gốc trước cổng trường', '3 tuần trước', [
  'Trường cấp ba phường đã đốn cây bàng già trước cổng vì rễ đội nền. Nhiều cựu học sinh tiếc.',
  '“Tụi tui hẹn nhau ở đó ba năm,” một bạn viết. “Giờ còn cái gốc.”',
], { keys: 'cay bang cong truong cap ba', tag: 'Đời sống', after: 'nhau' });
page('phobay.vn/sim-rac', 'Phố Bảy Hôm Nay', 'Cảnh giác sim mua không cần giấy tờ', '1 tháng trước', [
  'Công an phường khuyến cáo: nhiều tiệm tạp hoá còn bán sim không đăng ký. Tin nhắn từ sim này rất khó truy.',
  'Người bán nên ghi sổ số sim và ngày bán. Người nhận tin quấy rối nên giữ lại máy, đừng xoá.',
], { keys: 'sim rac tin nhan tap hoa so', tag: 'An ninh', after: 'dieu_tra' });

// ───── đời thường ─────
page('anngon.vn/mi-trung', 'Ăn Ngon Một Mình', 'Mì trứng cho người lười, 7 phút', '', [
  'Nước sôi, mì vô trước, ba phút thì đập trứng. Đừng khuấy.',
  'Một nhúm hành lá là đủ để thấy mình có chăm sóc bản thân.',
  'Ăn xong rửa nồi liền. Để tới mai là thành ba nồi.',
], { keys: 'mi trung nau an mot minh', tag: 'Bếp' });
page('gocstreamer.vn/kenh-nho', 'Góc Streamer', 'Mẹo giữ người xem cho kênh nhỏ', '', [
  'Lên sóng đều giờ. Người ta quay lại vì biết mấy giờ bạn có mặt.',
  'Chào tên người mới vào. Đừng cãi nhau với người phá, khoá là xong.',
  'Thua thì cười. Không ai ở lại xem một người bực mình.',
], { keys: 'stream kenh nguoi xem len song', tag: 'Nghề' });
page('gocstreamer.vn/que-diem', 'Góc Streamer', 'Que Diêm Đại Chiến: mỗi tướng một bài', '', [
  'Lửa: ra chiêu Q trước để đẩy địch vào góc rồi mới nhảy W. Để dành R cho lúc boss vừa hụt đòn.',
  'Gió: nhanh nhưng mỏng. Lướt xuyên qua boss, đừng lướt ra xa.',
  'Đá: chậm mà lì. Khiên E chặn được cả đòn đỏ nếu bấm đúng nhịp.',
], { keys: 'que diem dai chien chieu tuong meo', tag: 'Trò chơi' });
page('ngudungyen.vn/mat-ngu', 'Ngủ Cho Yên', 'Mất ngủ kéo dài: đừng nằm ráng', '', [
  'Nằm quá nửa tiếng không ngủ được thì ngồi dậy, làm việc gì chán chán.',
  'Cà phê sau ba giờ chiều vẫn còn trong người lúc nửa đêm.',
  'Nếu hay thức giấc đúng một giờ mỗi đêm, thử ghi lại giờ đó trùng với chuyện gì.',
], { keys: 'mat ngu ngu khong duoc thuc giac', tag: 'Sức khoẻ' });
page('ngudungyen.vn/tri-nho', 'Ngủ Cho Yên', 'Khi đầu óc tự đóng một cánh cửa', '', [
  'Có người mất hẳn một quãng nhớ sau một cú sốc, trong khi mọi chuyện trước và sau vẫn rõ.',
  'Người nhà thường được khuyên đừng ép. Nhưng quãng đó không biến mất: tay chân vẫn nhớ đường, miệng vẫn quen câu.',
  'Ai thấy mình đang ở một nơi mà không rõ vì sao tới, nên đi khám và đừng đi một mình.',
], { keys: 'quen tri nho mat tri nho benh', tag: 'Sức khoẻ', after: 'dieu_tra' });
page('benxemientay.vn/gio-xe', 'Bến xe miền Tây', 'Giờ xe các tuyến cuối tuần', '', [
  'Thứ Bảy: chuyến sớm nhất 5 giờ 30, sau đó mỗi 45 phút một chuyến tới 17 giờ.',
  'Khách chờ ngồi ở dãy ghế sát cửa soát vé số 2. Quầy vé mở từ 5 giờ.',
], { keys: 'xe ben mien tay thu bay gio ve', tag: 'Đi lại' });

// ───── những nơi gặp trong chuyện ─────
page('dienmayminh.vn', 'Điện máy Minh', 'Quạt máy cũ, bảo hành ba tháng', '', [
  'Tiệm nhỏ bên kia cầu, sửa và bán quạt, nồi cơm, bàn ủi. Mở từ 8 giờ sáng.',
  'Chủ tiệm không nhận hàng sau 9 giờ tối và không tiếp người lạ đứng chờ trước cửa.',
], { keys: 'quat dien may minh sua', tag: 'Mua bán', after: 'dieu_tra' });
page('quanmua.vn', 'Quán Mưa', 'Cà phê sân sau, mở tới 22 giờ 30', '', [
  'Quán nhỏ có mái tôn, trời mưa nghe rõ. Bàn số bảy nhìn thẳng ra cột đèn bên kia đường.',
  'Quán không cho khách ngồi quá giờ đóng cửa.',
], { keys: 'quan mua ca phe ban so bay', tag: 'Quán xá', after: 'xong_vy' });
page('phobay.vn/ca-phe-hau', 'Phố Bảy Hôm Nay', 'Xe cà phê của người pha chế cũ', '5 ngày trước', [
  'Anh Hậu bỏ quán ra đẩy xe riêng. “Đứng quầy nhiều năm, mặt ai hay ngồi chờ là tui nhớ hết,” anh cười.',
], { keys: 'hau ca phe xe pha che', tag: 'Đời sống', after: 'xong_loan' });
page('dhphuongnam.edu.vn/co-van', 'Đại học Phương Nam', 'Giờ tiếp sinh viên của cố vấn học tập', '', [
  'Sinh viên gặp cố vấn tại phòng 2.04 nhà A, từ 16 đến 18 giờ, thứ Hai tới thứ Sáu.',
  'Cửa phòng tiếp sinh viên phải để mở trong suốt giờ làm việc.',
], { keys: 'dai hoc co van thay phong khoa', tag: 'Nhà trường', after: 'xong_thao' });

// ───── lịch sử duyệt web: máy nhớ, người thì không ─────
seen('Hôm qua 02:14', 'mẹo né đòn đỏ que diêm', { url: 'gocstreamer.vn/que-diem' });
seen('Hôm qua 23:40', 'mì trứng 7 phút', { url: 'anngon.vn/mi-trung' });
seen('3 ngày trước 03:55', 'mất ngủ đúng một giờ mỗi đêm', { url: 'ngudungyen.vn/mat-ngu' });
seen('14/09/2019 01:07', 'quên mất mấy ngày có phải bệnh không', { after: 'dieu_tra' });
seen('21/03/2019 00:32', 'nhà trọ khu phố 4 còn phòng trống không', { after: 'xong_vy' });
seen('02/02/2019 22:19', 'quán cà phê mưa mấy giờ đóng cửa', { after: 'gap_hau' });
seen('18/05/2019 02:46', 'chốt cửa bị kẹt mở từ bên ngoài', { after: 'xong_hau' });
seen('30/05/2019 23:58', 'làm sao để người ta chịu nghe mình nói', { after: 'xong_thao' });
seen('20/08/2019 04:11', 'người chết rồi nhắn tin có nhận được không', { after: 'xong_me' });

fs.writeFileSync(path.join(__dirname, '..', 'data', 'story', 'web.json'), JSON.stringify({
  bookmarks: ['gocstreamer.vn/kenh-nho', 'gocstreamer.vn/que-diem', 'anngon.vn/mi-trung', 'phobay.vn/cho-dem'], pages, history,
}, null, 1) + '\n');
console.log('Đã viết', pages.length, 'trang,', history.length, 'dòng lịch sử');

// ───── mạng xã hội trong máy ─────
const posts = [];
const post = (who, when, text, o = {}) => posts.push({ who, when, text, ...o });
post('Tiệm sửa xe An', '2 giờ', 'Nhận vá, thay nhớt, chửi miễn phí. Tối nay đóng sớm, có việc nhậu.', { likes: 14, said: [['Đức', 'Nhậu mà kêu là việc hả.'], ['An', 'Mày mua mồi chưa mà nói.']] });
post('Tạp hoá cô Chín', '5 giờ', 'Trứng về rồi nghen. Ai lấy hai chục trở lên cô để giá cũ.', { likes: 31, said: [['Bún cô Tư', 'Để tui ba chục.']] });
post('Hội săn quán ăn Phường Bảy', 'Hôm qua', 'Bánh ướt đầu chợ Lò Gốm: đi trước sáu giờ, sau sáu giờ là hết chả.', { likes: 88, said: [['Đức', 'Có thằng bạn tui ngủ tới mười giờ mà cứ đòi ăn.']] });
post('Lớp 12A3 · họp mặt', '3 ngày', 'Năm nay ai về được thì về. Chụp lại tấm hình cũ, đứng đúng chỗ cũ. Chỗ nào trống thì để trống.', { likes: 27, after: 'nhau', said: [['Vy', 'Mình bận rồi.'], ['An', 'Bận suốt bảy năm hả Vy.']] });
post('Ngọc Linh', '02/06/2019', 'Trời mưa nguyên tuần. Áo phơi hoài hổng khô.', { likes: 9, after: 'anh_tho', said: [['Thảo', 'Bữa nào rảnh ghé tui chơi nghen.']], seen: 'Bạn đã thích bài này lúc 02:51' });
post('Điện máy Minh', '1 tuần', 'Quạt đứng đã vệ sinh, chạy êm. Miễn hỏi chuyện cũ.', { likes: 4, after: 'gap_minh' });
post('Xe cà phê Hậu', '4 ngày', 'Trời lạnh có thêm món gừng. Khách quen khỏi gọi, đứng đó là tui biết ly nào.', { likes: 40, after: 'xong_loan' });
post('Ngọc Linh', '06/06/2019', 'Tháng Bảy con về nha mẹ.', { likes: 1, after: 'xong_tro', said: [['Mẹ', 'Ừ. Về mẹ nấu canh chua.']], seen: 'Bạn đã xem bài này 1.204 lần' });
fs.writeFileSync(path.join(__dirname, '..', 'data', 'story', 'xa_hoi.json'), JSON.stringify({ posts }, null, 1) + '\n');
console.log('Đã viết', posts.length, 'bài đăng');

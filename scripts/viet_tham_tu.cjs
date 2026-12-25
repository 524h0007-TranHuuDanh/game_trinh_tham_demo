// Trò giải đố "Thám Tử Phố Bảy" trong máy Khải: mỗi vụ tập cho người chơi một thói quen dùng được ngoài đời thật trong game
// (đối lời khai với đồ vật, xếp giờ giấc, so nét chữ). Chạy: node scripts/viet_tham_tu.cjs rồi gõ load.
const fs = require('fs'), path = require('path');
const cases = [
  { id: 'sua', title: 'Vụ 1 · Ly sữa của chị Mập', kind: 'lie',
    intro: 'Sáng ra, ly sữa trên bàn bếp đổ, con mèo bị la. Ba người trong nhà, một người nói không thật. Chọn câu nói láo, rồi chọn món đồ cãi lại câu đó.',
    lines: [['Bé Na', 'Con ngủ tới bảy giờ, mẹ kêu mới dậy.'], ['Ba', 'Ba đi làm lúc sáu giờ, lúc đó ly còn đứng yên.'], ['Cậu Tư', 'Tui hổng có vô bếp, tui ngủ ngoài võng suốt đêm.']],
    things: [['dep', 'Dép của cậu Tư', 'Đôi dép tổ ong nằm ngay cửa bếp, đế còn dính sữa đã khô.'], ['meo', 'Con mèo', 'Ngủ trên nóc tủ. Bốn chân sạch trơn.'], ['dong_ho', 'Đồng hồ bếp', 'Chạy đúng giờ.']],
    answer: ['Cậu Tư', 'dep'], right: 'Cậu Tư dậy uống nước lúc khuya, quơ trúng ly. Con mèo được minh oan. Lời nói thì dễ, cái đế dép khó cãi hơn.' },
  { id: 'gio', title: 'Vụ 2 · Buổi tối mất chiếc xe đạp', kind: 'order',
    intro: 'Muốn biết xe mất lúc nào thì xếp mấy tờ này theo đúng giờ, tờ sớm nhất trước. Bấm lần lượt.',
    things: [['com', 'Biên nhận cơm tấm', '“Một phần sườn, mang về. 18:40.” Người mua dặn: ăn xong mới đi.'], ['tin', 'Tin nhắn cho mẹ', '“Con ăn rồi, giờ con dắt xe ra tiệm.”'], ['va', 'Phiếu vá xe', '“Nhận xe 19:20, hẹn 19:45 lấy.”'], ['mat', 'Lời cô bán nước', '“Tui thấy chiếc xe dựng trước tiệm vá. Đèn đường vừa bật lại sau cúp điện, chắc tám giờ.”'], ['bao', 'Tờ trình báo', '“Mười giờ đêm tôi ra lấy thì không còn xe.”']],
    order: ['com', 'tin', 'va', 'mat', 'bao'], right: 'Tám giờ xe còn đó, mười giờ thì mất. Đừng tin trí nhớ về giờ giấc: tin giấy, rồi mới xếp lời người vào giữa.' },
  { id: 'chu', title: 'Vụ 3 · Ai viết tờ “trả sách”', kind: 'lie',
    intro: 'Tờ giấy kẹp trong sách thư viện viết: “Trả giùm nghen, mình bận.” Ba người đều chối. Chọn người nói không thật, rồi chọn chỗ chữ tố họ.',
    lines: [['Hà', 'Chữ tui tròn lắm, đâu có nghiêng vậy.'], ['Kiệt', 'Tui viết chữ g móc ngược lên, ai cũng biết. Tờ này đâu phải.'], ['Vân', 'Tui không bao giờ viết “nghen”. Tui viết “nha”.']],
    things: [['g', 'Chữ g trong tờ giấy', 'Cái đuôi móc ngược lên, khoằm như lưỡi câu.'], ['nghieng', 'Độ nghiêng', 'Cả hàng chữ đổ về bên phải.'], ['muc', 'Màu mực', 'Mực tím. Tiệm nào cũng bán.']],
    answer: ['Kiệt', 'g'], right: 'Người ta đổi được giọng, đổi được giấy, ít ai nhớ đổi cái đuôi chữ g. So chữ thì so chỗ tay viết theo thói quen.' },
  { id: 'banh', title: 'Vụ 4 · Người chưa từng tới tiệm bánh', kind: 'lie', after: 'dieu_tra',
    intro: 'Ông Lâm thề chưa bao giờ ghé tiệm bánh bên kia cầu. Ông không có lý do gì để giấu. Vậy mà…',
    lines: [['Ông Lâm', 'Tui chưa qua bên đó bao giờ.'], ['Cô bán bánh', 'Ổng ghé hoài, tối nào cũng đứng ngay chỗ đó.'], ['Con ông Lâm', 'Ba ít đi đâu lắm.']],
    things: [['tui', 'Túi giấy trong áo khoác', 'Túi bánh của đúng tiệm đó, đề ngày hôm qua.'], ['ve', 'Vé xe', 'Không có.'], ['anh', 'Tấm ảnh cũ', 'Ông Lâm trẻ, đứng trước một cái lò.']],
    answer: ['Ông Lâm', 'tui'], right: 'Câu của ông Lâm sai. Nhưng ông không nói láo. Người giấu giỏi nhất thường nói ít nhất. Đối chiếu giấy trước, hỏi người sau.' },
];
fs.writeFileSync(path.join(__dirname, '..', 'data', 'story', 'tham_tu.json'), JSON.stringify({ cases }, null, 1) + '\n');
console.log('Đã viết', cases.length, 'vụ');

# Kế hoạch: cuộc sống của Khải

Khải vừa chia tay Linh, giờ làm streamer, ngủ ngày thức đêm. Khải tự sống cuộc sống của mình trong một căn nhà hai tầng;
người chơi vừa quan sát, vừa cầm lái bất cứ lúc nào, và nhập vai Khải khi lên sóng.

## Ba nguyên tắc

1. **Khải là người tương tác, người chơi là người xem và người lái.** Cầm gì thì mắt nhìn vào đó, tay chạm thật vào đó. Người chơi ra lệnh thì Khải dừng việc riêng mà làm; thôi ra lệnh thì Khải sống tiếp.
2. **Mọi thứ là dữ liệu.** Giờ giấc, nhu cầu, đồ vật, lời chat, món ăn, chiêu của boss đều nằm trong `data/`, sửa được bằng web và dòng lệnh.
3. **Đồng hồ là xương sống.** Một nguồn giờ duy nhất quyết định trời sáng tối, lịch sinh hoạt, giờ lên sóng, giờ shipper tới.

## Bài học từ các game khác

- *The Sims*: đồ vật tự "quảng cáo" nó đáp ứng nhu cầu nào (giường cho sức, bếp cho no). Nhân vật chấm điểm rồi **bốc ngẫu nhiên trong vài việc điểm cao**, không luôn lấy việc cao nhất, nên không giống máy. Bản đầu tự lái giỏi quá thành ra người chơi can thiệp chỉ làm tệ đi: vậy Khải phải sống được nhưng **không tự sống tốt**. Bỏ mặc thì Khải ăn mì, thức quá giờ, trễ stream; người chơi vào mới khá lên.
- *Game đóng vai người kiểm duyệt chat*: việc cấm người có cái giá. Cấm kẻ độc hại thì đỡ mệt tinh thần, cấm nhầm fan thì mất người xem.
- *Cảm giác đánh trong game hành động*: một cú trúng là 5 tới 8 phản hồi nhỏ trong khoảng 100 ms (khựng hình 40 tới 120 ms, rung, chớp, bật lùi, hạt, số, tiếng). Rung tính theo bình phương độ mạnh để đòn nhẹ gần như không rung. Chỉ dùng cho lúc trúng đòn.
- *Nhà cắt lớp*: tường quay lưng về máy quay thì ẩn, tường xa thì giữ; cắt theo từng phòng có người.

Nguồn: [GMTK, AI của The Sims](https://gameindustrylibrary.com/documents/gmtk-the-genius-ai-behind-the-sims), [Will Wright, PC Gamer](https://www.pcgamer.com/games/the-sims/will-wright-says-the-original-sims-ai-was-actually-too-good-almost-anything-the-player-did-was-worse-than-the-sims-running-on-autopilot), [Programming Objects in The Sims](https://qrg.northwestern.edu/papers/Files/Programming_Objects_in_The_Sims.pdf), [Juice that matters](https://molbv.github.io/blog/2025-06-24-juice-polish.html), [Hit stop và rung màn hình](https://dev.to/saltmire/godot-4-screen-shake-and-hit-stop-in-one-script-11eh), [Walls cutaway](https://forums.ea.com/discussions/the-sims-4-general-discussion-en/sims-1-type-cutaway-walls/309286).

## Các giai đoạn (dễ và nền tảng trước)

| # | Tên | Độ khó | Cần xong trước |
|---|---|---|---|
| 1 | Tương tác cho thật | Dễ | không |
| 2 | Đồng hồ, ngày đêm, Khải tự sống | Vừa | 1 |
| 3 | Máy tính và hai trò chơi | Vừa tới khó | 1 |
| 4 | Lên sóng | Vừa | 2, 3 |
| 5 | Căn nhà hai tầng | Khó nhất | 2 |
| 6 | Ăn uống, shipper, pha cà phê | Vừa | 2, 5 |
| 7 | Khép vòng lặp và mạch truyện | Vừa | tất cả |

### 1. Tương tác cho thật
- Hết vệt đen ở ngón cái; ly cà phê cầm đúng.
- Mắt và đầu hướng vào đúng món đang cầm: ảnh, điện thoại, sách thì nhìn hẳn; ly, điếu thuốc thì liếc từng lúc.
- Bấm thẳng vào món trên tay Khải, món trên tay luôn được ưu tiên hơn máy tính phía sau.
- Bức ảnh thành chuyện thỉnh thoảng, không phải lúc nào cũng cầm.

**Xong khi:** từng món được soi cận, bấm trúng món đang cầm dù nó che máy tính.

### 2. Đồng hồ, ngày đêm, Khải tự sống
- `data/life/khai.json`: giờ bắt đầu, tốc độ thời gian (mặc định 1 giờ trong game là 1 phút thật), nhu cầu, lịch, điểm của từng việc. Lệnh `life.time`, `life.speed`, `life.do`, `life.state`.
- Mô hình đồng hồ điện tử số sáng trên bàn, hiện đúng giờ game.
- Màu trời, trăng hay nắng qua cửa sổ, độ sáng phòng nội suy theo giờ.
- Nhu cầu: sức, no, tỉnh táo, tinh thần, vệ sinh. Mỗi việc khai nó bù nhu cầu nào và hợp giờ nào.
- Lịch: khoảng 6 giờ sáng kéo rèm kín, tắt đèn, ngủ; khoảng 16 giờ dậy; tối kéo rèm ra; 21 giờ lên sóng.
- Thú bông: với lấy, xoay qua xoay lại ngắm, đặt lại chỗ cũ.
- Người chơi ra lệnh thì việc tự phát nhường ngay, và chỉ tiếp tục sau một lúc không ai động vào.

**Xong khi:** để yên cho chạy hết 24 giờ game, Khải ngủ, dậy, làm việc đúng nhịp, không kẹt.

### 3. Máy tính và hai trò chơi
- Màn hình nền: biểu tượng, cửa sổ kéo được, thanh dưới có giờ game.
- **Người que đấu boss**: đánh thường ba nhịp, chiêu, lướt né, đỡ đúng lúc; boss báo đòn trước, đổi kiểu ở nửa máu; khựng hình, rung, vệt chém, tàn ảnh.
- **Bắn súng theo đợt**: ngắm chuột, nạp đạn, địch nhiều loại, nâng cấp giữa đợt, chuỗi hạ gục.
- Lõi chung: nhịp cố định 60 lần một giây, đệm phím, bộ hạt, rung. Mỗi trò báo sự kiện (hạ gục, trúng đòn, né đẹp, chết, thắng) để giai đoạn 4 dùng.
- Khải trong phòng gõ phím, cầm chuột, đổi nét mặt theo diễn biến.

**Xong khi:** chơi trọn một ván mỗi trò, thắng và thua đều được, giữ 60 khung hình.

### 4. Lên sóng
- Tới giờ, Khải ngồi vào bàn, một đoạn thoại dẫn người chơi vào vai: chào khán giả, chọn câu mở màn, chọn trò.
- Chat có nhân vật: fan, dân đùa, kẻ độc hại, người ghét, người mới, người quen cũ. Mỗi người có tên, tính, trí nhớ ngắn; câu ghép từ khuôn, theo sự kiện của trò và theo điểm kỹ năng, không lặp gần nhau.
- Bấm vào tên để trả lời, cảnh cáo, cấm. Cấm đúng thì tinh thần đỡ, cấm nhầm thì chat phản ứng.
- Donate kèm lời nhắn, có lúc là thử thách nhận hay từ chối.
- Số người xem theo kỹ năng, không khí và độ đều đặn. Hết buổi có bảng tổng kết.
- Chat chửi thề đời thường được, không công kích giới tính, vùng miền, sắc tộc.

**Xong khi:** một buổi trọn vẹn từ mở tới tắt; chơi giỏi và chơi dở cho hai phòng chat khác hẳn nhau.

### 5. Căn nhà hai tầng
- Tầng trên: phòng Khải, cửa ra cầu thang. Tầng dưới: phòng sinh hoạt chật (bếp, sofa, tivi), nhà vệ sinh, cửa chính. Bên ngoài: bậc thềm chỗ shipper đứng.
- `data/house/`: danh sách phòng, mỗi phòng một khối không gian, cửa nối hai phòng. Chỉ phòng có Khải được mở nắp; phòng khác đặc kín và **không vẽ**, vừa đúng ý nhà búp bê vừa nhẹ máy.
- Bước qua cửa thì phòng cũ khép, phòng mới mở, máy quay lướt theo.
- Tìm đường xuyên phòng và lên xuống cầu thang; chân đặt đúng bậc.

**Rủi ro:** bộ tìm đường hiện chỉ có một mặt sàn, máy quay phòng đang khoá một góc. Làm thử cầu thang bằng khối thô trước, đi được mới dựng đồ đạc.

**Xong khi:** Khải tự đi từ giường xuống mở cửa chính rồi quay lên, không xuyên tường, không trượt chân.

### 6. Ăn uống, shipper, pha cà phê
- Đặt món trên điện thoại, trừ tiền, chờ theo giờ game, chuông cửa, xuống nhận, mang lên ăn. Quên thì shipper gọi rồi bỏ về.
- Pha cà phê: đổ nước, bật ấm, chờ sôi, xé gói, rót, khuấy, bưng lên. Người chơi làm từng bước, hoặc Khải tự làm.
- Tắm, đánh răng, dọn rác, xem tivi.

### 7. Khép vòng lặp và mạch truyện
- Tiền stream trả tiền nhà, đồ ăn, nâng cấp máy và phòng. Lưu và mở lại.
- Mạch Linh: người quen cũ trong chat, tin nhắn, bức ảnh đổi nghĩa dần theo ngày.
- Cân bằng: chơi thử nhiều ngày game liên tiếp.

## Tiến độ

- [x] 1
- [x] 2
- [x] 3
- [x] 4
- [x] 5
- [x] 6
- [x] 7

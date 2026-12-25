# PaperStage — game điều tra "Phòng của Khải"

Engine tự viết bằng Java 21 (không thư viện ngoài) + trang web WebGL2, chạy localhost. Nội dung game là JSON trong `data/`, phần lớn do kịch bản Node trong `scripts/` sinh ra. Toàn bộ lời, tên lệnh, chú thích viết tiếng Việt. Trả lời người dùng bằng tiếng Việt.

Đọc skill trước khi làm:
- `paperstage` — chạy, kiến trúc, CLI, chỗ để sửa lỗi.
- `paperstage-noi-dung` — thêm cốt truyện, bối cảnh, cắt cảnh, cử động, nhân vật.
- `paperstage-kiem-tra` — tìm lỗi, test, soi hình.

Cốt truyện (có tiết lộ hết): `docs/kich_ban_day_du.md`. Cách chơi: `docs/gameplay_toan_bo.md`. Cách dựng nhân vật: `docs/lam_nhan_vat.md`. Lệnh: `docs/lenh.md`. Chi tiết engine: `README.md`.

## Luật của dự án
- Không hard code: nội dung nằm trong dữ liệu; việc gì web làm được thì CLI cũng phải làm được.
- JSON sinh từ kịch bản thì sửa kịch bản rồi chạy lại, không sửa tay file sinh ra.
- Nét vẽ tay 2D kiểu phim hoạt hình, không kiểu 3D bóng bẩy. Khu mới phải đầy đủ như phòng Khải: máy quay không được lộ khoảng trống của engine.
- Cử động phải có điểm tì: tay chân không trượt, khớp không gập ngược.
- Không làm âm thanh (chủ dự án yêu cầu).
- Cốt truyện giấu sự thật: đầu game không được để người chơi nghi Khải, An, Đức. Không báo đúng sai khi điều tra.
- Nội dung nguyên bản, không chép game, nhạc, nhân vật của người khác.
- `data/save` là bản lưu của người chơi: thử trên `data/save_dev` (cổng 8091), đừng `save.reset` ở cổng 8090.

---
name: paperstage-noi-dung
description: Thêm hay sửa nội dung game PaperStage - cốt truyện, thoại rẽ nhánh, hồ sơ, tin nhắn, bối cảnh, cắt cảnh, kết, cử động, nhân vật, hình vẽ. Dùng khi nâng cấp chi tiết đồ họa hoặc viết thêm truyện.
---

# Sửa gì thì chạy kịch bản nào (`node scripts/<tên>.cjs`, rồi `load`)
| Muốn sửa | Kịch bản |
|---|---|
| Đoạn thoại, chương, gợi ý | `viet_chuong` (kéo theo `viet_ap_luc`: tin nhắn, áp lực, kết; `viet_canh_moi`: cảnh thoại mới; `viet_hoi`) |
| Giấy tờ, bảng ghim, buộc tội, số điện thoại, cuộc gặp | `viet_ho_so` |
| Trang web trong game / thám tử / bám theo | `viet_web` / `viet_tham_tu` / `viet_bam_theo` |
| Bối cảnh | `dung_canh`, `dung_pho`, `dung_trong`, `dung_nha_*`, `dung_tro`, `dung_ket`, `dung_phong_khai`: sinh `scripts/*.paper`, rồi lệnh `run scripts/<x>.paper` |
| Cắt cảnh | `dung_dem_nhau`, `dung_chia_tay`, `dung_anh_tho`, `dung_man_ket`, `dung_ket_khac` (dùng `phim.cjs`) |

Sau `.paper` xem `git diff data/project.json`: map mở đầu phải giữ `phong_khai`.

# Thoại
`talk(id, mốc, ...câu)`; câu `'Tên: lời'`; `'?mốc …'` chỉ hiện khi có mốc, `'!mốc …'` khi chưa; mảng `[[chữ nút, câu đáp…], …]` là rẽ nhánh. `film(id, map, cắt_cảnh)` nói xong thì chiếu.

# Bối cảnh mới
Theo mẫu `SCENE(...)` trong `dung_canh.cjs`: `model()` + hàm khối ở `giay.cjs`, `do_phong.cjs`, `do_nha.cjs`; thêm vào `SETS` trong `viet_ho_so.cjs` để cuộc gặp diễn ở đó. Không có lệnh viết chữ: biển hiệu vẽ từng nét (`sign()`), cỡ nét tính bằng mét.

# Cắt cảnh
`new Film(tên, {map, then, done, back}, {K:{id, at, turn}, …})`, tối đa ba vai; `cut(mắt, đích)`, `dolly`, `pose`, `face`, `say`, `voice`, `go`, `turn`. Toạ độ mét; `turn` 0 quay mặt về -X, 90 về +Y.

# Cử động và nhân vật
Dáng ở `data/behavior/poses.json`, hành động từng bước `acts.json`, mã hành động chung `actions.json`; dựng bằng tay: `gesture.open … gesture.save`. Đọc `docs/bo_chuyen_dong.md`, `docs/animation.md`, `docs/lam_nhan_vat.md` (tranh gốc là chuẩn). Bảng khoá trong `README.md`.

## Nét mặt và khung hình khi nói chuyện
- Câu thoại không khai `feel` thì `scripts/net_mat.cjs` đoán theo dấu câu, từ ngữ và tính người nói; đã khai thì giữ nguyên. Nét lảng tránh của An, Đức, Khải phải khai tay, đúng chỗ truyện muốn lộ.
- Lúc trò chuyện máy tự ghé lại khung hai người. Cỡ khung ở `data/style/drawing.json`, mục `talkShot`: `half` nửa chiều cao khung (m), `height` độ cao ngắm, `spread` nới theo khoảng cách hai người, `reach` xa quá thì thôi, `speed` độ nhanh, `aside` góc lệch tối thiểu (độ) giữa hướng máy và hai người, `turn` máy được xoay thêm tối đa. Hai người tự quay lại với nhau (`Engine.meetEyes`); ai có `act` riêng ở chỗ đứng thì vẫn làm việc của mình.
- Phim: `film.nhin(ai, người|[x,y,z])` quay đầu, bỏ trống là thôi; `say(..., { react: { K: 'NÉT_MẶT' } })` đổi mặt người nghe giữa câu.

## Người đứng trong phòng, ngoài phố
`after`/`until` là mốc đến và đi; `gone` là mốc biến mất hẳn; `elsewhere` là mã chỗ khác của cùng người đó (chỗ kia đang mở thì chỗ này trống). Đừng đặt ai ở chân cầu thang hay lối hẹp: người thật đẩy Khải ra 46 cm nên Khải sẽ kẹt.

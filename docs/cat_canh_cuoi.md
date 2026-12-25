# Hai cắt cảnh cuối

Lời thoại, cú máy và tư thế nằm trong `scripts/dung_man_ket.cjs`; sân khấu trong `scripts/dung_ket.cjs`; bảy tấm ảnh và hình Linh, Khải, An, Đức hồi nhỏ trong `scripts/dung_ky_uc.cjs`.

| Muốn sửa | Chạy |
| --- | --- |
| Lời, cú máy, đòn đánh, tư thế "Kết …" | `node scripts/dung_man_ket.cjs`, rồi `load` |
| Kho ảnh, nghĩa trang | `node scripts/dung_ket.cjs`, rồi `run scripts/ket.paper` |
| Khung cảnh trong ảnh | `node scripts/dung_ky_uc.cjs`, `run scripts/ky_uc.paper`, `load`, chụp lại từng map `anh_k1` … `anh_k9` vào `data/sprites/ky_uc/` |

Xem thử: `cut.play ket_doi_mat`, `cut.play ket_nghia_trang`, tua bằng `cut.seek <giây>`.

## Dưới gầm cầu thang (`ket_doi_mat`)

Mở từ cửa kho ở tầng dưới, sau khi mở ngăn kéo. Xong thì ghi mốc `xong_dung`, về nhà.

1. Nhìn bằng mắt Khải. Bảy tấm ảnh từ cổng trường tới ô cửa sổ trong mưa, mỗi tấm một giọng nói cũ. Tới tấm thứ sáu Khải mới hiểu ai cầm máy.
2. Tấm kính đen. Mặt mình, rồi mặt Đức sau vai.
3. Quay lại: Đức cầm dao lao tới. Cảnh chậm dần, mũi dao sát mặt.
4. Cắt ra ngoài: An bay vô đá văng dao, dao cắm xuống bàn.
5. Đánh nhau: húc, hụp, đấm bụng, đấm mặt, tràng ba cú An chỉ đỡ, bắt nắm tay, đạp, cú cuối.
6. Đức thua mới nói. Rồi hỏi tới An. An nắm cổ áo.
7. Khải cúi gằm bước tới, kêu buông ra, đấm An yếu xìu.
8. Cả ba im lặng.

## Tới nhà (`ket_nghia_trang`)

Chiếu sau khi Khải kể hết cho cô Hạnh ở cổng xanh. Xong thì ghi mốc `het`, hiện trang tổng kết.

Ba đứa dưới mưa, không ai che dù. Khải quỳ trước mộ. Bé Linh cột nơ trắng hiện mờ, vỗ vai, nói chuyện, rồi đi. Trên bia còn cái nơ. Không có câu nào là tha.

## Đường mới dùng trong cắt cảnh

| Đường | Giá trị | Để làm gì |
| --- | --- | --- |
| `place` | `[x, y, z]` mét, tính từ `start` | đặt người đúng chỗ, không qua vật lý: bay, bị đẩy, ngã |
| `shown` | 0 đến 1 | 0 là không vẽ (góc nhìn thứ nhất), giữa chừng là bóng mờ |
| `tempo` | 1 là thường | người này đổi tư thế nhanh gấp mấy lần |
| `rate` | 1 là thường | cả cảnh nhanh hay chậm |
| `impact` | 0 đến 1 | nét gió lúc va chạm |

Ngoài ra `extras` là người đứng nền `{cast, at, face, act, feel, from, until}` (không nói, không đi), `title` là tên hiện lúc kéo rèm. Đoạn thoại có `"film": {"map", "cutscene"}` thì nói xong là chiếu.

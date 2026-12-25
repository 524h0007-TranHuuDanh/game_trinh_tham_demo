# Làm một nhân vật mới: quy trình và bảng kiểm

Đúc kết từ Khải, Linh và căn phòng. Nguyên tắc số một: **tranh gốc là chuẩn**. Mô hình lệch tranh thì sửa mô hình, không "vẽ lại cho đẹp".

## 1. Tranh cần có trước khi bắt đầu

Thiếu tranh thì máy phải đoán, và chỗ đoán là chỗ hay lỗi.

| Tranh | Yêu cầu |
|---|---|
| Đầu 5 góc: 0, 45, 90, 135, 180 độ | cùng tỉ lệ; mắt, tai, cằm cùng một độ cao ở mọi góc; đầu thẳng, không nghiêng, không cúi |
| Nét mặt trên tờ góc | mặt bình thường, mở mắt, miệng ngậm; nền trơn một màu, tóc tách khỏi nền |
| Đường hàm | thấy rõ ở 0, 45, 90: không để tóc, cổ áo che mất cằm và góc hàm |
| Toàn thân + trang phục | trước, nghiêng, sau; chi tiết (cổ áo, cúc, giày) đủ rõ để so |
| Nét mặt mẫu (nên có) | vui, buồn, giận, ngạc nhiên, ngượng: để biết người này biểu cảm kiểu gì |

## 2. Thứ tự làm (xong bước này mới sang bước sau)

Sửa một bước trước thì phải kiểm lại mọi bước sau nó.

1. **Tạo từ ma-nơ-canh**: `character.new <mã> name="..."` (kế thừa `mannequin`). Hồ sơ chỉ ghi chỗ khác ma-nơ-canh. Muốn mượn dáng, đồ, đầu thì `character.borrow`.
2. **Dáng người**: chiều cao, vai, tỉ lệ tay chân. Chốt trước khi làm đầu, vì đổi cỡ đầu (`shape.set <mã> headSize`) sẽ kéo theo tóc và mặt.
3. **Khớp tranh đầu**: `headTurn.views.N.cut`, `anchor`, `cm` cho đủ 5 góc đến khi tai, mắt, cằm thẳng hàng.
4. **Khối sọ và quai hàm** (mục 3). Soi bằng `view.skull face` (mặt có tranh, không tóc).
5. **Mặt**: mắt sống, mí, mày, miệng (mục 4).
6. **Tóc**: mặt bóc tóc (`headTurn.views.N.bare`) rồi tóc giả (`headMesh.hair.wig`), khớp bằng `fitWig`. Mũ, nơ sau cùng.
7. **Quần áo** cùng nét với đầu: viền nâu mảnh, mảng bóng đặt tay đúng chỗ vải gấp (bóng sinh ngẫu nhiên trông như vằn).
8. **Cử động và cầm đồ** (mục 5).

Kinh nghiệm từ Đức (người đầu tiên làm theo quy trình này):
- Tóc: `node scripts/khop_toc.cjs <mã> 90` rồi `save`. Tóc xoăn thêm `wig.curl`; mũ tóc lòi ra sau thì lùi các mốc sọ sau, chỉnh `wig.cap`.
- Đeo kính: cho cả gọng vào `bare.keep`, hai mục đầu của `keep` phải là hai con mắt (dùng để chớp).
- Búi tóc: `headMesh.hair.wig.bun` `{ at, r, strands, twist, width }` (tâm và bán kính tính bằng cm trong hệ đầu). Tóc chải gọn thì khai thẳng từng lọn trong `wig.locks`, ngọn gom về chỗ búi (xem `data/characters/sau.json`).
- Đo tranh: mắt, miệng, cằm quyết định `cm` và `anchor` (`y_cm = (anchor_y - py) * cm`, mắt khoảng 8, miệng 2,9, đáy cằm -0,6).
- Tranh nét mặt cúi đầu, mái phủ kín mắt thì không dùng được (ra mảng vuông); tranh mở mắt, mặt thoáng thì tốt.
- Mái dày che mày thì nét giận và buồn khó phân biệt: cần tranh chừa mày.

## 3. Quai hàm đi theo góc ảnh, không thẳng băng

- Khối sọ để **rộng hơn** viền hàm trong tranh 0,1–0,4 cm. Phần thừa được gọt đúng theo nét tranh. Khối hụt vào trong thì mất đường cong má, hàm thành đường thẳng.
- Ngược lại, tô da ra cả phần sọ thừa **ngoài** nét tranh thì hàm bạnh. Vùng da lấy đúng theo `bare.skin`, nới bằng `rim` vừa đủ giữ nét mực.
- Mốc riêng (góc hàm, cằm, gò má) ghi ở `headMesh.skull.landmarks`; có mốc riêng thì để `shape.anime` = 0, không thì gò má bị bóp mất.
- Góc 45 độ là góc dễ lộ lỗi nhất: so khối trơn của ma-nơ-canh với mặt đã tô **trước khi** khớp tóc.
- Cổ lấn lên hàm thì chỉnh `headMesh.joinTop`, `ahead`; thứ vẽ đè lên má (lọn trước tai) phải nhích cùng số đó.

## 4. Nét mặt phải đọc được

- Mỗi góc 0, 45, 90 đều khai `eyes` (mi trên, mí dưới, tròng, độ dày mi) và `blink`. Góc không khai thì chỉ có mở/nhắm.
- Tròng đen luôn tựa vào mí và giữ viền đậm, **không hở lòng trắng quanh tròng**, không mất hàng mi dày (bị hở hay mất là ánh mắt vô hồn).
- Mày và miệng là thứ mang cảm xúc khi nhìn xa: kiểm `views.N.face.browWidth`, màu `headTurn.ink`. Tóc mái không che kín mày.
- Kiểm theo hai cỡ: cận mặt (đúng nét chưa) và **cỡ nhìn trong phòng** (còn phân biệt được vui, buồn, giận không). Không phân biệt được thì tăng độ mở của mày, mí, miệng hoặc thêm cử chỉ đầu, vai; đừng chỉ trông vào khoé miệng.
- Khi chụp để so: đặt mí và tròng mở đủ, chụp ở tấm vẽ cỡ đầy đủ.

## 5. Ổn định và không lỗi

| Lỗi đã gặp | Cách tránh |
|---|---|
| Sửa tóc xong mặt khác đi | mỗi lần sửa đầu, đặt ảnh chụp cạnh tranh ở đủ 5 góc |
| Đốm, vệt đen, viền lạ ở cằm, cổ | nền tranh phải trơn; chỉnh `headTurn.trim`, `dark`, `fringe`; soi ở cả 5 góc và các góc giữa |
| Vụn tóc trong tai, nét gãy ở hàm, viền đôi sống mũi | còn sót khi bóc tóc khỏi tranh: xoá bằng `bare.erase`, vẽ lại vài nét gọn bằng `bare.marks` |
| Mí, mày hiện đôi | hai tranh trộn lệch nhau: tăng `headMesh.frontHold` |
| Trượt chân, trượt người | tay chân có điểm tì, hông nhấc rồi hạ (`lift`); chụp chuỗi khung từ máy quay trong phòng |
| Tay quặp ngược, gượng | có khung trung gian; khuỷu chỉ hướng bằng `elbow` |
| Ngón xuyên đồ | đồ khai `shape` `card` hoặc `cup`, `at`, `turn`, `thumb`; ngón tự nắm (`Grasp.java`) |
| Quần áo xuyên người | thử ngồi, nằm, giơ tay, cúi |

Luật chung:
- Đổi **một** thứ, chụp, so, rồi mới đổi tiếp. Đổi nhiều thứ cùng lúc thì không biết cái nào gây lỗi.
- Số chỉnh nằm trong hồ sơ `data/`, không viết riêng cho một nhân vật trong mã.
- Sửa chung cho ma-nơ-canh thì kiểm lại **cả những nhân vật cũ**.
- `test.cmd` đạt chỉ nói mã không gãy, **không** nói hình đúng. Hình phải nhìn.
- Dựng lại Docker rồi mới kiểm trên cổng 8090.

## 6. Bảng nghiệm thu một nhân vật

Soi góc bằng `node scripts/so_goc.cjs <mã>` (hoặc nút "Ghép tranh với mô hình" ở màn Nhân vật): hàng dưới cùng chồng viền tranh lên mô hình, chỗ nào đường xanh rời khỏi hình là chỗ lệch.


- [ ] 0, 45, 90, 135, 180 độ đặt cạnh tranh: hàm, má, mũi, tai, tóc khớp
- [ ] Xoay liên tục 360 độ: không nhảy, không đốm, không hở gáy
- [ ] Cúi, ngửa, nghiêng đầu: cổ không lấn hàm
- [ ] 5 nét mặt cơ bản đọc được ở cả cận mặt lẫn cỡ trong phòng
- [ ] Chớp mắt, liếc, nói: mắt không hở trắng, miệng không thành mảng
- [ ] Đi, ngồi, nằm, đứng dậy: không trượt, không xuyên
- [ ] Cầm điện thoại, ly, sách: ngón ôm đúng món
- [ ] Nhân vật cũ không đổi hình

## 7. Cử chỉ và người phụ

- Cử chỉ dựng một lần ở tab Dựng cử chỉ, **Ghi chung**, rồi thử trên ít nhất một người thấp mập (`sau`) và một người cao (`an`).
- Người phụ không cần tranh mới: thêm một dòng trong `scripts/dung_khach.cjs`. Số đo `shape` có giới hạn, sai thì người đó đứng mãi bằng hình giấy; `test.cmd` có bài bắt lỗi này.
- Đừng mượn mặt Linh cho người lạ.

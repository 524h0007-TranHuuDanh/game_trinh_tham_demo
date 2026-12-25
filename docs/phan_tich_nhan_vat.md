# Phân tích tạo hình và thiết kế animation: Linh và Khải

## Cách đọc bản này

- **Nguồn phân tích:** tranh gốc hai nhân vật (ảnh đối thoại trên nền xanh), hình đang vẽ trong game, khung xương trong `sprite.json` và mã chuyển động. Bạn không gửi ảnh mới kèm đề bài này.
- **Đơn vị:** `đ` = 1 đầu người (đỉnh sọ tới cằm, không tính mũ và chỏm tóc). `u` = đơn vị tranh (Linh chân chạm đất ở 1328, Khải ở 1700). Linh 1đ ≈ 160u, Khải 1đ ≈ 200u.
- **Độ chính xác:** số xương lấy từ dữ liệu nên chính xác. Số "đ" và tỉ lệ so với đầu là **ước lượng ±10%**, vì góc 3/4 làm co chiều ngang.
- **Tranh gốc chỉ tới ngang đùi.** Chân, bàn chân và phần váy dưới là do engine vẽ thêm, không có gốc để đối chiếu.

---

## Phần 1. Tạo hình và tỉ lệ

### 1.1 Tỉ lệ tổng

| Mục | Linh | Khải | Nhận xét |
|---|---|---|---|
| Chiều cao theo đầu | ≈ 7,5–7,7đ | ≈ 7,5–8đ | Đúng chuẩn anime người lớn. **Giữ.** |
| Vai (kể cả áo) | ≈ 1,6đ | ≈ 1,9đ | Hợp cá tính: nữ mảnh, nam mặc áo khoác dày. **Giữ.** |
| Cánh tay vai→cổ tay | 297u ≈ **1,85đ** | 417u ≈ **2,1đ** | **Cả hai ngắn** (nên 2,2–2,5đ). |
| Cánh tay trên : cẳng tay | 165:132 = 0,80 | xa 230:187 = 0,81; gần 256:157 = **0,61** | Khải lệch hai bên. |
| Đùi : cẳng chân | 178:247 và 188:250 ≈ **0,74** | 372:357 và 348:338 ≈ 1,03 | **Đùi Linh ngắn** (nên 0,95–1,05). |
| Bàn tay so với đầu | ≈ 0,55đ | ≈ 0,5đ | Hơi nhỏ (nên 0,65–0,75đ). Một phần là phong cách anime. |

### 1.2 Danh sách lỗi

| # | Vị trí | Vì sao là lỗi | Mức | Cách sửa |
|---|---|---|---|---|
| L1 | Linh, đùi và đầu gối | Gối nằm quá cao (y≈962–978). Váy che đùi nên chân trông như hai đoạn cẳng dài. Khi ngồi xổm, gập gối sai chỗ. | **Nặng** | Dời gối xuống y≈1000. Đùi ≈ 215u, cẳng ≈ 220u. Giữ nguyên hông và cổ chân. |
| L2 | Linh, hai tay | Duỗi thẳng thì cổ tay chỉ tới y≈673, cao hơn khớp hông (785). Đây là lý do tay "khép nép" và không với tới cằm, tóc. | **Nặng** | +20%: cánh tay trên 198u, cẳng tay 160u. Lần trước tôi cân cho hai tay bằng nhau nhưng để tổng chiều dài vẫn ngắn. |
| L3 | Khải, hai tay | Hai tay chia đốt khác nhau nên khuỷu trái và phải ở độ cao khác nhau. Tổng chiều dài cũng ngắn. | **Nặng** | Cả hai: cánh tay trên 262u, cẳng tay 215u (+15%). |
| L4 | Cả hai, không có góc chính diện và sau lưng | Engine chỉ có góc 3/4. Đi vào chiều sâu vẫn thấy mặt, đi ra phía máy quay vẫn nghiêng. | **Nặng** | Vẽ thêm bộ `front` và `back` cho đầu, tóc và danh sách món thân. |
| L5 | Cả hai, lật gương khi quay hướng | Bảng tên, sổ, khuy áo, mái tóc đổi bên. | Trung bình | Chấp nhận khi đứng xa. Cho cắt cảnh gần thì vẽ riêng góc còn lại. |
| L6 | Linh, váy và thân | Tranh gốc có hàng khuy chạy qua eo, gợi ý **đầm liền**. Bản trong game thành áo rời và chân váy xếp ly. Đây là thay đổi thiết kế. | Trung bình | Bạn quyết định. Nếu theo gốc: bỏ đường ngang eo, kéo hàng khuy xuống, váy ít ly hơn. |
| L7 | Linh, vai tay xa | Tay mọc từ sau mép thân, không có khối vai. Giơ cao thì tay áo như ống cắm vào ngực. | Trung bình | Thêm xương đòn/vai: khớp vai nâng 10–25u khi cánh tay quá 60°. |
| L8 | Khải, tay đút túi | Miệng túi là một mảng phẳng che cổ tay, không theo nếp áo. | Nhẹ | Thêm đường miệng túi xéo và một nếp kéo từ cổ tay. |
| L9 | Khải, cổ áo sơ mi | Hai lớp cổ (tranh đầu và cổ vẽ thêm) chồng nhau, nhiều góc nhọn. | Nhẹ | Cắt phần cổ áo khỏi tranh đầu, chỉ giữ một lớp. |
| L10 | Cả hai, nét thân so với nét đầu | Đầu là tranh tay nhiều lớp bóng, thân là mảng phẳng và nét đều. | Trung bình | Thêm lớp bóng thứ hai, nét đậm ở nách, dưới cằm, gấu áo. |

### 1.3 Đứng, trọng tâm, silhouette, phối cảnh

- **Đối xứng:** hai bên không cần đối xứng ở góc 3/4. Chỉ L3 là lệch do sai số.
- **Trọng tâm:** cả hai dồn gần giữa hai chân nên vững, nhưng chưa có "chân trụ". Với tính trầm của Khải, dồn 65% vào chân xa, chân gần chùng gối 6–8°, hông nghiêng 3°.
- **Silhouette:** Khải tốt, đọc ngay là thám tử (áo dài, tóc rối). Linh đọc được nhờ mũ và tóc; sổ và váy trắng hơi dính thành một khối, nên thêm viền tối ở cạnh sổ.
- **Tư thế:** hai người đứng gần như cùng một dáng nghiêng. Cho Khải hơi khom vai (ngực +3°), Linh thẳng lưng (−2°).
- **Vùng dễ biến dạng khi chuyển động:** vai, khuỷu tay áo khoác, hông dưới áo khoác khi ngồi, gấu váy, mép cổ áo, chỗ tóc nối đầu.

---

## Phần 2. Khớp và cấu trúc rig

Engine này **không cắt nhân vật thành sprite rời** cho thân. Nó vẽ lại từng mảng theo xương ở mỗi khung, nên khớp không hở. Chỉ đầu và tóc là PNG. Nên giữ cách này.

Góc tính lệch so với tư thế nghỉ, dấu + là về phía trước mặt.

| Khớp | Vị trí đặt | Phạm vi | Lỗi hay gặp → cách tránh | Đã có? | Tách lớp? |
|---|---|---|---|---|---|
| Head | Đáy sọ, sau quai hàm | −20…+25° | Đầu trượt khỏi cổ → cổ bám 2 xương | Có | PNG riêng |
| Neck | Giữa hai xương đòn | −12…+12° | Thiếu nên cúi đầu bị gập cứng → chia góc 40% cổ, 60% đầu | **Thiếu** | Không |
| Shoulder L/R | Đỉnh bả vai | nâng 0…25u | Giơ tay không nhấc vai → thêm xương đòn | **Thiếu** | Không |
| Upper arm | Tâm khớp vai | −45…+170° | Nách hở → ống bo gốc | Có | Không |
| Elbow / Forearm | Giữa ống tay | 0…145°, chỉ một chiều | Gập ngược → chặn góc trong bộ chuyển động (**chưa chặn**) | Có | Lớp đè khi giơ (đã có) |
| Wrist / Hand | Cuối cẳng tay | −60…+60° | Cổ tay cứng theo cẳng → thêm xương `hand` | **Chưa xoay được** | Khung 5 ngón (đã có) |
| Spine | Hiện 1 xương `chest` | −15…+35° | Cúi như tấm ván → chia `spine` + `chest` | Thiếu 1 đốt | Không |
| Pelvis | Giữa hai hông | ±8°, x ±20u | Thân trượt khỏi chân | Có | Không |
| Hip / Thigh | Trên đáy quần | −30…+90° | Đùi tách khỏi quần → mảng hông che gốc | Có | Không |
| Knee / Shin | Giữa đầu gối | 0…140°, chỉ một chiều | Gối đảo chiều khi IK duỗi hết → giữ tối thiểu 3° | Có | Không |
| Ankle / Foot | Mắt cá | −25…+35° | Giày rời chân → cổ giày phủ lên ống (đã sửa) | Có | Không |

**Phần mềm (xương đung đưa)**

| Bộ phận | Hiện có | Cần thêm |
|---|---|---|
| Tóc dài Linh | 1 con lắc | 2 đốt nối tiếp (gốc cứng, đuôi mềm), 1 đốt riêng cho lọn trước |
| Váy | 2 con lắc trái, phải | Đủ dùng; chặn để gấu không vào trong đùi |
| Áo khoác Khải | 2 vạt | Thêm vạt sau; gập vạt theo đùi khi ngồi |
| Cổ áo | Cứng theo ngực | Giữ cứng |
| Cà vạt | 1 con lắc | Đủ |
| Mái, chỏm tóc Khải | Không | Con lắc nhỏ, biên 3° |
| Bảng tên, túi, khuy | Bám ngực | Giữ cứng |

---

## Phần 3. Idle

**Hiện tại:** thở bằng sóng sin chu kỳ 3,3 giây, dồn trọng tâm chu kỳ 14,6 giây, chớp mắt ngẫu nhiên. Tự nhiên nhưng hai người giống nhau và ít cảm xúc.

**Đề xuất:** 24 FPS, 96 khung, 4,0 giây.

| Khung | Khải (trầm, đang nghĩ) | Linh (ấm, chủ động) | Easing |
|---|---|---|---|
| 0 | Nghỉ, đầu cúi 3° | Nghỉ, đầu nghiêng 3° | — |
| 12 | Ngực bắt đầu hít: +0,8° | Ngực +1° | sine in-out |
| 30 | Đỉnh hít, vai nâng 3u | Đỉnh hít, vai nâng 4u | sine |
| 36 | Đầu theo trễ: −1° | Đầu theo trễ: +1,5° | ease out |
| 48 | Thở ra, mắt liếc xuống | Đổi trọng tâm, hông x +8u | ease in-out |
| 60 | Mép áo, tóc tới đỉnh trễ | Tóc, váy tới đỉnh trễ | lò xo |
| 72 | Dồn sang chân xa, hông x −8u | Ngón tay co nhẹ quanh sổ | ease in-out |
| 96 | Trùng khung 0 | Trùng khung 0 | — |

- **Loop không giật:** mọi sóng phải có chu kỳ là ước số của 96 khung. Khung 0 và 96 trùng cả vị trí lẫn vận tốc.
- **Biến thể để đỡ lặp:** mỗi 2–4 chu kỳ chèn một động tác nhỏ. Khải: xoa sau gáy, nhìn xa. Linh: vén tóc, ôm lại sổ.

---

## Phần 4. Walk cycle

### 4.1 Lỗi nhịp (đã sửa)

**Đính chính:** tốc độ đi của hai nhân vật là 1,6 m/s (hồ sơ nhân vật), không phải 2,6 m/s như bản đầu ghi (đó chỉ là mặc định trong mã). Một chu kỳ chân khi đó khoảng 0,73 m, tức khoảng 4,4 bước mỗi giây. Đã hạ còn 1,0 m/s, chu kỳ 1,05 m (Linh) và 1,13 m (Khải), khoảng 1,8–1,9 bước mỗi giây; chạy có sải dài hơn và chân chạm đất ngắn hơn.

### 4.2 Chu kỳ đề xuất: 24 FPS, 32 khung (1,33 giây)

| Khung | Pha | Chân trước / chịu lực | Hông | Thân, đầu | Tay |
|---|---|---|---|---|---|
| 0 | Contact | Phải chạm gót, lực chia đôi | 0 | Chúi 3°, đầu thẳng | Trái ở trước |
| 4 | Down | Phải nhận trọng lượng, gối 18° | thấp nhất, −10u | Chúi 4° | Tay đạt xa nhất (trễ) |
| 8 | Passing | Phải trụ, trái nhấc qua | +2u | Thẳng dần | Hai tay sát người |
| 12 | Up | Phải đẩy mũi chân | cao nhất, +8u | Chúi 2°, đầu nảy ≤ 4u | Phải ra trước |
| 16 | Contact đối | Trái chạm gót | 0 | Chúi 3° | Phải ở trước |
| 20 | Down | Trái nhận lực | −10u | 4° | |
| 24 | Passing | Trái trụ | +2u | | |
| 28 | Up | Trái đẩy | +8u | 2° | Trái ra trước |

- **Chống trượt chân:** chân trụ lùi đúng bằng quãng đường thân đi. Engine đã tính pha theo quãng đường, giữ nguyên.
- **Trầm tư, bí ẩn:** bước ngắn hơn 10%, chân trụ 62% chu kỳ, đầu cúi thêm 4°. Khải để một tay trong túi, tay kia chỉ đánh ±10°. Linh giữ sổ, tay kia ±12°.
- **Theo trễ:** vạt áo, váy trễ 4 khung; tóc trễ 6 khung.

---

## Phần 5. Secondary motion

Lò xo hiện dùng: `pull` là độ cứng, `drag` là hãm, `limit` là góc tối đa.

| Bộ phận | Biên độ | Trễ (khung @24) | pull / drag | Ghi chú |
|---|---|---|---|---|
| Tóc Linh, gốc | ±5° | 4 | 40 / 6 | |
| Tóc Linh, đuôi | ±12° | 7 | 24 / 3,5 | hiện 26 / 3, giới hạn 14° |
| Áo khoác Khải | ±9° khi đi | 4 | 55 / 6 | nặng, ít rung lại |
| Váy | ±10° | 3 | 80 / 7 | đang đúng |
| Cà vạt | ±8° | 5 | 90 / 5 | hiện cho tới 18°, hơi mạnh |
| Bàn tay, ngón | ±4° | 3 | 70 / 9 | **chưa có** |
| Đầu so với vai | ±3° | 4 | 70 / 11 | đang có |

Quy tắc để giữ vẻ nghiêm và buồn: đứng yên thì biên độ phụ ≤ 3°, dừng lại thì chỉ nảy một lần rồi tắt, không dùng co giãn kiểu hoạt hình vui.

---

## Phần 6. Animation điều tra

Thời lượng tính theo giây. "Blend" là thời gian chuyển từ động tác trước. ✔ đã có, ◐ có động tác gần giống, ✘ chưa có.

| # | Tên | | Đầu → cuối | Keyframe chính | Từng bộ phận | Dài | Blend |
|---|---|---|---|---|---|---|---|
| 1 | Idle | ✔ | nghỉ → nghỉ | Phần 3 | ngực, đầu, hông, tóc | 4,0 lặp | 0,25 |
| 2 | Walk | ◐ | contact → contact | Phần 4 | toàn thân | 1,33 lặp | 0,2 |
| 3 | Run | ✘ | bay → bay | chạm, nén, đẩy, bay | thân chúi 14°, khuỷu 90° | 0,66 lặp | 0,15 |
| 4 | Turn Left | ✘ | 3/4 phải → 3/4 trái | mắt, đầu, ngực, hông, chân (cách 2 khung), đổi góc ở giữa | đổi hình khi người nén 3% | 0,45 | — |
| 5 | Turn Right | ✘ | ngược lại | như trên | như trên | 0,45 | — |
| 6 | Look Around | ✔ | nghỉ → nghỉ | trái 1,0; giữ 0,8; phải 1,2; giữ 0,8 | mắt đi trước đầu 3 khung | 4,4 | 0,3 |
| 7 | Inspect Evidence | ◐ | đứng → ngồi nhìn | lấy đà 0,2; hạ 0,5; chúi đầu 0,3; giữ | gối, hông, ngực 25°, tay chạm gần đất | 1,4 + giữ | 0,25 |
| 8 | Pick Up | ✘ | ngồi → cầm vật | vươn, chạm, nắm (dáng `grip`), nhấc, đưa lên mắt | cổ tay xoay, vật bám xương tay | 1,8 | 0,2 |
| 9 | Interact NPC | ◐ | nghỉ → nghỉ | nghiêng tới, đưa tay mở, gật | ngực 5°, đầu, một tay | 2,0 | 0,25 |
| 10 | Surprise | ✘ | nghỉ → khựng | co 2 khung, bật lùi 4 khung, giữ | mắt mở to, vai nâng, tóc nảy | 0,9 | 0,08 |
| 11 | Suspicious Look | ✘ | nghỉ → liếc | mắt liếc; 6 khung sau đầu quay 8°; giữ | cằm hạ, mi sụp | 1,2 + giữ | 0,3 |
| 12 | Slow Breathing | ✔ | lặp | hít 1,6; giữ 0,4; thở 2,0 | ngực, vai | 4,0 | 0,5 |
| 13 | Stop Walking | ✘ | contact → nghỉ | bước khép, hông quá đà 6u rồi về | tóc, áo tới trước rồi lùi | 0,5 | theo pha chân |
| 14 | Start Walking | ✘ | nghỉ → contact | ngả nhẹ 3 khung, nhấc chân xa | đầu đi trước | 0,4 | 0,1 |
| 15 | Walk Into Depth | ✘ | góc sau lưng | 32 khung, chân lên xuống theo trục dọc | vai lắc ±2° | 1,33 lặp | đổi góc khi quay |
| 16 | Walk Toward Camera | ✘ | góc chính diện | 32 khung, gối về phía người xem rút ngắn | hông đưa ngang ±6u | 1,33 lặp | đổi góc khi quay |

Hai động tác đang sai, sửa sau khi tay đủ dài (L2, L3): **think** phải chạm cằm, **tuck** phải chạm tóc.

---

## Phần 7. Chuyển động chiều sâu

**Đã có sẵn:** nhân vật là tấm giấy đứng trong không gian 3D thật, máy quay phối cảnh (góc mở 0,62 rad, cách 11 m, phóng 5–18 m). Vì vậy **không cần tự co giãn theo khoảng cách**. Đặt đúng toạ độ là tỉ lệ tự đúng.

```
chiều_cao_trên_màn_hình = cao_màn_hình * cao_thật / (2 * khoảng_cách * tan(góc_mở / 2))
```

**Cần thêm:**

```
hướng = vận tốc so với máy quay
góc_nhìn = |hướng| < 45°  ? "back"      // đi vào sâu
         : |hướng| > 135° ? "front"     // đi về máy quay
         : "side"                        // kèm lật trái, phải
nếu góc_nhìn mới khác cũ trong hơn 0,12 giây: đổi      // tránh nhấp nháy

pha += quãng_đường_thật / độ_dài_chu_kỳ
side:        chân đưa theo trục ngang
front, back: chân không đưa ngang; bàn chân phía xa vẽ cao hơn và nhỏ hơn 4%

máy_quay.ngắm += (đích - máy_quay.ngắm) * (1 - exp(-dt * 4))   // hiện 7, hạ để điện ảnh hơn
```

- **Parallax:** dùng vật đặt ở độ sâu khác nhau thì máy quay tự tạo. Cần một lớp tiền cảnh tối (cột, dây phơi, vai người qua đường) và nền xa mờ, nhạt màu.
- **Bước vào phố, phòng:** khung cửa ở tiền cảnh, tối dần khi đi qua, máy quay phóng từ 11 m còn 9 m trong 1,2 giây.
- **Bóng:** đã có bóng tiếp đất. Giữ nó dính dưới bàn chân để mắt không thấy trượt.

---

## Phần 8. Chấm điểm

| Tiêu chí | Linh | Khải | Lý do |
|---|---|---|---|
| Anatomy | 5,5 | 6,5 | Linh: đùi ngắn, tay ngắn. Khải: tay ngắn, hai bên lệch. |
| Body Proportion | 6 | 7 | Chiều cao theo đầu tốt, chi chưa đúng. |
| Silhouette | 7 | 8 | Áo dài và tóc Khải rất dễ nhận. Sổ và váy Linh hơi dính khối. |
| Character Design | 8 | 8 | Mặt, tóc, trang phục rõ cá tính, đúng tranh gốc. |
| Rigging Potential | 7,5 | 7,5 | Xương theo dữ liệu, khớp không hở. Thiếu cổ, vai, cổ tay. |
| Animation Potential | 6 | 6 | 20 cử chỉ, nhưng nhiều cái chỉ cử động đầu; chưa có chạy, quay, nhặt. |
| Paper Puppet Compatibility | 7 | 7 | Mảng phẳng và viền mực hợp. Vẽ mượt hơn múa rối thật. |
| Dark Fantasy Atmosphere | 3 | 5 | Cảnh chợ sáng, màu ấm, nét đời thường. Chưa u tối hay huyền ảo. |

Về không khí: tranh gốc là đời thường ấm áp. Muốn dark fantasy thì đổi ở **ánh sáng và cảnh** (bóng đổ gắt một phía, nền lạnh, sương, đèn lồng), không cần đổi mặt hay trang phục.

---

## Phần 9. Thứ tự sửa

| Ưu tiên | Vị trí | Lỗi | Cách sửa |
|---|---|---|---|
| **1** | Bộ đi (đã sửa) | khoảng 4,4 bước mỗi giây | Đi 1,0 m/s, chu kỳ 1,2–1,35 m |
| **1** | Đùi, gối Linh (đã sửa) | Tỉ lệ 0,74 | Gối xuống y≈1000 |
| **1** | Tay cả hai (đã sửa) | Ngắn, Khải lệch | Linh 198/160u, Khải 262/215u |
| **1** | Khuỷu (đã sửa) | Chưa chặn góc | Gập tối đa 150°. Gối vốn đã luôn gập ra trước. Không chặn một chiều vì ở góc 3/4 giơ tay ngang trông như gập ngược |
| **2** | Cổ, vai, cổ tay | Thiếu xương | Thêm `neck`, `clavicle`, `hand` |
| **2** | think, tuck, scratch, point | Tay không chạm đích | Đặt đích cho bàn tay (IK) thay vì đặt góc |
| **2** | Start, Stop, Turn | Chưa có | Làm theo Phần 6 |
| **2** | Đứng | Hai người giống nhau | Idle riêng theo Phần 3 |
| **3** | Góc trước, sau | Chỉ có 3/4 | Vẽ thêm hai bộ. Nếu cần đi vào sâu ngay thì đưa lên ưu tiên 1 |
| **3** | Chạy, nhặt, soi bằng chứng | Chưa có | Phần 6 |
| **3** | Nét thân, không khí | Phẳng, sáng | Thêm lớp bóng, đổi ánh sáng cảnh |

**Giữ nguyên, không sửa:** khuôn mặt, kiểu tóc, mũ y tá, áo khoác nâu, cà vạt đỏ, chiều cao theo đầu.

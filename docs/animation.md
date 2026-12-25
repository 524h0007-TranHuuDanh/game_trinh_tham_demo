# Hệ chuyển động nhân vật

Gameplay và cắt cảnh dùng chung một runtime (`BodyAnimator`). Cắt cảnh không có đường vẽ riêng: nó chỉ
đặt những thứ mà gameplay cũng đặt được.

## Đường đi của một nhịp (1/60 giây)

1. `Performer` chọn hành động, biểu cảm (đồ thị tương thích) và giao băng tư thế cho từng phần cơ thể.
2. `Control` (tùy chọn) đè lên: tư thế theo phần, điểm nhìn, đích tay, chân, góc cộng thêm của xương.
3. `BodyAnimator`:
   - nhận việc mới theo độ trễ từng phần (đầu → chân → thân → tay) và lấy đà trước khi làm;
   - trộn tư thế, dáng đi, cảm xúc, hơi thở, dồn trọng tâm, quán tính khi đi/dừng;
   - nhìn theo (mắt → đầu, cổ → ngực) và cúi, xoay thân khi với xa;
   - giới hạn góc cột sống, cổ, đầu, cổ tay; giữ trọng tâm trên hai bàn chân;
   - IK chân và tay (không gập quá 35 độ), né thân.
4. Vải, tóc theo bộ xương; `HumanWriter` gửi cho trình duyệt.

Mọi thứ thêm vào đều đi qua lò xo, nên bật/tắt lúc nào cũng không nhảy hình.

## Dữ liệu

| Tệp | Nội dung |
| --- | --- |
| `data/behavior/poses.json` | băng tư thế (khung theo pha 0..1) |
| `data/style/motion.json` | chất chuyển động: trọng tâm, hơi thở, liếc, vượt đà, dáng đi |
| `data/cutscene/*.json` | đường thời gian cắt cảnh |

Each character may optionally define a top-level `motion` object with `*Scale` values. These multiply the shared `data/style/motion.json` traits, so actors keep distinct weight and follow-through while global zero values still turn motion off. Omitted scales default to `1`.

### Cắt cảnh

```json
{"seconds": 10,
 "tracks": {"turn": [{"t": 0, "v": 0}, {"t": 2, "v": 40, "ease": "inout"}],
            "look": [{"t": 1, "v": [110, 150, 70]}, {"t": 4, "v": null}]},
 "poses":  [{"t": 3, "name": "Suy nghĩ", "parts": ["HEAD", "HAND_RIGHT"]}, {"t": 6, "name": ""}],
 "events": [{"t": 5, "act": "NGAC_NHIEN"}, {"t": 7, "say": "Ai đó?"}]}
```

- Đường: `turn` (độ), `move` (hướng x, y trên map), `look`, `watch` (0..1: con ngươi bám mắt người diễn cùng), `handRight`, `handLeft` (cm quanh chỗ đứng),
  `footRight`, `footLeft`, `camera` (yaw, pitch, khoảng cách), `bone:HEAD|NECK|CHEST|SPINE|HIPS|HAND_R|HAND_L|CLAVICLE_R|CLAVICLE_L`.
- `ease`: `smooth` (mặc định), `inout`, `linear`, `hold`. `v: null` là nhả đường đó ra.
- Sự kiện: `act`, `stop`, `say`, `hush`, `situation`.

## Lệnh (web: Ctrl+K, hoặc `paper.cmd`)

`cut.list`, `cut.play <tên>`, `cut.pause`, `cut.seek <giây>`, `cut.speed <lần>`, `cut.stop`, `cut.state`,
`actor.look x,y,z|off`, `actor.reach right|left x,y,z|off`, `data.set cutscene/<tên> ...`.

Công cụ dựng cắt cảnh sau này chỉ cần sửa tài liệu bằng `data.*` (có kiểm tra và hoàn tác) rồi gọi `cut.seek`.
Tua là diễn lại từ đầu nên cùng một thời điểm luôn ra cùng một hình; cảnh càng dài tua càng lâu.

## Chưa có

- Chỉ có bộ xương người 43 khớp (`Bones`); sinh vật hay thân khác cấu trúc cần tách mô tả xương ra dữ liệu.
- Chưa có giao diện timeline kéo thả.
- Giới hạn khớp là giới hạn góc chung, chưa tách theo từng trục.
- Ngồi chưa gắn với ghế trong cảnh; chân chưa tự dò bậc thang.

## Hai người cùng diễn

- Gameplay: `hero.partner <mã>|none` gọi thêm một diễn viên; `chat "câu" [partner]` nói kiểu trò chuyện (phụ đề, đang đi vẫn nói).
- Cắt cảnh: mục `partner` gồm `character`, `at` (lệch vai chính, mét) và `tracks`, `poses`, `events` riêng. Sự kiện `chat` dùng được cho cả hai.
  Ví dụ: `data/cutscene/di_dao.json`, chạy bằng `cut.play di_dao`.
- Thám tử nam: `data/characters/detective.json` kế thừa `mannequin.json`, chỉ ghi chỗ khác (hệ số nắn, đồ, tranh đầu). `height` phóng cả người khi vẽ.

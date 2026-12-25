# PaperStage

Engine dựng map kiểu giấy cắt lớp, viết bằng Java 21, không dùng thư viện ngoài. Chạy trên localhost.

## Phòng của Khải (cảnh đầu game)

Mở game là vào thẳng phòng, Khải đang ngồi ở bàn.

| Làm gì | Cách |
|---|---|
| Đi | WASD hoặc bấm chuột xuống sàn (tự né đồ) |
| Dùng đồ | Bấm vào đồ vật, hoặc đứng kề rồi nhấn E |
| Ngồi, nằm | Bấm ghế / giường; WASD hoặc Space để đứng dậy, giữ phím thì làm nhanh hơn |
| Máy tính, bức ảnh | Phải ngồi ghế trước. Ảnh: E lật mặt, R hồi tưởng (chưa dựng cắt cảnh) |
| Rèm, đèn, kệ sách, giấy tờ trên tường | Bấm vào là dùng |
| Túi đồ | E khi không kề đồ vật, hoặc I; phím 1–9 lấy nhanh |

**Sửa trên engine**

- `data/room/phong_khai.json` (tab Nhân vật → Dữ liệu, hoặc `data.get` / `data.set`): đồ vật, chỗ đứng, chỗ ngồi, đèn, góc máy quay (`camera.sway` là độ đưa đẩy), cử chỉ tự phát, túi đồ, nội dung máy tính, ảnh, poster, sách, danh bạ.
- Mô hình đồ đạc mở trong Xưởng theo tên (`ban`, `ghe`, `giuong`, `man_hinh`...). `node scripts/dung_phong_khai.cjs` rồi `paper -f scripts/phong_khai.paper` dựng lại cả phòng, **ghi đè** chỗ đã sửa tay. Thêm tên mô hình (`node scripts/dung_phong_khai.cjs ban ghe`) thì kịch bản chỉ dựng lại chừng đó.
- Tờ giấy có `grain=0..1` (`sheet.add` / `sheet.set`): 1 là giấy cắt rõ vân và mép sáng như phố giấy, thấp thì mịn, hợp đồ trong nhà.
- Tờ giấy biến thành khối (`sheet.add` / `sheet.set`, hoặc mục **Hình khối** bên phải trong Xưởng): `puff` phồng như gối, `soft` bo mép, `crease` + `creasesize` + `creaseangle` nhăn vải, `wave` + `waves` xếp nếp rèm, `bend=360` cuộn thành ống, `taper` thon hoặc loe. `path="x,y,z x,y,z ..."` cho tờ giấy chạy theo đường cong (chăn rủ, áo vắt); thêm `radius=` thì thành ống tròn (chân ghế, tai nghe). `path` và `radius` gõ bằng lệnh.
- `look` trong `data/room/phong_khai.json` là không khí phòng: `ambient` độ sáng chung (thấy tối quá thì tăng), `key` / `power` / `light` màu, độ mạnh và hướng trăng rọi qua cửa sổ, `reach` tầm bóng đổ (nhỏ thì bóng sắc), `ink` nét mực quanh đồ vật, `person` mức nhân vật ăn theo ánh sáng phòng.
- `outfits` là đồ mặc riêng ở map này, mỗi vai một bộ: `{ "detective": "detective_nha" }` nghĩa là về phòng thì Khải mặc đồ ở nhà, mở map khác thì tự về bộ thường. Vai chính của dự án vẫn là `detective` (`hero.character`).
- `idle` là các dáng tự đổi khi ngồi, nằm. `hold` là món phải cầm trên tay (tự với lấy, xong tự trả về chỗ cũ); `handRight` / `handLeft` là điểm bám để đặt tay lên (tay ghế, bàn phím), `tap` là độ nhấp khi gõ, `look` là nhìn vào đâu.
- Nét mặt trong phòng: `mood` ở gốc file là nét mặt nền theo `stand` / `sit` / `lie` / `smoke`; mỗi mục trong `idle` và mỗi bước trong `acts.json` có thể có `mood` riêng, đè lên nền. Giá trị là một biểu cảm (`expressions.json`) hoặc một nhóm đổi qua lại (`groups.json`, các nhóm `PHONG_...`). `linger` của hành động là số giây nét mặt cuối còn đọng lại (mặc định 1).
- Dáng trong `poses.json`: tay có thể là `{ "on": "BELLY", "by": [ra ngoài, lên, trước] }` = điểm bám dời đi mấy cm, cho nó qua lại giữa hai khung là thành gãi. `{ "at": [...], "facing": "EYES" }` xoay cổ tay để mặt món đang cầm luôn hướng về mắt. `POCKET` là miệng túi quần, `SCREEN` là mặt món đồ ở tay kia (để vuốt màn hình). `"level": 27` (đi cùng `on` hoặc `at`) giữ món đang cầm thẳng đứng, nghiêng về mặt bấy nhiêu độ: 0 là cầm ly, 20 tới 30 là uống. `thumbRight` / `thumbLeft`: `[dọc ngón, về phía ngón cái, ra lòng bàn tay]` cm là chỗ đầu ngón cái chạm tới, cho nó đổi giữa các khung là ngón cái tự vuốt.
- `"elbow": [ra ngoài, lên, trước]` trong `handRight` / `handLeft` là khuỷu tay chĩa về đâu (không ghi thì khuỷu tự buông xuống). `BACK_HEAD` là sau đầu, lòng bàn tay đỡ lấy đầu. Gối đầu lên tay: `{ "on": "BACK_HEAD", "elbow": [1, 0, 0.12] }`.
- Cổ tay có giới hạn như người thật (gập chừng 58 độ, lệch ngang 25 độ); dáng nào đòi hơn thì tay dừng ở mức đó.

**Cử động với đồ vật**

Kéo ghế, ngồi, nằm, bật đèn, cầm đồ đều là hành động từng bước trong `data/behavior/acts.json`, sửa bằng `data.get acts ngoi_ghe` / `data.set` như mọi dữ liệu khác, hoàn tác được. Mỗi bước:

| Khoá | Nghĩa |
|---|---|
| `seconds` | Bước này kéo dài bao lâu |
| `walk: [ngang, trước]`, `speed` | Đi bộ tới đó (cm quanh chỗ ngồi của đồ vật), thay cho các khoá bên dưới |
| `root`, `face` | Chỗ đứng `[ngang, cao, trước]` cm và hướng (độ) so với hướng đồ vật |
| `pose`, `with` | Lấy dáng có sẵn trong `poses.json`, sửa vài số đo |
| `hips`, `footRight`, `footLeft` | Ghim hông, cổ chân vào một chỗ; `stay: true` là chân đứng yên |
| `handRight`, `handLeft`, `look` | Tên điểm bám của đồ vật, hoặc `{at, into, fingers}` (into: lòng bàn tay ép về đâu; fingers: ngón tay chỉ về đâu, có `into` mới dùng) |
| `lift` | Bàn tay, bàn chân nào đổi chỗ trong bước này thì nhấc lên chừng ấy cm rồi mới đặt xuống; không ghi là đưa thẳng tới |
| `push: [ngang, trước]` | Kéo đồ vật đi, tay đang bám thì theo |
| `settle`, `pull` | 0 đứng .. 1 đã tì vào đồ vật; nhích ra khỏi đồ bao nhiêu mét khi vẽ |
| `take`, `put`, `use`, `when` | Cầm (`right`, `left:bat_lua`), đặt xuống, bật tắt; xảy ra ở phần nào của bước (0..1) |

Dáng trong `poses.json` và mục `with` nhận thêm `kneeRight` / `kneeLeft` (hoặc `knees` cho cả hai): gối và mũi chân xoè ra ngoài bao nhiêu độ; `toeRight` / `toeLeft` âm là hất mũi chân lên.

Muốn dời người mà không giống bị trượt: ghim hai tay (`into: [0, -1, 0]`) và hai chân đứng yên một chỗ, cho `hips` nhấc lên vài cm rồi hạ xuống chỗ mới; bước sau mới dời tay chân với `lift`. Xem `len_giuong`, `xuong_giuong`.

`parts` của một hành động là chỉ những phần cơ thể đó làm, còn lại vẫn ngồi hay nằm yên. Trong `data/room/phong_khai.json`:

- Đồ vật có `enter` / `leave` / `act` là tên hành động (`leave` ghi được nhiều cách `["dung_ghe", "dung_ghe_dap"]`: mỗi lần tự đổi một cách, hoặc gọi đích danh `room.stand dung_ghe_dap`), `grips` là các điểm bám (mét, trong map), `moves` là những vật bị kéo theo (ghế và áo vắt trên ghế).
- `things` là món cầm được: `shape` (`card` hộp dẹt, `stick` que), `size` cm, `color`, `image`, `at` chỗ nằm trong bàn tay `[dọc ngón, về lòng bàn tay, về ngón cái]`, `turn`, `take` / `put` / `pocket` là hành động lấy, đặt, cất túi, `carry` là dáng khi đang cầm.
- Ly cà phê: `shape: "cup"`, `fill` màu nước, `steam` khói, `spots` là những chỗ đặt được (`ban`, `bau`), đặt đâu nằm đó. Đồ vật `cua_so` có `pose: "gaze"` (đứng ngắm), `bring` là món ghé lấy trên đường ra; các dáng ở `idle.gaze`, nét mặt ở `mood.gaze` (nhóm `PHONG_NGAM`). `rise` là chữ gợi ý khi rời chỗ. Hành động: `nhac_ly`, `dat_ly`, `ra_cua_so`, `roi_cua_so`. Lệnh: `room.use cua_so`, `room.item ly_ca_phe`.
- `points` là điểm bám chung của phòng (bàn phím, màn hình).
- Tư thế ngồi, nằm, hút thuốc nằm trong `data/behavior/poses.json`; `back: 90` là nằm ngửa.
- Lệnh: `room.go x,y`, `room.use <đồ vật>`, `room.stand`, `room.item <món>`, `room.idle <tên dáng>`, `room.done` (xem xong, cất món vừa lấy), `room.state`.
- Tấm ảnh trên bàn và trên tay Khải đang là ảnh tạm chụp từ engine: `data/sprites/phong_khai/anh_cu.png`, thay file là đổi ảnh.

## Chạy

Cách gọn nhất, chỉ cần Docker Desktop đang mở, không cần cài Java:

```powershell
docker compose up -d
```

rồi mở http://localhost:8090. Lần đầu tải ảnh Java nên lâu hơn; các lần sau tự dựng lại theo mã mới nhất. Tắt: `docker compose down`.
Thư mục `data` được gắn vào container nên bấm **Lưu** là ghi thẳng vào máy. Đừng chạy cùng lúc với `start.cmd` (chung cổng 8090).

Chạy thẳng bằng JDK 21:

- `start.cmd`: biên dịch rồi chạy, sau đó mở http://localhost:8090
- `paper.cmd <lệnh>`: gửi lệnh tới engine đang chạy; không kèm lệnh thì vào chế độ gõ liên tục
- `test.cmd`: chạy kiểm thử (chạy riêng một phần: thêm `0/4`, `1/4`... sau `dev.paperstage.EngineTests`)

## Giao diện

| Chỗ | Việc |
| --- | --- |
| Thanh bên trái ngoài cùng | chuyển chế độ: Chơi, Map, Xưởng, Nhân vật; dưới cùng mở dòng lệnh |
| Cột trái | việc của chế độ đang mở: xem cắt cảnh, đặt vật, cắt tờ giấy, chọn nhân vật và góc soi |
| Giữa | cảnh, không có nút nào che |
| Bảng phải (tab) | Diễn xuất, Cơ mặt, Cắt cảnh, Vóc dáng, Khung xương, Dữ liệu, Bàn vẽ, Thuộc tính; kéo mép để đổi bề rộng |
| Ô "Tìm lệnh…" (Ctrl+K) | mọi lệnh của engine, có ô nhập cho từng tham số; lệnh mới tự hiện ở đây |

Phím tắt: Ctrl+B ẩn hiện cột trái (hoặc bấm lại chế độ đang mở), Ctrl+J dòng lệnh, Ctrl+Z / Ctrl+Y hoàn tác, làm lại.

Trong chế độ Nhân vật, sửa một ô là engine dựng thử ngay. Dữ liệu sai thì bị từ chối và giữ nguyên bản cũ.
Hoàn tác được; chỉ ghi ra data/ khi bấm **Lưu**.

## Nét vẽ

Mặc định cả cảnh, nhân vật và cận mặt được vẽ bằng chì trên giấy. Đây không phải bộ lọc đen trắng: sắc độ được đan
bằng nhiều lớp nét lồng nhau (Tonal Art Map), nét bám theo mặt vật, người được dựng khối bằng sắc độ chuyển dần và nét
ôm vòng quanh, viền vẽ tay hai lượt, vật xa nhạt dần, mọi vết chì ăn theo vân giấy.

Mọi thông số nằm ở `data/style/drawing.json`, sửa được trong chế độ Nhân vật (mục Nét vẽ) hoặc CLI:

    data.set drawing mode color      về lại tranh màu (pencil để vẽ chì)
    data.set drawing white 0.55      sáng hơn lên, chừa giấy ít đi
    data.set drawing hatch 0.9       nét đan đậm hơn
    data.set drawing stroke 1.2      nét dài và thưa hơn
    data.set drawing line 0.6        viền nhẹ hơn

| Thông số | Ý nghĩa |
| --- | --- |
| black, white, gamma, contrast | đổi sắc độ của cảnh thành độ đậm chì |
| stroke, hatch, patch, smudge | cỡ nét, độ đậm nét đan, góc lệch giữa các mảng, lượng chì miết |
| grain, line, wobble | vân giấy, độ đậm và độ run của viền |
| fade, fadeFrom, fadeTo | phối cảnh xa nhạt |
| actorBlack, actorWhite, actorGamma, actorModel, actorHatch, actorLine | riêng cho nhân vật |
| angleWall, angleGround, angleActor | hướng nét (độ) |

## Dòng lệnh

Web, CLI và file kịch bản dùng chung một bộ lệnh. `paper help` liệt kê theo nhóm, `paper help data.set` xem một lệnh.

| Cách gọi | Việc |
| --- | --- |
| `paper <lệnh>` | một lệnh, mã thoát 1 nếu lỗi |
| `paper --json <lệnh>` | trả lời dạng `{"ok":…,"message":…}` |
| `paper -f file.paper` | chạy từng lệnh trong file, dừng ở lỗi đầu tiên; JSON được viết nhiều dòng |
| `... \| paper` | chạy các lệnh nhận qua ống |
| tham số `@file` hoặc `-` | lấy nội dung từ file (UTF-8) hoặc đầu vào chuẩn, tiện cho JSON và tiếng Việt |

Sửa dữ liệu (tên tài liệu gõ tắt được: `actions`, `nurse`):

    data.list actions
    data.get nurse wear.skirt
    data.set nurse wear.skirt.hem 40
    data.copy actions VAY_TAY VAY_CHAO
    data.set poses "Thư thả".handRight "HIP"
    character.new y_ta_2 from=nurse name="Y tá hai"
    hero.character y_ta_2
    save

Xem kết quả từ dòng lệnh (cần một cửa sổ engine đang mở và không bị ẩn):

    view.mode actor
    view.camera yaw=0 pitch=5 distance=4
    view.shot build/shots/nhan_vat.png
    actor.state

PowerShell ăn mất ngoặc kép trong JSON; khi giá trị phức tạp hãy dùng `@file` hoặc `-f`.

## Bộ dùng chung

Nhân vật và map mới đều dựng từ những thứ đã có, không phải vẽ lại.

Nhân vật: mọi người đều từ một ma-nơ-canh mà ra, mỗi người là một hồ sơ JSON trong `data/characters/`.

    character.new y_ta_2 from=nurse name="Y tá hai"

### Ma-nơ-canh và nhân vật kế thừa

`data/characters/mannequin.json` là gốc duy nhất: lưới người, số đo, bộ xương, lưới sọ, cơ mặt, thông số đầu và tóc, chất chuyển động.
Linh (`nurse`) và Khải (`detective`) đều kế thừa nó, chỉ ghi hệ số nắn, đồ, màu, tranh đầu và lời thoại. Hành động và biểu cảm trong
`data/behavior` chạy trên bộ xương và cơ mặt chung nên ma-nơ-canh diễn được y như nhân vật. Nhân vật mới cũng kế thừa nó: file chỉ ghi `"base": "mannequin"`
và những chỗ khác gốc; sửa gốc thì mọi nhân vật con đổi theo, chỗ con tự khai thì giữ.

| Lệnh | Việc |
| --- | --- |
| `character.new co_ba name="Cô Ba"` | nhân vật mới kế thừa ma-nơ-canh (`base=<id>` chọn gốc khác, `from=<id>` chép rời) |
| `character.base nurse mannequin` | gắn một nhân vật có sẵn vào gốc, hình không đổi (`none` để tách) |
| `shape.list co_ba`, `shape.set co_ba jaw 1.1` | xem, kéo thanh nắn dáng (hệ số, 1 là như gốc) |
| `shape.fit co_ba nurse` | tự tìm hệ số mọi thanh cho số đo và mốc mặt sát một nhân vật mẫu, báo còn lệch bao nhiêu |
| `character.borrow co_ba nurse clothes` | mượn `clothes` (quần áo), `head` (tranh đầu, tóc, màu da) hoặc `all`; dáng người giữ nguyên |
| `data.own co_ba`, `data.reset co_ba colors` | xem riêng phần con khai, trả một mục về theo gốc |

Trên web: màn Nhân vật > "Tạo nhân vật từ đây" và tab **Vóc dáng**. Các thanh khai trong `data/style/shape.json`, thêm thanh mới không cần sửa mã.
Hai hàng "Mặc đồ của" và "Đầu của" là lệnh `character.borrow`.

Một thanh gồm các bước `moves`: `rows` (bảng số đo quanh một độ cao), `values` (số đơn), `points` (mốc mặt), `toward` (kéo mọi số đo về phía
một bộ số đo khác: `gender` về dáng nam, `anime` về mặt anime lấy theo mốc của Linh). `neutral`: vị trí giữ nguyên, mặc định 1, thanh trộn dùng 0.

Biểu cảm (`face`): cùng một dãy mức co cơ từ `data/behavior/expressions.json`, mặt trơn thì kéo lưới 3D, mặt có tranh thì đổi nét tranh.

- `face.muscles` (`js/human/face_muscles.js`): mỗi kênh (`SHUT` nhắm mắt, `JAW`, `INNER_BROW`, `OUTER_BROW`, `LOWER_BROW`, `FROWN`, `CHEEK`, `CORNER_DOWN`, `STRETCH`, `PUCKER`, `UPPER_LIP`, `DROOP_BROW`)
  là danh sách chỗ kéo: `at` tên mốc hoặc `[x, y]`, `shift` dời tâm, `reach` tầm [ngang, dọc], `move` quãng đi [x, y, z] cm (hoặc `toward` + `by`), `over`/`under` chỉ kéo da trên/dưới khe môi, khe mi, `ball` kéo nhãn cầu.
  Ví dụ há miệng rộng hơn cho riêng một người: `data.set co_ba face.muscles.JAW [...]`.
- Độ dài mỗi đường kéo tính theo mặt mẫu rồi giãn theo chính chỗ da đã nắn, nên mặt béo, gầy, mắt to vẫn nhắm khít và cười đúng chỗ (thanh nắn `faceFat` "Mặt béo – gầy").
- `face.iris: [x, y, bán kính]`, `face.lash`: tròng mắt và nét mi của mặt trơn.
- `face.brow: [x trong, x ngoài, y, độ cong]`: nét mày của mặt trơn. `face.dien`: biên độ diễn, `face.moHam`: mở hàm khi nói, `face.hat`: hạt nhịp chớp mắt.

- `wear.bare`: chỉ có da, không quần áo. Đặt `false` để mặc đồ theo mục `wear`.
- `wear.shirtCollar`, `wear.trench.collar`: cổ áo dựng rồi lật. `radius`, `height` là đường gập cổ; `drop`, `flare`, `spread` là độ rủ, độ xoè và độ kéo ngang của lá cổ. Mỗi mục là dãy số đo (cm) từ đầu lá phía trước tới giữa gáy. `open`: góc hở phía trước, `stand`: chân cổ, `lift`: độ nhấc khỏi áo. Ví dụ `data.set detective wear.trench.collar.drop [0.4,3.5,5.5,6,6.2,6.4]`.
- `wear.trench.lapel`, `lapelTop`, `lapelLow`: bề rộng, đầu và chân ve áo. `wear.trench.buttons`: cúc đôi, từng cặp số [cách mép khe, độ cao].
- `wear.shirtTail`: vạt áo bỏ ngoài quần (đặt `null` để sơ vin). `top`, `hem` là độ cao bắt đầu và gấu; `width`, `depth`, `back` là dáng vạt từ trên xuống; `side` khoét hai bên sườn, `drop` vạt sau dài hơn, `slant` gấu lệch, `notch` khe hở dưới cúc cuối; `folds`, `foldDepth` là số nếp rủ và độ sâu.
- `wear.sleeve`, `sleeveUneven`: dài tay áo từ vai và độ chênh trái phải (cm). `wear.sleeveRoll { bunch, length, band }`: tay áo kéo lên, vải dồn phồng bao nhiêu, dồn trong đoạn nào, nửa bề rộng nếp xắn; đặt `null` để thả tay. Ví dụ `data.set detective_nha wear.sleeve 24`.
- `wear.barefoot`: đi chân trần (bàn chân có ngón, thay cho giày); `footSize` là cỡ bàn chân, `false` thì mang giày lại.
- `wear.jeans`: quần jean ống rộng thay cho quần tây (`null` để trở lại quần tây). `leg` là các hàng `[cao từ sàn, nửa bề ngang, dày trước, dày sau]`; `out` đẩy ống ra ngoài, `gap` nửa khe giữa hai ống; `hem` gấu sau cách sàn, `lift` gấu trước cao hơn; `folds` nếp rủ, `stack` nấc vải dồn trên gấu (cm). Màu ở `colors`: `trousers`, `trousersShade`, `denimFade` (chỗ bạc), `denimThread` (chỉ may). Ví dụ jean xanh: `data.set detective_nha colors.trousers #46566c`. Quần dày thì tăng `collision.thigh` (bán kính đùi kể cả vải) để tay đặt lên đúng mặt quần.
- Cỡ đầu: thanh `headSize`, ví dụ `shape.set detective headSize 1.1`, phóng cả sọ, tóc và tranh mặt quanh đáy cằm (số ghi ở `headMesh.scale`).
- Cơ tay: thanh `muscles` (0 là tay trơn, 1 là vừa, tới 2), ví dụ `shape.set detective_nha muscles 1.3`. Từng bắp khai ở `body.muscles`, mỗi hàng `[cách vai, góc, dài, rộng, dày]`: góc 0 mặt trước tay, 90 phía ngoài, 180 mặt sau, -90 phía trong; góc và rộng tính bằng độ, còn lại cm. Tay áo tự may ôm theo bắp tay.
- `body.upper: { model, shoulder }`: đầu, cổ, xương đòn và vai là một lưới giải phẫu liền khối trong `data/heads`; `shoulder` là khớp vai trên lưới đó.
  Mặt nắn theo `headMesh.skull.landmarks`, vai tự dời về khớp vai của `body.shoulder`, mép dưới tan vào thân dựng từ bảng số đo.
  Nhân vật có tranh đầu (`headTurn`) thì bỏ qua mục này. `body.neck`: hệ số to nhỏ của cổ.
- `body.upper.morph: { model, shoulder }`, `body.upper.blend`: lưới thứ hai cùng thứ tự đỉnh (`nguoi_vai_nam.obj`) và trộn bao nhiêu phần, thanh Nữ – Nam lo việc này.
- `body.bust: [cách giữa, cao, nhô, bán kính]`: khối ngực. Váy tự nới cho trùm người mặc.
- `body.flesh: [hông, eo]`: bề rộng vùng da chuyển tiếp giữa các xương thân.
- `data/heads/nguoi_vai.obj`: trích từ cùng lưới MakeHuman CC0 với `nguoi.obj`.

Map: `data/kit/map.json` ghi các mảnh (ảnh, cỡ thật tính bằng mét, chỗ đặt mặc định): trời, dãy nhà, nền, sạp, bụi cây,
người qua đường.

| Lệnh | Việc |
| --- | --- |
| `kit.list` | xem các mảnh |
| `kit.add tk_sap_do at=4,-3,0` | đặt một mảnh lên map đang mở |
| `map.layer.remove stalls` | bỏ một lớp |
| `kit.keep <mã lớp> <tên>` | đưa nguyên một lớp vào bộ |
| `kit.cut <mã lớp> <tên>` | cắt một lớp thành từng món rời rồi đưa vào bộ (ảnh ghi ngay vào `data/sprites/kit/`) |

Sửa cỡ hay chỗ đặt mặc định: `data.set kit/map tk_sap_do.size "[3,2.5]"`. Gõ `save` để giữ lại.

## Hoàn tác

Ctrl+Z và Ctrl+Y (hoặc lệnh `undo`, `redo`) áp dụng cho mọi thay đổi: vật trên map, tờ giấy, nét vẽ, lớp màu,
chuyển động. Một lần kéo, một nét cọ hay một file kịch bản tính là một bước. Giữ 80 bước gần nhất;
lịch sử mất khi tắt engine hoặc chạy `load`.

## Quy ước tọa độ

X đi vào chiều sâu, Y sang phải, Z là độ cao, đơn vị mét. Mặt phẳng đất vô cực nằm ở z = 0.
Trên mặt tờ giấy, u sang phải và v lên trên.

## Thư mục (src/main/java/dev/paperstage)

| Gói | Việc | Thuật toán chính |
| --- | --- | --- |
| math | vector, phép biến đổi, hộp bao, nhiễu | Worley và value noise |
| geometry | dáng giấy, cắt viền | ear clipping, Douglas–Peucker, dò viền |
| spatial | tìm kiếm trong không gian | BVH chia theo SAH, lưới ô băm, băm điểm |
| paint | bộ vẽ nhiều lớp | tô theo dòng quét, trường khoảng cách Euclid |
| model | tờ giấy, mô hình, hút mép | băm điểm |
| animation | khung khóa, hòa trộn, cha–con | tìm nhị phân |
| physics | va chạm, leo bậc, nhảy | đoạn thẳng với đa giác, qua BVH |
| scene | map, camera, làm mờ lớp che | bắn tia qua BVH |
| render | gộp lưới theo ô, texture | xếp skyline |
| actor | diễn viên: hồ sơ, hành vi, cơ mặt, xương, tư thế, lưới, vải | xem mục dưới |
| storage | lưu và đọc data/ | |
| history | hoàn tác, làm lại | ảnh chụp cấu trúc và vùng pixel đã sửa |
| engine | vòng lặp 60 nhịp một giây, một luồng | |
| command | mọi lệnh, dùng chung cho web, CLI và kịch bản | |
| server, cli | HTTP trên localhost và dòng lệnh | |

Phần JavaScript trong src/main/resources/web chỉ vẽ bằng WebGL và nhận chuột, phím.
Vật lý, hình học, tô màu và chọn ô cần tải đều nằm ở Java.

## Diễn viên

Người chơi mặc định là nữ chính (data/characters/nurse.json). Tab **Diễn xuất** có
hành động, biểu cảm, sự kiện và bối cảnh; mọi nút đều là lệnh, gõ trong CLI cũng được.

| Lệnh | Việc |
| --- | --- |
| `hero.character nurse` / `none` | giao vai, hoặc bỏ vai |
| `act VAY_TAY` | làm, gõ lại để thôi. `act.stop` thôi hết, `act.list` xem mã |
| `situation TIED on` | bật tắt một sự thật của bối cảnh |
| `event TIN_DU` | cho sự kiện xảy ra, diễn viên tự phản ứng |
| `actor.turn 180` | xoay người so với góc nhìn |
| `talk "câu"`, `talk.end` | nói kèm cận mặt |

### Cơ mặt

Tab **Cơ mặt** là bàn chỉnh; mỗi nút là một lệnh, gõ trong CLI cũng được. Thêm `who=partner` để chỉnh người đi cùng.

| Việc | Lệnh |
|---|---|
| Đứng trên một biểu cảm rồi co cơ | `face.base MIM_CUOI amount=0.8`, `face.set goMa=0.6 mo=0,1` (trái,phải màn hình), `face.muscles` xem tên cơ |
| Ghi biểu cảm mới | `face.save CUOI_NHAT name="Cười nhạt"`: kế thừa biểu cảm nền, chỉ ghi cơ đã đổi |
| Khung hình nối mượt | `face.key CHUOI t=1 ease=inout` (mặt đang chỉnh) hoặc `face=GIAN` (mặt có sẵn), `face.unkey`, `face.loop`, `face.play` |
| Nhóm theo hoàn cảnh | `face.join NHOM GIAN weight=2 talk=on`, `face.leave`, `face.when NHOM DANGER`, `face.group NHOM` |
| Cắt cảnh | `cut.new canh seconds=6`, `cut.play canh`, `cut.face GIAN t=2 ease=inout`, `cut.face off t=5`, `cut.unface t=2` |

Biểu cảm trong `behavior/expressions`: `base` (kế thừa), `amount`, `facs`, `extra`, `muscles`, `posture`, `keys: [{ t, face, amount, muscles, ease }]`, `loop`. Nhóm ở `behavior/groups`.

Thêm hành động, biểu cảm, tư thế, sự kiện, bối cảnh, hoặc đổi số đo, trang phục, tóc của nhân vật là sửa dữ liệu
trong data/behavior và data/characters, làm trên web hoặc CLI đều được.

Những thứ vẫn nằm trong mã: thuật toán viền người và đổ màu thân; hằng số dáng đi và vật lý vải; các kiểu
trang phục khác áo và váy; thêm tông màu mới.

| Gói trong actor | Việc | Thuật toán chính |
| --- | --- | --- |
| behavior | ghép hành động với biểu cảm và bối cảnh | đồ thị tương thích dạng dãy bit, nhánh cận |
| face | mức co cơ mặt FACS, khẩu hình, chớp mắt | lò xo từng cơ |
| body | xương, IK, dáng đi, lò xo | dual quaternion, tâm xoay tối ưu |
| mesh | dựng lưới từ số đo | surface nets chạy song song |
| wardrobe | quần áo, vải | Verlet trên lưới thô |

Java tính tư thế, vải và mức co cơ; web/js/human vẽ:

| Tệp | Việc |
| --- | --- |
| `painter.js` | thân, quần áo, đầu trơn của ma-nơ-canh, nét mực |
| `head_painter.js` | đầu có tranh: lưới sọ và vỏ tóc tô bằng tranh của góc đang nhìn, một đường vẽ duy nhất |
| `face_muscles.js` | cơ mặt kéo lưới 3D |
| `head_art.js`, `face_art.js` | cắt tranh đầu, vẽ miệng, mày, mí theo mức co cơ |
| `head_model.js`, `skull.js`, `locks.js` | lưới sọ OBJ, vỏ vòng cắt, lọn tóc dài |
| `gl_kit.js`, `shaders.js` | việc WebGL dùng chung, mã đổ màu |

## Ví dụ: ghép một cái hộp

    model.new hop
    sheet.add truoc size=2x1 color=#6b5146 pattern=planks solid=1
    sheet.attach nap base=truoc edge=top angle=-90 len=1 color=#a8917b
    sheet.attach phai base=truoc edge=right angle=-90 len=1 color=#5a443c
    map.place hop at=2,0,0
    save

Góc gập dương là gập về phía người xem, âm là gập ra sau.

## Chỉnh dáng và cảnh 3D

- Tab **Khung xương** trên web: nắm kéo khung xương model 3D (nhìn trước, nhìn ngang), kéo ô vuông giữa nét để uốn đường đi.
- Lệnh tương đương: `pose.set`, `pose.move ... bend=x,y,z`, `pose.clear`, `pose.joints`, `pose.save`, `pose.use`, `pose.list` (nhớ `save`).
- `cut.play dao_pho`: hai người đi dạo, đứng lại nói chuyện rồi đi tiếp.
- `act.catalog`: danh mục bộ chuyển động theo nhóm, xem `docs/bo_chuyen_dong.md`.
- `view.focus <cm>`, `view.plain [on|off]`: soi nhân vật (độ cao điểm ngắm, nền trơn). Màn hình Nhân vật có cột chọn nhân vật, góc nhìn, cỡ cảnh (toàn thân, đầu, cổ, tay, chân) dùng đúng các lệnh `hero.character`, `actor.turn`, `view.camera`, `view.focus`, `view.plain`, `actor.spread`.
- `view.skull off|wire|solid|both|face`: hiện khung sọ mẫu của đầu (khung dây, mặt đặc, cả hai, hoặc `face` = mặt có tranh phủ, không tóc để soát khuôn mặt) đúng hướng đầu; nút "Xương sọ" ở màn hình Nhân vật gọi lệnh này. Lưới dựng từ các vòng cắt ngang trong `js/human/skull.js` (mỗi vòng: y, nửa rộng, độ nhô trước, độ lùi sau, mũi, tai, hốc mắt, gờ mày, đơn vị cm), hồ sơ nhân vật ghi đè bằng `headMesh.skull` = `{ rings, scale, offset, segments }`.
- `headMesh.skull.model` (tên file trong `data/heads`, ví dụ `nguoi.obj`): khai ở ma-nơ-canh, mọi người dùng chung: đầu dựng từ một lưới OBJ có sẵn (`human/head_model.js`) thay cho khung vòng cắt. `landmarks` là các mốc `{ "đầu mũi": { "from": [x,y,z], "to": [x,y,z] } }`: `from` là điểm trên lưới gốc, `to` là chỗ của nó trên đầu nhân vật (cm, gốc ở đáy cằm, đo trên tranh); lưới được nắn mượt qua mọi mốc, mốc có x khác 0 tự đối xứng. `subdivide`: số lần chia mịn. `cut: { y, slope }`: bỏ phần cổ, chỉ giữ chỗ có y > `y` + `slope`·z. Nạp lưới khác: nút "Nạp file .obj" ở màn Nhân vật, hoặc `head.import <file.obj> <tên.obj>`, `head.list`; chọn bằng `data.set nurse headMesh.skull.model <tên.obj>`. Xem bằng "Xương sọ" > "Mặt đặc".
- `data/heads/nguoi.obj`: đầu trích từ lưới gốc MakeHuman (hm08, dáng nữ trẻ), giấy phép CC0 1.0, nguồn https://github.com/makehumancommunity/makehuman.
- `headMesh.skull.refine` và `headMesh.hair.refine` (số nguyên): chia nhỏ khoảng giữa các vòng bằng nội suy Catmull-Rom cho mặt cong mượt.
- `headMesh.hair.sway: { top, length, stiffness: [nhỏ, lớn], damping, reach }`: tóc thành 12 dải, mỗi dải là một con lắc lò xo trong không gian thế giới, đầu dải bám theo gốc của nó trên đầu nên quay đầu hay di chuyển thì tóc trễ lại rồi về chỗ. Từ độ cao `top` (cm, hệ đầu) xuống thấp độ lệch tăng theo bình phương trong đoạn `length`; `reach` là độ lệch tối đa (cm); độ cứng mỗi dải lệch nhau để không đồng loạt. Chỉ áp cho lưới tóc.
- `headMesh.uvPaint: {skull, hair}` (đường dẫn PNG trong data/sprites): lớp vẽ bù đè lên tấm nướng chỗ nào có màu, file thiếu thì bỏ qua. Nút "Lưu ra file" ở màn Nhân vật ghi tấm nướng làm hình tham chiếu `uv_<tên>_goc.png` và tạo sẵn lớp trong suốt `uv_<tên>.png` (2048x1024, ảnh lưu từ trên xuống) để vẽ bằng phần mềm ngoài; máy chủ nhận PNG qua `POST /api/sprite/<đường dẫn>.png`.
- `headMesh.hair.locks` (`js/human/locks.js`): tóc dài. Mỗi nhóm trong `groups` rải `count` lọn từ góc `from` tới `to` (0 chính diện, 180 sau gáy, `mirror` thêm bên kia, `front: true` cho lọn vắt ra trước ngực), gốc ở độ cao `root` trên vỏ tóc thu vào `inset`; `length`, `width`, `thick`, `taper` (chỗ bắt đầu vuốt nhọn 0..1), `spread` nửa bề ngang mái tóc khi rủ, `layer` lớp ngoài (cm), `tone` độ sáng, `jitter` lệch dài ngắn. Hệ số chung `length`, `width`, `wave` là ba thanh kéo nhóm Tóc (`hairLength`, `hairVolume`, `hairWave`). Lọn có đà (`stiffness`, `damping`, `wind`), bám ngực và không chui vào thân (`pad` cm). Sợi tóc lấy từ mảnh tranh `art: {yaw, box: [x0,y0,x1,y1]}` (cm, hệ đầu); `tips: [số múi, cm]` xoè đáy vỏ tóc thành đuôi nhọn. Ví dụ `data.set nurse headMesh.hair.locks.length 0.7`.
- `headTurn.fringe` (0 là tắt): gọt viền giấy nhạt quanh tóc, số lớn thì gọt mạnh hơn.
- Hiệu năng diễn viên: tấm vẽ mỗi người tự nhỏ lại theo cỡ trên màn hình (35%, 50%, 70% hoặc đủ 2048×2432), phóng gần thì lại đủ nét. Máy yếu thì hạ thêm bằng `data.set drawing actorDetail 0.7`; bỏ bằng `data.delete drawing actorDetail`.
- Nhân vật hợp với cảnh (`data.set drawing <khoá> <số>`): `actorPitch` là phần người đứng nghiêng theo máy khi máy chúc xuống (mặc định 0.45, 1 là theo đủ); `actorFolds` là độ nổi của nếp vải (1, đặt 0 để tắt). Trong `headMesh` của hồ sơ, `pitchMax` (mặc định 8) là số độ đầu tranh được chúc theo máy. Trong `look` của phòng, `form` (0 tới 1) là mức nhân vật nhận sáng theo khối thật thay vì như tờ giấy phẳng. Chỗ ngồi, nằm là `seat` [x, y, z] và `face` (độ) của đồ vật trong `data/room/<map>.json`: ngồi thì `seat` là điểm trên sàn dưới đùi, nằm thì là giữa thân, đầu ở phía trên chừng 0.77 m.
- Nhịp vẽ: mặc định quanh 60 hình/giây, chia đều theo tần số màn hình (144 Hz thì vẽ 72) để máy mát và đều. Muốn đổi thì gõ `data.set drawing fps 144` hoặc `30`. GPU đuối thì engine tự hạ độ phân giải tới 60%, thanh dưới hiện chữ "nét 85%"; khóa cứng bằng `data.set drawing renderScale 0.7`, trả về tự động bằng `data.delete drawing renderScale`.
- Đầu dán tranh chỉ đẹp ở đúng góc có tranh. `data.set <nhân_vật> headMesh.follow.snap 45` cho đầu nghỉ ở nấc 45° và lướt liền mạch giữa các nấc; `follow.settle` (giây) là lướt nhanh hay chậm, `snap` 0 để đầu xoay tự do.
- Bộ tóc giả (`headMesh.hair.wig`): tóc là khối 3D thật gồm mũ tóc ôm sát sọ và từng lọn, đội lên đầu như tóc giả đội lên ma-nơ-canh, quay góc nào cũng liền. Có `wig` thì thay cho vỏ tóc tô tranh; bỏ đi là về kiểu cũ.
  - Dáng: `locks` là từng lọn `[az gốc, el gốc, az ngọn, el ngọn, phồng giữa, hất ngọn, bề rộng, chỗ bắt đầu thuôn, uốn ngang]` (az 0 trước mặt, el 90 đỉnh đầu, độ và cm). `turns[i]` `{ yaw, locks }` là phần xê dịch của từng lọn `[az ngọn, el ngọn, phồng, hất, rộng, uốn]` khi nhìn từ góc đó, giữa hai góc thì chuyển liền mạch; cần vì tranh mỗi góc vẽ tóc rộng hẹp khác nhau. `groups[i]` rải cả mảng lọn: `from`, `to`, `count`, `el`, `tip`, `sweep`, `lift`, `flare`, `width`, `taper`, `jitter`, `mirror`; đổi `groups` hay thêm lọn vào giữa danh sách thì bỏ `turns` rồi khớp lại.
  - Chung: `volume`, `length`, `width`, `thick`, `cap` độ dày mũ, `line` đường chân tóc `[az, el]`, `neck` `{ at, r, top }` chỗ tóc gáy ôm vào cổ, `outline` vỏ viền (0 là tắt).
  - Màu: lấy nét tóc trong tranh của góc đang nhìn; `art: false` thì tô bằng `colour`, `shade`, `shine`, `ink`, `edge`, `band`.
  - Khớp với tranh theo từng điểm ảnh: `fitWig` trong `web/js/human/wig_fit.js` so mặt nạ tóc của tranh với khối tóc ở tám góc và trả về `locks`, `turns` để ghi bằng `data.set detective headMesh.hair.wig ...`; hiện chưa có nút trên web. Tuỳ chọn: `floor` thấp hơn độ cao này thì không xét (tóc dài đã có `hair.locks`), `slim` bề rộng nhỏ nhất, `flare` hất ngọn tối đa. Lọn rộng dưới 0,3 cm là lọn giấu, chỉ mọc ra ở góc có `turns` làm nó rộng lên. `neck.body` khai cổ và vai che tóc phía sau. Đổi mốc sọ thì phải khớp lại vì lọn mọc từ mặt sọ.
  - Đúng nét tranh: `exact` (độ, 0 là tắt) khi góc nhìn lệch khỏi góc tranh ít hơn chừng đó thì mép tóc gọt theo tranh và sợi mái mảnh được in lên da; `floor` (cm) thấp hơn thì chỉ giữ lọn nối xuống từ chỗ tranh có tóc. `hem` (cm, bỏ trống là tắt): tóc thấp hơn độ cao này, ví dụ tóc gáy ngắn của Khải, góc nào cũng gọt theo ngọn tóc của tranh. Kẽ hở giữa các lọn được lấp bằng tóc của tranh ở phía sau. `neck.core` (cm, 0 là tắt) là bán kính cổ: ngọn tóc lọt vào cổ thì uốn ra sau gáy.
- Mũ (`headMesh.hair.hat`): dải vải 3D đội trên tóc. `columns` là các cột từ trái sang phải `[x, y, z mép dưới, x, y, z mép trên]`, `thick` độ dày, `bulge` độ phồng, `over` đứng trước tóc bao nhiêu cm, `turns` phần xê dịch theo góc. Trong tranh khoanh mũ bằng `bare.hat`, nơ và ruy băng bằng `bare.ribbon`. `fitHat` trong `wig_fit.js` khớp mũ với tranh.
- Mắt sống (`eye_art.js`, khai ở `views[].eyes`): tròng đen luôn tựa vào mí và giữ viền đậm, chỉ dời ít theo ánh nhìn để không lộ lòng trắng quanh tròng (nhìn thành trợn mắt); hạ mí thì cả hàng mi của tranh hạ theo. Tấm tranh nét mặt riêng (`when`) mà góc đầu lệch với các tấm cùng góc thì đặt `off: true` để tắt, khi đó dùng mặt gốc cộng cơ mặt.
- Quai hàm: khối sọ nên rộng hơn viền hàm của tranh một chút (0,1–0,4 cm) vì phần thừa được gọt đúng nét tranh; khối hụt vào trong thì đường cong má, hàm mất và thành đường thẳng.
- Khối của mặt: `headMesh.relief` (0..1) in sáng tối của khối ma-nơ-canh lên da (gò má, hốc mắt, cạnh mũi, dưới hàm); `headMesh.nape` (cm) phần sọ sau gáy thấp hơn mức này nhường cho cổ, đặt số âm để giữ trọn sọ. Thanh `shape.anime` kéo mốc mặt về khuôn anime chung: nhân vật có mốc riêng trong `headMesh.skull.landmarks` thì để 0, không thì gò má bị bóp mất.
- Mặt không tóc (`headTurn.views[i].bare`): bóc tóc mái khỏi tranh và vẽ bù phần bị che. `skin` vùng mặt lấy từ tranh, `peel` nơi có tóc phải bóc, `keep` nơi giữ nguyên (mắt), `brows` và `lines` nét mày, nếp mí vẽ lại `[x, y, dày]`, `bright` ngưỡng sáng coi là da, `dark` ngưỡng tối coi là tóc. `rim` nới vùng mặt ra bấy nhiêu điểm để giữ nét mực viền hàm. Quai hàm, má, sống mũi của khối ma-nơ-canh được cắt theo đúng vùng này. Toạ độ là điểm ảnh trên tờ tranh.
- Viền tóc tua rua: `data.set <nhân_vật> headTurn.trim 5` gọt sợi mảnh và đốm rời trên tranh đầu (số càng lớn gọt càng mạnh, riêng một góc thì đặt `headTurn.views.N.trim`); đổi xong tải lại trang.
- `headTurn.views.N.dark: { below, max, clean }`: dưới đường `below` của tờ tranh chỉ giữ điểm tối hơn `max` (tóc), bỏ áo; `clean: r` bỏ tiếp nét mảnh dưới 2r + 1 điểm và mảng rời khỏi tóc, để viền cổ áo của tranh không dính lên cổ 3D. Hạ `max` nếu còn mảng xám, tăng nếu tóc bị thủng. `within: [đa giác, ...]` chỉ áp dụng trong các vùng đó (tóc gáy, tóc mai).
- `views.N.jaw: {}`: trải da đè lên nét đáy cằm của tranh, để cúi đầu hay há miệng vẫn chỉ có một nét viền (các số trong `tidyJaw`, `head_art.js`).
- `headTurn.ink`: màu nét miệng, mày, mi vẽ thêm. `views.N.face.browWidth`: độ dày nét mày. Mắt nhắm, miệng và mày cũ được xoá bằng da loang từ xung quanh nên không thành mảng.
- Mắt sống `headTurn.views.N.eyes: [{ top, bottom, iris: [x, y, rx, ry], lash }]` (đường mi trên, mí dưới, tròng đen, độ dày mi; toạ độ tờ tranh): tròng đảo theo `nhinX`/`nhinY`, co theo `dongTu`, mí đi nhiều nấc theo `mo`, nhắm ba kiểu (thường, cười híp, nhắm nghiền khi khóc), thêm ngấn lệ và giọt theo `le`, má đỏ theo `ma` (màu `colors.blush`). `views.N.blink[i].patch` là vùng xoá cả con mắt kể cả mi, `line` là đường nhắm; thứ tự khớp với `eyes`. Góc không khai `eyes` thì chỉ đổi mở/nhắm.
- Nhịp diễn `behavior/vocabulary` mục `timing: { eyes, brows, mouth, skin }`: phần đó đổi nét chậm hơn bao nhiêu giây, ví dụ `data.set behavior/vocabulary timing.mouth 0.4`. Giật mình (độ kích động tăng) thì tự rút ngắn.
- `headMesh.joinTop`, `headMesh.ahead` (cm): từ độ cao này trở xuống, mặt tranh nhích ra trước cổ 3D bấy nhiêu, để cổ không lấn lên hàm (Khải dùng 8 và 9); lọn tóc giả nằm trước mặt tự nhích theo cùng số này. `follow.inner: 0` tắt lớp tóc tối sau gáy, hợp với tóc ngắn.
- Các tranh trong `headTurn.views` phải cùng tỉ lệ: chỉnh `cm` và `anchor` sao cho tai, mắt, cằm ở mọi góc cùng độ cao. Mốc mặt riêng của một người ghi ở `headMesh.skull.landmarks`, ví dụ `data.set detective "headMesh.skull.landmarks.góc hàm.to" [5.8,3.4,1.2]` (tên có dấu cách thì đặt trong ngoặc kép).
- `headMesh.follow`: đầu là khối 3D tô bằng tranh của góc đang nhìn (`headTurn`: 0, 45, 90, 135, 180°; thiếu góc nào thì mượn tranh góc gần nhất), nên nhìn đúng góc có tranh thì ra đúng tranh. `turns` bốn góc đổi tranh, `hold` số độ giữ tranh cũ cho khỏi nhấp nháy, `fade` giây hoà hai tranh, `snap` nấc xoay, `neck` và `throat` (cm) vùng cổ, tai của tranh nhường khối 3D, `crown` (cm) từ độ cao này là mũ và đỉnh đầu, `inner` và `deep` cỡ và màu lớp tóc trong sau gáy. Số chung nằm ở ma-nơ-canh. Vòng `hair.rings` nên rộng hơn bóng tóc của tranh: phần thừa tự trong suốt, phần thiếu thì tranh bị cắt.
- `headMesh.frontHold` (độ, mặc định 62): góc pháp tuyến mà tranh chính diện còn được giữ khi nướng; vượt góc này (cộng `blend`) mới trộn sang tranh 45°. Tăng lên (Linh dùng 78) nếu mí mắt, chân mày bị hiện đôi do trộn hai tranh vẽ lệch nhau.
- `headMesh.frontEdge` (mặc định bằng `frontHold`) và `headMesh.frontZone` (cm, mặc định 99): tranh chính diện được giữ tới `frontHold` độ trong vùng mặt (|x| < `frontZone`) và chỉ tới `frontEdge` độ ở vùng thái dương, tai, nên tóc và viền mặt ở tranh chính diện không bị kéo dãn lên má ở góc nghiêng. Góc tính theo chỗ đứng quanh đầu, không theo pháp tuyến. Linh dùng 62, 45, 5,8 với blend 3.
- `headMesh.shift: [x, y, z]` (cm, hệ đầu: x phải, y lên, z ra trước): dời cả lưới đầu và tóc so với thân. Linh dời 1,2 ra trước để mũi, mắt, tai ở góc 90° khớp tranh nghiêng.
- Độ phân giải nhân vật: `PAPER` trong `js/human/shaders.js` (hiện 2048x2432, 11,2 điểm/cm, gần bằng tranh đầu 12,8 điểm/cm); nét mực tự co giãn theo `k`.
- `light: { share, grade }` (cấp ngoài cùng của hồ sơ nhân vật): `share` (mặc định 0,62) là phần ánh sáng cảnh rọi lên nhân vật, `grade` (mặc định 1) là mức áp tông phim (chỉ khi tông cinema). Giảm cả hai để màu da ra đúng màu tranh gốc; Linh dùng 0,2 và 0.
- `headMesh.blend` (độ), `join` (cm), `tilt` (0..1, mức cúi, ngửa, nghiêng đầu được giữ lại cho đầu có tranh): khai ở ma-nơ-canh, nhân vật ghi đè khi cần. Nút "Xem tấm nướng" ở màn Nhân vật trải đầu và tóc ra tấm UV 2048x1024 để xem hoặc vẽ bù.
- `cut.meet <tên>|off`: chọn cắt cảnh phát khi bấm **E** cạnh người đi cùng (đang tắt).
- Cắt cảnh còn lại: `dao_pho`, `di_dao` (mẫu), `kiem_tra` (dùng cho kiểm thử).
- Đầu nhân vật lấy từ tranh nhiều góc: mục `headTurn` trong `data/characters/<mã>.json` (tờ tranh, đường cắt `cut`, điểm khớp `anchor`, cỡ `cm`). Khung cận mặt khi thoại dùng chính bộ tranh này.
- Phông hẻm phố vẽ bằng `node mockup/ve_pho.cjs`, chợ chiều bằng `node mockup/ve_cho.cjs`. Trong cắt cảnh, `move` nên từ 0.8 trở lên, thấp hơn thì nhân vật lê chân.

# PaperStage

Engine dựng map kiểu giấy cắt lớp, viết bằng Java 21, không dùng thư viện ngoài. Chạy trên localhost.

## Phòng của Khải (cảnh đầu game)

Mở game là vào thẳng phòng, Khải đang ngồi ở bàn.

| Làm gì | Cách |
|---|---|
| Đi | WASD hoặc bấm chuột xuống sàn (tự né đồ) |
| Dùng đồ | Bấm vào đồ vật, hoặc đứng kề rồi nhấn E |
| Ngồi, nằm | Bấm ghế / giường; WASD hoặc Space để đứng dậy, giữ phím thì làm nhanh hơn |
| Máy tính, bức ảnh | Phải ngồi ghế trước. Ảnh: E lật mặt, R hồi tưởng cảnh chia tay (`chia_tay`); E để bỏ qua |
| Rèm, đèn, kệ sách, giấy tờ trên tường | Bấm vào là dùng |
| Túi đồ | E khi không kề đồ vật, hoặc I; phím 1–9 lấy nhanh |

**Sửa trên engine**

- `data/room/phong_khai.json` (tab Nhân vật → Dữ liệu, hoặc `data.get` / `data.set`): đồ vật, chỗ đứng, chỗ ngồi, đèn, góc máy quay (`camera.sway` là độ đưa đẩy), cử chỉ tự phát, túi đồ, nội dung máy tính, ảnh, poster, sách, danh bạ.
- Mô hình đồ đạc mở trong Xưởng theo tên (`ban`, `ghe`, `giuong`, `man_hinh`...). `node scripts/dung_phong_khai.cjs` rồi `paper -f scripts/phong_khai.paper` dựng lại cả phòng, **ghi đè** chỗ đã sửa tay. Thêm tên mô hình (`node scripts/dung_phong_khai.cjs ban ghe`) thì kịch bản chỉ dựng lại chừng đó. Hàm dựng dùng chung cho mọi map nằm ở `scripts/giay.cjs`.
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
- Khải tự nhìn món đang cầm: `watch` của món là phần thời gian mắt đặt vào nó (ảnh, điện thoại, sách 1; ly 0.4; điếu thuốc 0.3 là liếc từng lúc). Đầu chỉ xoay thêm phần mà mắt không với tới; món kề miệng thì thôi nhìn.
- Bấm thẳng vào món trên tay: con trỏ gần món đang cầm thì luôn ưu tiên món đó trước đồ vật phía sau. `touch` của món nói bấm vào thì làm gì: `{ "use": đồ vật }` mở bảng xem, `{ "item": món }` như bấm trong túi đồ, `{ "idle": { "sit": dáng, "gaze": dáng } }` làm cử chỉ với nó. Lệnh tương ứng: `room.touch`.
- `idle`: dáng đầu danh sách là dáng mặc định lúc vào phòng; `weight` là độ hay gặp; dáng vừa làm xong không lặp lại ngay.
- Ly (`shape: "cup"`): mặt nước luôn nằm ngang dù ly nghiêng.
- `points` là điểm bám chung của phòng (bàn phím, màn hình).
- Tư thế ngồi, nằm, hút thuốc nằm trong `data/behavior/poses.json`; `back: 90` là nằm ngửa.
- Lệnh: `room.go x,y`, `room.use <đồ vật>`, `room.stand`, `room.item <món>`, `room.idle <tên dáng>`, `room.touch` (bấm món đang cầm), `room.done` (xem xong, cất món vừa lấy), `room.state`.
- Tấm ảnh trên bàn và trên tay Khải là `data/sprites/phong_khai/anh_cu.png` (ảnh in có sẵn viền trắng). Thay file là đổi ảnh trên tay và trong bảng xem; tấm trên bàn thì dựng lại bằng `node scripts/dung_phong_khai.cjs khung_anh`, `paper -f scripts/phong_khai.paper`, `paper save` (lệnh `paint.image <ảnh png trong data/sprites>` dán ảnh lên tờ giấy đang chọn).
- Đồ phải cầm mới xem được (`needs`) thì thêm `view: <hành động>` để người cầm đưa lên nhìn rồi bảng mới mở (ảnh dùng `ngam_anh` trong `acts.json`).
- Cầm đồ cho thật (mục `things`): ngón tay tự khép từng đốt tới khi chạm mặt món đồ (`Grasp.java`, món `shape` là `card` hoặc `cup`). `at` [dọc ngón, về lòng bàn tay, ngang về ngón cái] và `turn` đặt món trong tay, `turn` thứ ba là đặt chéo (điện thoại -70, bàn tay tự xoay bù để máy đứng thẳng trước mắt), `thumb` [dọc, ngang, lòng] là chỗ đặt đầu ngón cái khi dáng không ghi `thumbRight`.

### Đồng hồ, ngày đêm, Khải tự sống

- **Giờ**: `data/life/khai.json` ghi giờ bắt đầu (`start`), tốc độ (`speed`, phút game mỗi giây thật; 1 nghĩa là một giờ game bằng một phút thật), nhu cầu, việc làm và lịch trong ngày. Phòng chọn cuộc sống bằng mục `life` trong `data/room`.
- **Việc** (`activities`): `use` đồ vật nào, giữ `pose` gì, kéo dài mấy giờ game (`hours`), `weight` ưa thích và `restore` bù nhu cầu nào. Việc không giữ chỗ (ngắm thú bông) ghi `"stays": false`.
- **Lịch** (`schedule`): mỗi khung giờ có danh sách việc (`do`) và công tắc, rèm phải ở trạng thái nào (`set`). Trong khung, chấm điểm từng việc rồi bốc ngẫu nhiên trong ba việc đầu.
- **Người chơi trước**: ra lệnh là Khải bỏ việc riêng, đợi yên tay `patience` giây rồi mới sống tiếp.
- **Trời**: mục `daylight` trong `data/room` là các mốc giờ (ánh sáng chung, nắng qua cửa sổ, màu trời, mặt trời, mặt trăng), giữa hai mốc pha dần; rèm kín thì phòng tối. Đèn ghi `"sun": true` đi theo trời.
- **Đồng hồ trên bàn**: mục `clock` (tâm mặt số, cỡ, màu); mặt số quay về phía -x.
- **Thú bông**: món `shape: "doll"` là các khối tròn trong `parts` (`at`, `r`, `color`); đồ vật `"action": "look"` là cầm lên, ngắm (`view`), đặt lại.
- Lệnh: `life.time [HH:MM]`, `life.speed <số>`, `life.do <việc>`, `life.auto on|off`, `life.state`.

## Máy tính và trò chơi

Bấm vào máy tính trong phòng (Khải ngồi vào ghế trước) để mở màn hình nền: biểu tượng, cửa sổ kéo được, thanh dưới có giờ game, góc phải có ô hình nhỏ chiếu Khải đang chơi. Cửa sổ nằm phía sau thì trò tạm đứng yên; Esc đóng cửa sổ trên cùng.

- **Que Diêm Đại Chiến**: người que đấu boss. Đánh ba nhịp, chém sóng, lướt né, đỡ đúng lúc; boss báo đòn trước khi ra và đổi kiểu khi còn nửa máu.
- **Đêm Trực**: bắn súng theo đợt, ngắm bằng chuột, bốn loại địch, chọn một nâng cấp giữa các đợt, chuỗi hạ gục nhân điểm.

Luật hai trò nằm ở `data/games/*.json` (máu, sát thương, đòn của boss, đợt địch, nâng cấp, phím, nút chạm, phản ứng của Khải); sửa file rồi `load` là đổi. Ván đấu chạy trên trình duyệt theo nhịp cố định 60 lần một giây (`web/js/games/`).

| Lệnh | Việc |
|---|---|
| `game.open <trò>` | Khải ngồi vào máy, đặt tay lên bàn phím hay chuột, mở trò |
| `game.event <trò> <sự việc> [điểm]` | Báo diễn biến: Khải đổi nét mặt, có khi đổi dáng; thắng thua được ghi |
| `game.state` | Số ván thắng, thua và điểm cao nhất từ lúc mở máy chủ |

## Lên sóng

Tới 21:00 góc phòng hiện nút **Tới giờ lên sóng** (hoặc mở ứng dụng Lên sóng trong máy). Khải ngồi vào ghế, người chơi chọn lời chào và trò, rồi vừa chơi vừa lo phòng chat ở cột bên phải. Bấm vào tên để trả lời, cảnh cáo (im 45 giây) hay cấm. Cấm kẻ độc miệng thì Khải nhẹ đầu, cấm nhầm thì người xem bỏ đi. Donate có lúc kèm thử thách, nhận hoặc từ chối. Chơi hay thì fan đông và vui, chơi dở thì người cà khịa kéo tới. 02:00 tự tắt sóng và hiện bảng tổng kết.

Người xem, câu chat, lời Khải, lời mở màn và thử thách nằm ở `data/stream/khai.json`. Số người theo dõi và ví chỉ giữ tới khi khởi động lại (lưu lại là việc của giai đoạn 7).

| Lệnh | Việc |
|---|---|
| `stream.open` | Khải ngồi vào máy, mở cột lên sóng |
| `stream.start [vui\|that\|ga] [trò]` | Bật sóng |
| `stream.reply\|warn\|ban <tên>` | Trả lời, cảnh cáo, cấm |
| `stream.donate accept\|refuse` | Nhận hay từ chối thử thách |
| `stream.end`, `stream.state` | Tắt sóng, xem tình hình |

## Căn nhà hai tầng

Phòng Khải ở trên gác; miệng cầu thang trên sàn (cạnh ghế) dẫn xuống tầng dưới có bếp, sofa, tivi, cửa nhà vệ sinh và cửa chính ra bậc thềm. Bấm vào cửa (hoặc đứng gần rồi bấm E) để qua; bấm vào đồ ở khu khác thì Khải tự đi tới. Chỉ khu có Khải được vẽ, mỗi khu một góc máy. Buổi tối Khải có lúc tự ra cửa hóng gió.

- `data/house/khai.json`: các khu, vùng đi được, góc máy, mô hình thuộc khu nào, chân và đỉnh cầu thang.
- Cửa là đồ vật trong `data/room` có `"action": "door"`, `zone` và `to`.
- Mô hình dựng bằng `node scripts/dung_nha_khai.cjs`, rồi chạy các lệnh trong `scripts/nha_khai.paper` (sau `phong_khai.paper`). Cầu thang đi trên một mặt dốc ẩn khớp mép bậc nên thân không giật từng nấc.

## Nhà cô Hạnh

Ở bậc thềm nhà Khải có lối ra hẻm, An với Đức đang chờ. Đi lần đầu thì phát cắt cảnh `anh_tho` (Khải thấy ảnh thờ), sau đó chơi trong map `nha_linh`: phòng khách có bàn thờ (thắp nhang), hành lang sau cầu thang, phòng của Linh. Cổng xanh đưa về nhà. Cảnh chỉ diễn một lần trong một cuộc chơi; xem lại bằng `cut.play anh_tho`.

Dựng: `node scripts/dung_nha_linh.cjs` rồi `run scripts/nha_linh.paper`; cắt cảnh: `node scripts/dung_anh_tho.cjs` rồi `load`. `scripts/do_nha.cjs` là đồ dùng chung cho các căn nhà (cửa, gạch, chậu cây, dép). Phòng ở `data/room/nha_linh.json`, các khu ở `data/house/nha_linh.json`, tranh ở `data/sprites/nha_linh/`.

Những thứ khai được trong `data/room` (dùng cho mọi phòng):

- `"action": "travel", "map": "...", "cutscene": "..."`: đi sang map khác, cắt cảnh chỉ mở đầu ở lần đi đầu tiên.
- `"action": "say", "who": "Khải", "says": [...]`: mỗi lần chạm một câu nhủ thầm.
- `"leaf": {"model", "hinge": [x, y], "open": độ, "seconds"}`: mô hình xoay quanh một trục (cánh cửa, cái ghế). Cửa có `to.door` thì khép sau lưng, `to.step` là bước vô trong. Đồ `toggle` có `leaf` thì xoay rồi ở yên đó, `start: true` là xoay sẵn.
- `"tells": "tên"`: làm xong thì báo một tín hiệu; `when`, `unless` và `signals` dựa vào đó.
- `"thing"`: món cầm lên tay trong lúc diễn cử chỉ (`take`, `put` trong `data/behavior/acts.json`).
- `idle.stand`: các dáng đứng chơi.

Trong cắt cảnh: đường `prop:<id>` `[x, y, z, lăn]` dời một mô hình, `held:<id>` `[ngang, cao, ra trước]` (cm) giữ nó trên tay vai chính, `aim` `[x, y, z]` là điểm máy ngắm; sự kiện `voice` `"Tên: câu"` là giọng người không có trong khung.

## Ăn uống và việc nhà

- **Đặt món:** mở điện thoại (phím 2), chọn món; tiền trừ vào ví (ví chung với tiền donate khi lên sóng). Shipper tới theo giờ game, bấm chuông, gọi nhắc; không xuống nhận thì bỏ về và mất tiền. Nhận xong ngồi ghế hoặc sofa là ăn.
- **Việc nhiều bước** (pha cà phê ở bếp, tắm, đánh răng, dọn rác): mỗi lần bấm E làm một bước, bấm F để Khải tự làm hết.
- **Sofa:** ngồi xuống là tivi bật.
- Khải tự sống cũng tự đặt cơm khi đói, xuống nhận, pha cà phê, tắm.
- Lệnh: `food.menu`, `food.order <mã>`, `food.state`, `room.use <đồ vật> [all]`.

Khai ở đâu: thực đơn, ví, lời shipper trong `data/life` (`delivery`, `wallet`); các bước, cảnh đổi theo việc (`signals`), đồ ăn (`consume`) trong `data/room`.

## Lưu game, tiền nhà và chuyện của Linh

- **Tự lưu** mỗi 30 giây vào `data/save/<map>.json` (ngày giờ, chỉ số, ví, đồ đã mua, kênh stream, mạch truyện); mở lại game là chơi tiếp. `save.now` lưu ngay, `save.reset` chơi lại từ ngày đầu.
- **Tiền:** ngồi máy làm việc và donate lúc lên sóng thì vào ví. Bảy ngày đóng tiền nhà một lần; thiếu thì ghi nợ, quá hai ngày bị cắt mạng tới khi trả.
- **Mua đồ** (điện thoại → Mua đồ): mic, dàn đèn LED, nệm mới.
- **Chuyện của Linh** diễn ra theo ngày: tin nhắn trả lời được (điện thoại → Tin nhắn), người lạ trong khung chat, chữ sau bức ảnh đổi dần. Trả lời thế nào quyết định đoạn kết.
- Lệnh: `story.state`, `story.reply <tin> <câu>`, `shop.list`, `shop.buy <mã>`, `bills.pay`.

Khai ở đâu: tiền nhà, đồ mua, tiền công (`pay`) trong `data/life`; mạch truyện trong `data/story`. Máy chủ thử đặt `-Dpaperstage.save=save_dev` để không đè bản đang chơi.

## Sương mù

Khu nào trong data/house có mục "fog" ("color", "seen": [[x,y,bán kính]]) thì chỗ chưa đi qua bị phủ kín màu đó; đi tới đâu mở tới đó, lưu vào bản lưu. Nhà Khải và nhà cô Hạnh phủ đen, riêng phòng Linh phủ trắng. Lệnh: room.fog [on|off|reset|x,y,bán_kính].

## Đêm nhậu, nhập vai

Cắt cảnh có thêm: nhân vật thứ ba ("third"), lựa chọn ("choices": [{id,text,next}], bấm phím số hoặc cut.choose <id>), đồ cầm tay (cue "hold"), nhìn nhau (đường "gaze"), mốc khi diễn xong ("done") và map quay về ("then"). Đoạn không có lựa chọn riêng là cử chỉ chen ngang, diễn xong quay lại chỗ đang chọn. Lời thoại sinh từ scripts/dung_dem_nhau.cjs, hẻm trước tiệm từ scripts/dung_ban_nhau.cjs. Đồ vật trong data/room nhận thêm "after"/"until" theo mốc.

## Bản đồ phường

data/city/pho.json khai ngã rẽ, đường ("closed": lý do đóng; "avoid": bị tính dài gấp mấy lần), địa điểm ("after", "go": {map: đồ vật}). Điện thoại có ứng dụng Bản đồ; lệnh city.list, city.route <chỗ>, city.go <chỗ>.

## Thói quen của Khải và mở đầu điều tra

- Gõ tin theo gợi ý: beat có "words" (mỗi lượt ba chữ), "answer", "answers"; lệnh story.type <tin> <câu>. Beat nhận thêm "mark".
- Gọi như mọi khi: mục delivery.usual trong data/life, mục cuối cùng đã qua mốc "after" được dùng; lệnh food.order nhu_moi_khi.
- Bày lại góc học: đồ vật có panel "rebuild" (items: name, at, draw, color; mark, ask, done). Đặt đâu món cũng về đúng chỗ.
- Bảng ghim: panel có "after", "mark", "leads". Chọn một tờ là bắt đầu điều tra; bản đồ hiện thêm chỗ mới.
- story.mark <mốc> ghi một mốc bằng tay.

## Nhẹ máy

Cảnh đứng yên vẽ 30 khung/giây (style calmFps), nhân vật đang không đi vẽ tối đa 30 (style actorFps).

## Giao diện khi chơi

Chế độ Chơi mặc định trọn màn hình; nút ☰ góc trái (hoặc Ctrl+J, Ctrl+B) hiện lại công cụ dựng. Cầm món gì lên thì chỉ thấy đúng món đó (điện thoại, laptop, tấm ảnh, tờ giấy, kệ sách), bấm ra ngoài hoặc Esc để cất. `icon` của đồ và ứng dụng trong `data/` là tên một hình nét trong `web/js/icons.js` (hoặc ghi thẳng nét vẽ, bắt đầu bằng `M`).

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

### Xem trên điện thoại

`phone.cmd` mở game đang chạy ở cổng 8090 ra một địa chỉ https tạm bằng ngrok, kèm tên và mật khẩu mới mỗi lần chạy. Ai có cả hai thì sửa được dữ liệu y như ngồi tại máy, nên đừng đăng công khai. Đóng cửa sổ là tắt.

Xem qua mạng xa: trình duyệt báo lại đã nhận tới khung nào (`/api/heard`), máy chủ chỉ để tối đa 12 khung trên đường (`server/Pace.java`). Mạng chậm thì ít hình hơn, không bị trễ.
Màn nhỏ thì cảnh chiếm trọn màn hình, bảng chọn nằm sau nút ☰, chạm để đi và dùng đồ, có nút "Bỏ qua" khi xem cắt cảnh. Shader nào đọc ảnh độ sâu hay pháp tuyến phải khai `precision highp sampler2D;`: máy tính không cần, nhưng thiếu thì card điện thoại đọc thô và cảnh kín sọc mực. Luồng trạng thái im quá 4 giây thì trang tự mở luồng mới.

## Giao diện

| Chỗ | Việc |
| --- | --- |
| Thanh bên trái ngoài cùng | chuyển chế độ: Chơi, Map, Xưởng, Nhân vật; dưới cùng mở dòng lệnh |
| Cột trái | việc của chế độ đang mở: xem cắt cảnh, đặt vật, cắt tờ giấy, chọn nhân vật và góc soi |
| Giữa | cảnh, không có nút nào che |
| Bảng phải (tab) | Diễn xuất, Cơ mặt, Cắt cảnh, Vóc dáng, Dựng cử chỉ, Dữ liệu, Bàn vẽ, Thuộc tính; kéo mép để đổi bề rộng |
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
- `wear.folds`, `wear.lines`, `wear.stitches`: nếp bóng hình nêm, nét nhăn, đường chỉ may đứt quãng. Mỗi mục có các nhóm `body`, `back`, `arm`, `legs`, `tail`; mỗi nét là `[x gốc, y gốc, x ngọn, y ngọn, bề rộng, bên]` (cm; `bên` -1 hoặc 1 là chỉ một phía người, bỏ trống là cả hai). Thân và chân đo theo khoảng cách từ giữa người và độ cao, tay đo theo khoảng cách từ vai và trước sau. Tối đa 64 nét một bộ đồ.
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

Map: `data/kit/map.json` ghi các mảnh (ảnh, cỡ thật tính bằng mét, chỗ đặt mặc định): hiện để trống.

| Lệnh | Việc |
| --- | --- |
| `kit.list` | xem các mảnh |
| `map.layer.remove stalls` | bỏ một lớp |
| `kit.keep <mã lớp> <tên>` | đưa nguyên một lớp vào bộ |
| `kit.cut <mã lớp> <tên>` | cắt một lớp thành từng món rời rồi đưa vào bộ (ảnh ghi ngay vào `data/sprites/kit/`) |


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
| `hero.character nurse` / `none` | giao vai, hoặc bỏ vai; không ghi mã thì cho biết vai đang giao |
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

- Tab **Dựng cử chỉ** (màn Nhân vật): gõ tên rồi Mở, nút nắm hiện ngay trên người 3D.
  - Kéo ô vuông ở bàn chân, bàn tay: gối, khuỷu tự gập theo. Kéo vòng cam ở hông: cả người hạ xuống mà chân vẫn bám đất. Kéo bi xanh: chỉ hướng gối, khuỷu.
  - Bấm một chấm đỏ: hiện ba vòng xoay của khớp đó, kéo vòng thì thấy số độ (đỏ gập duỗi, xanh lá xoay, xanh dương dang khép).
  - Thanh thời gian: bấm chỗ trống đặt vạch, Chốt khung ở vạch; bấm khung để nắn tiếp, kéo khung để dời. Chạy thử, Lùi, đặt số giây và lặp.
  - **Ghi chung** ghi vào `data/behavior`: số đo theo tỉ lệ cơ thể nên nhân vật nào cũng làm được bằng `act <MÃ>`. Bấm nhân vật khác ở bảng trái để xem họ làm cùng cử chỉ.
- Cùng việc đó bằng lệnh: `gesture.open`, `gesture.move foot_l at=x,y,z`, `gesture.turn knee_r by=40 axis=x`, `gesture.touch hand_r CHIN`, `gesture.key add 0.5`, `gesture.time 2.6 loop=yes`, `gesture.play`, `gesture.save`, `gesture.undo` (nhớ `save`). Cổ tay chưa xoay riêng được, nó tự theo cẳng tay.
- Tư thế riêng cho cắt cảnh (đo bằng cm, có đường đi của tay): `pose.set`, `pose.move ... bend=x,y,z`, `pose.clear`, `pose.joints`, `pose.save`, `pose.use`, `pose.list`.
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
- `headTurn.views[].bare.contour` (điểm ảnh, mặc định 7, 0 là giữ nguyên): bóc nét viền vẽ sẵn quanh mặt trong tranh, vì engine tự kẻ viền; để cả hai thì thành nét chồng.
- Dọn nét thừa trên mặt đã bóc tóc: trong `headTurn.views[].bare`, `erase` là các đa giác (toạ độ tờ tranh) cần xoá thành da (tóc vụn trong tai, nét gãy ở góc hàm), `marks` là vài nét gọn vẽ thay vào `[[x, y, dày], ...]`. `headMesh.hair.wig.gather` (mặc định 0.4 khi bật `clear`): đuôi tóc giả thấp hơn cằm thu về gần cổ bấy nhiêu phần, chìm vào lọn dài. `headMesh.hair.wig.tips` `{ y, back, az: [a, b], jag }`: ngọn lọn dừng ở cao độ `y` (cm), từ hướng `a` sang `b` độ (0 là trước mặt, 180 là gáy) hạ dần tới `back`, so le `jag`. Thấy mẩu tóc lơ lửng dưới má thì nâng `y`, đừng cắt trong shader. `headMesh.hair.wig.tuft` `{ z, top, tip, width }`: tóc mai trước tai vẽ thành một ngọn thuôn trên má, giữa lọn ở `z` (cm, dương là phía trước), rộng `width` ở cao độ `top` và nhọn dần tới `tip`; bỏ trống thì theo đúng mảng tóc của tranh.
- Hiệu năng diễn viên: tấm vẽ mỗi người tự nhỏ lại theo cỡ trên màn hình (35%, 50%, 70% hoặc đủ 2048×2432), phóng gần thì lại đủ nét. Máy yếu thì hạ thêm bằng `data.set drawing actorDetail 0.7`; bỏ bằng `data.delete drawing actorDetail`.
- Nhân vật hợp với cảnh (`data.set drawing <khoá> <số>`): `actorPitch` là phần người đứng nghiêng theo máy khi máy chúc xuống (mặc định 0.45, 1 là theo đủ); `actorFolds` là độ nổi của nếp vải (1, đặt 0 để tắt). Trong `headMesh` của hồ sơ, `pitchMax` (mặc định 8) là số độ đầu tranh được chúc theo máy. Trong `look` của phòng, `form` (0 tới 1) là mức nhân vật nhận sáng theo khối thật thay vì như tờ giấy phẳng. Chỗ ngồi, nằm là `seat` [x, y, z] và `face` (độ) của đồ vật trong `data/room/<map>.json`: ngồi thì `seat` là điểm trên sàn dưới đùi, nằm thì là giữa thân, đầu ở phía trên chừng 0.77 m.
- Nét phim vẽ tay (`data.set drawing <khoá> <số>`): `actorFlat` gom màu thành mảng phẳng, xoá hạt (0 là tắt); `actorInkWidth`, `actorInkTint`, `actorInkStrength` nét dày, ngả đen, đậm bao nhiêu; `actorHairLine`, `actorHairInk` viền tóc dày bao nhiêu và ngả theo màu tóc bao nhiêu; `actorHairDetail`, `actorClothDetail` sau khi gom phẳng thì trả lại bao nhiêu sợi tóc và thớ vải (0 tới 1; da luôn phẳng); `actorFps` trong cắt cảnh nhân vật đổi hình mấy lần một giây (12 như phim vẽ tay, 0 là mượt hết cỡ và đang dùng; đang bước đi thì luôn vẽ đủ hình cho khỏi giật). Phòng tương tác dùng cùng bộ thông số trong mục `look` của `data/room/<phòng>.json`.
- Mở trang (F5): màn hình chờ (`js/loading.js`, hình nằm sẵn trong index.html) theo tiến độ thật và chỉ mở khi shader, phòng, nhân vật đã xong và vài khung vẽ thử đã êm. Vào ra cắt cảnh mà phông, trang phục chưa tải kịp thì màn này buông lại và giữ cảnh ở giây 0. Tranh phông nên để WebP cho nhẹ (sân trường 3.7 MB còn 0.5 MB). Shader đi qua `js/programs.js`: biên dịch song song ở nền, Khải và Linh dùng chung một bản. Shader da đầu có nhiều vai nên tách theo việc bằng `skinShader` (thay uniform bằng hằng số); đừng gộp lại, bản gộp tốn hơn 30 giây biên dịch trên Windows. Nhánh chọn tranh chỉ nên bọc đúng lệnh đọc ảnh. Máy chủ gắn dấu nội dung (`Cached.java`), F5 chỉ hỏi lại và nhận 304; người xem qua mạng ngoài thì được nén gzip và nhận khoảng 30 khung trạng thái mỗi giây.
- Nhịp vẽ: mặc định quanh 60 hình/giây, chia đều theo tần số màn hình (144 Hz thì vẽ 72) để máy mát và đều. Muốn đổi thì gõ `data.set drawing fps 144` hoặc `30`. GPU đuối thì engine tự hạ độ phân giải tới 60%, thanh dưới hiện chữ "nét 85%"; khóa cứng bằng `data.set drawing renderScale 0.7`, trả về tự động bằng `data.delete drawing renderScale`.
- Đầu dán tranh chỉ đẹp ở đúng góc có tranh. `data.set <nhân_vật> headMesh.follow.snap 45` cho đầu nghỉ ở nấc 45° và lướt liền mạch giữa các nấc; `follow.settle` (giây) là lướt nhanh hay chậm, `snap` 0 để đầu xoay tự do.
- Bộ tóc giả (`headMesh.hair.wig`): tóc là khối 3D thật gồm mũ tóc ôm sát sọ và từng lọn, đội lên đầu như tóc giả đội lên ma-nơ-canh, quay góc nào cũng liền. Có `wig` thì thay cho vỏ tóc tô tranh; bỏ đi là về kiểu cũ.
  - Dáng: `locks` là từng lọn `[az gốc, el gốc, az ngọn, el ngọn, phồng giữa, hất ngọn, bề rộng, chỗ bắt đầu thuôn, uốn ngang]` (az 0 trước mặt, el 90 đỉnh đầu, độ và cm). `turns[i]` `{ yaw, locks }` là phần xê dịch của từng lọn `[az ngọn, el ngọn, phồng, hất, rộng, uốn]` khi nhìn từ góc đó, giữa hai góc thì chuyển liền mạch; cần vì tranh mỗi góc vẽ tóc rộng hẹp khác nhau. `groups[i]` rải cả mảng lọn: `from`, `to`, `count`, `el`, `tip`, `sweep`, `lift`, `flare`, `width`, `taper`, `jitter`, `mirror`; đổi `groups` hay thêm lọn vào giữa danh sách thì bỏ `turns` rồi khớp lại.
  - Chung: `volume`, `length`, `width`, `thick`, `cap` độ dày mũ, `line` đường chân tóc `[az, el]`, `neck` `{ at, r, top }` chỗ tóc gáy ôm vào cổ, `outline` vỏ viền (0 là tắt).
  - Màu: lấy nét tóc trong tranh của góc đang nhìn; `art: false` thì tô bằng `colour`, `shade`, `shine`, `ink`, `edge`, `band`.
  - Mặt tròn hơn nét tranh (người mập): `headTurn.views[i].plump: [{ at, r, push }]` đẩy tranh quanh `at` đi `push` điểm ảnh, tan dần trong bán kính `r`; nhớ nới các mốc sọ hàm theo. Ảnh so góc khi đó so với tranh đã nới.
  - `headTurn.views[i].face.browMove`: nhân biên độ chân mày dời theo nét mặt; mày cong hay mảnh thì đặt khoảng 2 cho giận, buồn đọc rõ.
  - `wear.creases` (0–1, mặc định 1): độ đậm các nét nhăn vẽ tay trên áo.
  - `wig.jaw: { y, back }`: lọn thấp hơn `y` và ra trước hơn `back` (cm) thì bỏ, khỏi chen vào khe giữa hàm với cổ thành cái móc đen. `headMesh.nose` (cm): nới viền quanh mũi khi nhìn chéo.
  - `wig.stubble` (0–1): hạt sợi ngắn lấm tấm cho tóc húi cua, đầu đinh.
  - `wig.fringe: { y, az, jag }`: cắt mái ngang cao độ `y` cm (tính từ cằm) ở trước mặt, để lộ chân mày; áp ngay lúc dựng nên không phải khớp lại tóc.
  - `wig.fit: { flare, lift, slim, crown: { el, lift } }`: giới hạn khi khớp (`crown`: lọn nằm cao hơn `el` độ chỉ phồng tối đa `lift` cm; ngọn hất và thân lọn xa sọ tối đa mấy cm, lọn mảnh nhất) để tóc không chìa sợi; `wig.grain` (0–1): thớ tóc đè lên màu tranh.
  - `wig.face: { az, el }`: khi khớp, lọn nào rủ xuống trước mặt (ngọn lệch dưới `az` độ, thấp hơn `el`) thì bị giấu.
  - Lớp lót: `wig.under` (cùng kiểu khai như `groups`) là các lọn luôn mọc, không bị khớp tự động tắt; dùng cho hông và sau đầu để không trơ mảng mũ trơn.
  - Chừa mày: `headTurn.views[i].bare.clear` (đa giác trên tờ tranh) là chỗ tóc không được che; khớp lại tóc thì mái tỉa thưa ở đó.
  - Tóc xoăn: `wig.curl: { size, waves }` (size cm là lọn lượn rộng bao nhiêu, waves số vòng từ gốc tới ngọn). `wig.cap` là độ dày mũ tóc trong: mũ lòi ra ngoài nét tranh thì giảm.
  - Khớp với tranh theo từng điểm ảnh: `fitWig` trong `web/js/human/wig_fit.js` so mặt nạ tóc của tranh với khối tóc ở tám góc và trả về `locks`, `turns` để ghi bằng `data.set detective headMesh.hair.wig ...`; từ dòng lệnh: `node scripts/khop_toc.cjs <mã> [giây]` rồi `save` (chưa có nút trên web). Tuỳ chọn: `floor` thấp hơn độ cao này thì không xét (tóc dài đã có `hair.locks`), `slim` bề rộng nhỏ nhất, `flare` hất ngọn tối đa. Lọn rộng dưới 0,3 cm là lọn giấu, chỉ mọc ra ở góc có `turns` làm nó rộng lên. `neck.body` khai cổ và vai che tóc phía sau. Đổi mốc sọ thì phải khớp lại vì lọn mọc từ mặt sọ.
  - Đúng nét tranh: `exact` (độ, 0 là tắt) khi góc nhìn lệch khỏi góc tranh ít hơn chừng đó thì mép tóc gọt theo tranh và sợi mái mảnh được in lên da; `floor` (cm) thấp hơn thì chỉ giữ lọn nối xuống từ chỗ tranh có tóc. `hem` (cm, bỏ trống là tắt): tóc thấp hơn độ cao này, ví dụ tóc gáy ngắn của Khải, góc nào cũng gọt theo ngọn tóc của tranh. Kẽ hở giữa các lọn được lấp bằng tóc của tranh ở phía sau. `neck.core` (cm, 0 là tắt) là bán kính cổ: ngọn tóc lọt vào cổ thì uốn ra sau gáy.
- Mũ (`headMesh.hair.hat`): dải vải 3D đội trên tóc. `columns` là các cột từ trái sang phải `[x, y, z mép dưới, x, y, z mép trên]`, `thick` độ dày, `bulge` độ phồng, `over` đứng trước tóc bao nhiêu cm, `turns` phần xê dịch theo góc. Trong tranh khoanh mũ bằng `bare.hat`, nơ và ruy băng bằng `bare.ribbon`. `fitHat` trong `wig_fit.js` khớp mũ với tranh.
- Mắt sống (`eye_art.js`, khai ở `views[].eyes`): tròng đen luôn tựa vào mí và giữ viền đậm, chỉ dời ít theo ánh nhìn để không lộ lòng trắng quanh tròng (nhìn thành trợn mắt); hạ mí thì cả hàng mi của tranh hạ theo. Mắt được tách thành lớp (da sạch, lòng mắt, hàng mi, một nếp mí lấy từ `bare.lines`) rồi vẽ lại, nên mí ở nấc nào cũng chỉ có một hàng mi. Miệng cũ của tranh được dò trọn nét rồi mới xoá (`clean_plate.js`). Tấm tranh nét mặt riêng (`when`) mà góc đầu lệch với các tấm cùng góc thì đặt `off: true` để tắt, khi đó dùng mặt gốc cộng cơ mặt.
- Quai hàm: khối sọ nên rộng hơn viền hàm của tranh một chút (0,1–0,4 cm) vì phần thừa được gọt đúng nét tranh; khối hụt vào trong thì đường cong má, hàm mất và thành đường thẳng.
- Khối của mặt: `headMesh.relief` (0..1) in sáng tối của khối ma-nơ-canh lên da (gò má, hốc mắt, cạnh mũi, dưới hàm); `headMesh.nape` (cm) phần sọ sau gáy thấp hơn mức này nhường cho cổ, đặt số âm để giữ trọn sọ. Thanh `shape.anime` kéo mốc mặt về khuôn anime chung: nhân vật có mốc riêng trong `headMesh.skull.landmarks` thì để 0, không thì gò má bị bóp mất.
- Mặt không tóc (`headTurn.views[i].bare`): bóc tóc mái khỏi tranh và vẽ bù phần bị che. `skin` vùng mặt lấy từ tranh, `peel` nơi có tóc phải bóc, `keep` nơi giữ nguyên (mắt), `brows` và `lines` nét mày, nếp mí vẽ lại `[x, y, dày]`, `bright` ngưỡng sáng coi là da, `dark` ngưỡng tối coi là tóc. `rim` nới vùng mặt ra bấy nhiêu điểm để giữ nét mực viền hàm. Quai hàm, má, sống mũi của khối ma-nơ-canh được cắt theo đúng vùng này. Toạ độ là điểm ảnh trên tờ tranh.
- Viền tóc tua rua: `data.set <nhân_vật> headTurn.trim 5` gọt sợi mảnh và đốm rời trên tranh đầu (số càng lớn gọt càng mạnh, riêng một góc thì đặt `headTurn.views.N.trim`); đổi xong tải lại trang.
- `headTurn.views.N.dark: { below, max, clean }`: dưới đường `below` của tờ tranh chỉ giữ điểm tối hơn `max` (tóc), bỏ áo; `clean: r` bỏ tiếp nét mảnh dưới 2r + 1 điểm và mảng rời khỏi tóc, để viền cổ áo của tranh không dính lên cổ 3D. Hạ `max` nếu còn mảng xám, tăng nếu tóc bị thủng. `within: [đa giác, ...]` chỉ áp dụng trong các vùng đó (tóc gáy, tóc mai).
- `views.N.jaw: {}`: trải da đè lên nét đáy cằm của tranh, để cúi đầu hay há miệng vẫn chỉ có một nét viền (các số trong `tidyJaw`, `head_art.js`).
- `headTurn.ink`: màu nét miệng, mày, mi vẽ thêm. `views.N.face.browWidth`: độ dày nét mày. Mắt nhắm, miệng và mày cũ được xoá bằng da loang từ xung quanh nên không thành mảng.
- Mắt sống `headTurn.views.N.eyes: [{ top, bottom, iris: [x, y, rx, ry], lash }]` (đường mi trên, mí dưới, tròng đen, độ dày mi; toạ độ tờ tranh): tròng đảo theo `nhinX`/`nhinY`, co theo `dongTu`, mí đi nhiều nấc theo `mo`, nhắm ba kiểu (thường, cười híp, nhắm nghiền khi khóc), nước rưng rưng đọng trong khe mắt theo `le` (không chảy xuống má), má đỏ theo `ma` (màu `colors.blush`). `views.N.blink[i].patch` là vùng xoá cả con mắt kể cả mi, `line` là đường nhắm; thứ tự khớp với `eyes`. Góc không khai `eyes` thì chỉ đổi mở/nhắm.
- Nhịp diễn `behavior/vocabulary` mục `timing: { eyes, brows, mouth, skin }`: phần đó đổi nét chậm hơn bao nhiêu giây, ví dụ `data.set behavior/vocabulary timing.mouth 0.4`. Giật mình (độ kích động tăng) thì tự rút ngắn.
- `headMesh.joinTop`, `headMesh.ahead` (cm): từ độ cao này trở xuống, mặt tranh nhích ra trước cổ 3D bấy nhiêu, để cổ không lấn lên hàm (Khải dùng 8 và 9); lọn tóc giả nằm trước mặt tự nhích theo cùng số này. `follow.inner: 0` tắt lớp tóc tối sau gáy, hợp với tóc ngắn.
- Các tranh trong `headTurn.views` phải cùng tỉ lệ: chỉnh `cm` và `anchor` sao cho tai, mắt, cằm ở mọi góc cùng độ cao. Mốc mặt riêng của một người ghi ở `headMesh.skull.landmarks`, ví dụ `data.set detective "headMesh.skull.landmarks.góc hàm.to" [5.8,3.4,1.2]` (tên có dấu cách thì đặt trong ngoặc kép).
- `headMesh.follow`: đầu là khối 3D tô bằng tranh của góc đang nhìn (`headTurn`: 0, 45, 90, 135, 180°; thiếu góc nào thì mượn tranh góc gần nhất), nên nhìn đúng góc có tranh thì ra đúng tranh. `turns` bốn góc đổi tranh, `hold` số độ giữ tranh cũ cho khỏi nhấp nháy, `fade` giây hoà hai tranh (nên để 0: hoà thì mắt, miệng của hai tranh chồng lên nhau), `snap` nấc xoay, `neck` và `throat` (cm) vùng cổ, tai của tranh nhường khối 3D, `crown` (cm) từ độ cao này là mũ và đỉnh đầu, `inner` và `deep` cỡ và màu lớp tóc trong sau gáy. Số chung nằm ở ma-nơ-canh. Vòng `hair.rings` nên rộng hơn bóng tóc của tranh: phần thừa tự trong suốt, phần thiếu thì tranh bị cắt.
- `headMesh.frontHold` (độ, mặc định 62): góc pháp tuyến mà tranh chính diện còn được giữ khi nướng; vượt góc này (cộng `blend`) mới trộn sang tranh 45°. Tăng lên (Linh dùng 78) nếu mí mắt, chân mày bị hiện đôi do trộn hai tranh vẽ lệch nhau.
- `headMesh.frontEdge` (mặc định bằng `frontHold`) và `headMesh.frontZone` (cm, mặc định 99): tranh chính diện được giữ tới `frontHold` độ trong vùng mặt (|x| < `frontZone`) và chỉ tới `frontEdge` độ ở vùng thái dương, tai, nên tóc và viền mặt ở tranh chính diện không bị kéo dãn lên má ở góc nghiêng. Góc tính theo chỗ đứng quanh đầu, không theo pháp tuyến. Linh dùng 62, 45, 5,8 với blend 3.
- `headMesh.shift: [x, y, z]` (cm, hệ đầu: x phải, y lên, z ra trước): dời cả lưới đầu và tóc so với thân. Linh dời 1,2 ra trước để mũi, mắt, tai ở góc 90° khớp tranh nghiêng.
- Độ phân giải nhân vật: `PAPER` trong `js/human/shaders.js` (hiện 2048x2432, 11,2 điểm/cm, gần bằng tranh đầu 12,8 điểm/cm); nét mực tự co giãn theo `k`.
- `light: { share, grade }` (cấp ngoài cùng của hồ sơ nhân vật): `share` (mặc định 0,62) là phần ánh sáng cảnh rọi lên nhân vật, `grade` (mặc định 1) là mức áp tông phim (chỉ khi tông cinema). Giảm cả hai để màu da ra đúng màu tranh gốc; Linh dùng 0,2 và 0.
- `headMesh.blend` (độ), `join` (cm), `tilt` (0..1, mức cúi, ngửa, nghiêng đầu được giữ lại cho đầu có tranh): khai ở ma-nơ-canh, nhân vật ghi đè khi cần. Nút "Xem tấm nướng" ở màn Nhân vật trải đầu và tóc ra tấm UV 2048x1024 để xem hoặc vẽ bù.
- Cắt cảnh quay ở nơi khác (`data/cutscene/<tên>.json`): `map` là map sẽ mở, `lead` là hồ sơ nhân vật đóng vai chính (bộ đồ khác của người chơi, ví dụ `detective_hs`), `back: true` thì hết cảnh tự trả về phòng như cũ. `cut.stop` cũng trả về.
- Phông tranh: thêm `plate` vào cắt cảnh và rãnh `plate` `[x, y, phóng, nhoè]` (x, y là tâm khung trên tranh, 0–1). Có phông thì không vẽ trời, đất, đồ đạc; chỉ còn nhân vật đứng trên tranh. Ảnh ở `data/sprites/`.
- Không khí: rãnh `mood` (0 như thường, 1 trầm hẳn) cho hậu cảnh bạc và lạnh dần, mép khung khép lại; đặt nhiều mốc để cảnh trầm theo câu chuyện.
- Bóng mái tóc (cơ `toi`): đầu cúi tới đâu bóng tràn từ trán xuống mắt tới đó, nên cho đầu cúi chậm thì bóng cũng xuống chậm.
- Nét mặt, khẩu hình tự có hình giữa: chỉ cần đặt mốc, miệng, mí và mày trộn liền mạch từ dáng này sang dáng kia (`js/human/mouth_shapes.js`).
- Gió: rãnh `wind` (0 là lặng, chừng 1400 là thổi mạnh) đẩy vải và tóc, đồng thời thả lá bay.
- Áo dài: `wear.aoDai { waist, arc, damping, collar, front, back }`. `front`, `back` là hai tà vải thật: `hem` độ cao gấu, `width`, `depth`, `back` là dáng tà từ eo xuống; `arc` là độ ôm quanh hông, `collar` `[độ cao, lùi sau, bán kính, bề cao]`. Mẫu: `data/characters/nurse_aodai.json`.
- Bỏ mũ của nhân vật: `headMesh.hair.hat: null`, và mỗi góc tranh khai `headTurn.views[i].bare.crown { outline, base, flows }` (toạ độ tờ tranh): `outline` là đường viền đỉnh tóc từ trái sang phải, `base` các điểm khép vùng nằm trong tóc, `flows` các cặp nét để vẽ sợi tóc chảy xen giữa. Chỗ mũ từng che thành tóc thật, rồi chạy `node scripts/khop_toc.cjs <mã>` để khối tóc 3D tròn đầu theo. `headMesh.hair.wig.clear: true` giữ cho lọn tóc trước mặt chỉ nằm ở chỗ tranh có tóc.
- `cut.meet <tên>|off`: chọn cắt cảnh phát khi bấm **E** cạnh người đi cùng (đang tắt).
- Làm một nhân vật mới theo quy trình và bảng nghiệm thu ở `docs/lam_nhan_vat.md`.
- So góc: màn Nhân vật, hàng "So góc", nút "Ghép tranh với mô hình" (dòng lệnh: `node scripts/so_goc.cjs <mã>`, engine đang chạy) ghép tranh gốc, mô hình và viền tranh chồng lên mô hình ở các góc 0, 45, 90, 135, 180 thành `data/sprites/so_goc/<mã>.png`.
- Áo thun lót trong cổ sơ mi mở: `wear.tee` (độ cao cổ áo thun, cm ở tư thế gốc) và `colors.tee`.
- Đầu nhân vật lấy từ tranh nhiều góc: mục `headTurn` trong `data/characters/<mã>.json` (tờ tranh, đường cắt `cut`, điểm khớp `anchor`, cỡ `cm`). Khung cận mặt khi thoại dùng chính bộ tranh này.
- Trong cắt cảnh, `move` nên từ 0.8 trở lên, thấp hơn thì nhân vật lê chân.

## Sân trường

- Map 3D thật `san_truong`: gõ `map.open san_truong` là đi lại được. Dựng bằng `node scripts/dung_san_truong.cjs` rồi `paper -f scripts/san_truong.paper` (**ghi đè** chỗ đã sửa tay; xong gõ `map.open phong_khai` và `save` để game vẫn mở ở phòng).
- Mỗi thứ là một mô hình (`cay_lon`, `cay_vua`, `bui_cay`, `bon_lon`, `bon_dai`, `ghe_da`, `gian_nha`, `sanh`, `nha_cau`, `tuong_rao`, `gach_san`, `la_rung`) đặt nhiều lần bằng `map.place`; chỗ đặt nằm ở bảng `spots` cuối kịch bản. Tán lá, gạch, gian nhà chép lại cùng một bức vẽ nên map nhẹ.
- `map.look` chỉnh tông riêng của map đang mở, đè lên `map.theme`: `skyTop skyBottom ambient key fog ground` là màu, `light=x,y,z` hướng nắng, `power` nắng mạnh yếu, `reach` bóng đổ xa mấy mét, `person` nhân vật ăn sáng của cảnh bao nhiêu, `tint` màu phủ lên nhân vật, `cel` ánh sáng chia thành mấy mảng phẳng (0 là chuyển mượt như 3D), `paint` hậu cảnh gom thành mảng màu nước cỡ bao nhiêu điểm ảnh (cần có `ink`), `detail` trả lại nét vẽ của tranh (thớ gỗ, gáy sách, nếp vải) trên nền màu nước (0 là tắt, 1 vừa, 1.3 rõ; cần có `paint`), `ink=màu,độ đậm,bề dày` nét mực, `blur` hậu cảnh nhoè khi quay cận (cần có `ink`). `map.look off` là bỏ.

## Quay cận cảnh trong cắt cảnh

- Đường `shot` là `[cỡ khung (m, nhỏ là sát), độ cao ngắm (m), lệch về ai (-1 vai chính, 1 người đi cùng)]`. 0,2 là sát đôi mắt, 0,5 là cận mặt, 0,9 là nửa người, 2,3 là hai người, 9 là toàn cảnh. Quay cận thì tấm vẽ chỉ ôm phần người trong khung nên nét vẫn mịn.
- Đường `camera` là `[góc ngang, góc chúc (độ), máy đứng cách bao xa (m)]`. Góc dương nhìn về phía người đi cùng (qua vai vai chính), góc âm thì ngược lại; giữ trong -90..90 để không vượt trục 180 độ. Đứng xa (2 đến 3 m) thì thấy vai người đứng trước, và người đó tự nhoè.
- Đường `frame` là `[ngang, dọc]` từ -1 tới 1: người nằm đâu trong khung. Đường `front`: -1 là vai chính vẽ đè lên người kia (lúc nắm tay), 1 là ngược lại.
- Cắt cảnh: đặt `"ease": "hold"` cho cả bốn đường và `plate` ở cùng một giây, máy nhảy ngay sang khung mới. Muốn máy trôi thì dùng ease khác, nhưng chỉ nên làm khi có lý do. `turn` tính theo sân khấu, máy đổi góc thì người vẫn đứng yên.
- Hai người nói chuyện phải đứng quay mặt vào nhau thật (`turn` gần 90 và -90, `look` nhìn vào mắt nhau). Muốn thấy mặt ai thì vòng máy ra sau vai người kia (`camera` chừng 45 đến 50 độ), đừng xoay người về phía máy.
- Ánh mắt: đường `watch` (0 đến 1) cho con ngươi bám đúng mắt người kia. Engine tính lại mỗi nhịp theo hệ của chính cái đầu, nên đầu lắc, cúi hay quay lệch thì mắt vẫn nhìn đúng người. `look` thì quay cả đầu về một điểm. Muốn né ánh mắt thì cho `watch` về 0; lúc ngước lên thì cho `watch` lên trước `look` chừng 0.2 giây, mắt đi trước đầu theo sau. Người gọi bằng `partner` trong cắt cảnh hết cảnh là về, không ở lại phòng.
- Bảng phân cảnh mẫu (15 cú máy): sửa ở `scripts/dung_chia_tay.cjs`, chạy `node scripts/dung_chia_tay.cjs` rồi gõ `load`. Mỗi cú dài 5 đến 7 giây, việc quan trọng (nắm tay rồi hất ra) nằm trọn trong một cú. Cách chọn góc: người nói xong thì cắt sang người nghe; cảnh sát mắt chỉ dành cho lúc cảm xúc đổi; đổi góc ít nhất 30 độ hoặc đổi hẳn cỡ khung.
- Khoá trong `faces` nhận thêm `muscles` để sửa riêng vài cơ: `{ "t": 9, "face": "BUON", "muscles": { "mo": 0.5, "nhinY": -0.8 } }` là buồn mà mắt cụp xuống.
- Bóng che mắt (`toi`): 0 đến 1, bóng tóc mái phủ xuống mắt khi cúi đầu giấu cảm xúc.
- Nước mắt (`le`): chỉ rưng rưng: ngấn nước đọng trong khe mắt dày dần theo số này, ánh nước loang trên tròng; không chảy xuống má. Hai nét có sẵn: `GIAN_UA_LE` (giận mà ứa nước mắt), `NUOT_NUOC_MAT` (nén khóc).
- Nắm tay nhau: mỗi người một đường `handRight` / `handLeft` (cm quanh chỗ đứng của chính người đó), kèm `poses` với `parts: ["HAND_RIGHT"]` để ngón tay khép (`Nắm tay người ta`) hay xoè (`Tay hụt giữa chừng`). Xem giây 37 đến 61 của `data/cutscene/chia_tay.json`.

## Phố đi bộ (map pho)

- `scripts/dung_pho.cjs` dựng cả phường: khu nhà Khải và nhà Linh, cây cầu, khu trọ và đại học. Mỗi kiểu nhà vẽ một lần rồi đặt lại nhiều chỗ. Chạy `node scripts/dung_pho.cjs`, rồi `run scripts/pho.paper`. Kịch bản cũng sinh `data/room/pho.json` và `data/city/pho.json`.
- Vẽ theo tầm nhìn: `map.look sight=30 follow=1`. Chỉ ô trong tầm nhìn được gửi để vẽ; vòng đệm ngoài tầm được tải trước; phần còn lại chỉ engine tính.
- Cửa `action: travel` có `arrive: [x, y]` là chỗ đứng khi sang map kia. Trên phố, bản đồ điện thoại có nút bắt xe (`city.go <chỗ>`).

## Nói chuyện và chương

- Lời thoại nằm ở `data/talk/*.json` (sinh từ `scripts/viet_chuong.cjs`): `talk.start <đoạn>`, `talk.next`, `talk.choose <số>`. Trên web: Space hoặc E nghe tiếp, phím số chọn câu.
- Vật trong phòng có `action: talk` để bắt chuyện; nói hết thì ghi mốc.
- `data/story/chuong.json` là danh sách chương: tên và việc cần làm hiện ở đầu màn hình theo mốc đã qua.
- Phòng trọ của Linh: `scripts/dung_tro.cjs` (sương mù trắng).
- Ai cũng được vẽ đầy đủ khi Khải tới gần (`scene/Crowd.java`): xa hơn 15 m là hình giấy cho nhẹ máy, lại gần thì người thật đứng vào đúng chỗ, nhìn theo khi mình đứng sát, mấp máy miệng khi nói. Khai `real: '<mã hồ sơ>'` ở `talk()` trong dung_pho.cjs (thành `"cast"` trong data/room), thêm `face` (hướng mặt), `act` (đang làm gì), `holds` (cầm gì) nếu muốn khác thói quen trong hồ sơ.
- Người đi bộ: làn có `"cast": [...]` thì mỗi hồ sơ đóng vai một người đi ngang. Xe máy vẫn là hình giấy.
- `node scripts/dung_khach.cjs` sinh hồ sơ người ngoài phố (nhân chứng `ns_*`, khách qua đường `khach_*`): mượn mặt có sẵn, đổi vóc, áo, tóc. Nón lá, mũ, khẩu trang, tóc xoã khai ở `headMesh.gear`, xem `js/human/gear.js`.
- Hình giấy lúc đứng xa là `nguoi_<tên>` trong dung_pho.cjs.

## Sức ép, mâu thuẫn và màn kết

- Sức ép (`pressure`) tăng theo mốc truyện, theo câu nói và theo giờ khuya. Nó làm khung hình khép vào, mép tối đập theo nhịp tim, ý nghĩ chen lên màn hình.
- `pressure` xem đang nặng cỡ nào. `pressure 0..1` chỉnh độ mạnh của hiệu ứng, `0` là tắt hẳn (cho người dễ chóng mặt). `pressure.breathe` hay giữ **Q** là hít một hơi; càng về cuối truyện càng ít ăn thua.
- Lời thoại (`data/talk`) có thêm các trường:
  - `limit` + `silence`: chỗ chọn có giờ, hết giờ thì im lặng là câu trả lời.
  - `instead`: người chơi chọn một câu, Khải nói câu khác; câu đã chọn hiện ra bị gạch.
  - `hold`: phải giữ phím E, buông ra là sang nhánh khác.
  - `cam`: `{tilt, push, vertigo, hit}` nghiêng máy, đẩy vào, phóng ngược nền, giật.
- Mục chương (`data/story`) có thêm `not`, `needs`, `expires` + `missed` (tin nhắn không trả lời kịp thì trôi mất).
- Phần rạn nứt với An và Đức, tin nhắn nhóm và màn kết viết ở `scripts/viet_ap_luc.cjs`; chạy `node scripts/viet_chuong.cjs` để sinh lại.
- `story.tally` xem sổ đếm việc người chơi đã làm. Màn kết (`data/story/ket.json`) đọc sổ này; câu có `need` mà số đó bằng 0 thì bỏ qua.

- Hai cắt cảnh cuối (kho ảnh dưới gầm cầu thang, nghĩa trang) và các đường `place`, `shown`, `tempo`, `rate`, `impact`, mục `extras`: xem `docs/cat_canh_cuoi.md`.

## Đường chỉ dưới chân

- Đường xanh và mũi tên nhiệm vụ: `guide on|off`, hoặc phím **G**. Có việc mới thì đợi 7 giây mới chỉ, vừa vào game thì đợi 17 giây.
- `data/story/guide.json`: `targets` là chỗ cần tới theo mốc, `drift` là chỗ nó lái đi mà không nói, `alone` là mốc mà từ đó hết đường chỉ, `nights` rải giờ đồng hồ dọc đường về.

## Trời, xe cộ và cây cối ngoài phố

- `scripts/do_pho.cjs` dựng cây, xe, người đi bộ; `scripts/troi_pho.cjs` là trời theo từng mốc truyện và góc máy từng khu; `scripts/dung_pho.cjs` ghép lại. Sửa xong: `node scripts/dung_pho.cjs` rồi `run scripts/pho.paper`.
- Mục `look` của map nhận `clouds, cloudLight, cloudDark, stars, city, rain, orb, orbColor`. Mục `weather` đổi trời theo mốc, `views` đổi góc máy theo chỗ đứng.
- Mục `traffic`: mỗi làn có `path, models, count, speed, front, wide, look, until`. Xe né người, đứng chờ ngoài khung khi đang nói chuyện, tới mốc `until` thì vắng hẳn.
- `phong_khai.paper` dựng lại map từ đầu, nên cuối file nó tự chạy `nha_khai.paper` để đặt lại tầng dưới.

## Hồ sơ điều tra và ký ức

Toàn bộ giấy tờ nằm trong `scripts/viet_ho_so.cjs`, sinh ra `data/case/khai.json`. Sửa xong: `node scripts/viet_ho_so.cjs` rồi `load`. Kịch bản tự báo lỗi nếu ghi sai thứ trong tuần so với lịch thật.

Nguyên tắc: game không bao giờ báo đúng hay sai. Người chơi tự khoanh, tự nối, tự kết luận; chuyện đi tiếp vì đã suy nghĩ, không vì đáp án đúng. Gợi ý là câu Khải tự hỏi, chỉ rơi ra khi đứng lâu một chỗ.

- `docs`: mỗi tờ có `id`, loại (`page`, `ledger`, `print`, `chat`, `web`, `post`, `photo`, `notes`), các dòng. `>câu` là ghi chú bên lề, `{chữ}` là chỗ điền tay trên giấy in sẵn, `&ai|câu` là dòng do người khác viết. `find` là từ khóa để tra ra trang đó trên điện thoại.
- `style`: `form` (`vo` vở ô ly, `so` sổ, `so dau` sổ ố dầu, `phieu` phiếu rời, `ve` vé, `kim` giấy in kim, `sach`), `head` (đầu văn bản có quốc hiệu, tiêu ngữ, cơ quan, số, ngày), `signs` (ô ký tên, dấu), `cols` và `widths` (kẻ bảng), `image` (ảnh chụp trong `data/sprites`).
- `hands`: nét chữ từng người, do `js/hand.js` vẽ từng nét bút (không dùng phông): nghiêng, rộng, run, đậm, tròn, trôi dòng, màu mực. Muốn thêm người viết thì thêm một dòng ở đây.
- `steps`, `asks`, `grid`, `numbers`, `nights`: chỗ chuyện đi tiếp, câu hỏi trên bảng, tờ kẻ ô, số điện thoại gọi được, và những đêm về nhà thấy thiếu một mẩu giấy.
- Trong `scripts/viet_chuong.cjs`: `{ show: [{ of: ['tờ:dòng'], lines, done }], else: [...] }` là chỗ chìa một mẩu đang ghim cho người ta coi; `?mốc câu` là câu chỉ hiện khi đã qua mốc.
- Lệnh: `case.show`, `case.read <tờ>`, `case.circle <tờ:dòng>`, `case.link <a> <b> <nhãn>`, `case.search <chữ>` (gõ không dấu cũng được; gõ có dấu thì phải trúng dấu), `case.dial <số>`, `case.restore <tờ:dòng>`, `case.name <tên>`.
- Dựng lại hiện trường: panel `rebuild` có `items` (`draw`, `lines`, `at`); thêm `plan` thì mặt bàn thành tờ sơ đồ phòng vẽ tay.
- `data/story/ky_uc.json` (sinh từ dung_pho.cjs): đi ngang đúng chỗ thì một câu lướt qua, mỗi chỗ một lần. Chương 1–11 được kể bằng cách này, qua người bán hàng, An, và đoạn chia tay ở gốc bàng.

## Phòng trong nhà, ảnh chụp và góc máy 3/4

- `scripts/dung_trong.cjs` dựng Quán Mưa, tiệm Minh, phòng thầy Quân, giảng đường và ba cảnh chụp ảnh (`anh_quan`, `anh_gio`, `anh_dalat`). Chạy `node scripts/dung_trong.cjs`, rồi `run scripts/trong.paper`. Chữ trên biển hiệu do `scripts/chu_bang.cjs` vẽ.
- Góc máy ngoài phố: `map.view <độ chúc> <khoảng cách> <độ cao ngắm> [độ xoay] [góc mở]`, tắt bằng `map.view off`. Trong phòng: khai `camera` trong `data/room/<phòng>.json`.
- Chụp lại ảnh làm bằng chứng: `map.open anh_quan`, `hero.character linh_quan`, đặt chỗ đứng bằng `hero.at`, rồi `view.shot data/sprites/ho_so/anh_quan.png`; đổi sang webp cho nhẹ. Dời chỗ đứng thì dời cả toạ độ các điểm soi trong viet_ho_so.cjs.
- Lưới đứng yên gửi theo đỉnh dùng chung (`MeshBuffer.toIndexedBytes`): 24 byte một đỉnh, nhẹ hơn liệt kê từng tam giác chừng bốn năm lần.

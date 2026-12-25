# Mọi lệnh của engine

Sinh bằng `node scripts/liet_ke_lenh.cjs`, đừng sửa tay. Gửi bằng `paper <lệnh>` hoặc `POST /api/command` (thân là một dòng lệnh).

## Dự án

| Lệnh | Việc |
|---|---|
| `save` | Lưu mọi mô hình và map |
| `load` | Đọc lại dự án từ đĩa, bỏ các thay đổi chưa lưu |
| `status` | Tóm tắt trạng thái engine |
| `use <mô hình>[/<tờ>[/<lớp>]]` | Chọn thứ để sửa |

## Mô hình

| Lệnh | Việc |
|---|---|
| `model.new <tên>` | Tạo mô hình trống (thay mô hình cùng tên) và chọn nó |
| `model.list` | Liệt kê mô hình |
| `model.show [tên]` | Xem các tờ giấy của mô hình |
| `model.delete <tên>` | Xóa hẳn mô hình, cả file đã lưu |
| `head.list` | Liệt kê lưới đầu gốc trong data/heads |
| `head.import <file.obj> <tên.obj>` | Nạp một lưới đầu OBJ trong thư mục dự án; chọn cho nhân vật bằng data.set <nhân vật> headMesh.skull.model <tên.obj> |
| `model.light x,y,z color=#ffb070 radius=5 power=1 flicker=0.15` | Gắn đèn vào mô hình đang chọn |
| `model.lights-off` | Bỏ hết đèn của mô hình đang chọn |

## Tờ giấy

| Lệnh | Việc |
|---|---|
| `sheet.add <tên> shape=rect size=2x1 at=0,0,0 face=front [points="x,y .." yaw= pitch= roll= color= to= pattern= jitter=0.03 seed= solid=0 parent= rim= grain=1 ppu=72 puff= soft= crease= creasesize= creaseangle= wave= waves= bend= taper= path="x,y,z .." radius= side=x,y,z]` | Cắt một tờ giấy mới và chọn nó |
| `sheet.attach <tên> base=<tờ> edge=top angle=90 len=1 [width= color= pattern= solid=]` | Dán tờ mới vào một cạnh của tờ có sẵn rồi gập theo góc |
| `sheet.set [tên] at= by= face= yaw= pitch= roll= solid= visible= parent= rim= grain= puff= soft= crease= creasesize= creaseangle= wave= waves= bend= taper= path="x,y,z .." radius= side=x,y,z` | Đổi vị trí, hướng và tính chất |
| `sheet.copy <tờ> <tên mới> [at= yaw= ...]` | Chép tờ giấy, dùng chung bức vẽ |
| `sheet.snap [tên] radius=0.3` | Hút tờ giấy vào mép gần nhất |
| `sheet.cut [tên]` | Cắt tờ giấy theo đúng phần đã vẽ |
| `sheet.delete [tên]` | Bỏ tờ giấy |

## Vẽ

| Lệnh | Việc |
|---|---|
| `paint.all color= [to= pattern= opacity= seed= on=<lớp>]` | Tô kín tờ giấy |
| `paint.rect x,y RỘNGxCAO color= [to= pattern= opacity= seed= on=<lớp>]` | Tô hình chữ nhật, x,y là góc dưới trái |
| `paint.ellipse x,y RỘNGxCAO color= [to= pattern= opacity= seed= on=<lớp>]` | Tô hình bầu dục, x,y là tâm |
| `paint.poly x,y x,y x,y ... color= [to= pattern= opacity= seed= on=<lớp>]` | Tô đa giác |
| `paint.brush x,y x,y ... size=0.05 color= [tip=round\|dry\|spray hardness=0.8 opacity=1 on=]` | Vẽ nét cọ qua các điểm |
| `paint.erase x,y x,y ... size=0.1 [on=]` | Tẩy theo nét |
| `paint.window x,y RỘNGxCAO [color=#ffb060 frame=#1a1214 lit=1]` | Vẽ cửa sổ có song, lit=1 thì phát sáng |
| `paint.image <ảnh trong data/sprites> [x,y RỘNGxCAO on=]` | Dán ảnh png lên tờ giấy, mặc định phủ kín tờ |
| `paint.bucket x,y tolerance=24 color= [to= pattern= opacity= seed= on=<lớp>]` | Đổ màu vào vùng liền màu |
| `paint.pick x,y` | Lấy màu tại một điểm |
| `paint.clear [on=]` | Xóa trắng lớp |
| `layer.add <tên>` | Thêm lớp vẽ lên trên cùng và chọn nó |
| `layer.set <tên> opacity= visible= glow= blend=normal\|multiply\|screen move=+1\|-1` | Đổi tính chất lớp vẽ |
| `layer.delete <tên>` | Xóa lớp vẽ |
| `layer.list` | Liệt kê lớp vẽ từ dưới lên |

## Map

| Lệnh | Việc |
|---|---|
| `map.new <tên>` | Tạo map trống (thay map cùng tên) và mở nó |
| `map.open <tên>` | Mở map |
| `map.list` | Liệt kê map |
| `map.delete <tên>` | Xóa hẳn một map (cả file) |
| `map.layer <mã> <ảnh trong data/sprites> at=x,y,z size=rộng,cao flat=0` | Thêm hoặc sửa một lớp phông vẽ tay |
| `map.layer.remove <mã>` | Bỏ một lớp phông |
| `map.layers` | Liệt kê các lớp phông của map đang mở |
| `map.view <độ chúc> <khoảng cách> <độ cao ngắm> [độ xoay] [góc mở] \| off` | Khung máy quay cố định khi chơi |
| `map.bounds <x nhỏ> <x lớn> <y nhỏ> <y lớn> \| off` | Vùng nhân vật được đi |
| `map.look skyTop= skyBottom= ambient= key= fog= ground= light=x,y,z power= fill= reach= density= vignette= cel= person= form= tint= blur= paint= ink=màu,độ đậm,bề dày \| off` | Chỉnh riêng tông của map đang mở: trời, nắng, bóng, nét mực, nhoè hậu cảnh khi quay cận |
| `map.theme dusk\|moon\|studio\|cinema\|night` | Đổi tông màu |
| `map.spawn at=x,y,z` | Đặt điểm xuất phát của nhân vật |
| `map.place <mô hình> at=x,y,z yaw=0 scale=1 [clip= phase=0 id=]` | Đặt mô hình lên map |
| `map.move <vật> at= by= yaw= scale= clip= phase=` | Dời, xoay hoặc phóng vật đã đặt |
| `map.remove <vật>` | Bỏ vật khỏi map |
| `map.items [từ khóa]` | Liệt kê vật trên map |

## Bộ dùng chung

| Lệnh | Việc |
|---|---|
| `kit.list` | Liệt kê các mảnh dựng map trong bộ |
| `kit.add <mảnh> at=x,y,z [id=]` | Đặt một mảnh của bộ lên map đang mở |
| `kit.keep <mã lớp> <tên mảnh>` | Đưa nguyên một lớp của map đang mở vào bộ |
| `kit.cut <mã lớp> <tên>` | Cắt một lớp thành từng món rời (tách ở chỗ trống) rồi đưa vào bộ |
| `kit.crop <ảnh> <tên> rect=x,y,rộng,cao tall=<mét> [paper=30] [repeat=ngang,dọc] [flat=1]` | Cắt một mảnh từ tờ thiết kế vào bộ; paper xoá nền giấy quanh món, repeat lát gạch soi gương |
| `map.copy <map mẫu> <tên mới>` | Tạo map mới giống map mẫu và mở nó |

## Chuyển động

| Lệnh | Việc |
|---|---|
| `anim.new <tên> length=1 loop=1` | Tạo chuyển động trống |
| `anim.key <chuyển động> <tờ> <kênh> 0:0 0.5:20 1:0` | Đặt khung khóa dạng giây:giá_trị; kênh x y z yaw pitch roll |
| `anim.play [tên]` | Xem thử trong xưởng; bỏ trống để dừng |
| `anim.delete <tên>` | Xóa chuyển động |
| `anim.list` | Liệt kê chuyển động |

## Nhân vật người chơi

| Lệnh | Việc |
|---|---|
| `hero.at [at=x,y,z]` | Xem vị trí hoặc dịch chuyển nhân vật |
| `hero.walk dir=x,y time=1 run=0 jump=0` | Cho nhân vật đi thử bằng vật lý thật |
| `hero.model <mô hình>` | Đổi mô hình nhân vật |

## Diễn viên

| Lệnh | Việc |
|---|---|
| `hero.character [<mã>\|none]` | Giao vai người chơi cho một diễn viên; bỏ trống thì cho biết mã vai đang giao |
| `hero.partner <mã>\|none` | Gọi thêm một diễn viên đứng cùng vai chính |
| `chat "câu" [partner]` | Nói một câu kiểu trò chuyện (phụ đề, không cận mặt) |
| `actor.spread [on\|off] [partner]` | Đứng mẫu: dang hai tay, tách hai chân, nhìn thẳng (xem trên model 3D) |
| `actor.state` | Diễn viên đang làm gì, bối cảnh nào đang bật (JSON) |
| `act <mã>` | Làm (hoặc thôi) một hành động, biểu cảm |
| `act.stop` | Thôi mọi việc, đứng thư thả |
| `act.catalog` | Danh mục bộ chuyển động theo nhóm: mã, tên, thời lượng, tay dùng, ý nghĩa |
| `act.list` | Liệt kê hành động, biểu cảm, sự kiện và bối cảnh |
| `situation <mã> [on\|off]` | Bật tắt một sự thật của bối cảnh |
| `event <mã>` | Cho một sự kiện xảy ra |
| `actor.turn <độ>` | Xoay diễn viên so với góc nhìn (0 đối diện, 180 quay lưng) |
| `talk ["câu"]` | Nói một câu kèm cận mặt; bỏ trống thì lấy câu đầu trong hồ sơ |
| `talk.end` | Đóng hộp thoại |

## Chỉnh dáng

| Lệnh | Việc |
|---|---|
| `pose.set <nút> at=x,y,z [partner]` | Ghim một nút (hand_r, elbow_l, chest...) vào một điểm, cm theo thân |
| `pose.move <nút> to=x,y,z [from=x,y,z] [bend=x,y,z] [time=0.8] [partner]` | Đưa nút tới đích theo đường cong đi qua điểm bend |
| `pose.clear [nút\|all] [partner]` | Thả nút đã ghim, người về chuyển động tự nhiên |
| `pose.joints [partner]` | Chỗ hiện tại của mọi nút (JSON) |
| `pose.save <tên> [partner]` | Ghi các nút đang ghim thành một dáng (nhớ save để lưu ra đĩa) |
| `pose.use <tên> [partner] [time=0.8]` | Chuyển sang một dáng đã ghi |
| `pose.list` | Liệt kê dáng đã ghi |

## Dựng cử chỉ

| Lệnh | Việc |
|---|---|
| `gesture.open <tên> [partner]` | Mở bàn dựng: tên tư thế hay mã hành động có sẵn thì sửa tiếp, tên lạ thì làm mới |
| `gesture.close` | Đóng bàn dựng, bỏ phần chưa ghi |
| `gesture.move <nút> at=x,y,z` | Kéo nút (hand_r, foot_l, knee_r, elbow_l, hips, chest, head) tới một điểm, cm quanh chỗ đứng; khớp ở giữa tự gập theo |
| `gesture.grab [khớp]` | Bắt đầu cầm một khớp (hay một nút): từ đây tới lúc thả là một bước hoàn tác |
| `gesture.turn <khớp> by=20 [axis=x\|y\|z]` | Xoay khớp (hip_r, knee_r, ankle_r, shoulder_l, elbow_l, chest, head, hips) thêm mấy độ; x là gập duỗi |
| `gesture.drop` | Thả khớp đang cầm |
| `gesture.touch <hand_r\|hand_l> <chỗ>\|none` | Đặt tay lên một chỗ trên người (CHIN, HIP, BELLY, KNEE, POCKET, NAPE...); ai cũng chạm đúng chỗ đó trên người mình |
| `gesture.value <trường> <số>\|none` | Đặt thẳng một số đo của khung: gripRight, toeLeft, shoulders, back... |
| `gesture.key add\|see\|at\|drop [số]` | Khung trên thanh thời gian: add 0.5 chốt thêm, see 2 xem khung số 2, at 0.4 dời khung đang xem, drop bỏ nó |
| `gesture.time <giây> [loop=yes\|no]` | Cả cử chỉ dài mấy giây, có lặp lại không |
| `gesture.play [on\|off]` | Chạy thử cử chỉ đang dựng |
| `gesture.undo` | Lùi một bước nắn |
| `gesture.state` | Bàn dựng đang có gì: các khung, số đo, chỗ từng khớp (JSON) |
| `gesture.save [tên]` | Ghi thành hành động chung cho mọi nhân vật, gọi bằng act (nhớ save để lưu ra đĩa) |

## Cơ mặt

| Lệnh | Việc |
|---|---|
| `face.muscles` | Mọi cơ mặt chỉnh được, mức thấp nhất, cao nhất và lúc nghỉ |
| `face.base <biểu cảm> [amount=1] [at=giây] [who=partner]` | Đặt gương mặt đứng trên một biểu cảm để chỉnh tiếp; các cơ đã ghim giữ nguyên |
| `face.set <cơ>=<mức \| trái,phải>... [who=partner]` | Ghim một hay nhiều cơ mặt, ví dụ: face.set goMa=0.6 mo=1,0 (xem face.muscles) |
| `face.free <cơ\|all> [who=partner]` | Thả một cơ về mức của biểu cảm nền |
| `face.off [who=partner]` | Thôi chỉnh, trả gương mặt lại cho diễn viên |
| `face.state [who=partner]` | Gương mặt đang ra sao (JSON): nền, mức từng cơ, cơ đang ghim, nhóm đang chạy |
| `face.save <mã> [name="Tên"] [who=partner]` | Ghi gương mặt đang chỉnh thành biểu cảm. Mã mới thì kế thừa biểu cảm nền, chỉ ghi các cơ đã đổi (nhớ save để lưu ra đĩa) |
| `face.delete <mã>` | Xóa một biểu cảm; còn chỗ nào dùng thì báo và không xóa |
| `face.key <mã> t=<giây> [ease=smooth] [face=<biểu cảm có sẵn>] [amount=1] [who=partner]` | Đặt gương mặt đang chỉnh, hoặc một biểu cảm có sẵn, làm khung hình của biểu cảm ở giây đó; các khung tự nối mượt |
| `face.unkey <mã> t=<giây>` | Bỏ khung hình của biểu cảm ở giây đó |
| `face.loop <mã> <giây\|0>` | Lặp lại các khung hình, cả vòng dài bấy nhiêu giây; 0 là chạy một lượt |
| `face.play <mã> [who=partner]` | Thôi chỉnh và diễn biểu cảm từ khung hình đầu |
| `face.group <nhóm>\|off [who=partner]` | Cho diễn viên tự đổi qua lại các vẻ mặt của một nhóm; off là chỉ theo bối cảnh |
| `face.groups` | Liệt kê nhóm biểu cảm và hoàn cảnh tự bật |
| `face.join <nhóm> <biểu cảm> [weight=1] [talk=on\|off\|any] [name="Tên nhóm"]` | Thêm biểu cảm vào nhóm (nhóm chưa có thì tạo). talk: chỉ dùng lúc đang nói hay lúc im |
| `face.leave <nhóm> [biểu cảm]` | Bỏ một biểu cảm khỏi nhóm; không ghi biểu cảm thì xóa cả nhóm |
| `face.when <nhóm> <BỐI_CẢNH,...\|none> [hold=từ,tới]` | Nhóm tự bật khi đủ các bối cảnh này; hold: mỗi vẻ mặt giữ bao nhiêu giây |
| `cut.new <tên> [seconds=6]` | Tạo một cắt cảnh trống |
| `cut.face [biểu cảm\|off] [t=giây] [amount=1] [ease=smooth] [who=partner]` | Đặt khóa nét mặt vào cắt cảnh đang phát: biểu cảm ghi tên, hoặc gương mặt đang chỉnh; off là trả mặt lại cho diễn viên |
| `cut.unface t=<giây> [who=partner]` | Bỏ khóa nét mặt ở giây đó |

## Cắt cảnh

| Lệnh | Việc |
|---|---|
| `cut.list` | Liệt kê cắt cảnh trong data/cutscene |
| `cut.play <tên>` | Phát một cắt cảnh từ đầu |
| `cut.meet <tên>\|off` | Chọn cắt cảnh phát khi bấm E cạnh người đi cùng |
| `cut.pause [on\|off]` | Dừng hình; gõ lại (hoặc off) để chạy tiếp |
| `cut.seek <giây>` | Tua tới một thời điểm và dừng ở đó |
| `cut.speed <lần>` | Phát nhanh hay chậm (0.05 đến 4) |
| `cut.choose <id>` | Chọn một câu hay cử chỉ khi cảnh đang đợi người chơi |
| `cut.stop` | Thoát cắt cảnh, trả lại cho người chơi |
| `cut.state` | Cắt cảnh đang ở đâu (JSON) |
| `actor.look x,y,z\|off` | Nhìn về một điểm (cm quanh chỗ đứng): mắt, đầu, cổ, ngực cùng theo |
| `actor.reach right\|left x,y,z\|off` | Đưa một tay tới điểm (cm), thân tự cúi và xoay theo |

## Phòng tương tác

| Lệnh | Việc |
|---|---|
| `guide [on\|off]` | Đường chỉ dưới chân tới việc đang làm, bật tắt |
| `room.go x,y` | Tự đi tới một điểm, né đồ đạc |
| `room.use <đồ vật> [all]` | Dùng một đồ vật: ngồi, nằm, bật tắt, mở xem; việc nhiều bước thì mỗi lần một bước, all là làm một mạch |
| `room.stand [cách]` | Đứng dậy; cách là tên hành động trong mục leave của đồ vật, bỏ trống thì tự chọn |
| `room.item <món>` | Dùng một món trong túi đồ |
| `room.touch` | Bấm vào món đang cầm trên tay: xem ảnh, mở điện thoại, uống một ngụm |
| `room.idle [tên dáng]` | Ép một cử chỉ để xem thử; bỏ trống là để tự nhiên |
| `room.done` | Xem xong: cất món vừa lấy ra, thôi gõ phím; trình duyệt tự gọi khi đóng màn hình |
| `room.pause on\|off` | Tạm ngưng cử chỉ của phòng để dựng diễn xuất; trình duyệt tự gọi ở tab Nhân vật |
| `room.fog [on\|off\|reset\|x,y,bán_kính]` | Sương mù che chỗ chưa đi qua: xem, bật tắt, che lại, mở một chỗ; màu và chỗ biết sẵn khai ở data/house |
| `room.state` | Nhân vật đang làm gì, công tắc nào bật |

## Cuộc sống

| Lệnh | Việc |
|---|---|
| `life.time [HH:MM]` | Xem hay đặt giờ trong game |
| `life.speed <phút game mỗi giây>` | Cho thời gian chạy nhanh, chậm; 0 là đứng |
| `life.do <việc>` | Bảo nhân vật làm ngay một việc trong data/life |
| `life.auto on\|off` | Bật tắt việc nhân vật tự sống |
| `food.menu` | Món đặt được, giá và tiền trong ví |
| `food.order <mã món>` | Đặt món giao tới nhà |
| `food.state` | Đơn đang giao tới đâu |
| `shop.list` | Đồ nâng cấp và tiền nhà |
| `shop.buy <mã đồ>` | Mua đồ nâng cấp máy, phòng |
| `bills.pay` | Trả tiền nhà đang nợ |
| `life.state` | Giờ, việc đang làm và các nhu cầu |

## Trò chơi trong máy

| Lệnh | Việc |
|---|---|
| `game.open <trò>` | Ngồi vào máy và mở một trò trong data/games |
| `game.event <trò> <sự việc> [điểm]` | Báo diễn biến ván đấu: nhân vật phản ứng, thắng thua được ghi lại |
| `game.state` | Thành tích các trò |

## Lên sóng

| Lệnh | Việc |
|---|---|
| `stream.open` | Ngồi vào máy và mở cửa sổ lên sóng |
| `stream.start [câu mở màn] [trò]` | Bật sóng (câu mở màn: openers trong data/stream) |
| `stream.reply <tên>` | Trả lời một người trong chat |
| `stream.warn <tên>` | Cảnh cáo, người đó im một lúc |
| `stream.ban <tên>` | Cấm khỏi phòng chat |
| `stream.donate accept\|refuse` | Nhận hay từ chối thử thách kèm donate |
| `stream.end` | Tắt sóng, xem bảng tổng kết |
| `stream.state` | Người xem, phòng chat, tổng kết |

## Truyện và lưu game

| Lệnh | Việc |
|---|---|
| `story.state` | Hộp tin nhắn |
| `story.read` | Đánh dấu đã đọc tin |
| `story.reply <tin> <câu>` | Trả lời một tin nhắn |
| `story.type <tin> <câu...>` | Tự gõ câu trả lời |
| `talk.start <đoạn>` | Bắt chuyện |
| `story.stage <bối cảnh> <đoạn>` | Sang bối cảnh rồi bắt chuyện, nói xong về phòng |
| `talk.next` | Nghe câu kế |
| `talk.choose <số>` | Chọn câu đáp |
| `talk.ask <câu hỏi...>` | Hỏi bằng lời của mình |
| `talk.gesture <số>` | Làm một cử chỉ thay cho lời nói |
| `talk.offer` | Lục mấy mẩu đang ghim ra để đưa |
| `talk.doubt` | Ngắt lời: khoan đã |
| `talk.keep <chữ...>` | Nhặt một chữ vừa nghe vào sổ tay; nhặt lại là gạch đi |
| `tail` | Đang bám theo ai, tới đâu rồi |
| `tail.shoot` | Chụp một kiểu lúc đang bám theo |
| `pressure [0..1]` | Sức ép trong đầu Khải; kèm số thì chỉnh độ mạnh hiệu ứng (0 là tắt, cho người dễ chóng mặt) |
| `pressure.breathe` | Hít một hơi sâu |
| `story.tally` | Sổ đếm của cả cuộc chơi |
| `story.mark <mốc>` | Ghi một mốc truyện |
| `story.marks` | Mọi mốc truyện đã có và kết đang khớp (JSON) |
| `save.now` | Lưu game ngay (bình thường tự lưu) |
| `save.reset` | Xoá bản lưu, chơi lại từ ngày đầu |

## Điều tra

| Lệnh | Việc |
|---|---|
| `case.show` | Toàn bộ hồ sơ |
| `case.read <tờ>` | Mở một tờ giấy |
| `case.circle <tờ:dòng>` | Khoanh một dòng (lần nữa là gỡ) |
| `case.move <tờ:dòng> <x> <y>` | Dời một mẩu trên bảng |
| `case.link <dòng> <dòng> [nghĩa...]` | Căng chỉ đỏ, tự đặt nghĩa |
| `case.unlink <dòng> <dòng>` | Gỡ một sợi chỉ |
| `case.grid <cột> <hàng> <dấu>` | Ghi một ô trong tờ kẻ ô |
| `case.name <tên...>` | Viết tên vào cột trống |
| `case.answer <câu hỏi> <trả lời...>` | Tự trả lời một câu trên bảng |
| `case.accuse <ai> <lúc nào: số> <mẩu> <mẩu> <cách>` | Nói ra một cái tên, kèm hai vật chứng đang ghim |
| `case.restore <tờ:dòng>` | Vuốt thẳng một mẩu, ghim lại |
| `case.search <chữ...>` | Tra trên mạng |
| `case.dial <số>` | Bấm số gọi thử |

## Bản đồ

| Lệnh | Việc |
|---|---|
| `city.list` | Những chỗ Khải biết |
| `city.route <chỗ>` | Đường ngắn nhất tới một chỗ (theo cách của Khải) |
| `city.go <chỗ>` | Đi tới đó |

## Dữ liệu diễn viên

| Lệnh | Việc |
|---|---|
| `data.list [tài liệu] [đường.dẫn]` | Liệt kê tài liệu, hoặc các mục con ở một đường dẫn |
| `data.get <tài liệu> [đường.dẫn]` | In giá trị dạng JSON |
| `data.set <tài liệu> <đường.dẫn> <json>` | Gán giá trị; chữ không phải JSON thì coi là chuỗi |
| `data.delete <tài liệu> <đường.dẫn>` | Bỏ một mục |
| `data.own <tài liệu>` | In phần tài liệu tự khai, chưa trộn với hồ sơ gốc |
| `data.reset <tài liệu> <đường.dẫn>` | Bỏ phần nhân vật tự khai ở một mục để lấy lại của hồ sơ gốc |
| `data.copy <tài liệu> <đường.dẫn> <đường.dẫn mới>` | Nhân đôi một mục để sửa thành mục mới |
| `data.write <tài liệu> <json>` | Ghi cả tài liệu (tạo mới nếu chưa có) |
| `character.list` | Liệt kê nhân vật, dấu * là vai người chơi |
| `character.new <mã> base=mannequin name="Tên"` | Tạo nhân vật kế thừa một hồ sơ gốc (base=, mặc định mannequin), hoặc chép đứt một nhân vật (from=) |
| `character.base <mã> [mã gốc\|none]` | Xem hoặc đổi hồ sơ gốc; hình dáng giữ nguyên, chỉ chỗ khác gốc được lưu |
| `character.borrow <nhân vật> <mẫu> <head\|clothes\|all>` | Mượn đầu (tranh, tóc, màu da) hoặc quần áo của nhân vật khác, dáng người giữ nguyên |
| `shape.list [nhân vật]` | Liệt kê các thanh nắn dáng và hệ số của nhân vật |
| `shape.set <nhân vật> <thanh> <hệ số>` | Nắn dáng: 1 là như số đo gốc, 1.1 là lớn hơn 10% |
| `shape.fit <nhân vật> <mẫu>` | Tự tìm hệ số các thanh nắn cho số đo và mốc mặt sát một nhân vật mẫu |
| `character.delete <mã>` | Xóa một nhân vật |

## Cửa sổ xem

| Lệnh | Việc |
|---|---|
| `view.mode play\|map\|workshop\|actor` | Đổi chế độ trên trình duyệt |
| `view.camera yaw=0 pitch=5 distance=6` | Đặt góc nhìn (độ, mét) |
| `view.focus <cm>` | Điểm ngắm khi soi nhân vật, tính từ mặt đất (92 giữa người, 158 đầu, 145 cổ) |
| `view.plain [on\|off]` | Soi nhân vật trên nền trơn, bỏ map |
| `view.skull off\|wire\|solid\|both\|face` | Hiện khung xương sọ mẫu của đầu: khung dây, mặt đặc, cả hai; face là mặt đã dán tranh nhưng bỏ tóc |
| `view.panel actor\|console\|commands\|none` | Mở một bảng trên trình duyệt |
| `view.shot <file.png>` | Chụp khung cảnh đang hiện vào một file trong dự án |

## Hoàn tác

| Lệnh | Việc |
|---|---|
| `undo` | Hoàn tác thao tác gần nhất (vật, tờ giấy, nét vẽ, chuyển động) |
| `redo` | Làm lại thao tác vừa hoàn tác |

## Chung

| Lệnh | Việc |
|---|---|
| `help [từ khóa \| tên lệnh]` | Liệt kê lệnh theo nhóm |
| `var <tên> <giá trị>` | Đặt biến, dùng lại bằng $tên |
| `run <file>` | Chạy file kịch bản trong thư mục dự án |

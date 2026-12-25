---
name: paperstage
description: Hiểu, chạy, sửa lỗi và nâng cấp engine game PaperStage. Dùng khi bắt đầu làm việc với dự án này, khi cần chạy game, gửi lệnh CLI, tìm mã nguồn hay sửa lỗi engine/web.
---

# Chạy
Cần JDK 21 và Node 20+. Windows: `start.cmd` (dịch rồi mở http://localhost:8090). Hoặc `docker compose up -d --build`.
macOS/Linux:
```sh
mkdir -p build/classes && javac -proc:none -encoding UTF-8 -d build/classes $(find src/main/java -name '*.java') && cp -r src/main/resources/. build/classes/
java -Xmx1g -cp build/classes dev.paperstage.App
```
Server thử (không đụng bản lưu thật): thêm `-Dport=8091 -Dpaperstage.save=save_dev`; trong `.claude/launch.json` là `paperstage-8091`.
Sửa Java thì dịch lại và chạy lại server. Sửa JSON thì chỉ cần lệnh `load`.

# CLI
`paper help`, `paper <lệnh>`, `paper -f kich-ban.paper`; thêm `-Dport=` khi gọi `PaperCli` để trỏ cổng khác. Danh sách đầy đủ: `docs/lenh.md`.
Windows: `curl` làm hỏng chữ tiếng Việt; dùng `paper` hoặc `fetch` của Node tới `POST /api/command`.

# Bản đồ mã nguồn (`src/main/java/dev/paperstage`)
| Gói | Việc |
|---|---|
| `engine` | `Engine` (vòng chơi, đổi map, cắt cảnh, mốc truyện, kết), `GestureStudio`, `Guide` |
| `command` | mỗi nhóm lệnh một file; thêm lệnh ở đây là CLI và web dùng được ngay |
| `server` | HTTP, đẩy khung hình cho trình duyệt |
| `room`, `life`, `scene` | đồ vật tương tác, đời sống Khải, phố, rình theo |
| `story` | `Talk` (thoại rẽ nhánh), `CaseFile` (hồ sơ, bảng ghim, buộc tội), `Story` (tin nhắn) |
| `cutscene`, `animation`, `actor` | dòng thời gian phim, dáng, thân người, mặt, đồ mặc |
| `model`, `paint`, `render`, `geometry`, `physics` | tờ giấy/khối, vẽ lên giấy, lưới, va chạm |

Web ở `src/main/resources/web/js`: `main.js` điều phối, `renderer.js` + `shaders.js` vẽ, `room*.js` đồ vật, `case*.js` hồ sơ, `talk.js`, `phone.js`, `studio/` công cụ dựng.

# Truyện chạy bằng "mốc"
Mọi tiến triển là một tập mốc (`data/<save>/…moc_truyen`). Đồ vật trong `data/room` hiện theo `after` / `until` / `gone`; câu thoại theo `need` / `not`; cuộc gặp tự tới theo `visits` trong `data/case`; kết chọn theo `endings` trong `data/story/ket.json` (`film` chiếu sau khi hết, `instead` chiếu thay phim khác).
Một số mốc chỉ có khi người chơi bấm trên web (chọn tờ trên bảng ghim, xếp đồ) — CLI làm thay bằng `story.mark <mốc>`.

# Bẫy đã gặp
- Trình duyệt giữ cắt cảnh mới ở trạng thái dừng khi đang nạp: đợi chừng 1 giây sau `cut.play` rồi mới `cut.seek`.
- Map nhà (`phong_khai`) giữ góc máy riêng, cắt cảnh không đặt máy được: cảnh cần máy riêng thì dựng bối cảnh `canh_*`.
- `map.new` + `save` đổi map mở đầu trong `data/project.json` và xoá đồ kịch bản khác đã thêm: kiểm lại sau khi chạy `.paper`.
- Server chạy lâu mà dựng `pho.paper` thì hết bộ nhớ: chạy lại server trước khi dựng lớn.
- Điện thoại khác máy tính: shader cần `highp` cho sampler, luồng SSE hay đứt.

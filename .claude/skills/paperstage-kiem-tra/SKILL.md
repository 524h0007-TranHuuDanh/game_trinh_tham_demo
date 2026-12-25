---
name: paperstage-kiem-tra
description: Tìm lỗi và kiểm chứng game PaperStage - chạy test, đi hết thoại và cắt cảnh, chơi tự động, soi lỗi khớp tay chân và hình thiếu. Dùng trước khi báo đã sửa xong và khi được nhờ tìm bug.
---

# Test
Windows `test.cmd`. Chia bốn phần chạy song song: `java -cp build/classes:build/tests dev.paperstage.EngineTests 0/4` … `3/4` (Windows dùng `;`). Dòng nào không bắt đầu bằng `đạt` là lỗi.

# Đi hết game bằng máy (server thử cổng 8091)
```sh
node scripts/kiem/di_thoai.mjs   # mọi đoạn thoại, mọi nhánh
node scripts/kiem/di_phim.mjs    # mọi cắt cảnh tới hết
node scripts/kiem/choi.mjs       # chơi từ đầu; dòng "ÉP" là chỗ máy không tự làm được, phải thử tay
```
Máy đi được không có nghĩa là chơi hay: vẫn phải nhìn.

# Soi hình và khớp
Mở game, `cut.play <tên>`, đợi 1 giây, `cut.seek <giây>`, chụp. Xem ở mỗi khung: khuỷu và gối gập đúng chiều, cổ tay không vặn, chân chạm đất hay ghế (không lơ lửng, không lún), tay cầm đúng món, người không xuyên nhau hay xuyên đồ, không lộ khoảng trống hay mép map, không có người che mất người đang nói.
Sửa trong kịch bản sinh ra cảnh đó (dáng ở `poses.json` / kịch bản `dung_*`), không sửa tay file sinh ra.
```sh
node scripts/kiem/chup_phim.mjs [tên...]   # chụp khung mọi cắt cảnh vào shots/soi (cần trình duyệt mở cổng 8091, khung 16:9)
java scripts/kiem/GhepAnh.java shots/soi shots/tam   # ghép 16 khung một tấm để soi
node scripts/kiem/di_chot.mjs   # các chốt phải đưa đúng vật chứng
node scripts/kiem/di_vy.mjs     # chương Vy: lời khai + cuốn ghi âm ra mốc xong_vy
```

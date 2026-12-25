# Bộ chuyển động

Sinh từ lệnh `act.catalog` (nhóm khai ở khoá `group` trong `data/behavior/actions.json`). Thêm hành động mới thì đặt `group` rồi chạy lại lệnh để xem.

```
cam_xuc
  OM_NGUC      HD21   Ôm ngực            giữ  HAND_RIGHT+HAND_LEFT  
  OM_MAT_KHOC  HD22   Ôm mặt khóc        giữ  HEAD+HAND_RIGHT+HAND_LEFT  HIDING_FACE,BREAKDOWN,SAD
  GIO_HAI_TAY  HD23   Giơ hai tay        giữ  HAND_RIGHT+HAND_LEFT  
  LAU_NUOC_MAT HD24   Lau nước mắt       3.4s  HAND_RIGHT+HAND_LEFT  SAD
  BIT_MIENG    HD25   Bịt miệng          giữ  HAND_RIGHT+HAND_LEFT  
  THO_DAI      HD31   Thở dài            2.8s  TORSO+HEAD  
di_chuyen
  DI           HD01   Đi                 giữ  LEGS  MOVING
  CHAY         HD02   Chạy               giữ  LEGS  MOVING,RUNNING
  NHAY         HD03   Nhảy               giữ  LEGS  MOVING
  DA_SOI       HD36   Đá viên sỏi        1.3s  LEGS  
giao_tiep
  CHAP_TAY     HD10   Chắp tay trước     giữ  HAND_RIGHT+HAND_LEFT  POLITE
  NOI_CHUYEN   HD11   Nói chuyện         giữ  HAND_RIGHT+HAND_LEFT+HEAD  ADDRESSING
  CHI_TAY      HD16   Chỉ tay            giữ  HAND_RIGHT+HAND_LEFT  ADDRESSING
  MOI_TAY      HD29   Mời bằng tay       giữ  HAND_RIGHT+HAND_LEFT  ADDRESSING,INVITING
  VAY_TAY      HD17   Vẫy tay            3.0s  HAND_RIGHT+HAND_LEFT  GREETING,ADDRESSING
  CUI_CHAO     HD18   Cúi chào           3.3s  LEGS+TORSO+HEAD  GREETING,ADDRESSING,PLANTED,POLITE
  GAT_DAU      HD26   Gật đầu            1.7s  HEAD  AGREEING
  LAC_DAU      HD27   Lắc đầu            1.9s  HEAD  REFUSING
  NHUN_VAI     HD33   Nhún vai           1.6s  HAND_RIGHT+HAND_LEFT  
tu_the
  KHOANH_TAY   HD12   Khoanh tay         giữ  HAND_RIGHT+HAND_LEFT  
  CHONG_HONG   HD13   Chống hông         giữ  HAND_RIGHT+HAND_LEFT  
  SUY_NGHI     HD14   Suy nghĩ           giữ  HAND_RIGHT+HAND_LEFT  FOCUSED
  GHI_SO       HD15   Ghi sổ             giữ  HEAD+HAND_RIGHT+HAND_LEFT  FOCUSED
  QUY_SO_CUU   HD19   Quỳ sơ cứu         giữ  LEGS+TORSO+HAND_RIGHT+HAND_LEFT  FOCUSED,PLANTED
  NGOI_XOM     HD20   Ngồi xổm           giữ  LEGS+TORSO  PLANTED
  NGAP         HD30   Ngáp               2.6s  HAND_RIGHT  
  VUON_VAI     HD32   Vươn vai           3.0s  HAND_RIGHT+HAND_LEFT  
  GAI_DAU      HD34   Gãi sau đầu        2.6s  HAND_RIGHT  
  VEN_TOC      HD35   Vén tóc sau tai    1.7s  HAND_RIGHT  
  NHIN_TAY     HD38   Nhìn xuống tay     giữ  HAND_RIGHT+HAND_LEFT+HEAD  
tuong_tac
  DO_TAY       HD28   Đỡ tay             1.2s  HAND_RIGHT+TORSO+HAND_LEFT  HELPING,PLANTED
  NE_NGUOI     HD37   Né người           1.4s  TORSO
```

Biểu cảm khuôn mặt (30) nằm ở `data/behavior/expressions.json`, nhép miệng theo âm ở `visemes.json`, tư thế ở `poses.json`.

## Đã soi
Cả 23 hành động của Linh chụp ở góc chéo, một số ở góc ngang: dáng đứng, đi, chạy, nhảy, các tư thế tay, cúi chào, quỳ, ngồi xổm, khóc, gật lắc đầu đều ổn.

## Chưa có, cần khi viết kịch bản
- Hai người chạm nhau: nắm tay, kéo tay, ôm, vỗ vai, đỡ khi ngã. `DO_TAY` mới chỉ giơ tay một bên, chưa nối với người kia.
- Ngồi lên ghế, tựa tường, nằm. `Ngồi ghế` có tư thế nhưng chưa gắn với ghế trong cảnh.
- Đi sóng đôi có nói chuyện, quay lại nhìn nhau khi đang đi.
- Cầm đồ (túi, sổ, ô) và đưa đồ cho nhau.
- Lệnh `act` chỉ điều khiển vai chính; người đi cùng chỉ chạy được qua mục `partner` của cắt cảnh.

## Cắt cảnh "Một buổi chiều tình cờ"
- Sinh bằng `node scripts/dung_chieu_tinh_co.cjs` ra `data/cutscene/chieu_tinh_co.json` (323 giây, 6 cảnh); chạy trên map `pho_dai` (phố dài 52 m: `node scripts/ve_pho_dai.cjs` rồi `paper -f scripts/pho_dai.paper`). Bấm E cạnh Linh để phát (`cut.meet chieu_tinh_co`).
- Engine bổ sung: đường `fade` (làm tối màn hình), máy bám người ở xa khi cắt cảnh đặt khung hình, điểm chạm tay NAPE/EAR, bóng người đi đường và viên sỏi (`scripts/ve_nguoi_nen.cjs`).
- Chưa có: âm thanh, máy xoay góc (qua vai thật), bóng người nền mới chỉ trượt, chưa có nhịp bước.

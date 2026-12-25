// Biên kịch phần tâm lý: rạn nứt giữa Khải với An và Đức, sức ép, ý nghĩ chen vào, tin nhắn nhóm, màn kết.
// viet_chuong.cjs gọi file này. Ý chính: người chơi muốn tử tế, nhưng miệng Khải nói câu khác ("chọn ⇒ nói ra").
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), write = (file, v) => fs.writeFileSync(path.join(root, 'data', file), JSON.stringify(v, null, 1) + '\n');

module.exports = (talk, line) => {
  const cam = (text, c) => ({ ...line(text), cam: c });
  /** Chỗ chọn có giờ: limit giây, silence là những câu khi người chơi im lặng. */
  const timed = (limit, choices, ...silence) => ({ ...line(choices), limit, silence: silence.map(line) });
  const hold = (seconds, keep, let_) => ({ ...line([keep, let_]), hold: seconds });

  // 1. Còn thân: ba thằng ăn trứng bên lề đường. Phải thương được đã thì mất mới đau.
  talk('ran_1', 'ran_1',
    'An ngồi chồm hổm trước tiệm, ăn hột vịt. Đức đứng kế bên, cầm hũ muối tiêu.',
    'An: Thám tử tới. Ăn đã, hung thủ nó chạy đâu mà lo.',
    'An lột sẵn một trứng, bỏ vô chén, đẩy qua. Không hỏi.',
    [['“Của má mày hả?”', 'An: Của bả. Bả dặn đưa mày hai trứng.', 'An: Tao ăn mất một.'], ['“Tao no rồi.”', 'An: No cái đầu mày.', 'Đức: Nó nói no là chưa ăn từ hôm qua.']],
    'An: Chiều nay tao đóng tiệm đi với mày. Xe hư bữa khác sửa.',
    'Đức: Đóng tiệm vì ba cái chuyện này?',
    'An: Vì nó. Lớp Bốn nó đứng dậy năm lần vì mày, nhớ không?',
    'Đức đổ muối tiêu hơi nhiều.',
    'An: Đụng một đứa là đụng ba đứa. Luật cũ.',
    [['Cụng trứng với An', 'Hai cái trứng cụng nhau. Bể một cái.'], ['Cụng trứng với Đức', 'Đức giật mình. Rồi nó cười, đúng cái kiểu hồi còn đeo kính quấn băng keo.']],
    'Có một lúc, ba thằng không nghĩ tới chuyện gì hết.');

  // 2. An trả giá mà không kể. Người chơi thấy, muốn hỏi thăm; Khải thì không thấy.
  talk('ran_2', 'ran_2',
    'An lật cuốn sổ nợ. Thấy Khải thì gấp lại, chậm hơn mọi khi.',
    'An: Hồi hôm ngủ được mấy tiếng?',
    timed(9, [['“Ngủ rồi.”', 'An: Mắt mày nói khác.', 'An: Mà thôi. Đi bộ nghe. Xe tao bán rồi.'],
      ['“Có manh mối mới.”', 'An: Ờ. Câu đó mày nói từ hôm kia.', 'An: Đi bộ nghe. Xe tao bán rồi.'],
      ['“Xe mày đâu rồi An?” ⇒ Rảnh không, chở tao đi một vòng.', 'An nhìn chỗ trống trước tiệm. Vết nhớt còn mới.', 'An: Xe tao bán rồi.']],
      'An: Khỏi nói. Mặt mày xám như tro.', 'An: Xe tao bán rồi, nên từ giờ đi bộ nghe.'),
    'An: Có gì đâu. Tháng này không ai sửa xe, tại tiệm đóng suốt.',
    'An: Mai giỗ ông ngoại tao. Má tao đếm chén có phần mày.',
    [['“Tao tới.”', 'An: Nhớ nghen.'], ['“Để tao coi.”', 'An cười một cái, không ra tiếng.']],
    'An: Thằng Đức hỏi thăm mày hoài. Nó không hỏi mày khỏe không.',
    'An: Nó hỏi mày ăn uống gì chưa.');

  // Đi giỗ hay không đi giỗ đều mất một thứ.
  talk('gio_ngoai', 'di_gio',
    'Mâm cơm nhỏ, bảy cái chén. Đức ngồi gần cửa nhất.',
    { who: 'Bà Tư', text: 'Thằng ốm tong teo tới rồi! Ngồi đây, phần con nè.', feel: 'CUOI_TUOI' },
    'Một ông cậu: Đứa này con ai?',
    { who: 'Bà Tư', text: 'Con tui luôn chớ ai.', feel: 'CUOI_TUOI' },
    timed(10, [['“Con mời cả nhà ăn cơm.” ⇒ Dì Tư, tháng Sáu bảy năm trước, dì có thấy con Linh ra chợ không?'], ['“Lát con rửa chén nghen dì.” ⇒ Dì Tư, hồi đó Linh có nói gì với dì không?']],
      cam('Khải: Dì Tư, hồi đó Linh có nói gì với dì không?', { hit: 0.1 })),
    cam('Cả mâm ngưng đũa.', { push: 0.25, hit: 0.15 }),
    'Bà Tư: Bữa nay giỗ ngoại, con. Ăn đi đã.',
    'Điện thoại Khải rung. Lúc nó để ý lại thì nó đã đứng ngoài hẻm rồi.',
    'Bốn mươi phút.',
    'Nó quay vô, mâm đã dọn. Phần cơm của nó đậy dưới cái lồng bàn.',
    'An: Má tao đậy đó. Tao thì tao đổ rồi.');

  // 3. Ba người trong một căn tiệm. Câu tử tế nào nói ra cũng thành câu hỏi về Linh.
  talk('giup_1', 'giup_1',
    'Đức ngồi trên bậc tiệm, ôm một xấp giấy photo. Quầng mắt nó xanh lè.',
    'Đức: Hai đêm. Tao lục báo cũ, rồi năn nỉ thằng bạn làm báo cho photo cái biên bản.',
    'An: Thư ký bữa nay siêng dữ. Có đòi lương không?',
    'Đức: Đòi ly cà phê mày thiếu tao từ Tết.',
    [['“Cảm ơn mày nghen Đức.”', 'Đức gãi cổ. Nó không quen được cảm ơn.', 'Đức: Cảm ơn gì. Hồi đó mày đứng dậy năm lần, tao mới đi photo có một lần.'], ['“Trong đó có gì?”', 'Đức: Thì giấy tờ. Người ta ghi vậy thì nó là vậy.']],
    'Đức: Có một dòng mờ, chắc máy photo dơ. Tao đọc không ra.',
    'Nó nói câu đó trước khi có ai lật tới trang hai.',
    'An: Ê đứng sát vô. Chụp một tấm. Ba thám tử.',
    'Trong tấm hình, hai đứa cười. Đứa thứ ba đang nhìn xấp giấy.');

  talk('giup_2', 'giup_2',
    'An tấp chiếc xe mượn vô lề. Đức ngồi giữa, ôm cái ba lô, đúng chỗ hồi nhỏ.',
    'An: Lên. Ba đứa một xe, công an thổi thì thằng Đức khóc.',
    'Chạy vòng ba quán cũ, hỏi bảy người. An hỏi, Đức ghi, Khải nhìn mặt người ta.',
    'Đức: Con nhỏ đó về quê thì phải bán gì để sống. Bán gì thì cũng phải đăng lên mạng.',
    'An: Má. Thằng này có ích thiệt.',
    'Điện thoại An reo. Khách quen. Nó coi số rồi bỏ lại vô túi.',
    timed(9, [['“Bắt máy đi, mối của mày mà.” ⇒ Kệ đi. Chạy qua ký túc xá một vòng nữa.', 'An dạ một tiếng, nhái giọng con nít. Không ai cười.'], ['“Bữa nay vậy đủ rồi, về đi.” ⇒ Còn một chỗ nữa. Một chỗ thôi.', 'An: Mày nói “một chỗ thôi” ba lần rồi đó.'], ['“Tụi bây đói chưa?”', 'An: Đói từ hồi trưa. Tao đợi mày hỏi.', 'Ba đứa ăn chung hai tô. Đức nhường miếng chả, An gắp trả lại.']],
      'An: Im là đồng ý chạy tiếp hả? Ờ. Chạy.'),
    'Đức: Sếp tao hỏi sao tuần này trễ ba bài.',
    'An: Rồi mày nói sao?',
    'Đức: Tao nói nhà có người bệnh.',
    'Nó nhìn Khải lúc nói câu đó. Nhìn trong kính chiếu hậu, không quay đầu lại.');

  // 3. Đi quá xa: ba đứa trong một căn tiệm, đứa nào cũng mất một thứ. Câu tử tế nào nói ra cũng thành câu hỏi về Linh.
  talk('ran_3', 'ran_3',
    'Cửa tiệm kéo xuống nửa chừng, dán một tờ giấy: trả mặt bằng cuối tháng.',
    'Bên trong có tiếng Đức, rồi tiếng An, rồi không tiếng nào.',
    cam('Đức: Nó tới rồi kìa. Mày nói với nó đi, tao nói nó đâu có nghe.', { tilt: 3, hit: 0.1 }),
    'An: Công ty cho thằng Đức nghỉ. Hồi sáng.',
    'Đức: Có người gọi lên chỗ tao làm lúc mười một giờ đêm, hỏi hồi đại học tao viết cái gì. Gọi bốn đêm. Lễ phép lắm.',
    timed(8, [['“Tao xin lỗi. Để tao nói với chỗ mày làm.” ⇒ Vậy hồi đó mày viết cái gì?', cam('Đức cười. Không phải nụ cười hồi nhỏ.', { tilt: 5, hit: 0.12 }), 'Đức: Đó. Tao mất việc, nó hỏi tao viết cái gì.'],
      ['“Ai gọi mày?”', 'An: Khải. Số của mày.'],
      ['“Mày giấu thì tao phải hỏi.”', cam('Đức: Ừ. Còn mày thì đâu có mất gì.', { tilt: 5, hit: 0.12 })]],
      cam('Đức: Nó im. Nó toàn im đúng mấy chỗ này.', { tilt: 6, hit: 0.15 })),
    cam('Đức: Mày ngừng được chưa? Mày coi lại mày đi. Mày ốm hơn hồi đó nữa.', { tilt: 4 }),
    cam('An: Hồi đó là hồi nào?', { tilt: 4, push: 0.15 }),
    cam('Đức im.', { tilt: 5, push: 0.25 }),
    timed(7, [['“Mày sợ cái gì?”', cam('Đức: Sợ mày đổ bệnh.', { tilt: 5, hit: 0.1 }), 'An: Bệnh thì đi bác sĩ.', 'Đức: Bác sĩ nào coi được cái này.'],
      ['“Tao không ngừng được.”', cam('Đức: Được mà.', { tilt: 5 }), cam('Đức: Ai rồi cũng ngừng.', { tilt: 6, hit: 0.15 })],
      ['“Xin lỗi. Để tao nghỉ vài bữa.” ⇒ Mày không giúp thì tránh ra.', 'An: Ê. Mày vừa nói cái gì?', cam('Khải cũng nghe câu đó. Nghe như ai đứng sau lưng mình nói.', { tilt: 6, hit: 0.15 })]],
      cam('Đức: Tao giúp mày từ lúc chưa ai nhờ. Mày không biết đâu.', { tilt: 6, hit: 0.15 })),
    'An: Tao bán xe. Tao trả tiệm. Sáng nào tao cũng nói dối má tao là đi làm.',
    'An: Còn mày. Chủ nhà gọi tao hỏi tiền phòng mày hai tháng. Kênh của mày, người ta hỏi thằng Khải còn sống không.',
    'An: Tao không kể công. Tao muốn một câu thôi.',
    cam('An: Mày hỏi tao một câu coi. Câu nào cũng được, miễn không phải về Linh.', { tilt: 3, push: 0.3 }),
    timed(8, [['“Mày ăn cơm chưa?” ⇒ Năm đó mày gặp Linh lần cuối hồi nào?'], ['“Má mày khỏe không?” ⇒ Má mày có thấy Linh đi với ai không?'], ['“Tao không biết hỏi gì.”', 'An: Ờ. Ít ra câu đó thiệt.']],
      'Khải mở miệng, rồi thôi.', 'An: Tao đếm tới tám đó.'),
    cam('An gật đầu, chậm, như người vừa bật thử cái công tắc và biết chắc là dây đứt.', { push: 0.35, hit: 0.12 }),
    'Đức: Tao nói rồi mà. Ba đứa mình đi quá xa rồi.',
    'An: Linh nó cũng là tụi mình. Mày nói cho tao nghe, xa là xa chỗ nào?',
    'Không đứa nào trả lời. Ngoài đường có đứa con nít kêu mẹ.',
    'An: Đi đi. Hai đứa bây. Tối tao ghé.',
    'Tối đó nó có ghé. Nó đứng ngoài cửa một lúc, không gõ.');

  // 4. Câu trả lời đã có sẵn trước khi có câu hỏi.
  talk('ran_4', 'ran_4',
    'An ngồi một mình trước tiệm. Ghế của Đức úp ngược trên bàn.',
    'Bịch đồ ăn má nó gửi để trên ghế, đứt quai. An đưa qua một sợi dây.',
    'An: Cột lại giùm coi.',
    hold(3, ['cột lại', 'Ba vòng, giấu đầu dây vô trong. Chưa tới năm giây.'], ['để đó', 'Bạn để đó. Tay nó thì cột. Ba vòng, giấu đầu dây vô trong.']),
    'An lật cái bịch lại, kiếm mối dây. Lật hai lần. Không thấy.',
    [['“Nút của ba tao.”', 'Khải: Thợ giàn giáo mà. Tuột là chết người.'], ['“Sao vậy?”', 'An: Không. Đẹp.']],
    'An để cái bịch xuống, nhẹ, như để một thứ dễ bể.',
    'An: Hồi ở trạm xe nó nói với theo. Tao làm bộ không nghe hết.',
    'An: Nó nói: “Rảnh thì coi chừng thằng Khải giùm tui. Tui coi không nổi nữa.”',
    cam('An: Khải.', { push: 0.15 }),
    cam('Mười sáu năm nay, nó toàn kêu “mày”.', { push: 0.2 }),
    cam('An: Tối đó mày ở đâu?', { vertigo: 0.42, hit: 0.3 }),
    { ...timed(7, [['“Tao ở nhà.” ⇒ Tao ở nhà.'], ['“Tao không nhớ.” ⇒ Tao ở nhà.'], ['“Sao mày hỏi vậy?” ⇒ Tao ở nhà. Tao có nhắn là tới nhà rồi mà.']], cam('Khải: Tao ở nhà.', { vertigo: 0.42 })), cam: { vertigo: 0.42 } },
    'An: …Gì?',
    'An: Tao hỏi mày ăn gì chưa.',
    'Tiếng xe ngoài đường chạy lại như cũ.',
    'An nhìn nó, lâu tới mức tàn thuốc rớt xuống giày mà không hay.',
    [['“Tao nghe lộn.”', 'An: Ừ. Nghe lộn.', 'Nó lặp lại hai chữ đó một mình, nhỏ hơn.'], ['“Chưa. Đi ăn đi.”', 'An: Thôi. Tao hết đói rồi.']],
    'An: Mày về đi. Về tới thì…',
    'An: Thôi. Khỏi nhắn.');

  // ───────── sức ép: khung hình khép dần, hơi thở càng về cuối càng không gỡ được ─────────
  const levels = [['', 0, 0, 1], ['nhau', 0.04, 0, 1], ['anh_tho', 0.16, 0.1, 1], ['dieu_tra', 0.1, 0.08, 1], ['xong_vy', 0.18, 0.16, 0.9], ['xong_loan', 0.26, 0.24, 0.8], ['gap_hau', 0.33, 0.32, 0.7], ['xong_thao', 0.42, 0.42, 0.6],
    ['ran_3', 0.5, 0.5, 0.5], ['xong_nga', 0.56, 0.56, 0.45], ['xong_duc', 0.64, 0.66, 0.35], ['gap_sau', 0.72, 0.76, 0.3], ['ran_4', 0.8, 0.85, 0.2], ['xong_me', 0.88, 0.94, 0.1], ['xong_ngankeo', 1, 1, 0], ['xong_dung', 0.45, 0.8, 0.5], ['het', 0, 0, 1]];
  const thoughts = [
    ['dieu_tra', 'gap_hau', 'Coi kỹ lại đi.', 'Mày giỏi mà.', 'Ai cũng giấu cái gì đó.'],
    ['xong_vy', 'xong_duc', 'Hỏi tiếp đi.', 'Ai cũng có lỗi, trừ mình.', 'Bữa nay kẹt rồi.'],
    ['gap_hau', 'xong_ngankeo', 'Gầy. Đội nón.', 'Sao mày biết chỗ đó?', 'Ngủ đi.', 'Đừng coi nữa.'],
    ['xong_thao', 'xong_ngankeo', 'Chút nữa về.', 'Nó đâu có tự đi.', 'Ai đẩy cái ghế vô?', 'Đừng đọc lại.'],
    ['gap_sau', 'xong_dung', 'Ba vòng. Giấu đầu vô trong.', 'Đẩy ghế vô cho ngay.', 'Tay mình làm gì vậy?'],
    ['xong_duc', 'xong_dung', 'Tới rồi.', 'Tới rồi ha.', 'Mấy giờ rồi?', 'Mày quên giỏi lắm.', 'Mười một giờ năm mươi.'],
    ['ran_4', 'xong_dung', 'Tao ở nhà.', 'Tao ở nhà.', 'Tao ở nhà mà.', 'Tao có nhắn mà.'],
    ['xong_me', 'xong_dung', '23:47', '23:47', 'Con biết rồi mà.', 'Đừng mở.'],
  ];
  write('story/ap_luc.json', { levels: levels.map(([after, level, close, relief]) => ({ ...(after ? { after } : {}), level, close, relief })), thoughts: thoughts.map(([after, until, ...lines]) => ({ after, until, lines })) });

  // ───────── nhóm chat: ồn ào lúc đầu, rồi thưa, rồi im ─────────
  const file = path.join(root, 'data/story/khai.json'), old = JSON.parse(fs.readFileSync(file, 'utf8'));
  const say = (id, mark, from, text, o = {}) => ({ id: 'nhom_' + id, kind: 'message', day: 1, mark, from, text, ...o });
  const reply = (...list) => ({ replies: list.map(([text, answer], i) => ({ id: 'c' + (i + 1), text, bond: 0, answer })) });
  const group = [
    say('doi_ten', 'dieu_tra', 'Hội Cóc Ngâm · An', 'Đổi tên nhóm rồi nha. Thám tử Khải, bảo kê An, còn thằng Đức làm cái gì đó.', reply(['Đức làm hung thủ.', 'Đức: Giỡn hoài.'], ['Đức làm thư ký.', 'Đức: Ờ. Tao viết cho.'])),
    say('coc', 'xong_minh', 'Hội Cóc Ngâm · An', 'Má tao gửi nửa ký cóc. Đứa nào trễ tao ăn hết.', reply(['Để phần tao!', 'An: Để rồi. Tủ lạnh, ngăn dưới. Thằng Đức ăn lén hai trái.'], ['Đang bận.', 'An: Ờ. Để phần trong tủ lạnh.'])),
    // Vy dẫn dắt phụ: mỗi chặng một câu hỏi, không câu nào là đáp án
    say('vy_1', 'xong_vy', 'Vy', 'Về tới chưa? Ba ông rình dở vậy chắc đi về cũng dở.\nQua Quán Mưa thì để ý mấy cái bàn. Linh hồi đó né một cái.', { ...reply(['Bàn nào?', 'Vy: Biết thì tui nói rồi.'], ['Tới rồi.', 'Vy: Ờ. …Ai dạy ông nhắn kiểu đó vậy?']), not: 'buoc_vy_dang' }),
    say('vy_2', 'xong_loan', 'Vy', 'Hồi đó có ông pha chế hay đứng ngó Linh.\nTui không nói ổng xấu. Tui nói ổng ngó. Ngó thì chắc thấy.', { ...reply(['Ổng giờ ở đâu?', 'Vy: Đi dọc con đường đó, ngửi mùi cà phê.'], ['Cảm ơn bà.', 'Vy: Khỏi. Tui nợ nó, không phải nợ ông.']), not: 'buoc_vy_dang' }),
    say('vy_3', 'xong_hau', 'Vy', 'Nhỏ Thảo hồi đó bán đồ khô trên mạng. Tui nhớ mùi chớ không nhớ tên trang.\nÔng gõ thử coi.', { ...reply(['Gõ gì?', 'Vy: Gõ cái gì nó bán đó. Trời ơi.'], ['Để tui thử.', 'Vy: Thử đi.']), not: 'buoc_vy_dang' }),
    say('vy_4', 'xong_thao', 'Vy', 'Tui coi lại hình lớp. Tấm nào Linh cũng đứng kế một chỗ trống.\nPhóng lớn lên thì không phải trống. Có người vừa né ra khỏi hình.', { ...reply(['Ai?', 'Vy: Thấy được cái vai thôi.'], ['Gửi tui coi.', 'Vy: Tui… để tui kiếm lại đã.']), not: 'buoc_vy_dang' }),
    say('vy_5', 'xong_duc', 'Vy', 'Tui nghe chuyện ông Đức rồi.\nTui cũng đổi chỗ ngồi. Tui có hơn gì ai.', { ...reply(['Bà khác.', 'Vy: Khác chỗ nào? Nói coi.'], ['…', 'Đã xem.']), not: 'buoc_vy_dang' }),
    say('vy_6', 'gap_sau', 'Vy', 'Khải. Linh nói người kia lúc nào cũng cách nó hai chục bước.\nBữa đó núp ở phòng giao dịch, ông biểu thằng An cách mấy bước?', { ...reply(['Hai chục.', 'Đã xem.'], ['Không nhớ.', 'Đã xem.']), not: 'buoc_vy_dang' }),
    say('toi_dau', 'gap_loan', 'Hội Cóc Ngâm · Đức', 'Tụi bây hỏi tới đâu rồi?', reply(['Tới quán nước.', 'Đức: Bả còn giữ sổ hả?'], ['Hỏi chi?', 'Đức: Hỏi cho biết.'])),
    say('nhac_gio', 'ran_2', 'An', 'Mai 6 giờ nha. Tao không nhắc nữa đâu.\n(Tao nhắc đó.)', { ...reply(['Tới liền.', 'Má tao nghe mày tới bả đi mua thêm vịt.'], ['Để tao coi.', 'Ờ. Coi.']), expires: 'gap_thao', missed: 'Khỏi trả lời cũng được. Biết rồi.' }),
    say('com_nguoi', 'gap_thao', 'An', 'Má tao chờ mày tới chín giờ. Bả không nói gì hết.\nNên tao nói giùm.', { not: 'di_gio' }),
    say('hop_com', 'gap_thao', 'An', 'Má tao đưa hộp cơm biểu đem cho mày. Tao để trước cửa. Không gõ, sợ mày đang bận.', { needs: 'di_gio' }),
    say('may_dem', 'xong_thao', 'Hội Cóc Ngâm · An', 'Ê. Ba giờ sáng phòng mày còn đèn.', reply(['Sao mày biết?', 'An: Tao đi ngang.'], ['Sắp ngủ.', 'An: Hôm qua mày cũng nói sắp.'])),
    say('tra_tiem', 'xong_thao', 'An', 'Chủ mặt bằng cho tới cuối tháng.\nThôi kệ. Lo chuyện mày trước.', reply(['Tao phụ mày kiếm chỗ.', 'Ờ. Để xong vụ này đã.'], ['Vụ này sắp xong rồi.', 'Mày nói câu đó hồi tháng trước.'])),
    say('goi_nho', 'ran_3', 'An', 'Cuộc gọi nhỡ (3)'),
    say('duc_go', 'xong_quan', 'Đức', 'Khải. Nếu chuyện này tìm hoài không ra, mày chịu nổi không?', reply(['Chịu.', 'Ừ. Mày lúc nào cũng nói chịu.'], ['Sao hỏi vậy?', 'Thôi. Không có gì.'])),
    say('duc_viec', 'xong_nga', 'Đức', 'Tao ngồi nhà ba bữa rồi. Rảnh quá không biết làm gì.\nMày ngủ được không?', reply(['Cũng được.', 'Đã xem.'], ['Mày ổn không?', 'Bữa nay mày mới hỏi câu đó.'])),
    say('roi_nhom', 'xong_duc', 'Hội Cóc Ngâm', 'Đức đã rời nhóm.'),
    say('con_hai', 'dung_tro', 'Hội Cóc Ngâm · An', 'Nhóm còn hai đứa, để chi nữa.', reply(['Còn tao với mày mà.', 'Đã xem.'], ['…', 'Đã xem.'])),
    say('duc_cuoi', 'gap_sau', 'Đức', 'Mày tìm ra thì tao cũng hết. Mày có nghĩ tới khúc đó không?'),
    // Đức phá: không tin nào nói ra nó muốn gì, đọc lại mới thấy
    say('duc_coi_giay', 'xong_loan', 'Đức', 'Phòng mày ẩm, giấy tờ mốc hết.\nĐưa tao giữ giùm xấp đó cho.', reply(['Thôi, để tao giữ.', 'Ừ. Tuỳ mày. Mốc thì đừng kêu.'], ['Để tao coi.', 'Tối tao ghé lấy. Có nấu mì.'])),
    say('duc_moi', 'dung_tro', 'Đức', 'Tao mới hỏi được: thằng Minh dọn tiệm trong đêm.\nMày dí nó đi, chậm là mất dấu.', reply(['Ai nói mày?', 'Người ta nói. Mày đi hay không?'], ['Để mai tao qua.', 'Mai nó đi rồi.'])),
    say('duc_nhau', 'dung_tro', 'Đức', 'Nhậu không? Sinh nhật mày tao chưa bù.\nSáng nay luôn, tao xin nghỉ rồi.', { ...reply(['Sáng nay tao kẹt.', 'Kẹt gì? Đi gặp ai?'], ['Để bữa khác.', 'Bữa khác của mày là bảy năm.']), expires: 'gap_sau' }),
    say('duc_mat_to', 'gap_sau', 'Đức', 'Đêm qua tao ngủ lại, có dọn giùm cái sọt rác.\nMấy tờ rách tao bỏ luôn nha.', reply(['Tờ nào?', 'Giấy rách thì tờ nào chẳng là tờ rách.'], ['…', 'Đã xem.'])),
    say('dang_nhap', 'xong_me', 'An', 'An đang nhập…'),
  ];
  write('story/khai.json', { ...old, beats: [...old.beats.filter(b => !b.id.startsWith('nhom_')), ...group] });

  // ───────── màn kết: đếm lại những gì người chơi đã làm mà tưởng là mình tự làm ─────────
  write('story/ket.json', { wait: 9, lines: [
    { text: 'Bạn đã đi {walked} mét theo đường chỉ xanh.', need: 'walked' }, { text: 'Không ai vẽ đường đó cho Khải. Chân nó nhớ.', need: 'walked' },
    { text: 'Bạn đã chọn {chosen} câu.' }, { text: '{swapped} câu, Khải nói ra câu khác.', need: 'swapped' }, { text: '{silent} lần, bạn để cho im lặng trả lời.', need: 'silent' },
    { text: 'Bạn đã thở giùm nó {breaths} lần.', need: 'breaths' },
    { text: 'Suốt mười hai năm, tối nào đứa này chưa nhắn “tới rồi” thì đứa kia chưa ngủ.' }, { text: 'Bữa nay, ai đang chờ bạn nhắn?' }, { text: 'Tới nhà nhớ nhắn.', last: true }] });
  // sáu kết: mục đầu trong "endings" đủ mốc thì là kết đó; chữ riêng của kết đứng trước lời đếm lại
  const ket = JSON.parse(fs.readFileSync(path.join(root, 'data/story/ket.json'), 'utf8'));
  // "film" là phim riêng chiếu sau khi truyện hết (scripts/dung_ket_khac.cjs); "instead" thì chiếu thay phim kia
  ket.endings = [
    { id: 'do_duc', needs: ['do_duc'], film: 'ket_do_duc' }, { id: 'con_gian', needs: ['dot_anh'], film: 'ket_con_gian' },
    { id: 've_mot_minh', needs: ['di_trong_gian', 'gat_an'], film: 'ket_ve_mot_minh', instead: 'ket_nghia_trang' },
    { id: 've_mot_minh', needs: ['di_trong_gian', 'gat_an'], film: 'ket_kho_mot_minh', instead: 'ket_doi_mat' },
    { id: 'cho_phai_toi', needs: ['doi_duc', 'giu_anh'], film: 'ket_cho_phai_toi' }, { id: 'mot_buoc', needs: ['coi_vi'], film: 'ket_mot_buoc' },
  ];
  // lời đếm lại: câu về chuyện tới nhà chỉ còn đúng ở mấy kết có người đợi
  const counted = ket.lines;
  counted.forEach(l => { if (/mười hai năm|ai đang chờ|Tới nhà nhớ nhắn/.test(l.text)) l.ket = 'toi_nha mot_buoc cho_phai_toi'; });
  ket.lines = counted;
  write('story/ket.json', ket);
  return { hold, cam };
};

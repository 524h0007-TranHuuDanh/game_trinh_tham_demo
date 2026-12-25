// Cảnh mới theo docs/kich_ban_day_du.md: bên kia cầu, một mình, Đức gỡ giấy, gỡ Vy, An nói.
// viet_chuong.cjs gọi file này. Cảnh tự tới khi Khải về phòng: danh sách "visits" trong viet_ho_so.cjs.
module.exports = (talk, line, { desk, say }) => {
  /** Câu kèm mốc: nói tới đó thì truyện nhớ. */
  const m = (mark, text) => ({ ...line(text), mark });
  const timed = (limit, choices, ...silence) => ({ ...line(choices), limit, silence: silence.map(s => (s.text !== undefined ? s : line(s))) });

  // tiệc tàn mà chưa ai muốn về: ngồi bao lâu cũng được, khơi chuyện gì cũng được, không câu nào tính điểm
  talk('ngoi_lai', 'ngoi_lai',
    'Tiệc tàn mà chưa đứa nào chịu về. Hai đứa theo lên phòng, ngồi bệt dưới sàn với mấy lon còn lại.',
    'An: Ngồi chút nữa. Mai đằng nào tao cũng mở tiệm trễ.',
    desk({ patience: 14,
      topics: [
        ['truong', 'trường, lớp, hồi đó, đi học, cấp ba', {}, 'An: Ba thằng đứng phạt ngoài hành lang nhiều hơn ngồi trong lớp.', 'Đức: Tại mày. Tao toàn đứng ké.'],
        ['chu_nhiem', 'chủ nhiệm, cô giáo, thầy, cô Hồng', {}, 'An: Bả kêu tên tao trước khi bả biết ai làm. Mà lần nào cũng trúng.', 'Đức: Vì lần nào cũng là mày.'],
        ['ve_sinh', 'nhà vệ sinh, vệ sinh, cầu tiêu, trốn', {}, 'An: Cái nhà vệ sinh sau trường, tao khóa trong đó hai tiết.', 'Đức: Mày khóa tao trong đó. Mày đứng ngoài.', 'An: Ờ ha.'],
        ['kinh', 'kính, mắt kiếng, băng keo, gọng', {}, 'Đức: Cái gọng quấn băng keo tao đeo hai năm.', 'An: Tại thằng Khải ngồi trúng.', 'Đức: Nó đền tao bằng cuộn băng keo mới.'],
        ['nghe', 'nghề, làm gì, công việc, tiệm, sửa xe, viết báo, stream', {}, 'An: Tao sửa xe, nó viết bài giật gân, mày ngồi nói chuyện một mình kiếm tiền.', 'Đức: Trong ba đứa, chỉ có thằng sửa xe là làm việc có thiệt.'],
        ['go', 'ba tiếng gõ, gõ bàn, ám hiệu, luật cũ', {}, 'An: Gõ ba cái là “tao đang không ổn, đừng hỏi”. Luật lớp Bốn.', 'Đức: Sai. Là “đừng bỏ tao ở đây”.', 'An: Hồi nào?', 'Đức: Hồi tao đặt ra.'],
        ['linh', 'linh, người yêu, bồ cũ, con nhỏ', {}, 'An thôi nhai. Đức rót bia cho đầy ly của Khải dù ly còn nguyên.', say('Đức: Bữa nay sinh nhật. Nói chuyện khác.', 'LAC_DAU', 'KHO_CHIU')],
      ],
      gestures: [
        ['gap', 'Gắp đồ ăn cho An', { mood: 1 }, 'An: Trời, nay biết gắp cho người ta. Già thiệt rồi.'],
        ['rot', 'Rót cho Đức', { mood: 1 }, 'Đức lấy hai ngón gõ nhẹ lên mặt sàn, như cảm ơn ở quán. Rồi nó uống cạn.'],
        ['cung', 'Cụng lon', {}, 'Ba cái lon cụng nhau, một cái móp.', 'An: Dzô!'],
        ['go_ban', 'Gõ sàn ba cái', {}, 'An ngó xuống tay Khải, không hiểu.', 'Đức thì ngừng hẳn. Nó gõ lại hai cái, rồi chờ.', 'Khải không nhớ phải làm gì tiếp.'],
      ],
      vague: [['An: Hả? Say rồi hả mày?'], ['Đức: Câu đó tao không biết trả lời.']],
      guard: ['Đức: Thôi. Chuyện đó để bữa khác.'],
      again: ['An: Nãy nói rồi mà. Mày lãng tai hay muốn nghe lại?'],
      restless: ['An ngáp. Đức coi đồng hồ.'],
      tired: ['An: Thôi về. Mai còn mở tiệm.', 'Đức: Tới nhà nhớ nhắn.'] }));

  talk('thue_phong', 'thue_phong',
    'An bấm chuông, quăng cái ba lô vô. Chiều đó ba đứa qua cầu.',
    'Phòng trên gác, ngay đối diện Quán Mưa: hai tấm chiếu, cái quạt nấc hai kêu lạch cạch, cửa sổ còn song sắt.',
    'An: Đây. Ba đêm, hai trăm rưỡi một đêm, chủ nhà tin người.',
    'Đức: Mày đóng tiệm ba bữa để đi ngủ chiếu?',
    'An: Để thằng này khỏi nằm trong cái phòng tối của nó ba bữa. Chiếu thì chiếu.',
    'Đức đứng ở cửa sổ, nhìn xuống quán. Nó kéo rèm lại.',
    'An: Luật. Chín giờ trở đi cấm nhắc chữ L. Đứa nào nhắc trả tiền ốc.',
    'Đức: Vậy thằng Khải trả tới Tết.',
    [['“Chơi.”', 'An: Nói là phải giữ nghe con.'], ['“Tao không hứa.”', 'An: Biết mà. Nên tao đem theo tiền ít thôi.'],
      ['“Mới sáu giờ. Hỏi tiếp đi.”', 'An quăng cái gối vô mặt nó. Đức cười, lần đầu trong ngày.']],
    'Khải cầm tiền của cả đám đi chợ đêm.',
    [['Mua ốc len xào dừa', m('quy_an', 'An: Trời đất, mày còn nhớ.')], ['Mua mì gói trứng', m('quy_duc', 'Đức: …Mày nhớ tao ăn cái này hả.')],
      ['Mua hai ổ bánh mì', 'Trả tiền xong mới thấy tay mình cầm hai ổ.', 'An nhìn hai ổ, rồi nhìn Khải, rồi không nói gì.']],
    'Trải báo lên chiếu. An lột ốc bằng tăm, lột xong con nào đẩy qua con đó.',
    'An: Hồi nhỏ thằng Đức ăn ốc bị mắc cái mày, khóc.',
    'Đức: Tao khóc vì mày cười.',
    'An: Ờ thì tao cười. Giờ tao lột giùm rồi nè.',
    'Ngoài cửa sổ, đèn Quán Mưa bật. Không ai nhắc chữ nào.');

  talk('hat', 'hat',
    'Tối sau, ba đứa vô phòng karaoke số 3. Đèn tím xanh, sofa lòi mút, ba cái trống lắc.',
    'An: Vô đây là khỏi điều tra. Đứa nào mở sổ tao nhúng sổ vô bia.',
    'Đức: Tao không hát.',
    'An: Mày lắc trống. Không hát không lắc thì mày trả tiền.',
    'An chiếm mic, gào sai từ câu đầu. Khải cười tới mức phải cúi xuống ghế. An thấy, gào to hơn nữa.',
    [['Chọn bài nhậu', 'Cả ba khoác vai gào. Đức lắc trống đúng nhịp, lần đầu trong đời.', 'An: DZÔ!'],
      ['Chọn bài thiếu nhi', 'Khải hát giọng con nít. An bò ra sofa.', 'Đức: Mày làm con ruột của má An được rồi đó.'],
      ['Chọn bài cũ hồi lớp Chín', 'An: Bài này tao hát cho.', 'Nó hát đàng hoàng, đúng nhịp, giọng trầm xuống. Tới đoạn hai thì nhắm mắt.', m('nghe_bai_cu', 'Đức với tay tắt máy, ngay câu “chờ em ngoài cổng”.'), 'Đức: Dở quá. Đổi bài.', 'An: …Ờ. Dở thiệt.']],
    'Gần nửa đêm, ba đứa đứng chen trong tiệm chụp hình lấy liền. An le lưỡi, Đức đeo kính lệch, Khải giơ hai ngón sau đầu thằng Đức.',
    'An: Mày cười được vậy là tao lời rồi. Vụ kia mai tính, nghe.',
    'Khải: Ừ. Mai.',
    'Đức: Hay là khỏi tính luôn.',
    'Không ai trả lời. An tưởng nó giỡn.');

  talk('dem_nam', 'dem_nam',
    'Phòng thuê, hai giờ sáng. An ngáy, một tay vắt ngang trán. Ngoài ban công, điếu thuốc của Đức đỏ lên tắt xuống. Cái ví của An rớt cạnh gối.',
    [['Ra ban công với Đức', 'Đức: Chưa ngủ hả.', 'Đức: Tao coi mày hát. Bảy năm rồi mới thấy mày hát.', 'Đức: Vậy là được rồi Khải. Đừng đào nữa. Mai tao xin sếp thêm ba ngày, mình đi biển.',
      [['“Đi biển đi. Xong vụ rồi đi.”', 'Đức: Xong vụ.', 'Nó nhắc lại, như nếm.', 'Đức: Ừ.'], ['“Mày sợ cái gì?”', 'Đức gạt tàn vô chậu cây.', 'Đức: Sợ mày ốm thêm.'],
        ['Ngồi xuống cạnh nó, không nói', 'Lát sau Đức nghiêng vai dựa qua.', m('quy_duc', 'Đức: Hồi đó mày đứng dậy năm lần. Tao đếm đủ. Cái gì tao cũng đếm.')]]],
    ['Nhặt cái ví lên', m('coi_vi', 'Bằng lái, tờ hai chục cũ, và một tấm hình nhỏ cắt từ ảnh chụp lớp. Linh, cột nơ trắng.'), 'Lật lại, chữ An, nguệch ngoạc: “Không đưa. Nó thích thằng Khải.”',
      [['Cất lại y chỗ cũ', 'Khải nhét ví về đúng chỗ, khóa kéo quay đúng phía.'], ['Cầm luôn tấm hình', m('lay_hinh', 'Sáng ra An lục tung cả phòng, cáu vô cớ, không nói mình kiếm cái gì.')],
        ['Lay An dậy hỏi', 'An giật mình, thấy tấm hình, ngồi thinh rất lâu.', 'An: Ngủ đi.', 'An: …Tao nói ngủ đi.']]],
    ['Nằm yên coi trần nhà', 'Khải lẩm bẩm: “Tới rồi.”', 'Ở ban công, Đức quay phắt lại.']]);

  talk('an_di', 'an_di',
    'Sáng, ba cái điện thoại reo gần như cùng lúc.',
    'An: Dạ… Má con sao? …Nằm viện hồi nào? …Dạ con về.',
    'Đức: Sếp tao. Bốn ngày không nộp bài.',
    'Điện thoại Khải: “Chủ nhà: Tiền phòng hai tháng rồi nghe con.”',
    'Đức: Đó. Má mày nằm viện, tao sắp mất việc, nó sắp bị đuổi. Vì cái gì? Vì một người chết bảy năm rồi.',
    'An: Ăn nói cho đàng hoàng.',
    'Đức: Tao nói đàng hoàng rồi đó. Về đi An. Má mày quan trọng hơn chuyện ma.',
    'An quay qua Khải. Nó đợi.',
    timed(8, [['“Về với má đi. Tao lo được.”', 'An: Lo được cái gì. …Thôi được. Tối nhắn tao. Về tới phải nhắn.'],
      ['“Một bữa nữa thôi.” ⇒ Mày muốn đi thì đi, tao có kéo mày theo đâu.', 'An đứng hình.', m('di_trong_gian', 'An: Ờ. Không kéo.')],
      ['Dúi cho An tiền phòng còn lại', m('quy_an', 'An: Mày còn nợ tiền nhà mà đưa tao?'), 'Nó cầm, rồi để lại một nửa trên chiếu.']],
      m('di_trong_gian', 'An: Ờ. Im tức là hiểu rồi.')),
    'An: Tao kéo mày qua đây cho mày quên. Mày thì nhờ tao qua đây để nhớ.',
    'Đức đi sau. Tới cầu thang nó dừng.',
    'Đức: Mày cũng về đi. Tao chở.',
    'Khải: Mày về trước.',
    'Đức: …Tới nhà nhớ nhắn.',
    'Nó nói xong, mặt trắng ra, đi luôn. Cửa đóng. Lần đầu từ tối sinh nhật, Khải ở một mình.');

  talk('no_trang', 'no_trang',
    'Đêm, mưa bụi. Bên kia đường trước Quán Mưa, một cô gái cột nơ trắng đứng chờ đèn. Người đi ngang không né cô.',
    'Khải đi theo. Đứng lại lâu thì cô quay lại chờ.',
    'Cô gái: Bạn đi theo tui chi?',
    [['“Coi bạn về tới nhà chưa.”', 'Cô đứng rất lâu.', 'Cô gái: Câu đó của tui mà.'], ['“Linh?”', 'Cô gái: Bạn còn nhớ tên.'], ['“Tôi lộn người.”', 'Cô gái: Ừ. Bạn hay lộn.']],
    'Cột đèn sơn tróc đúng tầm vai. Đứng đây thấy trọn cái quầy.',
    'Cô gái: Đứng đây mỏi chân không?',
    'Khải đã dựa vai vô đúng chỗ tróc sơn.',
    'Xe cà phê đã đậy bạt.',
    'Cô gái: Ảnh giữ cái bảng tên. Bạn hỏi ảnh đi. Hỏi cho đàng hoàng.',
    'Đầu hẻm dãy trọ.',
    'Cô gái: Bạn ăn cơm chưa?',
    [['“Ai gọi quán lúc mười một giờ đêm?”', 'Cô gái: Người đó biết giờ tui về. Biết hơn mẹ tui.'], ['“Sao bữa đó xin ngủ nhờ?”', 'Cô gái: Bữa đó tui đứng ngoài hành lang hoài, không dám mở cửa phòng mình.'],
      ['“Ai làm bạn ra vậy?”', 'Cô nhìn Khải rất lâu.', 'Cô gái: Bạn muốn nghe thiệt hông?', 'Đèn đổi xanh.', 'Cô gái: Chừng nào muốn thiệt thì hỏi.'],
      ['Đưa máy lên chụp', 'Trong ảnh chỉ có vỉa hè ướt.']],
    'Cô đi vô hẻm. Khải quẹo theo: hẻm trống. Chỉ còn mùi sữa.');

  talk('an_ve', 'an_ve',
    'Ba giờ sáng, điện thoại rung.',
    'An: Má tao đỡ rồi.',
    'An: Tao lục thùng đồ Tết năm đó kiếm cái thẻ bảo hiểm cho bả. Có cái điện thoại cũ của tao.',
    'Ảnh chụp: “Linh · 16/3/2019: An, chừng nào về coi chừng thằng Khải giùm tui. Tui coi không nổi nữa.”',
    'An: Tao đọc lúc đang bốc hàng. Tao tưởng hai đứa mày giận nhau.',
    'An: Mày đúng. Nó không có tự đi.',
    '!di_trong_gian An: Tao xin lỗi vụ bỏ về.',
    '?di_trong_gian An: Gửi vậy thôi.',
    [['“Mày qua đi.”', 'An: Sáng tao qua.'], ['“Cảm ơn mày.”', 'An: Khỏi. Trả nợ.'], ['“Mày đọc trễ bảy năm.”', 'Đang nhập… Đang nhập…', m('gat_an', 'An: Ừ.')]]);

  talk('gia_ngu', 'gia_ngu',
    'Mấy đêm liền Đức ghé “coi mày sống không”, nấu mì, ngủ lại sofa.',
    'Đức: Tao coi giùm xấp giấy cho. Phòng mày ẩm, mốc hết.',
    'Đêm đó Khải để mấy tờ trên bảng y nguyên rồi đi nằm.',
    [['Chụp cái bảng trước khi ngủ', 'Sáng ra so ảnh: thiếu một tờ. Tờ đó nằm dưới đáy sọt rác, xé đôi. Ảnh không cho biết ai.'],
      ['Ghim một tờ giấy giả', m('biet_co_nguoi', 'Sáng ra, đúng tờ giả đó biến mất. Người lấy tin là thật.')],
      ['Giả ngủ', 'Ba giờ. Chiếc ghế kêu. Một bàn tay gỡ đinh ghim, gỡ rất khéo, không để rách lỗ.',
        [['Bật đèn', m('bat_duoc_duc', 'Đức: Tao… dọn giùm mày.'), [['“Để đó.”', 'Nó để đó. Tay còn run.'], ['“Mày lấy bao nhiêu lần rồi?”', 'Đức: Đủ để mày còn ngủ được.']]],
          ['Nằm im', 'Đức đứng nhìn Khải ngủ rất lâu. Nó kéo mền lên cho bạn. Rồi mới cầm tờ giấy đi.', m('biet_co_nguoi', 'Đức: Ngủ đi. Ngủ như hồi đó đi.')]]]]);

  talk('go_vy', 'go_vy',
    'Vy hẹn ở ghế đá trước phòng giao dịch. Cô mở ví, đẩy ra một cái cùi vé.',
    'Vy: Tui giữ nó bảy năm. Để coi hoài cho biết mình tệ cỡ nào.',
    'Vé phim suất mười giờ mười lăm đêm, ngày 7/6.',
    [['“Bà không có lỗi.”', m('vy_tin', 'Vy khóc. Khóc xong cô nói: “Còn gì nhớ ra tui nhắn ông.”')], ['“Phải chi bữa đó bà ừ.”', m('vy_chan', 'Vy đứng dậy. Tin nhắn sau đó không gửi đi được nữa.')]]);

  talk('an_noi', 'an_noi',
    'Đêm, trên nóc tiệm sửa xe.',
    'An: Tối đó mày ở đâu?',
    'Khải không trả lời. An cũng không đợi.',
    'An: Mày coi cái hình rồi.',
    'An: Lớp Chín. Nó đứng ngoài cổng chờ, tao tưởng chờ ai, định ra chở. Mày ra. Mặt nó sáng lên.',
    'An: Tao lùi. Lùi cái một, khỏi ai biết.',
    'An: Tao lùi để mày giữ. Giữ cho đàng hoàng. Chớ không phải để…',
    [['“Xin lỗi.”', 'An: Xin lỗi tao làm gì. Tao có mất cái gì đâu. Tao đâu có được cái gì.'], ['“Sao giờ mới nói?”', 'An: Hồi nào nói được? Lúc nó quen mày, lúc nó bỏ mày, hay lúc nó nằm dưới đất?'],
      ['Ngồi cạnh, không nói', 'Hai đứa ngồi tới khi trời trắng. An đưa bịch cóc ngâm.', 'An: Ăn đi. Má tao gửi.']]);
};

// Những chỗ hỏi tự do trong các cuộc nói chuyện: người chơi tự gõ câu hỏi, làm một cử chỉ, hay đưa một mẩu giấy.
// viet_chuong.cjs gọi: desks(line).<ai>. Mỗi chuyện: [mã, 'khoá, khoá, a+b', { trust, mood, guard, of, need }, ...lời]. Khoá dài thì thắng khoá ngắn.
// Quy tắc: câu trả lời là chuyện người đó biết và cách họ giấu; không câu nào nói thay người chơi. Lộ gì cũng phải khớp với giấy tờ ở viet_ho_so.cjs.
module.exports = line => {
  const lines = list => list.map(line);
  /** Câu có kèm cử chỉ, nét mặt của người nói và của mấy đứa đứng cạnh. */
  const say = (text, act = '', feel = '', crew) => ({ ...line(text), ...(act ? { act } : {}), ...(feel ? { feel } : {}), ...(crew ? { crew } : {}) });
  const desk = ({ patience = 6, topics, gestures = [], vague, guard, again, restless = [], tired }) => ({ ask: {
    patience,
    topics: topics.map(([id, words, o, ...then]) => ({ id, words: words.split(',').map(w => w.trim()).filter(Boolean), ...o, ...(o.guard ? { guard: lines(o.guard) } : {}), lines: lines(then) })),
    gestures: gestures.map(([id, text, o, ...then]) => ({ id, text, ...o, lines: lines(then) })),
    vague: vague.map(lines), guard: lines(guard), again: lines(again), restless: lines(restless), tired: lines(tired) } });

  return { say, desk,
    vy: desk({ patience: 7,
      topics: [
        ['banh_mi', 'bánh mì, hai ổ, ổ bánh, ghế đá, mua dư, để lại', { mood: 1 }, say('Vy: Nó hay mua dư một ổ, nói lỡ tay. Lỡ tay nguyên năm lớp Mười hai.', '', 'BUON'), 'Vy: Hồi đó nhà tui kẹt lắm. Tui biết là nó không có lỡ tay.', 'Vy: Giờ tui mua dư lại. Kỳ ha.', say('An gãi đầu, ngó xuống đất.', '', '', { An: { act: 'GAI_DAU', feel: 'XAU_HO' } })],
        ['bai_dang', 'bài đăng, bài viết, tin đồn, trên mạng, đồn, người ta nói, mấy bài', { mood: 1 }, 'Vy: Bài nào cũng có một chi tiết đúng, đúng tới mức người ta nghĩ phần còn lại chắc cũng đúng.', { ...say('Vy: Tui không chửi nó câu nào.', 'LAC_DAU'), doubt: { mood: 1, mark: 'vy_doi_cho', lines: lines(['Khải: Không chửi. Vậy có làm gì khác không?', say('Vy cúi xuống vuốt cái quai túi, vuốt hoài một chỗ.', 'NAM_QUAI_TUI', 'XAU_HO'), 'Vy: …Tui đổi chỗ ngồi.', 'Vy: Đổi giữa giờ. Kéo ghế nghe rột một cái, cả lớp quay lại.']) } }],
        ['theo_doi', 'theo dõi, đi theo, bám theo, rình, có người theo, theo nó, theo linh', { mood: 1 }, say('Vy: Nó nói ngoái lại thì không thấy ai. Không thấy ai mới sợ.', '', 'SUY_TU'), 'Vy: Nó nói người đó không bao giờ lại gần. Đứng xa xa, đội nón, y như người chờ xe.', say('Vy: Có đợt nó nghi anh pha chế. Có đợt nghi ông sửa quạt.', '', 'SUY_TU')],
        ['minh', 'minh, bạn trai, người yêu, tiệm điện, bồ', {}, 'Vy: Ông Minh hả. Tốt. Tốt kiểu cái dù, trời nắng mới thấy đem theo.', 'Vy: Mà Linh không sợ ổng. Nhắc tới ổng nó còn cười được.'],
        ['phong', 'phòng trọ, ngủ nhờ, chỗ ở, nhà trọ, phòng nó, phòng linh, ở đâu', { trust: 1, guard: ['Vy: Hỏi chỗ nó ở chi? Nó dặn tui đừng chỉ ai.', say('Cô ôm cái túi sát hơn một chút.', 'NAM_QUAI_TUI', 'NGHI_NGO')] }, 'Vy: Nó dặn tui đừng chỉ ai. Tui có chỉ ai đâu.', 'Vy: Vậy mà có người biết. Nó dọn tới bữa trước, bữa sau có người biết.'],
        ['me_linh', 'cô hạnh, mẹ linh, mẹ nó, gia đình', {}, 'Vy: Bảy năm tui đi đường vòng, khỏi ngang cái cổng xanh đó.', say('Vy: Cổ mà cười với tui một cái là tui đứng khóc giữa đường.', '', 'NUOT_NUOC_MAT')],
        ['duc', 'đức, ai viết, viết văn, viết hay', { }, 'Vy: Muốn biết bài vở thì lên khoa Văn hỏi thầy Quân. Ổng chấm bài Linh, hay kêu nó lên phòng.', say('Vy: Kêu lên làm gì thì nó không kể.', '', 'NGHI_NGO')],
        ['khai', 'nhớ tui, nhớ tôi, quen tui, quen tôi, biết khải, khải, hồi đó tui, hồi đó tôi', {}, say('Vy nhìn Khải lâu hơn một chút.', '', 'NGHI_NGO'), 'Vy: Ông thì tui nhớ chớ. Ông làm nó khóc gần hết mùa hè.', 'Khải: Cổ bỏ tui mà.', say('An: Cái đó tao làm chứng.', 'CHI_TAY')],
        ['tu_lam', 'tự tử, tự làm, tự đi, đám tang, mất, chết, tin không', {}, 'Vy: Hồi đó tui cũng không tin. Được chừng một tuần.', say('Vy: Rồi tui thấy tin thì dễ sống hơn.', '', 'BUON')],
        ['so_dien_thoai', 'số điện thoại, đổi số, số lạ, tin nhắn, nhắn tin, sim', {}, 'Vy: Nó đổi số hoài. Tui lưu Linh 1, Linh 2, Linh 3. Tới Linh 5 tui làm biếng, thôi khỏi lưu.', say('Vy: Tui còn chọc nó trốn nợ.', '', 'CUOI_GUONG')],
        ['lam_them', 'làm thêm, quán mưa, đi làm, quán, cô loan', {}, 'Vy: Bưng nước ở Quán Mưa. Tháng Ba thì nghỉ ngang. Nó nói bị cho nghỉ, mà nói như người vừa được tha.'],
        ['linh', 'linh, tính tình, ra sao, thế nào, hiền', {}, 'Vy: Nó nói nhỏ. Đi học về là nhắn, tới nhà là nhắn. Hồi đó tui tưởng con nhỏ này kỹ tính.', 'Vy: Sau này nó hết nhắn cho ai hết.'],
        ['anh_chup', 'chụp lén, chụp hình, mấy tấm ảnh', { of: ['theo_vy'], mood: 1 }, say('Vy: Đưa đây coi. Trời ơi. Chụp xấu òm.', 'CAM_MOT_TAY_XEM', 'KHO_CHIU'), 'Vy: Xoá. Xoá. Xoá.', say('Vy: …Tấm này khoan. Gửi cho tui.', 'CAM_MOT_TAY_XEM', 'HOAI_NIEM')],
        ['giay', '', { of: ['so_linh', 'tin_minh', 'minh'] }, say('Vy đọc. Đọc lại từ đầu. Trả bằng hai tay.', 'CAM_MOT_TAY_XEM', 'BUON'), 'Vy: Chữ nó ngả về bên trái. Lúc nào cũng như đang né ai.'],
      ],
      gestures: [
        ['xin_loi', 'Xin lỗi cho đàng hoàng', { mood: 1 }, 'Khải: Xin lỗi. Tụi tui không biết hỏi sao cho phải.', say('Vy: Biết nói vậy từ đầu có phải đỡ tốn tiền điện thoại không.', '', 'MIM_CUOI')],
        ['im_lang', 'Im lặng, đợi cô nói tiếp', { mood: 1 }, say('Vy: Có một tối nó đứng trước cửa phòng tui, không gõ.', '', 'SUY_TU'), say('Vy: Tui biết, tại dưới khe cửa có hai bàn chân. Tui nằm im.', '', 'NUOT_NUOC_MAT')],
        ['cuoi', 'Chỉ qua thằng An, đổ hết cho nó', {}, say('An: Ê!', 'NE_NGUOI', 'NGAC_NHIEN'), say('Vy: Khỏi. Nhìn là biết ai bày đầu.', '', 'CUOI_KHAY')],
      ],
      vague: [[say('Vy: Ý ông là sao?', 'NHUN_VAI')], [say('Vy: Hỏi lại coi. Hỏi như người ta hỏi nhau đó.', '', 'KHO_CHIU'), 'An: Nó hỏi dở từ hồi lớp Bốn rồi.'], [say('Vy nhìn Đức. Đức nhún vai.', '', '', { 'Đức': { act: 'NHUN_VAI' } })]],
      guard: ['Vy: Câu đó để sau đi. Tui chưa biết mấy ông muốn gì.'], again: ['Vy: Cái đó tui trả lời rồi mà.'],
      restless: [say('Vy coi giờ, rồi nhìn lên trời. Mây kéo tới bên kia cầu.', 'CAM_MOT_TAY_XEM')], tired: [say('Vy: Thôi, hỏi nữa là tui khóc thiệt á. Nghe cái này nè.', '', 'NUOT_NUOC_MAT')] }),

    loan: desk({ patience: 5,
      topics: [
        ['khach', 'bàn bảy, cậu đó, khách quen, thằng đó, người đó, gầy, đội nón, mặt mũi, uống gì', { mood: 1 }, 'Cô Loan: Tui nhớ ly chớ không nhớ mặt. Sữa gấp đôi người ta.', 'Cô Loan: Trả tiền tờ nào cũng vuốt thẳng, xếp cùng một chiều.'],
        ['dien_thoai', 'điện thoại, gọi tới, cuộc gọi, ai gọi, số máy, giọng', { mood: 1 }, 'Cô Loan: Hỏi con Linh về chưa. Tui nói về rồi. Nó cám ơn tui.', 'Cô Loan: Bữa nào con Linh ra trễ mười phút, đúng mười phút sau là chuông reo.'],
        ['linh', 'linh, siêng, làm việc, tính tình', {}, 'Cô Loan: Bàn nào nó cũng lau, trừ bàn bảy. Bàn bảy nó nhờ con Thảo.'],
        ['nghi_viec', 'nghỉ việc, cho nghỉ, đuổi, tháng ba, đồng phục', {}, { ...line('Cô Loan: Tui cho nó nghỉ mà nó cám ơn tui.'), doubt: { mark: 'loan_so', lines: lines(['Khải: Sao người bị đuổi lại cám ơn?', 'Cô Loan: Chắc nó mừng.', 'Cô Loan: Nghỉ thì khỏi phải tới đúng giờ, đúng chỗ nữa. Lúc đó tui đâu có nghĩ ra.']) } }],
        ['hau', 'hậu, pha chế, ai thích, thương', {}, 'Cô Loan: Thằng Hậu hiền. Tan ca hay ngó theo con Linh tới hết con dốc.', 'An: Ngó thôi hả cô?', 'Cô Loan: Tui đứng trong quầy, tui thấy tới đâu nói tới đó.'],
        ['tam_hinh', 'tấm hình, tấm ảnh, bức ảnh, trên tường', {}, 'Cô Loan: Hồi đó treo tấm hình chụp cả quán. Con Linh xin gỡ. Tui hỏi sao, nó nói hình xấu.', 'Cô Loan: Con nhỏ đó chụp có xấu bao giờ.'],
      ],
      gestures: [
        ['up_ly', 'Phụ cô úp mấy cái ly', { mood: 1 }, 'Khải úp từng cái, miệng ly quay vô trong, cách nhau một ngón tay.', 'Cô Loan: Úp khéo ha. Làm quán rồi hả?', 'Khải: Dạ chưa.'],
        ['im_lang', 'Im lặng, đợi', {}, 'Cô Loan: Ngồi im dữ ha.'],
      ],
      vague: [['Cô Loan: Nói lớn lên. Tui lãng tai bên này.'], ['Cô Loan: Cái đó tui không có ghi.']], guard: ['Cô Loan: Chuyện của khách, tui không nói.'], again: ['Cô Loan: Nói rồi. Tui già chớ tui không lẫn.'],
      restless: ['Có khách vô. Bà ngó ra cửa.'], tired: ['Cô Loan: Thôi, tui còn bán.'] }),

    minh: desk({ patience: 5,
      topics: [
        ['cong_ca_phe', 'cà phê, người lạ, ai tìm, ai hỏi, người đó, ai tới', { trust: 1, guard: ['Minh: Người ta tìm tao làm gì thì kệ tao.'] }, 'Minh: Có một thằng mời tao cà phê, hỏi thăm cổ. Đội nón, đeo khẩu trang, ngồi quay lưng ra đèn.', 'Minh: Về tới nhà tao mới thấy lạ. Tao kể hết trơn rồi, mà nó chưa nói nó là ai.'],
        ['tin_nhan', 'tin nhắn, nhắn gì, số lạ, đe dọa, dọa, ai nhắn', { mood: 1 }, 'Minh: Không có câu nào chửi. Toàn hỏi thăm.', 'Minh: Mày thử được hỏi thăm lúc hai giờ sáng coi. Hỏi đúng cái áo mày đang mặc.'],
        ['chia_tay', 'chia tay, bỏ nhau, mệt, hết yêu', { mood: 1 }, 'Minh: Cổ kêu tao đi đi, đi lẹ lên. Tao tưởng cổ hết thương.', 'Minh: Bán được chừng trăm cái quạt tao mới nghĩ ra. Hay là cổ lo.'],
        ['toi_do', 'tối đó, đêm đó, 7/6, tháng sáu, ở đâu, đi đâu', {}, 'Minh: Tao treo trên tường kìa, tự coi. Treo từ hồi bị hỏi lần đầu, để khỏi phải nói.'],
        ['ao_mua', 'áo mưa, trời mưa, làm quen', {}, 'Minh: Trời mưa, cổ đứng dưới mái hiên mà không chịu gọi ai. Tao đưa cái áo mưa hàng tặng.', 'Minh: Cổ nhìn ra đường trước rồi mới dám cầm.'],
        ['linh', 'linh, tính tình, sợ', {}, 'Minh: Đi với tao mà cổ toàn chọn cái bàn quay mặt ra cửa.'],
      ],
      gestures: [
        ['mua_quat', 'Hỏi mua một cái quạt', { mood: 1 }, 'Minh: Mua thiệt hả?', 'Minh: Loại này nấc số hai hay kêu lạch cạch đó. Nói trước.', 'Khải: Vậy cũng được.'],
        ['xin_loi', 'Nói xin lỗi', { mood: 1 }, 'Minh: Mày xin lỗi chuyện gì?', 'Khải: Phá buổi bán của anh.'],
      ],
      vague: [['Minh: Hỏi vậy ai mà trả lời.'], ['Minh nhìn An. An cũng không hiểu.']], guard: ['Minh: Bỏ đi.'], again: ['Minh: Hỏi rồi. Tao đâu có đổi lời.'],
      restless: ['Minh với tay kéo cửa xuống thêm một nấc.'], tired: ['Minh: Đủ rồi. Tao còn phải ngủ.'] }),

    hau: desk({ patience: 6,
      topics: [
        ['di_theo', 'đi theo, theo dõi, đưa về, đầu hẻm, đi sau, theo cổ, theo linh', { trust: 1, guard: ['Hậu: Ai nói tui đi theo? Tui… đi cùng đường.', 'Ca sữa trên tay anh nghiêng qua một bên.'] }, 'Hậu: Có một bữa. Tui lo. Tui đi sau một khúc.', 'Hậu: Tới đầu hẻm thì có người đứng đó trước rồi. Thấy tui, người đó gật đầu chào.', 'Hậu: Chào như người nhà.'],
        ['nguoi_do', 'người đó, ai đứng, mặt, gầy, đội nón, ra sao, cao', { trust: 1, guard: ['Hậu: Người nào?'] }, 'Hậu: Tối thui, đội nón. Cao cỡ…', 'Hậu ngó quanh kiếm người so. Mắt anh đi ngang An, đi ngang Khải, dừng một chút, rồi thôi.', 'Hậu: Cỡ người ta.'],
        ['tin_nhan', 'tin nhắn, điện thoại, hai tiếng, chuông, ai nhắn', {}, 'Hậu: Tiếng đầu là chữ. Tiếng sau tui liếc thấy có hai dấu chấm.', 'Hậu: Ai đời nhắn hai dấu chấm. Vậy mà cổ đọc cái đó lâu hơn cái trên.'],
        ['tien', 'hai triệu, tiền, mượn, trả nợ, tháng bảy', { mood: 1 }, 'Hậu: Tui nói khỏi viết giấy. Cổ đòi viết. Cổ nói phải có cái hẹn thì mới có chuyện để làm.'],
        ['thuong', 'thương, thích, yêu, để ý', { mood: 1 }, 'Hậu: Có. Rồi sao. Thương đâu có tội.', 'Hậu: …Tội là tui thấy mà tui không hỏi.'],
        ['toi_do', 'tối đó, 7/6, đêm đó, đứng ca, ở đâu, mua đá', {}, { ...line('Hậu: Tui đứng ca. Tui nói rồi.'), doubt: { mood: -1, mark: 'hau_ngat', lines: lines(['Khải: Đứng tới mấy giờ?', 'Hậu: Tới… hết ca.', 'Cái khăn trên tay anh lau hoài một chỗ đã sạch.']) } }],
        ['linh', 'linh, tính tình, bảng tên', {}, 'Hậu: Cổ gỡ bảng tên bỏ lại trên quầy. Cổ nói bữa nay khỏi ai biết cổ tên gì, sướng.'],
      ],
      gestures: [
        ['mua_ly', 'Mua một ly cà phê', { mood: 1 }, 'Hậu: Uống sao?', 'Khải: Nhiều sữa.', 'Hậu múc sữa, tới muỗng thứ ba thì chậm lại, ngước lên.'],
        ['lui_lai', 'Kéo An lùi ra sau', { mood: 1 }, 'An: Ê, tao có làm gì đâu.', 'Hậu thở ra. Cái vai anh xuống được một chút.'],
        ['im_lang', 'Im lặng, đợi', {}, 'Hậu: Đừng có im kiểu đó. Cổ cũng hay im kiểu đó.'],
      ],
      vague: [['Hậu: Dạ?'], ['Hậu lau xe. Hình như anh không nghe.']], guard: ['Hậu: Tui không biết.'], again: ['Hậu: Tui nói rồi mà. Nói nữa cũng vậy.'],
      restless: ['Hậu ngó cái chai nước rửa ly, ngó lại, rồi ngó cái chai.'], tired: ['Hậu: Tui còn bán. Mấy anh đi giùm.'] }),

    thao: desk({ patience: 5,
      topics: [
        ['so_ai', 'sợ ai, ai vậy, người đó, tên gì, là ai, sợ', { mood: 1 }, 'Thảo: Nó không chịu nói tên. Nó nói nói ra thì người ta khổ.', 'Thảo: Sợ muốn chết mà còn lo cho cái người mình sợ.'],
        ['ban_bay', 'bàn bảy, khách quen, đổi ca, ngồi đâu', {}, 'Thảo: Nó đổi ca, tuần sau người đó cũng đổi giờ uống cà phê.', 'Thảo: Tui nói chắc trùng hợp. Nó nhìn tui như nhìn con nít.'],
        ['tam_anh', 'tấm ảnh, bức ảnh, hình, cây cột, băng keo', { mood: 1 }, 'Thảo: Bữa đó cả quán chụp chơi. Rửa ra, nó nhìn đúng một góc, rồi xin gỡ.', 'Thảo: Tui nhìn hoài có thấy gì đâu. Anh nhìn giùm tui coi.'],
        ['bao_ai', 'công an, trình báo, nói với ai, đơn', {}, 'Thảo: Nó viết đơn rồi, viết mấy lần. Chỗ quan trọng nhất nó để trống.', 'Thảo: Ai mà nhận cái đơn không có tên.'],
        ['bua_do', 'bữa đó, hôm đó, 7/6, tối cuối, lần cuối, về quê', {}, 'Thảo: Sáng tui đi. Nó ra tận bến xe đưa tui bịch bánh mì, hai ổ.', 'Thảo: Nó nói: tới nhà nhớ nhắn. Rồi nó tự bụm miệng, như lỡ nói câu gì ghê lắm.'],
        ['hau', 'hậu, pha chế', {}, 'Thảo: Anh Hậu thì thương nó thiệt. Mà ảnh nhát lắm.'],
      ],
      gestures: [
        ['lui_ra', 'Ngồi xuống cho ngang tầm chị', { mood: 1 }, 'Khải ngồi xổm xuống. Đứa nhỏ hết núp sau lưng mẹ.'],
        ['cho_sua', 'Mua cho đứa nhỏ hộp sữa', { mood: 1 }, 'Đứa nhỏ cầm hộp sữa bằng hai tay, nói cảm ơn mà không ra tiếng.', 'Thảo: Nó tên Linh.', 'Chị nói rồi quay mặt đi chỗ khác.'],
      ],
      vague: [['Thảo: Anh nói gì tui không hiểu.'], ['Loa bến xe kêu tên một chuyến. Chị không nghe rõ.']], guard: ['Thảo: Cái đó tui không dám nói.'], again: ['Thảo: Tui nói hết rồi đó anh.'],
      restless: ['Loa kêu chuyến về Cái Bè. Chị kéo cái giỏ lại gần.'], tired: ['Thảo: Xe tui sắp chạy rồi.'] }),

    sau: desk({ patience: 6,
      topics: [
        ['tieng', 'nghe gì, tiếng động, nghe thấy, la, cãi nhau, tiếng', { mood: 1 }, 'Bà Sáu: Nghe cái quạt kêu. Nghe nước chảy.', 'Bà Sáu: Có người rửa ly. Hai cái, úp lên kệ nghe cộp, cộp.', 'Bà Sáu: Ai làm chuyện ác mà rửa ly hả cậu?'],
        ['cau_do', 'cậu đó, mặt, gầy, nhìn thấy ai, người đó, thanh niên', {}, 'Bà Sáu: Tui lãng mặt người ta. Mà cái dáng thì tui nhớ. Đi nép vô tường, nhường cho người khác đi.', 'Bà nhìn chỗ Khải đang đứng. Khải đang đứng nép vô tường.'],
        ['cai_ghe', 'cái ghế, ghế', {}, 'Bà Sáu: Đứng lên ghế thì cái ghế phải ngã, phải không? Nhà tui chết ba người rồi, tui biết chớ.', 'Bà Sáu: Cái ghế đó còn ngay ngắn hơn lúc con Linh đi học.'],
        ['may_gio', 'mấy giờ, nửa đêm, lúc nào, giờ', {}, 'Bà Sáu: Đài hết cải lương lâu rồi. Tui dậy uống thuốc thì nghe cổng kêu.', 'Bà Sáu: Cổng nhà tui kêu dữ lắm. Vậy mà cậu đó đóng, nó chỉ kêu có một tiếng nhỏ.'],
        ['vien_gach', 'viên gạch, gạch, nền nhà', {}, 'Bà Sáu: Mẻ một góc, ngay chỗ quỳ xuống lượm đồ. Đâu có ai để ý, trừ người từng cấn đầu gối vô đó.'],
        ['linh', 'linh, con nhỏ, ở trọ', { mood: 1 }, 'Bà Sáu: Nó đóng tiền sớm. Nó xin tui thay ổ khoá ba lần.', 'Bà Sáu: Lần thứ ba tui cằn nhằn. Giờ đêm nào tui cũng nghe tiếng mình cằn nhằn.'],
      ],
      gestures: [
        ['quet', 'Kéo ghế cho bà ngồi', { mood: 1 }, 'Khải kéo ghế ra. Bà ngồi xuống, rồi nhìn bốn cái chân ghế.'],
        ['im_lang', 'Im lặng, đợi', {}, 'Bà Sáu: Cậu im vậy làm tui nhớ cái tối đó. Im y vậy.'],
      ],
      vague: [['Bà Sáu: Hả?'], ['Bà Sáu: Nói chậm thôi, tui già rồi.']], guard: ['Bà Sáu: Cái đó tui không dám chắc.'], again: ['Bà Sáu: Tui nói rồi. Cậu cũng như mấy ông kia, không chép.'],
      restless: ['Bà ngó ra cổng.'], tired: ['Bà Sáu: Thôi. Để tui lấy cái này cho coi.'] }),
  };
};

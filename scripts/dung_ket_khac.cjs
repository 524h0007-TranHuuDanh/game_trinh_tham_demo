// Phim riêng của năm kết còn lại (kết gốc "Tới nhà" ở dung_man_ket.cjs). Chạy: node scripts/dung_ket_khac.cjs rồi gõ load.
// Kết nào chiếu phim nào: "endings" trong scripts/viet_ap_luc.cjs.
const { Film } = require('./phim.cjs');
const hide = [0, 0, -1.6, 0];
const set = (title, map, done, then = 'phong_khai') => ({ title, map, then, done, back: true });
const open = f => f.ramp('', 'fade', 1, 0, 2.4);
const close = (f, s = 2.4) => f.ramp('', 'fade', 0, 1, s).wait(s + 0.4);
let f;

// ═════ B. MỘT BƯỚC ═════ An quay lại mộ một mình
f = open(new Film('ket_mot_buoc', set('Một bước', 'nghia_trang', 'ket_mot_buoc', 'pho'), { A: { id: 'an', at: [0.3, -3.2], turn: 90 } }));
f.key('', 'prop:no_trang', [0, 0, 0, 0]).key('', 'wind', 0.2).face('A', 'CHUNG_LONG', 1).pose('A', 'Kết gằm mặt');
f.cut([-1.0, -7.4, 1.9], [0.3, 0.6, 1.0]).dolly([-0.8, -6.4, 1.7], [0.25, 0.6, 1.0], 7, { ease: 'linear' }).go('A', [0.05, -0.1], 6.4, 'linear').wait(7);
f.cut([-2.6, 0.35, 0.8], [0.1, 0.45, 0.72]).pose('A', 'Kết quỳ xuống').wait(1.7).pose('A', 'Kết quỳ').wait(2.6);
f.cut([1.3, 1.1, 1.05], [0.05, 0.05, 0.9]).face('A', 'NGHEN', 1).wait(1.6).say('A', 'Tui coi nó không nổi.', { pause: 1.2 }).say('A', 'Xin lỗi.', { pause: 2 });
f.cut([-0.75, 0.2, 1.55], [0.02, 1.17, 1.28], { zoom: 1.15 }).wait(2.6);
f.cut([1.3, 1.1, 1.05], [0.05, 0.05, 0.9]).face('A', 'KHOC', 1).say('A', '…Hồi đó bà nhắn, tui đang bốc hàng.', { pause: 0.8 }).face('A', 'KHOC_NAC', 0.9).say('A', 'Tui tính tối trả lời.', { pause: 2.4 });
f.cut([-2.7, 0.1, 1.15], [0.1, 0.1, 0.95]).pose('A', 'Kết đứng dậy').face('A', 'CUOI_RUNG_RUNG', 0.9).wait(2.4).pose('A', 'Kết đứng lặng').say('A', 'Đi bộ nghe.', { pause: 0.8 }).say('A', 'Xe tui bán rồi.', { pause: 1.6 });
f.cut([0.5, 2.75, 1.85], [0.05, -1.2, 0.95]).pose('A', '').turn('A', -90, 0.8).wait(0.8).go('A', [0.3, -5.6], 7, 'linear').wait(5);
close(f, 2.6).save();

// ═════ C. VỀ MỘT MÌNH ═════ chiếu thay cảnh nghĩa trang: không ai đi cùng
f = open(new Film('ket_ve_mot_minh', set('Về một mình', 'nghia_trang', 'het', 'pho'), { K: { id: 'detective_pho', at: [0, -3.4], turn: 90 }, L: { id: 'linh_be', at: [-0.12, 0.16], turn: 90, shown: 0 } }));
f.key('', 'prop:no_trang', [0, 0, 0, 0]).key('', 'wind', 0.25).face('K', 'THAN_THO', 1).pose('K', 'Kết gằm mặt');
f.cut([-1.0, -7.4, 1.9], [0.3, 0.6, 1.0]).dolly([-0.8, -6.4, 1.7], [0.25, 0.6, 1.0], 8, { ease: 'linear' }).go('K', [0, -0.1], 7.6, 'linear').wait(8);
f.cut([1.5, 1.15, 1.2], [0, 0.0, 1.4]).face('K', 'NGHEN', 1).wait(1.6).say('K', 'Linh. Tui tới rồi.', { pause: 1.8 });
f.cut([-2.6, 0.35, 0.8], [0.1, 0.55, 0.72]).pose('K', 'Kết quỳ xuống').wait(1.7).pose('K', 'Kết quỳ').wait(2);
f.cut([-0.95, 0.95, 0.95], [-0.2, -0.16, 0.98]).pose('L', 'Kết chắp tay sau').put('L', [-0.2, -0.2]).face('L', 'BINH_THUONG', 0.8).ramp('L', 'shown', 0, 0.72, 2.4).wait(2.8);
f.say('L', 'Coi bạn về tới nhà chưa.', { pause: 1.4 });
f.cut([1.25, 1.0, 0.72], [0.02, 0.36, 0.86]).face('K', 'KHOC', 0.9).say('K', '…Chưa.', { pause: 1.4 });
f.cut([-0.95, 0.95, 0.95], [-0.2, -0.16, 0.98], { zoom: 1.2 }).face('L', 'BUON', 0.7).say('L', 'Ai đi với bạn?', { pause: 2.2 });
f.cut([1.45, -0.2, 1.15], [-0.4, -4.6, 1.0]).wait(3.2); // cổng nghĩa trang: không có ai
f.cut([1.25, 1.0, 0.72], [0.02, 0.36, 0.86]).face('K', 'TAI_NHOT', 1).wait(2.4);
f.cut([-0.95, 0.95, 0.95], [-0.2, -0.16, 0.98]).ramp('L', 'shown', 0.72, 0, 2.6).wait(3.2);
f.cut([2.1, 1.7, 2.3], [-0.1, -0.5, 0.55]).wait(1).voice('Máy rung. An: Tới đâu nhắn làm gì. Tao hết đợi rồi.', { pause: 1.4 });
close(f, 3).save();

// ═════ D. CÒN GIẬN ═════ sáu ngày sau, giường mình, tô cháo
f = open(new Film('ket_con_gian', set('Còn giận', 'canh_sot', 'ket_con_gian'), { K: { id: 'detective_nha', at: [2.2, -0.15, 0.37], turn: 90 }, D: { id: 'duc', at: [1.55, -0.8, 0], turn: 150 } }));
f.pose('K', 'Nằm tay trên bụng').pose('D', 'Ngồi ghế').face('K', 'LIM_DIM', 0.9).face('D', 'MET_MOI', 0.9).look('D', 'K');
f.cut([-1.7, 0.35, 1.9], [2.1, -0.25, 0.6]).dolly([-1.1, 0.25, 1.7], [2.1, -0.3, 0.6], 6, { ease: 'linear' }).wait(3.5);
f.nhin('D', [2.2, -0.75, 0.75]).face('D', 'LO_LANG', 0.9).say('D', 'Sốt sáu ngày. Ăn đi.', { pause: 1.2 });
f.cut([0.5, -0.2, 1.65], [2.2, -0.85, 0.55]).face('K', 'THAN_THO', 1).wait(1.4).say('K', 'Linh còn giận tao không?', { pause: 2.2 });
f.cut([0.6, 0.75, 1.25], [1.55, -0.8, 0.95]).face('D', 'SOC', 1).wait(1.2).voice('Cái muỗng trên tay Đức rơi.', { pause: 0.6 }).face('D', 'NGHEN', 1).key('D', 'bone:HEAD', [0, 0, 0], 'inout').wait(1).key('D', 'bone:HEAD', [16, 0, 0]).wait(0.6).cut([1.85, 0.8, 1.25], [1.58, -0.8, 1.1], { zoom: 1.5 }).wait(1.8);
f.nhin('D', null).face('D', 'NE_TRANH', 1).say('D', '…Ờ. Còn giận.', { pause: 0.6 }).face('D', 'KHOC', 0.9).wait(1.4);
f.cut([-1.7, 0.35, 1.9], [2.1, -0.25, 0.6]).wait(1).voice('mây_trắng: Anh vẫn thức khuya vậy à?', { pause: 1.2 }).voice('Tấm ảnh trên bàn đã úp xuống.', { pause: 1.4 });
close(f, 3).save();

// ═════ E. CHỖ PHẢI TỚI ═════ phòng tiếp dân, hai người đi vô, một người ngồi đợi
f = open(new Film('ket_cho_phai_toi', set('Tới chỗ phải tới', 'canh_cong_an', 'ket_cho_phai_toi'), { K: { id: 'detective_pho', at: [0.3, -1.7], turn: 90 }, D: { id: 'duc', at: [0.1, -2.3], turn: 90 }, A: { id: 'an', at: [0.5, -2.9], turn: 90 } }));
f.face('K', 'QUYET_TAM', 0.6).face('D', 'LO_LANG', 1).face('A', 'CHUNG_LONG', 1);
f.cut([-3.1, 0.2, 1.7], [2.6, 0, 1.15]).go('K', [2.0, -0.25], 4.4, 'linear').go('D', [2.05, 0.5], 4.6, 'linear').go('A', [0.7, 1.7], 4.2, 'linear').wait(4.8);
f.turn('D', [2.0, -0.25]).turn('K', [2.05, 0.5]).cut([0.2, -1.4, 1.5], [2.05, 0.15, 1.35]).wait(0.8);
f.nhin('D', 'K').nhin('K', 'D').say('D', 'Bốn bài là tao. Tao vô chung.', { pause: 0.7, react: { K: 'CHUNG_LONG' } }).cut([0.95, 1.55, 1.52], [2.0, -0.2, 1.42]).say('K', 'Mày không có giết ai.', { pause: 1.2 }).cut([1.05, -0.85, 1.5], [2.05, 0.5, 1.4]).face('D', 'NGHEN', 1).say('D', 'Tao đếm rồi. Có.', { pause: 1.6 });
f.cut([-2.6, -0.8, 1.6], [3.4, 0.2, 1.1]).nhin('K', null).nhin('D', null).turn('K', 180).turn('D', 180).wait(0.6).go('K', [3.55, -0.25], 3.2, 'linear').go('D', [3.6, 0.3], 3.4, 'linear').wait(2.4).ramp('K', 'shown', 1, 0, 1.2).ramp('D', 'shown', 1, 0, 1.4).wait(1.6);
f.go('A', [3.2, 1.3], 2.4, 'linear').wait(2.4).turn('A', 0).pose('A', 'Ngồi ghế').wait(1.4);
f.cut([0.6, 0.3, 1.25], [3.2, 1.3, 0.9]).dolly([1.4, 0.7, 1.15], [3.2, 1.3, 0.9], 7, { ease: 'linear' }).face('A', 'THAN_THO', 1).nhin('A', [2.6, 1.3, 0.55]).wait(1.2).voice('An mua ba ổ bánh mì, để hai ổ trên đùi.', { pause: 1.4 });
f.nhin('A', [3.4, 0, 1.45]).face('A', 'NHEN_NHOM', 0.9).say('A', 'Chừng nào ra nhắn.', { pause: 1 }).face('A', 'CUOI_RUNG_RUNG', 0.9).say('A', 'Tao chờ.', { pause: 2.6 });
close(f, 3).save();

// ═════ F. ĐỔ CHO ĐỨC ═════ mấy tháng sau, một mình trước màn hình
f = open(new Film('ket_do_duc', set('Kênh đông người', 'canh_stream', 'ket_do_duc'), { K: { id: 'detective_nha', at: [1.92, -0.16, 0], turn: 90 } }));
f.pose('K', 'Ngồi ghế').face('K', 'MIM_CUOI', 0.6);
f.cut([-1.3, -0.5, 1.7], [2.0, 0.3, 0.95]).dolly([-0.5, -0.3, 1.45], [2.0, 0.25, 1.0], 7, { ease: 'linear' }).wait(1.6).voice('Mấy tháng sau. Kênh đông hơn bao giờ hết: “streamer phá án vụ bạn gái cũ”.', { pause: 1 });
f.face('K', 'TU_HAO', 0.9).say('K', 'Rồi, tới phần mọi người chờ nè. Vụ này tui phá một mình.', { pause: 1.2 });
f.cut([0.55, 0.9, 1.4], [1.92, -0.1, 1.1]).face('K', 'CUOI_CHE', 1).wait(1.6).voice('An không còn nhắn. Trên bàn, ly cà phê nhiều sữa.', { pause: 1.4 });
f.face('K', 'THAN_THO', 0.9).wait(1.2).voice('mây_trắng: Anh ngủ được không?', { pause: 0.6 }).cut([0.55, 0.9, 1.4], [1.92, -0.12, 1.2], { zoom: 1.9 }).wait(1.4).face('K', 'TAI_NHOT', 1).wait(1.6).voice('Khung trả lời mở. Không có từ nào để ghép.', { pause: 2.4 });
close(f, 3).save();

// ═════ C, trong kho ═════ không có cú đá nào: Đức đâm trượt, tự đứt tay, ngồi xuống
const kho = require('../data/cutscene/ket_doi_mat.json');
f = open(new Film('ket_kho_mot_minh', { title: 'Dưới gầm cầu thang', map: 'kho_anh', then: 'phong_khai', done: 'xong_dung', back: true, things: kho.things }, { K: { id: 'detective_pho', at: [1.95, 2.95], turn: 180 }, D: { id: 'duc', at: [-0.95, 1.95], turn: 160 } }));
for (const p of ['prop:kinh_2', 'prop:dao']) f.key('', p, [0, 0, -4, 0]);
f.key('', 'mood', 0.6).face('K', 'SO_HAI', 0.9).turn('D', [1.95, 2.95], 0.01).event('D', { hold: 'dao' }).pose('D', 'Kết cầm dao thủ').face('D', 'NGHIEN_RANG', 1);
f.cut([-1.95, 0.75, 1.3], [0.9, 2.3, 1.2]).wait(2.4).say('D', 'Coi xong chưa?', { pause: 0.8 }).say('D', 'NHỚ RA RỒI HẢ!', { pause: 0.3 });
f.pose('K', 'Kết né').go('K', [2.3, 2.35], 0.5, 'out').go('D', [1.6, 2.95], 0.6, 'in').pose('D', 'Kết đâm dao').hit(0.8, 0.2, 0.05).wait(1.2);
f.event('D', { hold: '' }).pose('D', 'Kết ngồi bệt ngước').face('D', 'DAU_DON', 1).wait(0.6).pose('K', 'Kết đứng lặng').turn('K', [1.6, 2.95]);
f.cut([-0.35, 0.75, 1.55], [1.75, 2.8, 0.95]).face('K', 'SOC', 0.9).nhin('K', 'D', { cao: 0.75 }).wait(1.2).voice('Lưỡi dao trượt vô vách, cắt ngang lòng bàn tay nó.', { pause: 1 });
f.cut([2.1, 1.7, 1.0], [1.62, 2.95, 0.82]).face('D', 'NGHEN', 1).nhin('D', null).say('D', 'Tao không làm được.', { pause: 1.2 }).cut([2.1, 1.7, 1.0], [1.62, 2.95, 0.86], { zoom: 1.35 }).nhin('D', 'K').face('D', 'KHOC_NAC', 1).say('D', 'Bảy năm tao giữ cho mày. Giữ một mình.', { pause: 2 });
f.cut([0.55, 1.45, 1.6], [2.2, 2.45, 1.15]).face('K', 'CHUNG_LONG', 1).wait(1.4).say('K', 'Trời sáng tao đi.', { pause: 0.9 }).say('D', '…Đi một mình đi.', { pause: 2 });
close(f, 2.6).save();

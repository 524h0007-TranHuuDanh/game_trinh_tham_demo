// Đoạn bám theo Vy và những người đi cùng: data/tail/*.json, cắt cảnh data/cutscene/bat_qua_tang.json, tư thế "Rình …".
// Chạy: node scripts/viet_bam_theo.cjs rồi gõ load. Chỗ núp, xe bánh mì, ghế đá dựng ở dung_pho.cjs; lời lúc bị bắt ở viet_chuong.cjs (đoạn vy).
const fs = require('fs'), path = require('path');
const { DATA, still, breath, savePoses, Film } = require('./phim.cjs');
const OUT = path.join(DATA, 'tail');
fs.mkdirSync(OUT, { recursive: true });
const write = (name, o) => fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(o, null, 1) + '\n');

const DIEN_THOAI = { shape: 'card', size: [7, 14.5, 0.8], color: '#22242c', at: [8.5, 1.5, 1.8], turn: [8, 0, 0], thumb: [4, 2, 2.6] };
const BANH_MI = { shape: 'card', size: [5.6, 21, 4.6], color: '#c8843a', at: [8, 2, 1.6], turn: [80, 0, 0], thumb: [5, 2, 3], parts: [{ shape: 'card', size: [6.2, 10, 5], at: [0, -4, 0], color: '#e8e0cc' }] };

// ═════ theo Vy ═════
write('vy', {
  map: 'pho', after: 'xong_minh', begins: 'rinh', done: 'gap_vy', name: 'Vy', cast: 'ns_vy',
  crew: [{ name: 'An', cast: 'an', lag: 1.0, aside: 0.35, at: [-3.75, 168.35] }, { name: 'Đức', cast: 'duc', lag: 1.75, aside: -0.3, at: [-3.75, 169.2] }],
  path: [
    { at: [3.5, 165.3], wait: 4, face: 20, act: 'CAM_MOT_TAY_XEM', holds: { right: DIEN_THOAI }, sight: { id: 'dt', text: 'Vy đứng ngoài phòng giao dịch, mở điện thoại. Số cũ của Linh vẫn còn lưu. Cô nhìn rồi tắt.' } },
    { at: [3.35, 173.4], wait: 7, face: 178, act: 'KHOANH_TAY', feel: 'SUY_TU', say: 'Vy dừng trước tiệm của Minh. Cô không vô.', sight: { id: 'minh', text: 'Vy đứng trước tiệm điện máy của Minh, nhìn vô trong. Không ai bước ra.' } },
    { at: [3.0, 184.5], glance: true },
    { at: [3.15, 194.8], wait: 8, face: 176, act: 'NOI_CHUYEN', feel: 'MIM_CUOI', carry: { right: BANH_MI }, say: 'Người bán: Hai ổ như mọi bữa hả em?', sight: { id: 'banh_mi', text: 'Vy mua hai ổ bánh mì. Cô đi có một mình.' } },
    { at: [3.35, 205.3], wait: 10, face: 176, act: 'SUY_NGHI', feel: 'BUON', say: 'Vy đặt một ổ lên ghế đá, ngay ngắn, rồi đứng đó.', sight: { id: 'ghe', text: 'Ổ thứ hai nằm trên ghế đá. Vy đứng chờ chừng mười giây. Không ai tới lấy.' } },
    { at: [3.15, 210.2], wait: 5, face: 178, act: 'VEN_TOC', feel: 'CUOI_THAM', say: 'Vy soi kính cửa nhà ven đường, vén tóc.', sight: { id: 'kinh', text: 'Vy soi kính. Trong kính có Vy. Sau lưng Vy có ba cái đầu, một trên một dưới một nữa ló ra khỏi tấm bảng.' } },
  ],
  speed: 1.15, near: 3.2, far: 23, every: 9, sight: 19, lens: 18, shots: 5, page: 'theo_vy', talk: 'vy', early: 'lo_som',
  caught: { film: 'bat_qua_tang', at: [-4.15, 209.3], crew: [[-3.95, 206.95], [-3.85, 206.2]] },
  warn: ['An: Khựng lại rồi. Núp!', 'Đức: Đứng im. Đừng thở.', 'An: Tụi bây làm cái cột điện đi.', 'Đức: Đừng có nhìn cổ. Nhìn xuống đất.'],
  tense: ['Đức: Cổ nhìn mình kìa.', 'An: Giả bộ cột dây giày. Cả ba đứa cột dây giày.', 'Đức: Mày đứng ra ngoài hết trơn rồi Khải.'],
  lost: ['An: Mất dấu bây giờ. Đi lẹ lên.', 'Đức: Cổ đi xa rồi đó.'],
  gone: ['An: Ủa. Đâu mất tiêu rồi?', 'Đức: Mới đứng đó mà.'],
  plain: 'Vy đang đi. Không có gì.', blurry: 'Chụp trúng cái lưng thằng An.',
  turned: { id: 'mat', text: 'Vy nhìn thẳng vô ống kính. Hình như cô đang nhịn cười.' },
});

// ═════ người đi cùng, và một cái bóng ═════
const TWO = [{ name: 'An', cast: 'an', lag: 1.35, aside: 0.5 }, { name: 'Đức', cast: 'duc', lag: 2.2, aside: -0.45 }];
write('di_cung', { map: 'pho', after: 'gap_vy', until: 'gap_thao', post: [-3.7, 158.5], area: [146, 246], crew: TWO });
write('cai_bong', { map: 'pho', after: 'xong_quan', until: 'xong_nga', shadow: true, area: [146, 246], crew: [{ name: '', cast: 'detective_hs', lag: 14 }] });

// ═════ bị bắt quả tang ═════
savePoses('Rình ', {
  'Rình trên': breath(2.4, { hips: 0.97, torso: [16, 10, -8], head: [-8, 0, -6], footRight: [3, 0, -8], footLeft: [4, 0, 10], handRight: [0.08, -0.72, 0.3], handLeft: [0.02, -0.06, 0.6], grip: 0.1 }, { torso: [18, 11, -8] }),
  'Rình giữa': breath(2.1, { hips: 0.72, torso: [24, 14, 0], head: [-20, 0, 0], footRight: [8, 0, -10], footLeft: [8, 0, 12], handRight: 'KNEE', handLeft: 'KNEE', grip: 0.2 }, { torso: [26, 15, 0] }),
  'Rình đứng hình': still({ torso: [-2, 0, 0], head: [-2, 0, 0], handRight: [0.2, -0.93, 0.08], handLeft: [0.2, -0.93, 0.08], grip: 0, shoulders: 1 }),
  'Rình đầu hàng': breath(1.4, { torso: [-3, 0, 0], head: [4, 0, 0], handRight: { at: [0.42, 0.42, 0.22], elbow: [1, -0.4, 0] }, handLeft: { at: [0.42, 0.42, 0.22], elbow: [1, -0.4, 0] }, grip: 0, shoulders: 0.8 }, { shoulders: 0.9 }),
  'Rình ngoắc tay': breath(0.7, { torso: [4, 0, 8], head: [2, 0, -4], handRight: { at: [-0.04, 0.02, 0.72], elbow: [0.6, -1, 0] }, gripRight: 0.15, handLeft: [0.34, -0.42, -0.02], gripLeft: 0.7 }, { handRight: { at: [-0.04, 0.12, 0.56], elbow: [0.6, -1, 0] }, gripRight: 0.75 }),
});
const f = new Film('bat_qua_tang', { title: 'Ba cái đầu', map: 'pho', back: true }, {
  K: { id: 'detective_pho', at: [-3.4, 207.34], turn: 0 }, A: { id: 'an', at: [-3.68, 207.56], turn: 0 }, V: { id: 'ns_vy', at: [-5.35, 211.2], turn: -90, shown: 0 },
});
const SAW = [3.1, 211.5];
f.turn('K', SAW, 0.01).turn('A', SAW, 0.01).pose('K', 'Rình trên').pose('A', 'Rình giữa').face('K', 'NGHIEM_NGHI', 0.7).face('A', 'NGHI_NGO', 0.8);
f.ramp('', 'fade', 1, 0, 0.8);
f.cut([0.35, 208.35, 1.2], [-3.4, 207.62, 1.02], { zoom: 1.2 }).wait(0.9).say('A', 'Cổ đâu rồi?', { pause: 0.2 }).say('K', 'Mới đứng đó mà.', { pause: 0.35 });
f.key('V', 'shown', 1).go('V', [-5.35, 208.45], 2.6, 'linear').voice('Đức: Tao nghe có mùi bánh mì.', { pause: 0.5 }).turn('V', 180, 0.35).wait(0.4).pose('V', 'Khoanh tay').face('V', 'NGHI_NGO', 0.9).wait(0.7);
f.face('V', 'CHOC_QUE', 1).say('V', 'Kiếm ai vậy?', { pause: 0.15 }).say('K', 'Suỵt. Kiếm Vy.', { pause: 0.7 });
f.face('K', 'SOC', 1).face('A', 'CHUNG_HUNG', 1).pose('K', 'Rình đứng hình').wait(1.3);
// ba cái đầu quay lại, chậm
const T1 = f.t;
f.put('A', [-3.75, 208.55]).put('K', [-3.6, 207.9]).cut([-2.45, 209.75, 1.42], [-5.35, 208.45, 1.4], { zoom: 1.5 }).turn('K', [-5.35, 208.45], 1.1).turn('A', [-5.35, 208.45], 1.3).pose('A', 'Rình đứng hình').wait(0.5).say('V', 'Vy đây.', { pause: 0.9 });
f.put('V', [-5.35, 207.0], 180).put('K', [-3.75, 207.65]).put('A', [-3.75, 206.95]).turn('K', [-5.35, 207.0], 0.01).turn('A', [-5.35, 207.0], 0.01);
f.cut([-6.15, 209.0, 1.5], [-3.7, 206.95, 1.12], { shake: 0.004 }).pose('V', 'Rình ngoắc tay').face('V', 'GAT', 1).say('V', 'Ra đây. Cả ba.', { pause: 0.1 }).face('K', 'QUE_DO', 1).pose('K', 'Rình đầu hàng').pose('A', 'Rình đầu hàng').wait(0.8).face('A', 'CUOI_CHE', 1).say('A', 'Tụi tui… coi quảng cáo.', { pause: 0.5 });
f.put('V', [-4.15, 209.3], 0).turn('V', [-3.8, 207.2], 0.01).look('K', 'V').look('A', 'V');
f.turn('K', [-4.15, 209.3], 0.4).turn('A', [-4.15, 209.3], 0.4).cut([-6.3, 206.0, 1.55], [-3.95, 208.4, 1.28], { shake: 0.004 }).event('V', { hold: 'dt' }).pose('V', 'Cầm một tay xem').face('V', 'NGHIEM_NGHI', 0.9).wait(0.5).say('V', 'Alo, công an phường hả anh? Dạ, ba thằng.', { pause: 0.4 }).face('K', 'HOANG_HOT', 0.9);
f.ramp('', 'fade', 0, 1, 0.5).wait(0.6);
f.save({ things: { dt: DIEN_THOAI }, extras: [
  { cast: 'duc', at: [-3.3, 207.9], face: 15, act: 'NGOI_XOM', feel: 'NGHI_NGO', from: 0, until: +(T1 + 1.9).toFixed(2) },
  { cast: 'duc', at: [-3.7, 206.25], face: 0, act: 'GIO_HAI_TAY', feel: 'SO_HAI', from: +(T1 + 1.9).toFixed(2) }] });
console.log('Đã viết data/tail: vy, di_cung, cai_bong');

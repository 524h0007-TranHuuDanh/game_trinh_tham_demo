// Sinh hai cắt cảnh cuối game: data/cutscene/ket_doi_mat.json (kho ảnh, đánh nhau) và ket_nghia_trang.json (mộ Linh dưới mưa),
// cùng các tư thế "Kết …" trong data/behavior/poses.json. Bản đạo diễn đọc được ở docs/cat_canh_cuoi.md.
// Chạy: node scripts/dung_man_ket.cjs rồi gõ load. Sân khấu dựng ở dung_ket.cjs. Sửa ở đây, không sửa tay file sinh ra.
const { DAY, KINH, photoAt } = require('./dung_ket.cjs');
const { still, play, breath, savePoses, Film, headingTo, r2 } = require('./phim.cjs');

// ═════ TƯ THẾ ═════ tay là (ra ngoài, lên, trước) theo chiều dài tay; chân là (rộng, nhấc, trước) cm
const GUARD = { hips: 0.93, footRight: [3, 0, -17], footLeft: [3, 0, 17], torso: [8, 10, -16], head: [4, 0, 10], handRight: [-0.05, -0.08, 0.38], handLeft: [-0.02, 0.0, 0.58], grip: 1, shoulders: 0.3 };
const SIT = { hips: 0.13, shift: -8, footRight: [8, 0, 62], footLeft: [3, 0, 44], torso: [-16, 16, 4], handRight: [0.26, -0.9, -0.34], handLeft: [0.2, -0.92, -0.3], grip: 0.02 };
const SEIZA = { hips: 0.25, footRight: [-3, 3, -16], footLeft: [-3, 3, -16], toeRight: 40, toeLeft: 40, knees: 8 };
const POSES = {
  'Kết thủ thế': breath(0.9, GUARD, { hips: 0.915, torso: [10, 12, -16] }),
  'Kết cầm dao thủ': still({ ...GUARD, torso: [16, 12, 18], handRight: [0.22, -0.3, 0.3], handLeft: [0.1, -0.1, 0.55], gripLeft: 0.4 }),
  'Kết đâm dao': still({ hips: 0.88, footRight: [0, 6, -34], footLeft: [2, 0, 34], torso: [20, 8, 26], head: [-14, 0, -12], handRight: [-0.12, 0.02, 0.92], handLeft: [0.5, -0.45, -0.25], gripRight: 1, gripLeft: 0.9 }),
  'Kết đá bay': still({ hips: 0.96, footRight: [-8, 76, 88], footLeft: [2, 48, -14], toeRight: -25, torso: [-24, 6, -22], head: [16, 0, 14], handRight: [0.62, -0.25, -0.3], handLeft: [0.45, -0.05, 0.45], grip: 0.9 }),
  'Kết đáp đất': still({ hips: 0.62, footRight: [7, 0, 24], footLeft: [9, 0, -26], torso: [24, 14, 0], head: [-22, 0, 0], handRight: [0.35, -0.85, 0.3], handLeft: [0.55, -0.4, -0.2], gripRight: 0.1, gripLeft: 0.9 }),
  'Kết đấm phải': play(0.42, { t: 0, ...GUARD, torso: [4, 6, -34], handRight: [0.28, -0.18, 0.02] }, { t: 0.4, ...GUARD, hips: 0.9, footLeft: [3, 0, 26], torso: [16, 8, 34], head: [0, 0, -14], handRight: [-0.16, 0.04, 0.98], handLeft: [0.05, -0.12, 0.3] }, { t: 1, ...GUARD, hips: 0.9, footLeft: [3, 0, 26], torso: [17, 8, 36], handRight: [-0.18, 0.02, 0.96], handLeft: [0.05, -0.12, 0.3] }),
  'Kết đấm trái': play(0.42, { t: 0, ...GUARD, torso: [4, 6, 26], handLeft: [0.3, -0.1, 0.08] }, { t: 0.4, ...GUARD, hips: 0.91, footLeft: [3, 0, 22], torso: [14, 8, -36], head: [0, 0, 14], handLeft: [-0.2, 0.05, 0.96] }, { t: 1, ...GUARD, hips: 0.91, footLeft: [3, 0, 22], torso: [14, 8, -36], handLeft: [-0.2, 0.05, 0.94] }),
  'Kết đấm bụng': play(0.4, { t: 0, ...GUARD, hips: 0.76, torso: [22, 14, -34], handRight: [0.25, -0.5, 0.05] }, { t: 0.45, ...GUARD, hips: 0.84, footLeft: [3, 0, 26], torso: [20, 8, 30], head: [-10, 0, -10], handRight: [-0.1, -0.24, 0.94] }),
  'Kết né': still({ hips: 0.62, footRight: [8, 0, -18], footLeft: [8, 0, 20], torso: [30, 14, 18], head: [-26, 14, 0], handRight: [0.05, 0.0, 0.42], handLeft: [0.0, 0.05, 0.48], grip: 1 }),
  'Kết đỡ': still({ hips: 0.86, footRight: [4, 0, -22], footLeft: [4, 0, 12], torso: [4, 26, 0], head: [16, 0, 0], handRight: [-0.24, 0.16, 0.36], handLeft: [-0.24, 0.24, 0.4], grip: 1, shoulders: 0.8 }),
  'Kết bắt đòn': still({ ...GUARD, hips: 0.88, torso: [6, 6, -24], handLeft: [-0.12, 0.02, 0.72], gripLeft: 0.55, handRight: [0.2, -0.42, 0.12] }),
  'Kết đạp': play(0.5, { t: 0, ...GUARD, footRight: [0, 46, 22], torso: [2, 10, 0] }, { t: 0.4, hips: 0.98, footRight: [-6, 82, 84], footLeft: [2, 0, -8], toeRight: -25, torso: [-24, 6, 0], head: [16, 0, 0], handRight: [0.5, -0.4, 0.1], handLeft: [0.4, -0.2, 0.4], grip: 0.9 }),
  'Kết húc': still({ hips: 0.78, footRight: [4, 0, -34], footLeft: [4, 0, 22], torso: [44, 12, 0], head: [-26, 0, 0], handRight: [-0.05, 0.12, 0.62], handLeft: [-0.05, 0.12, 0.62], grip: 0.7 }),
  'Kết bị húc': still({ hips: 0.86, footRight: [5, 0, -4], footLeft: [5, 0, 34], torso: [18, 24, 0], head: [6, 0, 0], handRight: [-0.05, -0.28, 0.56], handLeft: [-0.05, -0.28, 0.56], grip: 0.8 }),
  'Kết trúng mặt': play(0.6, { t: 0, hips: 0.93, footRight: [4, 0, -26], footLeft: [4, 4, 12], torso: [-22, -8, 26], head: [-22, 44, 14], handRight: [0.55, -0.45, 0.25], handLeft: [0.5, -0.35, -0.15], grip: 0.3 }, { t: 1, hips: 0.9, footRight: [5, 0, -24], footLeft: [4, 0, 8], torso: [14, 16, 18], head: [18, 26, 8], handRight: [0.28, -0.72, 0.25], handLeft: [0.2, -0.75, 0.2], grip: 0.4 }),
  'Kết trúng bụng': still({ hips: 0.82, footRight: [4, 0, -14], footLeft: [4, 0, 8], torso: [42, 30, 0], head: [-8, 0, 0], handRight: 'BELLY', handLeft: 'BELLY', grip: 0.5, shoulders: 0.6 }),
  'Kết văng': still({ hips: 0.9, back: 34, footRight: [6, 30, 42], footLeft: [4, 14, 34], torso: [20, 22, 0], head: [22, 0, 0], handRight: [0.55, 0.0, 0.62], handLeft: [0.5, 0.1, 0.66], grip: 0.2 }),
  'Kết xoay ngã': still({ hips: 0.8, back: 42, footRight: [8, 8, 30], footLeft: [2, 26, 22], torso: [-8, -6, 34], head: [-16, 40, 16], handRight: [0.72, 0.1, 0.2], handLeft: [0.6, -0.1, 0.4], grip: 0.15 }),
  'Kết ngồi bệt': breath(2.2, { ...SIT, head: [16, 6, 6] }, { torso: [-13, 19, 4] }),
  'Kết ngồi bệt ngước': breath(1.9, { ...SIT, torso: [-10, 14, 2], head: [-4, 0, -4] }, { torso: [-7, 17, 2] }),
  'Kết ngồi bệt chồm': breath(1.5, { ...SIT, shift: -2, torso: [14, 16, -6], head: [-18, 0, 0], handRight: [0.05, -0.34, 0.62], handLeft: 'KNEE', gripRight: 0.4 }, { torso: [17, 18, -6] }),
  'Kết đứng thở': breath(1.3, { hips: 0.95, footRight: [5, 0, -6], footLeft: [5, 0, 6], torso: [14, 16, 0], head: [2, 0, 0], handRight: [0.12, -0.9, 0.16], handLeft: [0.12, -0.9, 0.16], grip: 0.6 }, { torso: [18, 21, 0], shoulders: 0.7 }),
  'Kết nắm cổ áo': breath(1.1, { hips: 0.96, footRight: [4, 0, -14], footLeft: [4, 0, 12], torso: [12, 8, 0], head: [2, 0, 0], handRight: { at: [-0.2, 0.34, 0.66], elbow: [0.7, -1, 0] }, handLeft: { at: [-0.2, 0.32, 0.66], elbow: [0.7, -1, 0] }, grip: 0.95, shoulders: 0.6 }, { torso: [15, 9, 0] }),
  'Kết giơ nắm đấm': breath(0.5, { hips: 0.96, footRight: [4, 0, -18], footLeft: [4, 0, 12], torso: [8, 6, -20], head: [2, 0, 10], handRight: { at: [0.5, 0.16, 0.22], elbow: [1, 0, -0.4] }, handLeft: { at: [-0.18, 0.28, 0.68], elbow: [0.7, -1, 0] }, grip: 0.95, shoulders: 0.7 }, { torso: [8.8, 6, -21] }),
  'Kết bị nắm cổ': breath(1.1, { hips: 0.99, footRight: [2, 0, -2], footLeft: [2, 0, 10], toeRight: 18, toeLeft: 14, torso: [-9, 2, 0], head: [-2, 0, 0], handRight: [-0.14, -0.06, 0.44], handLeft: [-0.14, -0.06, 0.44], grip: 0.7, shoulders: 0.9 }, { torso: [-7, 3, 0] }),
  'Kết gằm mặt': breath(3.4, { torso: [2, 8, 0], head: [28, 0, 0], handRight: [0.06, -0.97, 0.04], handLeft: [0.06, -0.97, 0.04], grip: 0.3 }, { torso: [3, 10, 0] }),
  'Kết đứng lặng': breath(2.8, { torso: [1, 3, 0], head: [10, 0, 0], footRight: [2, 0, -3], footLeft: [2, 0, 5], handRight: [0.1, -0.96, 0.06], handLeft: [0.1, -0.96, 0.06], grip: 0.85 }, { torso: [2, 6, 0] }),
  'Kết đấm yếu': play(0.9, { t: 0, torso: [6, 14, -10], head: [30, 0, 0], handRight: [0.08, -0.4, 0.34], gripRight: 0.9 }, { t: 0.45, torso: [8, 11, 10], head: [32, 0, 0], handRight: [-0.16, 0.12, 0.86], gripRight: 0.8 }, { t: 1, torso: [7, 13, 8], head: [36, 0, 0], handRight: [-0.14, 0.04, 0.84], gripRight: 0.6 }),
  'Kết tựa nắm tay': breath(2.6, { torso: [10, 14, 8], head: [36, 0, 0], handRight: [-0.14, 0.02, 0.84], gripRight: 0.5 }, { torso: [11, 17, 8] }),
  'Kết quỳ xuống': play(1.6, { t: 0, hips: 0.9, footRight: [0, 0, -14], footLeft: [0, 0, 10], torso: [12, 10, 0], head: [20, 0, 0] }, { t: 0.45, hips: 0.47, footRight: [0, 2, -34], footLeft: [0, 2, 14], toeRight: 30, torso: [16, 14, 0], head: [22, 0, 0], handLeft: 'KNEE' }, { t: 1, ...SEIZA, torso: [14, 20, 0], head: [26, 0, 0], handRight: [0.02, -0.72, 0.4], handLeft: [0.02, -0.72, 0.4], grip: 0.25 }),
  'Kết quỳ': breath(2.8, { ...SEIZA, torso: [14, 20, 0], head: [26, 0, 0], handRight: [0.02, -0.72, 0.4], handLeft: [0.02, -0.72, 0.4], grip: 0.25 }, { torso: [16, 23, 0] }),
  'Kết quỳ gục': breath(0.9, { ...SEIZA, torso: [44, 40, 0], head: [30, 0, 0], handRight: [-0.05, -0.62, 0.72], handLeft: [-0.05, -0.62, 0.72], grip: 0.7, shoulders: 0.7 }, { torso: [46, 44, 0], shoulders: 1 }),
  'Kết quỳ ngước': breath(3, { ...SEIZA, torso: [6, 10, 6], head: [2, 26, 4], handRight: [0.02, -0.74, 0.36], handLeft: [0.02, -0.74, 0.36], grip: 0.2 }, { torso: [7, 12, 6] }),
  'Kết đứng dậy': play(1.5, { t: 0, ...SEIZA, torso: [26, 18, 0], head: [10, 0, 0], handRight: 'KNEE', handLeft: 'KNEE' }, { t: 0.45, hips: 0.5, footRight: [0, 2, -30], footLeft: [0, 0, 16], torso: [30, 16, 0], head: [4, 0, 0], handRight: 'KNEE', handLeft: 'KNEE' }, { t: 1, torso: [4, 8, 0], head: [10, 0, 0], grip: 0.3 }),
  'Kết vỗ vai': breath(1.3, { torso: [8, 4, 6], head: [4, 0, 4], handRight: [-0.02, -0.34, 0.86], gripRight: 0.02 }, { handRight: [-0.02, -0.24, 0.84] }),
  'Kết chắp tay sau': breath(3, { torso: [-2, 0, 0], head: [0, 0, 6], sway: [1.2, 2, 0], handRight: [-0.16, -0.72, -0.34], handLeft: [-0.16, -0.72, -0.34], grip: 0.4 }, { sway: [-1.2, -2, 0], head: [0, 0, -4] }),
};
savePoses('Kết ', POSES);

// ═════ 1. KHO ẢNH ═════
const KNIFE = { shape: 'card', size: [2.4, 12, 1.8], at: [7.6, 2.4, 1], turn: [90, 52, 0], thumb: [6, 3, 5], parts: [
  { shape: 'card', size: [2.6, 12, 1.9], at: [0, 0, 0], color: '#2a2024' }, { shape: 'card', size: [4.6, 15, 0.4], at: [0.6, 13.5, 0], color: '#dfe7f0' }, { shape: 'card', size: [3.4, 4, 0.4], at: [0, 22.5, 0], color: '#dfe7f0' }, { shape: 'card', size: [1.8, 3, 0.4], at: [-0.8, 25.5, 0], color: '#e8eef6' }] };
const KHO = { title: 'Dưới gầm cầu thang', map: 'kho_anh', then: 'phong_khai', done: 'xong_dung', back: true, things: { dao: KNIFE } };
const f = new Film('ket_doi_mat', KHO, { K: { id: 'detective_pho', at: [1.9, 2.95], turn: 180, shown: 0 }, A: { id: 'an', at: [-3.0, -2.5], turn: 90, shown: 0 }, D: { id: 'duc', at: [-2.4, 1.6], turn: 160, shown: 0 } });
const EYE = 1.57, PX = DAY.x - 0.66;
const hide = [0, 0, -4, 0];
f.key('', 'prop:kinh_2', hide).key('', 'prop:dao', hide);
f.event('K', { voice: '' }).ramp('', 'fade', 1, 0, 3);
f.key('', 'mood', 0.08);
// 1a. Khải đi dọc sợi dây: góc nhìn thứ nhất, mỗi tấm một giọng nói cũ
f.cut([0.2, -3.0, 1.5], [2.7, -1.6, 1.5], { shake: 0.012 }).dolly([PX - 0.5, photoAt(0) - 0.1, EYE], [DAY.x, photoAt(0) + 0.2, 1.54], 3.4).wait(3.4);
const step = (i, s = 1.5, near = 0) => f.dolly([PX + near, photoAt(i), EYE], [DAY.x, photoAt(i), DAY.z], s).wait(s);
/** Mắt chúi sát lại tấm ảnh trong lúc nghe. */
const lean = (i, s, near) => f.dolly([PX + near, photoAt(i) + 0.03, EYE - 0.01], [DAY.x, photoAt(i) + 0.02, DAY.z], s, { ease: 'linear' });
step(0, 1.4); lean(0, 4, 0.12).wait(0.6).voice('Linh: Coi bạn về tới nhà chưa.', { pause: 0.9 });
step(1); lean(1, 5, 0.12).wait(0.3).voice('Linh: Cho bạn hết đậu của tui nè. Ăn lẹ đi, bác thấy bây giờ.', { pause: 0.7 });
step(2); lean(2, 5, 0.1).wait(0.3).voice('An: Bốn đứa. Đứa nào bỏ trước, tao đập đứa đó.', { pause: 0.7 });
step(3); lean(3, 6, 0.14).wait(0.3).voice('Khải: Tui muốn tới nhà bà hoài.', { pause: 0.9 }).voice('Linh: …Thì tới.', { pause: 0.9 });
step(4); lean(4, 5.4, 0.14).wait(0.3).voice('Linh: Cười ít thôi. Lớn rồi đó nha.', { pause: 1.2 });
f.ramp('', 'mood', 0.08, 0.6, 12);
step(5, 2.1); lean(5, 7, 0.2).wait(1.6).voice('Khải: Tấm này… chụp từ bên kia đường.', { pause: 1.3 });
step(6, 2.1); lean(6, 8, 0.24).wait(1.8).voice('Khải: Trời mưa. Mình đứng ngoài này.', { pause: 0.8 }).voice('Khải: Là mình chụp.', { pause: 1.6 });
const GZ = DAY.z + DAY.h / 2 + 0.05 - KINH.h / 2;
f.dolly([PX - 0.12, KINH.y, EYE], [DAY.x, KINH.y, GZ], 2.4).wait(2.4).dolly([PX + 0.02, KINH.y, EYE], [DAY.x, KINH.y, GZ], 5, { ease: 'linear' }).wait(2.8);
// trong kính tối, sau vai mình, có thêm một người
f.key('', 'prop:kinh_1', hide).key('', 'prop:kinh_2', [0, 0, 0, 0]).wait(1.3).voice('Đức: Coi xong chưa?', { for: 1.5, pause: 0.25 });
// 1b. Quay phắt lại: con dao
const ME = [1.95, 2.95, EYE];
f.put('D', [-0.95, 1.95], 160).key('D', 'shown', 1).event('D', { hold: 'dao' }).pose('D', 'Kết cầm dao thủ').face('D', 'NGHIEN_RANG', 1).key('D', 'tempo', 1.6);
f.put('A', [1.22, 0.1, 0.1], 86).key('A', 'tempo', 1.8).pose('A', 'Kết đá bay'); // lấy đà sẵn ngoài khung hình
f.dolly(ME, [0.2, 2.35, 1.42], 0.42, { shake: 0.02, ease: 'out' }).wait(0.62);
f.event('D', { say: 'NHỚ RA RỒI HẢ!' }).go('D', [0.15, 2.32], 0.75, 'in').wait(0.42).pose('D', 'Kết đâm dao').face('D', 'GIAN', 1).wait(0.33);
f.dolly([2.15, 3.0, EYE - 0.03], [0.8, 2.6, 1.42], 0.4).go('D', [0.78, 2.53], 0.42, 'linear').curve('', 'rate', [[0, 0.75], [0.12, 0.22], [0.42, 0.2]]).wait(0.36);
// An bay vào: máy ngoài, chậm
f.key('K', 'shown', 1).put('K', [1.95, 2.95], headingTo([1.95, 2.95], [0.8, 2.5])).pose('K', 'Kết đỡ').face('K', 'SO_HAI', 1);
f.key('A', 'shown', 1).put('A', [1.22, 0.35, 0.1], 86).face('A', 'GAO_KHOC', 0.2).face('A', 'GIAN', 1);
f.cut([-1.95, 0.75, 0.8], [0.95, 1.95, 1.24], { shake: 0.006 }).curve('', 'rate', [[0, 0.3], [0.34, 0.3]]).go('A', [1.28, 1.82, 0.22], 0.36, 'linear').go('D', [0.86, 2.56], 0.36, 'linear').event('D', { hush: true }).event('A', { say: 'KHẢI!' }).wait(0.36);
f.hit(1, 0.12, 0.07); // chân An chạm cổ tay Đức
f.event('D', { hold: '' }).curve('', 'prop:dao', [[0, [1.52, 2.72, 1.2, 20]], [0.2, [1.95, 2.0, 2.0, 380]], [0.5, [2.7, 0.7, 2.2, 900]], [0.95, [3.55, -1.02, 0.98, 1710]]]);
f.pose('D', 'Kết trúng mặt').face('D', 'DAU_DON', 1).go('D', [0.1, 2.72], 0.5, 'out').go('A', [1.2, 2.3, 0], 0.34, 'in').wait(0.34);
f.event('A', { hush: true }).pose('A', 'Kết đáp đất').turn('A', [-0.7, 2.7], 0.22).wait(0.14);
f.pose('D', 'Kết văng').go('D', [-0.72, 2.74], 0.34, 'out');
f.dolly([-1.9, 0.6, 1.0], [0.1, 2.4, 0.9], 0.5).wait(0.12);
f.curve('', 'prop:thung_a', [[0, [0, 0, 0, 0]], [0.3, [-0.42, 0.12, 0, 0]]], 'out').curve('', 'prop:thung_b', [[0, [0, 0, 0, 0]], [0.18, [-0.35, 0.28, 0.05, 40]], [0.46, [-0.55, 0.52, -0.16, 90]]]).curve('', 'prop:thung_c', [[0, [0, 0, 0, 0]], [0.2, [-0.2, -0.3, 0.05, -70]], [0.52, [-0.3, -0.82, -0.42, -180]]]);
f.wait(0.2).pose('D', 'Kết ngồi bệt ngước').wait(0.4);
// lưỡi dao cắm phập xuống bàn
f.key('', 'prop:dao', [3.55, -1.02, 0.86, -90]).cut([2.75, -2.0, 1.12], [3.5, -1.05, 0.9], { zoom: 1.35 }).curve('', 'prop:dao', [[0, [3.55, -1.02, 0.86, -90]], [0.05, [3.55, -1.02, 0.86, -80]], [0.12, [3.55, -1.02, 0.86, -97]], [0.2, [3.55, -1.02, 0.86, -86]], [0.3, [3.55, -1.02, 0.86, -92]], [0.42, [3.55, -1.02, 0.86, -90]]]).curve('', 'impact', [[0, 0.35], [0.14, 0]]).wait(1.0);
// 1c. An chắn trước mặt Khải
f.put('A', [0.75, 1.75], 70).turn('A', [-0.6, 2.6], 0.01).pose('A', 'Kết thủ thế').face('A', 'GIAN', 0.9).put('K', [2.15, 2.7], -40).pose('K', '');
f.cut([-1.75, 1.3, 1.2], [0.6, 2.0, 1.25], { shake: 0.008 }).look('A', 'D').look('K', 'D').say('A', 'Mày điên hả Đức?!', { pause: 0.1 });
f.pose('D', 'Kết thủ thế').go('D', [-0.45, 2.45], 0.5).face('D', 'GIAN_UA_LE', 1);
f.cut([-0.35, 0.95, 1.4], [-0.42, 2.45, 1.38], { shake: 0.012 }).look('D', 'A').say('D', 'Mày tránh ra!', { for: 1.0, pause: 0 });
// nhịp 1: húc, đẩy lùi suốt gian kho. Cả hai vào chung một đường x = 0.55, An bên trái, Đức bên phải
const X = 0.55, side = (y, o = {}) => [[-2.75, y - 0.15, o.z ?? 1.12], [X, y, o.at ?? 1.05]];
f.put('A', [X, 1.25], 90).put('D', [X, 2.75], -90).cut(...side(1.55), { shake: 0.02 });
f.pose('D', 'Kết húc').go('D', [X, 1.8], 0.36, 'in').event('D', { say: 'TRÁNH RA!' }).wait(0.36).event('D', { hush: true });
f.hit(0.55, 0.4, 0.04).pose('A', 'Kết bị húc').face('A', 'GANG_SUC', 1).go('A', [X, -0.55], 0.85, 'out').go('D', [X, 0.02], 0.85, 'out').dolly(...side(-0.2), 0.85, { ease: 'out' }).wait(0.95);
f.pose('A', 'Kết thủ thế').go('A', [X, -0.75], 0.3).pose('D', 'Kết thủ thế').go('D', [X, 0.3], 0.3).wait(0.36);
// nhịp 2: Đức vung, An hụp, đấm bụng
f.pose('D', 'Kết đấm phải').go('D', [X, 0.12], 0.2).wait(0.1).pose('A', 'Kết né').wait(0.34);
f.pose('A', 'Kết đấm bụng').go('A', [X, -0.68], 0.2).wait(0.19).hit(0.8, 0.2, 0.06).pose('D', 'Kết trúng bụng').face('D', 'DAU_DON', 1).go('D', [X, 0.28], 0.25, 'out').wait(0.5);
// nhịp 3: Đức bật lên, đấm trúng mặt An
f.cut([-1.75, 0.55, 1.4], [X, -0.5, 1.2], { shake: 0.014 }).face('D', 'GAO_KHOC', 0.6).pose('D', 'Kết đấm phải').go('D', [X, 0.16], 0.22).wait(0.18).hit(0.85, 0.2, 0.06).pose('A', 'Kết trúng mặt').face('A', 'DAU_DON', 1).go('A', [X, -1.15], 0.4, 'out').wait(0.46);
// nhịp 4: một tràng, An chỉ đỡ
f.pose('A', 'Kết đỡ').face('A', 'NGHIEN_RANG', 1);
for (const [i, y] of [[0, -0.22], [1, -0.42], [2, -0.62]]) f.pose('D', i % 2 ? 'Kết đấm phải' : 'Kết đấm trái').go('D', [X, y - 0.02], 0.16).wait(0.17).hit(0.35, 0.6, 0.02).go('A', [X, y - 0.98], 0.18, 'out').wait(0.17);
// nhịp 5: An bắt được nắm tay. Đứng khựng
f.pose('D', 'Kết đấm phải').go('D', [X, -0.78], 0.16).wait(0.14).pose('A', 'Kết bắt đòn').go('A', [X, -1.62], 0.12).hit(0.5, 0.3, 0.05).wait(0.3);
f.cut([-0.75, -1.35, 1.42], [X, -1.22, 1.38], { zoom: 1.1, shake: 0.006 }).face('A', 'THO_DOC', 1).look('A', 'D').look('D', 'A').wait(0.5).say('A', 'Đủ chưa?', { pause: 0.35 }).face('D', 'THET_LEN', 1).say('D', 'CHƯA!', { for: 0.7, pause: 0 });
f.cut(...side(-0.5), { shake: 0.02 }).pose('A', 'Kết đạp').face('A', 'GANG_SUC', 1).wait(0.24).hit(1, 0.12, 0.08).pose('D', 'Kết văng').face('D', 'DAU_DON', 1).curve('D', 'place', [[0, [X, -0.78, 0]], [0.22, [X, 0.1, 0.22]], [0.52, [X, 1.55, 0]]]);
f.spot.D = [X, 1.55, 0]; f.dolly(...side(0.5), 0.55, { ease: 'out' }).wait(0.52).pose('D', 'Kết ngồi bệt').go('D', [X, 1.9], 0.35, 'out').hit(0.4, 0.5, 0.03);
for (let i = 2; i < 7; i++) f.curve('', 'prop:anh_' + (i + 1), [[0, [0, 0, 0, 0]], ...[1, 2, 3, 4, 5, 6].map(k => [0.17 * k, [0, 0, 0, (k % 2 ? 1 : -1) * (15 - k * 2) * (i % 2 ? 1 : -0.8)]]), [1.25, [0, 0, 0, 0]]], 'inout');
f.wait(0.6).pose('A', 'Kết đứng thở').wait(0.5);
// Khải đứng chết trân sau mấy tấm ảnh còn đang lắc
f.face('K', 'SO_HAI', 1).look('K', 'D').cut([0.85, 1.95, 1.5], [2.15, 2.7, 1.5], { zoom: 1.05, shake: 0.005 }).wait(1.3);
// nhịp cuối: hai đứa lao vào nhau
f.pose('D', 'Kết thủ thế').face('D', 'GAO_KHOC', 1).put('D', [X, 1.95], -90).put('A', [X, -1.5], 90).pose('A', 'Kết thủ thế').face('A', 'GANG_SUC', 1).cut(...side(0.2, { z: 0.85 }), { shake: 0.012 }).wait(0.35);
f.event('D', { say: 'AAAAA!' }).go('D', [X, 0.72], 0.55, 'in').go('A', [X, -0.42], 0.55, 'in').wait(0.4).pose('D', 'Kết đấm phải').wait(0.05).pose('A', 'Kết đấm trái').wait(0.1).event('D', { hush: true });
f.cut([-1.35, 0.2, 1.3], [X, 0.22, 1.32], { shake: 0.004 }).go('D', [X, 0.58], 0.16, 'linear').go('A', [X, -0.2], 0.16, 'linear').curve('', 'rate', [[0, 0.2], [0.16, 0.2]]).wait(0.14);
f.hit(1, 0.08, 0.09).pose('D', 'Kết trúng mặt').face('D', 'DAU_DON', 1).wait(0.12).pose('D', 'Kết xoay ngã').go('D', [X, 1.0], 0.35, 'out').wait(0.2).cut(...side(0.45, { z: 1.0, at: 0.9 }), { shake: 0.004 }).wait(0.2).pose('D', 'Kết ngồi bệt').go('D', [X, 1.35], 0.3, 'out').wait(0.45);
f.key('A', 'tempo', 1).key('D', 'tempo', 1).pose('A', 'Kết đứng thở').face('A', 'THO_DOC', 1).face('D', 'THO_DOC', 1).wait(2.4);

// 1d. Đức thua, giờ mới nói
const DC = [[-0.95, 0.45, 0.72], [X, 1.32, 0.7]], DF = [[-0.62, 0.72, 0.74], [X, 1.33, 0.74]], AC = [[-0.75, 1.0, 1.36], [X, -0.12, 1.48]], KC = [[0.75, 2.05, 1.4], [2.15, 2.7, 1.46]];
f.look('D', '').cut(...DC).dolly([-0.8, 0.52, 0.72], [X, 1.32, 0.7], 9, { ease: 'linear' });
f.face('D', 'CUOI_CHUA_CHAT', 1).wait(0.8).say('D', 'Hay quá ha. Thám tử.', { pause: 0.9 });
f.pose('D', 'Kết ngồi bệt ngước').look('D', 'K').face('D', 'CAM_HAN', 1).say('D', 'Mày lôi tao vô chuyện này.', { pause: 0.5 }).say('D', 'Tao phải mang theo nó suốt đời. Còn mày thì quên.', { pause: 0.7 });
f.pose('K', 'Kết gằm mặt').face('K', 'TAI_NHOT', 1).look('K', '').cut(...KC, { zoom: 1.15 }).wait(1.6);
f.cut(...DF).pose('D', 'Kết ngồi bệt chồm').face('D', 'GAT', 1).say('D', 'Quên xong rồi đi điều tra. Dở cái trò thám tử của mày ra, gõ cửa từng nhà, hỏi đứa nào hại Linh.', { pause: 0.5 });
f.face('D', 'CAM_HAN', 1).say('D', 'Mày biết tao đi kế bên mày mà tao nghe cái gì không?', { pause: 1.0 });
f.pose('D', 'Kết ngồi bệt').look('D', '').face('D', 'THAN_THO', 1).cut([-0.5, 1.7, 0.66], [X, 1.32, 0.7]).say('D', 'Mười một giờ năm mươi. Mày gọi cho tao. Mày nói: tao về tới rồi.', { pause: 0.5 }).cut(KC[0], [2.15, 2.7, 1.57], { zoom: 1.45 }).face('K', 'NGHEN', 1).say('D', 'Giọng mày bình thường lắm. Như đi mua bánh mì về.', { pause: 0.6 }).cut(...DF, { zoom: 1.3 }).face('D', 'CUOI_CHUA_CHAT', 0.9).say('D', 'Nghe là tao biết. Mà tao thà tin mấy bài tao viết làm nó chết. Mười ngón tay này nè.', { pause: 1.0 });
f.cut([-0.9, 3.35, 1.25], [X + 0.3, 1.2, 0.85]).pose('D', 'Kết ngồi bệt ngước').look('D', 'K').say('D', 'Bảy bữa sau mày ngồi ăn cháo, mày hỏi tao: Linh còn giận tao không?', { pause: 0.6 });
f.cut(...DF, { zoom: 1.5 }).face('D', 'NGHEN', 1).say('D', 'Tao nói: còn giận.', { pause: 0.6 }).face('D', 'KHOC_NAC', 0.9).say('D', 'Có hai chữ. Tao nuốt bảy năm, không trôi.', { pause: 1.0 });
f.cut(...KC, { zoom: 1.35 }).face('K', 'NGHEN', 1).wait(1.9);
f.cut(...side(0.45, { z: 1.0, at: 0.9 })).look('A', 'D').face('A', 'BUON', 0.8).say('A', 'Đủ rồi Đức.', { pause: 0.5 });
// chất vấn An
f.turn('D', -84, 0.4).pose('D', 'Kết ngồi bệt chồm').look('D', 'A').face('D', 'CUOI_CHUA_CHAT', 1).cut(...DF).say('D', 'Đủ? Còn mày nữa. Hồi đó mày ở đâu?', { pause: 0.4 });
f.cut(...AC).face('A', 'NE_TRANH', 1).pose('A', '').say('A', '…Tao đi phụ xe.', { pause: 0.6 });
f.cut(...DF).face('D', 'CAM_HAN', 1).say('D', 'Linh có nhờ mày mà. “Coi chừng thằng Khải giùm tui.” Mày có coi không?', { pause: 0.35 });
f.cut(...AC, { zoom: 1.15 }).face('A', 'CAM_HAN', 1).say('A', 'Im.', { pause: 0.4 });
f.cut([-0.35, 0.35, 0.95], [X, 1.32, 0.72]).face('D', 'THET_LEN', 1).say('D', '“Đứa nào đụng tụi mày, tao đập.” Câu đó đứa nào nói? Mày có về không An? Mày có về không?!', { pause: 0.05 });
// nắm cổ áo lôi dậy
f.cut(...side(0.7, { z: 1.15, at: 1.1 }), { shake: 0.01 }).face('A', 'THET_LEN', 1).go('A', [X, 0.62], 0.55, 'in').wait(0.42).pose('A', 'Kết húc').wait(0.3).pose('A', 'Kết nắm cổ áo').pose('D', 'Kết bị nắm cổ').turn('D', -90, 0.2).go('D', [X, 1.16], 0.4).face('D', 'DAU_DON', 0.7).event('A', { say: 'TAO BIỂU MÀY IM!' }).wait(0.6).cut([-0.62, 1.5, 1.5], [X, 0.72, 1.5], { shake: 0.012, zoom: 1.2 }).wait(1.0).event('A', { hush: true });
f.cut([-0.72, 0.35, 1.5], [X, 1.02, 1.45], { shake: 0.004 }).face('D', 'KHOC_NAC', 1).say('D', 'Nó đợi mày đó An. Tới lúc cuối nó cũng đợi.', { pause: 0.5 }).say('D', 'Rồi bữa nay mày bay vô đỡ dao. Đỡ cho ai? Cho thằng đó?', { pause: 0.3 });
f.cut([-0.62, 1.5, 1.5], [X, 0.72, 1.5], { shake: 0.006 }).pose('A', 'Kết giơ nắm đấm').face('A', 'NUOT_NUOC_MAT', 1).say('D', 'Đánh đi! Mày giỏi đánh lắm mà!', { pause: 1.3 });
// 1e. Khải gằm mặt bước tới
f.put('K', [2.0, 3.1]).turn('K', [1.3, 0.95], 0.01).cut([1.45, -0.2, 1.2], [1.8, 2.4, 1.22]).go('K', [1.22, 0.92], 3.2, 'linear').wait(2.5).turn('K', headingTo([1.22, 0.92], [X, 0.84]), 0.8).wait(0.9);
f.cut([-1.35, 1.2, 1.35], [0.75, 0.92, 1.32]).face('K', 'THAN_THO', 1).wait(0.7).say('K', 'Buông nó ra đi An.', { pause: 0.7 }).look('A', 'K').say('A', 'Mày tránh ra.', { pause: 0.7 }).say('K', 'Buông ra.', { pause: 0.9 });
f.pose('A', 'Kết đứng lặng').face('A', 'BUON', 1).go('A', [X, -0.1], 0.9).pose('D', 'Kết ngồi bệt').go('D', [X + 0.35, 1.75], 0.6, 'out').face('D', 'KHOC', 0.8).look('D', '').wait(0.9);
f.go('K', [X, 0.6], 1.1, 'linear').turn('K', -90, 0.9).wait(1.3);
// đấm yếu ớt
const KA = [[-1.2, 0.12, 1.36], [X, 0.2, 1.32]], KK = [[-0.42, -0.42, 1.36], [X, 0.62, 1.50]], AA = [[-0.42, 0.88, 1.4], [X, -0.2, 1.48]];
f.cut(...KA).pose('K', 'Kết đấm yếu').wait(0.75).say('K', 'Mày đánh tao đi An.', { pause: 0.5 });
f.pose('K', 'Kết gằm mặt').wait(0.45).pose('K', 'Kết đấm yếu').wait(0.7).say('K', 'Đánh đi.', { pause: 0.7 });
f.cut(...KK, { zoom: 1.35 }).face('K', 'CUOI_RUNG_RUNG', 1).say('K', 'Hồi đó mày đánh tao năm cái. Tao đứng dậy đủ năm.', { pause: 0.7 });
f.cut(...AA, { zoom: 1.1 }).face('A', 'NUOT_NUOC_MAT', 1).wait(1.5);
f.cut(...KA).pose('K', 'Kết đấm yếu').wait(0.7).pose('K', 'Kết tựa nắm tay').cut(...KK, { zoom: 1.5 }).face('K', 'KHOC_NAC', 1).say('K', 'Đánh đi. Coi Linh có tới tát mày, bảo vệ tao không.', { pause: 1.4 });
// 1f. Ba đứa im lặng
f.cut(...AA, { zoom: 1.4 }).face('A', 'KHOC_NAC', 1).wait(2.2).cut(...DF, { zoom: 1.1 }).face('D', 'NGHEN', 1).wait(2);
f.cut([-2.7, 0.7, 1.35], [1.1, 0.9, 1.15]).dolly([-3.05, 0.7, 1.4], [1.1, 0.9, 1.2], 7, { ease: 'linear' }).ramp('', 'mood', 0.6, 0.8, 5).wait(4).ramp('', 'fade', 0, 1, 2.6).wait(3);
f.save();

// ═════ 2. NGHĨA TRANG ═════ mộ quay mặt về -Y; bé Linh là vai thứ hai, Đức là người đứng nền
const MO = { title: 'Tới nhà', map: 'nghia_trang', then: 'pho', done: 'het', back: true }, KQ = [0, 0.3];
const m = new Film('ket_nghia_trang', MO, { K: { id: 'detective_pho', at: [0, -2.4], turn: 90 }, L: { id: 'linh_be', at: [-0.12, 0.16], turn: 90, shown: 0 }, A: { id: 'an', at: [0.5, -2.75], turn: 90 } });
m.key('', 'prop:no_trang', hide).key('', 'wind', 0.25).ramp('', 'fade', 1, 0, 3.4);
m.pose('K', 'Kết gằm mặt').face('K', 'CHUNG_LONG', 1).pose('A', 'Kết gằm mặt').face('A', 'CHUNG_LONG', 1);
m.cut([-1.0, -7.4, 1.9], [0.4, 0.6, 1.0]).dolly([-0.8, -6.4, 1.7], [0.35, 0.6, 1.0], 7, { ease: 'linear' }).wait(6);
m.cut([1.75, -0.95, 1.45], [0.62, -2.85, 1.42]).wait(1.4).voice('Đức: Năm nào tao cũng ra. Chưa năm nào dám vô tới đây.', { pause: 0.9 });
m.face('A', 'BUON', 1).say('A', 'Vô đi. Tụi tao đứng đây.', { pause: 0.7 });
m.cut([-3.0, -0.9, 1.15], [0.2, -0.8, 1.0]).go('K', KQ, 4.6, 'linear').dolly([-3.0, 0.1, 1.05], [0.2, 0.35, 0.9], 4.8, { ease: 'linear' }).wait(5.2);
m.cut([-0.75, -0.75, 1.5], [0, 1.1, 0.95]).wait(2.4); // qua vai: tấm bia
m.cut([1.5, 1.15, 1.2], [0, 0.28, 1.45]).face('K', 'NGHEN', 1).wait(1.3).say('K', 'Linh.', { pause: 1.1 }).say('K', 'Tui tới rồi.', { pause: 1.5 });
m.cut([-2.6, 0.35, 0.8], [0.1, 0.55, 0.72]).pose('K', 'Kết quỳ xuống').wait(1.7).pose('K', 'Kết quỳ').wait(1.6);
const LOW = [[1.25, 1.0, 0.72], [0.02, 0.36, 0.86]], TWO = [[-1.75, 1.05, 0.95], [-0.05, 0.12, 0.88]], GIRL = [[-0.95, 0.95, 0.95], [-0.2, -0.16, 0.98]], TOUCH = [[-1.1, 1.15, 1.05], [-0.05, 0.36, 0.86]];
const GAN = [[1.05, 1.0, 0.8], [0.12, 0.5, 0.9]];
m.cut(...LOW).face('K', 'NGHEN', 1).say('K', 'Tui đi hỏi hết người ta. Ai làm bà ra vậy, ai cũng hỏi.', { pause: 0.8 }).cut(...GAN, { zoom: 1.2 }).face('K', 'TAI_NHOT', 0.9).say('K', 'Còn một đứa tui không dám hỏi.', { pause: 1.3 });
m.face('K', 'KHOC_NAC', 1).pose('K', 'Kết quỳ gục').cut([-2.3, -0.5, 0.95], [0.1, 0.55, 0.55]).wait(1.4).say('K', 'Tui xin lỗi.', { pause: 0.9 }).say('K', 'Tui xin lỗi. Linh ơi, tui xin lỗi…', { pause: 1.4 });
// An, Đức quay mặt đi
m.cut([1.45, -1.25, 1.42], [0.78, -2.95, 1.42], { zoom: 1.05 }).face('A', 'NUOT_NUOC_MAT', 1).wait(2.6);
// mưa như đứng lại
m.cut([-2.1, 0.45, 0.8], [-0.05, 0.25, 0.68]).ramp('', 'wind', 0.25, 0.02, 2).ramp('', 'rate', 1, 0.7, 1.5).wait(1.2).pose('L', 'Kết vỗ vai').face('L', 'DIU_DANG', 0.9).ramp('L', 'shown', 0, 0.72, 2.6).wait(3);
m.key('', 'rate', 1).cut(...TOUCH).wait(0.7).say('L', 'Khải.', { for: 1.2, pause: 1.1 });
m.cut(...LOW).pose('K', 'Kết quỳ').face('K', 'SUNG_SO', 0.8).wait(1.6).pose('L', 'Kết chắp tay sau').put('L', [-0.2, -0.2]).cut(...TWO).pose('K', 'Kết quỳ ngước').face('K', 'NHEN_NHOM', 1).look('L', 'K').wait(1);
m.say('L', 'Coi bạn về tới nhà chưa.', { pause: 1.5 }).cut(...LOW).face('K', 'KHOC', 0.9).say('K', '…Chưa.', { pause: 0.6 }).say('K', 'Tui chưa về tới.', { pause: 0.9 });
m.cut(...GIRL).face('L', 'BINH_THUONG', 0.8).say('L', 'Bạn đi lâu dữ vậy.', { pause: 0.8 }).cut(...TWO).say('K', 'Tui đi lạc.', { pause: 1.2 });
m.cut(...GIRL, { zoom: 1.2 }).face('L', 'BUON', 0.7).say('L', 'Bữa đó tui đau lắm.', { pause: 1.6 });
m.cut(...LOW).pose('K', 'Kết quỳ').face('K', 'NGHEN', 1).wait(1.4).say('K', 'Tui biết.', { pause: 0.9 }).cut(...GAN, { zoom: 1.2 }).face('K', 'KHOC_NAC', 1).say('K', 'Giờ tui mới dám biết.', { pause: 1.3 });
m.cut(...GIRL).face('L', 'NGHIEM_NGHI', 0.5).say('L', 'Bạn kể cho người ta nghe hết chưa?', { pause: 0.6 }).cut(...TWO).say('K', 'Chưa. Còn phải đi kể nữa.', { pause: 0.8 });
m.face('L', 'DIU_DANG', 0.9).say('L', 'Vậy đi đi. Đừng có quên nữa.', { pause: 0.9 }).cut(...GIRL).say('L', 'Lần này tui không đi theo nữa nha.', { pause: 1.4 });
m.cut(...LOW).face('K', 'CUOI_RUNG_RUNG', 1).say('K', '…Ừ.', { pause: 1.3 });
// bé Linh quay đi, tan vào mưa
m.cut([1.7, 1.75, 1.35], [-0.2, -0.6, 0.9]).pose('L', '').turn('L', -90, 0.8).wait(0.8).go('L', [-0.35, -2.1], 4.2, 'linear').ramp('L', 'shown', 0.72, 0, 4).ramp('', 'wind', 0.02, 0.3, 4).wait(4.8);
m.key('', 'prop:no_trang', [0, 0, 0, 0]).cut([-0.75, 0.2, 1.55], [0.02, 1.17, 1.28], { zoom: 1.15 }).wait(3); // cái nơ trắng trên đầu bia
// đứng dậy
m.cut([-2.7, 0.1, 1.15], [0.1, 0.3, 0.95]).pose('K', 'Kết đứng dậy').face('K', 'QUYET_TAM', 0.6).wait(2.2).go('A', [0.55, -0.75], 1.8, 'linear').wait(2.1).look('A', 'K').cut([-1.5, 0.85, 1.5], [0.25, -0.15, 1.45]).say('A', 'Đi đâu?', { pause: 0.9 }).say('K', 'Tới chỗ phải tới.', { pause: 0.9 }).say('A', '…Ừ. Tao đi với mày.', { pause: 0.8 });
// nhìn qua đầu bia: ba đứa ra cổng
m.look('A', '').pose('K', '').pose('A', '').cut([0.5, 2.75, 1.85], [0.05, -1.2, 0.95]).turn('K', -90, 0.7).turn('A', -90, 0.7).wait(0.7).go('K', [-0.35, -5.6], 7.5, 'linear').go('A', [0.3, -5.9], 7.2, 'linear').wait(4.6).ramp('', 'fade', 0, 1, 3).wait(3.4);
m.save({ extras: [{ cast: 'duc', at: [1.1, -3.15], face: 90, act: 'CHAP_TAY', feel: 'BUON' }] });

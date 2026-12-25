// Sinh data/cutscene/chia_tay.json: Linh chia tay Khải giữa sân trường. Chạy: node scripts/dung_chia_tay.cjs rồi gõ lệnh load.
// Hai người đứng trên trục Y, quay mặt thẳng vào nhau. Máy chỉ đi trong nửa vòng tròn phía -X nên Khải luôn bên trái, Linh bên phải:
// muốn thấy mặt Linh thì máy vòng ra sau vai Khải (yaw dương), muốn thấy mặt Khải thì vòng ra sau vai Linh (yaw âm). Người không xoay theo máy.
const fs = require('fs'), path = require('path');
const END = 89, KHAI = -1, LINH = 1, MAT_K = 1.70, MAT_L = 1.56;

/* Mốc diễn. Hất tay nằm ngay trong câu "Giỡn quài, anh…": Khải còn đang cười thì bị cắt lời. */
const TOI = 13.1, NGUOC = 25.6, CHIA_TAY = 27.4, DUA = 34.4, GIO = 36.9, NAM = 38.1, HAT = 40.7, LY_DO = 51.4, NOI = 55.2, CUI = 71.4, QUAY = 77.8, DI = 78.7;

/* Cú máy. on: ngắm ai (-1 Khải, 1 Linh, số giữa là khoảng giữa); size: cỡ khung (m); h: độ cao ngắm; far: máy đứng cách bao xa;
   at: người nằm đâu trong khung (-1..1). Trong một cú máy đứng yên, để diễn viên diễn; chỉ cắt khi người xem cần thấy mặt kia. */
const cuts = [
  [0, { on: LINH, size: 7.5, h: 1.25, yaw: -16, pitch: 9, at: [0.3, -0.3] }],                     // sân trường, cô ấy một mình
  [5.0, { on: LINH, size: 1.15, h: MAT_L - 0.1, yaw: 28, pitch: -3, far: 3, at: [0.42, 0.12] }],     // mặt cúi gằm, khoảng trống bên trái là chỗ của người sắp tới
  [10.2, { on: LINH, size: 2.5, h: 1.22, yaw: 8, pitch: 3, far: 5.5, at: [0.36, 0] }],                               // anh đi vào khung, dừng lại, hỏi
  [16.8, { on: KHAI, size: 1.0, h: MAT_K - 0.11, yaw: -50, far: 3.2, at: [-0.26, 0.12] }],          // qua vai Linh: anh cười nói
  [22.8, { on: LINH, size: 0.95, h: MAT_L - 0.05, yaw: 50, far: 3.2, at: [0.28, 0.06] }],         // qua vai Khải: cô ngẩng lên, nói chia tay
  [30.2, { on: KHAI, size: 0.72, h: MAT_K - 0.05, yaw: -46, far: 3.2, at: [-0.2, 0.05] }],        // nụ cười khựng lại rồi cười xoà
  [35.9, { on: LINH, size: 1.85, h: 1.32, yaw: 9, pitch: 2, far: 5, at: [0.34, 0] }],                               // nắm tay, bị hất ra: một cú liền
  [41.9, { on: LINH, size: 0.62, h: MAT_L - 0.02, yaw: 48, far: 3, at: [0.18, 0.04] }],           // cô quát, tức tới ứa nước mắt
  [47.6, { on: KHAI, size: 0.72, h: MAT_K - 0.05, yaw: -46, far: 3.2, at: [-0.2, 0.05] }],        // anh đơ người
  [54.4, { on: LINH, size: 0.95, h: MAT_L - 0.07, yaw: 50, far: 3.2, at: [0.28, 0.08] }],
  [59.9, { on: KHAI, size: 0.36, h: MAT_K + 0.01, yaw: -44, far: 3, at: [-0.42, 0.05] }],          // chỉ còn đôi mắt: nghe câu "không còn yêu"
  [62.4, { on: LINH, size: 0.68, h: MAT_L - 0.03, yaw: 4, far: 3, at: [0.38, 0.05] }],              // mặt nghiêng, trước mặt là khoảng trống
  [67.4, { on: KHAI, size: 0.72, h: MAT_K - 0.08, yaw: -46, far: 3.2, at: [-0.2, 0.05] }],        // "do anh nghèo à", cúi mặt
  [73.9, { on: LINH, size: 0.72, h: MAT_L - 0.05, yaw: 48, far: 3, at: [0.2, 0.06] }],            // cô định nói, rồi thôi
  [77.6, { on: KHAI, size: 6.2, h: 1.25, yaw: -14, pitch: 8, at: [-0.3, -0.3] }]                  // cô bỏ đi, anh đứng lại
];
const shot = [], camera = [], frame = [];
for (const [t, c] of cuts) {
  const put = (track, v) => track.push({ t, v, ease: 'hold' });
  put(shot, [c.size, c.h, c.on]);
  put(camera, [c.yaw ?? 0, c.pitch ?? 2, c.far ?? 0]);
  put(frame, c.at ?? [0, 0]);
}

const k = (t, v, ease = 'smooth') => ({ t, v, ease }), off = t => ({ t, v: null });
const say = (t, chat) => ({ t, chat }), hush = t => ({ t, hush: true }), f = (t, face, extra = {}) => ({ t, face, ...extra });
const DO = { ham: 0.15, haKhoe: 0.3, mo: 1.4 }; // mắt mở trân, miệng hé quên khép
const LUOM = { muscles: { mo: 0.8 } }, UA = { muscles: { le: 0.9, mo: 0.85 } }; // nước mắt đầy quanh mắt, không chảy xuống
const NHAM = { mo: 0.5, nhinY: -0.8 };

const khai = {
  tracks: {
    turn: [k(0, 90), k(TOI, 90), k(TOI + 0.8, 82), k(END, 82)],
    move: [k(0, [0, 0], 'hold'), k(4.6, [0, 1], 'hold'), k(TOI, [0, 0], 'hold'), k(GIO - 0.1, [0, 1], 'hold'), k(GIO + 0.12, [0, 0], 'hold')],
    handRight: [k(GIO, [22, 92, 20]), k(NAM, [37, 99, 19]), k(NAM + 0.5, [37, 101, 19]), k(NAM + 0.9, [37, 98, 19]), k(NAM + 1.3, [37, 102, 19]), k(HAT, [37, 100, 19], 'out'),
      k(HAT + 0.2, [24, 108, 30]), k(HAT + 0.8, [27, 103, 26]), k(LY_DO, [27, 102, 26]), k(NOI, [25, 97, 24]), k(NOI + 5, [20, 86, 18]), off(NOI + 6)],
    watch: [k(0, 1), k(CUI, 1), k(CUI + 0.3, 0)], // con ngươi bám đúng mắt Linh cho tới lúc cúi mặt
    look: [k(TOI - 1, [90, 156, 0]), k(CUI, [90, 156, 0]), k(CUI + 1.4, [60, 100, 6]), off(CUI + 2.2)],
    'bone:HEAD': [k(0, [0, 0, 0]), k(TOI + 0.6, [5, 0, 4]), k(22, [4, 0, 4]), k(30.6, [3, 0, 3]), k(32, [-3, 0, 0]), k(33.8, [-2, 0, 0]), k(DUA, [3, 0, 6]), k(GIO, [5, 0, 6]), k(HAT, [5, 0, 6]), k(HAT + 0.22, [-6, 0, 0], 'out'),
      k(LY_DO - 0.6, [-4, 0, 0]), k(LY_DO + 0.6, [2, 0, 3]), k(67, [0, 0, 0]), k(CUI, [3, 0, 0]), k(CUI + 0.4, [0, 0, 0]), k(CUI + 2.3, [21, 0, -3]), k(END, [25, 0, -4])],
    'bone:NECK': [k(0, [0, 0, 0]), k(CUI + 0.4, [0, 0, 0]), k(CUI + 2.4, [9, 0, 0]), k(END, [10, 0, 0])],
    'bone:CHEST': [k(HAT, [0, 0, 0]), k(HAT + 0.25, [-4, 0, 0], 'out'), k(HAT + 2, [-2, 0, 0]), k(NOI, [0, 0, 0])]
  },
  poses: [{ t: GIO, name: 'Nắm tay người ta', parts: ['HAND_RIGHT'] }, { t: HAT, name: 'Tay hụt giữa chừng', parts: ['HAND_RIGHT'] }, { t: NOI + 6, name: '', parts: ['HAND_RIGHT'] }],
  events: [
    say(14.2, 'Sao dạ Linh? Sao hông ở trong lớp?'), say(17, 'Tụi nó chuẩn bị bày trò gì kìa.'),
    say(19.2, 'Tụi mình ra đây gặp riêng xíu, tụi nó ghẹo cho mà coi.'), hush(22.7),
    say(DUA, 'Em đùa anh đúng hông?'), hush(36.6), say(39, 'Giỡn quài, anh…'), hush(HAT - 0.05),
    say(LY_DO, 'Nhưng mà… lý do là gì?'), hush(54.2),
    say(68.6, 'Không hợp… do anh nghèo à…'), hush(72.6)
  ],
  faces: [
    f(0, 'CUOI_TUOI'), f(13.9, 'CUOI_HIP'), f(14.4, 'CUOI_TUOI'), f(16.8, 'CUOI_HIP', { amount: 0.8 }), f(19, 'CUOI_TUOI'), f(22.4, 'CUOI_HIP', { amount: 0.8 }), f(30.7, 'CUOI_TUOI', { amount: 0.75 }),
    f(31.5, 'NGAC_NHIEN', { amount: 0.55 }), f(33.3, 'NGAC_NHIEN', { amount: 0.45 }), // chưa hiểu, chưa tin
    f(DUA - 0.1, 'CUOI_TUOI', { amount: 0.8 }), f(36.6, 'CUOI_HIP', { amount: 0.85 }), f(39, 'CUOI_TUOI'), f(HAT, 'CUOI_TUOI'),
    f(HAT + 0.16, 'NGAC_NHIEN'), f(HAT + 0.9, 'SUNG_SO', { muscles: DO }), f(50.4, 'SUNG_SO', { muscles: DO }), f(51.2, 'RUNG_RUNG', { amount: 0.55 }), f(54.4, 'BUON'),
    f(59.4, 'BUON', { amount: 0.8 }), f(60.9, 'SUNG_SO', { amount: 0.8, muscles: { ham: 0.1 } }), f(63, 'SUNG_SO', { amount: 0.7 }), f(67.6, 'BUON', { amount: 0.8 }), f(CUI, 'BUON'), f(CUI + 0.4, 'RUNG_RUNG', { muscles: { toi: 0.33 } }), f(END, 'RUNG_RUNG', { muscles: { toi: 0.33 } })
  ]
};
const linh = {
  character: 'nurse_aodai', at: [0, 9.34],
  tracks: {
    turn: [k(0, -58), k(TOI - 1.2, -58), k(TOI + 0.6, -78), k(QUAY, -78), k(DI, 88), k(END, 88)],
    move: [k(0, [0, 0], 'hold'), k(DI, [0, 1], 'hold')],
    handLeft: [off(GIO + 0.2), k(NAM - 0.05, [-31, 97, 15]), k(NAM + 0.5, [-31, 99, 15]), k(NAM + 0.9, [-31, 96, 15]), k(NAM + 1.3, [-31, 100, 15]), k(HAT - 0.14, [-32, 97, 15], 'in'),
      k(HAT + 0.15, [-6, 114, 34], 'out'), k(HAT + 0.5, [16, 98, 28]), k(HAT + 1.2, [12, 84, 14]), off(HAT + 1.6)],
    watch: [k(NGUOC - 0.1, 0), k(NGUOC + 0.15, 1), k(64, 1), k(64.25, 0), k(66.3, 0), k(66.5, 1), k(75.7, 1), k(75.95, 0)], // mắt ngước trước, đầu theo sau; né đi khi nói câu không thật lòng
    look: [off(NGUOC - 0.5), k(NGUOC + 0.3, [-90, 170, 0]), k(64, [-90, 170, 0]), k(64.4, [-70, 130, 10]), k(66.2, [-70, 130, 10]), k(66.6, [-90, 168, 0]), k(75.6, [-90, 168, 0]), k(76, [-105, 40, -30]), k(77.4, [-105, 40, -30]), off(77.6)],
    'bone:HEAD': [k(0, [20, 0, 4]), k(8, [23, 0, 4]), k(NGUOC, [21, 0, 4]), k(NGUOC + 0.45, [0, 0, 2], 'out'), k(37, [2, 0, 2]), k(39.4, [6, 0, 2]), k(HAT - 0.2, [7, 0, 2]), k(HAT + 0.15, [-4, 0, -3], 'out'),
      k(44, [-2, 0, 0]), k(47, [2, 0, 2]), k(62, [2, 0, 2]), k(65, [7, 0, 3]), k(75.5, [2, 0, 3]), k(75.8, [0, 0, 3]), k(77.3, [18, 0, 4]), k(END, [16, 0, 0])],
    'bone:NECK': [k(0, [7, 0, 0]), k(NGUOC, [7, 0, 0]), k(NGUOC + 0.45, [0, 0, 0], 'out'), k(75.7, [0, 0, 0]), k(77.4, [6, 0, 0])],
    'bone:CHEST': [k(GIO, [0, 0, 0]), k(NAM, [-8, 0, 0]), k(HAT - 0.4, [-8, 0, 0]), k(HAT - 0.1, [-8, -5, 0], 'in'), k(HAT + 0.2, [-10, 11, 0], 'out'), k(HAT + 1.4, [-7, 0, 0]), k(56, [-3, 0, 0])] // lưng thẳng, giận mà không chúi
  },
  events: [
    say(CHIA_TAY, 'Mình chia tay đi.'), hush(30),
    say(HAT, 'Đủ rồi!'), say(42.1, 'Em nói là… mình chia tay đi!'), hush(45.2),
    say(NOI, 'Em muốn dừng lại.'), say(57.3, 'Đơn giản là… em không còn yêu anh nữa.'), say(62.6, 'Em muốn phát triển bản thân mình hơn…'), hush(66.8)
  ],
  faces: [
    f(0, 'BUON'), f(7.2, 'BUON', { muscles: NHAM }), f(8, 'BUON', { muscles: NHAM }), f(8.8, 'NUOT_NUOC_MAT', { amount: 0.4 }), f(10.4, 'BUON'), f(24.6, 'BUON', { muscles: NHAM }), f(NGUOC, 'BUON'), f(30.4, 'BUON'),
    f(35.8, 'NGHIEM_NGHI'), f(38.4, 'NGHIEM_NGHI'), f(39.6, 'GIAN', { amount: 0.8 }), // anh càng giỡn cô càng nóng
    f(HAT - 0.05, 'QUAT', { amount: 0.9 }), f(41.6, 'GIAN', LUOM), f(42.2, 'QUAT', LUOM), f(44.4, 'GIAN', LUOM), f(45.7, 'GIAN_UA_LE', UA), f(54.4, 'GIAN_UA_LE', UA), // tức quá, nước mắt tự ứa ra
    f(57, 'GIAN_UA_LE', UA), f(59.8, 'NUOT_NUOC_MAT', { amount: 0.7 }), f(63, 'NUOT_NUOC_MAT', { amount: 0.7 }), f(66, 'RUNG_RUNG'), f(73.8, 'RUNG_RUNG'), f(74.6, 'RUNG_RUNG', { muscles: { ham: 0.3, le: 0.9 } }), f(75.5, 'NUOT_NUOC_MAT', { muscles: { le: 1 } }), f(76, 'NUOT_NUOC_MAT', { muscles: { toi: 0.33, mo: 0.5 } }), f(END, 'NUOT_NUOC_MAT', { muscles: { toi: 0.33 } })
  ]
};
const doc = {
  seconds: END, map: 'san_truong', lead: 'detective_hs', back: true, start: [0, -9.9],
  tracks: { ...khai.tracks, shot, camera, frame, front: [k(0, 1, 'hold'), k(35.9, -1, 'hold'), k(41.9, 1, 'hold')],
    // cảnh trầm dần theo câu chuyện: câu chia tay, cú hất tay, "không còn yêu", rồi hai lần cúi mặt
    mood: [k(0, 0), k(CHIA_TAY, 0), k(CHIA_TAY + 2.5, 0.2), k(HAT, 0.2), k(HAT + 1.2, 0.32), k(57.3, 0.32), k(60, 0.48), k(CUI, 0.48), k(CUI + 2.3, 0.8), k(75.6, 0.8), k(77.5, 0.95, 'hold'), k(77.6, 0.55), k(END, 0.8)],
    fade: [k(0, 1, 'linear'), k(1.8, 0, 'hold'), k(86, 0, 'inout'), k(END - 0.1, 1, 'hold')],
    wind: [k(0, 450), k(2, 500), k(3.4, 1300), k(5.2, 700), k(7, 550), k(10.5, 800), k(13, 450), k(24, 400), k(26.4, 900), k(30, 450), k(40, 420), k(41.4, 1000), k(45, 500), k(55, 500), k(62, 550), k(72, 700), k(77.6, 1400), k(82, 1300), k(END, 900)] },
  events: khai.events, poses: khai.poses, faces: khai.faces, partner: linh
};
fs.writeFileSync(path.join(__dirname, '../data/cutscene/chia_tay.json'), JSON.stringify(doc, null, 1));

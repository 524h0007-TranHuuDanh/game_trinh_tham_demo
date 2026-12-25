// Sinh data/cutscene/anh_tho.json: Khải xách giỏ trái cây vô nhà cô Hạnh rồi thấy tấm ảnh trên bàn thờ.
// Chạy: node scripts/dung_anh_tho.cjs rồi gõ lệnh load; xem lại: cut.play anh_tho, tua: cut.seek <giây>.
// Trên hình chỉ có Khải; cô Hạnh, An, Đức là giọng ngoài khung (sự kiện voice). Bàn thờ ở phía +y, máy luôn đứng phía -x.
const fs = require('fs'), path = require('path');
const END = 84, X = 0.95, Y0 = -1.55, MAT = 1.70;
const k = (t, v, ease = 'smooth') => ({ t, v, ease }), hold = (t, v) => k(t, v, 'hold'), off = t => ({ t, v: null });
const say = (t, chat) => ({ t, chat }), hush = t => ({ t, hush: true }), voice = (t, voice) => ({ t, voice }), f = (t, face, extra = {}) => ({ t, face, ...extra });
const HANH = 'Cô Hạnh: ', AN = 'An: ';

/* Mốc diễn: đi tới, nhìn thấy, giỏ của An rớt, "nó tự đi", mở miệng được, quay về phía hành lang. */
const DI = 1.6, TOI = 5.1, THAY = 10.8, ROT = 29.2, TU_DI = 43.5, KHONG = 55.5, QUAY = 76.2;

/* aim: điểm máy ngắm (m, toạ độ map); bỏ trống là ngắm mặt Khải ở độ cao h. Ít cú, máy đứng yên trong từng cú. */
const cuts = [
  [0, { aim: [1.3, -0.1, 1.12], size: 5.6, yaw: 12, pitch: 11, far: 6.4 }],                       // vô nhà, còn đang cười nói
  [6.6, { size: 1.4, h: MAT - 0.12, yaw: -17, pitch: 1, far: 3, at: [-0.16, 0.04] }],            // tìm chỗ đặt giỏ, ngước lên
  [11.4, { aim: [1.2, 2.44, 1.44], size: 0.74, yaw: 63, pitch: 3, far: 2.3 }],                    // Linh đang cười
  [15.6, { aim: [1.13, 2.13, 1.14], size: 0.5, yaw: 60, pitch: 13, far: 2.1 }],                   // chén cơm, đôi đũa, ba cây nhang
  [18.6, { size: 0.64, h: MAT + 0.015, yaw: -19, pitch: 0, far: 2.9, at: [-0.14, -0.05] }],         // nụ cười không tắt được
  [ROT - 0.25, { aim: [0.55, 0.35, 0.16], size: 1.9, yaw: 14, pitch: 24, far: 3.6 }],             // cam lăn tới chân
  [34.4, { aim: [1.12, 1.75, 1.36], size: 1.75, yaw: 58, pitch: 4, far: 3.6 }],                   // sau lưng Khải, đối diện tấm ảnh
  [47.4, { size: 0.44, h: MAT + 0.02, yaw: -18, pitch: 0, far: 2.9, at: [-0.2, -0.08] }],         // lâu, chỉ có mặt nó
  [63.2, { aim: [1.2, 2.44, 1.44], size: 0.95, yaw: 63, pitch: 3, far: 2.3 }],
  [69.4, { aim: [1.5, 0.75, 1.1], size: 4.4, yaw: 10, pitch: 9, far: 6 }]                         // căn phòng, và lối vào hành lang
];
const shot = [], camera = [], frame = [], aim = [];
for (const [t, c] of cuts) {
  shot.push(hold(t, [c.size, c.h ?? 1.2, 0])); camera.push(hold(t, [c.yaw, c.pitch, c.far])); frame.push(hold(t, c.at ?? [0, 0]));
  aim.push(c.aim ? hold(t, c.aim) : off(t));
}

/* Hai tay ôm giỏ. Cùng một đường cho tay phải, tay trái và cái giỏ nên giỏ luôn nằm đúng giữa hai lòng bàn tay. Nghe tin thì tay sụp xuống dần. */
const om = [k(0, [31, 104, 0]), k(TOI, [31, 104, 0]), k(8.2, [32, 107, 0]), k(9.6, [38, 112, 0]), k(THAY - 0.1, [38, 112, 0]), k(THAY + 1.4, [35, 109, 0]), k(ROT, [34, 107, 0]), k(ROT + 0.25, [32, 109, 0], 'out'), k(ROT + 1.4, [33, 106, 0]),
  k(TU_DI, [33, 106, 0]), k(TU_DI + 5, [31, 99, 0]), k(KHONG, [31, 98, 0]), k(END, [30, 97, 0])];
const tay = (side, up) => om.map(({ t, v, ease }) => k(t, [v[0] - 1, v[1] + up, v[2] + side * 15.5], ease));

/* Cam: chạm đất, nảy, rồi lăn chậm dần. Góc lăn = quãng đường / bán kính để không trượt. */
const R = 0.043, tracks = {};
const cam = (i, dx, dy, start, dur, nay = 0.05) => {
  const deg = d => -d / R * 180 / Math.PI, at = u => 1 - (1 - u) ** 2.2, keys = [hold(0, [0, 0, -3, 0])];
  keys.push(k(start, [0, 0, 0.42, 0], 'linear'), k(start + 0.18, [dx * 0.05, dy * 0.05, 0, deg(dy * 0.05)], 'linear'), k(start + 0.27, [dx * 0.09, dy * 0.09, nay, deg(dy * 0.09)], 'linear'));
  for (let n = 1; n <= 14; n++) { const u = n / 14, p = 0.09 + 0.91 * at(u); keys.push(k(start + 0.36 + dur * u, [dx * p, dy * p, 0, deg(dy * p)], 'linear')); }
  tracks['prop:cam_' + i] = keys;
};
cam(1, 0.3, 2.86, ROT, 3.6); cam(2, -0.35, 2.3, ROT + 0.05, 3.2, 0.03); cam(3, 0.12, 1.75, ROT + 0.1, 2.7); cam(4, -0.6, 3.3, ROT + 0.02, 4.1, 0.06); cam(5, 0.5, 1.45, ROT + 0.08, 2.3, 0.02); cam(6, -0.15, 2.72, ROT + 0.22, 3.4);
tracks['prop:gio_an'] = [hold(0, [0, 0, -3, 0]), k(ROT - 0.1, [0, 0, 0.6, 0], 'linear'), k(ROT + 0.1, [0, 0.05, 0.06, -70], 'linear'), hold(ROT + 0.35, [0, 0.12, 0.06, -92])];
tracks['prop:gio_ban'] = [hold(0, [0, 0, -3, 0])]; // giỏ trên bàn trà là của lúc cảnh đã xong

const CHET = { ham: 0.12, mo: 1.25 }; // mắt mở trân, miệng quên khép
const doc = {
  seconds: END, map: 'nha_linh', lead: 'detective_nha', back: true, start: [X, Y0],
  tracks: {
    ...tracks, 'held:gio_khai': om, handRight: tay(1, 0), handLeft: tay(-1, 0),
    turn: [k(0, 90), k(TOI, 90), k(TOI + 0.7, 99), k(ROT + 12, 99), k(QUAY, 99), k(QUAY + 1.6, 150), k(END, 150)],
    move: [hold(0, [0, 0]), hold(DI, [0, 0.8]), hold(TOI, [0, 0])],
    look: [k(0, [60, 160, 60]), k(3.2, [60, 158, 60]), k(4.6, [100, 120, 0]), k(7.4, [105, 100, -20]), k(9.4, [100, 104, -24]), k(THAY - 0.4, [100, 104, -24]), k(THAY + 0.35, [106, 147, -25], 'out'), k(KHONG + 7, [106, 147, -25]), k(QUAY - 0.6, [100, 140, -25]), k(QUAY + 0.6, [60, 140, -190]), k(END, [40, 138, -200])],
    'bone:HEAD': [k(0, [0, 0, 0]), k(2.4, [-2, 0, 4]), k(5, [2, 0, 0]), k(7.4, [9, 0, 2]), k(THAY - 0.4, [9, 0, 2]), k(THAY + 0.4, [-2, 0, 0], 'out'), k(ROT + 0.05, [-1, 0, 0]), k(ROT + 0.22, [-4, 0, 1], 'out'), k(ROT + 1.4, [0, 0, 0]),
      k(TU_DI, [0, 0, 0]), k(TU_DI + 1.2, [-3, 0, 2]), k(KHONG - 1.2, [6, 0, 2]), k(KHONG, [2, 0, 0]), k(KHONG + 0.6, [1, -5, 0]), k(KHONG + 1.2, [1, 4, 0]), k(KHONG + 1.8, [1, 0, 0]), k(QUAY - 1.8, [12, 0, 0]), k(QUAY, [2, 0, 0]), k(END, [3, 0, 0])],
    'bone:CHEST': [k(0, [0, 0, 0]), k(THAY + 0.4, [-2, 0, 0], 'out'), k(ROT, [-1, 0, 0]), k(ROT + 0.2, [-4, 0, 0], 'out'), k(ROT + 2, [0, 0, 0]), k(TU_DI + 5, [6, 0, 0]), k(KHONG, [4, 0, 0]), k(KHONG + 0.7, [-1, 0, 0]), k(QUAY - 2, [5, 0, 0]), k(QUAY + 1, [2, 0, 0])],
    shot, camera, frame, aim,
    mood: [k(0, 0), k(THAY + 0.6, 0), k(THAY + 5, 0.3), k(TU_DI, 0.35), k(TU_DI + 5, 0.75), k(69.3, 0.75, 'hold'), k(69.4, 0.45), k(END, 0.6)],
    fade: [k(0, 1, 'linear'), k(1.4, 0, 'hold'), k(QUAY + 4.6, 0, 'inout'), hold(END - 0.1, 1)]
  },
  events: [
    voice(0.5, HANH + 'Vô nhà, vô nhà! Trời đất, sao ốm nhom vậy con.'), voice(3.7, HANH + 'Cô Thu còn đau lưng không?'), voice(5.9, ''),
    say(6.7, 'Dạ đỡ rồi bác. Bác còn bán chè hông?'), hush(9.4),
    voice(19.8, HANH + 'Tuần sau giỗ nó.'), voice(22.6, HANH + 'Bác tưởng tụi con nhớ ngày nên tới.'), voice(26.4, ''),
    voice(31, AN + 'Cô… cô nói cái gì?'), voice(33.4, ''),
    voice(35.6, HANH + 'Mẹ thằng Khải đi đám mà. Nói con bệnh nặng.'), voice(39.4, HANH + 'Bảy năm rồi con.'), voice(42, ''), voice(TU_DI, HANH + 'Nó tự đi.'), voice(TU_DI + 2.6, ''),
    say(KHONG, 'Không.'), hush(KHONG + 2), say(KHONG + 3.2, 'Linh không phải người như vậy.'), hush(KHONG + 6.6),
    voice(64.2, HANH + 'Bác cũng nghĩ vậy.'), voice(66.6, HANH + 'Mà không ai tin.'), voice(68.9, ''),
    voice(70.2, HANH + 'Đồ của nó bác còn để nguyên. Bác đọc không nổi.'), voice(74.2, HANH + 'Con lên coi đi.'), voice(76.8, '')
  ],
  faces: [
    f(0, 'CUOI_TUOI', { amount: 0.8 }), f(3.6, 'CUOI_TUOI', { amount: 0.8 }), f(5, 'CUOI_HIP', { amount: 0.8 }), f(6.6, 'CUOI_TUOI', { amount: 0.85 }), f(THAY, 'CUOI_TUOI', { amount: 0.8 }),
    // mắt đã biết mà miệng chưa biết: nụ cười ở nguyên đó, chỉ có mắt mở ra và thôi chớp
    f(THAY + 0.5, 'CUOI_TUOI', { amount: 0.75, muscles: { mo: 1.2 } }), f(18.6, 'CUOI_TUOI', { amount: 0.7, muscles: { mo: 1.3 } }), f(23, 'CUOI_TUOI', { amount: 0.62, muscles: { mo: 1.3 } }), f(26.5, 'CUOI_GUONG', { amount: 0.6, muscles: { mo: 1.3 } }),
    f(ROT, 'CUOI_GUONG', { amount: 0.5 }), f(ROT + 0.3, 'NGAC_NHIEN', { amount: 0.8 }), f(34.4, 'SUNG_SO', { muscles: CHET }), f(TU_DI, 'SUNG_SO', { muscles: CHET }), f(48.5, 'SUNG_SO', { muscles: CHET }),
    f(51.5, 'SUNG_SO', { amount: 0.8 }), f(54, 'BUON', { amount: 0.8 }), f(KHONG, 'BUON', { amount: 0.9 }), f(KHONG + 3, 'NGHIEM_NGHI', { amount: 0.7 }), f(KHONG + 5.6, 'RUNG_RUNG', { amount: 0.55 }), f(63, 'RUNG_RUNG', { amount: 0.6 }), f(70, 'BUON'), f(QUAY, 'BUON', { amount: 0.7 }), f(QUAY + 1.4, 'NHIN_TRAN', { amount: 0.8 }), f(END, 'NHIN_TRAN', { amount: 0.8 })
  ]
};
fs.writeFileSync(path.join(__dirname, '../data/cutscene/anh_tho.json'), JSON.stringify(doc, null, 1));

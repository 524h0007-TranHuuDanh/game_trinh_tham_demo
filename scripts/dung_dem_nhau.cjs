// Sinh data/cutscene/nhau_*.json: đêm sinh nhật Khải, người chơi đóng vai Khải.
// Chạy: node scripts/dung_dem_nhau.cjs rồi gõ load. Sửa lời ở đây rồi chạy lại, không sửa tay file sinh ra.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'data', 'cutscene');
const { savePoses } = require('./phim.cjs');

// ── dáng ngồi nhậu thêm: tay phải giữ lon, tay trái diễn ──
const NGOI = { hips: 0.56, shift: -13, footRight: [7, 0, 13], footLeft: [6, 0, 24], kneeRight: 32, kneeLeft: 30, grip: 0.55, gripLeft: 0.3 };
const LON_PHAI = { at: [-0.06, -0.55, 0.42], level: 0 };
const dang = (seconds, ...frames) => ({ seconds, frames: frames.map(([at, o]) => ({ t: at, ...NGOI, torso: [5, 9, 0], head: [3, 0, 0], handRight: LON_PHAI, handLeft: 'KNEE', ...o })) });
savePoses('Tiệc ', {
  'Tiệc kể': dang(1.8, [0, { torso: [5, 15, 0], handLeft: { at: [0.06, -0.3, 0.66] }, gripLeft: 0.1 }], [0.35, { torso: [5, 13, 3], head: [-4, 0, 4], handLeft: { at: [0.3, -0.12, 0.56] }, gripLeft: 0.05 }], [0.7, { torso: [5, 17, -2], head: [4, 0, -2], handLeft: { at: [0.12, -0.38, 0.6] }, gripLeft: 0.2 }]),
  'Tiệc nghiêng tới': dang(4, [0, { torso: [6, 30, 0], head: [-10, 0, 0] }], [0.5, { torso: [6, 32, 0], head: [-7, 0, 3] }]),
  'Tiệc ngửa cười': dang(0.7, [0, { torso: [3, -8, 2], head: [-22, 0, 5], handLeft: { on: 'BELLY' } }], [0.5, { torso: [3, 4, -2], head: [-12, 0, -3], handLeft: { on: 'BELLY' } }]),
  'Tiệc gãi đầu': dang(1.2, [0, { head: [12, 0, 10], handLeft: { on: 'NAPE' }, gripLeft: 0.35 }], [0.5, { head: [14, 0, 12], handLeft: { on: 'NAPE', by: [0, 3, 0] }, gripLeft: 0.6 }]),
  'Tiệc che mặt': dang(3, [0, { torso: [6, 26, 0], head: [26, 0, 0], handLeft: { on: 'EYES' }, gripLeft: 0.1 }], [0.5, { torso: [6, 28, 2], head: [28, 3, 0], handLeft: { on: 'EYES' }, gripLeft: 0.1 }]),
  'Tiệc chống cằm': dang(4, [0, { torso: [6, 24, 0], head: [2, 0, 9], handLeft: { on: 'CHIN' }, gripLeft: 0.5 }], [0.5, { torso: [6, 25, 0], head: [5, 0, 11], handLeft: { on: 'CHIN' }, gripLeft: 0.5 }]),
  'Tiệc nhún vai': dang(2, [0, { head: [-4, 0, 12], handLeft: { at: [0.34, -0.3, 0.42] }, gripLeft: 0 }], [0.5, { head: [-6, 0, 14], handLeft: { at: [0.36, -0.26, 0.42] }, gripLeft: 0 }]),
  'Tiệc quay đi': dang(4, [0, { torso: [-6, 6, -4], head: [16, -34, 4] }], [0.5, { torso: [-6, 8, -4], head: [20, -36, 4] }]),
  'Tiệc đập tay': dang(1.6, [0, { torso: [4, 8, 0], handLeft: { at: [0.1, -0.12, 0.5] }, gripLeft: 0.1 }], [0.14, { torso: [6, 28, 0], head: [-8, 0, 0], handLeft: { at: [0.02, -0.68, 0.7] }, gripLeft: 0.1 }], [0.6, { torso: [6, 24, 0], head: [-6, 0, 0], handLeft: { at: [0.04, -0.66, 0.68] }, gripLeft: 0.2 }]),
  'Tiệc cúi lấy bánh': dang(2, [0, { torso: [0, 32, 0], head: [-6, 0, 0], handRight: { at: [-0.1, -0.7, 0.5] }, handLeft: { at: [0.1, -0.7, 0.5] }, grip: 0.25, gripLeft: 0.25 }]),
  'Tiệc cụng': dang(3, [0, { torso: [6, 24, 0], head: [-4, 0, 0], handRight: { at: [-0.16, -0.2, 0.86], level: 0 } }]),
});

const ROLE = { K: 0, A: 1, D: 2 };
const TURN = { K: 0, A: 48, D: -48 };                     // Khải ngồi nhìn ra, hai đứa kia xoay vào bàn
const CHO = { K: [1.15, 0], A: [0.8, -0.66], D: [0.8, 0.66] };   // chỗ ngồi (m), khớp với ghế trong dung_ban_nhau.cjs
const DAU = 1.13;                                          // tầm mắt lúc ngồi (m)
const CHAM = [0.82, 0, 1.0];                              // điểm ba lon chạm nhau
const VOI = { K: [0.095, -0.11], A: [0.077, -0.035], D: [0.077, -0.04] };   // cổ tay đứng cách điểm đó {xa, cao} bao nhiêu để lon vừa chạm
const n2 = v => +v.toFixed(2);
/** Điểm trên bàn (m) đổi sang hệ cm quanh chỗ đứng của một người: ngang, cao, ra phía máy. */
const tu = (who, [x, y, z]) => [n2((y - CHO[who][1]) * 100), n2(z * 100), n2((CHO[who][0] - x) * 100)];
/** Góc máy đứng ở eye nhìn tới target. */
const nhin = (eye, target) => { const d = target.map((v, i) => v - eye[i]), far = Math.hypot(...d); return { cam: [n2(Math.atan2(d[1], d[0]) * 180 / Math.PI), n2(-Math.asin(d[2] / far) * 180 / Math.PI), n2(far)], aim: target }; };
const WIDE = [0, 14, 3.4], AIM = [0.85, 0, 0.76];
const BA = nhin([-1.35, 0, 1.42], [0.9, 0, 0.86]);
const CLOSE = { K: nhin([0.02, 0.04, 1.18], [1.1, 0, 1.07]), A: nhin([-0.1, 0.02, 1.18], [0.8, -0.64, 1.07]), D: nhin([-0.1, -0.02, 1.18], [0.8, 0.64, 1.07]) };
const LAY = nhin([-1.55, -0.1, 1.55], [0.85, -0.18, 0.76]);   // thấy cả gầm bàn lẫn mặt bàn lúc lấy bánh
const DOI = { KA: nhin([-0.95, 0.15, 1.3], [0.95, -0.34, 0.98]), KD: nhin([-0.95, -0.15, 1.3], [0.95, 0.34, 0.98]) };
const LON = { lon: { shape: 'can', size: [6.4, 11.5, 6.4], color: '#9aa6ae', at: [8.6, 5.4, 2.2], turn: [0, 180, -90], thumb: [6, 3.6, 8.6] } };

/** Một đoạn: viết lần lượt từng câu, từng cử chỉ; thời gian tự cộng dồn. */
class Scene {
  constructor(name) {
    this.name = name;
    this.t = 0;
    this.lanes = Object.fromEntries(Object.keys(ROLE).map(k => [k, { poses: [], events: [], faces: [], tracks: { turn: [], watch: [], gaze: [] } }]));
    this.camera = []; this.aim = []; this.extra = {};
    for (const who of Object.keys(ROLE)) {
      this.key(who, 'turn', TURN[who]);
      this.lanes[who].events.push({ t: 0, hold: 'lon' });
      this.pose(who, 'Nhậu cầm lon');
      this.face(who, 'MIM_CUOI', 0.6);
    }
    this.wide();
  }
  key(who, track, v) { (this.lanes[who].tracks[track] ??= []).push({ t: +this.t.toFixed(2), v, ease: 'hold' }); return this; }
  cut(cam, aim) { this.camera.push({ t: +this.t.toFixed(2), v: cam, ease: 'hold' }); this.aim.push({ t: +this.t.toFixed(2), v: aim, ease: 'hold' }); return this; }
  wide() { return this.cut(WIDE, AIM); }
  ba() { return this.cut(BA.cam, BA.aim); }
  doi(who) { return this.cut(DOI[who].cam, DOI[who].aim); }
  /** Đầu, cổ quay về một điểm trên bàn; null là thôi. */
  dau(who, at) { return this.key(who, 'look', at ? tu(who, at) : null); }
  nhinVao(who, other, k = 0.8) { // quay đầu k phần về phía người kia: không ngoái hẳn để mặt còn thấy được
    const a = CHO[who], b = CHO[other], truoc = [a[0] - 0.9, a[1] * (who === 'K' ? 1 : 0.6)];
    return this.dau(who, [truoc[0] + (b[0] - truoc[0]) * k, truoc[1] + (b[1] - truoc[1]) * k, DAU]);
  }
  tay(who, at) { return this.key(who, 'handRight', at ? tu(who, at) : null); }
  /** Ba (hay hai) lon chụm vào đúng một điểm, chạm, nảy ra, chạm lại. */
  cung(ai = ['K', 'A', 'D'], face = 'CUOI_TUOI') {
    const quanh = (who, r) => { const d = [CHAM[0] - CHO[who][0], CHAM[1] - CHO[who][1]], l = Math.hypot(...d); return [CHAM[0] - d[0] / l * r, CHAM[1] - d[1] / l * r, CHAM[2] + VOI[who][1]]; };
    this.ba();
    for (const who of ai) { this.pose(who, 'Tiệc cụng').face(who, face, 1).dau(who, CHAM).away(who); this.tay(who, quanh(who, VOI[who][0] + 0.07)); }
    this.wait(0.55);
    for (const who of ai) this.tay(who, quanh(who, VOI[who][0]));
    this.wait(0.45);
    for (const who of ai) this.tay(who, quanh(who, VOI[who][0] + 0.035));
    this.wait(0.18);
    for (const who of ai) this.tay(who, quanh(who, VOI[who][0]));
    this.wait(0.9);
    for (const who of ai) { this.tay(who, null).dau(who, null); this.pose(who, 'Nhậu cầm lon'); }
    return this;
  }
  /** Đổi mặt nhiều người một lúc: { A: 'CUOI_HIP', D: ['BUON', 0.6] }. */
  mat(faces = {}) { for (const [who, f] of Object.entries(faces)) this.face(who, ...[].concat(f).length > 1 ? f : [f, 1]); return this; }
  close(who) { return this.cut(CLOSE[who].cam, CLOSE[who].aim); }
  wait(s) { this.t += s; return this; }
  pose(who, name) { this.lanes[who].poses.push({ t: +this.t.toFixed(2), name }); return this; }
  face(who, face, amount = 1) { this.lanes[who].faces.push({ t: +this.t.toFixed(2), face, amount }); return this; }
  act(who, act) { this.lanes[who].events.push({ t: +this.t.toFixed(2), act }); return this; }
  look(who, other) { this.key(who, 'gaze', ROLE[other]); return this.key(who, 'watch', 1); }
  away(who) { return this.key(who, 'watch', 0); }
  /** who nói text; hai người kia quay sang nhìn. o: pose, face, close, doi, toi (nói với ai), react (mặt người nghe), pause. */
  say(who, text, o = {}) {
    if (o.pose) this.pose(who, o.pose);
    if (o.face) this.face(who, o.face, o.amount ?? 1);
    if (o.doi) this.doi(o.doi); else if (o.close || (o.face && o.wide !== true)) this.close(who); else if (o.wide !== false) this.ba();
    for (const other of Object.keys(ROLE)) if (other !== who) { this.look(other, who); this.nhinVao(other, who); }
    const toi = o.toi ?? (who === 'K' ? 'A' : 'K');
    this.look(who, toi); this.nhinVao(who, toi, o.close ? 0.45 : 0.75);
    this.lanes[who].events.push({ t: +this.t.toFixed(2), say: text });
    const dai = o.for ?? 1.1 + text.length * 0.055;
    if (o.react) {
      this.wait(dai * 0.55).mat(o.react);
      const nghe = Object.keys(o.react).find(k => k !== who);
      if (nghe && dai > 2.4) { this.wait(dai * 0.45 - 0.2); this.close(nghe).dau(nghe, null).wait(1.3); } else this.wait(dai * 0.45);
    } else this.wait(dai);
    this.lanes[who].events.push({ t: +this.t.toFixed(2), hush: true });
    if (o.pose && !o.keep) this.pose(who, 'Nhậu cầm lon');
    return this.wait(o.pause ?? 0.35);
  }
  /** Cả bàn cùng làm một cử chỉ. */
  all(pose, seconds, face) {
    this.ba();
    for (const who of Object.keys(ROLE)) { this.pose(who, pose === 'Nhậu vỗ đùi' && who === 'D' ? 'Tiệc ngửa cười' : pose); if (face) this.face(who, face, 1); this.nhinVao(who, who === 'K' ? 'A' : 'K', 0.6); if (pose === 'Nhậu uống') this.dau(who, null); }
    this.wait(seconds);
    for (const who of Object.keys(ROLE)) this.pose(who, 'Nhậu cầm lon');
    return this;
  }
  save(o = {}) {
    const lane = (who) => { const l = this.lanes[who], tracks = Object.fromEntries(Object.entries(l.tracks).filter(([, k]) => k.length)); return { tracks, poses: l.poses, events: l.events, faces: l.faces }; };
    const khai = lane('K');
    khai.tracks.camera = this.camera;
    khai.tracks.aim = this.aim;
    Object.assign(khai.tracks, this.extra);
    const doc = {
      seconds: +Math.max(1, this.t + 0.3).toFixed(2), map: 'ban_nhau', lead: 'detective_pho', start: [1.15, 0], then: 'phong_khai', ...o.setting,
      things: LON, ...khai,
      partner: { character: 'an', at: [-0.35, -0.66], ...lane('A') },
      third: { character: 'duc', at: [-0.35, 0.66], ...lane('D') },
    };
    if (o.choices) doc.choices = o.choices.map(([id, text, next]) => ({ id, text, next }));
    fs.writeFileSync(path.join(OUT, this.name + '.json'), JSON.stringify(doc, null, 1) + '\n');
  }
}

/** Cử chỉ lúc nào cũng làm được khi đang đợi: diễn xong quay về đúng các câu đang chọn. */
const GESTURES = [['cung', 'Cụng ly', 'nhau_cung'], ['dui', 'Vỗ đùi cười', 'nhau_dui'], ['ho', 'Hò lên', 'nhau_ho'], ['doi_d', '(Ghé ngồi xổm cạnh Đức)', 'nhau_doi_d'], ['doi_a', '(Ghé ngồi xổm cạnh An)', 'nhau_doi_a']];
// chỗ ngồi tính từ chỗ của Khải (start); KE là chỗ ngồi xổm sát ghế đứa kia
const KE = { A: [-0.37, -1.16, 0], D: [-0.37, 1.16, 0] };
const ask = (...lines) => [...lines, ...GESTURES];
const FLIRT = ['tha', '(Thả thính An cho vui)', 'nhau_tha'];
const hidden = (t, up) => [{ t: 0, v: [0, 0, up ? 0 : -1.6, 0], ease: 'hold' }, ...(t === undefined ? [] : [{ t, v: [0, 0, 0, 0], ease: 'hold' }])];

let s;
// ── 1. Tới nơi, hai đứa nín bặt, rồi bánh kem ─────────────────────
const BANH = [0.53, -0.02, 0.4];                                       // chỗ bánh nằm trên bàn (tâm đáy)
/** Đường của bánh: lệch khỏi chỗ trên bàn; hai tay An đi theo đúng đường đó. */
const banh = (s, off, ease = 'inout', cam = true) => {
  const at = BANH.map((v, i) => v + off[i]);
  s.extra['prop:banh_kem'].push({ t: n2(s.t), v: [...off.map(n2), 0], ease });
  if (!cam) return s;
  const d = [at[0] - CHO.A[0], at[1] - CHO.A[1]], l = Math.hypot(...d), phai = [-d[1] / l * 0.13, d[0] / l * 0.13], cao = at[2] + 0.04;
  s.tay('A', [at[0] + phai[0], at[1] + phai[1], cao]);
  s.key('A', 'handLeft', tu('A', [at[0] - phai[0], at[1] - phai[1], cao]));
  return s;
};
s = new Scene('nhau_1');
s.extra['prop:banh_kem'] = hidden();
s.wait(1.2);
s.say('K', 'Ê, tao tới rồi nè.', { face: 'CUOI_KHOAI', pose: 'Tiệc kể', toi: 'D' });
s.ba().mat({ A: 'NE_TRANH', D: 'CUOI_CHE', K: 'CUOI_KHOAI' }).pose('A', 'Tiệc nghiêng tới').pose('D', 'Tiệc quay đi').look('A', 'D').look('D', 'A').nhinVao('A', 'D').dau('D', null).wait(1.8);
s.say('K', '…Sao nín hết vậy? Có chuyện gì hả?', { face: 'KHO_HIEU', close: 'K', pose: 'Tiệc gãi đầu', react: { A: 'NE_TRANH', D: 'CUOI_CHE' } });
// An đặt lon, cúi xuống gầm bàn, bưng bánh ra rồi đưa lên bàn
s.cut(LAY.cam, LAY.aim).pose('A', 'Tiệc cúi lấy bánh').mat({ A: 'CUOI_KHAY', K: 'NGHI_NGO' }).look('K', 'A').dau('K', [0.5, -0.5, 0.3]).dau('A', [0.2, -0.3, 0.55]).away('A');
s.lanes.A.events.push({ t: n2(s.t), hold: '' });
banh(s, [0.03, -0.42, -0.38], 'hold', false);
s.tay('A', [0.6, -0.5, 0.18]).key('A', 'handLeft', tu('A', [0.5, -0.36, 0.18]));
s.wait(0.7);
banh(s, [0.03, -0.42, -0.38]); s.wait(0.75);
banh(s, [0.02, -0.5, -0.12]); s.wait(0.55);
banh(s, [0, -0.44, 0.14]); s.mat({ K: 'SOC', A: 'CUOI_KHOAI', D: 'HAO_HUNG' }).look('D', 'K').nhinVao('D', 'K').pose('D', 'Tiệc đập tay').dau('K', [0.53, -0.3, 0.55]).wait(0.6);
banh(s, [0, -0.2, 0.15]); s.wait(0.45);
banh(s, [0, 0, 0.02]); s.wait(0.5);
banh(s, [0, 0, 0]); s.wait(0.3);
s.tay('A', null).key('A', 'handLeft', null);
s.lanes.A.events.push({ t: n2(s.t), hold: 'lon' });
s.ba().pose('A', 'Nhậu hò').pose('D', 'Nhậu hò').mat({ A: 'HAO_HUNG', D: 'CUOI_HA_HA', K: 'SOC' }).look('A', 'K').nhinVao('A', 'K').wait(0.5);
s.say('A', 'SINH NHẬT VUI VẺ, THẰNG ÔNG NỘI!', { face: 'HAO_HUNG', pose: 'Nhậu hò', for: 2.4, keep: true, react: { K: 'SOC' } });
s.pose('D', 'Nhậu cầm lon').pose('A', 'Nhậu cầm lon').close('K').face('K', 'QUE_DO', 1).pose('K', 'Tiệc che mặt').dau('K', null).wait(1.6);
s.pose('K', 'Nhậu cầm lon').mat({ K: 'CUOI_RUNG_RUNG' }).wait(0.4);
s.save({ choices: [['het_hon', '“Đụ má, hết hồn.”', 'nhau_2a'], ['tuong', '“Tụi bây làm tao tưởng có chuyện gì.”', 'nhau_2b']] });

for (const [name, mine, reply] of [
  ['nhau_2a', 'Đụ má, hết hồn.', 'Hết hồn là còn sống. Thổi lẹ đi, sáp chảy vô kem kìa.'],
  ['nhau_2b', 'Tụi bây làm tao tưởng có chuyện gì.', 'Có chứ. Chuyện mày hai mươi sáu tuổi mà còn ở trọ.']]) {
  s = new Scene(name);
  s.extra['prop:banh_kem'] = hidden(undefined, true);
  s.say('K', mine, { face: 'QUE_DO', close: 'K', pose: name === 'nhau_2a' ? 'Tiệc ngửa cười' : 'Tiệc gãi đầu' });
  s.say(name === 'nhau_2a' ? 'D' : 'A', reply, { face: 'CHOC_QUE', doi: name === 'nhau_2a' ? 'KD' : 'KA', pose: 'Tiệc kể', react: { K: 'CUOI_HA_HA' } });
  s.say('A', 'Nè. Hai mươi sáu. Dzô cái coi!', { face: 'HAO_HUNG', close: 'A' });
  s.say('A', 'Một, hai, ba… DZÔ!', { face: 'HAO_HUNG', pose: 'Tiệc đập tay', for: 1.7 });
  s.cung();
  s.all('Nhậu uống', 2.2, 'LIM_DIM');
  s.say('D', 'Rồi, ông streamer, dạo này sao? Còn ai coi không?', { face: 'CHOC_QUE' });
  s.save({ choices: ask(['stream', '“Còn chớ. Tối qua phá xong một vụ.”', 'nhau_3a'], FLIRT, ['an', '“Tao thì vậy hoài. Tiệm mày sao rồi An?”', 'nhau_3b']) });
}

// ── 2. Chuyện công việc bây giờ ───────────────────────────────────
s = new Scene('nhau_3a');
s.say('K', 'Còn chớ. Tối qua ba trăm mười hai đứa ngồi coi tao phá án.', { face: 'TU_HAO', pose: 'Tiệc kể', react: { A: 'SOC', D: 'TRET_MOI' } });
s.say('K', 'Ông chồng khai đi mua thuốc. Mà bả không hút, ổng cũng không hút. Vậy mua cho ai?', { face: 'SUY_TU', close: 'K', pose: 'Tiệc chống cằm', react: { A: 'KHO_HIEU' } });
s.say('A', 'Ờ ha… Rồi sao? Ai giết?', { face: 'CHUNG_HUNG', close: 'A', pose: 'Tiệc nghiêng tới' });
s.say('K', 'Ổng chớ ai. Mấy thằng giết người hay quay lại tỏ ra lo lắng lắm.', { face: 'TU_HAO', pose: 'Tiệc nhún vai', react: { D: 'LIEC_XEO' } });
s.face('D', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.2).pose('D', 'Nhậu cầm lon');
s.say('D', 'Mày rành quá ha.', { face: 'LIEC_XEO', close: 'D', pose: 'Tiệc chống cằm', react: { K: 'CHUNG_HUNG' } });
s.say('A', 'Nó coi mấy cái đó riết rồi nghĩ y chang tụi nó. Ghê thiệt.', { face: 'CUOI_HA_HA', pose: 'Nhậu vỗ đùi' });
s.say('D', 'Còn tao thì ngồi viết quảng cáo nước rửa chén. “Sạch tới mức quên luôn chuyện cũ.”', { face: 'TRET_MOI', pose: 'Tiệc che mặt', doi: 'KD', react: { K: 'CUOI_HA_HA' } });
s.all('Nhậu vỗ đùi', 1.6, 'CUOI_HIP');
s.save({ choices: ask(['chot', '“Nhắc chuyện cũ… nhớ cái nhà vệ sinh không?”', 'nhau_4a'], ['co', '“Ê, bà chủ nhiệm lớp mình còn dạy không?”', 'nhau_4b']) });

s = new Scene('nhau_3b');
s.say('K', 'Tao thì vẫn vậy, tối lên sóng, sáng ngủ. Còn tiệm mày sao rồi?', { face: 'CUOI_KHOAI', pose: 'Tiệc nhún vai' });
s.say('A', 'Đông chớ. Bữa có thằng đem chiếc Dream vô, nói thay nhớt. Mở ra là sắp rớt cả cái máy.', { face: 'CUOI_KHOAI', pose: 'Tiệc kể', doi: 'KA', react: { D: 'CHOC_QUE' } });
s.say('D', 'Rồi mày chém nó bao nhiêu?', { face: 'CHOC_QUE', pose: 'Tiệc nghiêng tới', toi: 'A' });
s.say('A', 'Lấy đúng tiền nhớt với hai con ốc. Tao mà chém ai.', { face: 'NGHIEM_NGHI', close: 'A', pose: 'Tiệc đập tay', toi: 'D' });
s.say('D', 'Mặt mày xăm vầy, khách nó đưa dư cũng không dám đòi lại.', { face: 'CHOC_QUE', pose: 'Tiệc kể', toi: 'A', react: { K: 'CUOI_HA_HA', A: 'QUE_DO' } });
s.say('A', 'Thì tao rượt theo tao trả! Nó tưởng bị đòi nợ, chạy muốn sút dép!', { face: 'HAO_HUNG', pose: 'Nhậu hò' });
s.all('Nhậu vỗ đùi', 1.8, 'CUOI_HIP');
s.save({ choices: ask(['chot', '“Hồi nhỏ mày đâu có hiền vậy. Nhớ cái nhà vệ sinh không?”', 'nhau_4a'], ['co', '“Ê, bà chủ nhiệm lớp mình còn dạy không?”', 'nhau_4b']) });

// ── 3. Hồi đó ─────────────────────────────────────────────────────
s = new Scene('nhau_4a');
s.say('K', 'Nhớ cái nhà vệ sinh lớp Bốn không?', { face: 'CHOC_QUE', pose: 'Tiệc nghiêng tới', close: 'K', react: { A: 'QUE_DO', D: 'CUOI_KHOAI' } });
s.say('A', 'Thôi má ơi. Tới sinh nhật cũng moi ra.', { face: 'QUE_DO', pose: 'Nhậu gục' });
s.say('D', 'Nó chốt cửa, xách xô nước dội qua vách. Tao đứng trong đó run như cầy sấy.', { face: 'HOAI_NIEM', close: 'D', pose: 'Tiệc kể', react: { K: 'CUOI_HA_HA', A: 'QUE_DO' } });
s.say('D', 'Rồi thằng này, ốm như cây tăm, đi tới. “Mở cửa.” Có hai chữ.', { face: 'DIU_DANG', pose: 'Tiệc chống cằm', close: 'D', react: { K: ['DIU_DANG', 1] } });
s.say('A', 'Tao đấm nó năm cái. Năm cái nó đứng dậy đủ năm. Đánh mà tao run tay luôn á.', { face: 'HOAI_NIEM', close: 'A', pose: 'Tiệc đập tay', react: { K: 'CUOI_HA_HA', D: 'CUOI_KHOAI' } });
s.say('K', 'Tao đâu có đánh lại được cái nào.', { face: 'CUOI_HA_HA', pose: 'Nhậu vỗ đùi' });
s.say('A', 'Ờ. Mày chỉ không chịu để đứa nào bị nhốt. Cái đó mới ghê.', { face: 'DIU_DANG', pose: 'Tiệc nghiêng tới', close: 'A', react: { K: 'CUOI_RUNG_RUNG' } });
s.say('A', 'Rồi bị một đứa con gái nhào vô tát cái bốp, tao đứng im re…', { face: 'CUOI_KHOAI', pose: 'Tiệc kể', react: { K: 'CUOI_HA_HA', D: 'CHUNG_LONG' } });
s.face('D', 'BINH_THUONG').face('A', 'NGAP_NGUNG').away('D').look('A', 'K').wait(1.8);
s.say('A', '…Ờ. Cóc ngâm. Ba bữa sau tao đem cóc ngâm qua xin lỗi, nhớ hông?', { face: 'CUOI_CHE', pose: 'Tiệc gãi đầu', doi: 'KA', react: { K: 'CUOI_RUNG_RUNG' } });
s.say('D', 'Vì bịch cóc ngâm.', { face: 'CUOI_RUNG_RUNG', pose: 'Tiệc kể' });
s.cung(undefined, 'DIU_DANG');
s.all('Nhậu uống', 2.2, 'LIM_DIM');
s.save({ choices: ask(['nua', '“Còn cái kính quấn băng keo của mày nữa.”', 'nhau_5'], ['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

s = new Scene('nhau_4b');
s.say('K', 'Bà chủ nhiệm lớp mình còn dạy không ta?');
s.say('D', 'Về hưu rồi. Tết tao gặp ngoài chợ, bả hỏi: “Cái thằng ngủ trong giờ Văn đâu?”', { face: 'CUOI_KHOAI', pose: 'Tiệc kể', doi: 'KD', react: { K: 'QUE_DO' } });
s.say('A', 'Là mày đó Khải! Ngủ mà bị kêu dậy, đứng lên đọc luôn bảng cửu chương!', { face: 'CUOI_HA_HA', pose: 'Tiệc đập tay', react: { K: 'QUE_DO', D: 'CUOI_HA_HA' } });
s.say('K', 'Tại tao tưởng giờ Toán.', { face: 'QUE_DO', pose: 'Tiệc gãi đầu', close: 'K', react: { A: 'CUOI_HA_HA', D: 'CUOI_HA_HA' } });
s.all('Nhậu vỗ đùi', 1.8, 'CUOI_HIP');
s.say('D', 'Bả còn hỏi tụi mày còn chơi chung không. Tao nói còn, bốn đứa…', { face: 'MIM_CUOI', pose: 'Tiệc kể', react: { A: 'NE_TRANH', K: 'CHUNG_LONG' } });
s.face('D', 'NGAP_NGUNG').face('A', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.3).pose('D', 'Nhậu cầm lon');
s.say('D', 'Tao nói còn. Còn y nguyên.', { face: 'CHUNG_LONG', close: 'D', pose: 'Tiệc quay đi', react: { K: 'CHUNG_LONG' } });
s.save({ choices: ask(['nua', '“Còn cái kính quấn băng keo của mày nữa.”', 'nhau_5'], ['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

s = new Scene('nhau_5');
s.say('K', 'Còn cái kính quấn băng keo trong của mày nữa. Đeo từ lớp Sáu tới lớp Chín.', { face: 'CHOC_QUE', pose: 'Tiệc kể', toi: 'D', doi: 'KD', react: { D: 'QUE_DO' } });
s.say('D', 'Nghèo mà. Với lại có đứa dán giùm tao. Dán khéo lắm, tao không nỡ thay.', { face: 'CUOI_RUNG_RUNG', pose: 'Tiệc gãi đầu', close: 'D', react: { K: 'CUOI_RUNG_RUNG' } });
s.say('A', 'Ai dán?', { face: 'KHO_HIEU', pose: 'Tiệc nghiêng tới', toi: 'D', react: { D: 'CHUNG_LONG' } });
s.face('D', 'BUON').away('D').wait(1.4);
s.say('D', 'Quên rồi. Uống đi.', { face: 'NE_TRANH', pose: 'Tiệc quay đi', close: 'D' });
s.cung(undefined, 'BINH_THUONG');
s.all('Nhậu uống', 2.4, 'LIM_DIM');
s.save({ choices: ask(['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

// ── 4. Lon thứ mười mấy ───────────────────────────────────────────
s = new Scene('nhau_6');
s.face('K', 'CHUNG_LONG').face('A', 'NGA_NGA').face('D', 'NGA_NGA').pose('K', 'Nhậu xoay lon').pose('D', 'Nhậu gục').away('A').away('D').wait(3.2);
s.say('A', 'Lon thứ mấy rồi ta… Mười bốn? Mười lăm?', { face: 'NGA_NGA' });
s.close('K').pose('K', 'Nhậu xoay lon').face('K', 'HOAI_NIEM').wait(2.4);
s.save({ choices: [['linh', '“Không biết Linh giờ sao ha.”', 'nhau_7'], ['thoi', '“…Thôi. Không có gì.”', 'nhau_6b']] });

s = new Scene('nhau_6b');
s.say('K', '…Thôi. Không có gì.', { face: 'NE_TRANH', close: 'K', pose: 'Tiệc quay đi' });
s.say('A', 'Cái mặt đó mà không có gì. Nói đại đi.', { face: 'LO_LANG', pose: 'Tiệc nghiêng tới', doi: 'KA', react: { K: 'CHUNG_LONG' } });
s.wait(1.2);
s.save({ choices: [['linh', '“Không biết Linh giờ sao ha.”', 'nhau_7']] });

s = new Scene('nhau_7');
s.say('K', 'Không biết Linh giờ sao ha.', { face: 'CHUNG_LONG', close: 'K', pause: 1.2, pose: 'Tiệc chống cằm', react: { A: 'LO_LANG', D: 'LIEC_XEO' } });
s.close('D').face('D', 'KHO_CHIU').pose('D', 'Nhậu đặt mạnh').wait(0.9);
s.say('D', 'Lại nữa. Đụ mẹ, bảy năm rồi đó mày.', { face: 'GAT', close: 'D', pose: 'Tiệc đập tay', react: { K: 'SOC', A: 'SOC' } });
s.pose('K', 'Nhậu cầm lon').face('K', 'NGAC_NHIEN').face('A', 'NGHIEM_NGHI').wait(0.6);
s.save({ choices: [['hoi', '“Tao hỏi thăm thôi mà.”', 'nhau_8a'], ['sao', '“Mày sao vậy Đức?”', 'nhau_8b']] });

for (const [name, mine, face, theirs] of [
  ['nhau_8a', 'Tao hỏi thăm thôi mà.', 'MIM_CUOI', 'Hỏi thăm cái con cặc. Mày thôi đi được chưa?'],
  ['nhau_8b', 'Mày sao vậy Đức?', 'NGAC_NHIEN', 'Tao sao? Mày sao thì có! Mày thôi đi được chưa?']]) {
  s = new Scene(name);
  s.say('K', mine, { face, pose: 'Tiệc nhún vai', close: 'K' });
  s.say('D', theirs, { face: 'GAT', pose: 'Nhậu chỉ', close: 'D', react: { K: 'SOC', A: 'LO_LANG' } });
  s.say('A', 'Nó nói đúng một nửa đó Khải. Hai sáu rồi, mà cứ tới ba lon là Linh, Linh.', { face: 'LO_LANG', close: 'A', pose: 'Tiệc kể', react: { K: 'CHUNG_LONG', D: 'LIEC_XEO' } });
  s.say('A', 'Còn mày, chửi nó cái gì? Nó chưa dứt được thì cho nó đi gặp một lần.', { face: 'GAT', pose: 'Tiệc đập tay', toi: 'D', react: { D: 'NE_TRANH' } });
  s.say('A', 'Thấy con người ta chồng con đề huề, đau một trận rồi hết.', { face: 'LO_LANG', pose: 'Tiệc nghiêng tới', react: { K: 'CHUNG_LONG' } });
  s.say('D', 'Thôi. Tốn tiền xe.', { face: 'TRET_MOI', close: 'D', pause: 0.9, pose: 'Tiệc quay đi', toi: 'A' });
  s.say('A', 'Tiền xe tao lo.', { face: 'TU_HAO', pose: 'Tiệc nhún vai', toi: 'D', react: { D: 'CHUNG_HUNG' } });
  s.close('D').face('D', 'KHO_CHIU').look('D', 'K').wait(2.6);
  s.say('A', 'Hay mày sợ nó khóc rồi mày phải dỗ?', { face: 'CHOC_QUE', close: 'A', pose: 'Tiệc nghiêng tới', toi: 'D', react: { D: 'GAT' } });
  s.away('D').pose('D', 'Nhậu uống').face('D', 'KHO_CHIU').close('D').wait(3).pose('D', 'Nhậu gục').wide().wait(1);
  s.save({ choices: [['mai', '“Mai đi.”', 'nhau_9a'], ['biet', '“Tao chỉ muốn biết nó có ổn không.”', 'nhau_9b']] });
}

for (const [name, mine] of [['nhau_9a', 'Mai đi.'], ['nhau_9b', 'Tao chỉ muốn biết nó có ổn không. Thấy nó ổn là tao về. Mai đi.']]) {
  s = new Scene(name);
  s.face('D', 'MET_MOI').pose('D', 'Nhậu gục');
  s.say('K', mine, { face: 'QUYET_TAM', close: 'K', pose: 'Tiệc nghiêng tới', react: { A: 'NGAC_NHIEN', D: 'BUON' } });
  s.say('A', 'MAI ĐI! Đứa nào trốn tao tới nhà lôi đầu.', { face: 'HAO_HUNG', pose: 'Tiệc đập tay', toi: 'D' });
  s.close('D').face('D', 'RUNG_RUNG').wait(2.2);
  s.say('D', '…Ừ. Đi thì đi.', { face: 'CUOI_CHE', close: 'D', pose: 'Tiệc gãi đầu', react: { K: 'CUOI_RUNG_RUNG', A: 'CUOI_KHOAI' } });
  s.mat({ K: 'MIM_CUOI', A: 'CUOI_TUOI', D: ['BUON', 0.6] }).cung(['K', 'A']).cung(['K', 'A', 'D'], 'DIU_DANG');
  s.all('Nhậu uống', 2, 'LIM_DIM');
  s.extra.fade = [{ t: +s.t.toFixed(2), v: 0, ease: 'linear' }, { t: +(s.t + 2.4).toFixed(2), v: 1, ease: 'linear' }];
  s.wait(2.6);
  s.save({ setting: { back: true, done: 'nhau' } });
}

// ── câu thả thính buột miệng: chỉ Đức nhận ra ──
s = new Scene('nhau_tha');
s.say('K', 'An ơi, tiệm mày vá được tim không? Tim tao xì hơi rồi nè.', { face: 'CHOC_QUE', close: 'K', pose: 'Tiệc chống cằm', react: { A: 'CHUNG_HUNG' } });
s.say('A', 'Trời đất ơi, sến rụng rún. Vá tim năm trăm, khỏi trả giá.', { face: 'CUOI_HA_HA', pose: 'Tiệc ngửa cười', doi: 'KA', react: { K: 'CUOI_HA_HA' } });
s.close('D').face('D', 'NGAP_NGUNG').look('D', 'K').wait(2.2);
s.say('D', '…Mày học câu đó ở đâu vậy?', { face: 'KHO_HIEU', close: 'D', pose: 'Tiệc nghiêng tới', react: { K: 'CHUNG_HUNG' } });
s.say('K', 'Tự nghĩ. Hay không?', { face: 'TU_HAO', pose: 'Tiệc nhún vai', toi: 'D' });
s.face('D', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.2).pose('D', 'Nhậu cầm lon');
s.save();

// ── cử chỉ chen ngang: không có lựa chọn riêng nên diễn xong quay về chỗ đang chọn ──
s = new Scene('nhau_cung');
s.say('A', 'Dzô!', { face: 'HAO_HUNG', for: 0.8, pause: 0.1 });
s.cung();
s.all('Nhậu uống', 2.2, 'LIM_DIM');
s.save();
s = new Scene('nhau_dui');
s.pose('K', 'Nhậu vỗ đùi').face('K', 'CUOI_HIP').wait(0.5).face('A', 'CUOI_HIP').face('D', 'CUOI_TUOI').pose('A', 'Nhậu vỗ đùi').look('A', 'K').look('D', 'K').wait(1.6);
s.pose('K', 'Nhậu cầm lon').pose('A', 'Nhậu cầm lon').wait(0.4);
s.save();
s = new Scene('nhau_ho');
s.pose('K', 'Nhậu hò').face('K', 'CUOI_HIP');
s.say('K', 'Hai sáu nè bà con ơiii!', { face: 'HAO_HUNG', pose: 'Nhậu hò', for: 1.6, keep: true });
s.pose('A', 'Nhậu hò').face('A', 'CUOI_HIP');
s.say('A', 'Ơiiii!', { face: 'HAO_HUNG', pose: 'Nhậu hò', for: 1.1, keep: true });
s.say('D', 'Nhỏ cái mỏ, hàng xóm chửi bây giờ.', { face: 'CHOC_QUE' });
s.pose('K', 'Nhậu cầm lon').pose('A', 'Nhậu cầm lon').wait(0.3);
s.save();
// ── đổi chỗ: tối một nhịp, Khải đã ngồi xổm cạnh ghế đứa kia; thì thầm; tối một nhịp, về lại ──
const doiCho = (name, ai, lines) => {
  const s = new Scene(name), khac = ai === 'D' ? 'A' : 'D';
  const toi = () => { const t = +s.t.toFixed(2); (s.extra.fade ??= []).push({ t, v: 0, ease: 'linear' }, { t: +(t + 0.35).toFixed(2), v: 1, ease: 'linear' }, { t: +(t + 0.7).toFixed(2), v: 0, ease: 'linear' }); s.wait(0.35); };
  const ben = ai === 'D' ? 1 : -1;
  s.key('K', 'place', [0, 0, 0]);
  toi(); s.key('K', 'place', KE[ai]).key('K', 'turn', -12 * ben).pose('K', 'Ngồi xổm'); s.cut([-10 * ben, 12, 2.5], [0.76, 0.9 * ben, 0.82]).wait(0.8);
  s.look('K', ai).look(ai, 'K').look(khac, khac).away(khac).pose(khac, 'Nhậu uống');
  for (const [who, text, face] of lines) {
    s.face(who, face, 0.85);
    s.lanes[who].events.push({ t: +s.t.toFixed(2), say: text }); s.wait(1.1 + text.length * 0.055);
    s.lanes[who].events.push({ t: +s.t.toFixed(2), hush: true }); s.wait(0.35);
  }
  toi(); s.key('K', 'place', [0, 0, 0]).key('K', 'turn', TURN.K).pose('K', 'Nhậu cầm lon').pose(khac, 'Nhậu cầm lon').wide().wait(0.9);
  s.save();
};
doiCho('nhau_doi_d', 'D', [
  ['K', 'Ê. Còn nhớ gõ ba cái là gì không?', 'MIM_CUOI'],
  ['D', 'Nhớ. Gõ ba cái là "tao đang vui".', 'CUOI_KHAY'],
  ['K', 'Vậy hả? Tao quên mất tiêu.', 'NGHI_NGO'],
  ['D', 'Mày quên nhiều thứ lắm. Quên được thì cứ quên.', 'MET_MOI'],
]);
doiCho('nhau_doi_a', 'A', [
  ['K', 'Gõ ba cái hồi nhỏ là gì vậy mày?', 'MIM_CUOI'],
  ['A', '"Tao đang không ổn, đừng hỏi." Luật có vậy.', 'DIU_DANG'],
  ['K', 'Thằng Đức kêu là "tao đang vui".', 'NGAC_NHIEN'],
  ['A', '…Vậy chắc nó gõ cho tụi mình nghe bảy năm nay mà tao tưởng nó vui.', 'NGHIEM_NGHI'],
]);
console.log('Đã viết', fs.readdirSync(OUT).filter(f => f.startsWith('nhau_')).length, 'đoạn');

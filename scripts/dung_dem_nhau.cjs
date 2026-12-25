// Sinh data/cutscene/nhau_*.json: đêm sinh nhật Khải, người chơi đóng vai Khải.
// Chạy: node scripts/dung_dem_nhau.cjs rồi gõ load. Sửa lời ở đây rồi chạy lại, không sửa tay file sinh ra.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'data', 'cutscene');

const ROLE = { K: 0, A: 1, D: 2 };
const TURN = { K: 0, A: 48, D: -48 };                     // Khải ngồi nhìn ra, hai đứa kia xoay vào bàn
const WIDE = [0, 15, 4.3], AIM = [0.85, 0, 0.72];
const CLOSE = { K: { cam: [0, 9, 2.3], aim: [1.1, 0, 0.98] }, A: { cam: [16, 9, 2.4], aim: [0.75, -0.72, 0.98] }, D: { cam: [-16, 9, 2.4], aim: [0.75, 0.72, 0.98] } };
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
  close(who) { return this.cut(CLOSE[who].cam, CLOSE[who].aim); }
  wait(s) { this.t += s; return this; }
  pose(who, name) { this.lanes[who].poses.push({ t: +this.t.toFixed(2), name }); return this; }
  face(who, face, amount = 0.85) { this.lanes[who].faces.push({ t: +this.t.toFixed(2), face, amount }); return this; }
  act(who, act) { this.lanes[who].events.push({ t: +this.t.toFixed(2), act }); return this; }
  look(who, other) { this.key(who, 'gaze', ROLE[other]); return this.key(who, 'watch', 1); }
  away(who) { return this.key(who, 'watch', 0); }
  /** who nói text; hai người kia nhìn theo. o: pose, face, close, pause. */
  say(who, text, o = {}) {
    if (o.pose) this.pose(who, o.pose);
    if (o.face) this.face(who, o.face, o.amount);
    if (o.close) this.close(who); else if (o.wide !== false) this.wide();
    for (const other of Object.keys(ROLE)) if (other !== who) this.look(other, who);
    this.lanes[who].events.push({ t: +this.t.toFixed(2), say: text });
    this.wait(o.for ?? 1.1 + text.length * 0.055);
    this.lanes[who].events.push({ t: +this.t.toFixed(2), hush: true });
    if (o.pose && !o.keep) this.pose(who, 'Nhậu cầm lon');
    return this.wait(o.pause ?? 0.35);
  }
  /** Cả bàn cùng làm một cử chỉ. */
  all(pose, seconds, face) {
    this.wide();
    for (const who of Object.keys(ROLE)) { this.pose(who, pose); if (face) this.face(who, face, 0.9); }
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
      partner: { character: 'an', at: [-0.4, -0.8], ...lane('A') },
      third: { character: 'duc', at: [-0.4, 0.8], ...lane('D') },
    };
    if (o.choices) doc.choices = o.choices.map(([id, text, next]) => ({ id, text, next }));
    fs.writeFileSync(path.join(OUT, this.name + '.json'), JSON.stringify(doc, null, 1) + '\n');
  }
}

/** Cử chỉ lúc nào cũng làm được khi đang đợi: diễn xong quay về đúng các câu đang chọn. */
const GESTURES = [['cung', 'Cụng ly', 'nhau_cung'], ['dui', 'Vỗ đùi cười', 'nhau_dui'], ['ho', 'Hò lên', 'nhau_ho'], ['doi_d', '(Ghé ngồi xổm cạnh Đức)', 'nhau_doi_d'], ['doi_a', '(Ghé ngồi xổm cạnh An)', 'nhau_doi_a']];
// chỗ ngồi tính từ chỗ của Khải (start); KE là chỗ ngồi xổm sát ghế đứa kia
const KE = { A: [-0.42, -1.3, 0], D: [-0.42, 1.3, 0] };
const ask = (...lines) => [...lines, ...GESTURES];
const FLIRT = ['tha', '(Thả thính An cho vui)', 'nhau_tha'];
const hidden = (t, up) => [{ t: 0, v: [0, 0, up ? 0 : -1.6, 0], ease: 'hold' }, ...(t === undefined ? [] : [{ t, v: [0, 0, 0, 0], ease: 'hold' }])];

let s;
// ── 1. Tới nơi, hai đứa nín bặt, rồi bánh kem ─────────────────────
s = new Scene('nhau_1');
s.extra['prop:banh_kem'] = hidden();
s.wait(1.2);
s.say('K', 'Ê, tao tới rồi nè.', { face: 'MIM_CUOI' });
s.face('A', 'NGHIEM_NGHI').face('D', 'NGAP_NGUNG').look('A', 'D').look('D', 'A').wait(1.6);
s.say('K', '…Sao nín hết vậy? Có chuyện gì hả?', { face: 'NGHI_NGO', close: 'K' });
s.wide(); s.extra['prop:banh_kem'].push({ t: +s.t.toFixed(2), v: [0, 0, 0, 0], ease: 'hold' });
s.face('A', 'CUOI_HIP').face('D', 'CUOI_TUOI').face('K', 'NGAC_NHIEN').pose('A', 'Nhậu hò').pose('D', 'Nhậu hò').wait(0.4);
s.say('A', 'SINH NHẬT VUI VẺ, THẰNG ÔNG NỘI!', { wide: true, pose: 'Nhậu hò', for: 2.4 });
s.pose('D', 'Nhậu cầm lon');
s.save({ choices: [['het_hon', '“Đụ má, hết hồn.”', 'nhau_2a'], ['tuong', '“Tụi bây làm tao tưởng có chuyện gì.”', 'nhau_2b']] });

for (const [name, mine, reply] of [
  ['nhau_2a', 'Đụ má, hết hồn.', 'Hết hồn là còn sống. Thổi lẹ đi, sáp chảy vô kem kìa.'],
  ['nhau_2b', 'Tụi bây làm tao tưởng có chuyện gì.', 'Có chứ. Chuyện mày hai mươi sáu tuổi mà còn ở trọ.']]) {
  s = new Scene(name);
  s.extra['prop:banh_kem'] = hidden(undefined, true);
  s.say('K', mine, { face: 'CUOI_HIP', pose: name === 'nhau_2a' ? 'Nhậu vỗ đùi' : undefined });
  s.say(name === 'nhau_2a' ? 'D' : 'A', reply, { face: 'CUOI_KHAY' });
  s.say('A', 'Nè. Hai mươi sáu. Dzô cái coi!', { face: 'CUOI_TUOI' });
  s.all('Nhậu cụng ly', 1.3, 'CUOI_TUOI');
  s.say('A', 'Một, hai, ba… DZÔ!', { pose: 'Nhậu cụng ly', for: 1.7 });
  s.all('Nhậu uống', 2.2, 'LIM_DIM');
  s.say('D', 'Rồi, ông streamer, dạo này sao? Còn ai coi không?', { face: 'CUOI_KHAY' });
  s.save({ choices: ask(['stream', '“Còn chớ. Tối qua phá xong một vụ.”', 'nhau_3a'], FLIRT, ['an', '“Tao thì vậy hoài. Tiệm mày sao rồi An?”', 'nhau_3b']) });
}

// ── 2. Chuyện công việc bây giờ ───────────────────────────────────
s = new Scene('nhau_3a');
s.say('K', 'Còn chớ. Tối qua ba trăm mười hai đứa ngồi coi tao phá án.');
s.say('K', 'Ông chồng khai đi mua thuốc. Mà bả không hút, ổng cũng không hút. Vậy mua cho ai?', { face: 'SUY_TU', close: 'K', pose: 'Nhậu xoay lon' });
s.say('A', 'Ờ ha… Rồi sao? Ai giết?', { face: 'NGAC_NHIEN' });
s.say('K', 'Ổng chớ ai. Mấy thằng giết người hay quay lại tỏ ra lo lắng lắm.', { face: 'MIM_CUOI' });
s.face('D', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.2).pose('D', 'Nhậu cầm lon');
s.say('D', 'Mày rành quá ha.', { face: 'BINH_THUONG', close: 'D' });
s.say('A', 'Nó coi mấy cái đó riết rồi nghĩ y chang tụi nó. Ghê thiệt.', { face: 'CUOI_HIP', pose: 'Nhậu vỗ đùi' });
s.say('D', 'Còn tao thì ngồi viết quảng cáo nước rửa chén. “Sạch tới mức quên luôn chuyện cũ.”', { face: 'MET_MOI' });
s.all('Nhậu vỗ đùi', 1.6, 'CUOI_HIP');
s.save({ choices: ask(['chot', '“Nhắc chuyện cũ… nhớ cái nhà vệ sinh không?”', 'nhau_4a'], ['co', '“Ê, bà chủ nhiệm lớp mình còn dạy không?”', 'nhau_4b']) });

s = new Scene('nhau_3b');
s.say('K', 'Tao thì vẫn vậy, tối lên sóng, sáng ngủ. Còn tiệm mày sao rồi?');
s.say('A', 'Đông chớ. Bữa có thằng đem chiếc Dream vô, nói thay nhớt. Mở ra là sắp rớt cả cái máy.', { face: 'CUOI_TUOI', pose: 'Nhậu xoay lon' });
s.say('D', 'Rồi mày chém nó bao nhiêu?', { face: 'CUOI_KHAY' });
s.say('A', 'Lấy đúng tiền nhớt với hai con ốc. Tao mà chém ai.', { face: 'NGHIEM_NGHI', close: 'A' });
s.say('D', 'Mặt mày xăm vầy, khách nó đưa dư cũng không dám đòi lại.', { face: 'CUOI_HIP' });
s.say('A', 'Thì tao rượt theo tao trả! Nó tưởng bị đòi nợ, chạy muốn sút dép!', { face: 'CUOI_HIP', pose: 'Nhậu hò' });
s.all('Nhậu vỗ đùi', 1.8, 'CUOI_HIP');
s.save({ choices: ask(['chot', '“Hồi nhỏ mày đâu có hiền vậy. Nhớ cái nhà vệ sinh không?”', 'nhau_4a'], ['co', '“Ê, bà chủ nhiệm lớp mình còn dạy không?”', 'nhau_4b']) });

// ── 3. Hồi đó ─────────────────────────────────────────────────────
s = new Scene('nhau_4a');
s.say('K', 'Nhớ cái nhà vệ sinh lớp Bốn không?', { face: 'CUOI_KHAY' });
s.say('A', 'Thôi má ơi. Tới sinh nhật cũng moi ra.', { face: 'XAU_HO', pose: 'Nhậu gục' });
s.say('D', 'Nó chốt cửa, xách xô nước dội qua vách. Tao đứng trong đó run như cầy sấy.', { face: 'HOAI_NIEM', close: 'D' });
s.say('D', 'Rồi thằng này, ốm như cây tăm, đi tới. “Mở cửa.” Có hai chữ.', { face: 'DIU_DANG' });
s.say('A', 'Tao đấm nó năm cái. Năm cái nó đứng dậy đủ năm. Đánh mà tao run tay luôn á.', { face: 'HOAI_NIEM', close: 'A' });
s.say('K', 'Tao đâu có đánh lại được cái nào.', { face: 'CUOI_HIP', pose: 'Nhậu vỗ đùi' });
s.say('A', 'Ờ. Mày chỉ không chịu để đứa nào bị nhốt. Cái đó mới ghê.', { face: 'DIU_DANG' });
s.say('A', 'Rồi bị một đứa con gái nhào vô tát cái bốp, tao đứng im re…', { face: 'CUOI_TUOI' });
s.face('D', 'BINH_THUONG').face('A', 'NGAP_NGUNG').away('D').look('A', 'K').wait(1.8);
s.say('A', '…Ờ. Cóc ngâm. Ba bữa sau tao đem cóc ngâm qua xin lỗi, nhớ hông?', { face: 'MIM_CUOI' });
s.all('Nhậu cụng ly', 1.3, 'DIU_DANG');
s.say('D', 'Vì bịch cóc ngâm.', { pose: 'Nhậu cụng ly' });
s.all('Nhậu uống', 2.2, 'LIM_DIM');
s.save({ choices: ask(['nua', '“Còn cái kính quấn băng keo của mày nữa.”', 'nhau_5'], ['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

s = new Scene('nhau_4b');
s.say('K', 'Bà chủ nhiệm lớp mình còn dạy không ta?');
s.say('D', 'Về hưu rồi. Tết tao gặp ngoài chợ, bả hỏi: “Cái thằng ngủ trong giờ Văn đâu?”', { face: 'CUOI_TUOI' });
s.say('A', 'Là mày đó Khải! Ngủ mà bị kêu dậy, đứng lên đọc luôn bảng cửu chương!', { face: 'CUOI_HIP', pose: 'Nhậu hò' });
s.say('K', 'Tại tao tưởng giờ Toán.', { face: 'CUOI_HIP' });
s.all('Nhậu vỗ đùi', 1.8, 'CUOI_HIP');
s.say('D', 'Bả còn hỏi tụi mày còn chơi chung không. Tao nói còn, bốn đứa…', { face: 'MIM_CUOI' });
s.face('D', 'NGAP_NGUNG').face('A', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.3).pose('D', 'Nhậu cầm lon');
s.say('D', 'Tao nói còn. Còn y nguyên.', { face: 'BUON', close: 'D' });
s.save({ choices: ask(['nua', '“Còn cái kính quấn băng keo của mày nữa.”', 'nhau_5'], ['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

s = new Scene('nhau_5');
s.say('K', 'Còn cái kính quấn băng keo trong của mày nữa. Đeo từ lớp Sáu tới lớp Chín.', { face: 'CUOI_KHAY' });
s.say('D', 'Nghèo mà. Với lại có đứa dán giùm tao. Dán khéo lắm, tao không nỡ thay.', { face: 'DIU_DANG' });
s.say('A', 'Ai dán?', { face: 'NGHI_NGO' });
s.face('D', 'BUON').away('D').wait(1.4);
s.say('D', 'Quên rồi. Uống đi.', { face: 'BINH_THUONG', pose: 'Nhậu cụng ly' });
s.all('Nhậu uống', 2.4, 'LIM_DIM');
s.save({ choices: ask(['lon', '(Xoay lon bia trên bàn)', 'nhau_6']) });

// ── 4. Lon thứ mười mấy ───────────────────────────────────────────
s = new Scene('nhau_6');
s.face('K', 'HOAI_NIEM').face('A', 'LIM_DIM').face('D', 'MET_MOI').pose('K', 'Nhậu xoay lon').pose('D', 'Nhậu gục').away('A').away('D').wait(3.2);
s.say('A', 'Lon thứ mấy rồi ta… Mười bốn? Mười lăm?', { face: 'LIM_DIM' });
s.close('K').pose('K', 'Nhậu xoay lon').face('K', 'HOAI_NIEM').wait(2.4);
s.save({ choices: [['linh', '“Không biết Linh giờ sao ha.”', 'nhau_7'], ['thoi', '“…Thôi. Không có gì.”', 'nhau_6b']] });

s = new Scene('nhau_6b');
s.say('K', '…Thôi. Không có gì.', { face: 'BUON', close: 'K' });
s.say('A', 'Cái mặt đó mà không có gì. Nói đại đi.', { face: 'NGHIEM_NGHI' });
s.wait(1.2);
s.save({ choices: [['linh', '“Không biết Linh giờ sao ha.”', 'nhau_7']] });

s = new Scene('nhau_7');
s.say('K', 'Không biết Linh giờ sao ha.', { face: 'DIU_DANG', close: 'K', pause: 1.2 });
s.close('D').face('D', 'KHO_CHIU').pose('D', 'Nhậu đặt mạnh').wait(0.9);
s.say('D', 'Lại nữa. Đụ mẹ, bảy năm rồi đó mày.', { face: 'GIAN', close: 'D' });
s.pose('K', 'Nhậu cầm lon').face('K', 'NGAC_NHIEN').face('A', 'NGHIEM_NGHI').wait(0.6);
s.save({ choices: [['hoi', '“Tao hỏi thăm thôi mà.”', 'nhau_8a'], ['sao', '“Mày sao vậy Đức?”', 'nhau_8b']] });

for (const [name, mine, face, theirs] of [
  ['nhau_8a', 'Tao hỏi thăm thôi mà.', 'MIM_CUOI', 'Hỏi thăm cái con cặc. Mày thôi đi được chưa?'],
  ['nhau_8b', 'Mày sao vậy Đức?', 'NGAC_NHIEN', 'Tao sao? Mày sao thì có! Mày thôi đi được chưa?']]) {
  s = new Scene(name);
  s.say('K', mine, { face });
  s.say('D', theirs, { face: 'QUAT', pose: 'Nhậu chỉ', close: 'D' });
  s.say('A', 'Nó nói đúng một nửa đó Khải. Hai sáu rồi, mà cứ tới ba lon là Linh, Linh.', { face: 'NGHIEM_NGHI', pose: 'Nhậu xoay lon', close: 'A' });
  s.say('A', 'Còn mày, chửi nó cái gì? Nó chưa dứt được thì cho nó đi gặp một lần.', { face: 'BUC_BOI' });
  s.say('A', 'Thấy con người ta chồng con đề huề, đau một trận rồi hết.', { face: 'DIU_DANG' });
  s.say('D', 'Thôi. Tốn tiền xe.', { face: 'BUC_BOI', close: 'D', pause: 0.9 });
  s.say('A', 'Tiền xe tao lo.', { face: 'NGHI_NGO' });
  s.close('D').face('D', 'KHO_CHIU').look('D', 'K').wait(2.6);
  s.say('A', 'Hay mày sợ nó khóc rồi mày phải dỗ?', { face: 'NGHI_NGO', close: 'A' });
  s.away('D').pose('D', 'Nhậu uống').face('D', 'KHO_CHIU').close('D').wait(3).pose('D', 'Nhậu gục').wide().wait(1);
  s.save({ choices: [['mai', '“Mai đi.”', 'nhau_9a'], ['biet', '“Tao chỉ muốn biết nó có ổn không.”', 'nhau_9b']] });
}

for (const [name, mine] of [['nhau_9a', 'Mai đi.'], ['nhau_9b', 'Tao chỉ muốn biết nó có ổn không. Thấy nó ổn là tao về. Mai đi.']]) {
  s = new Scene(name);
  s.face('D', 'MET_MOI').pose('D', 'Nhậu gục');
  s.say('K', mine, { face: 'QUYET_TAM', close: 'K' });
  s.say('A', 'MAI ĐI! Đứa nào trốn tao tới nhà lôi đầu.', { face: 'QUYET_TAM', pose: 'Nhậu vỗ đùi' });
  s.close('D').face('D', 'RUNG_RUNG').wait(2.2);
  s.say('D', '…Ừ. Đi thì đi.', { face: 'BUON', close: 'D' });
  s.wide().pose('A', 'Nhậu cụng ly').pose('K', 'Nhậu cụng ly').face('K', 'MIM_CUOI').wait(1.2).pose('D', 'Nhậu cụng ly').wait(1.6);
  s.all('Nhậu uống', 2, 'LIM_DIM');
  s.extra.fade = [{ t: +s.t.toFixed(2), v: 0, ease: 'linear' }, { t: +(s.t + 2.4).toFixed(2), v: 1, ease: 'linear' }];
  s.wait(2.6);
  s.save({ setting: { back: true, done: 'nhau' } });
}

// ── câu thả thính buột miệng: chỉ Đức nhận ra ──
s = new Scene('nhau_tha');
s.say('K', 'An ơi, tiệm mày vá được tim không? Tim tao xì hơi rồi nè.', { face: 'CUOI_KHAY', close: 'K' });
s.say('A', 'Trời đất ơi, sến rụng rún. Vá tim năm trăm, khỏi trả giá.', { face: 'CUOI_HIP', pose: 'Nhậu vỗ đùi' });
s.close('D').face('D', 'NGAP_NGUNG').look('D', 'K').wait(2.2);
s.say('D', '…Mày học câu đó ở đâu vậy?', { face: 'NGAP_NGUNG', close: 'D' });
s.say('K', 'Tự nghĩ. Hay không?', { face: 'CUOI_TUOI' });
s.face('D', 'BINH_THUONG').away('D').pose('D', 'Nhậu uống').wait(2.2).pose('D', 'Nhậu cầm lon');
s.save();

// ── cử chỉ chen ngang: không có lựa chọn riêng nên diễn xong quay về chỗ đang chọn ──
s = new Scene('nhau_cung');
s.pose('K', 'Nhậu cụng ly').face('K', 'CUOI_TUOI').wait(0.5).pose('A', 'Nhậu cụng ly').pose('D', 'Nhậu cụng ly').look('A', 'K').look('D', 'K');
s.say('A', 'Dzô!', { pose: 'Nhậu cụng ly', for: 1.2, keep: true });
s.all('Nhậu uống', 2.2, 'LIM_DIM');
s.save();
s = new Scene('nhau_dui');
s.pose('K', 'Nhậu vỗ đùi').face('K', 'CUOI_HIP').wait(0.5).face('A', 'CUOI_HIP').face('D', 'CUOI_TUOI').pose('A', 'Nhậu vỗ đùi').look('A', 'K').look('D', 'K').wait(1.6);
s.pose('K', 'Nhậu cầm lon').pose('A', 'Nhậu cầm lon').wait(0.4);
s.save();
s = new Scene('nhau_ho');
s.pose('K', 'Nhậu hò').face('K', 'CUOI_HIP');
s.say('K', 'Hai sáu nè bà con ơiii!', { pose: 'Nhậu hò', for: 1.6, keep: true });
s.pose('A', 'Nhậu hò').face('A', 'CUOI_HIP');
s.say('A', 'Ơiiii!', { pose: 'Nhậu hò', for: 1.1, keep: true });
s.say('D', 'Nhỏ cái mỏ, hàng xóm chửi bây giờ.', { face: 'CUOI_KHAY' });
s.pose('K', 'Nhậu cầm lon').pose('A', 'Nhậu cầm lon').wait(0.3);
s.save();
// ── đổi chỗ: tối một nhịp, Khải đã ngồi xổm cạnh ghế đứa kia; thì thầm; tối một nhịp, về lại ──
const doiCho = (name, ai, lines) => {
  const s = new Scene(name), khac = ai === 'D' ? 'A' : 'D';
  const toi = () => { const t = +s.t.toFixed(2); (s.extra.fade ??= []).push({ t, v: 0, ease: 'linear' }, { t: +(t + 0.35).toFixed(2), v: 1, ease: 'linear' }, { t: +(t + 0.7).toFixed(2), v: 0, ease: 'linear' }); s.wait(0.35); };
  const ben = ai === 'D' ? 1 : -1;
  s.key('K', 'place', [0, 0, 0]);
  toi(); s.key('K', 'place', KE[ai]).key('K', 'turn', -12 * ben).pose('K', 'Ngồi xổm'); s.cut([-10 * ben, 12, 2.7], [0.73, 1.02 * ben, 0.82]).wait(0.8);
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

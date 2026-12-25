// Dựng cắt cảnh "Một buổi chiều tình cờ" từ kịch bản: node scripts/dung_chieu_tinh_co.cjs
// Ra data/cutscene/chieu_tinh_co.json (Khải là vai chính detective, Linh là người đi cùng nurse).
// Công cụ này chỉ sinh dữ liệu; cắt cảnh sau khi sinh vẫn sửa được bằng data.set / data.get trong engine.
const fs = require('fs'), path = require('path');

// ---------- nền: ngẫu nhiên có hạt giống, dò vị trí theo đường đi ----------
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = list => list[Math.floor(rnd() * list.length)];
const r2 = v => Math.round(v * 100) / 100;

const sampleKeys = (keys, t) => {
  let i = -1;
  for (let k = 0; k < keys.length; k++) if (keys[k].t <= t + 1e-9) i = k; else break;
  if (i < 0) return null;
  const a = keys[i], b = keys[i + 1];
  if (!a.v || !b || a.ease === 'hold' || !b.v) return a.v;
  const u = (t - a.t) / (b.t - a.t);
  return a.v.map((x, n) => x + (b.v[n] - x) * u);
};

class Actor {
  constructor(role, x, y0) { this.role = role; this.x = x; this.y0 = y0; this.tracks = { turn: [], move: [], look: [] }; this.poses = []; this.events = []; this.face = null; this.cache = null; }
  /** Đi dọc phố từ t0 tới t1 với tốc độ v (m/s, âm là đi về phía y nhỏ). */
  walk(t0, t1, v, ramp = 0.7) {
    const m = this.tracks.move;
    m.push({ t: t0, v: [0, 0], ease: 'linear' }, { t: t0 + ramp, v: [0, v], ease: 'hold' }, { t: t1, v: [0, v], ease: 'linear' }, { t: t1 + ramp, v: [0, 0], ease: 'hold' });
    this.cache = null;
  }
  turn(t, deg) { this.tracks.turn.push({ t, v: [deg], ease: 'hold' }); }
  y(t) {
    if (!this.cache) {
      this.cache = [this.y0]; const sorted = this.tracks.move.slice().sort((a, b) => a.t - b.t);
      for (let i = 1; i <= 8000; i++) { const v = sampleKeys(sorted, (i - 1) * 0.05); this.cache.push(this.cache[i - 1] + (v ? v[1] : 0) * 0.05); }
    }
    const f = Math.min(t, 399) / 0.05, i = Math.floor(f);
    return this.cache[i] + (this.cache[i + 1] - this.cache[i]) * (f - i);
  }
  // Nhìn: về một điểm cm quanh chỗ đứng (x về phía quầy hàng, y dọc phố, z lên cao).
  look(t, v) { this.tracks.look.push({ t, v, ease: 'hold' }); }
  pose(t, name, parts = []) { this.poses.push({ t, name, parts }); }
  act(t, code) { this.events.push({ t, act: code }); }
  stop(t, code) { this.events.push({ t, stop: code }); }
  /** Đổi nét mặt nền: tắt nét cũ rồi bật nét mới. */
  mood(t, code) { if (this.face) this.stop(t, this.face); this.act(t, code); this.face = code; }
  chat(t, text) { this.events.push({ t, chat: text }); const end = t + Math.max(1.1, 0.5 + text.length * 0.068); this.events.push({ t: end, hush: true }); return end; }
  json(extra = {}) {
    const tracks = {};
    for (const [k, v] of Object.entries(this.tracks)) if (v.length) tracks[k] = v.slice().sort((a, b) => a.t - b.t);
    const rank = e => e.stop !== undefined ? 0 : e.hush ? 1 : 2;
    return { ...extra, tracks, poses: this.poses.slice().sort((a, b) => a.t - b.t), events: this.events.map((e, i) => [e, i]).sort((a, b) => a[0].t - b[0].t || rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(p => p[0]) };
  }
}

const K = new Actor(0, 0, 9), L = new Actor(1, -0.3, -26);
const at = (a, t) => r2(a.y(t));
const toward = (me, other, t) => other.y(t) > me.y(t) ? 1 : -1;


// ---------- công cụ diễn ----------
const later = [];                       // việc cần vị trí cuối cùng của hai người (nhìn, sỏi, đám đông)
const shots = [];                       // khung máy: [khoảng cách, độ cao ngắm, lệch về ai (-1 Khải, 1 Linh)]
// Cận cảnh nhắm thấp hơn một chút để mặt nằm giữa khung.
const shot = (t, d, h, b, ease = 'hold') => shots.push({ t, v: [d, d < 3.6 && h > 1 ? r2(h - 0.14) : h, b], ease });
const layers = {};                      // lớp phông do cắt cảnh điều khiển: id -> các khoá
const layerKeys = id => layers[id] || (layers[id] = []);
const EYE = { K: 165, L: 152 };
const gaze = (A, t, kind, B, dir) => later.push(() => {
  const d = dir ?? (A.y(t + 0.2) >= A.y(t - 0.2) ? 1 : -1);
  const me = A === K ? 'K' : 'L', other = A === K ? L : K;
  const spot = {
    partner: () => [r2((other.x - A.x) * 100), r2((other.y(t) - A.y(t)) * 100), EYE[A === K ? 'L' : 'K']],
    partnerHead: () => [r2((other.x - A.x) * 100), r2((other.y(t) - A.y(t)) * 100), EYE[A === K ? 'L' : 'K'] + 22],
    ground: () => [40, d * 90, 0],
    ahead: () => [70, d * 320, 130],
    shop: () => [450, d * rnd() * 140 - 20, 105],
    far: () => [800, d * 600, 240],
    roof: () => [560, d * 260, 330],
    sky: () => [260, d * 60, 700],
    back: () => [200, -d * 280, 120],
    goods: () => [450, d * 60, 92],
    off: () => null,
  }[kind]();
  A.look(t, spot);
});
/** Người nói: câu, nét mặt, cử chỉ tay, rồi trả lại nhịp. */
let c = 0;
const line = (A, text, o = {}) => {
  c += o.pre ?? 0.5;
  const start = c, end = A.chat(start, text);
  if (o.mood) A.mood(start - (o.moodLead ?? 0.15), o.mood);
  if (o.act) A.act(start + (o.actAt ?? 0.1), o.act);
  if (text.length > 30 && o.gesture !== false) { A.act(start + 0.25, 'NOI_CHUYEN'); A.stop(end - 0.15, 'NOI_CHUYEN'); }
  if (o.shot) shot(start - (o.shotLead ?? 0.1), ...o.shot);
  c = end + (o.post ?? 0);
  return { start, end };
};
/** Những lúc chờ: không đứng im, thỉnh thoảng đổi chỗ nhìn, đổi dáng. */
const fidget = (A, B, t0, t1, o = {}) => {
  let t = t0 + 0.4, base = o.turn ?? 60;
  while (t < t1 - 0.8) {
    const r = rnd();
    gaze(A, t, r < (o.partner ?? 0.45) ? 'partner' : pick(['shop', 'ground', 'far', 'roof']), B, o.dir);
    if (!o.noTurn && rnd() < 0.5) A.turn(t + 0.3, r2((o.sign ?? 1) * (base + (rnd() - 0.5) * 18)));
    if (rnd() < 0.18) A.act(t + 0.5, pick(['GAT_DAU', 'NHUN_VAI']));
    t += 1.8 + rnd() * 2.4;
  }
};
/** Người đi đường: bóng lướt ngang phố quanh chỗ máy đang quay. */
const BASE = { ng1: -16, ng2: 16, ng3: -16, ng4: -17.2, ng5: 16, ng6: -16, ng7: 16, ng8: -16, soi: -16 };
const crowd = (id, t, centre, dir, speed, span = 17) => later.push(() => {
  const keys = layerKeys(id), from = centre() - dir * span / 2, dur = span / speed;
  keys.push({ t, v: [r2(from - BASE[id])], ease: 'linear' }, { t: t + dur, v: [r2(from + dir * span - BASE[id])], ease: 'hold' }, { t: t + dur + 0.2, v: [r2(dir * 70 - BASE[id])], ease: 'hold' });
});
const camAt = (w = 1) => t => () => (K.y(t) + L.y(t)) / 2 + (w > 0 ? 0 : 0);
const onL = t => () => L.y(t), onK = t => () => K.y(t), mid = t => () => (K.y(t) + L.y(t)) / 2;

// =====================================================================
// CẢNH 1 · MỘT BUỔI CHIỀU MỆT MỎI (Linh đi một mình tới quầy trái cây)
// =====================================================================
L.walk(0.4, 12.2, 0.62);
L.walk(33.0, 40.6, 0.6);
L.pose(0.2, 'Đi mệt chắp tay sau lưng');
L.mood(0.1, 'MET_MOI');
K.pose(0, 'Đi dạo một tay túi'); K.mood(0, 'BINH_THUONG');
shot(0, 11.5, 2.1, 1);                      // toàn cảnh mở đầu, Linh nhỏ ở xa
shot(5.5, 4.8, 1.25, 1, 'linear'); shot(9.5, 4.8, 1.25, 1);   // máy bám theo sau Linh
gaze(L, 0.4, 'ground'); gaze(L, 3.2, 'shop'); gaze(L, 4.4, 'ground'); gaze(L, 7.4, 'ahead'); gaze(L, 9.8, 'ground'); gaze(L, 11.6, 'ahead');
L.act(4.6, 'THO_DAI');
L.events.push({ t: 6.4, bone: null });
L.events.pop();
// Linh nghiêng đầu, xoay cổ (không lặp một kiểu): dùng cử động đầu đã có
L.act(8.6, 'GAT_DAU');
// dừng lại, thở dài, lẩm bẩm
gaze(L, 12.6, 'ground'); L.act(12.8, 'THO_DAI');
c = 13.2; const m1 = line(L, 'Haiz... cuối cùng cũng được nghỉ một chút.', { pre: 0.2, gesture: false });
// vươn vai: nhả tay sau lưng rồi trả lại
L.pose(m1.end + 0.4, '', ['HAND_RIGHT', 'HAND_LEFT']);
L.act(m1.end + 0.7, 'VUON_VAI');
L.pose(m1.end + 4.0, 'Đi mệt chắp tay sau lưng', ['HAND_RIGHT', 'HAND_LEFT']);
// quầy trái cây: ngẩng nhìn, cận mặt
const s1 = m1.end + 4.3;
shot(s1, 2.3, 1.42, 1);
L.turn(s1 - 0.2, 62); gaze(L, s1, 'goods'); L.mood(s1 + 0.3, 'MIM_CUOI');
c = s1 + 1.6; const m2 = line(L, 'Nhìn cũng ngon thật...', { pre: 0 });
gaze(L, m2.end + 0.6, 'ground'); L.act(m2.end + 1.0, 'LAC_DAU'); L.mood(m2.end + 1.2, 'MET_MOI');
L.act(m2.end + 3.4, 'VEN_TOC'); gaze(L, m2.end + 3.6, 'far');
L.act(m2.end + 5.6, 'NGAP');
const leave = m2.end + 8.8;
shot(leave - 0.8, 4.8, 1.3, 1); shot(leave + 3.0, 9.5, 1.7, 1, 'linear'); shot(leave + 7.6, 9.5, 1.7, 1);
gaze(L, leave, 'ahead');

// =====================================================================
// CẢNH 2 · KHẢI ĐANG ĐI DẠO
// =====================================================================
const s2 = leave + 8.6;                         // cắt sang đôi giày
K.walk(s2 + 0.3, s2 + 2.4, -0.8);
const kick = s2 + 2.6;                          // đá viên sỏi
shot(s2, 2.7, 0.5, -1);
shot(kick + 2.2, 3.4, 1.1, -1);
K.act(kick - 0.1, 'DA_SOI');
later.push(() => {
  const yp = K.y(kick + 0.2) - 0.42, k = layerKeys('soi');
  k.push({ t: 0, v: [r2(yp - BASE.soi)], ease: 'hold' }, { t: kick + 0.42, v: [r2(yp - BASE.soi)], ease: 'smooth' }, { t: kick + 1.5, v: [r2(yp - 1.5 - BASE.soi)], ease: 'hold' });
});
gaze(K, s2, 'ground'); gaze(K, kick + 1.0, 'ground'); gaze(K, kick + 1.8, 'ahead');
K.walk(kick + 2.5, kick + 5.7, -0.78);
const stall = kick + 6.4;                       // ghé một quầy
K.pose(stall - 0.2, 'Đi dạo một tay túi');
gaze(K, kick + 3.0, 'shop'); gaze(K, kick + 4.6, 'goods'); gaze(K, stall, 'goods');
K.act(stall + 0.5, 'NGAP');
c = stall + 3.6; const k1 = line(K, 'Chán thật... chẳng biết đi đâu nữa.', { pre: 0, mood: 'MET_MOI', gesture: false });
gaze(K, k1.end + 0.3, 'goods'); gaze(K, k1.end + 2.4, 'sky');
c = k1.end + 3.3; const k2 = line(K, 'Trời cũng sắp tối rồi...', { pre: 0, shot: [2.7, 1.45, -1], gesture: false });
K.act(k2.end + 0.5, 'THO_DAI'); gaze(K, k2.end + 0.8, 'ahead');
const kgo = k2.end + 3.8;
const yk = K.y(kgo), MEET = -12.4, tc = kgo + 0.35 + (yk - MEET) / 0.78;
K.walk(kgo, tc, -0.78);
shot(kgo, 4.4, 1.2, -1); shot(kgo + 5, 6, 1.3, -1, 'linear'); shot(kgo + 10, 6, 1.3, -1);
gaze(K, kgo + 1, 'ground'); gaze(K, kgo + 5, 'shop'); gaze(K, kgo + 9, 'ground'); gaze(K, kgo + 13, 'ahead'); gaze(K, kgo + 18, 'ground');
K.act(kgo + 6, 'GAT_DAU');
// Linh chờ ngoài khung rồi bước vào cảnh gặp nhau
K.y(0); const lgo = (tc - 0.7) - 0.35 - (K.y(tc - 0.7) - L.y(kgo)) / 0.62;
L.walk(lgo, tc - 0.3, 0.62);

// =====================================================================
// CẢNH 3 · CUỘC GẶP GỠ TÌNH CỜ
// =====================================================================
const s3 = lgo - 3.2;                            // toàn cảnh hai người từ hai phía
shot(s3, 9.5, 1.7, 0, 'hold');
gaze(K, s3, 'ground'); gaze(L, s3 + 0.5, 'shop'); gaze(L, s3 + 2.2, 'ahead');
K.act(s3 + 2.0, 'DA_SOI');
crowd('ng2', s3 + 0.5, mid(s3 + 3), -1, 1.3); crowd('ng6', s3 + 2.5, mid(s3 + 5), 1, 1.1); crowd('ng3', s3 + 3, mid(s3 + 6), 1, 2.6);
const cross = tc - 0.7;                        // lúc hai người ngang nhau
shot(cross - 3.2, 4.6, 1.4, -1);                // sau vai Khải
shot(cross - 1.4, 4.6, 1.4, 1);                 // sau vai Linh
gaze(L, cross - 1.2, 'partner'); gaze(K, cross - 0.6, 'partner');
K.mood(cross - 0.4, 'NGHI_NGO');
shot(cross + 0.6, 1.8, 1.55, -1);               // cận mắt Khải
K.turn(cross + 1.2, 66); L.turn(cross + 1.7, -64);
L.pose(cross - 0.5, ''); K.pose(cross - 0.5, '');
shot(cross + 3.2, 2.0, 1.45, 1);                // cận Linh
L.mood(cross + 1.8, 'NGHI_NGO');
gaze(L, cross + 2.0, 'partner'); gaze(K, cross + 1.6, 'partner');
c = cross + 4.2;
const a1 = line(K, 'Ơ... là... Linh đúng không?', { pre: 0, mood: 'NGAC_NHIEN', gesture: false });
L.mood(a1.end + 0.1, 'NGAC_NHIEN');
const a2 = line(L, 'Ơ?! Khải đó hả?!', { pre: 0.9, mood: 'CUOI_TUOI', act: 'OM_NGUC', shot: [2.8, 1.45, 0] });
L.stop(a2.end + 0.8, 'OM_NGUC');
L.walk(a2.end + 0.1, a2.end + 0.6, 0.62, 0.3);
const a3 = line(L, 'Trời ơi... lâu quá không gặp! Nhìn không ra luôn á!', { pre: 0.4, shot: [3.0, 1.45, 1] });
K.pose(a3.start, '', ['HAND_RIGHT', 'HAND_LEFT']);
K.mood(a3.end - 0.5, 'CUOI_HIP');
shot(a3.end + 0.1, 2.0, 1.55, -1);
K.act(a3.end + 0.3, 'GAI_DAU');
const a4 = line(K, 'Ha ha... cậu cũng khác gì đâu.', { pre: 0.5, mood: 'XAU_HO', gesture: false });
gaze(K, a4.end + 0.2, 'partnerHead'); 
const a5 = line(K, 'Mà... giờ trông trưởng thành ghê nhỉ.', { pre: 0.7, mood: 'CUOI_HIP', shot: [3.2, 1.5, -1] });
const a6 = line(L, 'Ủa? Ý cậu hồi trước tớ không trưởng thành hả?', { pre: 0.5, mood: 'CUOI_HIP', shot: [2.4, 1.45, 1] });
const a7 = line(K, 'À không, tớ có nói vậy đâu...', { pre: 0.3, mood: 'XAU_HO', act: 'NHUN_VAI', shot: [2.6, 1.5, -1], gesture: false });
const a8 = line(L, 'Thôi đi, nghe là biết rồi!', { pre: 0.2, mood: 'CUOI_TUOI', shot: [3.4, 1.4, 0], gesture: false });
// hai người bật cười, máy lùi ra toàn cảnh
K.mood(a8.start + 0.3, 'CUOI_TUOI');
shot(a8.end + 0.4, 8.2, 1.65, 0, 'hold');
gaze(K, a8.end + 0.5, 'ground'); gaze(L, a8.end + 0.8, 'ground'); gaze(K, a8.end + 2.2, 'partner');
crowd('ng5', a8.end, mid(a8.end + 3), 1, 1.2); crowd('ng8', a8.end + 2, mid(a8.end + 6), -1, 1.0); crowd('ng4', a8.end + 3, mid(a8.end + 6), -1, 2.8);
const s4 = a8.end + 4.4;

// =====================================================================
// CẢNH 4 · NHỮNG NGƯỜI BẠN CŨ (đi song song, trò chuyện)
// =====================================================================
c = s4;
L.turn(s4 - 0.2, 90); K.turn(s4 - 0.2, 90);
L.mood(s4 - 0.2, 'DIU_DANG'); K.mood(s4 - 0.2, 'MIM_CUOI');
L.pose(s4 - 0.1, 'Thư thả'); K.pose(s4 - 0.1, 'Thư thả');
// bước đi: Linh nhanh dần, hai người ban đầu cách xa rồi sát lại

shot(s4, 6.2, 1.3, 0, 'hold');
const d1 = line(L, 'Mà cậu đang làm gì ở đây vậy? Đi du lịch à?', { pre: 0.3 });
const d2 = line(K, 'Cũng gần như vậy. Tớ chỉ ra ngoài đi dạo thôi.', { pre: 0.6 });
const d3 = line(L, 'Đi dạo một mình á?', { pre: 0.4, gesture: false });
const d4 = line(K, 'Ừ. Có vấn đề gì sao?', { pre: 0.5, gesture: false });
const d5 = line(L, 'Không có gì. Chỉ là thấy cậu vẫn giống hồi trước thôi.', { pre: 0.7, mood: 'CUOI_HIP', shot: [3.4, 1.4, 0] });
const d6 = line(K, 'Giống chỗ nào?', { pre: 0.4, gesture: false });
const d7 = line(L, 'Chẳng biết nữa... vẫn cái kiểu mặt lúc nào cũng như đang buồn ngủ ấy.', { pre: 0.9, mood: 'CUOI_KHAY' });
const d8 = line(K, 'Ê...', { pre: 0.4, mood: 'HON_DOI', gesture: false });
L.mood(d8.end, 'CUOI_TUOI'); K.mood(d8.end + 0.8, 'CUOI_TUOI'); K.act(d8.end + 0.8, 'LAC_DAU');
shot(d8.end, 3.0, 1.4, 0);
gaze(K, d8.end + 0.3, 'ground'); gaze(L, d8.end + 0.3, 'partner');
// khoảng lặng, máy từ phía sau
c = d8.end + 2.2;
shot(c, 5.6, 1.3, 0, 'hold'); L.mood(c, 'DIU_DANG'); K.mood(c, 'MIM_CUOI');
gaze(L, c + 0.4, 'roof'); gaze(K, c + 0.6, 'ahead');
const e1 = line(L, 'Còn cậu thì sao? Dạo này thế nào rồi?', { pre: 2.4 });
gaze(L, e1.end + 0.2, 'partner');
const e2 = line(K, 'Ừm... cũng bình thường. Không có gì đặc biệt lắm.', { pre: 0.9, mood: 'BINH_THUONG' });
const e3 = line(L, 'Vẫn vậy nhỉ.', { pre: 0.5, gesture: false });
const e4 = line(K, 'Còn cậu?', { pre: 0.5, gesture: false });
// Linh im lặng, nhìn tay
L.act(e4.end + 0.2, 'NHIN_TAY'); L.mood(e4.end + 0.4, 'HOAI_NIEM'); gaze(L, e4.end + 0.3, 'ground');
shot(e4.end + 0.4, 2.6, 1.35, 1);
c = e4.end + 2.6;
const f1 = line(L, 'Tớ á... dạo này hơi bận.', { pre: 0, gesture: false });
L.stop(f1.end + 0.2, 'NHIN_TAY'); L.mood(f1.end, 'MIM_CUOI');
const f2 = line(L, 'Công việc ở bệnh viện nhiều hơn tớ nghĩ. Có những hôm về đến phòng chỉ muốn nằm xuống ngủ luôn.', { pre: 1.3, mood: 'DIU_DANG', shot: [3.8, 1.35, 1] });
gaze(L, f2.end + 0.2, 'partner'); L.act(f2.end + 0.5, 'NHUN_VAI');
shot(f2.end + 0.4, 2.2, 1.45, 1);
const f3 = line(L, 'Nhưng mà cũng quen dần rồi. Làm y tá mà, đâu có nhàn được.', { pre: 0.6 });
shot(f3.end + 0.2, 3.0, 1.45, -1);
const f4 = line(K, 'Nghe có vẻ vất vả nhỉ.', { pre: 0.6, mood: 'SUY_TU', gesture: false });
const f5 = line(L, 'Ừm... đôi lúc cũng mệt thật.', { pre: 0.6, gesture: false, shot: [2.6, 1.45, 1] });
gaze(L, f5.end + 0.2, 'shop');
const f6 = line(L, 'Nhưng mà khi thấy bệnh nhân khỏe lại, tớ lại cảm thấy mọi thứ cũng đáng.', { pre: 1.2, mood: 'HOAI_NIEM' });
shot(f6.end + 0.3, 2.6, 1.5, -1);
gaze(K, f6.end + 0.4, 'partner'); K.mood(f6.end + 0.5, 'SUY_TU');
const g1 = line(K, 'Vậy thì tốt rồi.', { pre: 3.0, gesture: false });
gaze(K, g1.end + 0.2, 'ahead');
const g2 = line(K, 'Nhưng cũng nhớ nghỉ ngơi đấy. Đừng có làm việc đến kiệt sức.', { pre: 1.1, mood: 'DIU_DANG', shot: [3.4, 1.4, 0] });
const g3 = line(L, 'Ơ... cậu đang lo cho tớ đấy à?', { pre: 0.8, mood: 'NGAC_NHIEN', shot: [2.4, 1.45, 1], gesture: false });
const g4 = line(K, 'Không. Tớ chỉ không muốn lần sau gặp lại cậu phải nói chuyện với một cái xác biết đi thôi.', { pre: 0.9, mood: 'MIM_CUOI', shot: [2.8, 1.5, -1] });
const g5 = line(L, 'Khải!!!', { pre: 0.3, mood: 'CUOI_TUOI', shot: [4.2, 1.35, 0], gesture: false });
// Linh đánh nhẹ vào tay Khải, Khải né
later.push(() => {
  const t = g5.start + 0.5, dy = (K.y(t) - L.y(t)) * 100, dx = (K.x - L.x) * 100 + 8;
  L.tracks.handRight = [{ t: t - 0.5, v: [r2(dx * 0.4), r2(dy * 0.35), 128], ease: 'smooth' }, { t, v: [r2(dx), r2(dy), 120], ease: 'smooth' },
    { t: t + 0.3, v: [r2(dx * 0.5), r2(dy * 0.4), 126], ease: 'smooth' }, { t: t + 0.8, v: null, ease: 'hold' }];
});
K.act(g5.start + 0.45, 'NE_NGUOI'); K.mood(g5.start + 0.6, 'CUOI_TUOI');
const s5 = g5.end + 1.6;
shot(g5.end + 0.2, 5.4, 1.3, 0);
crowd('ng7', s4 + 8, mid(s4 + 14), -1, 1.2); crowd('ng1', s4 + 20, mid(s4 + 26), 1, 1.25); crowd('ng6', s4 + 32, mid(s4 + 38), -1, 1.1); crowd('ng2', s4 + 44, mid(s4 + 50), 1, 1.2);

// =====================================================================
// CẢNH 5 · NHỮNG KỶ NIỆM CŨ (qua chiếc ghế dưới gốc cây)
// =====================================================================
c = g5.end + 1.8;
shot(c, 6.4, 1.35, 0, 'hold');
const bench = c;
K.mood(c, 'MIM_CUOI'); L.mood(c, 'DIU_DANG');
gaze(L, c + 0.2, 'goods'); gaze(L, c + 2.0, 'far'); gaze(K, c + 0.5, 'shop'); gaze(K, c + 2.6, 'ahead');
const h1 = line(L, 'À... tự nhiên tớ nhớ hồi đi học.', { pre: 2.2, shot: [3.2, 1.4, 1], gesture: false });
gaze(K, h1.end, 'partner');
const h2 = line(K, 'Hửm? Sao thế?', { pre: 0.5, gesture: false });
const h3 = line(L, 'Cậu còn nhớ hồi lớp mình đi dã ngoại không?', { pre: 0.5, mood: 'CUOI_HIP' });
gaze(L, h3.end, 'partner');
const h4 = line(K, 'Đi dã ngoại nào?', { pre: 0.5, mood: 'NGHI_NGO', gesture: false });
const h5 = line(L, 'Trời ơi, cái lần cả lớp đi tham quan ấy! Cậu bị lạc đoàn, xong còn kéo tớ đi tìm đường nữa!', { pre: 0.4, mood: 'CUOI_TUOI', shot: [3.6, 1.4, 0] });
K.act(h5.end + 0.2, 'GAI_DAU'); gaze(K, h5.end + 0.3, 'sky'); K.mood(h5.end + 0.3, 'SUY_TU');
shot(h5.end + 0.3, 2.5, 1.5, -1);
const h6 = line(K, 'Khoan đã... hình như tớ nhớ rồi.', { pre: 2.0, mood: 'CUOI_TUOI', gesture: false });
const h7 = line(K, 'Nhưng mà cuối cùng chẳng phải chính cậu mới là người đi nhầm đường sao?', { pre: 0.6, mood: 'CUOI_HIP', shot: [3.0, 1.45, 0] });
const h8 = line(L, 'Ơ?!', { pre: 0.3, mood: 'NGAC_NHIEN', gesture: false });
gaze(L, h8.end, 'partner'); L.turn(h8.end + 0.2, -62);
shot(h8.end + 0.2, 2.4, 1.45, 1);
L.mood(h8.end + 0.3, 'HON_DOI');
const h9 = line(L, 'Đó là tại cậu bảo đi hướng đó mà!', { pre: 0.6, gesture: false });
const h10 = line(K, 'Tớ chỉ đoán thôi mà.', { pre: 0.5, mood: 'XAU_HO', act: 'NHUN_VAI', shot: [2.8, 1.5, -1], gesture: false });
const h11 = line(L, 'Đoán mà nói chắc chắn như đúng rồi ấy!', { pre: 0.4, shot: [3.0, 1.45, 1], gesture: false });
L.mood(h11.end + 0.2, 'CUOI_TUOI'); K.mood(h11.end + 0.4, 'CUOI_TUOI');
L.act(h11.end + 0.8, 'LAC_DAU'); K.act(h11.end + 1.0, 'NHUN_VAI');
shot(h11.end + 0.3, 5.0, 1.3, 0);
// Khải lắng xuống
c = h11.end + 3.2;
K.mood(c - 0.2, 'HOAI_NIEM'); L.mood(c + 0.2, 'DIU_DANG');
gaze(K, c, 'partner'); gaze(K, c + 1.5, 'ahead'); gaze(L, c + 0.6, 'roof');
shot(c, 2.5, 1.5, -1);
const i1 = line(K, 'Thật ra... cũng lâu thật rồi nhỉ.', { pre: 1.0, gesture: false });
const i2 = line(L, 'Ừ.', { pre: 0.9, gesture: false, shot: [3.0, 1.45, 1] });
gaze(L, i2.end, 'far');
const i3 = line(L, 'Không ngờ lại gặp cậu ở đây.', { pre: 2.2, mood: 'HOAI_NIEM', gesture: false });
const i4 = line(K, 'Tớ cũng vậy.', { pre: 0.9, gesture: false, shot: [3.4, 1.4, -1] });
shot(i4.end + 0.8, 6.0, 1.3, 0);
gaze(K, i4.end + 1.0, 'ground'); gaze(L, i4.end + 1.4, 'roof');
const i5 = line(L, 'Thời gian trôi nhanh thật...', { pre: 3.6, gesture: false, shot: [3.0, 1.45, 1] });
K.act(i5.end + 0.7, 'GAT_DAU');
shot(i5.end + 0.6, 7.0, 1.4, 0, 'linear'); shot(i5.end + 5.6, 10.5, 1.7, 0);
const s6 = i5.end + 6.2;
crowd('ng3', s5 + 6, mid(s5 + 10), 1, 2.4); crowd('ng5', s5 + 16, mid(s5 + 22), -1, 1.1); crowd('ng8', s5 + 26, mid(s5 + 31), 1, 1.0); crowd('ng4', s5 + 34, mid(s5 + 38), -1, 2.6);

// =====================================================================
// CẢNH 6 · MỘT LỜI MỜI NHỎ (quầy nước)
// =====================================================================
c = s6;
shot(c, 4.6, 1.35, 0, 'hold');
gaze(L, c, 'goods'); gaze(L, c + 1.6, 'partner'); gaze(K, c + 0.4, 'ahead');
const j1 = line(L, 'À... cậu có muốn uống gì không?', { pre: 1.0, mood: 'MIM_CUOI', gesture: false });
const j2 = line(K, 'Hửm?', { pre: 0.5, mood: 'BINH_THUONG', gesture: false });
const j3 = line(L, 'Tớ hơi khát. Với lại... hiếm khi mới gặp lại mà.', { pre: 0.5, shot: [2.6, 1.45, 1] });
gaze(L, j3.end, 'partner'); L.mood(j3.end + 0.2, 'MIM_CUOI');
const j4 = line(L, 'Hay là ngồi uống gì đó một chút đi?', { pre: 1.0, shot: [2.8, 1.45, 0], gesture: false });
const j5 = line(K, 'Ừ, được thôi.', { pre: 0.8, mood: 'MIM_CUOI', gesture: false });
K.act(j5.end + 0.2, 'GAT_DAU');
// Linh đi trước, Khải theo sau
const go6 = j5.end + 1.2;
L.turn(go6 - 0.2, 90); K.turn(go6 - 0.2, 90); K.pose(go6 - 0.3, 'Đi dạo một tay túi'); L.pose(go6 - 0.3, 'Thư thả');
L.walk(go6, go6 + 5.2, 0.8); K.walk(go6 + 1.1, go6 + 5.0, 0.7);
shot(go6, 5.0, 1.3, 1, 'linear'); shot(go6 + 3.0, 5.0, 1.3, 1);
const back = go6 + 5.6;
L.turn(back, -70);
shot(back - 0.2, 3.0, 1.45, 1);
const j6 = line(L, 'Nhanh lên nào!', { pre: 0, shot: null, mood: 'CUOI_TUOI', gesture: false }); c = back;
const j7 = line(K, 'Biết rồi, biết rồi...', { pre: 0.9, mood: 'MIM_CUOI', gesture: false });
K.walk(j7.start + 0.6, j7.start + 3.0, 0.9);
shot(j7.start, 3.2, 1.4, 0);
const end = j7.end + 1.4;
shot(end, 3.8, 1.3, 0, 'hold'); shot(end + 0.8, 9.5, 1.7, 0, 'linear'); shot(end + 6.0, 9.5, 1.7, 0);
K.turn(end + 3.2, 60); L.turn(end + 3.2, -62);
const total = end + 8.5;
crowd('ng7', s6 + 2, mid(s6 + 8), -1, 1.2); crowd('ng1', s6 + 12, mid(s6 + 18), 1, 1.2); crowd('ng2', s6 + 20, mid(s6 + 26), -1, 1.0);

// ---------- đi bộ cảnh 4 và 5: chậm, dừng ở những lúc lặng ----------
for (const [a, b] of [[0, 14], [21, 29], [31, 40], [58, 70], [78, 95], [97, 104], [142, 146]]) { L.walk(s4 + a, s4 + b, 0.4); K.walk(s4 + a + 0.4, s4 + b + 0.1, 0.42); }
fidget(K, L, s4 + 41, s4 + 58, { turn: 64, sign: 1, dir: 1 }); fidget(L, K, s4 + 41, s4 + 58, { turn: 62, sign: -1, dir: 1 });
fidget(K, L, bench + 24, bench + 48, { turn: 62, sign: 1, dir: 1, noTurn: false }); fidget(L, K, bench + 24, bench + 48, { turn: 62, sign: -1, dir: 1 });

// ---------- hoàn tất: nhìn, đám đông, ghi tệp ----------
later.forEach(fn => fn());
const fade = [{ t: 0, v: [1], ease: 'smooth' }, { t: 2.2, v: [0], ease: 'hold' }, { t: total - 3.2, v: [0], ease: 'smooth' }, { t: total, v: [1], ease: 'hold' }];
// mây trôi rất chậm
layerKeys('tk_troi').push({ t: 0, v: [0], ease: 'linear' }, { t: total, v: [-5], ease: 'hold' });
const clean = keys => keys.sort((a, b) => a.t - b.t).map(k => ({ ...k, t: r2(k.t) }));
const tracks = { shot: clean(shots), fade };
for (const [id, keys] of Object.entries(layers)) tracks['layer:' + id] = clean(keys);
const lead = K.json({ seconds: r2(total), start: [K.x, K.y0] });
lead.tracks = { ...lead.tracks, ...tracks };
const round = a => JSON.parse(JSON.stringify(a, (k, v) => typeof v === 'number' ? r2(v) : v));
const doc = round({ ...lead, partner: { character: 'nurse', at: [L.x, r2(L.y0 - K.y0)], ...L.json() } });
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, '../data/cutscene/chieu_tinh_co.json'), '{\n' + Object.entries(doc).map(([k, v]) => ' ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
  console.log('Đã sinh chieu_tinh_co.json:', r2(total), 'giây');
}
module.exports = { K, L, at, doc, marks: { s4, s5: bench, s6, go6, total }, lines: { d1,d8,e1,e4,f1,f2,f3,f5,f6,g1,g2,g4,g5,h1,h5,h7,i1,i3,i5,j1,j5 } };

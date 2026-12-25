// Đoán nét mặt cho câu thoại chưa khai "feel": theo dấu câu, từ ngữ rồi tới tính người nói. Câu nào đã khai thì giữ nguyên.
// An, Đức, Khải chỉ có nét theo giọng nói, không có nét lảng tránh hay giấu giếm: nét ấy phải khai tay, đúng chỗ kịch bản muốn lộ.
const LUAT = [
  [/đụ |mẹ mày|câm |im đi|cút|biến đi|điên hả|dẹp/i, ['GAT', 'BUC_BOI']],
  [/xin lỗi|mất rồi|chết|giỗ|khóc|quan tài|đám tang|không còn|bảy năm/i, ['CHUNG_LONG', 'THAN_THO', 'BUON']],
  [/sợ|coi chừng|nguy|bị đuổi|nằm viện|không ổn|cẩn thận|đừng/i, ['LO_LANG']],
  [/dzô|ha ha|mắc cười|vui|ngon|cưới|đẹp trai|dễ thương/i, ['CUOI_KHOAI', 'MIM_CUOI']],
  [/^(ủa|trời|ê|hả|ơ)[ ,.!?…]|cái gì\?|gì vậy\?|hả\?$|thiệt (hả|không)\?/i, ['CHUNG_HUNG', 'KHO_HIEU']],
  [/^…/, ['NGAP_NGUNG']],
  [/…$/, ['THAN_THO', 'SUY_TU']],
  [/!$/, ['NGAC_NHIEN']],
  [/\?$/, ['KHO_HIEU', 'NGHI_NGO', 'SUY_TU']],
  [/cảm ơn|dạ[ ,.]|con à|nghe con|ăn đi|uống đi|giữ gìn/i, ['DIU_DANG']],
  [/nhớ|hồi đó|hồi trước|ngày xưa|năm đó/i, ['HOAI_NIEM', 'SUY_TU']]
];
const TINH = { An: ['NGHIEM_NGHI', 'BINH_THUONG', 'SUY_TU'], 'Đức': ['MET_MOI', 'BINH_THUONG', 'SUY_TU'], 'Khải': ['BINH_THUONG', 'SUY_TU', 'NGHIEM_NGHI'], Vy: ['BINH_THUONG', 'NGHIEM_NGHI', 'SUY_TU'] };
const THUONG = ['BINH_THUONG', 'SUY_TU', 'DIU_DANG'];
const so = s => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7);
const doan = (who, text) => { const cau = text.trim(), hop = LUAT.find(([re]) => re.test(cau))?.[1] ?? TINH[who] ?? THUONG; return hop[so(cau) % hop.length]; };
/** Đi qua mọi câu theo thứ tự nói, vào hết các nhánh (chọn lời, hỏi, vặn, chìa đồ). nho: việc tay chân gần nhất của từng người, câu sau không khai thì làm tiếp việc đó. */
function dien(o, nho = {}) {
  if (Array.isArray(o)) { for (const x of o) dien(x, nho); return o; }
  if (!o || typeof o !== 'object') return o;
  if (o.who && o.text) {
    if (o.act !== undefined) nho[o.who] = o.act;
    if (!o.feel) { o.feel = doan(o.who, o.text); if (o.act === undefined && nho[o.who]) o.act = nho[o.who]; }
  }
  for (const [ten, viec] of Object.entries(o.crew ?? {})) if (viec.act !== undefined) nho[ten] = viec.act;
  for (const [k, v] of Object.entries(o)) if (k !== 'crew' && v && typeof v === 'object') for (const nhanh of Array.isArray(v) ? (k === 'lines' ? [v] : v) : [v]) dien(nhanh, { ...nho });
  return o;
}
module.exports = { dien, doan };

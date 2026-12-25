/** Tông riêng của một map hay một căn phòng (mục look trong dữ liệu) đè lên tông màu gốc của khung hình. */
export const colour = text => [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16) / 255);

/** ink, person, form, tint, blur, paint không thuộc nguồn sáng nên để riêng; còn lại là các mục của theme. */
export function applyLook(frame, look, inked = true) {
  const { ink, person, form, tint, blur, paint, ...tone } = look ?? {};
  for (const [key, value] of Object.entries(tone)) frame.theme[key] = typeof value === 'string' ? parseInt(value.slice(1), 16) : value;
  if (ink && inked) frame.ink = { ...ink, color: ink.color && colour(ink.color) };
}

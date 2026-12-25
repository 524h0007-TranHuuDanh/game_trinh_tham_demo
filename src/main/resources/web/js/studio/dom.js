/** Vài hàm dựng phần tử và ghép dòng lệnh dùng chung cho trình chỉnh sửa. */
export function make(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(c => c !== null && c !== undefined));
  return node;
}

export const button = (label, onclick, title = '') => make('button', { type: 'button', textContent: label, onclick, title });

/** Tham số có khoảng trắng phải nằm trong ngoặc kép. */
export const quote = text => /\s/.test(text) || text === '' ? `"${text}"` : text;

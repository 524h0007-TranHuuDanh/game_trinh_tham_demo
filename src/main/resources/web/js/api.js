/** Cầu nối với máy chủ Java. */
export async function command(line, group = '') {
  const response = await fetch('/api/command' + (group ? '?group=' + group : ''), { method: 'POST', body: line });
  return response.json();
}

const TRIES = 5, FIRST_WAIT = 300;

/** GET trọn gói. Mạng di động hay đứt giữa chừng nên rớt thì thử lại, mỗi lần đợi lâu gấp đôi; máy chủ đã trả lời (kể cả báo lỗi) thì thôi. */
export async function download(path) {
  for (let tried = 1; ; tried++) {
    try {
      const response = await fetch(path), body = await response.arrayBuffer();
      return new Response(body, { status: response.status, headers: response.headers });
    } catch (error) {
      if (tried === TRIES) throw new Error('Mạng chập chờn, không tải được ' + path);
      await new Promise(done => setTimeout(done, FIRST_WAIT * 2 ** (tried - 1)));
    }
  }
}

/** Ảnh trong data/sprites. */
export async function loadPicture(path) {
  const response = await download('/api/sprite/' + path);
  if (!response.ok) throw new Error('Không tải được ảnh ' + path);
  const image = new Image(), url = URL.createObjectURL(await response.blob());
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function getJson(path) {
  const response = await download(path);
  if (!response.ok) throw new Error((await response.json()).message);
  return response.json();
}

export async function postJson(path, body) {
  const response = await fetch(path, { method: 'POST', body: JSON.stringify(body) });
  if (!response.ok) throw new Error((await response.json()).message);
  return response;
}

export async function getBytes(path) {
  const response = await download(path);
  if (!response.ok) throw new Error((await response.json()).message);
  return response.arrayBuffer();
}

export async function getFloats(path) {
  const response = await download(path);
  if (!response.ok) throw new Error((await response.json()).message);
  return { data: new Float32Array(await response.arrayBuffer()), headers: response.headers };
}

/** Engine gửi hàng chục gói mỗi giây; im lâu hơn chừng này (ms) là đường truyền đã chết. */
const SILENCE = 4000;
/** Qua mạng xa thì báo lại đã nhận tới khung nào, thưa nhất chừng này (ms), để máy chủ không dồn khung cũ. */
const REPORT = 120;

/**
 * Nhận trạng thái engine mỗi nhịp. EventSource chỉ tự nối lại khi rớt mạng thường; gặp trạm trung chuyển báo lỗi hay
 * điện thoại đổi sóng thì nó bỏ cuộc hoặc treo im, nên ở đây tự canh và mở đường mới.
 */
export function listen(onFrame, onDrop) {
  let source = null, heard = 0, reported = 0;
  const connect = () => {
    source?.close();
    heard = performance.now();
    const id = Math.random().toString(36).slice(2);
    source = new EventSource('/api/stream?' + id);
    // Tab bị che thì khỏi giải mã: mỗi gói đã đủ trạng thái, quay lại là có ngay gói mới.
    source.onmessage = event => {
      heard = performance.now();
      if (event.lastEventId && heard - reported > REPORT) {
        reported = heard;
        fetch('/api/heard', { method: 'POST', body: id + ' ' + event.lastEventId }).catch(() => {});
      }
      if (!document.hidden) onFrame(JSON.parse(event.data));
    };
    source.onerror = onDrop;
  };
  connect();
  setInterval(() => {
    if (document.hidden || performance.now() - heard < SILENCE) return;
    onDrop();
    connect();
  }, 1000);
}

/** Bọc một hàm bất đồng bộ: đang bận thì chỉ giữ lần gọi mới nhất. */
export function latestOnly(task) {
  let busy = false;
  let waiting = null;
  return async function run(...args) {
    if (busy) {
      waiting = args;
      return;
    }
    busy = true;
    try {
      await task(...args);
    } finally {
      busy = false;
      if (waiting) {
        const next = waiting;
        waiting = null;
        run(...next);
      }
    }
  };
}

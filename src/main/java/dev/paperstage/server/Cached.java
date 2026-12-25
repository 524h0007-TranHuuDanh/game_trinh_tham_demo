package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collections;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.zip.GZIPOutputStream;

/**
 * Trả lời GET có lưu đệm. Mỗi nội dung mang một dấu (ETag) tính từ chính nó: trình duyệt giữ bản cũ, lần sau chỉ hỏi "còn đúng không"
 * và nhận 304 rỗng nếu chưa đổi. Sửa dữ liệu là dấu đổi theo nên không bao giờ thấy bản cũ.
 */
final class Cached {
    /** Nhỏ hơn chừng này thì gửi luôn cho gọn. */
    private static final int SMALL = 1024, KEPT = 48;
    /** Bản nén gần đây, theo dấu: khỏi nén lại 22 MB lưới phòng ở mỗi lần mở trang. */
    private static final Map<String, byte[]> PACKED = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, byte[]> eldest) { return size() > KEPT; }
    });

    private Cached() { }

    static boolean fits(HttpExchange x, int status, byte[] body) {
        return status == 200 && body.length >= SMALL && "GET".equals(x.getRequestMethod());
    }

    static void send(HttpExchange x, String type, byte[] body) throws IOException {
        String mark = mark(body);
        boolean pack = overNetwork(x) && !type.startsWith("image/");
        String tag = '"' + mark + (pack ? "-gz" : "") + '"';
        var headers = x.getResponseHeaders();
        headers.set("Content-Type", type);
        headers.set("Cache-Control", "private, no-cache"); // được giữ, nhưng phải hỏi lại trước khi dùng
        headers.set("Vary", "Accept-Encoding");
        headers.set("ETag", tag);
        String known = x.getRequestHeaders().getFirst("If-None-Match");
        // Trạm trung chuyển có thể nén lại và đổi dấu thành dạng yếu W/"..."
        if (known != null && known.contains(tag)) {
            x.sendResponseHeaders(304, -1);
            x.close();
            return;
        }
        byte[] out = body;
        if (pack) {
            out = PACKED.get(mark);
            if (out == null) PACKED.put(mark, out = gzip(body));
            headers.set("Content-Encoding", "gzip");
        }
        x.sendResponseHeaders(200, out.length);
        x.getResponseBody().write(out);
        x.close();
    }

    /** Người xem ở ngoài, tới qua trạm trung chuyển như ngrok: đường truyền hẹp nên đáng nén. Cùng máy thì gửi thẳng nhanh hơn. */
    static boolean overNetwork(HttpExchange x) {
        String accepts = x.getRequestHeaders().getFirst("Accept-Encoding");
        return x.getRequestHeaders().containsKey("X-Forwarded-For") && accepts != null && accepts.contains("gzip");
    }

    private static byte[] gzip(byte[] body) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream(body.length / 4);
        try (GZIPOutputStream zip = new GZIPOutputStream(out)) { zip.write(body); }
        return out.toByteArray();
    }

    private static String mark(byte[] body) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(body), 0, 12);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}

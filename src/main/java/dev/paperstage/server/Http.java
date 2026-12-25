package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Hàm nhỏ cho việc đọc và trả lời HTTP. */
final class Http {
    private static final int MAX_BODY = 32 * 1024 * 1024;

    private Http() { }

    static void send(HttpExchange exchange, int status, String type, byte[] body) throws IOException {
        if (Cached.fits(exchange, status, body)) {
            Cached.send(exchange, type, body);
            return;
        }
        exchange.getResponseHeaders().set("Content-Type", type);
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, body.length == 0 ? -1 : body.length);
        if (body.length > 0) exchange.getResponseBody().write(body);
        exchange.close();
    }

    static void json(HttpExchange exchange, int status, String body) throws IOException {
        send(exchange, status, "application/json; charset=utf-8", body.getBytes(StandardCharsets.UTF_8));
    }

    static byte[] body(HttpExchange exchange) throws IOException {
        byte[] bytes = exchange.getRequestBody().readNBytes(MAX_BODY + 1);
        if (bytes.length > MAX_BODY) throw new IllegalArgumentException("Dữ liệu gửi lên quá lớn");
        return bytes;
    }

    static String text(HttpExchange exchange) throws IOException { return new String(body(exchange), StandardCharsets.UTF_8); }

    static Map<String, String> query(HttpExchange exchange) {
        Map<String, String> out = new HashMap<>();
        String raw = exchange.getRequestURI().getRawQuery();
        if (raw == null) return out;
        for (String pair : raw.split("&")) {
            String[] parts = pair.split("=", 2);
            out.put(parts[0], parts.length < 2 ? "" : URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
        }
        return out;
    }

    /** Chỉ nhận yêu cầu từ chính máy này, để trang web khác không điều khiển được engine. */
    static boolean isLocal(HttpExchange exchange) {
        String host = exchange.getRequestHeaders().getFirst("Host");
        String origin = exchange.getRequestHeaders().getFirst("Origin");
        return isLocalName(host == null ? null : "http://" + host) && (origin == null || isLocalName(origin));
    }

    private static boolean isLocalName(String url) {
        if (url == null) return false;
        try {
            String name = URI.create(url).getHost();
            return "localhost".equals(name) || "127.0.0.1".equals(name);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}

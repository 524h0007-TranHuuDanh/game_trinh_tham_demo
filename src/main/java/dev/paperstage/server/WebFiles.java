package dev.paperstage.server;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Trang web nằm trong gói chương trình: html, js, css. */
final class WebFiles {
    private static final Map<String, String> TYPES = Map.of("html", "text/html; charset=utf-8",
            "js", "text/javascript; charset=utf-8", "css", "text/css; charset=utf-8");
    private static final Pattern IMPORT = Pattern.compile("(?m)^\\s*(?:import|export)\\b[^'\"]*?['\"](\\.{1,2}/[^'\"]+)['\"]");
    private static final String ENTRY = "/js/main.js", SPOT = "<!-- preload -->";

    static String type(String path) { return TYPES.get(path.substring(path.lastIndexOf('.') + 1)); }

    /** Nội dung file, null nếu không có. */
    byte[] read(String path) throws IOException {
        if (type(path) == null || path.contains("..")) return null;
        try (InputStream in = getClass().getResourceAsStream("/web" + path)) {
            byte[] body = in == null ? null : in.readAllBytes();
            return path.equals("/index.html") && body != null ? withPreloads(body) : body;
        }
    }

    /** Khai trước mọi mô-đun JS: trình duyệt tải song song một lượt, khỏi mở từng file mới biết file kế tiếp. */
    private byte[] withPreloads(byte[] page) throws IOException {
        Set<String> modules = new LinkedHashSet<>();
        follow(ENTRY, modules);
        String links = modules.stream().map(m -> "<link rel=\"modulepreload\" href=\"" + m + "\">").collect(Collectors.joining("\n"));
        return new String(page, StandardCharsets.UTF_8).replace(SPOT, links).getBytes(StandardCharsets.UTF_8);
    }

    private void follow(String path, Set<String> seen) throws IOException {
        byte[] body = seen.contains(path) ? null : read(path);
        if (body == null) return;
        seen.add(path);
        Matcher m = IMPORT.matcher(new String(body, StandardCharsets.UTF_8));
        while (m.find()) follow(URI.create(path).resolve(m.group(1)).getPath(), seen);
    }
}

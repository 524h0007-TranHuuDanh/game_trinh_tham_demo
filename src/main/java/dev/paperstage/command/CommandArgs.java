package dev.paperstage.command;

import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.paint.Colors;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Tham số của một dòng lệnh: phần theo thứ tự và phần dạng khóa=giá_trị. */
public final class CommandArgs {
    private final String command;
    private final List<String> positional = new ArrayList<>();
    private final Map<String, String> named = new LinkedHashMap<>();
    private final Set<String> used = new HashSet<>();

    private String raw = "";

    private CommandArgs(String command) { this.command = command; }

    /** Nguyên văn phần còn lại sau tên lệnh và skip tham số; dùng cho JSON vì không bị tách hay bỏ ngoặc. */
    public String rest(int skip) { return raw.substring(end(raw, skip + 1)).strip(); }

    /** Vị trí ngay sau từ thứ count của dòng; phần trong ngoặc kép tính là một từ. */
    private static int end(String line, int count) {
        int at = 0;
        for (int i = 0; i < count; i++) {
            while (at < line.length() && Character.isWhitespace(line.charAt(at))) at++;
            boolean quoted = false;
            while (at < line.length() && (quoted || !Character.isWhitespace(line.charAt(at)))) {
                if (line.charAt(at++) == '"') quoted = !quoted;
            }
        }
        return at;
    }

    /** Tách dòng lệnh theo khoảng trắng; phần trong ngoặc kép được giữ nguyên. */
    public static CommandArgs parse(String line) {
        // Hai lệnh dữ liệu mang JSON nguyên văn ở cuối: chỉ tách phần đầu, phần sau đọc bằng rest().
        String head = line.stripLeading().startsWith("data.set ") ? line.substring(0, end(line, 3))
                : line.stripLeading().startsWith("data.write ") ? line.substring(0, end(line, 2)) : line;
        List<String> tokens = tokenize(head);
        if (tokens.isEmpty()) throw new IllegalArgumentException("Dòng lệnh trống");
        CommandArgs args = new CommandArgs(tokens.getFirst());
        args.raw = line;
        for (String token : tokens.subList(1, tokens.size())) {
            int equals = token.indexOf('=');
            if (equals > 0) args.named.put(token.substring(0, equals), token.substring(equals + 1));
            else args.positional.add(token);
        }
        return args;
    }

    public String command() { return command; }
    public List<String> positional() { return positional; }
    public boolean has(String key) { return named.containsKey(key); }

    /** Các khóa người dùng gõ mà lệnh không dùng tới, thường là gõ sai tên. */
    public List<String> unused() { return named.keySet().stream().filter(k -> !used.contains(k)).toList(); }

    public String required(int index, String meaning) {
        if (index >= positional.size()) throw new IllegalArgumentException("Thiếu " + meaning);
        return positional.get(index);
    }

    public String optional(int index, String fallback) { return index < positional.size() ? positional.get(index) : fallback; }

    public String text(String key, String fallback) {
        used.add(key);
        return named.getOrDefault(key, fallback);
    }

    public double number(String key, double fallback) { return has(key) ? toNumber(text(key, "")) : fallback; }
    public boolean flag(String key, boolean fallback) { return has(key) ? List.of("1", "true", "yes").contains(text(key, "")) : fallback; }
    public int color(String key, int fallback) { return has(key) ? Colors.parse(text(key, "")) : fallback; }
    public Vec3 vector(String key, Vec3 fallback) { return has(key) ? toVector(text(key, "")) : fallback; }
    public Vec2 size(String key, Vec2 fallback) { return has(key) ? toSize(text(key, "")) : fallback; }
    public Vec2 point(int index, String meaning) { return toPoint(required(index, meaning)); }

    /** Đọc mọi tham số từ vị trí from trở đi thành danh sách điểm. */
    public List<Vec2> points(int from) {
        return positional.stream().skip(from).flatMap(p -> List.of(p.trim().split("\\s+")).stream())
                .map(CommandArgs::toPoint).toList();
    }

    public static double toNumber(String text) {
        try {
            double value = Double.parseDouble(text);
            if (Double.isFinite(value)) return value;
        } catch (NumberFormatException ignored) {
            // Rơi xuống thông báo chung bên dưới.
        }
        throw new IllegalArgumentException("'" + text + "' không phải là số");
    }

    public static Vec2 toPoint(String text) {
        double[] v = split(text, ",", 2, "x,y");
        return new Vec2(v[0], v[1]);
    }

    public static Vec2 toSize(String text) {
        double[] v = split(text, "x", 2, "RỘNGxCAO");
        if (v[0] <= 0 || v[1] <= 0) throw new IllegalArgumentException("Kích thước phải lớn hơn 0");
        return new Vec2(v[0], v[1]);
    }

    public static Vec3 toVector(String text) {
        double[] v = split(text, ",", 3, "x,y,z");
        return new Vec3(v[0], v[1], v[2]);
    }

    private static double[] split(String text, String separator, int count, String shape) {
        String[] parts = text.split(separator);
        if (parts.length != count) throw new IllegalArgumentException("'" + text + "' phải có dạng " + shape);
        double[] out = new double[count];
        for (int i = 0; i < count; i++) out[i] = toNumber(parts[i]);
        return out;
    }

    private static List<String> tokenize(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder token = new StringBuilder();
        boolean quoted = false;
        for (char c : line.toCharArray()) {
            if (c == '"') quoted = !quoted;
            else if (Character.isWhitespace(c) && !quoted) {
                if (!token.isEmpty()) out.add(token.toString());
                token.setLength(0);
            } else token.append(c);
        }
        if (quoted) throw new IllegalArgumentException("Thiếu dấu ngoặc kép đóng");
        if (!token.isEmpty()) out.add(token.toString());
        return out;
    }
}

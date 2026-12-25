package dev.paperstage.storage;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Đọc và ghi JSON tối giản: Map, List, String, Number, Boolean và null. */
public final class Json {
    private final String text;
    private int at;

    private Json(String text) { this.text = text; }

    public static Object parse(String text) {
        Json reader = new Json(text);
        Object value = reader.value();
        reader.skipSpace();
        if (reader.at != text.length()) throw reader.error("thừa dữ liệu");
        return value;
    }

    public static String write(Object value) {
        StringBuilder out = new StringBuilder();
        write(out, value);
        return out.toString();
    }

    /** Bản dễ đọc cho file sửa tay được: nhóm ngắn nằm một dòng, nhóm dài thì xuống dòng và thụt vào. */
    public static String pretty(Object value) {
        StringBuilder out = new StringBuilder();
        pretty(out, value, "");
        return out.append('\n').toString();
    }

    private static void pretty(StringBuilder out, Object value, String indent) {
        String compact = write(value);
        if (compact.length() + indent.length() <= 110 || !(value instanceof Map<?, ?> || value instanceof List<?>)) {
            out.append(compact);
            return;
        }
        boolean object = value instanceof Map<?, ?>;
        Iterable<?> items = object ? ((Map<?, ?>) value).entrySet() : (List<?>) value;
        String inner = indent + "  ", separator = "";
        out.append(object ? '{' : '[');
        for (Object item : items) {
            out.append(separator).append('\n').append(inner);
            if (object) {
                Map.Entry<?, ?> e = (Map.Entry<?, ?>) item;
                writeString(out, String.valueOf(e.getKey()));
                out.append(": ");
                item = e.getValue();
            }
            pretty(out, item, inner);
            separator = ",";
        }
        out.append('\n').append(indent).append(object ? '}' : ']');
    }

    /** Tạo nhanh đối tượng từ dãy khóa, giá trị xen kẽ. */
    public static Map<String, Object> object(Object... pairs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) map.put((String) pairs[i], pairs[i + 1]);
        return map;
    }

    private static void write(StringBuilder out, Object value) {
        switch (value) {
            case null -> out.append("null");
            case Map<?, ?> map -> {
                out.append('{');
                String separator = "";
                for (Map.Entry<?, ?> e : map.entrySet()) {
                    out.append(separator);
                    writeString(out, String.valueOf(e.getKey()));
                    out.append(':');
                    write(out, e.getValue());
                    separator = ",";
                }
                out.append('}');
            }
            case Iterable<?> items -> {
                out.append('[');
                String separator = "";
                for (Object item : items) {
                    out.append(separator);
                    write(out, item);
                    separator = ",";
                }
                out.append(']');
            }
            case Double d -> writeNumber(out, d);
            case Float f -> writeNumber(out, f);
            case Number n -> out.append(n);
            case Boolean b -> out.append(b);
            default -> writeString(out, value.toString());
        }
    }

    /** Làm tròn 4 chữ số (0,1 mm) để gói tin nhỏ. */
    private static void writeNumber(StringBuilder out, double d) {
        double rounded = Math.round(d * 10000) / 10000.0;
        if (!Double.isFinite(rounded)) out.append('0');
        else if (rounded == Math.rint(rounded) && Math.abs(rounded) < 1e15) out.append((long) rounded);
        else out.append(rounded);
    }

    private static void writeString(StringBuilder out, String s) {
        out.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') out.append('\\').append(c);
            else if (c == '\n') out.append("\\n");
            else if (c < 32) out.append(String.format("\\u%04x", (int) c));
            else out.append(c);
        }
        out.append('"');
    }

    private Object value() {
        skipSpace();
        if (at >= text.length()) throw error("thiếu dữ liệu");
        char c = text.charAt(at);
        if (c == '{') return objectValue();
        if (c == '[') return listValue();
        if (c == '"') return stringValue();
        if (text.startsWith("true", at)) { at += 4; return true; }
        if (text.startsWith("false", at)) { at += 5; return false; }
        if (text.startsWith("null", at)) { at += 4; return null; }
        int start = at;
        while (at < text.length() && "+-.eE0123456789".indexOf(text.charAt(at)) >= 0) at++;
        if (start == at) throw error("ký tự lạ");
        return Double.parseDouble(text.substring(start, at));
    }

    private Map<String, Object> objectValue() {
        Map<String, Object> map = new LinkedHashMap<>();
        at++;
        while (!tryConsume('}')) {
            if (!map.isEmpty()) expect(',');
            skipSpace();
            String key = stringValue();
            expect(':');
            map.put(key, value());
        }
        return map;
    }

    private List<Object> listValue() {
        List<Object> list = new ArrayList<>();
        at++;
        while (!tryConsume(']')) {
            if (!list.isEmpty()) expect(',');
            list.add(value());
        }
        return list;
    }

    private String stringValue() {
        if (at >= text.length() || text.charAt(at) != '"') throw error("cần chuỗi");
        StringBuilder out = new StringBuilder();
        at++;
        while (at < text.length() && text.charAt(at) != '"') {
            char c = text.charAt(at++);
            if (c != '\\') {
                out.append(c);
                continue;
            }
            char escaped = text.charAt(at++);
            switch (escaped) {
                case 'n' -> out.append('\n');
                case 't' -> out.append('\t');
                case 'r' -> out.append('\r');
                case 'b' -> out.append('\b');
                case 'f' -> out.append('\f');
                case 'u' -> {
                    out.append((char) Integer.parseInt(text.substring(at, at + 4), 16));
                    at += 4;
                }
                default -> out.append(escaped);
            }
        }
        if (at >= text.length()) throw error("chuỗi chưa đóng");
        at++;
        return out.toString();
    }

    private void skipSpace() { while (at < text.length() && Character.isWhitespace(text.charAt(at))) at++; }

    private boolean tryConsume(char c) {
        skipSpace();
        if (at >= text.length()) throw error("thiếu '" + c + "'");
        if (text.charAt(at) != c) return false;
        at++;
        return true;
    }

    private void expect(char c) { if (!tryConsume(c)) throw error("cần '" + c + "'"); }

    private IllegalArgumentException error(String message) {
        return new IllegalArgumentException("JSON lỗi ở vị trí " + at + ": " + message);
    }
}

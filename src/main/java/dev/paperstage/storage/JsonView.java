package dev.paperstage.storage;

import dev.paperstage.math.Vec3;

import java.util.List;
import java.util.Map;

/** Đọc trường của một đối tượng JSON theo kiểu, có giá trị mặc định. */
public record JsonView(Map<?, ?> map) {

    public static JsonView of(Object value) {
        if (value instanceof Map<?, ?> m) return new JsonView(m);
        throw new IllegalArgumentException("Cần một đối tượng JSON");
    }

    public String text(String key, String fallback) { return map.get(key) instanceof String s ? s : fallback; }
    public double number(String key, double fallback) { return map.get(key) instanceof Number n ? n.doubleValue() : fallback; }
    public boolean flag(String key, boolean fallback) { return map.get(key) instanceof Boolean b ? b : fallback; }
    public boolean has(String key) { return map.get(key) != null; }
    public JsonView child(String key) { return of(map.get(key)); }
    public List<?> list(String key) { return map.get(key) instanceof List<?> l ? l : List.of(); }
    public List<JsonView> children(String key) { return list(key).stream().map(JsonView::of).toList(); }

    public double[] numbers(String key) {
        return list(key).stream().mapToDouble(v -> ((Number) v).doubleValue()).toArray();
    }

    public Vec3 vector(String key) {
        double[] v = numbers(key);
        return v.length == 3 ? new Vec3(v[0], v[1], v[2]) : Vec3.ZERO;
    }
}

package dev.paperstage.actor;

import dev.paperstage.actor.mesh.SliceTable;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonPath;
import dev.paperstage.storage.JsonView;

import java.util.List;
import java.util.Map;

/**
 * Các thanh nắn dáng: mục shape của hồ sơ ghi hệ số từng thanh (1 là giữ nguyên), còn mỗi thanh làm gì thì khai trong style/shape.
 * Một thanh gồm nhiều bước moves: rows (bảng số đo, mạnh nhất ở độ cao at rồi nhạt dần theo spread), values (số đơn), points (mốc của lưới đầu),
 * toward (kéo mọi số đo về phía một bộ số đo khác, ví dụ dáng nam).
 */
public final class Shaper {
    private static final String LANDMARKS = "headMesh.skull.landmarks";

    private Shaper() { }

    /** text: hồ sơ đã trộn với gốc; rules: nội dung style/shape hoặc null. Hồ sơ không nắn gì thì trả nguyên văn. */
    public static String apply(String text, String rules) {
        Object sheet = Json.parse(text);
        if (!(JsonView.of(sheet).map().get("shape") instanceof Map<?, ?> shape) || shape.isEmpty()) return text;
        Map<?, ?> known = rules == null ? Map.of() : JsonView.of(Json.parse(rules)).map();
        for (Object key : shape.keySet()) {
            if (!known.containsKey(key)) throw new IllegalArgumentException("Không có thanh nắn '" + key + "', gõ shape.list để xem");
        }
        // Đi theo thứ tự khai trong style/shape để kết quả không phụ thuộc thứ tự người dùng kéo.
        known.forEach((key, rule) -> {
            if (!(shape.get(key) instanceof Number k) || k.doubleValue() == neutral(JsonView.of(rule))) return;
            JsonView view = JsonView.of(rule);
            double low = view.number("min", 0.5), high = view.number("max", 1.5);
            if (k.doubleValue() < low || k.doubleValue() > high) throw new IllegalArgumentException("shape." + key + " phải từ " + low + " tới " + high);
            for (JsonView move : view.children("moves")) move(sheet, move, k.doubleValue() - neutral(view));
        });
        return Json.pretty(sheet);
    }

    /** Vị trí giữ nguyên của một thanh: 1 với thanh co giãn, thường là 0 với thanh trộn (toward). */
    public static double neutral(JsonView rule) { return rule.number("neutral", 1); }

    /** Đưa mọi số đo có trong target về phía target. Bảng số đo tra theo độ cao nên hai bên không cần cùng số hàng. */
    @SuppressWarnings("unchecked")
    private static void toward(Object own, Object target, double by) {
        if (own instanceof Map<?, ?> map && target instanceof Map<?, ?> goal) {
            goal.forEach((key, value) -> ((Map<Object, Object>) map).computeIfPresent(key, (k, old) -> blend(old, value, by)));
        }
    }

    @SuppressWarnings("unchecked")
    private static Object blend(Object own, Object target, double by) {
        if (own instanceof Number a && target instanceof Number b) return a.doubleValue() + (b.doubleValue() - a.doubleValue()) * by;
        if (own instanceof Map<?, ?>) toward(own, target, by);
        if (!(own instanceof List<?> mine) || !(target instanceof List<?> goal) || mine.isEmpty() || goal.isEmpty()) return own;
        if (mine.getFirst() instanceof List<?>) {
            SliceTable table = new SliceTable(goal);
            for (Object item : mine) {
                List<Object> row = (List<Object>) item;
                double at = number(row.getFirst());
                for (int c = 1; c < row.size(); c++) if (table.covers(at)) row.set(c, blend(row.get(c), table.at(at, c - 1), by));
            }
        } else {
            for (int i = 0; i < Math.min(mine.size(), goal.size()); i++) ((List<Object>) mine).set(i, blend(mine.get(i), goal.get(i), by));
        }
        return own;
    }

    private static void move(Object sheet, JsonView move, double change) {
        double by = move.number("by", 1) * change;
        if (move.has("toward")) toward(sheet, move.child("toward").map(), by);
        if (move.has("rows")) rows(find(sheet, move.text("rows", "")), move, by);
        for (Object path : move.list("values")) {
            if (find(sheet, (String) path) instanceof Number n) JsonPath.set(sheet, JsonPath.split((String) path), n.doubleValue() * (1 + by));
        }
        if (move.has("points") && find(sheet, LANDMARKS) instanceof Map<?, ?> landmarks) points(landmarks, move, by);
    }

    @SuppressWarnings("unchecked")
    private static void rows(Object table, JsonView move, double by) {
        if (!(table instanceof List<?> rows)) return;
        double at = move.number("at", 0), spread = move.number("spread", 6);
        for (Object item : rows) {
            List<Object> row = (List<Object>) item;
            double far = (number(row.getFirst()) - at) / spread, scale = 1 + by * Math.exp(-far * far);
            for (double c : move.numbers("columns")) if ((int) c < row.size()) row.set((int) c, number(row.get((int) c)) * scale);
        }
    }

    /** Co giãn các mốc quanh trung bình các mốc around (không khai là gốc tọa độ) theo từng trục axes, rồi dời thêm shift. Danh sách ["*"] là mọi mốc. */
    @SuppressWarnings("unchecked")
    private static void points(Map<?, ?> landmarks, JsonView move, double by) {
        List<?> names = move.list("points").contains("*") ? List.copyOf(landmarks.keySet()) : move.list("points");
        double[] pivot = centre(landmarks, move.list("around")), axes = three(move, "axes"), shift = three(move, "shift");
        for (Object name : names) {
            if (!(landmarks.get(name) instanceof Map<?, ?> mark) || !(mark.get("to") instanceof List<?> l)) continue;
            List<Object> to = (List<Object>) l;
            for (int i = 0; i < 3; i++) {
                double v = number(to.get(i));
                if (i == 0 && v == 0) continue; // mốc trên trục giữa mặt phải ở yên trên trục
                to.set(i, v + ((v - pivot[i]) * axes[i] + shift[i]) * by);
            }
        }
    }

    private static double[] centre(Map<?, ?> landmarks, List<?> around) {
        double[] out = new double[3];
        List<double[]> marks = around.stream().map(landmarks::get).filter(Map.class::isInstance).map(m -> JsonView.of(m).numbers("to")).toList();
        for (double[] m : marks) for (int i = 0; i < 3; i++) out[i] += m[i] / marks.size();
        return out;
    }

    private static double[] three(JsonView move, String key) { return move.has(key) ? move.numbers(key) : new double[3]; }

    private static double number(Object value) { return ((Number) value).doubleValue(); }

    private static Object find(Object tree, String path) {
        try {
            return JsonPath.get(tree, JsonPath.split(path));
        } catch (IllegalArgumentException missing) {
            return null; // nhân vật không có bộ phận này thì thanh nắn bỏ qua
        }
    }
}

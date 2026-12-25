package dev.paperstage.actor;

import dev.paperstage.actor.mesh.SliceTable;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Tìm hệ số các thanh nắn để số đo và mốc mặt của một hồ sơ sát mẫu nhất: Gauss–Newton với đạo hàm bằng sai phân,
 * mỗi vòng giải bình phương nhỏ nhất có chặn min, max bằng cách sửa lần lượt từng thanh.
 */
public final class ShapeFit {
    /** shape: hệ số tìm được (bỏ thanh đứng yên); rms: lệch trung bình (cm); worst: những chỗ còn lệch nhiều nhất. */
    public record Result(Map<String, Object> shape, double rms, List<String> worst) { }

    private record Slider(String key, double neutral, double min, double max) { }

    private record Measure(String name, double value) { }

    private static final int ROUNDS = 6;
    private static final double STEP = 0.02;
    /** Kéo nhẹ về vị trí giữ nguyên để hai thanh gần giống nhau không giằng co. */
    private static final double RIDGE = 0.6;

    private final Map<?, ?> source;
    private final String rules;
    private final List<Slider> sliders = new ArrayList<>();
    private final JsonView goal;

    private ShapeFit(String text, String rules, String goal) {
        this.source = JsonView.of(Json.parse(text)).map();
        this.rules = rules;
        this.goal = JsonView.of(Json.parse(goal));
        JsonView.of(Json.parse(rules)).map().forEach((key, rule) -> {
            JsonView v = JsonView.of(rule);
            if (v.flag("fit", true)) sliders.add(new Slider((String) key, Shaper.neutral(v), v.number("min", 0.5), v.number("max", 1.5)));
        });
    }

    /** text: hồ sơ đã trộn với gốc, chưa nắn; goal: hồ sơ mẫu đã nắn. */
    public static Result fit(String text, String rules, String goal) { return new ShapeFit(text, rules, goal).solve(); }

    private Result solve() {
        int n = sliders.size();
        double[] k = sliders.stream().mapToDouble(Slider::neutral).toArray();
        double[] error = gaps(k).stream().mapToDouble(Measure::value).toArray();
        for (int round = 0; round < ROUNDS; round++) {
            double[][] slope = new double[n][];
            for (int s = 0; s < n; s++) {
                double[] moved = k.clone();
                double step = k[s] + STEP > sliders.get(s).max() ? -STEP : STEP;
                moved[s] += step;
                List<Measure> after = gaps(moved);
                slope[s] = new double[error.length];
                for (int i = 0; i < error.length; i++) slope[s][i] = (after.get(i).value() - error[i]) / step;
            }
            k = descend(k, error, slope);
            error = gaps(k).stream().mapToDouble(Measure::value).toArray();
        }
        Map<String, Object> shape = new LinkedHashMap<>();
        for (int s = 0; s < n; s++) {
            double v = Math.round(k[s] * 1000) / 1000.0;
            if (v != sliders.get(s).neutral()) shape.put(sliders.get(s).key(), v);
        }
        double sum = 0;
        for (double e : error) sum += e * e;
        List<String> worst = gaps(k).stream().sorted(Comparator.comparingDouble(m -> -Math.abs(m.value()))).limit(8)
                .map(m -> m.name() + " " + String.format(java.util.Locale.ROOT, "%+.2f", m.value())).toList();
        return new Result(shape, Math.sqrt(sum / error.length), worst);
    }

    /** Giảm dần theo từng thanh trên mô hình tuyến tính quanh k, luôn nằm trong min, max. */
    private double[] descend(double[] k, double[] error, double[][] slope) {
        double[] out = k.clone(), rest = error.clone();
        for (int sweep = 0; sweep < 200; sweep++) {
            for (int s = 0; s < out.length; s++) {
                Slider bar = sliders.get(s);
                double down = 0, up = 0;
                for (int i = 0; i < rest.length; i++) {
                    down += slope[s][i] * rest[i];
                    up += slope[s][i] * slope[s][i];
                }
                double next = Math.clamp(out[s] - (down + RIDGE * (out[s] - bar.neutral())) / (up + RIDGE), bar.min(), bar.max()), change = next - out[s];
                for (int i = 0; i < rest.length; i++) rest[i] += slope[s][i] * change;
                out[s] = next;
            }
        }
        return out;
    }

    /** Chỗ nào lệch mẫu bao nhiêu cm. Chỉ so những số đo cả hai hồ sơ cùng có. */
    private List<Measure> gaps(double[] k) {
        Map<String, Object> shape = new LinkedHashMap<>(), sheet = new LinkedHashMap<>();
        source.forEach((key, value) -> sheet.put((String) key, value));
        for (int s = 0; s < k.length; s++) shape.put(sliders.get(s).key(), k[s]);
        sheet.put("shape", shape);
        JsonView mine = JsonView.of(Json.parse(Shaper.apply(Json.write(sheet), rules)));
        JsonView a = mine.child("body"), b = goal.child("body");
        List<Measure> out = new ArrayList<>();
        out.add(new Measure("chiều cao", (mine.number("height", 1) - goal.number("height", 1)) * 165));
        out.add(new Measure("bàn tay", (a.number("hand", 1) - b.number("hand", 1)) * 18));
        for (String key : List.of("armUpper", "armLower", "legUpper", "legLower")) if (a.has(key) && b.has(key)) out.add(new Measure(key, a.number(key, 0) - b.number(key, 0)));
        for (String key : List.of("shoulder", "bust")) list(out, key, a.numbers(key), b.numbers(key));
        for (String key : List.of("torso", "leg", "arm")) table(out, key, a.list(key), new SliceTable(b.list(key)));
        landmarks(out, mine);
        return out;
    }

    private static void list(List<Measure> out, String name, double[] a, double[] b) {
        for (int i = 0; i < Math.min(a.length, b.length); i++) out.add(new Measure(name + "." + i, a[i] - b[i]));
    }

    private static void table(List<Measure> out, String name, List<?> rows, SliceTable goal) {
        for (Object item : rows) {
            List<?> row = (List<?>) item;
            double at = ((Number) row.getFirst()).doubleValue();
            if (!goal.covers(at)) continue;
            for (int c = 1; c < row.size(); c++) out.add(new Measure(name + " cao " + at + " cột " + c, ((Number) row.get(c)).doubleValue() - goal.at(at, c - 1)));
        }
    }

    private void landmarks(List<Measure> out, JsonView mine) {
        Map<?, ?> a = marks(mine), b = marks(goal);
        a.forEach((name, mark) -> {
            if (b.get(name) instanceof Map<?, ?> other) list(out, "mốc " + name, JsonView.of(mark).numbers("to"), JsonView.of(other).numbers("to"));
        });
    }

    private static Map<?, ?> marks(JsonView sheet) {
        for (String step : List.of("headMesh", "skull", "landmarks")) {
            if (!sheet.has(step)) return Map.of();
            sheet = sheet.child(step);
        }
        return sheet.map();
    }
}

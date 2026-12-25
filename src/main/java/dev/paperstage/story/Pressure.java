package dev.paperstage.story;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

/**
 * Sức ép trong đầu Khải (data/story/ap_luc.json). Mức nền theo mạch truyện, mỗi câu nặng đẩy thêm một nấc rồi tan dần.
 * "levels": [{after, level, close, relief}] lấy mục cuối cùng đã qua mốc; "relief" là một hơi thở còn gỡ được bao nhiêu.
 * "thoughts": [{after, until?, lines}] là những ý nghĩ tự chen vào, bên web viết quanh mép khung hình.
 */
public final class Pressure {
    private static final double FADE = 0.035, SPIKE = 0.6;

    private double base, close, relief = 1, spike, strength = 1;
    private int breaths;
    private List<String> thoughts = List.of();

    public void tick(JsonView data, Predicate<String> knows, double seconds) {
        for (JsonView l : data.children("levels")) {
            if (l.has("after") && !knows.test(l.text("after", ""))) continue;
            base = l.number("level", 0);
            close = l.number("close", base);
            relief = l.number("relief", 1);
        }
        List<String> now = new ArrayList<>();
        for (JsonView t : data.children("thoughts")) {
            if (t.has("after") && !knows.test(t.text("after", "")) || t.has("until") && knows.test(t.text("until", ""))) continue;
            t.list("lines").forEach(s -> now.add(String.valueOf(s)));
        }
        thoughts = now;
        spike = spike > 0 ? Math.max(0, spike - FADE * seconds) : Math.min(0, spike + FADE * 0.5 * seconds);
    }

    /** Một câu nặng vừa rơi xuống. */
    public void hit(double amount) { spike = Math.clamp(spike + amount, -SPIKE, SPIKE); }

    /** Hít một hơi sâu: đầu truyện thì nhẹ hẳn, càng về cuối càng không ăn thua. */
    public String breathe() {
        breaths++;
        hit(-0.3 * relief);
        return relief > 0.6 ? "Khải thở ra. Nhẹ được một chút." : relief > 0.2 ? "Hít vào được nửa chừng thì nghẹn." : "Hít vào. Không có gì vô hết.";
    }

    public double level() { return Math.clamp(base + spike, 0.0, 1.0) * strength; }

    /** 0 là tắt hẳn hiệu ứng cho người chơi dễ chóng mặt, 1 là đủ. */
    public void strength(double value) { strength = Math.clamp(value, 0.0, 1.0); }
    public double strength() { return strength; }
    public int breaths() { return breaths; }

    public void restart() {
        spike = 0;
        breaths = 0;
    }

    public void restore(JsonView saved) {
        strength = saved.number("strength", 1);
        breaths = (int) saved.number("breaths", 0);
    }

    public Map<String, Object> save() { return Json.object("strength", strength, "breaths", breaths); }

    public String describe() {
        return "Sức ép %.2f (nền %.2f, nhất thời %+.2f), khung khép %.2f, thở gỡ được %.0f%%, độ mạnh hiệu ứng %.1f".formatted(level(), base, spike, close * strength, relief * 100, strength);
    }

    public Map<String, Object> frame() {
        return Json.object("level", round(level()), "close", round(Math.clamp(close + spike * 0.5, 0.0, 1.0) * strength), "thoughts", thoughts);
    }

    private static double round(double v) { return Math.round(v * 100) / 100.0; }
}

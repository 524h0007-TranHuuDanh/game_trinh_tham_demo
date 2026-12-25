package dev.paperstage.story;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Predicate;

/**
 * Ký ức rỉ ra (data/story/ky_uc.json): đi ngang đúng chỗ thì một câu thoại lướt qua, không chặn bước đi,
 * mỗi chỗ một lần. [{id, map, at:[x,y], r, after?, until?, lines:["Ai: câu"]}]
 * Chỗ có "talk" thay cho "lines" là có người đứng đó gọi lại nói chuyện; "until" nên là mốc của chính đoạn đó.
 */
public final class Echoes {
    private final Deque<String> waiting = new ArrayDeque<>();
    private final Predicate<String> knows;
    private final Consumer<String> marks, talks;
    /** Lặng một nhịp giữa hai câu để người chơi kịp nghĩ. */
    private static final double BREATH = 0.9;
    private double rest;
    private String line = "", map = "";
    private double left;

    public Echoes(Predicate<String> knows, Consumer<String> marks, Consumer<String> talks) {
        this.talks = talks;
        this.knows = knows;
        this.marks = marks;
    }

    /** Một nhịp lúc đang đi lại: đọc hết câu đang hiện, rảnh thì xem có đang đứng gần chỗ nào không. */
    public void step(List<JsonView> spots, String at, double x, double y, double seconds) {
        if (!at.equals(map)) {
            stop();
            map = at;
        }
        if (!line.isEmpty()) {
            left -= seconds;
            if (left > 0) return;
            line = "";
            rest = BREATH;
        }
        if ((rest -= seconds) > 0) return;
        if (!waiting.isEmpty()) {
            show(waiting.pollFirst());
            return;
        }
        for (JsonView s : spots) {
            String heard = "nghe_" + s.text("id", "");
            if (!s.text("map", "").equals(at) || knows.test(heard)
                    || s.has("after") && !knows.test(s.text("after", "")) || s.has("until") && knows.test(s.text("until", ""))
                    || s.has("before") && knows.test(s.text("before", ""))) continue;
            double[] p = s.numbers("at");
            if (Math.hypot(p[0] - x, p[1] - y) > s.number("r", 2)) continue;
            if (s.has("talk")) {
                talks.accept(s.text("talk", ""));
                return;
            }
            marks.accept(heard);
            s.list("lines").forEach(t -> waiting.add(String.valueOf(t)));
            return;
        }
    }

    public boolean quiet() { return line.isEmpty() && waiting.isEmpty(); }

    public void say(String text) { waiting.add(text); }

    /** Câu phải nghe ngay bây giờ: chen lên trước, câu đang hiện nhường chỗ. */
    public void now(String text) {
        line = "";
        rest = 0;
        waiting.addFirst(text);
    }

    public void stop() {
        waiting.clear();
        line = "";
    }

    private void show(String text) {
        line = text;
        left = 2.2 + text.length() * 0.055; // đủ lâu để đọc
    }

    public Map<String, Object> frame() {
        if (line.isEmpty()) return null;
        int colon = line.indexOf(": ");
        boolean named = colon > 0 && colon <= 16;
        return Json.object("who", named ? line.substring(0, colon) : "", "text", named ? line.substring(colon + 2) : line);
    }
}

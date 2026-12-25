package dev.paperstage.room;

import dev.paperstage.actor.behavior.Catalog;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Stance;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Một hành động từng bước với đồ vật (kéo ghế rồi ngồi, chống tay nằm xuống...), đọc từ data/behavior/acts.json.
 * Toạ độ là cm quanh chỗ ngồi của đồ vật, theo hướng nó quay mặt: [sang trái người ngồi, cao từ sàn, ra trước],
 * nên một hành động dùng được cho mọi chiếc ghế. Chỗ nào ghi tên thì là điểm bám của đồ vật (grips) và đi theo khi đồ vật bị kéo.
 *
 * @param linger xong việc thì vẻ mặt của bước cuối còn đọng lại mấy giây.
 * @param parts rỗng là cả người; có ghi thì chỉ những phần đó làm, phần còn lại vẫn theo dáng đang có.
 */
record Act(Set<Part> parts, List<Step> steps, double linger) {
    /** Một điểm: số đo quanh đồ vật, hoặc tên điểm bám. into là hướng lòng bàn tay ép vào, fingers là hướng ngón tay chỉ, theo cùng hệ trục. */
    record Spot(String grip, Vec3 at, Vec3 into, Vec3 fingers) { }

    /**
     * Một bước. walk khác null là đi bộ tới đó bằng dáng đi thường; còn lại là chuyển dần tới tư thế stance trong seconds giây.
     * lift là bàn tay, bàn chân nào đổi chỗ trong bước này thì nhấc lên chừng ấy cm rồi mới đặt xuống; 0 là đưa thẳng, kéo lê.
     * mood là biểu cảm hay nhóm biểu cảm hiện lên mặt từ bước này. Số nào null thì giữ như bước trước. when: việc cầm, đặt, bật tắt xảy ra ở phần nào của bước (0..1).
     */
    record Step(double seconds, Vec3 walk, double speed, Double face, Stance stance, Vec3 root, Spot hips, Spot footRight, Spot footLeft,
                boolean stay, Spot handRight, Spot handLeft, Spot look, Vec3 push, Double settle, Double pull,
                String take, String put, boolean use, double when, String mood, double lift) { }

    static Act read(JsonView json, Catalog catalog) {
        Set<Part> parts = json.list("parts").stream().map(p -> Part.valueOf((String) p)).collect(Collectors.toSet());
        List<Step> steps = new ArrayList<>();
        for (JsonView s : json.children("steps")) {
            Stance stance = null;
            if (s.has("pose")) stance = catalog.pose(s.text("pose", "")).keys().getFirst().stance();
            if (s.has("with")) stance = (stance == null ? Stance.STANDING : stance).with(s.child("with"));
            steps.add(new Step(Math.max(0.05, s.number("seconds", 0.6)), flat(s, "walk"), s.number("speed", 0.85), optional(s, "face"), stance,
                    s.has("root") ? s.vector("root") : null, spot(s, "hips"), spot(s, "footRight"), spot(s, "footLeft"), s.flag("stay", false),
                    spot(s, "handRight"), spot(s, "handLeft"), spot(s, "look"), flat(s, "push"), optional(s, "settle"), optional(s, "pull"),
                    s.text("take", ""), s.text("put", ""), s.flag("use", false), s.number("when", 1), s.text("mood", ""), s.number("lift", 0)));
        }
        return new Act(parts, steps, json.number("linger", 1));
    }

    private static Double optional(JsonView s, String key) { return s.has(key) ? (Double) s.number(key, 0) : null; }

    private static Vec3 flat(JsonView s, String key) {
        if (!s.has(key)) return null;
        double[] v = s.numbers(key);
        return new Vec3(v[0], 0, v[1]);
    }

    static Spot spot(JsonView s, String key) {
        Object value = s.map().get(key);
        if (value == null) return null;
        if (value instanceof String name) return new Spot(name, null, null, null);
        if (value instanceof java.util.Map<?, ?>) {
            JsonView v = s.child(key);
            return new Spot(null, v.vector("at"), v.has("into") ? v.vector("into") : null, v.has("fingers") ? v.vector("fingers") : null);
        }
        return new Spot(null, s.vector(key), null, null);
    }
}

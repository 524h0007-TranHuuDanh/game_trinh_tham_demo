package dev.paperstage.engine;

import dev.paperstage.math.Vec3;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.room.Room;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;
import java.util.function.Predicate;

/**
 * Đường chỉ dưới chân tới việc đang làm dở, và nhãn các lối đi (data/story/guide).
 * Đường là thói quen của chính Khải: có đoạn nó bẻ qua một chỗ mà người chơi chưa biết vì sao (mục "drift").
 */
final class Guide {
    /** Rộng hơn chừng này (m²) thì tìm đường ở luồng riêng, khỏi khựng hình. */
    private static final double WIDE = 1500;
    private static final double PASSED = 0.6;

    private boolean on = true;
    private String goal = "";
    private String drift = "";
    private List<Vec3> path = new ArrayList<>();
    private Vec3 behind;
    private CompletableFuture<List<Vec3>> pending;
    private int beat;
    private double walked;
    private Vec3 last;
    private JsonView night;
    /** Cả đường từ lúc bắt đầu đi, kể cả đoạn đã qua: để giờ ghi dọc đường không biến mất sau lưng. */
    private List<Vec3> trail = List.of();

    boolean on() { return on; }

    /** Số mét đã đi theo đường chỉ từ đầu truyện. */
    double walked() { return walked; }
    void walked(double metres) { walked = metres; }

    void show(boolean yes) { on = yes; }

    void clear() {
        goal = drift = "";
        path = new ArrayList<>();
        pending = null;
    }

    void tick(JsonView data, Room room, CollisionWorld world, List<Double> bounds, String map, String mark,
              Vec3 at, Predicate<String> knows, Consumer<String> reached) {
        if (pending != null && pending.isDone()) {
            // chỉ đường hỏng thì thôi không vẽ đường, đừng kéo cả nhịp game theo
            path = new ArrayList<>(pending.exceptionally(broken -> {
                System.err.println("Không tìm được đường chỉ: " + broken);
                return List.of();
            }).join());
            behind = at;
            remember(at);
            pending = null;
        }
        double step = last == null ? 0 : flat(at, last);
        if (!path.isEmpty() && step < 1) walked += step; // xa hơn là vừa dịch chuyển
        last = at;
        trim(at);
        if (beat++ % 8 != 0) return;
        List<String> wanted = new ArrayList<>(strings(data.child("targets"), mark));
        wanted.addAll(strings(data, "home"));
        night = data.children("nights").stream().filter(n -> n.text("map", "").equals(map) && knows.test(n.text("after", "")) && !knows.test(n.text("until", ""))).findFirst().orElse(null);
        boolean alone = data.has("alone") && knows.test(data.text("alone", "")); // từ mốc này phải tự đi, không còn đường nào dưới chân
        String next = on && !alone && !mark.isEmpty() ? room.wayTo(wanted) : "";
        if (next.isEmpty()) {
            clear();
            return;
        }
        Vec3 to = room.approach(next);
        Vec3 via = null;
        String bend = "";
        for (JsonView d : data.children("drift")) {
            String key = d.text("mark", "");
            if (!d.text("map", "").equals(map) || !knows.test(d.text("after", "")) || knows.test(key)
                    || d.has("until") && knows.test(d.text("until", ""))) continue;
            double[] p = d.numbers("via");
            Vec3 spot = new Vec3(p[0], p[1], at.z());
            double far = flat(at, spot);
            if (far < 1.6) reached.accept(key);
            else if (far < d.number("near", 18)) {
                via = spot;
                bend = key;
            }
        }
        boolean fresh = !next.equals(goal) || !bend.equals(drift) || pending == null && strayed(at, to);
        if (!fresh || pending != null && next.equals(goal) && bend.equals(drift)) return;
        goal = next;
        drift = bend;
        List<Vec3> none = new ArrayList<>();
        Vec3 through = via;
        List<Double> area = room.area(bounds);
        boolean wide = (area.get(1) - area.get(0)) * (area.get(3) - area.get(2)) > WIDE;
        if (wide) {
            path = none;
            pending = CompletableFuture.supplyAsync(() -> find(room, world, bounds, at, through, to));
        } else {
            pending = null;
            path = find(room, world, bounds, at, through, to);
            behind = at;
            remember(at);
        }
    }

    private void remember(Vec3 from) {
        trail = new ArrayList<>(path);
        trail.addFirst(from);
    }

    private static List<Vec3> find(Room room, CollisionWorld world, List<Double> bounds, Vec3 from, Vec3 via, Vec3 to) {
        if (via == null) return new ArrayList<>(room.path(world, bounds, from, to));
        List<Vec3> out = new ArrayList<>(room.path(world, bounds, from, via));
        out.addAll(room.path(world, bounds, out.isEmpty() ? from : out.getLast(), to));
        return out;
    }

    private void trim(Vec3 at) {
        while (path.size() > 1) {
            Vec3 a = path.getFirst(), b = path.get(1);
            boolean passed = flat(at, a) < PASSED
                    || flat(at, a) < 2 && (b.x() - a.x()) * (at.x() - a.x()) + (b.y() - a.y()) * (at.y() - a.y()) > 0;
            if (!passed) return;
            behind = a;
            path.removeFirst();
        }
    }

    /** Đã đi lệch khỏi đoạn đang chỉ thì tìm lại. */
    private boolean strayed(Vec3 at, Vec3 to) {
        if (path.isEmpty() || behind == null) return flat(at, to) > PASSED;
        Vec3 next = path.getFirst();
        double dx = next.x() - behind.x(), dy = next.y() - behind.y(), length = dx * dx + dy * dy;
        double t = length == 0 ? 0 : Math.clamp(((at.x() - behind.x()) * dx + (at.y() - behind.y()) * dy) / length, 0.0, 1.0);
        return Math.hypot(at.x() - behind.x() - dx * t, at.y() - behind.y() - dy * t) > 1.2;
    }

    Map<String, Object> frame(Room room, Vec3 at) {
        List<Object> line = new ArrayList<>();
        if (on && !path.isEmpty()) {
            line.add(List.of(at.x(), at.y(), at.z()));
            for (Vec3 p : path) line.add(List.of(p.x(), p.y(), p.z()));
        }
        return Json.object("on", on, "goal", on && !goal.isEmpty() ? room.sign(goal) : null, "path", line, "exits", room.exits(), "stamps", stamps());
    }

    /** Giờ của một đêm khác hiện dọc đường ("nights": arrive là giờ tới nơi, pace là phút mỗi mét), đo ngược từ đích nên đứng yên một chỗ. */
    private List<Object> stamps() {
        List<Object> out = new ArrayList<>();
        if (night == null || path.isEmpty() || trail.size() < 2) return out;
        String[] arrive = night.text("arrive", "00:00").split(":");
        double end = Integer.parseInt(arrive[0]) * 60 + Integer.parseInt(arrive[1]), pace = night.number("pace", 0.4), every = night.number("every", 5), far = 0, next = 0;
        for (int i = trail.size() - 1; i > 0; i--) {
            Vec3 a = trail.get(i), b = trail.get(i - 1);
            double length = flat(a, b);
            for (; next <= far + length && length > 0; next += every) {
                double t = (next - far) / length;
                int minute = (int) Math.floor(end - next * pace);
                out.add(Json.object("at", List.of(a.x() + (b.x() - a.x()) * t, a.y() + (b.y() - a.y()) * t, a.z() + 0.02), "text", "%02d:%02d".formatted(minute / 60, minute % 60)));
            }
            far += length;
        }
        return out;
    }

    private static List<String> strings(JsonView from, String key) {
        return from.has(key) ? from.list(key).stream().map(String::valueOf).toList() : List.of();
    }

    private static double flat(Vec3 a, Vec3 b) { return Math.hypot(a.x() - b.x(), a.y() - b.y()); }
}

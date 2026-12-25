package dev.paperstage.scene;

import dev.paperstage.math.Vec3;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Bám theo một người, và những người đi cùng mình (data/tail).
 * Cảnh bám: { map, after, begins, done, name, cast, start: [chỗ núp chờ của crew], crew: [{name, cast, lag, at}], path: [{at, wait, face, act, feel, holds, sight: {id, text}, glance, say}],
 * speed, near, far, every, sight, lens, shots, page, talk, early, caught: {film, at, crew: [[x, y]]}, warn, tense, lost, plain, blurry, turned, gone }.
 *   after: mốc mở cảnh; begins: mốc bắt đầu bám; done: mốc của đoạn nói chuyện lúc bị bắt quả tang.
 *   Người bị bám đi theo path, lâu lâu ngoái lại. Bị thấy lâu quá thì lộ sớm (ghi mốc "early"); đi hết đường thì họ vòng ra sau lưng mình ("caught": cắt cảnh lúc bị bắt và chỗ đứng sau đó), rồi tới đoạn "talk". Chặng có "carry" là từ đó tay họ cầm món này.
 *   Mình có vài kiểu ảnh ("shots"): chụp lúc nào là tự quyết, tấm nào cũng thành một dòng trong hồ sơ ("page"), kể cả tấm chẳng có gì.
 * Người đi cùng: { map, after, until, escort: true, post: [x, y], area: [y0, y1], crew: [...] } đứng chờ ở post, mình tới thì đi theo.
 * Cái bóng: { map, after, until, shadow: true, crew: [{..., lag: 10}] } đi sau xa xa, không nói năng gì.
 */
public final class Tail {
    public interface World {
        boolean knows(String mark);
        void mark(String mark);
        void talk(String id);
        /** Chiếu một cắt cảnh ngay tại chỗ; xong thì về lại phố. */
        void film(String id);
        boolean talking();
        void aside(String text);
        void note(String page, String text);
        /** Có vật đặc nào chắn giữa hai điểm không. */
        boolean blocked(Vec3 from, Vec3 to);
    }

    private static final double WARN = 0.95, LOOK = 1.7, VANISH = 3.6;
    private final World world;
    private final Trail trail = new Trail();
    /** Người đi cùng và cái bóng: mỗi mục trong data/tail một nhóm. */
    private final Map<String, List<Follower>> walkers = new java.util.LinkedHashMap<>();
    private final Set<String> joined = new HashSet<>();

    private JsonView doc;
    private String id = "";
    private List<Follower> crew = List.of();
    private List<JsonView> path = List.of();
    private Vec3 target = Vec3.ZERO, speed = Vec3.ZERO, hero = Vec3.ZERO;
    private int leg, shots, taken, spoken;
    private double wait, rest, glance, sinceGlance, suspicion, gone, lonely;
    private boolean caught, filmed, seenNow, arrived;
    private String shotText = "";
    private Map<?, ?> carry = Map.of();

    public Tail(World world) { this.world = world; }

    public void clear() {
        doc = null;
        id = "";
        crew = List.of();
        walkers.clear();
        joined.clear();
    }

    private boolean open(JsonView d, String map, String end) {
        return d.text("map", "").equals(map) && (!d.has("after") || world.knows(d.text("after", ""))) && !world.knows(d.text(end, ""));
    }

    public void tick(Map<String, JsonView> docs, String map, Vec3 at, double dt) {
        rest = Trail.flat(hero, at) > 0.4 * dt ? 0 : rest + dt;
        hero = at;
        trail.walk(at);
        String now = "";
        for (var e : docs.entrySet()) if (e.getValue().has("path") && open(e.getValue(), map, "done")) now = e.getKey();
        if (!now.equals(id) || doc != null && docs.get(id) != doc) begin(now, docs.get(now));
        if (doc != null) chase(dt);
        for (var e : docs.entrySet()) if (!e.getValue().has("path")) company(e.getKey(), e.getValue(), map, dt);
    }

    // ───── đi cùng ─────

    private void company(String key, JsonView d, String map, double dt) {
        if (!open(d, map, "until")) {
            walkers.remove(key);
            joined.remove(key);
            return;
        }
        boolean shadow = d.flag("shadow", false);
        double[] post = d.has("post") ? d.numbers("post") : new double[] {hero.x(), hero.y()};
        Vec3 home = new Vec3(post[0], post[1], 0);
        List<Follower> group = walkers.computeIfAbsent(key, k -> {
            List<Follower> out = new ArrayList<>();
            for (JsonView c : d.children("crew")) out.add(new Follower("di_" + k + "_" + out.size(), c, shadow ? trail.back(c.number("lag", 9)) : home));
            return out;
        });
        double[] area = d.has("area") ? d.numbers("area") : new double[] {-1e9, 1e9};
        boolean inside = hero.y() > area[0] && hero.y() < area[1];
        if (!inside) joined.remove(key);
        else if (shadow || group.stream().anyMatch(f -> Trail.flat(f.at, hero) < 2.6)) joined.add(key);
        for (Follower f : group) {
            if (Trail.flat(f.at, hero) > 26 && !shadow) f.at = home; // mình vừa đi chỗ khác về
            f.walk(joined.contains(key) ? f.behind(trail) : home, hero, dt);
        }
    }

    // ───── bám theo ─────

    private void begin(String name, JsonView d) {
        id = name;
        doc = d;
        crew = List.of();
        if (d == null) return;
        List<Follower> out = new ArrayList<>();
        for (JsonView c : d.children("crew")) {
            double[] p = c.numbers("at");
            out.add(new Follower("theo_" + out.size(), c, new Vec3(p[0], p[1], 0)));
        }
        crew = out;
        path = d.children("path");
        target = point(path.getFirst());
        speed = Vec3.ZERO;
        leg = taken = spoken = 0;
        shots = (int) d.number("shots", 5);
        wait = path.getFirst().number("wait", 0);
        sinceGlance = -5; // mới bắt đầu thì cho mình đứng cho vững đã
        glance = suspicion = gone = lonely = 0;
        caught = filmed = false;
        carry = Map.of();
        arrived = true;
        shotText = "";
    }

    private static Vec3 point(JsonView step) {
        double[] p = step.numbers("at");
        return new Vec3(p[0], p[1], 0);
    }

    private boolean following() { return doc != null && world.knows(doc.text("begins", "")) && !caught; }
    /** Đứng yên lúc đang bám là tự ngồi thụp xuống. */
    public boolean hiding() { return following() && gone <= 0 && rest > 0.45; }
    /** Đang bám hay đang bị bắt quả tang: đường chỉ dưới chân phải tắt. */
    public boolean busy() { return doc != null && world.knows(doc.text("begins", "")); }

    private void chase(double dt) {
        if (caught) {
            if (!filmed) {
                filmed = true;
                JsonView scene = doc.child("caught");
                if (scene.has("film")) {
                    world.film(scene.text("film", ""));
                    double[] p = scene.numbers("at");
                    target = new Vec3(p[0], p[1], 0);
                    List<?> spots = scene.list("crew");
                    for (int i = 0; i < Math.min(spots.size(), crew.size()); i++) {
                        List<?> q = (List<?>) spots.get(i);
                        crew.get(i).at = new Vec3(((Number) q.get(0)).doubleValue(), ((Number) q.get(1)).doubleValue(), 0);
                    }
                    return;
                }
            }
            if (!world.talking()) world.talk(doc.text("talk", ""));
            for (Follower f : crew) f.look(target);
            return;
        }
        if (!following()) {
            for (Follower f : crew) f.look(target);
            return;
        }
        for (Follower f : crew) {
            if (Trail.flat(f.at, hero) > 26) f.at = f.behind(trail);
            f.walk(f.behind(trail), target, dt);
        }
        if (world.talking()) return;
        if (gone > 0) {
            if ((gone -= dt) <= 0) corner();
            return;
        }
        double far = Trail.flat(hero, target);
        walk(far, dt);
        boolean looking = glance > 0 && glance <= LOOK;
        boolean sighted = far < doc.number("near", 3) || looking && far < doc.number("sight", 20) && !world.blocked(target.add(new Vec3(0, 0, 1.45)), hero.add(new Vec3(0, 0, hiding() ? 0.7 : 1.25)));
        if (sighted && !seenNow) mutter("tense");
        seenNow = sighted;
        suspicion = Math.max(0, suspicion + (sighted ? dt * (far < 7 ? 0.44 : 0.25) : -dt * 0.07));
        if (suspicion >= 1) corner();
    }

    private void walk(double far, double dt) {
        JsonView step = path.get(leg);
        if (glance > 0) {
            glance -= dt;
            speed = Vec3.ZERO;
            return;
        }
        sinceGlance += dt;
        if (arrived) {
            boolean lost = far > doc.number("far", 24);
            lonely = lost ? lonely + dt : 0;
            if (lost && lonely > 9) {
                mutter("lost");
                lonely = 0;
            }
            if ((wait -= dt) > 0 || lost) return;
            if (leg + 1 >= path.size()) {
                gone = VANISH;
                mutter("gone");
                return;
            }
            step = path.get(++leg);
            arrived = false;
        }
        Vec3 to = point(step), gap = to.sub(target);
        double left = Math.hypot(gap.x(), gap.y()), pace = step.number("speed", doc.number("speed", 1.15));
        if (left < pace * dt + 0.02) {
            target = to;
            speed = Vec3.ZERO;
            arrived = true;
            wait = step.number("wait", 0);
            if (step.has("carry")) carry = step.child("carry").map();
            if (step.has("say")) world.aside(step.text("say", ""));
            if (step.flag("glance", false)) turnBack();
            return;
        }
        speed = new Vec3(gap.x() / left * pace, gap.y() / left * pace, 0);
        target = target.add(speed.scale(dt));
        if (sinceGlance > doc.number("every", 12)) turnBack();
    }

    private void turnBack() {
        glance = WARN + LOOK;
        sinceGlance = 0;
        mutter("warn");
    }

    /** Một câu thì thào của mấy đứa đi cùng, lần lượt trong danh sách. */
    private void mutter(String kind) {
        List<?> lines = doc.list(kind);
        if (!lines.isEmpty()) world.aside(String.valueOf(lines.get(spoken++ % lines.size())));
    }

    /** Người ta đứng ngay sau lưng mình: chọn bên nào trống, không khuất sau vật gì. */
    private void corner() {
        caught = true;
        gone = 0;
        glance = 0;
        speed = Vec3.ZERO;
        if (suspicion >= 1 && doc.has("early")) world.mark(doc.text("early", ""));
        if (doc.has("caught")) return;
        Vec3 chest = hero.add(new Vec3(0, 0, 1));
        double[][] ways = {{0, 1}, {0, -1}, {-0.6, 0.8}, {-0.6, -0.8}, {-1, 0}, {1, 0}};
        Vec3 middle = Vec3.ZERO;
        for (Follower f : crew) middle = middle.add(f.at.scale(1.0 / crew.size()));
        double best = -1e9;
        for (double[] w : ways) {
            Vec3 spot = hero.add(new Vec3(w[0] * 1.75, w[1] * 1.75, 0));
            double score = (world.blocked(chest, spot.add(new Vec3(0, 0, 1))) ? -10 : 0) + Math.min(2, Trail.flat(spot, middle)) - Math.abs(w[0]) * 0.8;
            if (score > best) {
                best = score;
                target = spot;
            }
        }
        // hai đứa kia dồn về một phía với mình, không đứng đè lên ai
        double side = Math.signum(hero.y() - target.y());
        if (side == 0) side = 1;
        for (int i = 0; i < crew.size(); i++) crew.get(i).at = hero.add(new Vec3(i % 2 == 0 ? 0.55 : -0.35, side * (0.62 + i * 0.5), 0));
    }

    /** Bấm một kiểu. Có gì đáng chụp hay không là do mình canh. */
    public String shoot() {
        if (!following()) throw new IllegalArgumentException("Không đang theo ai");
        if (shots <= 0) throw new IllegalArgumentException("Hết phim rồi");
        shots--;
        taken++;
        JsonView step = path.get(leg);
        Vec3 eye = hero.add(new Vec3(0, 0, 1.3)), them = target.add(new Vec3(0, 0, 1.2));
        boolean clear = gone <= 0 && Trail.flat(hero, target) < doc.number("lens", 17) && !world.blocked(eye, them);
        JsonView sight = !clear ? null : glance > 0 && doc.has("turned") ? doc.child("turned") : arrived && step.has("sight") ? step.child("sight") : null;
        if (sight != null) world.mark("chup_" + sight.text("id", ""));
        shotText = sight != null ? sight.text("text", "") : doc.text(clear ? "plain" : "blurry", "");
        world.note(doc.text("page", id), "Ảnh " + taken + ": " + shotText);
        return shotText;
    }

    public Collection<String> cast() {
        Set<String> out = new java.util.LinkedHashSet<>();
        if (doc != null) {
            out.add(doc.text("cast", ""));
            crew.forEach(f -> out.add(f.cast));
        }
        walkers.values().forEach(g -> g.forEach(f -> out.add(f.cast)));
        return out;
    }

    /** Ai đang đứng ở đâu nhịp này; người đang bám thì khỏi đứng thêm ở chỗ đi cùng. */
    public List<Crowd.Place> places() {
        List<Crowd.Place> out = new ArrayList<>();
        Set<String> used = new HashSet<>();
        if (doc != null) {
            for (Follower f : crew) {
                out.add(f.place(caught ? "" : doc.text("hide", "NGOI_XOM")));
                used.add(f.cast);
            }
            if (following() && gone <= 0 || caught) {
                JsonView step = path.get(leg);
                boolean walking = speed.length() > 0.1;
                double face = caught ? Follower.facing(target, hero) : glance > 0 && glance <= LOOK || glance > 0 ? Follower.facing(target, hero)
                        : step.has("face") ? step.number("face", 0) : 0;
                boolean busy = arrived && !caught && glance <= 0;
                out.add(new Crowd.Place("theo_dich", List.of(doc.text("cast", "")), target, speed.x(), speed.y(), walking ? null : (Double) face,
                        busy ? step.text("act", "") : "", busy && step.has("holds") ? step.child("holds").map() : carry, glance > 0 ? "NGHI_NGO" : busy ? step.text("feel", "") : ""));
            }
        }
        for (List<Follower> g : walkers.values()) for (Follower f : g) if (used.add(f.cast)) out.add(f.place(""));
        return out;
    }

    /** Người tên này đang đứng cạnh mình ở chỗ nào (khoá của Crowd); rỗng là không có mặt. */
    public String who(String name) {
        if (doc != null) {
            if (caught && doc.text("name", "").equals(name)) return "theo_dich";
            for (Follower f : crew) if (f.name.equals(name)) return f.key;
        }
        for (List<Follower> g : walkers.values()) for (Follower f : g) if (f.name.equals(name) && Trail.flat(f.at, hero) < 4) return f.key;
        return "";
    }

    /** Lúc bị bắt quả tang thì mình quay mặt về ai; null là không ai. */
    public Vec3 facing() { return caught ? target : null; }

    public String describe() {
        if (doc == null) return "Không theo ai";
        return "%s · %s · chặng %d/%d · tại %.1f,%.1f · cách %.1f m · bị ngó %.2f · còn %d kiểu".formatted(id, caught ? "bị bắt quả tang" : following() ? "đang bám" : "đang núp chờ", leg + 1, path.size(), target.x(), target.y(), Trail.flat(hero, target), suspicion, shots);
    }

    public Map<String, Object> frame() { return following() ? Json.object("shots", shots, "taken", taken, "text", shotText, "watched", glance > 0 && glance <= LOOK, "seen", seenNow) : null; }
}

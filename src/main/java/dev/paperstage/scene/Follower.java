package dev.paperstage.scene;

import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.List;
import java.util.Map;

/** Một người đi theo sau nhân vật: bước đúng lối nhân vật vừa đi, cách một quãng lag (m), nên không bao giờ xuyên tường. */
final class Follower {
    private static final double FASTEST = 4.6;
    final String key, name, cast;
    final double lag;
    private final double aside;
    Vec3 at;
    private Vec3 speed = Vec3.ZERO;
    private double still = 9;
    String act = "", feel = "";
    private double face;

    Follower(String key, JsonView v, Vec3 at) {
        this.key = key;
        this.at = at;
        name = v.text("name", "");
        cast = v.text("cast", "");
        lag = v.number("lag", 1.2);
        aside = v.number("aside", 0);
    }

    /** Đi tới điểm goal; đứng yên thì quay mặt về phía toward. */
    void walk(Vec3 goal, Vec3 toward, double dt) {
        Vec3 gap = goal.sub(at);
        double far = Math.hypot(gap.x(), gap.y());
        double want = far < 0.12 ? 0 : Math.min(FASTEST, far * 3.2);
        Vec3 wish = far < 1e-6 ? Vec3.ZERO : new Vec3(gap.x() / far * want, gap.y() / far * want, 0);
        speed = speed.lerp(wish, 1 - Math.exp(-dt * 9));
        if (want == 0 && pace() < 0.25) speed = Vec3.ZERO;
        at = at.add(speed.scale(dt));
        still = pace() < 0.2 ? still + dt : 0;
        face = facing(at, toward);
    }

    Vec3 behind(Trail trail) {
        Vec3 p = trail.back(lag), ahead = trail.back(Math.max(0, lag - 0.6));
        double dx = ahead.x() - p.x(), dy = ahead.y() - p.y(), n = Math.hypot(dx, dy);
        return n < 0.01 ? p : p.add(new Vec3(-dy / n * aside, dx / n * aside, 0));
    }

    double pace() { return Math.hypot(speed.x(), speed.y()); }
    boolean resting() { return still > 0.35; }
    void look(Vec3 toward) { face = facing(at, toward); }

    Crowd.Place place(String idle) {
        boolean walking = !resting();
        return new Crowd.Place(key, List.of(cast), at, walking ? speed.x() : 0, walking ? speed.y() : 0, walking ? null : (Double) face, walking ? "" : act.isEmpty() ? idle : act, Map.of(), feel);
    }

    static double facing(Vec3 from, Vec3 to) { return Math.toDegrees(Math.atan2(to.y() - from.y(), from.x() - to.x())); }
}

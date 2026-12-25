package dev.paperstage.scene;

import dev.paperstage.math.Vec3;

import java.util.ArrayDeque;
import java.util.Deque;

/** Dấu chân của nhân vật: chừng ba chục mét gần nhất, mỗi dấu cách nhau 20 cm. */
final class Trail {
    private static final double STEP = 0.2;
    private static final int KEPT = 150;
    private final Deque<Vec3> marks = new ArrayDeque<>();
    private Vec3 now = Vec3.ZERO;

    void walk(Vec3 at) {
        if (!marks.isEmpty() && flat(marks.peekFirst(), at) > 3) marks.clear(); // vừa dịch chuyển
        now = at;
        if (!marks.isEmpty() && flat(marks.peekFirst(), at) < STEP) return;
        marks.addFirst(at);
        if (marks.size() > KEPT) marks.removeLast();
    }

    /** Điểm nằm cách đây chừng này mét, đo dọc theo lối đã đi. */
    Vec3 back(double metres) {
        Vec3 last = now;
        double left = metres;
        for (Vec3 m : marks) {
            double d = flat(last, m);
            if (d >= left && d > 0) return last.lerp(m, left / d);
            left -= d;
            last = m;
        }
        return last;
    }

    static double flat(Vec3 a, Vec3 b) { return Math.hypot(a.x() - b.x(), a.y() - b.y()); }
}

package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/** Lò xo tắt dần: mọi góc khớp đều đi qua đây nên đổi tư thế lúc nào cũng mượt và có đà. */
final class Spring {
    private static final double STEP = 0.009;

    private final double stiffness;
    private final double damping;
    private double x;
    private double v;
    private boolean started;
    private double loose;

    Spring(double stiffness, double damping) {
        this.stiffness = stiffness;
        this.damping = damping;
    }

    /** 0 dừng gọn, 1 vượt đà rõ rồi mới dừng. */
    void loosen(double amount) { loose = amount; }

    /** Hích một cái: thêm vận tốc, lò xo tự đưa về đích. */
    void kick(double speed) { v += speed; }

    double go(double target, double dt) {
        if (!started) {
            started = true;
            x = target;
        }
        int n = Math.max(1, (int) Math.ceil(dt / STEP));
        double h = dt / n;
        for (int i = 0; i < n; i++) {
            v += (stiffness * (target - x) - damping * (1 - 0.45 * loose) * v) * h;
            x += v * h;
        }
        return x;
    }

    /** Ba lò xo cho một vector. */
    static final class Vector {
        private final Spring a, b, c;

        Vector(double stiffness, double damping) {
            a = new Spring(stiffness, damping);
            b = new Spring(stiffness, damping);
            c = new Spring(stiffness, damping);
        }

        void loosen(double amount) {
            a.loosen(amount);
            b.loosen(amount);
            c.loosen(amount);
        }

        Vec3 go(Vec3 target, double dt) { return new Vec3(a.go(target.x(), dt), b.go(target.y(), dt), c.go(target.z(), dt)); }
    }
}

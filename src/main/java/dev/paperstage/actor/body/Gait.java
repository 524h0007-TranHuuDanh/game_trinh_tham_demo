package dev.paperstage.actor.body;

import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

/** Dáng đi. Cỡ bước suy ra từ tốc độ, nhịp bước suy ra từ cỡ bước, nên bàn chân chạm đất không bị trượt. */
record Gait(double stance, double lift, double lean, double bounce, double arm, double narrow, Vec3 hipSwing,
            boolean running) {
    static final Gait WALK = new Gait(0.62, 6.5, 2.6, 2.0, 0.36, 4.6, new Vec3(1.8, 3.2, 6.2), false);
    static final Gait RUN = new Gait(0.38, 24, 11, 4.5, 0.55, 4.8, new Vec3(1.2, 3, 9), true);

    /** Tư thế do dáng đi sinh ra tại một thời điểm của chu kỳ bước. */
    record Step(double hips, Vec3 torso, Vec3 head, Vec3 footRight, Vec3 footLeft, double toeRight, double toeLeft,
                Vec3 handRight, Vec3 handLeft, double grip, Vec3 sway, Vec3 carry) { }

    double stride(double speed) {
        // A walk cycle should settle near two alternating steps per second at 1 m/s.
        return running ? Math.clamp(speed * 0.17, 18.0, 38.0) : Math.clamp(speed * 0.30, 4.0, 30.0);
    }

    Step pose(double stride, double u) {
        double w = Math.cos(u * 2 * Math.PI);
        double swing = arm * Math.min(1, stride / 20);
        double t = (u - 0.3) * 2 * Math.PI;
        // Bounce around the neutral height. Subtracting 1 here only crouched the actor;
        // a gait needs both compression on landing and lift during push-off.
        double hips = 1 + Math.sin(u * 4 * Math.PI - 0.6) * bounce / 82;
        return new Step(hips, new Vec3(lean, 0, -w * 7), new Vec3(-lean * 0.5, w * 3, 0), foot(u, stride),
                foot(u + 0.5, stride), pitch(u), pitch(u + 0.5), hand(-1, late(u), swing), hand(1, late(u), swing),
                running ? 0.7 : 0.42,
                new Vec3(-Math.cos(t) * hipSwing.x(), -Math.cos(t) * hipSwing.y(), w * hipSwing.z()), carry());
    }

    /** Tay đi sau chân một chút, không đổi chiều cùng lúc với bàn chân. */
    private double late(double u) { return Math.cos((u - 0.05) * 2 * Math.PI); }

    /** Chỗ tay đứng giữa hai nhịp đánh: phần này qua lò xo như mọi tư thế, phần đung đưa quanh nó thì không. */
    Vec3 carry() { return running ? new Vec3(0.1, -0.6, 0.3) : new Vec3(0.08, -0.99, 0.03); }

    private Vec3 hand(int s, double w, double swing) {
        if (running) return new Vec3(0.1, -0.6 + 0.12 * w * s, w * s * swing + 0.3);
        // Khuỷu luôn chùng nhẹ; vung ra trước thì gập thêm và đi xa hơn vung ra sau.
        double front = Math.max(0, w * s);
        return new Vec3(0.08, -0.99 + front * swing * 0.24, w * s * swing * 0.8 + front * swing * 0.3 + 0.03);
    }

    /** Gót chạm đất rồi mũi mới nhấc: góc bàn chân theo pha. */
    private double pitch(double phase) {
        double ph = phase % 1;
        double toe = Smooth.ease((ph - stance + 0.22) / 0.22) * (1 - Smooth.ease((ph - stance) / 0.2));
        double heel = Smooth.ease((ph - 0.8) / 0.16) * (1 - Smooth.ease((ph - 0.98) / 0.02)) + (ph < 0.09 ? 1 - ph / 0.09 : 0);
        return toe * 36 - heel * (running ? 6 : 17);
    }

    private Vec3 foot(double phase, double stride) {
        double ph = phase % 1;
        if (ph < stance) return new Vec3(-narrow, 0, stride * (1 - 2 * ph / stance));
        double s = (ph - stance) / (1 - stance);
        return new Vec3(-narrow + Math.sin(s * Math.PI) * 0.8, Math.sin(s * Math.PI) * lift, stride * (2 * Smooth.ease(s) - 1));
    }
}

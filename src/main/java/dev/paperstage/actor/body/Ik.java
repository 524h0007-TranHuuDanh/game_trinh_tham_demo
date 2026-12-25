package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/** IK hai đoạn bằng định lý cosin, O(1). */
record Ik(Vec3 mid, Vec3 end, Vec3 hinge) {
    /** cos của góc khuỷu, gối gập hết cỡ (35 độ): không khớp nào gập chập làm một. */
    private static final double FOLD = Math.cos(Math.toRadians(35));

    static Ik solve(Vec3 root, Vec3 target, double a, double b, Vec3 pole) {
        Vec3 d = target.sub(root);
        double length = Math.clamp(d.length(), Math.sqrt(a * a + b * b - 2 * a * b * FOLD), (a + b) * 0.9985);
        Vec3 n = d.normalized();
        double x = (a * a - b * b + length * length) / (2 * length);
        double h = Math.sqrt(Math.max(0, a * a - x * x));
        Vec3 p = pole.perpendicularTo(n);
        return new Ik(root.add(n, x).add(p, h), root.add(n, length), p.cross(n));
    }
}

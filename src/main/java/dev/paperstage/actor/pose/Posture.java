package dev.paperstage.actor.pose;

import dev.paperstage.math.Vec3;

/** Cảm xúc ngấm vào dáng người: cộng thêm lên mọi tư thế. breath là nhịp thở nhanh chậm. */
public record Posture(Vec3 torso, Vec3 head, double shoulders, double tremble, double breath) {
    public static final Posture CALM = new Posture(Vec3.ZERO, Vec3.ZERO, 0, 0, 1);
    /** Số ô trong dãy số, xem numbers. */
    public static final int SIZE = 9;

    /** Dãy số để nối mượt giữa các khung hình. */
    public double[] numbers() {
        return new double[]{torso.x(), torso.y(), torso.z(), head.x(), head.y(), head.z(), shoulders, tremble, breath};
    }

    public static Posture of(double[] v, int at) {
        return new Posture(new Vec3(v[at], v[at + 1], v[at + 2]), new Vec3(v[at + 3], v[at + 4], v[at + 5]), v[at + 6], v[at + 7], v[at + 8]);
    }

    /** Cùng dáng nhưng nhẹ đi hay mạnh lên k lần. */
    public Posture scaled(double k) {
        return new Posture(torso.scale(k), head.scale(k), shoulders * k, tremble * k, 1 + (breath - 1) * k);
    }
}

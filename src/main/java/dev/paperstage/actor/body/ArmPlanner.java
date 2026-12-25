package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/** Chọn chỗ cho khuỷu tay và đẩy cẳng tay ra khỏi thân. */
final class ArmPlanner {
    private static final double[] UPPER_SAMPLES = {0.55, 0.8, 1};
    private static final double[] LOWER_SAMPLES = {0.25, 0.5, 0.75};
    private static final double[] WRIST_SAMPLES = {0.45, 0.7, 0.9};

    private ArmPlanner() { }

    /**
     * Cổ tay đứng yên thì khuỷu còn chạy được trên một vòng tròn. Quét vòng đó, chọn chỗ ít tốn nhất:
     * thuận giải phẫu, không đâm vào thân và không nhảy khỏi vị trí khung trước.
     */
    static Vec3 elbowPole(Vec3 shoulder, Vec3 wrist, Vec3 preferred, Vec3 previous, Capsules obstacles, double upper, double lower) {
        Vec3 d = wrist.sub(shoulder);
        double reach = upper + lower;
        double length = Math.clamp(d.length(), 3.0, reach * 0.9985);
        Vec3 n = d.normalized();
        double x = (upper * upper - lower * lower + length * length) / (2 * length);
        double h = Math.sqrt(Math.max(0, upper * upper - x * x));
        Vec3 u = preferred.perpendicularTo(n);
        if (h < 0.8) return u;
        Vec3 v = n.cross(u);
        Ring ring = new Ring(shoulder, shoulder.add(n, x), shoulder.add(n, length), u, v, h, previous,
                obstacles.near(shoulder, reach));
        double best = 0, low = Double.MAX_VALUE;
        for (int i = -10; i <= 10; i++) {
            double a = Math.toRadians(i * 16);
            double c = ring.cost(a);
            if (c < low) {
                low = c;
                best = a;
            }
        }
        for (double w = Math.toRadians(8); w > Math.toRadians(0.6); w *= 0.5) {
            for (double a : new double[]{best - w, best + w}) {
                double c = ring.cost(a);
                if (c < low) {
                    low = c;
                    best = a;
                }
            }
        }
        return u.scale(Math.cos(best)).add(v, Math.sin(best));
    }

    private record Ring(Vec3 shoulder, Vec3 mid, Vec3 end, Vec3 u, Vec3 v, double radius, Vec3 previous, Capsules near) {
        double cost(double a) {
            Vec3 direction = u.add(u, Math.cos(a) - 1).add(v, Math.sin(a));
            Vec3 elbow = mid.add(direction, radius);
            double c = 1.15 * (1 - Math.cos(a)) + (previous == null ? 0 : 0.55 * (1 - direction.dot(previous)));
            double q = 0;
            for (double t : UPPER_SAMPLES) q += near.depth(shoulder.lerp(elbow, t), 4.4);
            for (double t : LOWER_SAMPLES) q += near.depth(elbow.lerp(end, t), 3.8);
            return c + q * 0.03;
        }
    }

    /** Cẳng tay còn lẹm thì dời cổ tay ra theo hướng thoát. */
    static Vec3 clearForearm(Vec3 shoulder, Vec3 wrist, Vec3 pole, Capsules obstacles, double upper, double lower) {
        for (int k = 0; k < 3; k++) {
            Ik arm = Ik.solve(shoulder, wrist, upper, lower, pole);
            Vec3 move = Vec3.ZERO;
            double big = 0;
            for (double t : WRIST_SAMPLES) {
                Vec3 p = arm.mid().lerp(arm.end(), t);
                Vec3 q = obstacles.pushOut(p, 3.6, 1).sub(p);
                double l = q.length();
                if (l > big) {
                    big = l;
                    move = q.scale(1 / Math.max(0.5, t));
                }
            }
            if (big < 0.15) break;
            wrist = wrist.add(move, 0.7);
        }
        return wrist;
    }
}

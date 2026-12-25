package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/**
 * Nắm một món đồ: từng đốt ngón khép dần về lòng bàn tay cho tới khi chạm mặt món đồ thì dừng, như tay thật.
 * Đốt gốc chạm trước thì đốt sau vẫn khép tiếp, nên ngón tự quặp qua cạnh điện thoại hay ôm theo thân ly.
 * Mọi toạ độ là hệ bàn tay của HandShape: [dọc theo ngón, ngang về phía ngón cái, về phía lòng bàn tay], cm.
 */
public final class Grasp {
    /** Món đang cầm, đúng như mục things khai; at = [dọc, lòng, ngang]; thumb là chỗ đặt đầu ngón cái, null thì tự do. */
    public record Held(String shape, Vec3 size, Vec3 at, Vec3 turn, Vec3 thumb) {
        boolean solid() { return shape.equals("card") || shape.equals("cup") || shape.equals("can"); }

        /** Khoảng cách tới mặt món đồ, âm là đã lún vào trong. */
        double distance(double down, double across, double out) {
            double x = across - at.z(), y = down - at.x(), z = out - at.y();
            // gỡ góc xoay theo thứ tự ngược với lúc dựng món (held.js)
            double[] p = spin(x, y, -turn.z()), q = spin(z, p[0], -turn.y()), r = spin(p[1], q[0], -turn.x());
            x = q[1];
            y = r[0];
            z = r[1];
            if (shape.equals("cup") || shape.equals("can")) {
                double top = size.x() / 2, half = size.y() / 2, base = size.z() / 2;
                double radius = base + (top - base) * Math.clamp((y + half) / (2 * half), 0.0, 1.0);
                return outside(Math.hypot(x, z) - radius, Math.abs(y) - half, -1e9);
            }
            return outside(Math.abs(x) - size.x() / 2, Math.abs(y) - size.y() / 2, Math.abs(z) - size.z() / 2);
        }

        private static double[] spin(double a, double b, double degrees) {
            double r = Math.toRadians(degrees), c = Math.cos(r), s = Math.sin(r);
            return new double[]{a * c - b * s, a * s + b * c};
        }

        private static double outside(double a, double b, double c) {
            return Math.hypot(Math.hypot(Math.max(a, 0), Math.max(b, 0)), Math.max(c, 0)) + Math.min(0, Math.max(a, Math.max(b, c)));
        }
    }

    /** Góc khép xa nhất của ba khớp, độ. */
    private static final double[] LIMIT = {78, 96, 70};
    private static final double STEP = 2, SINK = 0.08, SKIN = 0.2;

    private Grasp() { }

    /** Góc gập ba khớp của bốn ngón (trỏ, giữa, áp út, út); relaxed là góc dùng cho khớp không chạm vào đâu. */
    static double[][] curls(Held held, double scale, double[][] relaxed) {
        double[][] out = new double[4][3];
        for (int f = 0; f < 4; f++) {
            HandShape.Digit digit = HandShape.FINGERS.get(f);
            for (int joint = 0; joint < 3; joint++) {
                double start = Math.min(0, clearance(held, digit, scale, out[f], joint));
                double angle = 0;
                boolean met = false;
                while (angle + STEP <= LIMIT[joint] && !met) {
                    out[f][joint] = angle + STEP;
                    met = clearance(held, digit, scale, out[f], joint) < start - SINK;
                    if (!met) angle += STEP;
                }
                out[f][joint] = met ? angle : relaxed[f][joint];
            }
        }
        return out;
    }

    /** Chỗ sát nhất giữa món đồ và các đốt từ khớp from trở ra. */
    private static double clearance(Held held, HandShape.Digit digit, double scale, double[] angles, int from) {
        double[][] joints = digit.joints();
        double down = joints[0][0], outward = joints[0][2], turned = 0, best = 1e9;
        for (int i = 0; i < 3; i++) {
            turned += Math.toRadians(angles[i]);
            double c = Math.cos(turned), s = Math.sin(turned), a = joints[i + 1][0] - joints[i][0], b = joints[i + 1][2] - joints[i][2];
            double nextDown = down + a * c - b * s, nextOut = outward + a * s + b * c;
            for (int k = 1; i >= from && k <= 6; k++) {
                double t = k / 6.0, radius = digit.radii()[i] + (digit.radii()[i + 1] - digit.radii()[i]) * t;
                double d = held.distance((down + (nextDown - down) * t) * scale, (joints[i][1] + (joints[i + 1][1] - joints[i][1]) * t) * scale,
                        (outward + (nextOut - outward) * t) * scale);
                best = Math.min(best, d - radius * scale - SKIN); // da, khớp, móng dày hơn lõi xương
            }
            down = nextDown;
            outward = nextOut;
        }
        return best;
    }
}

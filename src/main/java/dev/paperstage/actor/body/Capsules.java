package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

import java.util.Arrays;

/** Danh sách viên nang va chạm, mảng phẳng: gốc, hướng, bán kính, 1/|hướng|². */
final class Capsules {
    static final int STRIDE = 8;
    double[] data = new double[STRIDE * 16];
    int length;

    void add(Vec3 a, Vec3 b, double r) {
        Vec3 d = b.sub(a);
        double q = d.dot(d);
        push(a.x(), a.y(), a.z(), d.x(), d.y(), d.z(), r, 1 / (q == 0 ? 1 : q));
    }

    private void push(double... v) {
        if (length + STRIDE > data.length) data = Arrays.copyOf(data, data.length * 2);
        System.arraycopy(v, 0, data, length, STRIDE);
        length += STRIDE;
    }

    /** Chỉ giữ các viên nang nằm trong tầm r quanh điểm c. */
    Capsules near(Vec3 c, double r) {
        Capsules out = new Capsules();
        for (int i = 0; i < length; i += STRIDE) {
            double x = c.x() - data[i], y = c.y() - data[i + 1], z = c.z() - data[i + 2];
            double t = Math.clamp((x * data[i + 3] + y * data[i + 4] + z * data[i + 5]) * data[i + 7], 0.0, 1.0);
            double dx = x - data[i + 3] * t, dy = y - data[i + 4] * t, dz = z - data[i + 5] * t;
            if (Math.sqrt(dx * dx + dy * dy + dz * dz) < r + data[i + 6]) {
                out.push(Arrays.copyOfRange(data, i, i + STRIDE));
            }
        }
        return out;
    }

    /** Đẩy quả cầu bán kính r ra khỏi viên nang đâm sâu nhất, lặp vài lượt. */
    Vec3 pushOut(Vec3 p, double r, int rounds) {
        for (int k = 0; k < rounds; k++) {
            double deep = 0;
            Vec3 move = null;
            for (int c = 0; c < length; c += STRIDE) {
                double x = p.x() - data[c], y = p.y() - data[c + 1], z = p.z() - data[c + 2];
                double t = Math.clamp((x * data[c + 3] + y * data[c + 4] + z * data[c + 5]) * data[c + 7], 0.0, 1.0);
                Vec3 q = new Vec3(x - data[c + 3] * t, y - data[c + 4] * t, z - data[c + 5] * t);
                double d = q.length();
                double e = data[c + 6] + r - d;
                if (e > deep && d > 1e-4) {
                    deep = e;
                    move = q.scale(e / d);
                }
            }
            if (move == null) break;
            p = p.add(move);
        }
        return p;
    }

    /** Tổng bình phương độ lún của quả cầu vào mọi viên nang. */
    double depth(Vec3 p, double r) {
        double sum = 0;
        for (int c = 0; c < length; c += STRIDE) {
            double a = p.x() - data[c], b = p.y() - data[c + 1], d = p.z() - data[c + 2];
            double t = Math.max(0, Math.min(1, (a * data[c + 3] + b * data[c + 4] + d * data[c + 5]) * data[c + 7]));
            double u = a - data[c + 3] * t, v = b - data[c + 4] * t, w = d - data[c + 5] * t;
            double q = data[c + 6] + r, m = u * u + v * v + w * w;
            if (m < q * q) {
                double e = q - Math.sqrt(m);
                sum += e * e;
            }
        }
        return sum;
    }
}

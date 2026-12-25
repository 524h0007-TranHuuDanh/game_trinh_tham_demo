package dev.paperstage.math;

/** Phép quay dạng quaternion đơn vị. Góc tính bằng độ. */
public record Quat(double x, double y, double z, double w) {
    public static final Quat IDENTITY = new Quat(0, 0, 0, 1);

    public static Quat about(Vec3 axis, double degrees) {
        double half = Math.toRadians(degrees) / 2;
        double s = Math.sin(half);
        return new Quat(axis.x() * s, axis.y() * s, axis.z() * s, Math.cos(half));
    }

    public static Quat aboutX(double degrees) { return about(new Vec3(1, 0, 0), degrees); }
    public static Quat aboutY(double degrees) { return about(new Vec3(0, 1, 0), degrees); }
    public static Quat aboutZ(double degrees) { return about(new Vec3(0, 0, 1), degrees); }

    /** Phép quay ngắn nhất đưa hướng a về hướng b (hai vector đơn vị). */
    public static Quat between(Vec3 a, Vec3 b) {
        double d = a.dot(b);
        if (d < -0.9999) return about(a.cross(Math.abs(a.x()) < 0.9 ? new Vec3(1, 0, 0) : new Vec3(0, 1, 0)).normalized(), 180);
        Vec3 c = a.cross(b);
        return new Quat(c.x(), c.y(), c.z(), 1 + d).normalized();
    }

    /** Phép quay đưa cặp trục trực chuẩn (a1, a2) về (b1, b2). */
    public static Quat basis(Vec3 a1, Vec3 a2, Vec3 b1, Vec3 b2) {
        Vec3 a3 = a1.cross(a2);
        Vec3 b3 = b1.cross(b2);
        double m00 = b1.x() * a1.x() + b2.x() * a2.x() + b3.x() * a3.x();
        double m01 = b1.x() * a1.y() + b2.x() * a2.y() + b3.x() * a3.y();
        double m02 = b1.x() * a1.z() + b2.x() * a2.z() + b3.x() * a3.z();
        double m10 = b1.y() * a1.x() + b2.y() * a2.x() + b3.y() * a3.x();
        double m11 = b1.y() * a1.y() + b2.y() * a2.y() + b3.y() * a3.y();
        double m12 = b1.y() * a1.z() + b2.y() * a2.z() + b3.y() * a3.z();
        double m20 = b1.z() * a1.x() + b2.z() * a2.x() + b3.z() * a3.x();
        double m21 = b1.z() * a1.y() + b2.z() * a2.y() + b3.z() * a3.y();
        double m22 = b1.z() * a1.z() + b2.z() * a2.z() + b3.z() * a3.z();
        double trace = m00 + m11 + m22;
        if (trace > 0) {
            double s = Math.sqrt(trace + 1) * 2;
            return new Quat((m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4);
        }
        if (m00 > m11 && m00 > m22) {
            double s = Math.sqrt(1 + m00 - m11 - m22) * 2;
            return new Quat(s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s);
        }
        if (m11 > m22) {
            double s = Math.sqrt(1 + m11 - m00 - m22) * 2;
            return new Quat((m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s);
        }
        double s = Math.sqrt(1 + m22 - m00 - m11) * 2;
        return new Quat((m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s);
    }

    /** Giữ góc quay không quá max độ: giới hạn của một khớp. */
    public Quat limited(double max) {
        double angle = Math.toDegrees(2 * Math.acos(Math.min(1, Math.abs(w))));
        return angle <= max ? this : IDENTITY.mix(this, max / angle);
    }

    /** Quay theo o trước rồi mới tới phép này. */
    public Quat mul(Quat o) {
        return new Quat(w * o.x + x * o.w + y * o.z - z * o.y, w * o.y - x * o.z + y * o.w + z * o.x,
                w * o.z + x * o.y - y * o.x + z * o.w, w * o.w - x * o.x - y * o.y - z * o.z);
    }

    public Quat inverse() { return new Quat(-x, -y, -z, w); }

    public Vec3 rotate(Vec3 v) {
        double tx = 2 * (y * v.z() - z * v.y());
        double ty = 2 * (z * v.x() - x * v.z());
        double tz = 2 * (x * v.y() - y * v.x());
        return new Vec3(v.x() + w * tx + y * tz - z * ty, v.y() + w * ty + z * tx - x * tz, v.z() + w * tz + x * ty - y * tx);
    }

    public Quat mix(Quat o, double t) {
        double s = x * o.x + y * o.y + z * o.z + w * o.w < 0 ? -t : t;
        double k = 1 - t;
        return new Quat(x * k + o.x * s, y * k + o.y * s, z * k + o.z * s, w * k + o.w * s).normalized();
    }

    /** Phải xoắn phép này thêm bao nhiêu độ quanh trục n để gần target nhất. */
    public double twistTo(Quat target, Vec3 n) {
        Quat r = target.mul(inverse());
        double t = 2 * Math.atan2(r.x * n.x() + r.y * n.y() + r.z * n.z(), r.w);
        if (t > Math.PI) t -= 2 * Math.PI;
        else if (t < -Math.PI) t += 2 * Math.PI;
        return Math.toDegrees(t);
    }

    private Quat normalized() {
        double l = Math.sqrt(x * x + y * y + z * z + w * w);
        return new Quat(x / l, y / l, z / l, w / l);
    }
}

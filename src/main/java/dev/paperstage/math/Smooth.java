package dev.paperstage.math;

/** Các hàm làm mượt một chiều dùng chung. */
public final class Smooth {
    private Smooth() { }

    public static double lerp(double a, double b, double t) { return a + (b - a) * t; }

    /** Chạy từ 0 tới 1, chậm ở hai đầu. */
    public static double ease(double t) {
        t = Math.clamp(t, 0.0, 1.0);
        return t * t * (3 - 2 * t);
    }

    public static double step(double from, double to, double v) { return ease((v - from) / (to - from)); }

    public static double bell(double x, double width) {
        double q = x / width;
        return Math.exp(-q * q);
    }

    /** Giới hạn mềm: dưới ngưỡng giữ nguyên, quá ngưỡng thì chậm dần và không bao giờ vượt free + extra. */
    public static double limit(double v, double free, double extra) {
        double size = Math.abs(v);
        return size <= free ? v : Math.signum(v) * (free + extra * Math.tanh((size - free) / extra));
    }

    /** Số ngẫu nhiên lặp lại được, từ 0 tới 1. */
    public static double noise(double n) {
        double v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
        return v - Math.floor(v);
    }

    /** Catmull–Rom qua dãy giá trị cách đều; t chạy 0..1 trên cả dãy. */
    public static double curve(double[] v, double t) {
        int n = v.length - 1;
        double x = Math.clamp(t, 0.0, 1.0) * n;
        int i = Math.min((int) x, n - 1);
        double f = x - i;
        double a = v[Math.max(0, i - 1)];
        double b = v[i];
        double c = v[i + 1];
        double d = v[Math.min(n, i + 2)];
        return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    }
}

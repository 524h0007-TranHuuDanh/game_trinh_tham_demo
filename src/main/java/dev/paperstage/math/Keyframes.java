package dev.paperstage.math;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Dãy khóa của một đường nhiều số. Lấy mẫu không có trạng thái nên tua tới đâu cũng được. */
public record Keyframes(List<Key> keys) {
    /** Một khóa. value null nghĩa là từ đây đường này nhả ra. */
    public record Key(double t, double[] value, Ease ease) { }

    /** Cách đi từ khóa này tới khóa sau: lướt qua, chậm hai đầu, đều, giữ rồi đổi, vào nhanh ra chậm, lấy đà chậm. */
    public enum Ease {
        SMOOTH, INOUT, LINEAR, HOLD, OUT, IN;

        public static Ease named(String text) {
            try {
                return valueOf(text.toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Không có kiểu nối '" + text + "', dùng smooth, inout, linear, hold, out hoặc in");
            }
        }
    }

    public Keyframes {
        keys = keys.stream().sorted(Comparator.comparingDouble(Key::t)).toList();
    }

    /** Giá trị tại lúc t, null nếu đường đang nhả ra hoặc chưa tới khóa đầu. */
    public double[] sample(double t) {
        if (keys.isEmpty() || t < keys.getFirst().t()) return null;
        int i = keys.size() - 1;
        while (i > 0 && keys.get(i).t() > t) i--;
        Key a = keys.get(i);
        if (a.value() == null) return null;
        if (i + 1 == keys.size()) return a.value().clone();
        Key b = keys.get(i + 1);
        if (b.value() == null || a.ease() == Ease.HOLD) return a.value().clone();
        double span = b.t() - a.t(), u = (t - a.t()) / Math.max(1e-9, span);
        double[] out = new double[a.value().length];
        for (int c = 0; c < out.length; c++) {
            double from = a.value()[c], to = b.value()[c];
            out[c] = switch (a.ease()) {
                case LINEAR -> Smooth.lerp(from, to, u);
                case INOUT -> Smooth.lerp(from, to, Smooth.ease(u));
                case OUT -> Smooth.lerp(from, to, 1 - Math.pow(1 - u, 3));
                case IN -> Smooth.lerp(from, to, u * u * u);
                default -> hermite(from, to, slope(i, c) * span, slope(i + 1, c) * span, u);
            };
        }
        return out;
    }

    /** Độ dốc tại một khóa (Catmull-Rom); ở hai đầu và ở đỉnh thì bằng 0 nên không vọt quá. */
    private double slope(int i, int c) {
        if (i == 0 || i + 1 >= keys.size()) return 0;
        Key p = keys.get(i - 1), k = keys.get(i), n = keys.get(i + 1);
        if (p.value() == null || n.value() == null) return 0;
        if ((k.value()[c] - p.value()[c]) * (n.value()[c] - k.value()[c]) <= 0) return 0;
        return (n.value()[c] - p.value()[c]) / Math.max(1e-9, n.t() - p.t());
    }

    private static double hermite(double a, double b, double ma, double mb, double u) {
        double u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * mb;
    }
}

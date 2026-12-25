package dev.paperstage.actor.mesh;

import dev.paperstage.math.Smooth;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

/**
 * Khối theo lát cắt: mỗi hàng là [vị trí dọc trục, số đo...]. Nội suy Hermite rồi lấy mẫu sẵn 256 nấc,
 * nên đường cong cơ thể đúng bằng số đo mà tra chỉ mất O(1).
 */
public final class SliceTable {
    private static final int STEPS = 256;

    private final double low, high;
    private final int columns;
    private final double[] table;

    public SliceTable(List<?> data) {
        double[][] rows = data.stream().map(r -> ((List<?>) r).stream().mapToDouble(v -> ((Number) v).doubleValue()).toArray())
                .sorted(Comparator.comparingDouble(r -> r[0])).toArray(double[][]::new);
        low = rows[0][0];
        high = rows[rows.length - 1][0];
        columns = rows[0].length - 1;
        table = new double[(STEPS + 1) * columns];
        for (int j = 0, i = 0; j <= STEPS; j++) {
            double y = Smooth.lerp(low, high, (double) j / STEPS);
            while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
            double[] p = rows[i], q = rows[i + 1];
            double h = q[0] - p[0], t = (y - p[0]) / h, t2 = t * t, t3 = t2 * t;
            for (int c = 1; c <= columns; c++) {
                table[j * columns + c - 1] = (2 * t3 - 3 * t2 + 1) * p[c] + (t3 - 2 * t2 + t) * h * slope(rows, i, c)
                        + (3 * t2 - 2 * t3) * q[c] + (t3 - t2) * h * slope(rows, i + 1, c);
            }
        }
    }

    public boolean covers(double at) { return at >= low && at <= high; }

    private static double slope(double[][] rows, int i, int c) {
        double[] a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)];
        return (b[c] - a[c]) / (b[0] - a[0]);
    }

    public double at(double position, int column) {
        double f = Math.clamp((position - low) / (high - low), 0.0, 1.0) * STEPS;
        int i = Math.min(STEPS - 1, (int) f);
        double a = table[i * columns + column];
        return a + (table[(i + 1) * columns + column] - a) * (f - i);
    }

    /**
     * Khoảng cách tới một cột lát cắt đứng (rộng, dày trước, dày sau) có tâm x = center.
     * square: 2 là bầu dục, lớn hơn thì vuông vai hơn.
     */
    public double column(double x, double y, double z, double center, double square) {
        double r = at(y, 0), d = z > 0 ? at(y, 1) : at(y, 2);
        double u = Math.abs(x - center) / r, v = Math.abs(z) / d;
        double q = square == 2 ? Math.sqrt(u * u + v * v) : Math.pow(Math.pow(u, square) + Math.pow(v, square), 1 / square);
        double over = Math.max(0, Math.max(y - high, low - y));
        double e = (q - 1) * Math.min(r, d) * 0.92;
        return over > 0 ? Math.hypot(Math.max(0, e), over) + Math.min(0, e) : e;
    }
}

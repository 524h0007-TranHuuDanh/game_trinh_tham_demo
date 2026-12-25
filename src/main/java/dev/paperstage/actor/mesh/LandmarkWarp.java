package dev.paperstage.actor.mesh;

import dev.paperstage.math.Vec3;

import java.util.List;

/**
 * Phép nắn mượt đưa đúng từng mốc from tới to: một phép affine cộng tổng các nhân |r| (spline song điều hòa trong không gian).
 * Cùng công thức với web/js/human/head_model.js.
 */
public final class LandmarkWarp {
    public record Pair(Vec3 from, Vec3 to) { }

    private final List<Pair> pairs;
    private final double[][] weights;

    public LandmarkWarp(List<Pair> pairs) {
        this.pairs = List.copyOf(pairs);
        int n = pairs.size(), size = n + 4;
        double[][] rows = new double[size][size + 3];
        for (int i = 0; i < n; i++) {
            Vec3 a = pairs.get(i).from(), to = pairs.get(i).to();
            for (int j = 0; j < n; j++) rows[i][j] = a.sub(pairs.get(j).from()).length();
            double[] line = {1, a.x(), a.y(), a.z()};
            for (int k = 0; k < 4; k++) rows[i][n + k] = rows[n + k][i] = line[k];
            rows[i][size] = to.x();
            rows[i][size + 1] = to.y();
            rows[i][size + 2] = to.z();
        }
        weights = solve(rows);
    }

    /** Khử Gauss–Jordan, chọn trụ lớn nhất. */
    private static double[][] solve(double[][] rows) {
        int size = rows.length;
        for (int c = 0; c < size; c++) {
            int best = c;
            for (int r = c + 1; r < size; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[best][c])) best = r;
            double[] swap = rows[c];
            rows[c] = rows[best];
            rows[best] = swap;
            if (Math.abs(rows[c][c]) < 1e-9) throw new IllegalArgumentException("Các mốc đầu trùng nhau hoặc nằm trên một mặt phẳng");
            for (int r = 0; r < size; r++) {
                double f = r == c ? 0 : rows[r][c] / rows[c][c];
                if (f != 0) for (int k = c; k < size + 3; k++) rows[r][k] -= f * rows[c][k];
            }
        }
        double[][] out = new double[size][3];
        for (int i = 0; i < size; i++) for (int k = 0; k < 3; k++) out[i][k] = rows[i][size + k] / rows[i][i];
        return out;
    }

    public Vec3 apply(Vec3 p) {
        int n = pairs.size();
        double[] out = new double[3];
        for (int k = 0; k < 3; k++) out[k] = weights[n][k] + weights[n + 1][k] * p.x() + weights[n + 2][k] * p.y() + weights[n + 3][k] * p.z();
        for (int i = 0; i < n; i++) {
            double r = p.sub(pairs.get(i).from()).length();
            for (int k = 0; k < 3; k++) out[k] += weights[i][k] * r;
        }
        return new Vec3(out[0], out[1], out[2]);
    }
}

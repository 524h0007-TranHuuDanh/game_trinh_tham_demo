package dev.paperstage.paint;

/** Biến đổi khoảng cách Euclid chính xác (Felzenszwalb–Huttenlocher), O(số pixel). */
public final class DistanceField {
    private static final double FAR = 1e12;

    private DistanceField() { }

    /** @return khoảng cách từ mỗi pixel trong vùng inside tới mép gần nhất; ngoài vùng bằng 0. */
    public static float[] inside(boolean[] inside, int width, int height) {
        // Thêm viền rỗng 1 pixel để mép ảnh cũng được tính là mép giấy.
        int w = width + 2;
        int h = height + 2;
        double[] grid = new double[w * h];
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) if (inside[y * width + x]) grid[(y + 1) * w + x + 1] = FAR;
        }
        int longest = Math.max(w, h);
        double[] line = new double[longest];
        double[] result = new double[longest];
        int[] hull = new int[longest];
        double[] bounds = new double[longest + 1];
        for (int x = 0; x < w; x++) {
            for (int y = 0; y < h; y++) line[y] = grid[y * w + x];
            transform(line, h, result, hull, bounds);
            for (int y = 0; y < h; y++) grid[y * w + x] = result[y];
        }
        for (int y = 0; y < h; y++) {
            System.arraycopy(grid, y * w, line, 0, w);
            transform(line, w, result, hull, bounds);
            System.arraycopy(result, 0, grid, y * w, w);
        }
        float[] out = new float[width * height];
        for (int i = 0; i < out.length; i++) out[i] = (float) Math.sqrt(grid[(i / width + 1) * w + i % width + 1]);
        return out;
    }

    /** Bao dưới của các parabol trên một hàng. */
    private static void transform(double[] f, int n, double[] out, int[] hull, double[] bounds) {
        int k = 0;
        hull[0] = 0;
        bounds[0] = Double.NEGATIVE_INFINITY;
        bounds[1] = Double.POSITIVE_INFINITY;
        for (int q = 1; q < n; q++) {
            double s = intersection(f, q, hull[k]);
            while (s <= bounds[k]) s = intersection(f, q, hull[--k]);
            hull[++k] = q;
            bounds[k] = s;
            bounds[k + 1] = Double.POSITIVE_INFINITY;
        }
        k = 0;
        for (int q = 0; q < n; q++) {
            while (bounds[k + 1] < q) k++;
            double d = q - hull[k];
            out[q] = d * d + f[hull[k]];
        }
    }

    private static double intersection(double[] f, int q, int p) {
        return (f[q] + (double) q * q - f[p] - (double) p * p) / (2.0 * (q - p));
    }
}

package dev.paperstage.math;

/** Nhiễu tất định: cùng đầu vào luôn cho cùng kết quả, nên tranh dựng lại giống hệt. */
public final class Noise {
    private Noise() { }

    /** Băm tọa độ nguyên thành số trong [0, 1). */
    public static double hash(int x, int y, int seed) {
        int h = x * 374761393 + y * 668265263 + seed * 1274126177;
        h = (h ^ (h >>> 13)) * 1103515245;
        h ^= h >>> 16;
        return (h & 0x7fffffff) / 2147483648.0;
    }

    /** Value noise nội suy mượt trong [0, 1]. */
    public static double value(double x, double y, int seed) {
        int ix = (int) Math.floor(x);
        int iy = (int) Math.floor(y);
        double fx = smooth(x - ix);
        double fy = smooth(y - iy);
        double a = hash(ix, iy, seed) * (1 - fx) + hash(ix + 1, iy, seed) * fx;
        double b = hash(ix, iy + 1, seed) * (1 - fx) + hash(ix + 1, iy + 1, seed) * fx;
        return a * (1 - fy) + b * fy;
    }

    /** Cộng nhiều quãng tám để có vân tự nhiên, kết quả trong [0, 1]. */
    public static double fractal(double x, double y, int seed, int octaves) {
        double sum = 0;
        double weight = 0.5;
        double total = 0;
        for (int i = 0; i < octaves; i++) {
            sum += value(x, y, seed + i) * weight;
            total += weight;
            weight *= 0.5;
            x *= 2;
            y *= 2;
        }
        return sum / total;
    }

    /** Nhiễu Worley lặp theo chu kỳ: trả về {độ xa viền ô, giá trị ngẫu nhiên của ô}. */
    public static double[] cell(double x, double y, int period, int seed) {
        int ix = (int) Math.floor(x);
        int iy = (int) Math.floor(y);
        double first = 9;
        double second = 9;
        double id = 0;
        for (int dy = -1; dy <= 1; dy++) {
            for (int dx = -1; dx <= 1; dx++) {
                int cx = Math.floorMod(ix + dx, period);
                int cy = Math.floorMod(iy + dy, period);
                double d = Math.hypot(ix + dx + hash(cx, cy, seed) - x, iy + dy + hash(cx, cy, seed + 1) - y);
                if (d < first) {
                    second = first;
                    first = d;
                    id = hash(cx, cy, seed + 2);
                } else if (d < second) {
                    second = d;
                }
            }
        }
        return new double[]{second - first, id};
    }

    private static double smooth(double t) { return t * t * (3 - 2 * t); }
}

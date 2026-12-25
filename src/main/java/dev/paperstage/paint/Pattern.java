package dev.paperstage.paint;

import dev.paperstage.math.Noise;

import java.util.Locale;

/** Vân vật liệu vẽ bằng thuật toán; u, v tính bằng mét nên vân giữ đúng tỉ lệ ở mọi độ phân giải. */
public enum Pattern {
    FLAT {
        @Override int shade(double u, double v, int color, int seed) { return color; }
    },
    /** Ván gỗ dựng đứng. */
    PLANKS {
        @Override int shade(double u, double v, int color, int seed) { return board(u, v, color, seed); }
    },
    /** Ván gỗ nằm ngang. */
    BEAMS {
        @Override int shade(double u, double v, int color, int seed) { return board(v, u, color, seed); }
    },
    /** Ngói, ván lợp. */
    SHINGLES {
        @Override int shade(double u, double v, int color, int seed) {
            return tile(u, v, color, seed, 0.3, 0.2, 0.28, true);
        }
    },
    BRICK {
        @Override int shade(double u, double v, int color, int seed) {
            return tile(u, v, color, seed, 0.34, 0.15, 0.2, false);
        }
    },
    STONE {
        @Override int shade(double u, double v, int color, int seed) {
            return tile(u + Noise.value(u * 2, v * 2, seed) * 0.1, v, color, seed, 0.62, 0.36, 0.22, false);
        }
    },
    /** Đá cuội lát đường. */
    COBBLE {
        @Override int shade(double u, double v, int color, int seed) {
            double[] cell = Noise.cell(u * 2.6, v * 2.6, 1 << 16, seed);
            double gap = Math.min(1, cell[0] * 5);
            return Colors.shade(color, (0.72 + cell[1] * 0.45) * (0.45 + 0.55 * gap));
        }
    },
    /** Vải có nếp gấp và vết ố. */
    CLOTH {
        @Override int shade(double u, double v, int color, int seed) {
            double fold = Math.sin(u * 9 + Noise.value(u * 2, v * 2, seed) * 5);
            double stain = Noise.fractal(u * 1.8, v * 1.8, seed + 9, 3);
            return Colors.shade(color, 0.9 + fold * 0.12 + (stain - 0.5) * 0.6);
        }
    },
    /** Vữa tường loang lổ. */
    PLASTER {
        @Override int shade(double u, double v, int color, int seed) {
            double stain = Noise.fractal(u * 1.3, v * 1.3, seed, 4);
            double drip = Noise.value(u * 7, v * 0.6, seed + 4);
            return Colors.shade(color, 0.72 + stain * 0.5 + (drip - 0.5) * 0.16);
        }
    };

    /** Tính màu tại điểm (u, v) từ màu gốc. */
    abstract int shade(double u, double v, int color, int seed);

    public static Pattern parse(String name) {
        try {
            return valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Không có vân '" + name + "'. Có: "
                    + String.join(", ", java.util.Arrays.stream(values()).map(p -> p.name().toLowerCase(Locale.ROOT)).toList()));
        }
    }

    private static int board(double across, double along, int color, int seed) {
        double width = 0.24;
        int index = (int) Math.floor(across / width);
        double edge = Math.min(across / width - index, index + 1 - across / width) * width;
        double grain = Noise.fractal(across * 38, along * 1.7 + index * 7, seed, 3);
        double k = (0.8 + grain * 0.4) * (edge < 0.014 ? 0.42 : 1);
        double nailDistance = Math.hypot(edge - 0.05, Math.abs(Math.floorMod((long) (along * 100), 130) - 10) / 100.0);
        if (nailDistance < 0.016) k *= 0.4;
        return Colors.shade(Colors.vary(color, index, 1, seed, 0.2), k);
    }

    private static int tile(double u, double v, int color, int seed,
                            double w, double h, double variation, boolean overlap) {
        int row = (int) Math.floor(v / h);
        double shifted = u / w + (row & 1) * 0.5;
        int column = (int) Math.floor(shifted);
        double fx = (shifted - column) * w;
        double fy = v - row * h;
        double side = Math.min(fx, w - fx);
        double k = 0.88 + Noise.fractal(u * 9, v * 9, seed, 2) * 0.24;
        if (side < 0.013) k *= 0.5;
        if (overlap) k *= fy < 0.02 ? 1.35 : 1.06 - fy / h * 0.45;
        else if (fy < 0.014) k *= 0.5;
        return Colors.shade(Colors.vary(color, column, row, seed, variation), k);
    }
}

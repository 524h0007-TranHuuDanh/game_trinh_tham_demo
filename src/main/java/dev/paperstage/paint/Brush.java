package dev.paperstage.paint;

import dev.paperstage.math.Noise;

import java.util.Locale;

/** Thông số cọ. Kích thước là bán kính tính bằng pixel. */
public record Brush(Tip tip, double radius, double hardness, double opacity, int color, boolean eraser) {

    /** Kiểu đầu cọ. */
    public enum Tip {
        ROUND, DRY, SPRAY;

        public static Tip parse(String name) {
            try {
                return valueOf(name.toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Đầu cọ phải là round, dry hoặc spray");
            }
        }
    }

    public Brush {
        radius = Math.clamp(radius, 0.5, 400.0);
        hardness = Math.clamp(hardness, 0.0, 0.98);
        opacity = Math.clamp(opacity, 0.0, 1.0);
    }

    /** Độ phủ tại pixel cách tâm nét một khoảng distance. */
    double coverage(double distance, int x, int y) {
        double outer = radius + 0.5;
        if (distance >= outer) return 0;
        double inner = radius * hardness;
        double t = distance <= inner ? 0 : (distance - inner) / (outer - inner);
        double soft = 1 - t * t * (3 - 2 * t);
        return switch (tip) {
            case ROUND -> soft;
            case DRY -> soft * Math.clamp((Noise.fractal(x * 0.25, y * 0.25, 77, 3) - 0.38) * 5, 0.0, 1.0);
            case SPRAY -> Noise.hash(x, y, 91) < soft * 0.35 ? 1 : 0;
        };
    }
}

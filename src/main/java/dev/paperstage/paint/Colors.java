package dev.paperstage.paint;

import dev.paperstage.math.Noise;

/** Phép tính màu trên số nguyên ARGB 8 bit mỗi kênh. */
public final class Colors {
    private Colors() { }

    /** Đọc "#rgb", "#rrggbb" hoặc "#aarrggbb". */
    public static int parse(String text) {
        String hex = text.startsWith("#") ? text.substring(1) : text;
        if (hex.length() == 3) hex = hex.replaceAll("(.)", "$1$1");
        if (!hex.matches("[0-9a-fA-F]{6}|[0-9a-fA-F]{8}")) {
            throw new IllegalArgumentException("Màu không hợp lệ: " + text + " (ví dụ đúng: #a3343a)");
        }
        long value = Long.parseLong(hex, 16);
        return (int) (hex.length() == 6 ? value | 0xff000000L : value);
    }

    public static String format(int argb) { return String.format("#%06x", argb & 0xffffff); }

    public static int alpha(int c) { return c >>> 24; }
    public static int red(int c) { return c >> 16 & 255; }
    public static int green(int c) { return c >> 8 & 255; }
    public static int blue(int c) { return c & 255; }

    public static int argb(double a, double r, double g, double b) {
        return clamp(a) << 24 | clamp(r) << 16 | clamp(g) << 8 | clamp(b);
    }

    /** Nhân độ sáng, giữ nguyên alpha. */
    public static int shade(int c, double k) { return argb(alpha(c), red(c) * k, green(c) * k, blue(c) * k); }

    public static int mix(int a, int b, double t) {
        return argb(alpha(a) + (alpha(b) - alpha(a)) * t, red(a) + (red(b) - red(a)) * t,
                green(a) + (green(b) - green(a)) * t, blue(a) + (blue(b) - blue(a)) * t);
    }

    /** Lệch sáng ngẫu nhiên theo chỉ số, dùng cho từng tấm ván, viên gạch. */
    public static int vary(int c, int i, int j, int seed, double amount) {
        return shade(c, 1 + (Noise.hash(i, j, seed) - 0.5) * 2 * amount);
    }

    private static int clamp(double v) { return (int) Math.max(0, Math.min(255, v + 0.5)); }
}

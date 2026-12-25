package dev.paperstage.paint;

/** Trộn màu hoặc tẩy trên một lớp theo mặt nạ. */
final class LayerPainter {
    private LayerPainter() { }

    static void blend(Bitmap target, CoverageMask mask, ColorSource source, double opacity) {
        PixelRect r = mask.area();
        for (int y = 0; y < r.height(); y++) {
            for (int x = 0; x < r.width(); x++) {
                float coverage = mask.values()[y * r.width() + x];
                if (coverage <= 0) continue;
                int index = (r.y() + y) * target.width + r.x() + x;
                int color = source.colorAt(r.x() + x, r.y() + y);
                target.pixels[index] = over(target.pixels[index], color,
                        Math.min(1, coverage) * opacity * Colors.alpha(color) / 255.0);
            }
        }
    }

    static void erase(Bitmap target, CoverageMask mask, double opacity) {
        PixelRect r = mask.area();
        for (int i = 0; i < mask.values().length; i++) {
            double keep = 1 - Math.min(1, mask.values()[i]) * opacity;
            int index = (r.y() + i / r.width()) * target.width + r.x() + i % r.width();
            int c = target.pixels[index];
            target.pixels[index] = (int) Math.round(Colors.alpha(c) * keep) << 24 | (c & 0xffffff);
        }
    }

    private static int over(int below, int above, double a) {
        double belowAlpha = Colors.alpha(below) / 255.0;
        double outAlpha = a + belowAlpha * (1 - a);
        if (outAlpha <= 0) return 0;
        double k = a / outAlpha;
        return Colors.argb(outAlpha * 255,
                Colors.red(below) + (Colors.red(above) - Colors.red(below)) * k,
                Colors.green(below) + (Colors.green(above) - Colors.green(below)) * k,
                Colors.blue(below) + (Colors.blue(above) - Colors.blue(below)) * k);
    }
}

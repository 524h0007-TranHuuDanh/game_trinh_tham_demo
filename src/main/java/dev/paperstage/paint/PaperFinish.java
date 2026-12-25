package dev.paperstage.paint;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Noise;

/**
 * Biến bức vẽ phẳng thành tờ giấy cắt: vân giấy nhăn, mép cắt sáng màu và bóng nhẹ sát mép.
 * Kênh alpha của kết quả chứa mức phát sáng vì hình cắt đã do lưới tam giác đảm nhiệm.
 */
public final class PaperFinish {
    private static final int GRAIN_SIZE = 512;
    private static final float[] GRAIN = createGrain();

    private PaperFinish() { }

    public static Bitmap render(PaintDocument doc, Polygon2 outline, int rimColor, double paper) {
        int w = doc.width();
        int h = doc.height();
        int[] color = doc.composite(doc.bounds());
        float[] glow = doc.emission();
        float[] edge = DistanceField.inside(insideOf(doc, outline), w, h);
        double rimWidth = Math.clamp(doc.pixelsPerMeter() * 0.022, 1.1, 2.6);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = y * w + x;
                int painted = Colors.mix(doc.paperColor(), color[i] | 0xff000000, Colors.alpha(color[i]) / 255.0);
                float grain = GRAIN[(y & GRAIN_SIZE - 1) * GRAIN_SIZE + (x & GRAIN_SIZE - 1)];
                double light = 1 + (grain - 1) * (1 - glow[i] * 0.7) * paper;
                double shadow = 1 - 0.28 * (0.4 + 0.6 * paper) * Math.exp(-Math.max(0, edge[i] - rimWidth) / 7) * (1 - glow[i]);
                int lit = Colors.shade(painted, light * shadow);
                double rim = Math.clamp(rimWidth + grain - edge[i], 0.0, 1.0) * 0.8 * paper;
                lit = Colors.mix(lit, Colors.shade(rimColor, light), rim);
                color[i] = (int) (glow[i] * (1 - rim) * 255) << 24 | (lit & 0xffffff);
            }
        }
        return new Bitmap(w, h, color);
    }

    private static boolean[] insideOf(PaintDocument doc, Polygon2 outline) {
        CoverageMask mask = doc.maskOf(outline);
        boolean[] inside = new boolean[doc.width() * doc.height()];
        PixelRect r = mask.area();
        for (int i = 0; i < mask.values().length; i++) {
            if (mask.values()[i] > 0.5f) inside[(r.y() + i / r.width()) * doc.width() + r.x() + i % r.width()] = true;
        }
        return inside;
    }

    /**
     * Vân giấy lặp liền mạch, tính một lần lúc khởi động.
     * Phải chạy tuần tự: luồng song song dùng lại lớp đang khởi tạo sẽ khóa chết nhau.
     */
    private static float[] createGrain() {
        float[] out = new float[GRAIN_SIZE * GRAIN_SIZE];
        for (int y = 0; y < GRAIN_SIZE; y++) {
            for (int x = 0; x < GRAIN_SIZE; x++) {
                double bend = Math.sin(y * Math.PI / 64) * 2.5;
                double[] flake = Noise.cell((x + bend) / 16.0, y / 16.0, GRAIN_SIZE / 16, 11);
                double[] fine = Noise.cell(x / 4.0, y / 4.0, GRAIN_SIZE / 4, 23);
                double crease = flake[0] < 0.07 ? 0.06 : 0;
                out[y * GRAIN_SIZE + x] = (float) (0.87 + flake[1] * 0.19 + crease + (fine[1] - 0.5) * 0.1);
            }
        }
        return out;
    }
}

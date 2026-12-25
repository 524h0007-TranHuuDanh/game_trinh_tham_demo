package dev.paperstage.paint;

/** Ảnh ARGB không nhân trước alpha, lưu liền mạch để duyệt nhanh. */
public final class Bitmap {
    public final int width;
    public final int height;
    public final int[] pixels;

    public Bitmap(int width, int height) { this(width, height, new int[width * height]); }

    public Bitmap(int width, int height, int[] pixels) {
        this.width = width;
        this.height = height;
        this.pixels = pixels;
    }

    public int get(int x, int y) { return pixels[y * width + x]; }

    public int[] copy(PixelRect r) {
        int[] out = new int[r.width() * r.height()];
        for (int y = 0; y < r.height(); y++) {
            System.arraycopy(pixels, (r.y() + y) * width + r.x(), out, y * r.width(), r.width());
        }
        return out;
    }

    public void paste(PixelRect r, int[] source) {
        for (int y = 0; y < r.height(); y++) {
            System.arraycopy(source, y * r.width(), pixels, (r.y() + y) * width + r.x(), r.width());
        }
    }

    public PixelRect bounds() { return new PixelRect(0, 0, width, height); }
}

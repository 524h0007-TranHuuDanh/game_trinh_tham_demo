package dev.paperstage.paint;

import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.Arrays;

/** Cắt một món ra khỏi tờ thiết kế: xoá nền giấy, xén sát, lát và phóng ảnh. */
public final class Cutout {
    /** Cụm ít điểm ảnh hơn mức này là rác. */
    private static final int SPECK = 60;

    private Cutout() { }

    /** Loang từ mép vào, xoá những điểm gần màu giấy; nét viền của món chặn vết loang. */
    public static BufferedImage removePaper(BufferedImage image, double tolerance) {
        int w = image.getWidth(), h = image.getHeight();
        int[] px = image.getRGB(0, 0, w, h, null, 0, w);
        int paper = medianBorder(px, w, h);
        boolean[] seen = new boolean[w * h];
        int[] queue = new int[w * h];
        int tail = 0;
        for (int i = 0; i < w * h; i++) {
            int x = i % w, y = i / w;
            if ((x == 0 || y == 0 || x == w - 1 || y == h - 1) && near(px[i], paper, tolerance)) {
                seen[i] = true;
                queue[tail++] = i;
            }
        }
        for (int head = 0; head < tail; head++) {
            int i = queue[head], x = i % w, y = i / w;
            for (int n : new int[]{x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1}) {
                if (n >= 0 && !seen[n] && near(px[n], paper, tolerance)) {
                    seen[n] = true;
                    queue[tail++] = n;
                }
            }
        }
        // gặm thêm một điểm ảnh viền còn ám màu giấy
        boolean[] gone = seen.clone();
        for (int i = 0; i < w * h; i++) {
            if (seen[i] || !near(px[i], paper, tolerance * 1.8)) continue;
            int x = i % w;
            gone[i] = x > 0 && seen[i - 1] || x < w - 1 && seen[i + 1] || i >= w && seen[i - w] || i < w * h - w && seen[i + w];
        }
        dropSpecks(gone, queue, w, h);
        for (int i = 0; i < w * h; i++) if (gone[i]) px[i] &= 0x00FFFFFF;
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        out.setRGB(0, 0, w, h, px, 0, w);
        return out;
    }

    /** Bỏ những cụm nhỏ xíu còn sót lại quanh món (chữ chú thích, hạt giấy). */
    private static void dropSpecks(boolean[] gone, int[] queue, int w, int h) {
        boolean[] seen = gone.clone();
        for (int start = 0; start < w * h; start++) {
            if (seen[start]) continue;
            int tail = 0;
            queue[tail++] = start;
            seen[start] = true;
            for (int head = 0; head < tail; head++) {
                int i = queue[head], x = i % w;
                for (int n : new int[]{x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w}) {
                    if (n >= 0 && n < w * h && !seen[n]) {
                        seen[n] = true;
                        queue[tail++] = n;
                    }
                }
            }
            if (tail < SPECK) for (int i = 0; i < tail; i++) gone[queue[i]] = true;
        }
    }

    private static int medianBorder(int[] px, int w, int h) {
        int n = 2 * (w + h);
        int[][] channels = new int[3][n];
        for (int k = 0; k < n; k++) {
            int i = k < w ? k : k < 2 * w ? (h - 1) * w + k - w : k < 2 * w + h ? (k - 2 * w) * w : (k - 2 * w - h) * w + w - 1;
            for (int c = 0; c < 3; c++) channels[c][k] = px[i] >> (16 - 8 * c) & 255;
        }
        int out = 0xFF;
        for (int[] c : channels) {
            Arrays.sort(c);
            out = out << 8 | c[n / 2];
        }
        return out;
    }

    private static boolean near(int a, int b, double tolerance) {
        double r = (a >> 16 & 255) - (b >> 16 & 255), g = (a >> 8 & 255) - (b >> 8 & 255), bl = (a & 255) - (b & 255);
        return r * r + g * g + bl * bl <= tolerance * tolerance;
    }

    /** Xén bỏ viền trống, để đáy ảnh chính là chỗ món chạm đất. */
    public static BufferedImage trim(BufferedImage image) {
        int x0 = image.getWidth(), y0 = image.getHeight(), x1 = -1, y1 = -1;
        for (int y = 0; y < image.getHeight(); y++) {
            for (int x = 0; x < image.getWidth(); x++) {
                if (image.getRGB(x, y) >>> 24 == 0) continue;
                x0 = Math.min(x0, x);
                y0 = Math.min(y0, y);
                x1 = Math.max(x1, x);
                y1 = Math.max(y1, y);
            }
        }
        if (x1 < 0) throw new IllegalArgumentException("Vùng cắt chỉ có nền giấy, hãy giảm paper");
        return image.getSubimage(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }

    /** Lát ảnh nhiều lần, lật xen kẽ để mép nối liền nhau. */
    public static BufferedImage mirrorTile(BufferedImage image, int across, int down) {
        if (across == 1 && down == 1) return image;
        int w = image.getWidth(), h = image.getHeight();
        BufferedImage out = new BufferedImage(w * across, h * down, BufferedImage.TYPE_INT_ARGB);
        var g = out.createGraphics();
        for (int j = 0; j < down; j++) {
            for (int i = 0; i < across; i++) {
                g.drawImage(image, (i + (i & 1)) * w, (j + (j & 1)) * h, (i & 1) == 0 ? w : -w, (j & 1) == 0 ? h : -h, null);
            }
        }
        g.dispose();
        return out;
    }

    public static BufferedImage enlarge(BufferedImage image, int times) {
        BufferedImage out = new BufferedImage(image.getWidth() * times, image.getHeight() * times, BufferedImage.TYPE_INT_ARGB);
        var g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(image, 0, 0, out.getWidth(), out.getHeight(), null);
        g.dispose();
        return out;
    }
}

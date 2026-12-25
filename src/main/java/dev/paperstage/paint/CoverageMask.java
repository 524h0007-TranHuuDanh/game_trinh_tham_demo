package dev.paperstage.paint;

import dev.paperstage.math.Vec2;

import java.util.List;

/** Mặt nạ độ phủ 0..1: mọi công cụ vẽ đều tạo ra mặt nạ, việc tô màu làm ở một chỗ. */
public record CoverageMask(PixelRect area, float[] values) {
    private static final int SUB_ROWS = 4;

    /** Tô đa giác theo dòng quét, mỗi dòng chia 4 dòng con để khử răng cưa. Tọa độ tính bằng pixel. */
    public static CoverageMask polygon(List<Vec2> points, PixelRect limit) {
        double minX = Double.MAX_VALUE;
        double minY = Double.MAX_VALUE;
        double maxX = -Double.MAX_VALUE;
        double maxY = -Double.MAX_VALUE;
        for (Vec2 p : points) {
            minX = Math.min(minX, p.x());
            maxX = Math.max(maxX, p.x());
            minY = Math.min(minY, p.y());
            maxY = Math.max(maxY, p.y());
        }
        PixelRect area = cover(minX, minY, maxX, maxY).intersect(limit);
        if (area.isEmpty()) return new CoverageMask(area, new float[0]);
        float[] out = new float[area.width() * area.height()];
        double[] crossings = new double[points.size()];
        for (int row = 0; row < area.height() * SUB_ROWS; row++) {
            double y = area.y() + (row + 0.5) / SUB_ROWS;
            int count = 0;
            for (int i = 0, j = points.size() - 1; i < points.size(); j = i++) {
                Vec2 a = points.get(i);
                Vec2 b = points.get(j);
                if ((a.y() > y) != (b.y() > y)) {
                    crossings[count++] = (b.x() - a.x()) * (y - a.y()) / (b.y() - a.y()) + a.x();
                }
            }
            java.util.Arrays.sort(crossings, 0, count);
            int offset = row / SUB_ROWS * area.width();
            for (int k = 0; k + 1 < count; k += 2) {
                addSpan(out, offset, area, crossings[k] - area.x(), crossings[k + 1] - area.x());
            }
        }
        return new CoverageMask(area, out);
    }

    public static PixelRect cover(double minX, double minY, double maxX, double maxY) {
        int x = (int) Math.floor(minX);
        int y = (int) Math.floor(minY);
        return new PixelRect(x, y, (int) Math.ceil(maxX) - x, (int) Math.ceil(maxY) - y);
    }

    private static void addSpan(float[] out, int offset, PixelRect area, double from, double to) {
        from = Math.max(0, from);
        to = Math.min(area.width(), to);
        for (int x = (int) from; x < to; x++) {
            out[offset + x] += (float) ((Math.min(to, x + 1) - Math.max(from, x)) / SUB_ROWS);
        }
    }
}

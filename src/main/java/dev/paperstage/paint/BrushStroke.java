package dev.paperstage.paint;

import dev.paperstage.geometry.OutlineSimplifier;
import dev.paperstage.math.Vec2;

/**
 * Nét cọ đang kéo. Độ phủ của cả nét được giữ lại theo giá trị lớn nhất,
 * nên cọ trong suốt không bị đậm lên ở chỗ các đoạn nối nhau.
 */
public final class BrushStroke {
    private final PaintDocument document;
    private final PaintLayer layer;
    private final Brush brush;
    private final int[] before;
    private final float[] coverage;
    private PixelRect touched = new PixelRect(0, 0, 0, 0);
    private Vec2 last;

    public BrushStroke(PaintDocument document, PaintLayer layer, Brush brush) {
        this.document = document;
        this.layer = layer;
        this.brush = brush;
        this.before = layer.bitmap().pixels.clone();
        this.coverage = new float[before.length];
    }

    /** Kéo nét tới điểm mới (tọa độ pixel), trả về vùng vừa đổi. */
    public PixelRect extendTo(Vec2 point) {
        Vec2 from = last == null ? point : last;
        last = point;
        double r = brush.radius() + 1;
        PixelRect area = CoverageMask.cover(Math.min(from.x(), point.x()) - r, Math.min(from.y(), point.y()) - r,
                Math.max(from.x(), point.x()) + r, Math.max(from.y(), point.y()) + r).intersect(document.bounds());
        if (area.isEmpty()) return area;
        float[] part = new float[area.width() * area.height()];
        for (int y = 0; y < area.height(); y++) {
            for (int x = 0; x < area.width(); x++) {
                int px = area.x() + x;
                int py = area.y() + y;
                int index = py * document.width() + px;
                double d = OutlineSimplifier.distanceToSegment(new Vec2(px + 0.5, py + 0.5), from, point);
                coverage[index] = Math.max(coverage[index], (float) brush.coverage(d, px, py));
                part[y * area.width() + x] = coverage[index];
            }
        }
        layer.bitmap().paste(area, new Bitmap(document.width(), document.height(), before).copy(area));
        CoverageMask mask = new CoverageMask(area, part);
        if (brush.eraser()) LayerPainter.erase(layer.bitmap(), mask, brush.opacity());
        else LayerPainter.blend(layer.bitmap(), mask, ColorSource.flat(brush.color()), brush.opacity());
        touched = touched.union(area);
        return area;
    }

    /** Kết thúc nét, ghi một bước hoàn tác cho cả nét. */
    public void finish() {
        if (touched.isEmpty()) return;
        document.record(layer, touched,
                new Bitmap(document.width(), document.height(), before).copy(touched));
    }
}

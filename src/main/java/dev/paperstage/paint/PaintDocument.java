package dev.paperstage.paint;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Vec2;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Bức vẽ nhiều lớp của một tờ giấy.
 * Tọa độ người dùng là mét (u sang phải, v lên trên); pixel có gốc ở góc trên trái.
 */
public final class PaintDocument {
    private static final int MAX_SIDE = 1900;

    private final double left;
    private final double top;
    private final double pixelsPerMeter;
    private final int width;
    private final int height;
    private final List<PaintLayer> layers = new ArrayList<>();
    private final List<PixelPatch> patches = new ArrayList<>();
    private int paperColor;

    public PaintDocument(double left, double top, double pixelsPerMeter, int width, int height, int paperColor) {
        this.left = left;
        this.top = top;
        this.pixelsPerMeter = pixelsPerMeter;
        this.width = width;
        this.height = height;
        this.paperColor = paperColor;
    }

    /** Tạo bức vẽ trống vừa khít đường viền; tự giảm độ phân giải nếu tờ giấy quá lớn. */
    public static PaintDocument fitting(Polygon2 outline, double requestedDensity, int paperColor) {
        double w = outline.maxX() - outline.minX();
        double h = outline.maxY() - outline.minY();
        double density = Math.min(requestedDensity, MAX_SIDE / Math.max(w, h));
        PaintDocument doc = new PaintDocument(outline.minX(), outline.maxY(), density,
                Math.max(2, (int) Math.ceil(w * density)), Math.max(2, (int) Math.ceil(h * density)), paperColor);
        doc.layer("base");
        return doc;
    }

    public double left() { return left; }
    public double top() { return top; }
    public double pixelsPerMeter() { return pixelsPerMeter; }
    public int width() { return width; }
    public int height() { return height; }
    public int paperColor() { return paperColor; }
    public void setPaperColor(int color) { paperColor = color; }
    public List<PaintLayer> layers() { return Collections.unmodifiableList(layers); }

    /** Lấy ra các vùng đã sửa từ lần gọi trước, để History ghi thành một bước. */
    public List<PixelPatch> drainPatches() {
        List<PixelPatch> out = List.copyOf(patches);
        patches.clear();
        return out;
    }

    void record(PaintLayer layer, PixelRect area, int[] before) { patches.add(new PixelPatch(this, layer, area, before)); }

    /** Đặt lại màu giấy và chồng lớp, dùng khi hoàn tác. */
    public void restore(int color, List<PaintLayer> stack) {
        paperColor = color;
        layers.clear();
        layers.addAll(stack);
    }

    public PixelRect bounds() { return new PixelRect(0, 0, width, height); }

    public double pixelX(double u) { return (u - left) * pixelsPerMeter; }
    public double pixelY(double v) { return (top - v) * pixelsPerMeter; }
    public double meterU(double x) { return left + x / pixelsPerMeter; }
    public double meterV(double y) { return top - y / pixelsPerMeter; }

    /** Lấy lớp theo tên, chưa có thì tạo mới ở trên cùng. Lớp tên "glow" mặc định phát sáng. */
    public PaintLayer layer(String name) {
        for (PaintLayer layer : layers) if (layer.name().equals(name)) return layer;
        PaintLayer created = new PaintLayer(name, new Bitmap(width, height));
        if (name.startsWith("glow")) created.setGlow(1);
        layers.add(created);
        return created;
    }

    public void addLayer(PaintLayer layer) { layers.add(layer); }

    public void removeLayer(PaintLayer layer) {
        if (layers.size() == 1) throw new IllegalArgumentException("Phải giữ lại ít nhất một lớp");
        layers.remove(layer);
    }

    /** Dời lớp lên (delta dương) hoặc xuống trong chồng lớp. */
    public void moveLayer(PaintLayer layer, int delta) {
        int from = layers.indexOf(layer);
        int to = Math.clamp(from + delta, 0, layers.size() - 1);
        layers.remove(from);
        layers.add(to, layer);
    }

    public CoverageMask maskOf(Polygon2 shape) {
        List<Vec2> pixels = shape.points().stream().map(p -> new Vec2(pixelX(p.x()), pixelY(p.y()))).toList();
        return CoverageMask.polygon(pixels, bounds());
    }

    /** Nguồn màu có vân; màu chuyển dần từ top ở mép trên tờ giấy xuống bottom ở mép dưới. */
    public ColorSource fillSource(Pattern pattern, int top, int bottom, int seed) {
        return (x, y) -> {
            int color = top == bottom ? top : Colors.mix(top, bottom, (y + 0.5) / height);
            return pattern.shade(meterU(x + 0.5), meterV(y + 0.5), color, seed);
        };
    }

    /** Tô màu lên lớp qua mặt nạ và ghi lại vùng cũ để hoàn tác. */
    public void paint(PaintLayer layer, CoverageMask mask, ColorSource source, double opacity) {
        if (mask.area().isEmpty()) return;
        record(layer, mask.area(), layer.bitmap().copy(mask.area()));
        LayerPainter.blend(layer.bitmap(), mask, source, opacity);
    }

    public void erase(PaintLayer layer, CoverageMask mask) {
        if (mask.area().isEmpty()) return;
        record(layer, mask.area(), layer.bitmap().copy(mask.area()));
        LayerPainter.erase(layer.bitmap(), mask, 1);
    }

    /** Gộp các lớp trong vùng thành ảnh ARGB; chỗ chưa vẽ vẫn trong suốt. */
    public int[] composite(PixelRect area) {
        int[] out = new int[area.width() * area.height()];
        for (PaintLayer layer : layers) {
            if (!layer.visible()) continue;
            for (int i = 0; i < out.length; i++) {
                int src = layer.bitmap().get(area.x() + i % area.width(), area.y() + i / area.width());
                double a = Colors.alpha(src) / 255.0 * layer.opacity();
                if (a > 0) out[i] = over(out[i], src, a, layer.blend());
            }
        }
        return out;
    }

    /** Mức phát sáng 0..1 của từng pixel sau khi các lớp che nhau. */
    public float[] emission() {
        float[] out = new float[width * height];
        for (PaintLayer layer : layers) {
            if (!layer.visible()) continue;
            int[] px = layer.bitmap().pixels;
            for (int i = 0; i < out.length; i++) {
                double a = Colors.alpha(px[i]) / 255.0 * layer.opacity();
                if (a > 0) out[i] = (float) (out[i] * (1 - a) + layer.glow() * a);
            }
        }
        return out;
    }

    private static int over(int below, int above, double a, BlendMode blend) {
        double belowAlpha = Colors.alpha(below) / 255.0;
        int mixed = belowAlpha > 0 ? blend.apply(below, above) : above;
        double outAlpha = a + belowAlpha * (1 - a);
        double k = a / outAlpha;
        return Colors.argb(outAlpha * 255,
                Colors.red(below) + (Colors.red(mixed) - Colors.red(below)) * k,
                Colors.green(below) + (Colors.green(mixed) - Colors.green(below)) * k,
                Colors.blue(below) + (Colors.blue(mixed) - Colors.blue(below)) * k);
    }
}

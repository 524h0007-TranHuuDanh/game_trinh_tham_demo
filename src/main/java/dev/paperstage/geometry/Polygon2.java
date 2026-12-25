package dev.paperstage.geometry;

import dev.paperstage.math.Vec2;

import java.util.List;

/** Đa giác đơn (không tự cắt), luôn lưu theo chiều ngược kim đồng hồ. */
public final class Polygon2 {
    private final List<Vec2> points;
    private final double minX;
    private final double minY;
    private final double maxX;
    private final double maxY;

    public Polygon2(List<Vec2> source) {
        if (source.size() < 3) throw new IllegalArgumentException("Đa giác cần ít nhất 3 điểm");
        points = signedArea(source) >= 0 ? List.copyOf(source) : List.copyOf(source.reversed());
        minX = points.stream().mapToDouble(Vec2::x).min().orElseThrow();
        maxX = points.stream().mapToDouble(Vec2::x).max().orElseThrow();
        minY = points.stream().mapToDouble(Vec2::y).min().orElseThrow();
        maxY = points.stream().mapToDouble(Vec2::y).max().orElseThrow();
    }

    /** Tạo nhanh từ dãy x0, y0, x1, y1... */
    public static Polygon2 of(double... xy) {
        Vec2[] pts = new Vec2[xy.length / 2];
        for (int i = 0; i < pts.length; i++) pts[i] = new Vec2(xy[i * 2], xy[i * 2 + 1]);
        return new Polygon2(List.of(pts));
    }

    public List<Vec2> points() { return points; }
    public int size() { return points.size(); }
    public Vec2 get(int i) { return points.get(i % points.size()); }
    public double minX() { return minX; }
    public double minY() { return minY; }
    public double maxX() { return maxX; }
    public double maxY() { return maxY; }

    public Polygon2 scaled(double k) {
        return new Polygon2(points.stream().map(p -> p.scale(k)).toList());
    }

    /** Kiểm tra điểm nằm trong bằng luật chẵn lẻ, O(n). */
    public boolean contains(double x, double y) {
        if (x < minX || x > maxX || y < minY || y > maxY) return false;
        boolean inside = false;
        for (int i = 0, j = points.size() - 1; i < points.size(); j = i++) {
            Vec2 a = points.get(i);
            Vec2 b = points.get(j);
            if ((a.y() > y) != (b.y() > y)
                    && x < (b.x() - a.x()) * (y - a.y()) / (b.y() - a.y()) + a.x()) {
                inside = !inside;
            }
        }
        return inside;
    }

    public static double signedArea(List<Vec2> pts) {
        double sum = 0;
        for (int i = 0; i < pts.size(); i++) sum += pts.get(i).cross(pts.get((i + 1) % pts.size()));
        return sum / 2;
    }
}

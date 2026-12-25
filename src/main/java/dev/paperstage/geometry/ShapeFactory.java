package dev.paperstage.geometry;

import dev.paperstage.math.Noise;
import dev.paperstage.math.Vec2;

import java.util.ArrayList;
import java.util.List;

/** Tạo sẵn các dáng giấy cắt hay dùng. Gốc tọa độ ở giữa cạnh đáy. */
public final class ShapeFactory {
    private ShapeFactory() { }

    public static Polygon2 create(String shape, double w, double h, int seed) {
        double r = w / 2;
        return switch (shape) {
            case "rect" -> Polygon2.of(-r, 0, r, 0, r, h, -r, h);
            case "gable" -> Polygon2.of(-r, 0, r, 0, r, h * 0.62, 0, h, -r, h * 0.62);
            case "lean" -> Polygon2.of(-r, 0, r, 0, r, h * 0.78, -r, h);
            case "pennant" -> Polygon2.of(-r, h, 0, 0, r, h);
            case "arch" -> arch(w, h);
            case "circle" -> ellipse(r, h / 2);
            case "cloth" -> cloth(w, h, seed);
            case "cloud" -> cloud(w, h, seed);
            case "hill" -> hill(w, h, seed);
            default -> throw new IllegalArgumentException("Không có dáng '" + shape
                    + "'. Có: rect, gable, lean, pennant, arch, circle, cloth, cloud, hill, poly");
        };
    }

    /** Xé mép: chia nhỏ cạnh rồi đẩy lệch ngẫu nhiên, độ lệch tối đa là amount. */
    public static Polygon2 tear(Polygon2 shape, double amount, int seed) {
        if (amount <= 0) return shape;
        double spacing = Math.max(0.12, amount * 3);
        List<Vec2> out = new ArrayList<>();
        int serial = 0;
        for (int i = 0; i < shape.size(); i++) {
            Vec2 a = shape.get(i);
            Vec2 b = shape.get(i + 1);
            double length = b.sub(a).length();
            int parts = Math.clamp(Math.round(length / spacing), 1, 60);
            Vec2 normal = new Vec2(b.y() - a.y(), a.x() - b.x()).scale(1 / Math.max(length, 1e-9));
            double startRoom = cornerRoom(shape, i);
            double endRoom = cornerRoom(shape, i + 1);
            out.add(a);
            for (int k = 1; k < parts; k++) {
                double along = (k + (Noise.hash(serial++, i, seed) - 0.5) * 0.5) / parts;
                double room = Math.min(along * startRoom, (1 - along) * endRoom) * length;
                double jitter = (Noise.hash(serial++, i, seed) - 0.5) * 2 * Math.min(amount, room);
                out.add(a.lerp(b, along).add(normal.scale(jitter)));
            }
        }
        return new Polygon2(out);
    }

    /** Góc càng nhọn thì càng ít chỗ để xé, nếu không hai cạnh kề sẽ cắt nhau. */
    private static double cornerRoom(Polygon2 shape, int corner) {
        Vec2 at = shape.get(corner + shape.size());
        Vec2 before = shape.get(corner + shape.size() - 1).sub(at);
        Vec2 after = shape.get(corner + 1).sub(at);
        double cos = (before.x() * after.x() + before.y() * after.y()) / Math.max(1e-12, before.length() * after.length());
        return 0.45 * Math.sqrt(Math.max(0, (1 - cos) / 2));
    }

    private static Polygon2 ellipse(double rx, double ry) {
        List<Vec2> pts = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            double a = i * Math.PI / 20;
            pts.add(new Vec2(Math.cos(a) * rx, ry + Math.sin(a) * ry));
        }
        return new Polygon2(pts);
    }

    /** Vòm cầu: mặt trên phẳng, lòng dưới khoét bán nguyệt. */
    private static Polygon2 arch(double w, double h) {
        double r = w / 2;
        double hole = r * 0.72;
        double rise = h * 0.72;
        List<Vec2> pts = new ArrayList<>(List.of(new Vec2(hole, 0), new Vec2(r, 0), new Vec2(r, h),
                new Vec2(-r, h), new Vec2(-r, 0), new Vec2(-hole, 0)));
        for (int i = 1; i < 20; i++) {
            double a = Math.PI - i * Math.PI / 20;
            pts.add(new Vec2(Math.cos(a) * hole, Math.sin(a) * rise));
        }
        return new Polygon2(pts);
    }

    /** Vải rách: cạnh trên thẳng, cạnh dưới lởm chởm. */
    private static Polygon2 cloth(double w, double h, int seed) {
        List<Vec2> pts = new ArrayList<>(List.of(new Vec2(w / 2, h), new Vec2(-w / 2, h)));
        int parts = Math.clamp((int) (w / 0.16), 4, 60);
        for (int i = 0; i <= parts; i++) {
            double tooth = Math.pow(Noise.hash(i, 5, seed), 1.6) * 0.55;
            double wave = Noise.value(i * 0.3, 2, seed) * 0.35;
            pts.add(new Vec2(-w / 2 + w * i / parts, h * Math.min(0.85, tooth + wave)));
        }
        return new Polygon2(pts);
    }

    private static Polygon2 cloud(double w, double h, int seed) {
        List<Vec2> pts = new ArrayList<>();
        int lobes = 9;
        for (int i = 0; i < lobes * 8; i++) {
            double a = i * 2 * Math.PI / (lobes * 8);
            double bump = 0.74 + 0.24 * Math.abs(Math.sin(a * lobes / 2 + seed));
            double y = Math.sin(a) * h / 2 * bump;
            pts.add(new Vec2(Math.cos(a) * w / 2 * bump, h / 2 + (y < 0 ? y * 0.6 : y)));
        }
        return new Polygon2(pts);
    }

    private static Polygon2 hill(double w, double h, int seed) {
        List<Vec2> pts = new ArrayList<>(List.of(new Vec2(-w / 2, 0), new Vec2(w / 2, 0)));
        int parts = Math.clamp((int) (w / 0.35), 6, 90);
        for (int i = parts; i >= 0; i--) {
            double top = 0.35 + 0.65 * Noise.fractal(i * 0.22, 3, seed, 3);
            pts.add(new Vec2(-w / 2 + w * i / parts, h * top));
        }
        return new Polygon2(pts);
    }
}

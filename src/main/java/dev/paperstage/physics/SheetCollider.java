package dev.paperstage.physics;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Aabb;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.PaperSheet;

/** Tờ giấy trong thế giới vật lý: đa giác phẳng, không có bề dày. */
public final class SheetCollider {
    /** Cặp điểm gần nhau nhất giữa một đoạn thẳng và tờ giấy. */
    public record Closest(Vec3 onSegment, Vec3 onSheet, double distance) { }

    private final Affine frame;
    private final Polygon2 polygon;
    private final Aabb bounds;
    private final boolean solid;
    private final int slot;
    private final String placementId;
    private final PaperSheet sheet;

    public SheetCollider(Affine world, PaperSheet sheet, String placementId, int slot, boolean solid) {
        double k = world.scale();
        this.frame = new Affine(world.u().scale(1 / k), world.v().scale(1 / k), world.n().scale(1 / k), world.t());
        this.polygon = k == 1 ? sheet.collisionOutline() : sheet.collisionOutline().scaled(k);
        this.sheet = sheet;
        this.placementId = placementId;
        this.slot = slot;
        this.solid = solid;
        Aabb box = Aabb.EMPTY;
        for (Vec2 p : polygon.points()) box = box.include(frame.point(p.x(), p.y(), 0));
        this.bounds = box.grow(0.01);
    }

    public Aabb bounds() { return bounds; }
    public Vec3 normal() { return frame.n(); }
    public boolean solid() { return solid; }
    public int slot() { return slot; }
    public String placementId() { return placementId; }
    public PaperSheet sheet() { return sheet; }

    /** @return tham số t của giao điểm với tia, hoặc vô cực nếu không trúng. */
    public double raycast(Ray ray) {
        double slope = ray.direction().dot(frame.n());
        if (Math.abs(slope) < 1e-9) return Double.POSITIVE_INFINITY;
        double t = frame.t().sub(ray.origin()).dot(frame.n()) / slope;
        if (t < 0) return Double.POSITIVE_INFINITY;
        Vec3 local = frame.toLocal(ray.at(t));
        return polygon.contains(local.x(), local.y()) ? t : Double.POSITIVE_INFINITY;
    }

    /** Khoảng cách chính xác giữa đoạn thẳng ab và tờ giấy, O(số cạnh). */
    public Closest closestTo(Vec3 a, Vec3 b) {
        Vec3 la = frame.toLocal(a);
        Vec3 lb = frame.toLocal(b);
        if (la.z() * lb.z() < 0) {
            Vec3 cross = la.lerp(lb, la.z() / (la.z() - lb.z()));
            if (polygon.contains(cross.x(), cross.y())) {
                Vec3 world = frame.point(cross);
                return new Closest(world, world, 0);
            }
        }
        Closest best = new Closest(a, a, Double.POSITIVE_INFINITY);
        best = nearer(best, projected(la));
        best = nearer(best, projected(lb));
        for (int i = 0; i < polygon.size(); i++) {
            Vec2 p = polygon.get(i);
            Vec2 q = polygon.get(i + 1);
            best = nearer(best, betweenSegments(la, lb, new Vec3(p.x(), p.y(), 0), new Vec3(q.x(), q.y(), 0)));
        }
        return new Closest(frame.point(best.onSegment), frame.point(best.onSheet), best.distance);
    }

    private Closest projected(Vec3 p) {
        return polygon.contains(p.x(), p.y()) ? new Closest(p, new Vec3(p.x(), p.y(), 0), Math.abs(p.z())) : null;
    }

    private static Closest nearer(Closest a, Closest b) { return b != null && b.distance < a.distance ? b : a; }

    private static Closest betweenSegments(Vec3 p1, Vec3 q1, Vec3 p2, Vec3 q2) {
        Vec3 d1 = q1.sub(p1);
        Vec3 d2 = q2.sub(p2);
        Vec3 r = p1.sub(p2);
        double a = Math.max(d1.dot(d1), 1e-12);
        double e = Math.max(d2.dot(d2), 1e-12);
        double b = d1.dot(d2);
        double c = d1.dot(r);
        double f = d2.dot(r);
        double denominator = a * e - b * b;
        double s = denominator > 1e-12 ? Math.clamp((b * f - c * e) / denominator, 0.0, 1.0) : 0;
        double t = (b * s + f) / e;
        if (t < 0) {
            t = 0;
            s = Math.clamp(-c / a, 0.0, 1.0);
        } else if (t > 1) {
            t = 1;
            s = Math.clamp((b - c) / a, 0.0, 1.0);
        }
        Vec3 x = p1.add(d1.scale(s));
        Vec3 y = p2.add(d2.scale(t));
        return new Closest(x, y, x.distance(y));
    }
}

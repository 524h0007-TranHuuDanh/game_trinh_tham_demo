package dev.paperstage.math;

/** Hộp bao song song trục. */
public record Aabb(Vec3 min, Vec3 max) {
    private static final double INF = Double.POSITIVE_INFINITY;
    public static final Aabb EMPTY = new Aabb(new Vec3(INF, INF, INF), new Vec3(-INF, -INF, -INF));

    public boolean isEmpty() { return min.x() > max.x(); }

    public Aabb include(Vec3 p) {
        return new Aabb(
                new Vec3(Math.min(min.x(), p.x()), Math.min(min.y(), p.y()), Math.min(min.z(), p.z())),
                new Vec3(Math.max(max.x(), p.x()), Math.max(max.y(), p.y()), Math.max(max.z(), p.z())));
    }

    public Aabb union(Aabb o) { return o.isEmpty() ? this : include(o.min).include(o.max); }

    public Aabb grow(double r) {
        Vec3 d = new Vec3(r, r, r);
        return new Aabb(min.sub(d), max.add(d));
    }

    public Vec3 center() { return min.add(max).scale(0.5); }

    public double surface() {
        if (isEmpty()) return 0;
        Vec3 d = max.sub(min);
        return 2 * (d.x() * d.y() + d.y() * d.z() + d.z() * d.x());
    }

    public boolean overlaps(Aabb o) {
        return min.x() <= o.max.x() && max.x() >= o.min.x()
                && min.y() <= o.max.y() && max.y() >= o.min.y()
                && min.z() <= o.max.z() && max.z() >= o.min.z();
    }

    /** Kiểm tra tia cắt hộp trong đoạn [0, maxT] (phương pháp slab). */
    public boolean hitBy(Ray ray, double maxT) {
        double[] range = {0, maxT};
        return clip(range, ray.origin().x(), ray.direction().x(), min.x(), max.x())
                && clip(range, ray.origin().y(), ray.direction().y(), min.y(), max.y())
                && clip(range, ray.origin().z(), ray.direction().z(), min.z(), max.z());
    }

    private static boolean clip(double[] range, double origin, double direction, double low, double high) {
        if (Math.abs(direction) < 1e-12) return origin >= low && origin <= high;
        double a = (low - origin) / direction;
        double b = (high - origin) / direction;
        range[0] = Math.max(range[0], Math.min(a, b));
        range[1] = Math.min(range[1], Math.max(a, b));
        return range[0] <= range[1];
    }
}

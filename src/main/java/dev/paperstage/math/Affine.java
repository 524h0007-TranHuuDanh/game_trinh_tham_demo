package dev.paperstage.math;

/**
 * Phép biến đổi đồng dạng (xoay + phóng đều + tịnh tiến).
 * u, v, n là ảnh của ba trục cục bộ; t là gốc tọa độ cục bộ.
 */
public record Affine(Vec3 u, Vec3 v, Vec3 n, Vec3 t) {

    /** Biến đổi của một vật đặt trên map: xoay quanh trục Z rồi phóng đều. */
    public static Affine placement(Vec3 position, double yawDegrees, double scale) {
        double c = Math.cos(Math.toRadians(yawDegrees)) * scale;
        double s = Math.sin(Math.toRadians(yawDegrees)) * scale;
        return new Affine(new Vec3(c, s, 0), new Vec3(-s, c, 0), new Vec3(0, 0, scale), position);
    }

    public Vec3 direction(Vec3 d) { return u.scale(d.x()).add(v.scale(d.y())).add(n.scale(d.z())); }
    public Vec3 point(Vec3 p) { return direction(p).add(t); }
    public Vec3 point(double a, double b, double c) { return point(new Vec3(a, b, c)); }
    public double scale() { return u.length(); }

    public Affine moved(Vec3 by) { return new Affine(u, v, n, t.add(by)); }

    /** Trả về phép "áp dụng inner trước, rồi tới this". */
    public Affine compose(Affine inner) {
        return new Affine(direction(inner.u), direction(inner.v), direction(inner.n), point(inner.t));
    }

    /** Đưa một điểm thế giới về tọa độ cục bộ. Ma trận đồng dạng nên nghịch đảo = chuyển vị / s². */
    public Vec3 toLocal(Vec3 world) { return localDirection(world.sub(t)); }

    public Vec3 localDirection(Vec3 d) {
        double k = 1 / u.dot(u);
        return new Vec3(d.dot(u) * k, d.dot(v) * k, d.dot(n) * k);
    }

    public Affine inverse() {
        return new Affine(localDirection(new Vec3(1, 0, 0)), localDirection(new Vec3(0, 1, 0)),
                localDirection(new Vec3(0, 0, 1)), localDirection(t.scale(-1)));
    }
}

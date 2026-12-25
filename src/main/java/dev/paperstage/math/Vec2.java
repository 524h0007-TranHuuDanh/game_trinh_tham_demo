package dev.paperstage.math;

/** Điểm 2D trên mặt tờ giấy, đơn vị mét. */
public record Vec2(double x, double y) {
    public Vec2 add(Vec2 o) { return new Vec2(x + o.x, y + o.y); }
    public Vec2 sub(Vec2 o) { return new Vec2(x - o.x, y - o.y); }
    public Vec2 scale(double k) { return new Vec2(x * k, y * k); }
    public double length() { return Math.hypot(x, y); }
    public double cross(Vec2 o) { return x * o.y - y * o.x; }
    public Vec2 lerp(Vec2 o, double t) { return new Vec2(x + (o.x - x) * t, y + (o.y - y) * t); }
}

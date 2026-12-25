package dev.paperstage.math;

/** Vector 3D. Quy ước thế giới: X đi vào chiều sâu, Y sang phải, Z là độ cao. */
public record Vec3(double x, double y, double z) {
    public static final Vec3 ZERO = new Vec3(0, 0, 0);

    public Vec3 add(Vec3 o) { return new Vec3(x + o.x, y + o.y, z + o.z); }
    public Vec3 sub(Vec3 o) { return new Vec3(x - o.x, y - o.y, z - o.z); }
    public Vec3 scale(double k) { return new Vec3(x * k, y * k, z * k); }
    public double dot(Vec3 o) { return x * o.x + y * o.y + z * o.z; }
    public Vec3 cross(Vec3 o) { return new Vec3(y * o.z - z * o.y, z * o.x - x * o.z, x * o.y - y * o.x); }
    public double length() { return Math.sqrt(dot(this)); }
    public double distance(Vec3 o) { return sub(o).length(); }
    public Vec3 lerp(Vec3 o, double t) { return add(o.sub(this).scale(t)); }

    public Vec3 add(Vec3 o, double k) { return new Vec3(x + o.x * k, y + o.y * k, z + o.z * k); }
    /** Phần vuông góc với hướng đơn vị n, đưa về độ dài 1. */
    public Vec3 perpendicularTo(Vec3 n) { return add(n, -dot(n)).normalized(); }

    public Vec3 normalized() {
        double len = length();
        return len < 1e-12 ? this : scale(1 / len);
    }
}

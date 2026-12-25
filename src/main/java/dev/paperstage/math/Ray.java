package dev.paperstage.math;

/** Tia; tham số t tính theo độ dài của direction. */
public record Ray(Vec3 origin, Vec3 direction) {
    public Vec3 at(double t) { return origin.add(direction.scale(t)); }
}

package dev.paperstage.actor.mesh;

/** Hàm khoảng cách có dấu: âm ở trong vật, dương ở ngoài. */
@FunctionalInterface
public interface Field {
    double at(double x, double y, double z);

    /** Hợp hai khối, chỗ nối bo tròn trong tầm k. */
    static double blend(double a, double b, double k) {
        double h = Math.max(k - Math.abs(a - b), 0) / k;
        return Math.min(a, b) - h * h * k * 0.25;
    }
}

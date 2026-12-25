package dev.paperstage.scene;

import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec3;
import dev.paperstage.spatial.Frustum;

/** Camera phối cảnh. yaw = 0 nhìn dọc trục X; pitch dương là cúi xuống. Góc tính bằng radian. */
public record Camera(Vec3 eye, double yaw, double pitch, double fovY, double aspect) {
    private static final double FAR = 160;

    public Vec3 forward() {
        return new Vec3(Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch));
    }

    public Vec3 right() { return new Vec3(-Math.sin(yaw), Math.cos(yaw), 0); }

    public Vec3 up() {
        return new Vec3(Math.sin(pitch) * Math.cos(yaw), Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch));
    }

    public Frustum frustum() {
        double tan = Math.tan(fovY / 2);
        return new Frustum(eye, forward(), right(), up(), tan * aspect, tan, FAR);
    }

    /** Tia đi qua điểm trên màn hình, x và y trong [-1, 1], y hướng lên. */
    public Ray rayThrough(double x, double y) {
        double tan = Math.tan(fovY / 2);
        Vec3 d = forward().add(right().scale(x * tan * aspect)).add(up().scale(y * tan));
        return new Ray(eye, d.normalized());
    }
}

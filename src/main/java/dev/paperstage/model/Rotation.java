package dev.paperstage.model;

import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;

/**
 * Hướng của tờ giấy, tính bằng độ.
 * yaw xoay quanh trục đứng, pitch gập ngả ra sau, roll xoay trên chính mặt giấy.
 */
public record Rotation(double yaw, double pitch, double roll) {
    public static final Rotation NONE = new Rotation(0, 0, 0);

    /** Tìm ba góc xoay từ trục u và pháp tuyến n (hai vector đơn vị vuông góc). */
    public static Rotation fromAxes(Vec3 u, Vec3 n) {
        double pitch = Math.asin(Math.clamp(n.z(), -1.0, 1.0));
        double yaw = Math.hypot(n.x(), n.y()) < 1e-6 ? 0 : Math.atan2(-n.y(), -n.x());
        Affine base = new Rotation(Math.toDegrees(yaw), Math.toDegrees(pitch), 0).at(Vec3.ZERO);
        double roll = Math.atan2(u.dot(base.v()), u.dot(base.u()));
        return new Rotation(Math.toDegrees(yaw), Math.toDegrees(pitch), Math.toDegrees(roll));
    }

    public Rotation add(Rotation o) { return new Rotation(yaw + o.yaw, pitch + o.pitch, roll + o.roll); }

    /** Hệ trục của tờ giấy: u sang phải, v lên trên, n là pháp tuyến hướng về người xem. */
    public Affine at(Vec3 position) {
        double p = Math.toRadians(pitch);
        Vec3 u0 = new Vec3(0, 1, 0);
        Vec3 v0 = new Vec3(Math.sin(p), 0, Math.cos(p));
        Vec3 n0 = new Vec3(-Math.cos(p), 0, Math.sin(p));
        double c = Math.cos(Math.toRadians(roll));
        double s = Math.sin(Math.toRadians(roll));
        Affine turn = Affine.placement(position, yaw, 1);
        return new Affine(turn.direction(u0.scale(c).add(v0.scale(s))),
                turn.direction(v0.scale(c).sub(u0.scale(s))), turn.direction(n0), position);
    }
}

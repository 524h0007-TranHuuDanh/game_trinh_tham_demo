package dev.paperstage.scene;

import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;

/** Một mô hình được đặt trên map. clip rỗng nghĩa là đứng yên và được gộp vào lưới của ô. */
public record Placement(String id, String model, Vec3 position, double yaw, double scale, String clip, double phase) {
    public Affine frame() { return Affine.placement(position, yaw, scale); }
    public boolean isAnimated() { return !clip.isEmpty(); }
}

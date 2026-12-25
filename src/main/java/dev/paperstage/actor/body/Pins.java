package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/**
 * Chỗ cơ thể đang tì vào thế giới thật: mông trên nệm, bàn chân trên sàn, lòng bàn tay trên lưng ghế.
 * Tính bằng cm quanh chỗ đứng (x sang phải màn hình, y lên, z về phía máy quay), không xoay theo người.
 * Chỗ nào null thì phần đó theo tư thế như thường.
 */
public record Pins(Vec3 hips, Vec3 footRight, Vec3 footLeft, Touch handRight, Touch handLeft) {
    /** Lòng bàn tay áp vào điểm at; into là hướng ép vào mặt vật, fingers là hướng ngón tay chỉ; null là để tay tự chọn. */
    public record Touch(Vec3 at, Vec3 into, Vec3 fingers, double press) { }

    Vec3 foot(int side) { return side < 0 ? footRight : footLeft; }
    Touch hand(int side) { return side < 0 ? handRight : handLeft; }
}

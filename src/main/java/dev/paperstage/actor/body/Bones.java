package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/** Thứ tự xương trong các mảng phẳng; cha luôn đứng trước con. Đơn vị cm: x sang phải, y lên, z về phía người xem. */
public final class Bones {
    public static final int HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4;
    public static final int CLAVICLE = 5, UPPER_ARM = 6, FOREARM = 7, HAND = 8, F1 = 9, F2 = 10, I1 = 11, I2 = 12;
    public static final int THUMB = 13, THIGH = 14, SHIN = 15, FOOT = 16, TOE = 17, R1 = 18, R2 = 19, K1 = 20, K2 = 21;
    public static final int DELTOID = 22, FOREARM_TWIST = 23;
    /** Đốt có móng của ngón cái và đốt cuối của trỏ, giữa, áp út, út. */
    public static final int THUMB2 = 24, I3 = 25, F3 = 26, R3 = 27, K3 = 28;
    /** Xương bên trái của nhân vật = xương cùng tên bên phải + SIDE. */
    public static final int SIDE = 24;
    public static final int COUNT = 53;

    static final double ARM_ANGLE = Math.toRadians(42);
    static final double ARM_UP = 26, ARM_LOW = 24, LEG_UP = 41, LEG_LOW = 41;

    private Bones() { }

    /** s = -1 là tay phải của nhân vật (bên trái màn hình). */
    public static int side(int s) { return s < 0 ? 0 : SIDE; }
    public static Vec3 armDirection(int s) { return new Vec3(s * Math.sin(ARM_ANGLE), -Math.cos(ARM_ANGLE), 0); }
    public static Vec3 palmDirection(int s) { return new Vec3(-s * Math.cos(ARM_ANGLE), -Math.sin(ARM_ANGLE), 0); }

    public static int named(String name) {
        return switch (name) {
            case "HIPS" -> HIPS;
            case "SPINE" -> SPINE;
            case "CHEST" -> CHEST;
            case "NECK" -> NECK;
            case "HEAD" -> HEAD;
            case "CLAVICLE_R" -> CLAVICLE;
            case "CLAVICLE_L" -> CLAVICLE + SIDE;
            case "HAND_R" -> HAND;
            case "HAND_L" -> HAND + SIDE;
            default -> throw new IllegalArgumentException("Xương lạ: " + name);
        };
    }
}

package dev.paperstage.animation;

import java.util.Locale;

/** Kênh chuyển động: dịch chuyển theo mét, xoay theo độ. */
public enum Channel {
    X, Y, Z, YAW, PITCH, ROLL;

    public static Channel parse(String name) {
        try {
            return valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Kênh phải là x, y, z, yaw, pitch hoặc roll");
        }
    }
}

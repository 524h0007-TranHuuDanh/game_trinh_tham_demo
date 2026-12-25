package dev.paperstage.model;

import java.util.Locale;

/** Mặt của khối mà tờ giấy được dán vào. */
public enum Face {
    FRONT(0, 0), BACK(180, 0), LEFT(90, 0), RIGHT(-90, 0), TOP(0, 90), BOTTOM(0, -90);

    private final Rotation rotation;

    Face(double yaw, double pitch) { rotation = new Rotation(yaw, pitch, 0); }

    public Rotation rotation() { return rotation; }

    public static Face parse(String name) {
        try {
            return valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Mặt phải là front, back, left, right, top hoặc bottom");
        }
    }
}

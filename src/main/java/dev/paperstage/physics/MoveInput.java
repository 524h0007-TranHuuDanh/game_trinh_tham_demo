package dev.paperstage.physics;

/** Ý định di chuyển trong thế giới: hướng (x, y) có độ dài tối đa 1. */
public record MoveInput(double x, double y, boolean run, boolean jump) {
    public static final MoveInput NONE = new MoveInput(0, 0, false, false);

    public MoveInput {
        double length = Math.hypot(x, y);
        if (length > 1) {
            x /= length;
            y /= length;
        }
    }
}

package dev.paperstage.actor.pose;

/** Phần cơ thể có thể giao việc riêng. Hai việc cùng cần một phần thì không làm cùng lúc được. */
public enum Part {
    LEGS("chân"), TORSO("thân"), HEAD("đầu"), HAND_RIGHT("tay phải"), HAND_LEFT("tay trái"), FACE("nét mặt");

    public final String label;

    Part(String label) { this.label = label; }

    public int bit() { return 1 << ordinal(); }
}

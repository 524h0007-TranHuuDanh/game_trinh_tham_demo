package dev.paperstage.actor.body;

import java.util.Locale;

/** Những nút nắm được trên khung xương để chỉnh dáng. */
public enum Handle {
    HIPS(Bones.HIPS), CHEST(Bones.CHEST), HEAD(Bones.HEAD),
    HAND_R(Bones.HAND), HAND_L(Bones.HAND + Bones.SIDE), ELBOW_R(Bones.FOREARM), ELBOW_L(Bones.FOREARM + Bones.SIDE),
    FOOT_R(Bones.FOOT), FOOT_L(Bones.FOOT + Bones.SIDE), KNEE_R(Bones.SHIN), KNEE_L(Bones.SHIN + Bones.SIDE);

    final int bone;

    Handle(int bone) { this.bone = bone; }

    public String id() { return name().toLowerCase(Locale.ROOT); }

    public static Handle named(String name) {
        for (Handle h : values()) if (h.id().equals(name)) return h;
        throw new IllegalArgumentException("Không có nút '" + name + "', hiện có: "
                + java.util.Arrays.stream(values()).map(Handle::id).collect(java.util.stream.Collectors.joining(", ")));
    }
}

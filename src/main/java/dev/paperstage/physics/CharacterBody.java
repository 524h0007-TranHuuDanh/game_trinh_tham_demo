package dev.paperstage.physics;

import dev.paperstage.math.Vec3;
import java.util.List;

/** Thân nhân vật: hình trụ bo tròn, gốc tọa độ ở bàn chân. */
public final class CharacterBody {
    public static final double RADIUS = 0.24;
    public static final double HEIGHT = 1.55;

    private Vec3 position = Vec3.ZERO;
    private Vec3 velocity = Vec3.ZERO;
    private boolean grounded = true;

    public Vec3 position() { return position; }
    public Vec3 velocity() { return velocity; }
    public boolean grounded() { return grounded; }

    void set(Vec3 newPosition, Vec3 newVelocity, boolean onGround) {
        position = newPosition;
        velocity = newVelocity;
        grounded = onGround;
    }

    /** Chặn ở mép vùng đi mà không làm mất đà còn lại. */
    /** bounds: {x nhỏ, x lớn, y nhỏ, y lớn}; rỗng là không giới hạn. */
    public void keepInside(List<Double> bounds) {
        if (!bounds.isEmpty()) position = new Vec3(Math.clamp(position.x(), bounds.get(0), bounds.get(1)), Math.clamp(position.y(), bounds.get(2), bounds.get(3)), position.z());
    }

    /** Bị đẩy nhẹ sang một bên, đà đang đi vẫn còn. */
    public void shove(Vec3 by) { position = position.add(by); }

    public void teleport(Vec3 target) { set(target, Vec3.ZERO, false); }
}

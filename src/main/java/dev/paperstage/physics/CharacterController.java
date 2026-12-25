package dev.paperstage.physics;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.List;

/**
 * Di chuyển nhân vật: tăng tốc, trượt dọc tường, tự bước lên bậc thấp, trọng lực và nhảy.
 * Mỗi bước ngang không vượt quá nửa bán kính nên không xuyên qua được giấy mỏng.
 */
public final class CharacterController {
    private static final double WALK_SPEED = 2.6;
    private static final double RUN_SPEED = 5.2;
    private static final double ACCELERATION = 26;
    private static final double GRAVITY = 18;
    private static final double JUMP_SPEED = 6.4;
    static final double STEP_HEIGHT = 0.42;
    private static final double SKIN = 1e-3;

    private double walkSpeed = WALK_SPEED;
    private double runSpeed = RUN_SPEED;

    public void resetSpeeds() { setSpeeds(WALK_SPEED, RUN_SPEED); }

    /** Mỗi nhân vật có sải chân riêng. */
    public void setSpeeds(double walk, double run) {
        walkSpeed = walk;
        runSpeed = run;
    }

    public void step(CharacterBody body, MoveInput input, CollisionWorld world, double dt) {
        Vec3 velocity = accelerate(body.velocity(), input, dt);
        Vec3 position = moveHorizontally(body.position(), velocity, world, dt);
        boolean jumping = input.jump() && body.grounded();
        double vz = jumping ? JUMP_SPEED : velocity.z();
        double ground = groundUnder(position, world);

        if (body.grounded() && !jumping && ground >= position.z() - STEP_HEIGHT) {
            body.set(new Vec3(position.x(), position.y(), ground), new Vec3(velocity.x(), velocity.y(), 0), true);
            return;
        }
        vz -= GRAVITY * dt;
        double z = position.z() + vz * dt;
        if (vz > 0 && hitsCeiling(position, vz * dt, world)) {
            vz = 0;
            z = position.z();
        }
        boolean landed = vz <= 0 && z <= ground;
        body.set(new Vec3(position.x(), position.y(), landed ? ground : z),
                new Vec3(velocity.x(), velocity.y(), landed ? 0 : vz), landed);
    }

    private Vec3 accelerate(Vec3 velocity, MoveInput input, double dt) {
        double speed = input.run() ? runSpeed : walkSpeed;
        double dx = input.x() * speed - velocity.x();
        double dy = input.y() * speed - velocity.y();
        double gap = Math.hypot(dx, dy);
        double k = gap < 1e-9 ? 0 : Math.min(1, ACCELERATION * dt / gap);
        return new Vec3(velocity.x() + dx * k, velocity.y() + dy * k, velocity.z());
    }

    private static Vec3 moveHorizontally(Vec3 position, Vec3 velocity, CollisionWorld world, double dt) {
        Vec3 move = new Vec3(velocity.x() * dt, velocity.y() * dt, 0);
        int steps = Math.max(1, (int) Math.ceil(move.length() / (CharacterBody.RADIUS * 0.5)));
        Vec3 part = move.scale(1.0 / steps);
        for (int i = 0; i < steps; i++) position = pushOut(position, position.add(part), world);
        return position;
    }

    /** Đẩy nhân vật ra khỏi các tờ giấy cứng; lặp vài lần để xử lý góc tường. */
    private static Vec3 pushOut(Vec3 previous, Vec3 position, CollisionWorld world) {
        double r = CharacterBody.RADIUS;
        for (int pass = 0; pass < 4; pass++) {
            Vec3 low = position.add(new Vec3(0, 0, STEP_HEIGHT + SKIN));
            Vec3 high = position.add(new Vec3(0, 0, CharacterBody.HEIGHT - r));
            List<SheetCollider> near = new ArrayList<>();
            world.near(Aabb.EMPTY.include(low).include(high).grow(r), c -> {
                if (c.solid()) near.add(c);
            });
            Vec3 strongest = Vec3.ZERO;
            for (SheetCollider c : near) {
                Vec3 push = pushFrom(c, low, high, previous);
                if (push.length() > strongest.length()) strongest = push;
            }
            if (strongest.length() < SKIN) return position;
            position = position.add(strongest);
        }
        return previous;
    }

    private static Vec3 pushFrom(SheetCollider collider, Vec3 low, Vec3 high, Vec3 previous) {
        double r = CharacterBody.RADIUS;
        SheetCollider.Closest closest = collider.closestTo(low, high);
        // Thấp hơn bậc thì bước lên được; cao hơn (mặt ghế, giường) thì chặn đủ cả bề ngang thân, không đứng lấn vào.
        if (closest.distance() >= r || closest.onSheet().z() < low.z() - SKIN) return Vec3.ZERO;
        Vec3 away = closest.onSegment().sub(closest.onSheet());
        double flat = Math.hypot(away.x(), away.y());
        if (flat > 1e-6) {
            double needed = Math.sqrt(r * r - away.z() * away.z()) - flat;
            return new Vec3(away.x() / flat, away.y() / flat, 0).scale(Math.max(0, needed));
        }
        Vec3 n = new Vec3(collider.normal().x(), collider.normal().y(), 0);
        if (n.length() < 0.1) return Vec3.ZERO;
        double side = Math.signum(previous.sub(closest.onSheet()).dot(n));
        return n.normalized().scale((side == 0 ? 1 : side) * r);
    }

    /** Dò đất ở tâm và bốn phía bàn chân, lấy chỗ cao nhất để bước lên bậc mượt. */
    private static double groundUnder(Vec3 p, CollisionWorld world) {
        double reach = CharacterBody.RADIUS * 0.6;
        double z = p.z() + STEP_HEIGHT;
        double best = world.groundBelow(new Vec3(p.x(), p.y(), z));
        best = Math.max(best, world.groundBelow(new Vec3(p.x() + reach, p.y(), z)));
        best = Math.max(best, world.groundBelow(new Vec3(p.x() - reach, p.y(), z)));
        best = Math.max(best, world.groundBelow(new Vec3(p.x(), p.y() + reach, z)));
        return Math.max(best, world.groundBelow(new Vec3(p.x(), p.y() - reach, z)));
    }

    private static boolean hitsCeiling(Vec3 p, double rise, CollisionWorld world) {
        Ray up = new Ray(p.add(new Vec3(0, 0, CharacterBody.HEIGHT - 0.1)), new Vec3(0, 0, 1));
        return world.raycast(up, 0.1 + rise, SheetCollider::solid) != null;
    }
}

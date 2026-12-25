package dev.paperstage.scene;

import dev.paperstage.math.Vec3;
import dev.paperstage.physics.CharacterBody;
import dev.paperstage.physics.CollisionWorld;

import java.util.BitSet;

/** Tìm các tờ giấy che nhân vật bằng cách bắn tia từ camera tới vài điểm trên thân, qua BVH. */
public final class OcclusionFinder {
    private static final double[][] SAMPLES = {{0, 0.15}, {0, 0.5}, {0, 0.95}, {-0.9, 0.5}, {0.9, 0.5}};

    private OcclusionFinder() { }

    public static BitSet find(CollisionWorld world, Camera camera, Vec3 feet) {
        BitSet slots = new BitSet();
        Vec3 right = camera.right().scale(CharacterBody.RADIUS * 1.6);
        Vec3 toward = camera.forward().scale(-CharacterBody.RADIUS);
        for (double[] sample : SAMPLES) {
            Vec3 target = feet.add(right.scale(sample[0])).add(toward)
                    .add(new Vec3(0, 0, CharacterBody.HEIGHT * sample[1]));
            world.allBetween(camera.eye(), target, c -> slots.set(c.slot()));
        }
        return slots;
    }
}

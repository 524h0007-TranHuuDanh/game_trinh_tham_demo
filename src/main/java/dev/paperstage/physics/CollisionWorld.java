package dev.paperstage.physics;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec3;
import dev.paperstage.spatial.Bvh;

import java.util.List;
import java.util.function.Consumer;
import java.util.function.Predicate;

/** Toàn bộ vật va chạm của một cảnh, tra cứu qua cây BVH. Mặt đất vô cực nằm ở z = 0. */
public final class CollisionWorld {
    public record Hit(SheetCollider collider, double distance, Vec3 point) { }

    /** Mặt nghiêng quá mức này (khoảng 50 độ) thì không đứng lên được. */
    private static final double WALKABLE_NORMAL = 0.64;

    private final Bvh<SheetCollider> tree;

    public CollisionWorld(List<SheetCollider> colliders) { tree = new Bvh<>(colliders, SheetCollider::bounds); }

    public void near(Aabb area, Consumer<SheetCollider> visitor) { tree.query(area, visitor); }

    /** Vật gần nhất mà tia trúng, hoặc null. */
    public Hit raycast(Ray ray, double maxDistance, Predicate<SheetCollider> filter) {
        Hit[] best = {null};
        tree.raycast(ray, maxDistance, c -> {
            if (!filter.test(c)) return;
            double t = c.raycast(ray);
            if (t <= maxDistance && (best[0] == null || t < best[0].distance)) best[0] = new Hit(c, t, ray.at(t));
        });
        return best[0];
    }

    /** Gọi visitor cho mọi tờ giấy mà đoạn from–to xuyên qua. */
    public void allBetween(Vec3 from, Vec3 to, Consumer<SheetCollider> visitor) {
        Ray ray = new Ray(from, to.sub(from));
        tree.raycast(ray, 1, c -> {
            if (c.raycast(ray) <= 1) visitor.accept(c);
        });
    }

    /** Độ cao mặt đứng được gần nhất phía dưới điểm from. */
    public double groundBelow(Vec3 from) {
        if (from.z() <= 0) return 0;
        Hit hit = raycast(new Ray(from, new Vec3(0, 0, -1)), from.z(),
                c -> c.solid() && Math.abs(c.normal().z()) >= WALKABLE_NORMAL);
        return hit == null ? 0 : Math.max(0, hit.point.z());
    }
}

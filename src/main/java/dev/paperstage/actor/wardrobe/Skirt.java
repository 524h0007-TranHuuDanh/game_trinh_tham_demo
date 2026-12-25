package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Cloth;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;


/** Chân váy chữ A bằng vải mô phỏng. */
final class Skirt {
    /** Váy nằm ngoài mặt áo ít nhất chừng này (cm). */
    private static final double COVER = 0.15;

    private Skirt() { }

    /** Chân váy chữ A tới gối, ghim ở eo, theo đùi khi ngồi. */
    static Cloth cut(Figure body, JsonView shape) {
        double[] width = shape.numbers("width"), depth = shape.numbers("depth"), back = shape.numbers("back");
        double waist = shape.number("top", 104.8), bottom = shape.number("hem", 54), pleats = shape.number("pleat", 0.035);
        int[] held = {Bones.HIPS, Bones.SPINE, Bones.THIGH, Bones.THIGH + Bones.SIDE};
        double[] pinned = {1, 0.75, 0.35};
        int folds = (int) shape.number("folds", 8), columns = Math.max(28, folds * 4);
        return new Cloth(new Cloth.Pattern(10, columns, true, held, (i, j) -> {
            double t = i / 9.0, a = (double) j / columns * 2 * Math.PI, pleat = 1 + pleats * t * Math.sin(a * folds);
            return outside(body, new Vec3(Math.sin(a) * Smooth.curve(width, t) * pleat, Smooth.lerp(waist, bottom, t),
                    Math.cos(a) * Smooth.curve(depth, t) * pleat - Smooth.curve(back, t)));
        }, i -> i < pinned.length ? pinned[i] : 0, t -> Smooth.lerp(0.03, 0.006, Math.pow(t, 0.6)), 0.34, 0.9, 0.35, 3,
                t -> Smooth.lerp(1, 6.5, t)), body.skinning);
    }

    /** Chỗ nào người to hơn số đo váy thì vải nới ra cho vừa trùm lớp áo, giữ nguyên độ cao. */
    static Vec3 outside(Figure body, Vec3 p) {
        for (int i = 0; i < 4; i++) {
            double gap = body.skin(p.x(), p.y(), p.z()) - body.ease - COVER, reach = Math.hypot(p.x(), p.z());
            if (gap >= 0 || reach < 1) break;
            p = new Vec3(p.x() * (1 - gap / reach), p.y(), p.z() * (1 - gap / reach));
        }
        return p;
    }
}

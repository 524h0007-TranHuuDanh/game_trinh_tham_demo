package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Cloth;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.List;

/** Áo dài: cổ đứng và hai tà trước, sau bằng vải mô phỏng, xẻ từ eo nên bay được theo gió. */
final class AoDai {
    private AoDai() { }

    static void dress(List<Garment> out, Figure body, JsonView spec) {
        out.add(panel(body, spec, 0, "front"));
        out.add(panel(body, spec, Math.PI, "back"));
        double[] neck = spec.numbers("collar"); // {độ cao, lùi ra sau, bán kính, bề cao}
        out.add(Garment.of(Material.AO_DAI, body.bind(Trim.band(body::skin, new Vec3(0, neck[0], neck[1]),
                new Vec3(0, 1, 0.16).normalized(), neck[2], neck[3], 0.35, 0, 2 * Math.PI), 4)));
    }

    private static Garment panel(Figure body, JsonView spec, double centre, String side) {
        JsonView shape = spec.child(side);
        double[] width = shape.numbers("width"), depth = shape.numbers("depth"), back = shape.numbers("back");
        double waist = spec.number("waist", 108), hem = shape.number("hem", 36), arc = spec.number("arc", 1.4);
        int rows = 15, columns = 13;
        double[] pinned = {1, 1, 0.55};
        Cloth cloth = new Cloth(new Cloth.Pattern(rows, columns, false, new int[]{Bones.HIPS, Bones.SPINE}, (i, j) -> {
            double t = i / (rows - 1.0), a = centre + (j / (columns - 1.0) - 0.5) * 2 * arc;
            // gấu tà lượn tròn ở hai góc
            double edge = Math.pow(Math.abs(j / (columns - 1.0) - 0.5) * 2, 4) * t * 2.5;
            return Skirt.outside(body, new Vec3(Math.sin(a) * Smooth.curve(width, t), Smooth.lerp(waist, hem, t) + edge,
                    Math.cos(a) * Smooth.curve(depth, t) - Smooth.curve(back, t)));
        }, i -> i < pinned.length ? pinned[i] : 0, t -> Smooth.lerp(0.004, 0.00006, Math.sqrt(t)), 0.4, 1.5, 1.1,
                spec.number("damping", 2.4), t -> Smooth.lerp(0.2, 30, Math.pow(t, 5))), body.skinning);
        return new Garment(Material.AO_DAI, cloth.mesh(), cloth);
    }
}

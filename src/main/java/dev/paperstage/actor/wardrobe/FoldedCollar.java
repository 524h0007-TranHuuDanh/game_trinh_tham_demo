package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

/**
 * Cổ áo dựng rồi lật: chân cổ đứng ôm cổ, gập ở đường sống rồi lá cổ rủ ra ngoài. Sơ mi và măng tô dùng chung.
 * Hồ sơ là các đường số đo (cm), mỗi đường đi từ đầu lá phía trước tới giữa gáy, bao nhiêu mốc cũng được:
 * open: góc hở phía trước (rad), radius: đường sống cách trục cổ, height: độ cao đường sống, drop: lá rủ xuống,
 * flare: lá xoè ra khỏi cổ, spread: đầu lá kéo sang ngang, stand: chân cổ cao bao nhiêu, lift: lá nhấc khỏi mặt áo.
 */
final class FoldedCollar {
    private static final int ROWS = 13, COLUMNS = 73;
    /** Phần lưới dành cho chân cổ, và độ dày chỗ gập (cm). */
    private static final double STAND = 0.25, ROLL = 0.35;

    private final double open, stand, lift;
    private final double[] radius, height, drop, flare, spread;

    FoldedCollar(JsonView spec) {
        open = spec.number("open", 0.2);
        stand = spec.number("stand", 3);
        lift = spec.number("lift", 0.4);
        radius = spec.numbers("radius");
        height = spec.numbers("height");
        drop = spec.numbers("drop");
        flare = spec.numbers("flare");
        spread = spec.numbers("spread");
    }

    /** under: mặt áo mà lá cổ nằm lên. */
    Mesh over(Field under) {
        return GridSurface.build(ROWS, COLUMNS, false, (u, v) -> {
            double t = 1 - Math.abs(2 * v - 1), side = v < 0.5 ? 1 : -1;
            double a = Smooth.lerp(open, Math.PI, t), r = Smooth.curve(radius, t);
            Vec3 outward = new Vec3(side * Math.sin(a), 0, Math.cos(a));
            Vec3 ridge = clear(under, new Vec3(0, Smooth.curve(height, t), 0).add(outward, r), lift);
            if (u < STAND) return ridge.add(new Vec3(0, -stand * (1 - u / STAND), 0));
            double s = (u - STAND) / (1 - STAND);
            Vec3 leaf = ridge.add(outward, ROLL * Math.sqrt(Math.min(1, s * 5)) + Smooth.curve(flare, t) * s)
                    .add(new Vec3(side * Smooth.curve(spread, t) * s, -Smooth.curve(drop, t) * s, 0));
            return clear(under, leaf, lift + ROLL * Math.min(1, s * 5));
        });
    }

    /** Điểm nào lún vào áo thì đẩy ra cách mặt áo gap cm; điểm đã ở ngoài giữ nguyên. */
    private static Vec3 clear(Field under, Vec3 p, double gap) {
        Field f = (x, y, z) -> under.at(x, y, z) - gap;
        for (int i = 0; i < 6; i++) {
            double depth = f.at(p.x(), p.y(), p.z());
            if (depth >= 0) return p;
            p = p.add(SurfaceNets.gradient(f, p, 0.2), -depth);
        }
        return p;
    }
}

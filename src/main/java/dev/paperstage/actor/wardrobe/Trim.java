package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

/** Phụ kiện khối nhỏ bám trên mặt một trường: đai vòng, dải phẳng và cúc. Lift tính bằng cm trên mặt đó. */
final class Trim {
    private Trim() { }

    /** Kéo điểm về mặt trường rồi nhấc lên lift cm. */
    static Vec3 project(Field surface, Vec3 p, double lift) {
        Field f = (x, y, z) -> surface.at(x, y, z) - lift;
        for (int i = 0; i < 6; i++) p = p.add(SurfaceNets.gradient(f, p, 0.2), -f.at(p.x(), p.y(), p.z()));
        return p;
    }

    /** Đai quấn quanh trục (cổ tay, bắp tay, cổ chân, mu giày) trong cung góc from..to. */
    static Mesh band(Field surface, Vec3 centre, Vec3 axis, double radius, double half, double lift, double from, double to) {
        Vec3 up = Math.abs(axis.y()) > 0.9 ? new Vec3(0, 0, 1) : new Vec3(0, 1, 0);
        Vec3 side = cross(axis, up), top = cross(side, axis);
        return GridSurface.build(4, 37, false, (u, v) -> {
            double a = Smooth.lerp(from, to, v);
            Vec3 p = centre.add(axis, Smooth.lerp(-half, half, u)).add(side, Math.sin(a) * radius).add(top, Math.cos(a) * radius);
            return project(surface, p, lift + 0.2 * Math.sin(u * Math.PI));
        });
    }

    /** Dải phẳng đi qua các mốc (x, y, z) đặt sát mặt, nửa bề rộng đầu và cuối; facing là hướng nhìn vào dải. edge là độ nhấc ở mép dải: nhỏ hơn lift thì mép ép xuống, nhìn nghiêng không hở. */
    static Mesh strip(Field surface, Vec3 from, Vec3 to, Vec3 facing, double halfFrom, double halfTo, double lift, double edge, double tip) {
        Vec3 across = cross(to.sub(from), facing), along = to.sub(from);
        Vec3 back = new Vec3(0, 0, 0).add(along, -tip / Math.sqrt(along.dot(along)));
        return GridSurface.build(14, 9, false, (u, v) -> {
            double side = v * 2 - 1, half = Smooth.lerp(halfFrom, halfTo, u);
            Vec3 p = from.lerp(to, u).add(across, side * half).add(back, u > 0.99 ? Math.abs(side) : 0);
            double rim = Math.max(Math.pow(Math.abs(side), 8), Math.pow(Math.abs(2 * u - 1), 40));
            return project(surface, p, Smooth.lerp(lift, edge, rim));
        });
    }

    static Mesh button(Field surface, Vec3 at, double radius, double lift) {
        Vec3 centre = project(surface, at, 0);
        Vec3 normal = SurfaceNets.gradient(surface, centre, 0.2);
        Vec3 right = cross(new Vec3(0, 1, 0), normal), up = cross(normal, right);
        return GridSurface.build(4, 17, false, (u, v) -> {
            double a = v * 2 * Math.PI;
            return centre.add(right, Math.cos(a) * radius * u).add(up, Math.sin(a) * radius * u)
                    .add(normal, lift + 0.4 * (1 - u * u));
        });
    }

    private static Vec3 cross(Vec3 a, Vec3 b) {
        Vec3 c = new Vec3(a.y() * b.z() - a.z() * b.y(), a.z() * b.x() - a.x() * b.z(), a.x() * b.y() - a.y() * b.x());
        double length = Math.sqrt(c.dot(c));
        return new Vec3(c.x() / length, c.y() / length, c.z() / length);
    }
}

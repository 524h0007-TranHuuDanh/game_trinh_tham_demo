package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.List;

/** Phụ kiện khối gắn thêm lên áo: đai, cà vạt, bo tay, cúc ngực, cổ tất. */
final class Accessories {
    private final Figure body;
    private final JsonView wear;
    private final double sleeveLength;

    Accessories(Figure body, JsonView wear) {
        this.body = body;
        this.wear = wear;
        sleeveLength = wear.number("sleeve", 13.5);
    }

    /** Cà vạt thắt lỏng: nút nổi và thân dải đầu nhọn nằm trên ngực áo sơ mi. */
    void necktie(List<Garment> out, Field loose) {
        Field surface = (x, y, z) -> loose.at(x, y, z) - body.ease;
        Vec3 front = new Vec3(0, 0, 1);
        out.add(Garment.of(Material.TIE, body.bind(Trim.strip(surface, new Vec3(0.3, 135, 9), new Vec3(0.5, 109, 9), front, 1.0, 2.1, 0.55, 0.08, 2.4), 4)));
        out.add(Garment.of(Material.TIE, body.bind(Trim.strip(surface, new Vec3(0.1, 137.6, 8), new Vec3(0.3, 134.4, 8), front, 1.7, 1.0, 1.15, 0.08, 0), 4)));
    }

    /** Bo cổ tay áo sơ mi. */
    void cuffs(List<Garment> out, Field loose) {
        Field surface = (x, y, z) -> loose.at(x, y, z) - body.ease;
        for (int s = -1; s <= 1; s += 2) {
            Vec3 elbow = body.joints[Bones.FOREARM + Bones.side(s)], hand = body.joints[Bones.HAND + Bones.side(s)];
            Vec3 at = elbow.add(hand.sub(elbow), 0.89);
            out.add(Garment.of(Material.BELT, body.bind(Trim.band(surface, at, Bones.armDirection(s), 6, 1.9, 0.3, 0, 2 * Math.PI), 4)));
            out.add(Garment.of(Material.BUTTON, body.bind(Trim.button(surface, at.add(new Vec3(s * 1.5, 0, 4)), 0.55, 0.6), 4)));
        }
    }

    /** Tay áo kéo lên: gấu lật thành một nếp dày, hơi xéo, không cài cúc. */
    void rolledCuffs(List<Garment> out, Field loose, Sleeves sleeves) {
        Field surface = (x, y, z) -> loose.at(x, y, z) - body.ease;
        for (int s = -1; s <= 1; s += 2) {
            Vec3 axis = Bones.armDirection(s), at = body.joints[Bones.UPPER_ARM + Bones.side(s)].add(axis, sleeves.end(s) - sleeves.band() + 0.3);
            Vec3 tilted = axis.add(new Vec3(0, 0, 0.08 * s)).normalized();
            out.add(Garment.of(Material.BELT, body.bind(Trim.band(surface, at, tilted, 5.4, sleeves.band(), 0.75, 0, 2 * Math.PI), 4)));
        }
    }

    /** Chi tiết váy y tá: cúc ngực, bo tay áo có cúc và cổ tất lộn. */
    void trimDress(List<Garment> out, Field loose) {
        Field dress = (x, y, z) -> loose.at(x, y, z) - body.ease;
        for (double y : wear.has("chestButtons") ? wear.numbers("chestButtons") : new double[0]) {
            out.add(Garment.of(Material.BUTTON, body.bind(Trim.button(dress, new Vec3(0, y, 9), 0.95, 0.45), 4)));
        }
        for (int s = -1; s <= 1; s += 2) {
            Vec3 a = body.joints[Bones.UPPER_ARM + Bones.side(s)];
            if (wear.has("sleeveBand")) {
                Vec3 at = a.add(Bones.armDirection(s), sleeveLength - 1.4);
                out.add(Garment.of(Material.BELT, body.bind(Trim.band(dress, at, Bones.armDirection(s), 4.6, wear.number("sleeveBand", 1.2), 0.45, 0, 2 * Math.PI), 4)));
                out.add(Garment.of(Material.BUTTON, body.bind(Trim.button(dress, at.add(new Vec3(s * 3, 0, 4)), 0.6, 0.8), 4)));
            }
            if (wear.has("sock")) {
                Vec3 ankle = body.joints[Bones.FOOT + Bones.side(s)];
                Vec3 at = new Vec3(ankle.x(), ankle.y() + wear.number("sock", 7), ankle.z() - 0.4);
                out.add(Garment.of(Material.BELT, body.bind(Trim.band(body::skin, at, new Vec3(0, 1, 0), 3.4, 0.9, 0.3, 0, 2 * Math.PI), 4)));
            }
        }
    }

    Garment belt(Field loose) {
        double top = wear.has("skirt") ? wear.child("skirt").number("top", 104.8) : 104.8; // thắt lưng ôm đúng cạp váy
        Mesh belt = GridSurface.build(4, 49, true, (u, v) -> body.onShirt(loose,
                new Vec3(Math.sin(v * 2 * Math.PI) * 11, Smooth.lerp(top + 1.6, top - 1.4, u), Math.cos(v * 2 * Math.PI) * 9), 0.55));
        return Garment.of(Material.BELT, body.skinning.weigh(belt, new int[]{Bones.HIPS, Bones.SPINE, Bones.CHEST}, 6));
    }
}

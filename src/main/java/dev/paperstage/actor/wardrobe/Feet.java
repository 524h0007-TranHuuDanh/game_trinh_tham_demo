package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.mesh.BlobField;
import dev.paperstage.actor.mesh.BlobField.Blob;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;

/** Hai bàn chân trần (wear.barefoot): gót, mắt cá, mu chân dốc, vòm lõm phía trong và năm ngón rời; lưới mịn hơn da thân. */
final class Feet {
    /** Bàn chân nối vào ống chân ở độ cao này so với đế; dưới đó do lưới này vẽ, trên đó là da thân. */
    static final double JOIN = 13.5;
    private static final double SOLE = 8.8;
    /** Từng ngón từ cái tới út: [ra ngoài, cao, trước] ở gốc, ở khớp giữa, ở đầu ngón; rồi ba bán kính. */
    private static final double[][] TOES = {
            {-2.2, 1.75, 8, -2.15, 1.6, 10.5, -1.95, 1.25, 12.6, 1.42, 1.27, 1.12}, {-0.12, 1.65, 8.7, 0.02, 1.8, 11.2, 0.1, 1.02, 13.1, 0.86, 0.78, 0.74},
            {1.32, 1.5, 8.3, 1.52, 1.65, 10.6, 1.66, 0.95, 12.3, 0.8, 0.73, 0.69}, {2.62, 1.35, 7.5, 2.92, 1.45, 9.6, 3.12, 0.86, 11.2, 0.76, 0.7, 0.65},
            {3.75, 1.2, 6.4, 4.12, 1.25, 8.2, 4.34, 0.78, 9.6, 0.74, 0.67, 0.61}};
    private static final double CELL = 0.28;

    private final Figure body;
    private final double size;

    Feet(Figure body, JsonView wear) {
        this.body = body;
        size = wear.number("footSize", 1);
    }

    Garment garment() {
        double floor = body.joints[Bones.FOOT].y() - SOLE;
        BlobField[] soles = {new BlobField(foot(-1)), new BlobField(foot(1))};
        BlobField[][] toes = {toes(-1), toes(1)};
        Field skin = (x, y, z) -> {
            int side = x < 0 ? 0 : 1;
            double d = 1e9;
            for (BlobField toe : toes[side]) d = Field.blend(d, toe.at(x, y, z), 0.12); // kẽ ngón sắc, ngón nào ra ngón đó
            double foot = Field.blend(soles[side].at(x, y, z), d, 0.8 * size);
            // đệm thịt dưới gót, ức bàn chân và đầu ngón bè nhẹ trên sàn, mép bo chứ không cắt phẳng
            return Math.max(-Field.blend(-Field.blend(body.skin(x, y, z), foot, 1.2), -(floor - y), 0.9), y - floor - JOIN - 0.6);
        };
        Mesh mesh = SurfaceNets.build(skin, new Vec3(-18, floor - 1, -9), new Vec3(18, floor + JOIN + 1.4, 16 * Math.max(1, size)), CELL);
        mesh.uv = new float[mesh.vertices() * 2];
        for (int i = 0; i < mesh.vertices(); i++) {
            mesh.uv[i * 2] = (float) nail(mesh.positions[i * 3], mesh.positions[i * 3 + 1], mesh.positions[i * 3 + 2]);
            mesh.uv[i * 2 + 1] = 9;
        }
        // không cắt phần nằm trong ống quần: duỗi bàn chân là mép cắt lộ ra ở gấu
        return Garment.fineSkin(body.bind(mesh, 4));
    }

    private List<Blob> foot(int s) {
        List<Blob> out = new ArrayList<>(List.of(
                blob(s, 0, 2.6, -2.5, 0, 2.4, 1, 2.6, 2.3, 2.5), // gót
                blob(s, 0, 8.4, -0.3, 0.1, 3.3, 5.6, 2.75, 1.9, 3), // cổ chân xuống mu
                blob(s, -0.6, 3.1, 4, -1.6, 1.75, 8.8, 1.9, 1.65, 2), // xương bàn ngón cái, dưới là vòm lõm
                blob(s, 1.5, 1.9, 0, 2.4, 1.35, 7.4, 1.7, 1.3, 2), // cạnh ngoài
                blob(s, 0.4, 2.7, 4, 0.7, 1.5, 8.6, 1.9, 1.4, 2),
                blob(s, -2.3, 9, 0, -2.3, 9, -0.2, 0.95, 0.95, 1.6), blob(s, 2.3, 8.2, -0.8, 2.3, 8.2, -1, 0.95, 0.95, 1.6))); // mắt cá
        return out;
    }

    private BlobField[] toes(int s) {
        BlobField[] out = new BlobField[TOES.length];
        for (int i = 0; i < out.length; i++) {
            double[] t = TOES[i];
            out[i] = new BlobField(List.of(blob(s, t[0], t[1], t[2], t[3], t[4], t[5], t[9], t[10], 0.3), blob(s, t[3], t[4], t[5], t[6], t[7], t[8], t[10] * 0.96, t[11], 0.3)));
        }
        return out;
    }

    /** Khoảng cách tới mép móng chân gần nhất (cm), âm là trong móng. */
    private double nail(double x, double y, double z) {
        int s = x < 0 ? -1 : 1;
        Vec3 ankle = body.joints[Bones.FOOT + Bones.side(s)];
        double px = (x - ankle.x()) * s / size, py = (y - ankle.y() + SOLE), pz = (z - ankle.z()) / size, best = 9;
        for (double[] t : TOES) {
            double r = t[11], round = r * 0.4, a = Math.abs(pz - t[8] - 0.1 * r) - r * 0.78 + round, b = Math.abs(px - t[6]) - r * 0.72 + round;
            double box = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round;
            best = Math.min(best, Math.max(box, t[7] + r * 0.25 - py));
        }
        return best * size;
    }

    private Blob blob(int s, double x, double y, double z, double x2, double y2, double z2, double r, double r2, double k) {
        Vec3 ankle = body.joints[Bones.FOOT + Bones.side(s)];
        return new Blob(ankle.add(new Vec3(s * x * size, y - SOLE, z * size)), ankle.add(new Vec3(s * x2 * size, y2 - SOLE, z2 * size)), r * size, r2 * size, k);
    }
}

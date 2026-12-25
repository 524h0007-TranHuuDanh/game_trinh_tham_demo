package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Cloth;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.actor.mesh.BlobField;
import dev.paperstage.actor.mesh.BlobField.Blob;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;

/**
 * Áo măng tô mở trước: thân và tay liền bộ xương, ve áo nổi, cổ bẻ lớn và tà dài bằng vải mô phỏng.
 * Hồ sơ: wear.trench { ease: phồng hơn thân (cm), sleeve: dài tay từ vai, waist: eo, hem: gấu,
 * open: [nửa khe hở ở eo, ở ngực], lapel: bề rộng ve, lapelTop: đầu ve, lapelLow: chân ve, collar: lá cổ (xem FoldedCollar),
 * buttons: cúc đôi, từng cặp số [cách mép khe, độ cao], gap: góc hở của tà (rad), width, depth, back: dáng tà từ eo xuống gấu }.
 */
final class TrenchCoat {
    /** Phần bề ngang lưới ve dành cho mép cuộn. */
    private static final double LAPEL_ROLL = 0.2;

    private final Figure body;
    private final JsonView spec;
    private final double ease, sleeveLength, sleeveFull, waist, hem, openLow, openHigh, lapelWidth;

    /** Cúc đôi: [cách mép khe, độ cao]. */
    private final double[][] buttons;

    TrenchCoat(Figure body, JsonView spec) {
        this.body = body;
        this.spec = spec;
        ease = spec.number("ease", 1.9);
        sleeveLength = spec.number("sleeve", 54);
        sleeveFull = spec.number("arm", 1);
        waist = spec.number("waist", 102);
        hem = spec.number("hem", 52);
        double[] open = spec.numbers("open");
        openLow = open.length > 1 ? open[0] : 6;
        openHigh = open.length > 1 ? open[1] : 7.5;
        lapelWidth = spec.number("lapel", 5);
        double[] at = spec.numbers("buttons");
        buttons = new double[at.length / 2][];
        for (int i = 0; i < buttons.length; i++) buttons[i] = new double[]{at[2 * i], at[2 * i + 1]};
    }

    /** Thân và tay áo: âm là bên trong. Phần sơ mi nằm trong đó thì khỏi vẽ, nên không đâm xuyên khi cử động. */
    private Field shell(Field loose) {
        return (x, y, z) -> {
            double shell = Math.max(loose.at(x, y, z) - ease, y - body.neckline(x, z));
            // gấu chỉ cắt thân: tay áo buông xuống thấp hơn eo, phải dài tới đúng cổ tay
            shell = Math.max(shell, Math.abs(x) > 17 ? body.along(x, y) - sleeveLength : waist - 1.2 - y);
            return Math.max(shell, Math.min(opening(y) - Math.abs(x), z)); // khe hở phía trước
        };
    }

    private Field loose() {
        List<Blob> sleeves = new ArrayList<>();
        for (int s = -1; s <= 1; s += 2) {
            Vec3 a = body.joints[Bones.UPPER_ARM + Bones.side(s)], elbow = body.joints[Bones.FOREARM + Bones.side(s)];
            sleeves.add(new Blob(a.add(Bones.armDirection(s), 0.3), elbow, 4.3 * sleeveFull, 3.7 * sleeveFull, 4));
            sleeves.add(new Blob(elbow, elbow.lerp(body.joints[Bones.HAND + Bones.side(s)], 0.95), 3.7 * sleeveFull, 3.3 * sleeveFull, 2));
        }
        BlobField sleeve = new BlobField(sleeves);
        return (x, y, z) -> Field.blend(body.trunk(x, y, z), body.sleeve(sleeve.at(x, y, z), x, y, z, 0.3), 2.6);
    }

    /** Bỏ phần lưới bên dưới nằm lọt trong áo. */
    Mesh uncovered(Mesh under) {
        Field coat = shell(loose());
        boolean[] hidden = new boolean[under.vertices()];
        for (int i = 0; i < hidden.length; i++) {
            double x = under.positions[i * 3], y = under.positions[i * 3 + 1], z = under.positions[i * 3 + 2];
            hidden[i] = coat.at(x, y, z) < -0.3;
        }
        return under.without(hidden).compact();
    }

    List<Garment> garments() {
        Field loose = loose(), coat = shell(loose);
        List<Garment> out = new ArrayList<>();
        out.add(Garment.of(Material.COAT, body.bind(SurfaceNets.build(coat, new Vec3(-54, Math.min(waist - 5, 70), -17), new Vec3(54, 150, 18), 0.95), 4)));
        for (int s = -1; s <= 1; s += 2) out.add(lapel(loose, s));
        if (spec.has("collar")) out.add(part(Material.COAT_COLLAR, new FoldedCollar(spec.child("collar")).over((x, y, z) -> loose.at(x, y, z) - ease)));
        details(out, loose);
        Cloth tail = tail();
        out.add(new Garment(Material.COAT_TAIL, tail.mesh(), tail));
        return out;
    }

    /** Nửa bề rộng khe áo mở theo độ cao. */
    private double opening(double y) {
        return Smooth.lerp(openLow, openHigh, Smooth.ease((y - waist) / 30));
    }

    /** Ve áo: dải vải lật ra dọc mép khe, rộng dần lên ngực; mép trên chếch lên thành mũi ve dưới lá cổ.
     * Mép trong cuộn xuống sát sơ mi nên nhìn nghiêng không hở khe, chân ve nằm bẹp vào thân áo. */
    private Garment lapel(Field loose, int s) {
        double top = spec.number("lapelTop", 134), bottom = spec.number("lapelLow", waist + 9);
        return Garment.of(Material.LAPEL, body.bind(GridSurface.build(17, 11, false, (u, v) -> {
            double y = Smooth.lerp(top + 1.8 * v, bottom, u);
            double wide = lapelWidth * Math.pow(1 - u, 0.8) + 0.1;
            double roll = Math.min(1, v / LAPEL_ROLL), flat = Math.max(0, v - LAPEL_ROLL) / (1 - LAPEL_ROLL);
            double x = s * (opening(y) - 0.4 + flat * wide);
            double above = 0.12 + (0.33 + 0.35 * Math.sin(flat * Math.PI)) * Smooth.ease((1 - u) * 4);
            return body.onShirt(loose, new Vec3(x, y, 9), Smooth.lerp(0.05, ease - body.ease + above, Math.sqrt(roll)));
        }), 4));
    }

    /** Cầu vai, đai cổ tay, cúc đôi và đai lưng. */
    private void details(List<Garment> out, Field loose) {
        Field surface = (x, y, z) -> loose.at(x, y, z) - ease;
        Vec3 sky = new Vec3(0, 1, 0), front = new Vec3(0, 0, 1);
        for (int s = -1; s <= 1; s += 2) {
            out.add(part(Material.STRAP, Trim.strip(surface, new Vec3(s * 12.3, 140.4, -1.1), new Vec3(s * 17, 136.5, -0.8), sky, 1.5, 1.3, 0.55, 0.55, 0)));
            out.add(part(Material.BUTTON, Trim.button(surface, new Vec3(s * 14.3, 139, -1), 0.7, 0.8)));
            Vec3 elbow = body.joints[Bones.FOREARM + Bones.side(s)], hand = body.joints[Bones.HAND + Bones.side(s)];
            Vec3 along = hand.sub(elbow), axis = Bones.armDirection(s);
            Vec3 cuff = elbow.add(along, 0.74);
            out.add(part(Material.STRAP, Trim.band(surface, cuff, axis, 5.2 * sleeveFull, 1.2, 0.45, 0, 2 * Math.PI)));
            out.add(part(Material.BUTTON, Trim.button(surface, cuff.add(new Vec3(s * 2, 0, 5)), 0.75, 0.75)));
            for (double[] at : buttons) {
                out.add(part(Material.BUTTON, Trim.button(surface, new Vec3(s * (opening(at[1]) + at[0]), at[1], 9), 1.0, 0.25)));
            }
            out.add(part(Material.BUTTON, Trim.button(surface, new Vec3(s * 7, 105, -10), 0.95, 0.75)));
        }
        out.add(part(Material.STRAP, Trim.strip(surface, new Vec3(-9.5, 105, -9), new Vec3(9.5, 105, -9), front, 1.7, 1.7, 0.35, 0.35, 0)));
    }

    private Garment part(Material material, Mesh mesh) { return Garment.of(material, body.bind(mesh, 4)); }

    private Cloth tail() {
        double[] width = spec.numbers("width"), depth = spec.numbers("depth"), back = spec.numbers("back");
        double gap = spec.number("gap", 0.5);
        int rows = 11, columns = 27;
        int[] held = {Bones.HIPS, Bones.SPINE, Bones.THIGH, Bones.THIGH + Bones.SIDE};
        double[] pinned = {1, 0.8, 0.35};
        return new Cloth(new Cloth.Pattern(rows, columns, false, held, (i, j) -> {
            double t = i / (rows - 1.0), a = Smooth.lerp(gap, 2 * Math.PI - gap, j / (columns - 1.0));
            return new Vec3(Math.sin(a) * Smooth.curve(width, t), Smooth.lerp(waist, hem, t),
                    Math.cos(a) * Smooth.curve(depth, t) - Smooth.curve(back, t));
        }, i -> i < pinned.length ? pinned[i] : 0, t -> Smooth.lerp(0.035, 0.01, Math.pow(t, 0.6)), 0.5, 0.9, 0.35, 3,
                t -> Smooth.lerp(1, 6, t)), body.skinning);
    }
}

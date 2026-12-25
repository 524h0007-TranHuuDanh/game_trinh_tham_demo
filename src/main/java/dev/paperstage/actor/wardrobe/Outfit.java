package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Cloth;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.actor.body.Rig;
import dev.paperstage.actor.mesh.BlobField;
import dev.paperstage.actor.mesh.BlobField.Blob;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.HeadLibrary;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;

/**
 * Bộ may duy nhất cho mọi nhân vật: mặc gì là do mục wear của hồ sơ. longSleeves chọn tay dài hay ngắn,
 * trousers là quần (thêm jeans là quần jean ống rộng), skirt là váy, trench là măng tô, shirtTail là vạt áo bỏ ngoài quần, sleeveRoll là tay áo xắn, barefoot là chân trần; phụ kiện bật bằng necktie, cuffs, belt, chestButtons,
 * sleeveBand, sock. Thêm một người mới chỉ cần hồ sơ, không cần viết mã.
 */
public final class Outfit {
    /** Tay áo sơ mi rộng hơn cánh tay chừng này (cm), chưa kể độ phồng chung. */
    private static final double SLEEVE_ROOM = 0.1;

    private Outfit() { }

    /** sheet: cả hồ sơ; số đo người ở mục body, số đo quần áo ở mục wear. */
    public static List<Garment> dress(Rig rig, JsonView sheet, HeadLibrary heads) {
        JsonView wear = sheet.child("wear");
        Figure body = new Figure(rig, sheet.child("body"), wear);
        // Nhân vật có tranh đầu thì đầu do trình duyệt vẽ từ tranh, không dùng khối đầu, cổ, vai của lưới.
        UpperBody upper = sheet.child("body").has("upper") && !sheet.has("headTurn")
                ? new UpperBody(body, sheet, heads) : null;
        if (wear.flag("bare", false)) return bare(body, wear, upper);
        boolean longSleeves = wear.flag("longSleeves", false), pants = wear.flag("trousers", false);
        Sleeves sleeves = Sleeves.of(wear);
        ShirtTail tail = wear.has("shirtTail") ? new ShirtTail(wear.child("shirtTail"), body.ease) : null;
        Field loose = loose(body, wear, sleeves, tail, longSleeves);
        double side = longSleeves ? 17 : 12;
        Field shirt = (x, y, z) -> Math.max(Math.max(loose.at(x, y, z) - body.ease, y - body.neckline(x, z)),
                // càng xuống thấp tay càng xa thân, nên ranh giới giữa tay và vạt áo mở rộng dần
                Math.abs(x) > side + (tail == null ? 0 : Math.clamp((118 - y) * 0.5, 0.0, 12.0)) ? body.along(x, y) - sleeves.inner(x)
                        : (tail == null ? body.shirtHem : tail.hem(x, z)) - y);

        Legs legs = new Legs(body, wear);
        Field trousers = pants ? legs.trousers() : null;
        JsonView skirtSheet = wear.has("skirt") ? wear.child("skirt") : null;
        double liningHem = skirtSheet == null ? 0 : skirtSheet.number("lining", 0), skirtTop = skirtSheet == null ? 0 : skirtSheet.number("top", 104.8);
        Field lining = liningHem > 0 ? legs.lining(liningHem, skirtTop) : null;
        List<Garment> out = new ArrayList<>();
        Field covered = covered(shirt, trousers, skirtSheet != null, legs.hidesAbove());
        // da nằm trong lớp lót thì khỏi vẽ, chừa một đoạn trên gấu để không hở mép
        Field under = lining == null ? covered : (x, y, z) -> Math.min(covered.at(x, y, z), y > liningHem + 3 ? lining.at(x, y, z) : 99);
        out.add(legs.skinPart(under, upper));
        if (legs.barefoot) out.add(new Feet(body, wear).garment());
        if (upper != null) {
            upper.tuckUnder((x, y, z) -> loose.at(x, y, z) - body.ease, longSleeves && !sleeves.rolled() ? 99 : sleeves.length());
            out.add(upper.garment(covered));
        }
        if (lining != null) out.add(legs.lining(lining, liningHem, skirtTop));
        if (pants) out.add(legs.trousers(trousers, tail == null ? (x, y, z) -> 1 : shirt));

        TrenchCoat coat = wear.has("trench") ? new TrenchCoat(body, wear.child("trench")) : null;
        Mesh top = body.bind(longSleeves
                ? SurfaceNets.build(shirt, new Vec3(-60, Math.min(body.shirtHem - 3, 62), -15), new Vec3(60, 150, 18), 0.95)
                : SurfaceNets.build(shirt, new Vec3(-36, tail == null ? 99 : tail.lowest() - 3, -14), new Vec3(36, 143, 15), 0.95), 4);
        out.add(Garment.of(Material.SHIRT, coat == null ? top : coat.uncovered(top)));

        Hands hands = new Hands(body);
        for (int s = -1; s <= 1; s += 2) out.add(Garment.fineSkin(hands.hand(s)));
        if (wear.has("shirtCollar")) {
            Mesh collar = new FoldedCollar(wear.child("shirtCollar")).over((x, y, z) -> loose.at(x, y, z) - body.ease);
            out.add(Garment.of(Material.SHIRT_COLLAR, body.bind(collar, 4)));
        } else if (wear.flag("collar", true)) {
            out.add(Garment.of(Material.COLLAR, body.bind(body.collar(loose, wear.number("collarLift", 0.35), wear.number("collarPoint", 2.8)), 4)));
        }
        Accessories extra = new Accessories(body, wear);
        if (wear.flag("necktie", false)) extra.necktie(out, loose);
        if (sleeves.rolled()) extra.rolledCuffs(out, loose, sleeves);
        else if (wear.flag("cuffs", false)) extra.cuffs(out, loose);
        if (wear.flag("belt", false)) out.add(extra.belt(loose));
        extra.trimDress(out, loose);
        if (wear.has("skirt")) {
            Cloth skirt = Skirt.cut(body, wear.child("skirt"));
            out.add(new Garment(Material.SKIRT, skirt.mesh(), skirt));
        }
        if (wear.has("aoDai")) AoDai.dress(out, body, wear.child("aoDai"));
        if (coat != null) out.addAll(coat.garments());
        return List.copyOf(out);
    }

    /** wear.bare: người mẫu trần (ma-nơ-canh), chỉ có da liền khối và hai bàn tay. */
    private static List<Garment> bare(Figure body, JsonView wear, UpperBody upper) {
        Hands hands = new Hands(body);
        Field open = (x, y, z) -> 1;
        List<Garment> out = new ArrayList<>(List.of(new Legs(body, wear).skinPart(open, upper), new Feet(body, wear).garment(), Garment.fineSkin(hands.hand(-1)), Garment.fineSkin(hands.hand(1))));
        if (upper != null) out.add(upper.garment(open));
        return List.copyOf(out);
    }

    /** Thân trên liền tay áo, chưa phồng và chưa cắt cổ, gấu. */
    private static Field loose(Figure body, JsonView wear, Sleeves cut, ShirtTail tail, boolean longSleeves) {
        List<Blob> sleeves = new ArrayList<>();
        for (int s = -1; s <= 1; s += 2) {
            Vec3 a = body.joints[Bones.UPPER_ARM + Bones.side(s)], elbow = body.joints[Bones.FOREARM + Bones.side(s)];
            if (longSleeves) {
                sleeves.add(new Blob(a.add(Bones.armDirection(s), 0.3), elbow, 4.4, 3.8, 4));
                sleeves.add(new Blob(elbow, elbow.lerp(body.joints[Bones.HAND + Bones.side(s)], 0.95), 3.8, 3.1, 2));
            } else {
                double puff = wear.number("puff", 1);
                sleeves.add(new Blob(a.add(Bones.armDirection(s), 0.3), a.lerp(elbow, 0.62), 3.55 * puff, 4.6 * puff, 4));
            }
        }
        BlobField sleeve = new BlobField(sleeves);
        return (x, y, z) -> {
            double trunk = body.trunk(x, y, z), arm = body.sleeve(sleeve.at(x, y, z), x, y, z, SLEEVE_ROOM) - cut.bulge(body.along(x, y), x, z);
            // vạt áo đo theo mặt ngoài của vải, còn trường này chưa cộng độ phồng nên trừ sẵn
            return Field.blend(tail == null ? trunk : tail.over(trunk, x, y, z), arm, 3.4);
        };
    }

    /** Chỗ nào âm thì da bị quần áo che kín, khỏi dựng. */
    private static Field covered(Field shirt, Field trousers, boolean skirt, double hidden) {
        return (x, y, z) -> {
            if (skirt && y > 83 && y < 102 && Math.abs(x) < 17) return -1;
            double top = shirt.at(x, y, z) + 0.75;
            return trousers == null ? top : Math.min(top, y > hidden ? trousers.at(x, y, z) + 0.6 : 9);
        };
    }
}

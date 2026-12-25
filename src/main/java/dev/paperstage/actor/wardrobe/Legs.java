package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.actor.mesh.BlobField;
import dev.paperstage.actor.mesh.BlobField.Blob;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.List;

/** Phần dưới: da liền từ cổ tới chân cùng giày, và quần ống đứng. */
final class Legs {
    /** Đũng quần (cm, tư thế gốc). */
    private static final double CROTCH = 77;

    private final Figure body;
    private final JsonView wear;
    /** Chân trần: bàn chân do Feet dựng riêng, ở đây chỉ có ống chân. */
    final boolean barefoot;
    /** Quần jean ống rộng, null là quần tây. */
    private final Jeans jeans;

    Legs(Figure body, JsonView wear) {
        this.body = body;
        this.wear = wear;
        barefoot = wear.flag("bare", false) || wear.flag("barefoot", false);
        jeans = wear.has("jeans") ? new Jeans(wear.child("jeans"), sole()) : null;
    }

    /** Độ cao mà từ đó trở lên ống quần che kín da. */
    double hidesAbove() { return jeans == null ? 9 : jeans.hidesAbove(); }

    private double leg(double x, double y, double z) {
        double center = Smooth.lerp(8.6, 7.9, Math.clamp((y - 9) / 80, 0.0, 1.0)), slim = body.leg.column(Math.abs(x), y, z + 0.4, center, 2) - baggy(y);
        // lên tới hông thì ống rộng thu dần vào, vạt áo phủ ngoài không bị đội lên
        return jeans == null ? slim : Field.blend(slim, jeans.at(x, y, z, center, CROTCH) + Math.max(0, y - CROTCH) * 0.45, 1.5);
    }

    Field trousers() {
        double top = Math.max(104, wear.number("waist", 95.6) + 2);
        // khối hông tự khép ở đáy của nó, không cắt ngang một độ cao, kẻo lưới gãy thành mảng rách giữa hai ống
        return (x, y, z) -> Math.max(Field.blend(leg(x, y, z), body.trunk(x, y, z) - 0.5, 3),
                Math.max(y - top, jeans == null ? Math.min(6.5, body.joints[Bones.FOOT].y() - 2.4) - y : jeans.cut(y, z)));
    }

    /** over: lớp áo trùm ngoài (âm là bên trong); phần quần nằm sâu dưới áo thì bỏ, ngồi hay bước không đâm ra. */
    Garment trousers(Field field, Field over) {
        Mesh cloth = SurfaceNets.build(field, new Vec3(-24, jeans == null ? 1 : jeans.lowest() - 2, -15), new Vec3(24, Math.max(106, wear.number("waist", 95.6) + 4), 15), Jeans.CELL);
        Mesh mesh = jeans == null ? body.bind(cloth, 4) : body.bindLegs(jeans.open(cloth, this::leg), 4, CROTCH);
        boolean[] hidden = new boolean[mesh.vertices()];
        for (int i = 0; i < hidden.length; i++) {
            double x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], z = mesh.positions[i * 3 + 2];
            hidden[i] = over.at(x, y, z) < 0 && over.at(x, y - 3, z) < 0;
        }
        return Garment.of(Material.TROUSERS, mesh.without(hidden).compact());
    }

    /**
     * Lớp lót trong váy: ôm hông và đùi từ cạp xuống tới độ cao hem. Ngồi xổm, quỳ hay chạy làm váy tốc lên
     * thì chỉ thấy lớp lót, không thấy đùi.
     */
    Field lining(double hem, double top) {
        Field legs = (x, y, z) -> body.leg.column(Math.abs(x), y, z + 0.4, Smooth.lerp(8.3, 7.9, Math.clamp((y - 9) / 80, 0.0, 1.0)), 2) - 0.35;
        return (x, y, z) -> Math.max(Field.blend(legs.at(x, y, z), body.trunk(x, y, z) - 0.3, 3), Math.max(y - top, hem - y));
    }

    Garment lining(Field field, double hem, double top) {
        return Garment.of(Material.SKIRT, body.bind(SurfaceNets.build(field, new Vec3(-24, hem - 2, -15), new Vec3(24, top + 2, 15), 0.95), 4));
    }

    /** Ống quần phồng hơn chân bao nhiêu: rộng dần xuống gấu và chùng vài nếp trên mũi giày. */
    private double baggy(double y) {
        double low = Smooth.ease(Math.clamp((40 - y) / 30, 0.0, 1.0));
        double creases = y < 19 ? Math.sin(y * 1.1) * 0.18 * Math.clamp((19 - y) / 5, 0.0, 1.0) : 0;
        double hip = Smooth.ease(Math.clamp((y - 62) / 20, 0.0, 1.0)); // quanh hông ôm lại để không đâm xuyên tà áo
        return Smooth.lerp(wear.number("trouserEase", 0.9), 0.7, hip) + wear.number("trouserFlare", 0) * low + creases;
    }

    /** Mặt đế trong tư thế gốc: giày treo dưới cổ chân 8,8 cm, chân dài hơn thì đế nằm dưới số 0. */
    private double sole() { return body.joints[Bones.FOOT].y() - 8.8; }

    /** Khoảng cách từ vai tới cổ tay dọc theo tay, theo đúng tỉ lệ người này (cắt ngắn hơn thì bàn tay rời ra). */
    private double wristAt() { return body.joints[Bones.HAND].sub(body.joints[Bones.UPPER_ARM]).length() + 0.2; }

    /** upper: lưới đầu, cổ, vai thay cho phần da phía trên, hoặc null. Da một khối từ cổ tới chân, liền cả giày; phần nằm sâu dưới áo thì bỏ đi. */
    Garment skinPart(Field covered, UpperBody upper) {
        BlobField shoes = new BlobField(BlobField.join(shoe(-1), shoe(1)));
        double ankle = sole() + Feet.JOIN;
        Field bare = (x, y, z) -> {
            double b = body.skin(x, y, z);
            return y < 16 && !barefoot ? Field.blend(b, shoes.at(x, y, z), 1.2) : b;
        };
        Field cut = (x, y, z) -> Math.max(bare.at(x, y, z), Math.max(Math.abs(x) > 30 ? body.along(x, y) - wristAt() : -9, (barefoot && Math.abs(x) < 25 ? ankle : sole()) - y));
        Mesh mesh = SurfaceNets.build(cut, new Vec3(-58, sole() - 1.2, -14), new Vec3(58, 158, 14), wear.flag("bare", false) ? 0.8 : 1.05);
        boolean[] hidden = new boolean[mesh.vertices()];
        for (int i = 0; i < hidden.length; i++) {
            double x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], z = mesh.positions[i * 3 + 2];
            hidden[i] = covered.at(x, y, z) < 0 || upper != null && upper.replaces(x, y);
        }
        return Garment.of(Material.SKIN, body.bind(mesh, 4).without(hidden).compact());
    }

    /** Giày y tá trắng: đế bằng, mũi tròn. */
    private List<Blob> shoe(int s) {
        Vec3 ankle = body.joints[Bones.FOOT + Bones.side(s)];
        double k = wear.number("shoeSize", 1);
        return List.of(new Blob(ankle.add(new Vec3(0, -5.2, -1.9)), ankle.add(new Vec3(s * 0.2, -5.4, 2)), 3.15 * k, 3 * k, 3),
                new Blob(ankle.add(new Vec3(s * 0.2, -5.7, 2)), ankle.add(new Vec3(s * 0.7, -6.6, 8.9)), 3.15 * k, 2.7 * k, 3),
                new Blob(ankle.add(new Vec3(0, -2.8, -1)), ankle.add(new Vec3(0, -4.4, 1.5)), 2.95 * k, 3 * k, 3));
    }
}

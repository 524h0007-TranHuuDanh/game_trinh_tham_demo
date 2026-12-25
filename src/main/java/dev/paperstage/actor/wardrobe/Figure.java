package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Rig;
import dev.paperstage.actor.body.Skinning;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SliceTable;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;

/** Dáng người để may lên: khớp, số đo, mặt da, đường cổ và cách gắn lưới vào xương. Đơn vị cm ở tư thế chữ A. */
final class Figure {
    final Vec3[] joints;
    final Skinning skinning;
    final SliceTable torso, leg;
    final Muscles arm;
    final double handScale;
    private final double[] bust;
    private final Vec3 armDirection, shoulder;
    private final int[] bones;
    final boolean roundCollar;
    /** Số đo chung của quần áo: áo phồng hơn da, gấu áo, đường cổ sau gáy, đáy cổ chữ V, độ xẻ. */
    final double ease, shirtHem, neckBack, neckFront, neckSlope;

    Figure(Rig rig, JsonView body, JsonView wear) {
        roundCollar = wear.flag("roundCollar", false);
        ease = wear.number("ease", 1.05);
        shirtHem = wear.number("hem", 103.7);
        neckBack = wear.number("neckBack", 141.3);
        neckFront = wear.number("neckFront", 130.2);
        neckSlope = wear.number("neckSlope", 1.55);
        joints = rig.rest();
        skinning = new Skinning(rig);
        handScale = body.number("hand", 1);
        torso = new SliceTable(body.list("torso"));
        leg = new SliceTable(body.list("leg"));
        bust = body.numbers("bust");
        armDirection = Bones.armDirection(1);
        shoulder = joints[Bones.UPPER_ARM + Bones.SIDE];
        arm = new Muscles(body, new SliceTable(body.list("arm")), shoulder);
        List<Integer> all = new ArrayList<>(List.of(Bones.HIPS, Bones.SPINE, Bones.CHEST, Bones.NECK, Bones.HEAD));
        for (int o : new int[]{0, Bones.SIDE}) {
            for (int b : new int[]{Bones.CLAVICLE, Bones.UPPER_ARM, Bones.FOREARM, Bones.THIGH, Bones.SHIN, Bones.FOOT, Bones.TOE}) {
                all.add(b + o);
            }
        }
        bones = all.stream().mapToInt(Integer::intValue).toArray();
    }

    double trunk(double x, double y, double z) {
        double v = Math.sqrt(square(Math.abs(x) - bust[0]) + square(y - bust[1]) + square(z - bust[2])) - bust[3];
        return Field.blend(torso.column(x, y, z, 0, 2.25), v, 4.5);
    }

    private static double square(double v) { return v * v; }

    /** Đi được bao xa dọc cánh tay, tính từ vai. */
    double along(double x, double y) {
        return (Math.abs(x) - shoulder.x()) * armDirection.x() + (y - shoulder.y()) * armDirection.y();
    }

    double skin(double x, double y, double z) {
        double legs = leg.column(Math.abs(x), y, z + 0.4, Smooth.lerp(8.3, 7.9, Math.clamp((y - 9) / 80, 0.0, 1.0)), 2);
        return Field.blend(Field.blend(trunk(x, y, z), arm.at(x, y, z), 3.2), legs, 3);
    }

    /** Ống tay áo không bao giờ hẹp hơn cánh tay cộng thêm room cm, nên bắp tay hằn lên vải. */
    double sleeve(double tube, double x, double y, double z, double room) { return arm.strong ? Math.min(tube, arm.at(x, y, z) - room) : tube; }

    Mesh bind(Mesh mesh, double power) {
        return skinning.rotationCenters(skinning.twistArms(skinning.weigh(mesh, bones, power)));
    }

    /** Gắn ống quần rộng: chỉ theo hông, đùi, ống chân bên mình, không bị bàn chân hay chân kia kéo. */
    Mesh bindLegs(Mesh mesh, double power, double crotch) {
        return skinning.rotationCenters(skinning.weighLegs(mesh, power, crotch));
    }

    /** Mép cổ áo cao bao nhiêu tại (x, z): trước xẻ chữ V, sau gáy kín. */
    double neckline(double x, double z) {
        return Smooth.lerp(neckBack, neckFront + Math.abs(x) * neckSlope, Smooth.ease((z + 3) / 7));
    }

    /** Đưa điểm về mặt áo gần nhất rồi nhấc lên lift cm. */
    Vec3 onShirt(Field loose, Vec3 p, double lift) {
        Field f = (x, y, z) -> loose.at(x, y, z) - ease - lift;
        for (int i = 0; i < 6; i++) p = p.add(SurfaceNets.gradient(f, p, 0.2), -f.at(p.x(), p.y(), p.z()));
        return p;
    }

    /** Cổ lật: mép trong theo đường cổ, mép ngoài áp sát mặt áo. */
    Mesh collar(Field loose, double raise, double point) {
        return GridSurface.build(7, 49, false, (u, v) -> {
            double a = Smooth.lerp(0.02, 2 * Math.PI - 0.02, v), t = Math.min(v, 1 - v) * 2, side = v < 0.5 ? 1 : -1;
            double q = Math.min(1, t / 0.42), back = Smooth.ease((t - 0.32) / 0.3);
            Vec3 front = new Vec3(side * Smooth.lerp(0.2, 7.2, q), Smooth.lerp(neckFront, neckBack + 0.3, Math.pow(q, 0.9)), 9);
            Vec3 rear = new Vec3(Math.sin(a) * 6.2, 141.8, Math.cos(a) * 5.6 - 1.6);
            Vec3 out = new Vec3(side * Smooth.lerp(1.2, 3.5, Smooth.ease(t / 0.2)), Smooth.lerp(-0.8, 0.6, t), 0)
                    .lerp(new Vec3(Math.sin(a) * 3.3, -3.4, Math.cos(a) * 3.3), back);
            // lá cổ rủ xuống phía trước: tròn kiểu cổ bẻ, hoặc nhọn kiểu sơ mi
            double leaf = roundCollar ? 2.3 * Math.sin(Math.PI * Math.min(1, t / 0.46)) : point * Math.max(0, 1 - Math.abs(t - 0.26) / 0.2);
            out = out.add(new Vec3(0, -leaf * (1 - back), 0));
            return onShirt(loose, front.lerp(rear, back).add(out, u), raise + 0.5 * Math.sin(u * Math.PI));
        });
    }
}

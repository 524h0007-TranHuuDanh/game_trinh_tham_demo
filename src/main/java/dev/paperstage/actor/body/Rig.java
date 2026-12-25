package dev.paperstage.actor.body;

import dev.paperstage.math.Quat;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.List;

/** Khung xương gốc (tư thế chữ A) và các viên nang va chạm của một dáng người. */
public final class Rig {
    /** Một viên nang nằm ngang gắn trên một xương: cao y, rộng ±x, bán kính r, lệch z. */
    private record Bar(int bone, double y, double x, double r, double z) { }

    private final Vec3[] rest = new Vec3[Bones.COUNT];
    /** Bề dày phần thịt quanh hông và thắt lưng (cm): càng nhỏ thì chỗ nối eo uốn càng thoải. */
    private final double hipFlesh, spineFlesh;
    private final double armUpper, armLower, legUpper, legLower, hand;
    /** Bán kính đùi kể cả quần (cm): tay né và đặt lên đúng mặt vải. */
    private final double thigh;
    private final List<Bar> skirt;
    private final List<Bar> arm;

    public Rig(JsonView body, JsonView collision) {
        double[] v = body.numbers("shoulder");
        double t = hand = body.number("hand", 1);
        // Character-specific proportions in centimetres; defaults preserve older character sheets.
        armUpper = body.number("armUpper", Bones.ARM_UP);
        armLower = body.number("armLower", Bones.ARM_LOW);
        legUpper = body.number("legUpper", Bones.LEG_UP);
        legLower = body.number("legLower", Bones.LEG_LOW);
        double[] flesh = body.numbers("flesh");
        hipFlesh = flesh.length == 2 ? flesh[0] : 11;
        spineFlesh = flesh.length == 2 ? flesh[1] : 8;
        rest[Bones.HIPS] = new Vec3(0, 95, 0);
        rest[Bones.SPINE] = new Vec3(0, 106, 0);
        rest[Bones.CHEST] = new Vec3(0, 122, 0);
        rest[Bones.NECK] = new Vec3(0, 142, -1);
        rest[Bones.HEAD] = new Vec3(0, 147.4, 0);
        for (int s = -1; s <= 1; s += 2) {
            int o = Bones.side(s);
            Vec3 d = Bones.armDirection(s), shoulder = new Vec3(s * v[0], v[1], v[2]);
            Vec3 elbow = shoulder.add(d, armUpper), wrist = elbow.add(d, armLower);
            rest[Bones.CLAVICLE + o] = new Vec3(s * 3.4, 138, -1);
            rest[Bones.UPPER_ARM + o] = shoulder;
            rest[Bones.DELTOID + o] = shoulder;
            rest[Bones.FOREARM + o] = elbow;
            rest[Bones.FOREARM_TWIST + o] = elbow;
            rest[Bones.HAND + o] = wrist;
            HandShape palm = new HandShape(s, wrist, t);
            for (HandShape.Digit f : HandShape.FINGERS) for (int i = 0; i < 3; i++) rest[f.bones()[i] + o] = palm.at(f.joints()[i]);
            rest[Bones.THUMB + o] = palm.at(HandShape.THUMB.joints()[0]);
            rest[Bones.THUMB2 + o] = palm.at(HandShape.THUMB.joints()[2]);
            double thighY = 91, shinY = thighY - legUpper, ankleY = shinY - legLower;
            rest[Bones.THIGH + o] = new Vec3(s * 8, thighY, 0);
            rest[Bones.SHIN + o] = new Vec3(s * 8.2, shinY, 0);
            rest[Bones.FOOT + o] = new Vec3(s * 8.4, ankleY, -1);
            rest[Bones.TOE + o] = new Vec3(s * 9, 2.5, 8.4);
        }
        thigh = collision.number("thigh", 7.6);
        skirt = bars(collision, "skirt");
        arm = bars(collision, "arm");
    }

    private static List<Bar> bars(JsonView collision, String key) {
        return collision.list(key).stream().map(o -> {
            List<?> a = (List<?>) o;
            return new Bar(Bones.named((String) a.get(0)), number(a, 1), number(a, 2), number(a, 3), number(a, 4));
        }).toList();
    }

    private static double number(List<?> a, int i) { return i < a.size() ? ((Number) a.get(i)).doubleValue() : 0; }

    public Vec3[] rest() { return rest.clone(); }
    double thigh() { return thigh; }
    double hipFlesh() { return hipFlesh; }
    double spineFlesh() { return spineFlesh; }
    double hand() { return hand; }
    double armUpper() { return armUpper; }
    double armLower() { return armLower; }
    double legUpper() { return legUpper; }
    double legLower() { return legLower; }

    private static Vec3 at(Vec3[] p, Quat[] q, int bone, double x, double y, double z) {
        return p[bone].add(q[bone].rotate(new Vec3(x, y, z)));
    }

    private static void add(Capsules list, List<Bar> bars, Vec3[] p, Quat[] q) {
        for (Bar b : bars) list.add(at(p, q, b.bone, -b.x, b.y, b.z), at(p, q, b.bone, b.x, b.y, b.z), b.r);
    }

    /** Những thứ tay phải né: thân và đùi. */
    Capsules armObstacles(Vec3[] p, Quat[] q) {
        Capsules list = new Capsules();
        add(list, arm, p, q);
        addThighs(list, p);
        return list;
    }

    Capsules thighs(Vec3[] p) {
        Capsules list = new Capsules();
        addThighs(list, p);
        return list;
    }

    private void addThighs(Capsules list, Vec3[] p) {
        for (int o : new int[]{0, Bones.SIDE}) list.add(p[Bones.THIGH + o], p[Bones.SHIN + o], thigh);
    }

    /** Những thứ váy phải né: hông, đùi, ống chân. */
    Capsules skirtObstacles(Vec3[] p, Quat[] q) {
        Capsules list = new Capsules();
        add(list, skirt, p, q);
        for (int o : new int[]{0, Bones.SIDE}) {
            list.add(p[Bones.THIGH + o], p[Bones.SHIN + o], 7.3);
            list.add(p[Bones.SHIN + o], p[Bones.FOOT + o], 4.6);
        }
        return list;
    }
}

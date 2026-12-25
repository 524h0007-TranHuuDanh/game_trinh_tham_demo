package dev.paperstage.actor.body;

import dev.paperstage.actor.behavior.Performer;
import dev.paperstage.actor.pose.Anchor;
import dev.paperstage.actor.pose.Clip;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.actor.pose.Posture;
import dev.paperstage.actor.pose.Stance;
import dev.paperstage.math.Quat;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.Map;

/** Bộ xương đang sống: trộn băng tư thế, dáng đi và cảm xúc thành vị trí, hướng của 43 khớp. */
public final class BodyAnimator implements Performer.Body {
    private static final int[][] SPINE_CHAIN = {{Bones.SPINE, Bones.HIPS}, {Bones.CHEST, Bones.SPINE},
            {Bones.NECK, Bones.CHEST}, {Bones.HEAD, Bones.NECK}};
    private static final int[] TRUNK = {Bones.HIPS, Bones.SPINE, Bones.CHEST, Bones.NECK, Bones.HEAD, Bones.THIGH, Bones.SHIN,
            Bones.FOOT, Bones.TOE, Bones.THIGH + Bones.SIDE, Bones.SHIN + Bones.SIDE, Bones.FOOT + Bones.SIDE, Bones.TOE + Bones.SIDE};
    private static final int[] ARM = {Bones.CLAVICLE, Bones.DELTOID, Bones.UPPER_ARM, Bones.FOREARM, Bones.FOREARM_TWIST,
            Bones.HAND, Bones.F1, Bones.F2, Bones.I1, Bones.I2, Bones.R1, Bones.R2, Bones.K1, Bones.K2, Bones.THUMB,
            Bones.THUMB2, Bones.I3, Bones.F3, Bones.R3, Bones.K3};

    private static final double PALM_FLOOR = 3.6; // chống tay xuống đất thì cổ tay cách mặt nền chừng này
    private static final double PALM = 7; // từ cổ tay tới giữa lòng bàn tay (cm)
    private static final double LYING_CENTRE = 85; // người nằm lấy giữa thân làm gốc (cm)
    private static final double SOFT = 1.2; // quãng cuối trước khi chân thẳng hẳn (cm)
    private static final double SPREAD_LEG = 9; // độ mở mỗi chân khi đứng mẫu

    /** Một phần cơ thể đang làm theo băng nào. busy: đang bận, dáng đi không được giành. */
    private static final class Slot {
        Playing clip, wanted;
        boolean busy, wantedBusy;
        double waiting;
        final Spring hold = new Spring(70, 17);
        double held;
        Clip.Sample sample;
    }

    private static final double GUARD_SPEED = 90; // cm mỗi giây
    /** Cổ tay lệch ngang tối đa so với cẳng tay (độ). */
    private static final double WRIST_ASIDE = 25;

    /** Lò xo và trí nhớ riêng của một tay. */
    private static final class ArmState {
        final Spring.Vector hand = new Spring.Vector(135, 18), direction = new Spring.Vector(105, 16), palm = new Spring.Vector(90, 17), thumb = new Spring.Vector(160, 24);
        final Spring thumbs = new Spring(60, 15.5), wrap = new Spring(90, 19);
        Grasp.Held held, shaped;
        double[][] grasp;
        /** Đầu ngón cái đang ở đâu trên bàn tay, null là chưa từng với. */
        Vec3 thumbAt;
        final Spring shrug = new Spring(95, 16), curl = new Spring(120, 20), point = new Spring(120, 20);
        Vec3 pole, reached = Vec3.ZERO, finger, flat;
        final Spring reach = new Spring(38, 11.5);
        final Spring.Vector clear = new Spring.Vector(220, 29), bow = new Spring.Vector(110, 21);
        double raised = 5, gripped; // gripped: đã bám vào vật tới đâu
        Vec3 into, along;
        /** 0 tay đang tự do hay đang đưa đi, 1 đã tì hẳn vào vật. */
        double firm;
        double press; // bàn tay đã úp vào mặt vật tới đâu; còn xa thì cứ xuôi theo cẳng tay
        double floor; // bàn tay đang chống xuống đất tới đâu
        Vec3 guard = Vec3.ZERO; // quãng tay đang nhích ra để khỏi lún vào đùi
        /* Đổi chỗ bám đột ngột thì tay trượt dần sang chỗ mới. */
        Vec3 slip = Vec3.ZERO, slipSpeed = Vec3.ZERO, wanted;

        void follow(Vec3 target, double dt) {
            if (gripped > 0 && (wanted == null || target.distance(wanted) > 4)) slip = reached.sub(target);
            wanted = target;
            slipSpeed = slipSpeed.add(slip.scale(-110).sub(slipSpeed.scale(20)), dt);
            slip = slip.add(slipSpeed, dt);
            reached = target.add(slip);
        }
    }

    private final Vec3[] rest;
    private final Rig rig;
    private final Map<Part, Slot> slots = new EnumMap<>(Part.class);
    private final Vec3[] localP = new Vec3[Bones.COUNT], worldP = new Vec3[Bones.COUNT];
    private final Quat[] localQ = new Quat[Bones.COUNT], worldQ = new Quat[Bones.COUNT];
    private final float[] dual = new float[Bones.COUNT * 8];
    private final double[] bend = new double[4];
    private final ArmState[] arms = {new ArmState(), new ArmState()};
    private final HairSway hair = new HairSway();

    private double raised;
    private final Spring speedSpring = new Spring(90, 19), rollSpring = new Spring(60, 15), backSpring = new Spring(40, 12.5), breathSpring = new Spring(8, 6),
            trembleSpring = new Spring(20, 9), hipY = new Spring(420, 34), hipZ = new Spring(90, 17);
    private final Spring.Vector torsoSpring = new Spring.Vector(120, 20), headSpring = new Spring.Vector(80, 16),
            swaySpring = new Spring.Vector(130, 21), lateSpring = new Spring.Vector(90, 13);
    private final Spring.Vector[] feet = {new Spring.Vector(420, 40), new Spring.Vector(420, 40)};

    /* Trọng tâm: -1 dồn chân phải, 1 dồn chân trái; glance là liếc đầu. */
    private final Spring weight = new Spring(9, 5.2);
    private final Spring.Vector glance = new Spring.Vector(38, 11);
    /** Tầng êm cuối của đầu: mọi thứ kéo đầu đi (liếc, nhìn vật, nét mặt, dáng) đều phải lấy đà từ từ như đầu có sức nặng. */
    private final Spring.Vector headEase = new Spring.Vector(110, 20.5);
    private Motion motion = Motion.STILL;
    /* Lớp điều khiển ngoài, pha vào bằng lò xo. */
    private Control control = Control.NONE;
    /* Chỗ đang tì, bám vào vật thật: vừa có là theo ngay, thôi thì nhả dần. */
    private Pins pins, before;
    private double beat = 1;
    private double pinned;
    private double lowest;
    /* Đích cổ chân của nhịp trước, để hạ hông vừa đủ. */
    private final Vec3[] planted = new Vec3[2];
    /* Lớp chỉnh dáng bằng tay, đè lên tất cả. */
    private final PoseEdit edit = new PoseEdit();
    private final Spring lookWeight = new Spring(40, 12);
    private final Spring.Vector lookHead = new Spring.Vector(70, 15), lookChest = new Spring.Vector(20, 8.5);
    private Vec3 looked = new Vec3(0, 155, 100);
    /** Điểm đang chăm chú nhìn (cm quanh chỗ đứng), null là không; và góc đầu phải xoay thêm (quay, cúi) để mắt khỏi phải liếc quá. */
    private Vec3 studied;
    private double studyTurn, studyBow;
    /** Giữa hai mắt so với khớp đầu (cm); mắt người liếc hết cỡ được chừng này độ. */
    private static final Vec3 EYES = new Vec3(0, 8, 8);
    private static final double EYE_SIDE = 32, EYE_UP = 25;
    /* Lấy đà, quán tính, thăng bằng, bước khi xoay. */
    private final Spring dip = new Spring(120, 13), swayBack = new Spring(45, 8), inertia = new Spring(38, 6.5);
    private final Spring.Vector balance = new Spring.Vector(60, 15);
    private final Spring[] footHold = {new Spring(80, 18), new Spring(80, 18)};
    private final Spring[] splay = {new Spring(60, 15), new Spring(60, 15)}; // hai gối xoè ra ngoài (độ)
    private final Vec3[] footSet = {Vec3.ZERO, Vec3.ZERO};
    private double speedBefore, turnStep, stepping;
    /* Đổi tư thế (ngồi, quỳ, đứng lên) đi chậm như người thật; lò xo cứng phía sau chỉ lo nhịp bước. */
    private final Spring height = new Spring(34, 11), depth = new Spring(34, 11.5);
    private final Spring.Vector[] stanceFeet = {new Spring.Vector(55, 14.5), new Spring.Vector(55, 14.5)};
    private final Map<Integer, Spring.Vector> offsets = new java.util.HashMap<>();
    private double rest01, restSide = 1, restUntil;
    private long restCount;

    private Posture posture = Posture.CALM;
    private Gait.Step gaitStep;
    private Vec3 walkDirection = new Vec3(0, 0, 1);
    private Quat rootQ = Quat.IDENTITY;
    private Vec3 rootP = Vec3.ZERO;
    private long tick;
    private double clock, phase, walkShare, breath, yaw, yawSpeed, yawGoal, lead;
    private double moveX, moveZ;
    private boolean running, spread;

    public BodyAnimator(Rig rig) {
        this.rig = rig;
        this.rest = rig.rest();
        for (int i = 0; i < Bones.COUNT; i++) {
            Vec3 b = rest[i] == null ? Vec3.ZERO : rest[i];
            localP[i] = b;
            worldP[i] = b;
            localQ[i] = Quat.IDENTITY;
            worldQ[i] = Quat.IDENTITY;
        }
        for (Part p : Part.values()) slots.put(p, new Slot());
        phase = (rig.legUpper() * 0.373 + rig.armUpper() * 0.219) % 1; // mỗi người xuất phát một chân khác nhau
    }

    @Override
    public void assign(Part part, Playing clip, boolean busy) {
        Slot s = slots.get(part);
        s.wanted = clip;
        s.wantedBusy = busy;
    }

    public void control(Control value) { control = value; }
    public PoseEdit edit() { return edit; }

    /** Khớp hông và hai cổ chân đang ở đâu (cm quanh chỗ đứng), để hành động kế tiếp bắt đầu đúng từ đó. */
    public Pins standing() {
        return new Pins(grounded(Bones.HIPS), grounded(Bones.FOOT), grounded(Bones.FOOT + Bones.SIDE), null, null);
    }

    /** Hông và hai cổ chân đang trôi nhanh tới đâu (cm/giây), để đang bước mà dừng lại thì không khựng. */
    public Pins drift() {
        Pins now = standing();
        if (before == null || pinned == 1) return new Pins(Vec3.ZERO, Vec3.ZERO, Vec3.ZERO, null, null);
        Vec3 ride = new Vec3(moveX, 0, moveZ);
        return new Pins(now.hips().sub(before.hips()).scale(1 / beat).add(ride), now.footRight().sub(before.footRight()).scale(1 / beat).add(ride),
                now.footLeft().sub(before.footLeft()).scale(1 / beat).add(ride), null, null);
    }

    private Vec3 grounded(int bone) { return worldP[bone].add(new Vec3(0, -raised, 0)); }

    /** Một tư thế tĩnh thì hông và cổ chân nằm ở đâu, khi đứng tại gốc và quay về hướng yaw. */
    public Pins plant(Stance pose, double yaw) {
        double hip = ankle() + 4 + (rig.legUpper() + rig.legLower() - 0.15) * pose.hips();
        return new Pins(planted(new Vec3(0, hip, pose.shift()), pose.back(), yaw), planted(footTarget(-1, pose.footRight(), 0), pose.back(), yaw),
                planted(footTarget(1, pose.footLeft(), 0), pose.back(), yaw), null, null);
    }

    private static Vec3 planted(Vec3 local, double back, double yaw) {
        Vec3 p = Quat.aboutX(-back).rotate(local).add(new Vec3(0, 11 * Math.min(1, back / 90), LYING_CENTRE * Math.sin(Math.toRadians(back))));
        return Quat.aboutY(yaw).rotate(p);
    }

    private static Vec3 footTarget(int side, Vec3 f, double toe) {
        return new Vec3(side * (9.2 + f.x()), ankle() + Math.max(0, f.y()) + Math.max(0, toe) * 0.17, f.z() - 1 + Math.max(0, toe) * 0.06);
    }
    /** Chỗ hiện tại của một nút, cm theo thân nhân vật. */
    public Vec3 joint(Handle handle) { return localP[handle.bone]; }

    private Sculptor sculptor;
    /** Đồ nghề nắn dáng trên chính người này. */
    public Sculptor sculptor() { return sculptor == null ? sculptor = new Sculptor(this, rig) : sculptor; }
    Vec3 local(int bone) { return localP[bone]; }
    Quat localTurn(int bone) { return localQ[bone]; }
    /** Chỗ mà đích của bàn tay được đo từ đó: vai lúc chưa nhún. */
    Vec3 shoulder(int s) {
        int o = Bones.side(s);
        return localP[Bones.CLAVICLE + o].add(localQ[Bones.CHEST].rotate(rest[Bones.UPPER_ARM + o].sub(rest[Bones.CLAVICLE + o])));
    }

    /** Đứng mẫu: nhìn thẳng ra trước, dang hai tay ngang vai, tách hai chân — để soi dáng người và trang phục. */
    public void spread(boolean on) { spread = on; }
    /** Điểm giữa hai mắt, cm quanh chỗ đứng. */
    public Vec3 eyes() { return worldP[Bones.HEAD].add(worldQ[Bones.HEAD].rotate(EYES)); }

    /**
     * Con ngươi phải liếc bao nhiêu {ngang, dọc} (-1..1) thì nhìn đúng vào một điểm (cm quanh chỗ đứng).
     * Tính trong hệ của chính cái đầu đang quay cúi ra sao, nên đầu hướng đi đâu mắt vẫn bám đúng điểm đó.
     */
    public double[] gazeAt(Vec3 point) {
        Vec3 to = worldQ[Bones.HEAD].inverse().rotate(point.sub(eyes()));
        double side = Math.toDegrees(Math.atan2(to.x(), to.z())), up = Math.toDegrees(Math.atan2(to.y(), Math.hypot(to.x(), to.z())));
        return new double[]{Math.clamp(side / EYE_SIDE, -1.0, 1.0), Math.clamp(up / EYE_UP, -1.0, 1.0)};
    }

    /** Chăm chú nhìn một điểm trong nhịp này: dáng đầu giữ nguyên, chỉ xoay thêm phần mà mắt không với tới. Nhịp nào không gọi là thôi nhìn. */
    public void study(Vec3 point) { studied = point; }

    /** Đọc hay xem đồ trên tay thì mắt hơi cụp chừng này độ là thoải mái nhất, đầu không cần cúi hết. */
    private static final double EASY_DOWN = 9, EASY_SIDE = 13;

    private void turnToStudy(double dt) {
        double side = 0, down = 0;
        if (studied != null && tick > 1) {
            Vec3 to = worldQ[Bones.HEAD].inverse().rotate(studied.sub(eyes()));
            side = Math.toDegrees(Math.atan2(to.x(), to.z()));
            down = -Math.toDegrees(Math.atan2(to.y(), Math.hypot(to.x(), to.z()))) - EASY_DOWN;
            side = Math.signum(side) * Math.max(0, Math.abs(side) - EASY_SIDE);
        }
        double k = Math.min(1, dt * 3.2);
        studyTurn = Math.clamp(studyTurn + (studied == null ? -studyTurn : side) * k, -45.0, 45.0);
        studyBow = Math.clamp(studyBow + (studied == null ? -studyBow : down) * k, -30.0, 32.0);
        studied = null;
    }

    /** Mắt phải liếc bao nhiêu (-1..1) để nhìn vào điểm look đang đặt. */
    public double gazeX() { return gazeAt(looked)[0]; }
    public double gazeY() { return gazeAt(looked)[1]; }

    /* Đầu đi trước, rồi thân, chân, tay sau cùng: các phần không bao giờ đổi cùng một nhịp. */
    private static double delay(Part part) {
        return switch (part) {
            case HEAD, FACE -> 0;
            case LEGS -> 0.04;
            case TORSO -> 0.07;
            case HAND_RIGHT -> 0.14;
            case HAND_LEFT -> 0.17;
        };
    }

    /** Nhận việc mới sau một quãng trễ; lúc bắt đầu thì người hơi nhún hoặc đổ ngược lại để lấy đà. */
    private void take(Part part, Slot s, double dt) {
        Playing pose = control.poses().get(part);
        Playing next = pose != null ? pose : s.wanted;
        boolean busy = pose != null || s.wantedBusy;
        if (next == s.clip) {
            s.busy = busy;
            s.waiting = 0;
            return;
        }
        if (next == null) return;
        if (s.clip != null) {
            if (s.waiting == 0) anticipate(part, s.sample, next.preview());
            s.waiting += dt;
            if (s.waiting < delay(part)) return;
        }
        s.clip = next;
        s.busy = busy;
        s.waiting = 0;
    }

    private void anticipate(Part part, Clip.Sample now, Clip.Sample next) {
        if (part == Part.LEGS) {
            double rise = next.from().hips() - now.from().hips();
            // Đứng lên hay ngồi xuống đều phải đổ người ra trước để giữ trọng tâm.
            if (Math.abs(rise) > 0.15) swayBack.kick(60 * Math.min(1, Math.abs(rise) * 2.5));
            else dip.kick(-9);
        } else if (part == Part.TORSO) {
            swayBack.kick(-(next.from().torso().x() - now.from().torso().x()) * 2.5);
        } else if (part == Part.HAND_RIGHT) {
            dip.kick(-7);
        }
    }

    /** Đổi chất chuyển động; có hiệu lực ngay từ nhịp sau. */
    public void motion(Motion value) {
        motion = value;
        double f = value.follow();
        torsoSpring.loosen(f);
        headSpring.loosen(f);
        lateSpring.loosen(f);
        for (ArmState a : arms) {
            a.hand.loosen(f);
            a.direction.loosen(f);
        }
    }

    public Motion motion() { return motion; }

    /** Đứng lâu thì đổi chân trụ, mỗi lần giữ một quãng dài ngắn khác nhau. */
    private double restingWeight(double dt) {
        if (clock >= restUntil) {
            restCount++;
            restSide = -restSide;
            restUntil = clock + motion.restSeconds() * (1 + 0.45 * Noise.at(restCount, 1));
        }
        return weight.go(restSide * (0.8 + 0.2 * Noise.at(restCount, 2)), dt);
    }

    @Override
    public void posture(Posture value) { posture = value; }

    /** Muốn quay về hướng nào (độ): 0 đối diện người xem, 90 sang phải, 180 quay lưng, -90 sang trái. */
    public void face(double degrees) { yawGoal = degrees; }

    private double gust;
    /** Gió trong cảnh thổi sang phải màn hình (dương) hay sang trái, tính bằng gia tốc cm/giây². */
    public void gust(double value) { gust = value; }

    /** Vận tốc đang đi theo hai trục của nhân vật (cm/giây): sang phải và về phía người xem. */
    public void move(double x, double z, boolean run) {
        moveX = x;
        moveZ = z;
        running = run;
    }

    public double yaw() { return yaw; }
    public Vec3 position(int bone) { return worldP[bone]; }
    Vec3[] positions() { return worldP; }
    Quat[] rotations() { return worldQ; }
    public Quat rotation(int bone) { return worldQ[bone]; }
    /** Một điểm gắn trên bàn tay phải (s = -1) hay trái: dọc theo ngón, về phía lòng bàn tay, ngang bàn tay (cm). */
    public Vec3 inHand(int s, double along, double palm, double across) {
        int hand = Bones.HAND + Bones.side(s);
        Vec3 offset = Bones.armDirection(s).scale(along).add(Bones.palmDirection(s), palm).add(new Vec3(0, 0, across));
        return worldP[hand].add(worldQ[hand].rotate(offset));
    }
    /** Tư thế dạng quaternion kép cho card đồ họa uốn da. */
    public float[] dualQuaternions() { return dual; }
    /** Độ gập của khuỷu phải, khuỷu trái, gối phải, gối trái. */
    public double[] bends() { return bend; }
    public HairSway hair() { return hair; }
    double clock() { return clock; }
    double moveX() { return moveX; }
    double moveZ() { return moveZ; }

    /** Món đang cầm ở mỗi tay, null là tay không. */
    public void hold(Grasp.Held right, Grasp.Held left) {
        arms[0].held = right != null && right.solid() ? right : null;
        arms[1].held = left != null && left.solid() ? left : null;
    }

    private double tempo = 1;
    /** Lò xo của thân chạy nhanh gấp mấy lần; vải, tóc và nhịp chân vẫn theo giờ thật. */
    public void tempo(double value) { tempo = Math.clamp(value, 0.2, 6.0); }

    public void update(double real) {
        double dt = real * tempo;
        if (tick > 0) before = standing();
        beat = Math.max(1e-3, dt);
        tick++;
        edit.advance(dt);
        turn(dt);
        if (spread) standModel();
        else {
            poseBody(dt);
            poseArms(dt);
        }
        pack();
        sway(real);
    }

    /** Lấy tư thế gốc của khung xương rồi mở tay, mở chân quanh khớp vai và khớp háng. */
    private void standModel() {
        lead = 0;
        Arrays.fill(bend, 0);
        for (int i = 0; i < Bones.COUNT; i++) {
            worldP[i] = rest[i] == null ? Vec3.ZERO : rest[i];
            worldQ[i] = Quat.IDENTITY;
        }
        for (int s = -1; s <= 1; s += 2) {
            int o = Bones.side(s);
            swing(Quat.aboutZ(s * (90 - Math.toDegrees(Bones.ARM_ANGLE))), Bones.UPPER_ARM + o, o,
                    Bones.DELTOID, Bones.UPPER_ARM, Bones.FOREARM, Bones.FOREARM_TWIST, Bones.HAND, Bones.F1, Bones.F2,
                    Bones.I1, Bones.I2, Bones.R1, Bones.R2, Bones.K1, Bones.K2, Bones.THUMB,
                    Bones.THUMB2, Bones.I3, Bones.F3, Bones.R3, Bones.K3);
            swing(Quat.aboutZ(s * SPREAD_LEG), Bones.THIGH + o, o, Bones.THIGH, Bones.SHIN, Bones.FOOT, Bones.TOE);
        }
        Quat facing = Quat.aboutY(yaw);
        for (int i = 0; i < Bones.COUNT; i++) {
            worldP[i] = facing.rotate(worldP[i]);
            worldQ[i] = facing.mul(worldQ[i]);
        }
    }

    private void swing(Quat turn, int joint, int side, int... bones) {
        Vec3 pivot = rest[joint];
        for (int bone : bones) {
            worldP[bone + side] = pivot.add(turn.rotate(rest[bone + side].sub(pivot)));
            worldQ[bone + side] = turn;
        }
    }

    private static double wrap(double a) { return ((a + 180) % 360 + 360) % 360 - 180; }

    /** Quay về hướng đích theo đường ngắn nhất; đầu quay trước, thân theo sau. */
    private void turn(double dt) {
        int n = Math.max(1, (int) Math.ceil(dt / 0.008));
        double h = dt / n;
        for (int i = 0; i < n; i++) {
            yawSpeed += (Math.clamp(wrap(yawGoal - yaw), -110.0, 110.0) * 62 - 14.5 * yawSpeed) * h;
            yaw += yawSpeed * h;
        }
        yaw = wrap(yaw);
        lead = Math.clamp(wrap(yawGoal - yaw) * 0.55, -55.0, 55.0);
    }

    private Slot slot(Part p) { return slots.get(p); }

    private static double num(Clip.Sample m, java.util.function.ToDoubleFunction<Stance> f) {
        return Smooth.lerp(f.applyAsDouble(m.from()), f.applyAsDouble(m.to()), m.blend());
    }

    private static Vec3 vec(Clip.Sample m, java.util.function.Function<Stance, Vec3> f) {
        return f.apply(m.from()).lerp(f.apply(m.to()), m.blend());
    }

    /** Phần đang bận thì dáng đi chỉ cộng thêm nhịp, không chiếm. */
    private Vec3 blendGait(Vec3 own, Vec3 gait, double held) {
        return own.lerp(gait, walkShare).lerp(own.add(gait, walkShare), held);
    }

    private void poseBody(double dt) {
        clock += dt;
        if (control.pins() != null && control.pins().hips() != null) {
            pins = control.pins();
            pinned = 1;
        } else pinned = Math.max(0, pinned - dt / 0.4);
        for (Map.Entry<Part, Slot> e : slots.entrySet()) {
            Slot s = e.getValue();
            take(e.getKey(), s, dt);
            if (s.clip == null) continue;
            s.sample = s.clip.advance(tick, dt);
            s.held = Math.clamp(s.hold.go(s.busy ? 1 : 0, dt), 0.0, 1.0);
        }
        Clip.Sample legs = slot(Part.LEGS).sample, trunk = slot(Part.TORSO).sample, headBand = slot(Part.HEAD).sample;
        double t = clock;
        double speed = speedSpring.go(Math.hypot(moveX, moveZ), dt);
        walkShare = Smooth.ease(speed / 26);
        double wb = walkShare;
        Gait style = running && speed > 130 ? Gait.RUN : Gait.WALK;
        // Chân dài thì bước dài, chân ngắn thì bước mau: hai người đi cạnh nhau không đều răm rắp.
        double stride = style.stride(speed) * (rig.legUpper() + rig.legLower()) / 86;
        phase = (phase + speed * style.stance() * dt / tempo / (2 * stride)) % 1;
        Gait.Step g = gaitStep = wb > 0.01 ? style.pose(stride, phase) : null;

        Vec3 way = Quat.aboutY(-yaw).rotate(new Vec3(moveX, 0, moveZ));
        double m = Math.hypot(way.x(), way.z());
        if (m > 4) walkDirection = walkDirection.lerp(new Vec3(way.x() / m, 0, way.z() / m), Math.min(1, dt * 12));
        Vec3 dir = walkDirection;

        Vec3 torso = vec(trunk, Stance::torso), head = vec(headBand, Stance::head), sway = vec(trunk, Stance::sway);
        if (g != null) {
            torso = blendGait(torso, g.torso(), slot(Part.TORSO).held);
            head = blendGait(head, g.head(), slot(Part.HEAD).held);
            sway = blendGait(sway, g.sway().scale(motion.walkHips()), slot(Part.TORSO).held);
        }
        // Chuyển động nền: thở, dồn trọng tâm; ngực và đầu trễ hơn hông.
        double live = 1 - wb * 0.65;
        double roll = rollSpring.go(num(trunk, Stance::lie), dt);
        double recline = backSpring.go(num(trunk, Stance::back), dt);
        // Nằm thì lưng và gáy tựa trên nệm, gối: vẻ mặt không được kéo đầu cúi ngóc, chỉ còn nghiêng quay.
        double upright = Math.max(0, Math.cos(Math.toRadians(recline)));
        Vec3 body = torsoSpring.go(torso.add(posture.torso().scale(upright)), dt);
        Vec3 hd = headSpring.go(head.add(new Vec3(posture.head().x() * upright, posture.head().y(), posture.head().z())), dt);
        Vec3 lac = swaySpring.go(sway, dt);
        // Chỉ dồn trọng tâm, liếc mắt khi phần đó đang rảnh và đang đứng.
        rest01 = restingWeight(dt) * (1 - wb) * (1 - slot(Part.LEGS).held) * (1 - Math.min(1, Math.abs(roll) / 20));
        double free = (1 - wb) * (1 - slot(Part.HEAD).held);
        long look = (long) Math.floor(t / 3.7);
        Vec3 peek = glance.go(Noise.at(look, 3) > 0.25
                ? new Vec3(Noise.at(look, 4) * 0.25, Noise.at(look, 5), Noise.at(look, 6) * 0.35) : Vec3.ZERO, dt)
                .scale(motion.glance() * free);
        double drift = motion.drift() * live;
        // Quán tính: tăng tốc thì đổ ra trước, dừng thì người còn trôi theo rồi mới đứng lại.
        double accel = dt > 0 ? (speed - speedBefore) / dt : 0;
        speedBefore = speed;
        double carried = inertia.go(Math.clamp(accel * 0.03, -6.0, 6.0), dt) + swayBack.go(0, dt);
        Vec3 gazed = lookAt(dt);
        double looking = Math.clamp(lookWeight.go(control.look() != null ? 1 : 0, dt), 0.0, 1.0);
        Vec3 neck = lookHead.go(gazed.scale(looking), dt), ribs = lookChest.go(gazed.scale(looking), dt);
        // Với xa hơn cánh tay thì cả thân cúi và xoay theo.
        double bendTo = 0, turnTo = 0;
        for (int s = -1; s <= 1; s += 2) {
            Vec3 target = reachFor(s);
            ArmState arm = arms[s < 0 ? 0 : 1];
            double w = Math.clamp(arm.reach.go(target != null ? 1 : 0, dt), 0.0, 1.0);
            if (target != null) arm.follow(target, dt);
            else arm.wanted = null;
            if (w < 0.001) continue;
            Vec3 to = toLocal(arm.reached).sub(localP[Bones.HIPS].add(new Vec3(s * 13, 38, 0))); // vai đo từ hông thật, đang ngồi cũng đúng
            bendTo = Math.max(bendTo, w * Math.clamp((to.length() - 46) * 0.8 + Math.max(0, -to.y() - 30) * 0.5, 0.0, 30.0));
            turnTo += w * Math.clamp(Math.toDegrees(Math.atan2(to.x(), Math.max(10, to.z()))) * 0.25, -18.0, 18.0);
        }

        double bodyX = body.x() + live * 0.4 * Math.sin(t * 0.83) + drift * 1.1 * Noise.smooth(t * 0.45, 7);
        breath += dt * 1.75 * breathSpring.go(posture.breath(), dt);
        double shake = trembleSpring.go(posture.tremble(), dt);
        double bodyY = body.y() + live * 0.8 * motion.breath() * Math.sin(breath) + shake * 1.3 * Math.max(0, Math.sin(t * 11));
        double bodyZ = body.z() + live * 1.1 * Math.sin(t * 0.61 + 1) + lead * 0.22 + drift * 2 * Noise.smooth(t * 0.3, 8)
                - rest01 * motion.hipTilt() * 0.6;
        double headX = hd.x() + shake * 1.1 * Math.sin(t * 23) + live * Math.sin(t * 0.71 + 2)
                + peek.x() + drift * 1.8 * Noise.smooth(t * 0.55, 9);
        double headY = hd.y() + lead + live * 1.4 * Math.sin(t * 0.43) + peek.y() + drift * 2.5 * Noise.smooth(t * 0.35, 10);
        double headZ = hd.z() + live * Math.sin(t * 0.57 + 0.6) + peek.z() + drift * 2 * Noise.smooth(t * 0.4, 11)
                - rest01 * motion.hipTilt() * 0.55;
        double swayX = lac.x() + live * 0.5 * Math.sin(t * 0.52) + rest01 * motion.hipShift();
        double swayY = lac.y() + live * 0.7 * Math.sin(t * 0.52) + rest01 * motion.hipTilt();
        double swayZ = lac.z() + rest01 * 2.5;

        // Cột sống ba đốt: mỗi đốt nhận một phần góc đổ, gập, vặn nên lưng cong đều.
        bodyX += carried + bendTo * 0.55;
        bodyY += bendTo * 0.45;
        bodyZ += ribs.x() * 0.25 + turnTo;
        headX += neck.y() * 0.75 - bendTo * 0.5;
        headY += neck.x() * 0.62;
        turnToStudy(dt);
        headX += studyBow;
        headY += studyTurn;
        Vec3 eased = headEase.go(new Vec3(headX, headY, headZ), dt);
        headX = eased.x();
        headY = eased.y();
        headZ = eased.z();
        Vec3 late = lateSpring.go(new Vec3(bodyX, bodyY, bodyZ), dt);
        localQ[Bones.HIPS] = Quat.aboutX(bodyX * 0.35).mul(Quat.aboutY(-bodyZ * 0.22 + swayZ).mul(Quat.aboutZ(swayY)));
        localQ[Bones.SPINE] = Quat.aboutX(bodyX * 0.75 + bodyY * 0.4).mul(Quat.aboutY(bodyZ * 0.35 + swayZ * 0.4).mul(Quat.aboutZ(-swayY * 0.35)));
        localQ[Bones.CHEST] = Quat.aboutX(bodyX * 0.4 + late.x() * 0.6 + late.y()).mul(Quat.aboutY(late.z()).mul(Quat.aboutZ(-swayY * 0.75)));
        localQ[Bones.HEAD] = Quat.aboutX(bodyX + bodyY + headX).mul(Quat.aboutY(bodyZ * 0.4 + headY).mul(Quat.aboutZ(headZ)));
        localQ[Bones.NECK] = localQ[Bones.CHEST].mix(localQ[Bones.HEAD], 0.5);

        for (int bone : new int[]{Bones.HIPS, Bones.SPINE, Bones.CHEST, Bones.NECK, Bones.HEAD}) {
            Vec3 extra = offset(bone, dt);
            if (extra != null) localQ[bone] = localQ[bone].mul(euler(extra));
        }
        // Giới hạn khớp: mỗi đốt chỉ lệch được chừng ấy độ so với đốt dưới nó.
        limit(Bones.SPINE, Bones.HIPS, 40);
        limit(Bones.CHEST, Bones.SPINE, 30);
        limit(Bones.NECK, Bones.CHEST, 40);
        limit(Bones.HEAD, Bones.NECK, 45);

        double toeRight = num(legs, Stance::toeRight), toeLeft = num(legs, Stance::toeLeft);
        double hips = height.go(num(legs, Stance::hips), dt);
        if (g != null) {
            toeRight = Smooth.lerp(toeRight, g.toeRight(), wb);
            toeLeft = Smooth.lerp(toeLeft, g.toeLeft(), wb);
        }
        // Độ cao hông theo đúng chiều dài chân của người này, không thì chân dài lúc nào cũng chùng gối.
        double hip = ankle() + 4 + (rig.legUpper() + rig.legLower() - 0.15) * (g != null ? Smooth.lerp(hips, g.hips(), wb) : hips);
        // Hông hạ vừa đủ để cả hai bàn chân với tới đất ở bước dài nhất.
        if (g != null) {
            // Tính theo chỗ cổ chân thật sự tới (đã qua lò xo), không theo đích lý thuyết, nên gối không chùng thừa.
            for (Vec3 ankle : planted) hip = reachGround(hip, ankle);
        }
        hip += Math.min(0, dip.go(0, dt));
        localP[Bones.HIPS] = new Vec3(swayX, hipY.go(hip, dt), hipZ.go(depth.go(num(legs, Stance::shift), dt), dt));
        for (int[] link : SPINE_CHAIN) attach(link[0], link[1]);
        keepBalance(num(legs, Stance::hips), wb, Math.max(Math.max(Math.abs(roll), Math.abs(recline)), pinned * 20), dt);
        editTrunk();

        rootQ = Quat.aboutY(yaw).mul(Quat.aboutX(-recline)).mul(Quat.aboutZ(roll));
        double flatness = Math.sin(Math.toRadians(recline));
        // Máy nhìn từ trên xuống thì chân người nằm tụt dưới mép khung vẽ: nâng cả người, bên vẽ hạ khung xuống lại đúng chừng đó.
        raised = 54 * flatness;
        // Gốc của người nằm đặt ở giữa thân (không ở bàn chân) để cả đầu lẫn chân nằm gọn trong khung vẽ.
        Vec3 centre = Quat.aboutY(yaw).rotate(new Vec3(0, 0, LYING_CENTRE * flatness));
        // Nằm ngửa thì nhấc người lên nửa bề dày thân, lưng không lún xuống nệm.
        rootP = new Vec3(centre.x(), lowest + raised + 11 * Math.min(1, Math.abs(recline) / 90), centre.z());
        // Đang tì vào vật thì cả người treo ở hông: hông nằm đúng chỗ ghim, phần còn lại xoay quanh đó.
        double held = Smooth.ease(pinned);
        if (held > 0) rootP = rootP.lerp(pins.hips().add(new Vec3(0, raised, 0)).sub(rootQ.rotate(localP[Bones.HIPS])), held);

        boolean turning = pinned == 0 && Math.abs(yawSpeed) > 35 && wb < 0.2;
        stepping += ((turning ? 1 : 0) - stepping) * Math.min(1, dt * 14);
        turnStep = turning || stepping > 0.02 ? turnStep + dt * 2.4 : 0;

        leg(0, -1, control.footRight() != null ? control.footRight() : vec(legs, Stance::footRight), g == null ? null : g.footRight(), toeRight, num(legs, Stance::kneeRight), dir, dt);
        leg(1, 1, control.footLeft() != null ? control.footLeft() : vec(legs, Stance::footLeft), g == null ? null : g.footLeft(), toeLeft, num(legs, Stance::kneeLeft), dir, dt);

        double lie = Math.min(1, Math.abs(roll) / 90);
        lowest = 0;
        if (lie > 0.001) {
            Quat q = Quat.aboutZ(roll);
            lowest = Double.MAX_VALUE;
            for (int i : new int[]{Bones.HIPS, Bones.HEAD, Bones.SHIN, Bones.SHIN + Bones.SIDE}) {
                lowest = Math.min(lowest, q.rotate(localP[i]).y());
            }
            lowest = -lie * (lowest - 9);
        }
        for (int i : TRUNK) emit(i);
    }

    /** Người nằm được vẽ cao hơn chỗ thật bao nhiêu xentimét. */
    public double raised() { return raised; }

    /** Góc cộng thêm của một xương, tới và đi đều qua lò xo; chưa ai đụng tới thì null. */
    private Vec3 offset(int bone, double dt) {
        Vec3 wanted = control.bones().get(bone);
        Spring.Vector s = offsets.get(bone);
        if (s == null) {
            if (wanted == null) return null;
            s = new Spring.Vector(60, 15.5);
            s.go(Vec3.ZERO, dt);
            offsets.put(bone, s);
        }
        return s.go(wanted != null ? wanted : Vec3.ZERO, dt);
    }

    private static Quat euler(Vec3 a) { return Quat.aboutX(a.x()).mul(Quat.aboutY(a.y()).mul(Quat.aboutZ(a.z()))); }

    private void limit(int bone, int parent, double degrees) {
        localQ[bone] = localQ[parent].mul(localQ[parent].inverse().mul(localQ[bone]).limited(degrees));
    }

    /** Hướng cần quay đầu tới điểm nhìn: (quay, ngẩng) theo độ, so với thân. */
    private Vec3 lookAt(double dt) {
        if (control.look() != null) looked = looked.lerp(control.look(), Math.min(1, dt * 14));
        Vec3 to = toLocal(looked).sub(new Vec3(0, 155, 0));
        double turn = Math.clamp(Math.toDegrees(Math.atan2(to.x(), to.z())), -95.0, 95.0);
        double up = Math.clamp(Math.toDegrees(Math.atan2(to.y(), Math.hypot(to.x(), to.z()))), -40.0, 35.0);
        return new Vec3(turn, -up, 0);
    }

    /**
     * Trọng tâm phần trên phải nằm trên hai bàn chân: cúi ra trước thì hông tự lùi, nghiêng thì hông đẩy ngược.
     * Ngồi, nằm hay đang đi thì chỗ đỡ khác đi nên thôi.
     */
    private void keepBalance(double height, double walking, double lying, double dt) {
        Vec3 right = localP[Bones.FOOT], left = localP[Bones.FOOT + Bones.SIDE];
        Vec3 mass = localP[Bones.HIPS].scale(0.45).add(localP[Bones.CHEST], 0.35).add(localP[Bones.HEAD], 0.2);
        Vec3 push = Vec3.ZERO;
        if (tick > 1) {
            double half = Math.abs(left.x() - right.x()) / 2 + 2;
            double side = mass.x() - (left.x() + right.x()) / 2, front = mass.z() - (left.z() + right.z()) / 2 - 2;
            double grounded = (1 - walking) * Smooth.ease((height - 0.75) / 0.2) * (1 - Math.min(1, lying / 20));
            push = new Vec3(-(side - Math.clamp(side, -half, half)), 0, -(front - Math.clamp(front, -4.0, 4.0))).scale(0.9 * grounded);
        }
        Vec3 shift = balance.go(push, dt);
        localP[Bones.HIPS] = localP[Bones.HIPS].add(shift);
        for (int[] link : SPINE_CHAIN) attach(link[0], link[1]);
    }

    /** Áp nút hông, ngực, đầu: hông dời cả người, còn ngực và đầu thì uốn cột sống cho tới chỗ đó. */
    private void editTrunk() {
        if (edit.holds(Handle.HIPS)) {
            localP[Bones.HIPS] = edit.apply(Handle.HIPS, localP[Bones.HIPS]);
            for (int[] link : SPINE_CHAIN) attach(link[0], link[1]);
        }
        if (edit.holds(Handle.CHEST)) {
            Vec3 pivot = localP[Bones.SPINE], now = localP[Bones.CHEST].sub(localP[Bones.HIPS]);
            Vec3 wanted = edit.apply(Handle.CHEST, localP[Bones.CHEST]).sub(localP[Bones.HIPS]);
            Quat bow = Quat.between(now.normalized(), wanted.normalized()).limited(75);
            // đốt dưới gập ít hơn đốt trên nên lưng cong chứ không gãy một chỗ
            localQ[Bones.SPINE] = Quat.IDENTITY.mix(bow, 0.7).mul(localQ[Bones.SPINE]);
            localQ[Bones.CHEST] = bow.mul(localQ[Bones.CHEST]);
            localQ[Bones.NECK] = bow.mul(localQ[Bones.NECK]);
            localQ[Bones.HEAD] = Quat.IDENTITY.mix(bow, 0.6).mul(localQ[Bones.HEAD]);
            for (int[] link : SPINE_CHAIN) attach(link[0], link[1]);
        }
        if (edit.holds(Handle.HEAD)) {
            Vec3 neck = localP[Bones.NECK], wanted = edit.apply(Handle.HEAD, localP[Bones.HEAD]).sub(neck);
            Quat tip = Quat.between(localP[Bones.HEAD].sub(neck).normalized(), wanted.normalized()).limited(55);
            localQ[Bones.NECK] = Quat.IDENTITY.mix(tip, 0.5).mul(localQ[Bones.NECK]);
            localQ[Bones.HEAD] = tip.mul(localQ[Bones.HEAD]);
            for (int[] link : SPINE_CHAIN) attach(link[0], link[1]);
        }
    }

    /** Độ cao cổ chân khi đế giày chạm đất; giày được dựng treo dưới cổ chân chừng ấy. */
    static double ankle() { return 9; }

    private double reachGround(double hip, Vec3 foot) {
        if (foot == null || foot.y() >= ankle() + 4) return hip; // đang nhấc thì không kéo hông xuống
        double leg = rig.legUpper() + rig.legLower() - 0.15;
        return Math.min(hip, foot.y() + 4 + Math.sqrt(Math.max(900, leg * leg - foot.z() * foot.z())));
    }

    /** Chân: bàn chân bám đích, gối gập về trước, gót và mũi lăn theo nhịp bước. */
    private void leg(int i, int sd, Vec3 own, Vec3 gait, double toe, double knee, Vec3 dir, double dt) {
        int o = Bones.side(sd);
        Vec3 f = stanceFeet[i].go(own, dt);
        if (gait != null) f = f.lerp(new Vec3(gait.x() - motion.stepInward() + gait.z() * dir.x() * sd, gait.y(),
                gait.z() * dir.z()), walkShare);
        // Chân không chịu lực đưa nhẹ ra trước và khép vào, gối chùng.
        double idle = Math.max(0, -sd * rest01) * Math.min(1, motion.hipShift() / 3);
        f = f.add(new Vec3(-3.2 * idle, 0, 8 * idle));
        double hold = Math.clamp(footHold[i].go((i == 0 ? control.footRight() : control.footLeft()) != null ? 1 : 0, dt), 0.0, 1.0);
        if (hold > 0.001) f = f.add(new Vec3(1.6 * idle, 0, -8 * idle), hold);
        f = feet[i].go(f, dt);
        // Xoay người tại chỗ thì hai chân thay nhau nhấc, không trượt cả đôi.
        double step = Math.max(0, -sd * Math.sin(turnStep * Math.PI * 2)) * Math.min(3.5, Math.abs(yawSpeed) / 45) * stepping;
        f = f.add(new Vec3(0, turnStep > 0 ? step : 0, 0));
        attach(Bones.THIGH + o, Bones.HIPS);
        Vec3 hip = localP[Bones.THIGH + o];
        Vec3 target = footTarget(sd, f, toe);
        if (pinned > 0 && pins.foot(sd) != null) target = target.lerp(toLocal(pins.foot(sd).add(new Vec3(0, raised, 0))), Smooth.ease(pinned));
        Handle footPin = sd < 0 ? Handle.FOOT_R : Handle.FOOT_L, kneePin = sd < 0 ? Handle.KNEE_R : Handle.KNEE_L;
        target = edit.apply(footPin, target);
        double open = splay[i].go(knee * (1 - walkShare), dt);
        Quat outward = Quat.aboutY(sd * open);
        // Ngồi bệt, bàn chân ở ngay trước mặt thì "gập về trước" không còn nghĩa: gối co lên trên, không đổ sang bên.
        double ahead = Smooth.ease((target.sub(hip).normalized().z() - 0.3) / 0.45);
        Vec3 forward = outward.rotate(new Vec3(sd * 0.03, 0.02, 1)).add(new Vec3(0, 1.8 * ahead, 0));
        if (edit.holds(kneePin)) forward = edit.apply(kneePin, hip.add(forward.scale(40))).sub(hip).normalized();
        planted[i] = target;
        target = soften(hip, target, rig.legUpper() + rig.legLower());
        Ik leg = Ik.solve(hip, target, rig.legUpper(), rig.legLower(), forward);
        Vec3 d1 = leg.mid().sub(hip).normalized(), d2 = leg.end().sub(leg.mid()).normalized();
        Vec3 b1 = rest[Bones.SHIN + o].sub(rest[Bones.THIGH + o]).normalized();
        Vec3 b2 = rest[Bones.FOOT + o].sub(rest[Bones.SHIN + o]).normalized();
        Vec3 bh = new Vec3(0, 0, 1).cross(new Vec3(0, -1, 0));
        localQ[Bones.THIGH + o] = Quat.basis(b1, bh.perpendicularTo(b1), d1, leg.hinge().perpendicularTo(d1));
        localQ[Bones.SHIN + o] = Quat.basis(b2, bh.perpendicularTo(b2), d2, leg.hinge().perpendicularTo(d2));
        localP[Bones.SHIN + o] = leg.mid();
        localP[Bones.FOOT + o] = leg.end();
        bend[2 + i] = 1 - d1.dot(d2);
        // mũi chân xoè theo gối nhưng ít hơn; đùi mở thì ống chân cũng đo góc theo hướng mũi chân
        Quat aim = Quat.aboutY(sd * (5 + open * 0.7));
        double back = Math.toDegrees(Math.atan2(-aim.inverse().rotate(d2).z(), -d2.y()));
        double pitch = walkShare > 0.5 ? 0 : Math.clamp(Math.max(0, back - 32) * 1.5, 0.0, 95.0) + Math.clamp(back + 25, -20.0, 0.0);
        localQ[Bones.FOOT + o] = aim.mul(Quat.aboutX(pitch + toe));
        attach(Bones.TOE + o, Bones.FOOT + o);
        localQ[Bones.TOE + o] = aim
                .mul(Quat.aboutX(Math.clamp(pitch + Math.max(0, toe) - 35, 0.0, 60.0) + Math.min(0, toe)));
    }

    /** Chân sắp thẳng hết cỡ thì duỗi chậm dần, không bật thẳng gối đánh cái: chỉ hụt vài milimét. */
    private static Vec3 soften(Vec3 hip, Vec3 foot, double leg) {
        Vec3 way = foot.sub(hip);
        double far = way.length(), from = leg - SOFT;
        return far <= from ? foot : hip.add(way.scale((leg - SOFT * Math.exp((from - far) / SOFT)) / far));
    }

    /** Đặt khớp child vào đúng chỗ của nó trên xương parent. */
    private void attach(int child, int parent) {
        localP[child] = localP[parent].add(localQ[parent].rotate(rest[child].sub(rest[parent])));
    }

    private void emit(int i) {
        worldP[i] = rootP.add(rootQ.rotate(localP[i]));
        worldQ[i] = rootQ.mul(localQ[i]);
    }

    /** Đích của cổ tay và hướng bàn tay muốn chỉ tới (null là tùy tay). */
    private record Want(Vec3 wrist, Vec3 toward) { }

    private Vec3 at(int bone, double x, double y, double z) {
        return localP[bone].add(localQ[bone].rotate(new Vec3(x, y, z)));
    }

    private Want anchored(Vec3 wrist, Vec3 touch) { return new Want(wrist, touch.sub(wrist).normalized()); }

    /** Điểm mà mặt món đồ hướng về: mắt thì là giữa hai mắt, chỗ khác thì đúng điểm bàn tay vẫn chạm. */
    private Vec3 watched(Anchor anchor, int s) {
        if (anchor == Anchor.EYES) return at(Bones.HEAD, 0, 12, 10);
        Want spot = anchor(anchor, s);
        return spot.wrist().add(spot.toward(), PALM);
    }

    private Want anchor(Anchor anchor, int s) {
        return switch (anchor) {
            case CHIN -> anchored(at(Bones.HEAD, s * 6, -11, 12), at(Bones.HEAD, s, 0, 10.5));
            case EYES_ONE_HAND -> anchored(at(Bones.HEAD, s * 7.2, 12, 14), at(Bones.HEAD, s, 25, 11.5));
            case WIPE_TEAR -> anchored(at(Bones.HEAD, s * 9, 6, 13.5), at(Bones.HEAD, s * 4, 17, 11.5));
            case MOUTH -> anchored(at(Bones.HEAD, s * 8.5, -6, 12.5), at(Bones.HEAD, -s * 1.5, 5, 12.5));
            case EYES -> anchored(at(Bones.HEAD, s * 5.8, 12.5, 14), at(Bones.HEAD, s * 3.6, 27, 11.5));
            case NAPE -> anchored(at(Bones.HEAD, s * 6.5, -9, 17), at(Bones.HEAD, s * 1.5, -13, 14));
            case EAR -> anchored(at(Bones.HEAD, s * 10, 2, 14.5), at(Bones.HEAD, s * 8, -1.5, 12.5));
            case HEART -> anchored(at(Bones.CHEST, s * 7, 0, 14), at(Bones.CHEST, -s * 5, 5, 13));
            case HIP -> anchored(at(Bones.HIPS, s * 20, 11, -3), at(Bones.HIPS, s * 11, 6, 9));
            case BELLY -> anchored(at(Bones.HIPS, s * 7, -2, 16), at(Bones.HIPS, -s * 7, -7, 16.5));
            case POCKET -> anchored(at(Bones.HIPS, s * 20, 7, 5), at(Bones.HIPS, s * 16, -6, 9));
            case SCREEN -> {
                int other = Bones.HAND + Bones.side(-s);
                Vec3 screen = localP[other].add(localQ[other].rotate(Bones.armDirection(-s).scale(12).add(Bones.palmDirection(-s), 3.5)));
                // cổ tay đứng về phía mặt kính, chếch xuống dưới và ra ngoài: ngón trỏ chạm kính mà không che màn hình
                Vec3 front = localQ[other].rotate(Bones.palmDirection(-s).scale(8).add(Bones.armDirection(-s), -9));
                yield anchored(screen.add(front).add(localQ[Bones.CHEST].rotate(new Vec3(s * 9, 0, 0))), screen);
            }
            case BACK_HEAD -> anchored(at(Bones.HEAD, s * 10.5, 9, -5), at(Bones.HEAD, 0, 14, -8.5));
            case KNEE -> {
                // nằm trên mặt vải đùi, gần gối: đo vuông góc với đùi nên ngồi, khom hay co chân đều không lún
                Vec3 knee = localP[Bones.SHIN + Bones.side(s)], back = localP[Bones.THIGH + Bones.side(s)].sub(knee).normalized();
                Vec3 up = new Vec3(0, 1, 0.6).perpendicularTo(back);
                yield anchored(knee.add(back, 10).add(up, rig.thigh() + 3.4), knee.add(back, -5).add(up, rig.thigh() + 0.6));
            }
        };
    }

    private Want want(Vec3 offset, Vec3 shoulder, int s) {
        double reach = rig.armUpper() + rig.armLower();
        return new Want(shoulder.add(localQ[Bones.CHEST].rotate(new Vec3(s * offset.x(), offset.y(), offset.z())), reach), null);
    }

    private Want want(Stance.Reach spec, Vec3 shoulder, int s) {
        if (spec.anchor() == null) return want(spec.offset(), shoulder, s);
        Want spot = anchor(spec.anchor(), s);
        if (spec.offset() == null) return spot;
        Vec3 by = spec.offset();
        Quat frame = localQ[spec.anchor() == Anchor.SCREEN ? Bones.HAND + Bones.side(-s) : spec.anchor().onHead() ? Bones.HEAD : Bones.CHEST];
        return new Want(spot.wrist().add(frame.rotate(new Vec3(s * by.x(), by.y(), by.z()))), spot.toward());
    }

    /** Cổ tay phía s phải tới đâu (cm quanh chỗ đứng), null là không ai bảo. Vật bám thì lùi lại một bàn tay để lòng bàn tay chạm vật. */
    private Vec3 reachFor(int s) {
        Pins.Touch touch = control.pins() == null ? null : control.pins().hand(s);
        if (touch == null) return s < 0 ? control.handRight() : control.handLeft();
        Vec3 at = touch.at().add(new Vec3(0, raised, 0));
        if (touch.into() == null) return at;
        Vec3 from = at.sub(worldP[Bones.UPPER_ARM + Bones.side(s)]);
        Vec3 way = touch.fingers() != null ? touch.fingers().scale(PALM) : from, along = way.sub(touch.into().scale(way.dot(touch.into())));
        Vec3 palm = along.length() < 1 ? Vec3.ZERO : along.normalized().scale(Math.min(PALM, along.length()));
        return at.sub(palm.scale(touch.press())).sub(touch.into().scale(2.4 * touch.press()));
    }

    private Vec3 toWorld(Vec3 p) { return rootP.add(rootQ.rotate(p)); }
    Vec3 toLocal(Vec3 p) { return rootQ.inverse().rotate(p.sub(rootP)); }

    /** Tay: cổ tay bám đích, khuỷu tự chọn chỗ thuận mà không lẹm vào thân, xương đòn nhấc theo tay. */
    private void poseArms(double dt) {
        Capsules obstacles = rig.armObstacles(worldP, worldQ);
        arm(-1, arms[0], slot(Part.HAND_RIGHT), obstacles, dt);
        arm(1, arms[1], slot(Part.HAND_LEFT), obstacles, dt);
    }

    private void arm(int s, ArmState state, Slot slot, Capsules obstacles, double dt) {
        int o = Bones.side(s);
        Clip.Sample m = slot.sample;
        Gait.Step g = gaitStep;
        Stance.Reach spot = s < 0 ? m.from().handRight() : m.from().handLeft();
        Stance.Reach next = s < 0 ? m.to().handRight() : m.to().handLeft();
        Vec3 gaitHand = g == null ? null : s < 0 ? g.handRight() : g.handLeft();
        double k = m.blend(), reach = rig.armUpper() + rig.armLower();
        double wa = walkShare * (1 - slot.held); // tay đang bận thì không đánh theo bước

        attach(Bones.CLAVICLE + o, Bones.CHEST);
        Vec3 raw = localP[Bones.CLAVICLE + o].add(localQ[Bones.CHEST].rotate(rest[Bones.UPPER_ARM + o].sub(rest[Bones.CLAVICLE + o])));
        Want x = want(spot, raw, s), y = want(next, raw, s);
        boolean touch = spot.anchor() != null && wa < 0.5;
        Vec3 goal = x.wrist().lerp(y.wrist(), k);
        Vec3 beat = Vec3.ZERO; // phần đánh theo bước, cộng sau lò xo để không bị dập và trễ pha
        if (g != null) {
            // Không nhịp vung nào giống hệt nhịp trước, và hai tay không bằng nhau.
            double life = (s < 0 ? 1 : 0.84) * (1 + 0.22 * Noise.smooth(clock * 0.7, s < 0 ? 21 : 22));
            Vec3 swung = new Vec3(gaitHand.x(), gaitHand.y(), gaitHand.z() * motion.armSwing() * life);
            Vec3 carried = want(g.carry(), raw, s).wrist();
            goal = goal.lerp(carried, wa);
            beat = want(swung, raw, s).wrist().sub(carried).scale(wa);
        }
        // Tay buông không bao giờ bất động: trôi nhẹ, mỗi tay một kiểu.
        double loose = motion.drift() * (1 - walkShare) * (1 - slot.held);
        if (loose > 0) {
            int k0 = s < 0 ? 12 : 15;
            goal = goal.add(localQ[Bones.CHEST].rotate(new Vec3(s * (0.8 + Noise.smooth(clock * 0.33, k0)),
                    0.8 * Noise.smooth(clock * 0.41, k0 + 1), 1.8 * Noise.smooth(clock * 0.27, k0 + 2))).scale(loose));
        }
        // Đứng nghỉ: tay bên chân rỗi đưa ra trước đùi, tay bên chân trụ lùi nhẹ.
        double side = s * rest01 * Math.min(1, motion.hipShift() / 3) * (1 - slot.held);
        if (side != 0) goal = goal.add(localQ[Bones.CHEST].rotate(new Vec3(s * Math.max(0, side) * 2.4, Math.max(0, -side) * 3,
                side < 0 ? -side * 7 : -side * 3.5)));
        double ordered = Math.clamp(state.reach.go(reachFor(s) != null ? 1 : 0, 0), 0.0, 1.0);
        if (ordered > 0.001) goal = goal.lerp(toLocal(state.reached), ordered);
        if (slot.waiting > 0 && slot.wanted != null) {
            // Lấy đà: trước khi vung đi, tay nhích ngược lại một chút.
            Clip.Sample soon = (control.poses().containsKey(s < 0 ? Part.HAND_RIGHT : Part.HAND_LEFT)
                    ? control.poses().get(s < 0 ? Part.HAND_RIGHT : Part.HAND_LEFT) : slot.wanted).preview();
            Vec3 ahead = want(s < 0 ? soon.from().handRight() : soon.from().handLeft(), raw, s).wrist();
            goal = goal.add(goal.sub(ahead).scale(0.16));
        }
        Vec3 aim = goal.sub(raw);
        Vec3 hand0 = state.hand.go(aim, dt);
        Vec3 lag = aim.sub(hand0); // quãng tay còn phải đi: lớn lúc đang vung, bằng 0 khi đã tới nơi
        Vec3 bow = localQ[Bones.CHEST].rotate(new Vec3(s * 0.8, 0.15, 0.6))
                .scale(motion.arc() * Math.min(20, lag.dot(lag) / (6 + Math.sqrt(lag.dot(lag)))));
        Vec3 wrist = raw.add(hand0.add(state.bow.go(bow, dt))).add(beat);
        double depth = localQ[Bones.CHEST].inverse().rotate(wrist.sub(raw)).z() / reach;

        // Nhịp vai: buông tay thì vai xệ 8 độ; cánh tay nhấc quá 25 độ thì xương đòn nâng theo, cứ 3 độ tay vai góp 1 độ.
        Clip.Sample trunk = slot(Part.TORSO).sample;
        double lift = state.shrug.go(-8 + 41 * Smooth.ease((state.raised - 25) / 130)
                + num(trunk, Stance::shoulders) * (1 - walkShare * (1 - slot(Part.TORSO).held)) + posture.shoulders(), dt)
                + 0.9 * motion.breath() * Math.sin(breath) - s * rest01 * motion.hipTilt() * 0.45 + posture.tremble() * 2 * Math.max(0, Math.sin(clock * 11));
        localQ[Bones.CLAVICLE + o] = localQ[Bones.CHEST].mul(Quat.aboutZ(s * lift)
                .mul(Quat.aboutY(-s * (Math.clamp(depth, 0.0, 1.0) * 16 - Math.clamp(-depth, 0.0, 1.0) * 20))));
        Vec3 shrugged = offset(Bones.CLAVICLE + o, dt);
        if (shrugged != null) localQ[Bones.CLAVICLE + o] = localQ[Bones.CLAVICLE + o].mul(euler(shrugged).limited(30));
        attach(Bones.UPPER_ARM + o, Bones.CLAVICLE + o);

        Handle handPin = s < 0 ? Handle.HAND_R : Handle.HAND_L, elbowPin = s < 0 ? Handle.ELBOW_R : Handle.ELBOW_L;
        // Tay đã ghim thì đi đúng chỗ người dựng muốn, không tự né thân nữa.
        Pins.Touch grip = control.pins() == null ? null : control.pins().hand(s);
        state.gripped = Math.clamp(state.gripped + (grip != null ? dt / 0.3 : -dt / 0.3), 0.0, ordered);
        if (grip != null) {
            state.into = grip.into();
            state.along = grip.fingers();
            state.press = grip.press();
        }
        if (state.gripped > 0) {
            // Đã chạm vật thì cổ tay bám đúng chỗ, người có đung đưa tay cũng không trượt đi.
            wrist = wrist.lerp(toLocal(state.reached), Smooth.ease(state.gripped));
            touch |= state.gripped > 0.3;
        }
        if (edit.holds(handPin)) {
            wrist = edit.apply(handPin, wrist);
            touch = true;
        }

        double hanging = Smooth.ease((-(wrist.y() - raw.y()) / reach - 0.6) / 0.3); // tay buông: khuỷu hướng ra sau
        Vec3 shoulder = toWorld(localP[Bones.UPPER_ARM + o]);
        Vec3 old = state.pole;
        Vec3 target = toWorld(wrist);
        Vec3 free = target;
        if (!touch) target = obstacles.pushOut(target, 2.2, 3);
        double flare = spot.anchor() == Anchor.KNEE ? 0.08 : 0.5; // tay để trên đùi thì khuỷu khép vào sườn, không bạnh ra sau lưng
        Vec3 natural = new Vec3(s * Smooth.lerp(Smooth.lerp(flare, Math.min(flare, 0.12), hanging), 0.08, wa), -1, depth < 0 ? -0.2 : -0.5).normalized(); // đang đi, chạy thì khuỷu ép sát sườn
        Vec3 preferred = rootQ.mul(localQ[Bones.CHEST]).rotate(elbow(spot, natural, s).lerp(elbow(next, natural, s), k).normalized());
        Vec3 pole = ArmPlanner.elbowPole(shoulder, target, preferred, old, obstacles, rig.armUpper(), rig.armLower());
        if (old != null) pole = old.lerp(pole, 1 - Math.exp(-dt * 13)).normalized();
        state.pole = pole;
        if (edit.holds(elbowPin)) {
            Vec3 elbow = edit.apply(elbowPin, toLocal(shoulder.add(pole, rig.armUpper())));
            pole = toWorld(elbow).sub(shoulder).normalized();
        }
        boolean resting = grip != null && grip.into() != null && grip.press() >= 1 && state.gripped >= 1; // đã tì hẳn vào vật thì giữ đúng chỗ
        if (!touch) target = ArmPlanner.clearForearm(shoulder, target, pole, obstacles, rig.armUpper(), rig.armLower());
        else if (!resting) target = ArmPlanner.clearForearm(shoulder, target, pole, rig.thighs(worldP), rig.armUpper(), rig.armLower()); // tay đặt lên người vẫn không được lún vào quần
        if (!resting && state.finger != null) { // cả bàn tay cũng nằm ngoài mặt vải, kể cả lúc đang đưa từ chỗ này sang chỗ khác
            Vec3 tip = target.add(rootQ.rotate(state.finger), 8);
            target = target.add(rig.thighs(worldP).pushOut(tip, 0.8, 2).sub(tip));
        }
        // Tay chống xuống đất: cổ tay dừng trên mặt nền một bề dày bàn tay, càng sát nền thì bàn tay càng nằm bẹt ra.
        double flatOut = raised / 54; // đang nằm thì tay để theo dáng nằm
        double gap = target.y() - raised, down = grip != null || touch || state.held != null || wa > 0.5 || flatOut > 0.4 ? 0 : 1 - Smooth.ease((gap - PALM_FLOOR) / 9);
        state.floor += (down - state.floor) * (1 - Math.exp(-dt * 12));
        if (gap < PALM_FLOOR) target = target.add(new Vec3(0, (PALM_FLOOR - gap) * state.floor, 0));
        // Né thân cũng phải từ tốn: đổi từ "đang chạm" sang "đang né" không được làm tay bật đi.
        target = free.add(rootQ.rotate(state.clear.go(rootQ.inverse().rotate(target.sub(free)), dt)));
        state.firm = Math.clamp(state.firm + (resting ? dt : -dt) / 0.15, 0.0, 1.0);
        Vec3 need = offThighs(shoulder, target, pole, state.finger).sub(target).scale(1 - Smooth.ease(state.firm));
        state.guard = toward(state.guard, rootQ.inverse().rotate(need), GUARD_SPEED * dt, 1 - Math.exp(-dt * 30));
        target = target.add(rootQ.rotate(state.guard));

        Ik arm = Ik.solve(localP[Bones.UPPER_ARM + o], toLocal(target), rig.armUpper(), rig.armLower(), rootQ.inverse().rotate(pole));
        Vec3 d0 = Bones.armDirection(s);
        Vec3 h0 = new Vec3(0, 0, -1).cross(d0).perpendicularTo(d0);
        Vec3 d1 = arm.mid().sub(localP[Bones.UPPER_ARM + o]).normalized(), d2 = arm.end().sub(arm.mid()).normalized();
        state.raised = Math.toDegrees(Math.acos(Math.clamp(-localQ[Bones.CHEST].inverse().rotate(d1).y(), -1.0, 1.0)));
        bend[s < 0 ? 0 : 1] = 1 - d1.dot(d2);
        localQ[Bones.UPPER_ARM + o] = Quat.basis(d0, h0, d1, arm.hinge().perpendicularTo(d1));
        localQ[Bones.FOREARM + o] = Quat.basis(d0, h0, d2, arm.hinge().perpendicularTo(d2));
        localP[Bones.FOREARM + o] = arm.mid();
        localP[Bones.HAND + o] = arm.end();
        localP[Bones.DELTOID + o] = localP[Bones.UPPER_ARM + o];
        localQ[Bones.DELTOID + o] = Quat.between(localQ[Bones.CLAVICLE + o].rotate(d0), d1).mul(localQ[Bones.CLAVICLE + o]);

        // Tay buông thì lòng bàn tay quay vào đùi; chạm mặt, ngực thì quay vào chỗ chạm.
        Vec3 aimed;
        if (x.toward() != null || y.toward() != null) {
            Vec3 a = x.toward() != null ? x.toward() : d2, b = y.toward() != null ? y.toward() : d2;
            aimed = a.lerp(b, k).lerp(d2, g != null ? wa : 0);
        } else aimed = d2.add(new Vec3(0, -0.25, 0));
        if (state.gripped > 0) aimed = aimed.normalized().lerp(d2, Smooth.ease(state.gripped)); // đang đưa tay tới vật: cổ tay thả thẳng
        Vec3 trail = lag.scale(motion.wrist() / reach * (touch ? 0 : 1.4));
        Vec3 dir = state.direction.go(aimed.normalized().sub(trail).normalized(), dt).normalized();
        Vec3 facing;
        if (touch && spot.anchor() != null && spot.anchor() != Anchor.HIP) {
            facing = spot.anchor() == Anchor.KNEE ? new Vec3(0, -1, 0)
                    : spot.anchor() == Anchor.POCKET ? localQ[Bones.HIPS].rotate(new Vec3(-s, 0, -0.3))
                    : spot.anchor() == Anchor.SCREEN ? localQ[Bones.HAND + Bones.side(-s)].rotate(Bones.palmDirection(-s).scale(-1))
                    : spot.anchor() == Anchor.BACK_HEAD ? localQ[Bones.HEAD].rotate(new Vec3(-s * 0.2, 0.1, 1))
                    : localQ[spot.anchor().onHead() ? Bones.HEAD : Bones.CHEST].rotate(new Vec3(-s * 0.25, 0.1, -1));
        } else {
            Vec3 inward = localQ[Bones.FOREARM + o].rotate(Bones.palmDirection(s))
                    .lerp(localQ[Bones.CHEST].rotate(new Vec3(-s, 0, -0.15)), Math.clamp(-d1.y(), 0.0, 1.0) * 0.85);
            // Cẳng tay dựng lên thì xòe lòng bàn tay ra trước; đang đưa lên mặt thì quay dần về mặt ngay trên đường đi.
            facing = next.anchor() != null && next.anchor().onHead()
                    ? inward.lerp(localQ[Bones.HEAD].rotate(new Vec3(-s * 0.25, 0.1, -1)), Smooth.ease(k * 1.6))
                    : inward.lerp(localQ[Bones.CHEST].rotate(new Vec3(-s * 0.25, 0, 1)), Smooth.ease(d2.y() * 1.6));
        }
        // Đang cầm món gì để xem: bẻ cổ tay cho mặt món đó vuông góc với hướng nhìn, đầu nghiêng thì tay xoay theo.
        double shown = ((spot.facing() != null ? 1 - k : 0) + (next.facing() != null ? k : 0)) * (1 - wa) * (1 - Smooth.ease(state.gripped));
        if (shown > 0) {
            Anchor at = next.facing() != null ? next.facing() : spot.facing();
            Vec3 look = watched(at, s).sub(localP[Bones.HAND + o]).normalized();
            Vec3 upright = localQ[Bones.HEAD].rotate(new Vec3(-s * 0.15, 1, 0)).perpendicularTo(look);
            if (state.held != null) { // món đặt chéo trong tay thì bàn tay xoay bù, để món vẫn đứng thẳng trước mắt
                double lie = Math.toRadians(state.held.turn().z());
                upright = upright.scale(Math.cos(lie)).sub(upright.cross(look).scale(s * Math.sin(lie)));
            }
            dir = dir.normalized().lerp(upright, shown).normalized();
            facing = facing.normalized().lerp(look, shown);
        }
        // Cầm ly: ngón cái ở trên, bàn tay nằm ngang nên ly đứng thẳng; uống thì cả ly ngả về phía mặt.
        double level = ((spot.level() != null ? 1 - k : 0) + (next.level() != null ? k : 0)) * (1 - wa * 0.5) * (1 - Smooth.ease(state.gripped));
        if (level > 0) {
            double tip = Smooth.lerp(spot.level() != null ? spot.level() : next.level(), next.level() != null ? next.level() : spot.level(), k);
            Vec3 above = rootQ.inverse().rotate(new Vec3(0, 1, 0)), face = at(Bones.HEAD, 0, 4, 9).sub(localP[Bones.HAND + o]).perpendicularTo(above);
            Vec3 thumb = above.scale(Math.cos(Math.toRadians(tip))).add(face, Math.sin(Math.toRadians(tip)));
            Vec3 along = d2.add(localQ[Bones.CHEST].rotate(new Vec3(-s * 0.35, 0, 0))).perpendicularTo(thumb);
            dir = dir.normalized().lerp(along, level).normalized();
            facing = facing.normalized().lerp(thumb.cross(along).scale(-s), level);
        }
        double pressed = Smooth.ease(state.gripped) * state.press;
        if (pressed > 0 && state.into != null) {
            Vec3 into = rootQ.inverse().rotate(state.into), way = state.along == null ? d2 : rootQ.inverse().rotate(state.along);
            Vec3 along = way.sub(into.scale(way.dot(into)));
            if (along.length() > 0.15) dir = dir.lerp(along.normalized(), pressed).normalized();
            facing = facing.lerp(into, pressed);
        }
        if (state.floor > 0.01) {
            Vec3 ground = rootQ.inverse().rotate(new Vec3(0, -1, 0)), out = localQ[Bones.CHEST].rotate(new Vec3(s * 0.75, 0, shoulder.sub(target).dot(rootQ.rotate(new Vec3(0, 0, 1))) > 0 ? -0.65 : 0.65));
            dir = dir.normalized().lerp(out.perpendicularTo(ground).add(ground, 0.1), state.floor).normalized();
            facing = facing.normalized().lerp(ground, state.floor);
        }
        // Cổ tay chỉ bẻ được chừng 58 độ so với cẳng tay khi thả lỏng; chống tay, tì vào vật thì bị ép gập thêm.
        // Tay buông không thì cổ tay gần như thẳng theo cẳng tay; chỉ khi chỉ, cầm, chạm mới bẻ nhiều.
        double idle = touch || state.held != null || x.toward() != null || y.toward() != null ? 0 : (1 - Smooth.ease(state.gripped)) * (1 - level) * (1 - shown);
        dir = Quat.between(d2, dir).limited(Smooth.lerp(58 + 4 * pressed - 38 * idle, 88, state.floor)).rotate(d2);
        // Hướng ngón và lòng bàn tay chỉ xoay được có chừng mỗi nhịp: hai đích ngược nhau cũng không làm bàn tay lật phắt.
        dir = state.finger = toward(state.finger, dir, 600 * dt);
        Vec3 wantPalm = state.palm.go(facing, dt).normalized().perpendicularTo(dir);
        Vec3 palm = state.flat = state.flat == null ? wantPalm
                : toward(state.flat.perpendicularTo(dir), wantPalm, 600 * dt).perpendicularTo(dir);
        // Gập lòng, gập mu thì được nhiều, còn lệch ngang về phía ngón cái hay ngón út thì cổ tay người chỉ chừng 25 độ.
        Vec3 across = dir.cross(palm);
        double aside = Math.toDegrees(Math.atan2(d2.dot(across), Math.hypot(d2.dot(dir), d2.dot(palm))));
        dir = state.finger = Quat.about(palm, Math.clamp(aside, -WRIST_ASIDE, WRIST_ASIDE) - aside).rotate(dir);
        Quat hand = Quat.basis(d0, Bones.palmDirection(s), dir, palm);
        Vec3 bent = offset(Bones.HAND + o, dt);
        if (bent != null) hand = hand.mul(euler(bent).limited(60));
        localQ[Bones.HAND + o] = hand;
        // Xương phụ cẳng tay nhận phần lớn độ xoắn của bàn tay.
        localP[Bones.FOREARM_TWIST + o] = localP[Bones.FOREARM + o];
        double twist = localQ[Bones.FOREARM + o].twistTo(Quat.between(dir, d2).mul(hand), d2);
        localQ[Bones.FOREARM_TWIST + o] = Quat.about(d2, Math.clamp(twist, -150.0, 150.0) * 0.85).mul(localQ[Bones.FOREARM + o]);

        Vec3 thumb0 = s < 0 ? m.from().thumbRight() : m.from().thumbLeft(), thumb1 = s < 0 ? m.to().thumbRight() : m.to().thumbLeft();
        Vec3 thumb = thumb0 == null || thumb1 == null ? k < 0.5 ? thumb0 : thumb1 : thumb0.lerp(thumb1, k);
        double curl = s < 0 ? Smooth.lerp(m.from().gripRight(), m.to().gripRight(), k) : Smooth.lerp(m.from().gripLeft(), m.to().gripLeft(), k);
        double point = s < 0 ? Smooth.lerp(m.from().pointRight(), m.to().pointRight(), k)
                : Smooth.lerp(m.from().pointLeft(), m.to().pointLeft(), k);
        fingers(s, o, hand, state.curl.go((g != null ? Smooth.lerp(curl, g.grip(), wa) : curl)
                + motion.wrist() * Math.min(0.3, Math.sqrt(lag.dot(lag)) / 45), dt), state.point.go(point * (1 - wa), dt), state, wa > 0.5 ? null : thumb, dt);
        for (int i : ARM) emit(i + o);
    }

    /** Khuỷu muốn chĩa về đâu theo ngực: dáng có dặn thì nghe, không thì buông tự nhiên. */
    private static Vec3 elbow(Stance.Reach spec, Vec3 natural, int s) {
        return spec.elbow() == null ? natural : new Vec3(s * spec.elbow().x(), spec.elbow().y(), spec.elbow().z()).normalized();
    }

    /** Nhích dần tới đích, mỗi nhịp không quá một quãng: điểm thoát có đổi bên thì tay cũng không nảy. */
    private static Vec3 toward(Vec3 now, Vec3 goal, double most, double share) {
        Vec3 step = goal.sub(now).scale(share);
        double length = step.length();
        return now.add(length > most ? step.scale(most / length) : step);
    }

    /** Lò xo né có độ trễ, nên chốt lại lần cuối: cẳng tay và bàn tay nằm ngoài mặt vải đùi dù đang đưa nhanh. */
    private Vec3 offThighs(Vec3 shoulder, Vec3 wrist, Vec3 pole, Vec3 finger) {
        Capsules thighs = rig.thighs(worldP);
        for (int i = 0; i < 3; i++) {
            wrist = ArmPlanner.clearForearm(shoulder, wrist, pole, thighs, rig.armUpper(), rig.armLower());
            if (finger == null) continue;
            Vec3 tip = wrist.add(rootQ.rotate(finger), 8);
            wrist = wrist.add(thighs.pushOut(tip, 1, 2).sub(tip));
        }
        return wrist;
    }

    private static Vec3 toward(Vec3 now, Vec3 goal, double degrees) {
        return now == null || degrees <= 0 ? goal : Quat.between(now, goal).limited(degrees).rotate(now);
    }

    private void fingers(int s, int o, Quat hand, double curl, double point, ArmState state, Vec3 thumb, double dt) {
        Vec3 d0 = Bones.armDirection(s), axis = d0.cross(Bones.palmDirection(s));
        double loose = Math.max(curl, point * 0.95), index = curl * (1 - point);
        double[][] bend = new double[4][];
        bend[0] = new double[]{index * 74, index * 92 + 3, index * 55 + 2};
        double[] share = {1, 1.13, 1.24};
        for (int i = 0; i < 3; i++) {
            double q = Math.min(1.04, loose * Smooth.lerp(share[i], 1, loose));
            bend[i + 1] = new double[]{q * 78, q * 94 + 4, q * 58 + 3};
        }
        // đang cầm món đồ thì ngón khép theo đúng hình món đó; vừa buông thì giữ dáng cũ rồi mới duỗi ra
        double holding = Math.clamp(state.wrap.go(state.held != null ? 1 : 0, dt), 0.0, 1.0);
        if (state.held != null && !state.held.equals(state.shaped)) {
            state.shaped = state.held;
            state.grasp = Grasp.curls(state.held, rig.hand(), bend);
        }
        if (thumb == null && state.held != null) thumb = state.held.thumb();
        int[][] bones = {{Bones.I1, Bones.I2, Bones.I3}, {Bones.F1, Bones.F2, Bones.F3}, {Bones.R1, Bones.R2, Bones.R3}, {Bones.K1, Bones.K2, Bones.K3}};
        for (int i = 0; i < 4; i++) {
            for (int j = 0; j < 3; j++) {
                double angle = state.grasp == null ? bend[i][j] : Smooth.lerp(bend[i][j], state.grasp[i][j], holding);
                if (j > 0) curlBone(bones[i][j] + o, bones[i][j - 1] + o, axis, angle);
                else { // mô hình gốc xoè ngón như nan quạt: khép gốc ngón về phía ngón giữa
                    angle += wave(s, i) * (1 - holding);
                    Quat together = Quat.about(Bones.palmDirection(s), -0.75 * fan(bones[i], bones[1], o, s) * (1 - holding) * (1 - 0.45 * state.floor));
                    localQ[bones[i][0] + o] = localQ[Bones.HAND + o].mul(together).mul(Quat.about(axis, angle));
                    attach(bones[i][0] + o, Bones.HAND + o);
                }
            }
        }
        Quat folded = Quat.about(d0, s * loose * 38).mul(Quat.about(axis, loose * 22)), bent = folded.mul(Quat.about(axis, loose * 34));
        double k = Math.clamp(state.thumbs.go(thumb != null ? 1 : 0, dt), 0.0, 1.0);
        if (thumb != null) state.thumbAt = state.thumb.go(thumb, dt);
        if (k > 0.001 && state.thumbAt != null) {
            // Ngón cái với tới một điểm trên bàn tay: gốc và khớp giải như cánh tay, móng quay ra ngoài.
            HandShape shape = new HandShape(s, rest[Bones.HAND + o], rig.hand());
            Vec3 root = rest[Bones.THUMB + o], joint = rest[Bones.THUMB2 + o], tip = shape.at(HandShape.THUMB.joints()[3]);
            Vec3 side = new Vec3(0, 0, 1), out = Bones.palmDirection(s), nail = side.scale(0.75).add(out, -0.66), up = out.add(side, 0.35);
            Vec3 first = joint.sub(root), second = tip.sub(joint);
            Ik ik = Ik.solve(root, shape.at(state.thumbAt.x(), state.thumbAt.y(), state.thumbAt.z()), first.length(), second.length(), side.add(out, 0.6));
            Vec3 a = ik.mid().sub(root).normalized(), b = ik.end().sub(ik.mid()).normalized();
            folded = folded.mix(Quat.basis(first.normalized(), nail.perpendicularTo(first.normalized()), a, up.perpendicularTo(a)), k);
            bent = bent.mix(Quat.basis(second.normalized(), nail.perpendicularTo(second.normalized()), b, up.perpendicularTo(b)), k);
        }
        localQ[Bones.THUMB + o] = hand.mul(folded);
        attach(Bones.THUMB + o, Bones.HAND + o);
        localQ[Bones.THUMB2 + o] = hand.mul(bent);
        attach(Bones.THUMB2 + o, Bones.THUMB + o);
    }

    /** Góc (độ) ngón này lệch khỏi ngón giữa quanh trục lòng bàn tay, đo trên mô hình gốc. */
    private double fan(int[] finger, int[] middle, int o, int s) {
        Vec3 palm = Bones.palmDirection(s);
        Vec3 a = rest[finger[1] + o].sub(rest[finger[0] + o]).perpendicularTo(palm), m = rest[middle[1] + o].sub(rest[middle[0] + o]).perpendicularTo(palm);
        return Math.toDegrees(Math.atan2(m.cross(a).dot(palm), m.dot(a)));
    }

    private double wave(int s, int k) { return 2 * Math.sin(clock * 0.9 + k + s); }

    private void curlBone(int bone, int from, Vec3 axis, double degrees) {
        localQ[bone] = localQ[from].mul(Quat.about(axis, degrees));
        attach(bone, from);
    }

    private void pack() {
        for (int i = 0; i < Bones.COUNT; i++) {
            Quat q = worldQ[i];
            Vec3 b = rest[i] == null ? Vec3.ZERO : rest[i];
            Vec3 t = worldP[i].sub(q.rotate(b)).scale(0.5);
            double x = q.x(), y = q.y(), z = q.z(), w = q.w();
            int k = i * 8;
            dual[k] = (float) x;
            dual[k + 1] = (float) y;
            dual[k + 2] = (float) z;
            dual[k + 3] = (float) w;
            // Phần dịch chuyển: (t/2, 0) * q.
            dual[k + 4] = (float) (t.x() * w + t.y() * z - t.z() * y);
            dual[k + 5] = (float) (t.y() * w - t.x() * z + t.z() * x);
            dual[k + 6] = (float) (t.z() * w + t.x() * y - t.y() * x);
            dual[k + 7] = (float) (-t.x() * x - t.y() * y - t.z() * z);
        }
    }

    /** Gió làm lay tóc; người đứng yên ở gốc nên đà di chuyển đổi thành gió ngược. */
    Vec3 wind(double power) {
        double t = clock, turn = Math.toRadians(yaw);
        double blow = gust * (0.72 + 0.2 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 5.7 + 1.3));
        return new Vec3(Math.sin(t * 1.7) * power * 0.5 + Math.sin(t * 0.6) * power - moveX * 2.6 + blow * Math.cos(turn), power * 0.1 + Math.abs(blow) * 0.12,
                -power * 0.6 * (1 + 0.5 * Math.sin(t * 2.9)) - moveZ * 2.6 + blow * Math.sin(turn));
    }

    private void sway(double dt) {
        hair.step(worldP[Bones.HEAD].add(worldQ[Bones.HEAD].rotate(new Vec3(0, 3, -5))), dt, wind(14));
    }
}

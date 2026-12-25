package dev.paperstage.actor.body;

import dev.paperstage.math.Quat;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Nắn một khung tư thế bằng cách kéo khớp hay xoay khớp trên người đang đứng.
 * Kết quả ghi bằng số đo theo tỉ lệ cơ thể (tay theo chiều dài tay, hông theo chiều dài chân) chứ không phải xentimét của riêng người mẫu,
 * nên cử chỉ nắn trên người này thì người cao thấp, mập ốm nào cũng làm lại được.
 */
public final class Sculptor {
    /** Khớp xoay được từng độ như xoay khớp búp bê. */
    public enum Joint {
        HIPS, CHEST, HEAD, SHOULDER_R, SHOULDER_L, ELBOW_R, ELBOW_L, HIP_R, HIP_L, KNEE_R, KNEE_L, ANKLE_R, ANKLE_L;

        public static Joint named(String name) {
            for (Joint j : values()) if (j.name().equalsIgnoreCase(name)) return j;
            throw new IllegalArgumentException("Không có khớp '" + name + "', hiện có: "
                    + String.join(", ", java.util.Arrays.stream(values()).map(j -> j.name().toLowerCase(java.util.Locale.ROOT)).toList()));
        }

        int side() { return name().endsWith("_R") ? -1 : 1; }

        int bone() {
            int o = Bones.side(side());
            return switch (this) {
                case HIPS -> Bones.HIPS;
                case CHEST -> Bones.CHEST;
                case HEAD -> Bones.HEAD;
                case SHOULDER_R, SHOULDER_L -> Bones.UPPER_ARM + o;
                case ELBOW_R, ELBOW_L -> Bones.FOREARM + o;
                case HIP_R, HIP_L -> Bones.THIGH + o;
                case KNEE_R, KNEE_L -> Bones.SHIN + o;
                case ANKLE_R, ANKLE_L -> Bones.FOOT + o;
            };
        }
    }

    private final BodyAnimator body;
    private final Rig rig;
    /** Khớp đang cầm: số độ luôn tính từ lúc bắt đầu cầm, xoay qua xoay lại không bị cộng dồn sai số. */
    private Joint held;
    private Map<String, Object> before;
    private Map<Handle, Vec3> stood;

    Sculptor(BodyAnimator body, Rig rig) {
        this.body = body;
        this.rig = rig;
    }

    /** Chỗ của một khớp, cm quanh chỗ đứng. */
    public Vec3 where(Joint joint) { return body.position(joint.bone()); }

    public Vec3 where(Handle handle) { return body.position(handle.bone); }

    /** Đưa nút tới một điểm (cm quanh chỗ đứng); bàn chân kia và mọi thứ khác đứng yên. */
    public void place(Map<String, Object> frame, Handle handle, Vec3 to) { set(frame, handle, body.toLocal(to)); }

    private void set(Map<String, Object> frame, Handle handle, Vec3 to) {
        int s = handle.name().endsWith("_R") ? -1 : 1;
        String side = s < 0 ? "Right" : "Left";
        double leg = rig.legUpper() + rig.legLower() - 0.15;
        switch (handle) {
            case HIPS -> {
                double[] sway = three(frame, "sway");
                sway[0] = clamp(to.x(), 22);
                frame.put("hips", round(Math.clamp((to.y() - BodyAnimator.ankle() - 4) / leg, 0.12, 1.03)));
                frame.put("shift", round(clamp(to.z(), 45)));
                put(frame, "sway", sway);
            }
            case CHEST -> {
                Vec3 v = to.sub(body.local(Bones.HIPS));
                double[] torso = three(frame, "torso");
                torso[0] = Math.clamp(degrees(v.z(), v.y()) / 0.6, -35, 95);
                torso[2] = Math.clamp(degrees(v.x(), Math.max(8, v.y())) * 1.6, -55, 55);
                put(frame, "torso", torso);
            }
            case HEAD -> {
                Vec3 v = to.sub(body.local(Bones.NECK));
                double[] head = three(frame, "head");
                head[0] = Math.clamp(degrees(v.z(), v.y()) * 1.6 - three(frame, "torso")[0] * 0.9, -40, 50);
                head[2] = Math.clamp(-degrees(v.x(), v.y()) * 1.6, -35, 35);
                put(frame, "head", head);
            }
            case FOOT_R, FOOT_L -> {
                double toe = Math.max(0, number(frame, "toe" + side, 0));
                put(frame, "foot" + side, new double[]{s * to.x() - 9.2, Math.max(0, to.y() - BodyAnimator.ankle() - toe * 0.17), to.z() + 1 - toe * 0.06});
            }
            case KNEE_R, KNEE_L -> {
                Vec3 v = to.sub(body.local(Bones.THIGH + Bones.side(s)));
                frame.put("knee" + side, round(Math.clamp(degrees(s * v.x(), Math.max(6, v.z())), -25, 80)));
            }
            case HAND_R, HAND_L -> {
                int o = Bones.side(s);
                Vec3 v = body.localTurn(Bones.CHEST).inverse().rotate(to.sub(body.shoulder(s))).scale(1 / (rig.armUpper() + rig.armLower()));
                double far = v.length();
                if (far > 0.995) v = v.scale(0.995 / far);
                Map<String, Object> reach = reach(frame, "hand" + side);
                reach.remove("on");
                reach.remove("by");
                reach.put("at", list(s * v.x(), v.y(), v.z()));
                frame.put("hand" + side, reach);
            }
            case ELBOW_R, ELBOW_L -> {
                Vec3 v = body.localTurn(Bones.CHEST).inverse().rotate(to.sub(body.shoulder(s))).normalized();
                Map<String, Object> reach = reach(frame, "hand" + side);
                reach.put("elbow", list(s * v.x(), v.y(), v.z()));
                frame.put("hand" + side, reach);
            }
        }
    }

    /** Bắt đầu cầm một khớp để xoay. */
    public void grab(Joint joint, Map<String, Object> frame) {
        held = joint;
        before = copy(frame);
        stood = new EnumMap<>(Handle.class);
        for (Handle h : Handle.values()) stood.put(h, body.local(h.bone));
    }

    public void drop() { held = null; }

    /** Xoay khớp thêm chừng ấy độ quanh một trục của thân (x: gập duỗi, y: xoay, z: dang khép). Phần chi phía dưới đi theo nguyên khối. */
    public void turn(Map<String, Object> frame, Joint joint, char axis, double degrees) {
        if (held != joint) {
            grab(joint, frame);
            held = null;
        }
        frame.clear();
        frame.putAll(copy(before));
        int s = joint.side(), o = Bones.side(s), k = axis == 'x' ? 0 : axis == 'y' ? 1 : 2;
        String side = s < 0 ? "Right" : "Left";
        Handle hand = s < 0 ? Handle.HAND_R : Handle.HAND_L, elbow = s < 0 ? Handle.ELBOW_R : Handle.ELBOW_L;
        Handle foot = s < 0 ? Handle.FOOT_R : Handle.FOOT_L, knee = s < 0 ? Handle.KNEE_R : Handle.KNEE_L;
        Quat q = axis == 'x' ? Quat.aboutX(-degrees) : axis == 'y' ? Quat.aboutY(degrees) : Quat.aboutZ(degrees);
        switch (joint) {
            case HEAD, CHEST -> {
                String key = joint == Joint.HEAD ? "head" : "torso";
                double[] v = three(frame, key);
                int slot = joint == Joint.CHEST && axis == 'y' ? 2 : joint == Joint.CHEST && axis == 'z' ? 1 : k;
                v[slot] = clamp(v[slot] + degrees, 90);
                put(frame, key, v);
            }
            case HIPS -> {
                if (axis == 'x') frame.put("back", round(Math.clamp(number(frame, "back", 0) + degrees, 0, 90)));
                else {
                    double[] v = three(frame, "sway");
                    int slot = axis == 'y' ? 2 : 1;
                    v[slot] = clamp(v[slot] + degrees, 45);
                    put(frame, "sway", v);
                }
            }
            case SHOULDER_R, SHOULDER_L -> {
                Vec3 at = body.local(Bones.UPPER_ARM + o);
                set(frame, hand, around(stood.get(hand), at, q));
                set(frame, elbow, around(stood.get(elbow), at, q));
            }
            case ELBOW_R, ELBOW_L -> {
                set(frame, hand, around(stood.get(hand), stood.get(elbow), q));
                set(frame, elbow, stood.get(elbow));
            }
            case HIP_R, HIP_L -> {
                Vec3 at = body.local(Bones.THIGH + o);
                set(frame, foot, around(stood.get(foot), at, q));
                if (axis != 'x') set(frame, knee, around(stood.get(knee), at, q));
            }
            case KNEE_R, KNEE_L -> set(frame, foot, around(stood.get(foot), stood.get(knee), axis == 'x' ? Quat.aboutX(degrees) : q));
            case ANKLE_R, ANKLE_L -> frame.put("toe" + side, round(Math.clamp(number(frame, "toe" + side, 0) + degrees, -35, 60)));
        }
    }

    private static Vec3 around(Vec3 p, Vec3 pivot, Quat q) { return pivot.add(q.rotate(p.sub(pivot))); }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> copy(Map<String, Object> frame) {
        Map<String, Object> out = new LinkedHashMap<>();
        frame.forEach((k, v) -> out.put(k, v instanceof Map<?, ?> m ? copy((Map<String, Object>) m) : v instanceof List<?> l ? new ArrayList<>(l) : v));
        return out;
    }

    /** Đích tay ở dạng đầy đủ, dù trong dữ liệu đang ghi tắt bằng tên điểm neo hay ba con số. */
    @SuppressWarnings("unchecked")
    private static Map<String, Object> reach(Map<String, Object> frame, String key) {
        Object now = frame.get(key);
        Map<String, Object> out = new LinkedHashMap<>();
        if (now instanceof Map<?, ?> m) out.putAll((Map<String, Object>) m);
        else if (now instanceof String anchor) out.put("on", anchor);
        else out.put("at", now instanceof List<?> l ? l : list(0.085, -0.97, 0.07));
        return out;
    }

    private static double[] three(Map<String, Object> frame, String key) {
        return frame.get(key) instanceof List<?> l ? l.stream().mapToDouble(v -> ((Number) v).doubleValue()).toArray() : new double[3];
    }

    private static double number(Map<String, Object> frame, String key, double fallback) { return frame.get(key) instanceof Number n ? n.doubleValue() : fallback; }
    private static void put(Map<String, Object> frame, String key, double[] v) { frame.put(key, list(v[0], v[1], v[2])); }
    private static List<Object> list(double x, double y, double z) { return new ArrayList<>(List.of(round(x), round(y), round(z))); }
    private static double round(double v) { return Math.round(v * 1000) / 1000.0; }
    private static double clamp(double v, double most) { return Math.clamp(v, -most, most); }
    private static double degrees(double y, double x) { return Math.toDegrees(Math.atan2(y, x)); }
}

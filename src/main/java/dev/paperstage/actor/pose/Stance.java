package dev.paperstage.actor.pose;

import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

/**
 * Một khung tư thế, chỉ toàn số đo. back = ngả cả người ra sau (90 là nằm ngửa). Góc tính bằng độ: torso = đổ, gập, vặn; head = cúi, quay, nghiêng; sway = hông lệch,
 * hông nghiêng, hông xoay. Chân: (rộng, nhấc, trước) tính bằng cm; toe = kiễng gót (âm là hất mũi chân lên), knee = gối và mũi chân xoè ra ngoài bao nhiêu độ.
 * thumb = chỗ đầu ngón cái chạm tới, tính trên bàn tay đó: [dọc theo ngón, ngang về phía ngón cái, về phía lòng bàn tay] cm; không ghi thì ngón cái khép theo grip.
 */
public record Stance(double hips, double shift, Vec3 torso, Vec3 head, double lie, Reach handRight, Reach handLeft,
                     Vec3 footRight, Vec3 footLeft, double gripRight, double gripLeft, double pointRight, double pointLeft,
                     double shoulders, Vec3 sway, double toeRight, double toeLeft, double kneeRight, double kneeLeft, double back,
                     Vec3 thumbRight, Vec3 thumbLeft) {

    /**
     * Đích của bàn tay: một điểm neo trên người, hoặc vector (ra ngoài, lên, trước) theo chiều dài tay.
     * Có cả hai thì là điểm neo dời đi offset cm: gãi, xoa, vuốt là qua lại quanh một chỗ. Trong dữ liệu: { "on": "BELLY", "by": [0, 3, 0] }.
     * facing là chỗ trên người mà lòng bàn tay quay về, tức món đang cầm hướng mặt về đó: { "at": [0.06, -0.5, 0.5], "facing": "EYES" }.
     * level là giữ món đang cầm đứng thẳng như cầm ly nước, số độ là nghiêng miệng ly về phía mặt: { "on": "MOUTH", "level": 30 }.
     * elbow là khuỷu tay chĩa về đâu (ra ngoài, lên, trước) theo ngực; không ghi thì khuỷu tự buông xuống: { "on": "BACK_HEAD", "elbow": [1, 0.4, 0] }.
     */
    public record Reach(Anchor anchor, Vec3 offset, Anchor facing, Double level, Vec3 elbow) {
        public Reach(Anchor anchor, Vec3 offset) { this(anchor, offset, null, null, null); }

        public static final Reach REST = new Reach(null, new Vec3(0.085, -0.97, 0.07));
    }

    /** Đọc một khung; chỗ nào không ghi thì lấy tư thế đứng thẳng. */
    static Stance read(JsonView f) { return STANDING.with(f); }

    /** Đứng thẳng, hai tay buông. */
    public static final Stance STANDING = new Stance(1.008, 0, Vec3.ZERO, Vec3.ZERO, 0, Reach.REST, Reach.REST,
            new Vec3(-2.4, 0, 1), new Vec3(-2.4, 0, -1), 0.22, 0.22, 0, 0, 0, Vec3.ZERO, 0, 0, 0, 0, 0, null, null);

    /** Tư thế này nhưng sửa vài số đo. */
    public Stance with(JsonView f) {
        double point = f.number("point", pointRight);
        return new Stance(f.number("hips", hips), f.number("shift", shift), vector(f, "torso", torso),
                vector(f, "head", head), f.number("lie", lie), reach(f, "handRight", handRight), reach(f, "handLeft", handLeft),
                vector(f, "footRight", footRight), vector(f, "footLeft", footLeft),
                f.number("gripRight", f.number("grip", gripRight)), f.number("gripLeft", f.number("grip", gripLeft)), f.number("pointRight", point),
                f.number("pointLeft", pointLeft), f.number("shoulders", shoulders), vector(f, "sway", sway),
                f.number("toeRight", toeRight), f.number("toeLeft", toeLeft), f.number("kneeRight", f.number("knees", kneeRight)),
                f.number("kneeLeft", f.number("knees", kneeLeft)), f.number("back", back),
                vector(f, "thumbRight", thumbRight), vector(f, "thumbLeft", thumbLeft));
    }

    /** Soi gương: tay này thành tay kia, nên mọi động tác một tay tự có bản thuận tay trái. */
    Stance mirrored() {
        return new Stance(hips, shift, flip(torso), flip(head), lie, handLeft, handRight, footLeft, footRight,
                gripRight, gripLeft, 0, pointRight, shoulders, sway.scale(-1), toeLeft, toeRight, kneeLeft, kneeRight, back, thumbLeft, thumbRight);
    }

    private static Vec3 flip(Vec3 v) { return new Vec3(v.x(), -v.y(), -v.z()); }

    private static Vec3 vector(JsonView f, String key, Vec3 fallback) { return f.has(key) ? f.vector(key) : fallback; }

    private static Reach reach(JsonView f, String key, Reach fallback) {
        Object value = f.map().get(key);
        if (value == null) return fallback;
        if (value instanceof String name) return new Reach(Anchor.valueOf(name), null);
        if (value instanceof java.util.Map<?, ?>) {
            JsonView v = f.child(key);
            Anchor facing = v.has("facing") ? Anchor.valueOf(v.text("facing", "")) : null;
            Double level = v.has("level") ? (Double) v.number("level", 0) : null;
            Vec3 elbow = v.has("elbow") ? v.vector("elbow") : null;
            if (v.has("at")) return new Reach(null, v.vector("at"), facing, level, elbow);
            return new Reach(Anchor.valueOf(v.text("on", "")), v.has("by") ? v.vector("by") : null, facing, level, elbow);
        }
        return new Reach(null, f.vector(key));
    }
}

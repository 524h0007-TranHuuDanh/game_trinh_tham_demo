package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FacePose;

import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;

/** Bàn chỉnh cơ mặt: đứng trên một biểu cảm gốc, mạnh nhẹ amount lần, rồi ghim từng cơ vào mức riêng. */
public final class FaceRig {
    private final Expression base;
    private final double amount;
    private final double time;
    private final Map<FaceChannel, double[]> pins = new EnumMap<>(FaceChannel.class);

    /** time: đang xem khung hình ở giây nào, với biểu cảm có chuyển động. */
    public FaceRig(Expression base, double amount, double time) {
        this.base = base;
        this.amount = Math.clamp(amount, 0.0, 2.0);
        this.time = time;
    }

    /** Cùng các cơ đã ghim nhưng đứng trên gốc khác. */
    public FaceRig on(Expression other, double newAmount, double newTime) {
        FaceRig out = new FaceRig(other, newAmount, newTime);
        out.pins.putAll(pins);
        return out;
    }

    public Expression base() { return base; }
    public double amount() { return amount; }
    public double time() { return time; }

    public void pin(FaceChannel c, double left, double right) {
        pins.put(c, new double[]{Math.clamp(left, c.low(), c.high()), Math.clamp(right, c.low(), c.high())});
    }

    public void free(FaceChannel c) { pins.remove(c); }
    public void freeAll() { pins.clear(); }

    public Look look() {
        Look from = base.look(time).scaled(amount);
        FacePose face = from.face().copy();
        pins.forEach((c, v) -> {
            face.set(c, 0, v[0]);
            face.set(c, 1, v[1]);
        });
        return new Look(face, from.posture());
    }

    /** Các cơ đang ghim, theo dạng ghi vào dữ liệu. */
    public Map<String, Object> muscles() {
        Map<String, Object> out = new LinkedHashMap<>();
        pins.forEach((c, v) -> out.put(c.key, Look.json(v[0], v[1])));
        return out;
    }
}

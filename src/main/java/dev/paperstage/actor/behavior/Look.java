package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FacePose;
import dev.paperstage.actor.pose.Posture;
import dev.paperstage.storage.JsonView;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** Một vẻ mặt đứng yên: mức co của mọi cơ và dáng người đi kèm. */
public record Look(FacePose face, Posture posture) {
    private static final int FACE = FaceChannel.values().length * 2;

    /** Mạnh lên hay nhẹ đi k lần so với mặt lúc nghỉ. */
    Look scaled(double k) {
        if (k == 1) return this;
        FacePose out = new FacePose();
        for (FaceChannel c : FaceChannel.values()) {
            for (int s = 0; s < 2; s++) out.set(c, s, limit(c, c.rest() + (face.get(c, s) - c.rest()) * k));
        }
        return new Look(out, posture.scaled(k));
    }

    /** Đè mức riêng lên vài cơ: một số cho cả hai bên, hoặc [trái, phải] theo màn hình. */
    Look with(JsonView muscles) {
        if (muscles.map().isEmpty()) return this;
        FacePose out = face.copy();
        muscles.map().forEach((key, value) -> {
            FaceChannel c = FaceChannel.of((String) key);
            double[] sides = sides(c, value);
            out.set(c, 0, sides[0]);
            out.set(c, 1, sides[1]);
        });
        return new Look(out, posture);
    }

    /** Những cơ khác với other, theo đúng dạng mà with đọc được. */
    public Map<String, Object> difference(Look other) {
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        for (FaceChannel c : FaceChannel.values()) {
            double a = face.get(c, 0), b = face.get(c, 1);
            if (Math.abs(a - other.face.get(c, 0)) < 0.005 && Math.abs(b - other.face.get(c, 1)) < 0.005) continue;
            out.put(c.key, json(a, b));
        }
        return out;
    }

    /** Hai bên bằng nhau thì ghi một số cho gọn. */
    public static Object json(double left, double right) {
        double a = Math.round(left * 100) / 100.0, b = Math.round(right * 100) / 100.0;
        return a == b ? (Object) a : List.of(a, b);
    }

    private static double[] sides(FaceChannel c, Object value) {
        List<?> pair = value instanceof List<?> l ? l : Arrays.asList(value, value);
        if (pair.size() != 2 || !(pair.get(0) instanceof Number a) || !(pair.get(1) instanceof Number b)) {
            throw new IllegalArgumentException("Cơ " + c.key + " cần một số hoặc [trái, phải]");
        }
        return new double[]{limit(c, a.doubleValue()), limit(c, b.doubleValue())};
    }

    private static double limit(FaceChannel c, double v) { return Math.clamp(v, Math.min(c.low(), -1), Math.max(c.high(), 1.4)); }

    double[] numbers() {
        double[] out = Arrays.copyOf(face.raw(), FACE + Posture.SIZE);
        System.arraycopy(posture.numbers(), 0, out, FACE, Posture.SIZE);
        return out;
    }

    static Look of(double[] v) {
        FacePose face = new FacePose();
        for (FaceChannel c : FaceChannel.values()) for (int s = 0; s < 2; s++) face.set(c, s, v[c.ordinal() * 2 + s]);
        return new Look(face, Posture.of(v, FACE));
    }
}

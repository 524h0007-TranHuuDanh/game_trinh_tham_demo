package dev.paperstage.actor.face;

import java.util.Arrays;
import java.util.function.ToDoubleFunction;

/** Mức co của mọi kênh, mỗi kênh hai bên. side 0 là bên trái màn hình, tức bên phải của nhân vật. */
public final class FacePose {
    private static final FaceChannel[] ALL = FaceChannel.values();
    private final double[] values;

    public FacePose() {
        values = new double[ALL.length * 2];
        for (FaceChannel c : ALL) set(c, c.rest());
    }

    private FacePose(double[] values) { this.values = values; }

    public FacePose copy() { return new FacePose(values.clone()); }
    public double get(FaceChannel c, int side) { return values[c.ordinal() * 2 + side]; }
    public void set(FaceChannel c, int side, double v) { values[c.ordinal() * 2 + side] = v; }
    public void add(FaceChannel c, int side, double v) { values[c.ordinal() * 2 + side] += v; }

    public void set(FaceChannel c, double v) {
        set(c, 0, v);
        set(c, 1, v);
    }

    public void add(FaceChannel c, double v) {
        add(c, 0, v);
        add(c, 1, v);
    }

    public void scale(FaceChannel c, double k) {
        values[c.ordinal() * 2] *= k;
        values[c.ordinal() * 2 + 1] *= k;
    }

    public void set(FacePose o) { System.arraycopy(o.values, 0, values, 0, values.length); }

    public void mix(FacePose a, FacePose b, double t) {
        Arrays.setAll(values, i -> a.values[i] + (b.values[i] - a.values[i]) * t);
    }

    /** Pha từ a sang b, mỗi kênh đi tới một mức riêng (mắt đổi trước, miệng theo sau). */
    public void mix(FacePose a, FacePose b, ToDoubleFunction<FaceChannel> t) {
        Arrays.setAll(values, i -> a.values[i] + (b.values[i] - a.values[i]) * t.applyAsDouble(ALL[i / 2]));
    }

    /** Dãy giá trị theo thứ tự kênh × 2 + bên, để đóng gói gửi đi. Chỉ đọc. */
    public double[] raw() { return values; }
}

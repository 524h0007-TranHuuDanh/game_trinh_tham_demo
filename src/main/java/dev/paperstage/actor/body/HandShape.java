package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

import java.util.List;

/**
 * Bàn tay chuẩn: chỗ các khớp và bề dày từng đốt, dùng chung cho khung xương và lưới da nên khớp luôn nằm đúng giữa đốt.
 * Toạ độ [dọc theo ngón, ngang về phía ngón cái, về phía lòng bàn tay], gốc ở cổ tay, cm trước khi nhân cỡ tay.
 */
public final class HandShape {
    /** Một ngón: ba xương, bốn điểm (gốc, hai khớp, tâm đầu ngón), bán kính tại bốn điểm. */
    public record Digit(int[] bones, double[][] joints, double[] radii) { }

    public static final List<Digit> FINGERS = List.of(
            digit(Bones.I1, Bones.I2, Bones.I3, new double[][]{{8.5, 2.75, 0}, {12.3, 3.05, 0.3}, {14.7, 3.15, 0.65}, {16.6, 3.12, 1.05}}, 0.79, 0.72, 0.64, 0.5),
            digit(Bones.F1, Bones.F2, Bones.F3, new double[][]{{8.8, 0.95, 0}, {13.2, 1.02, 0.3}, {16, 1.02, 0.7}, {18.1, 1, 1.1}}, 0.81, 0.74, 0.65, 0.51),
            digit(Bones.R1, Bones.R2, Bones.R3, new double[][]{{8.5, -0.9, 0}, {12.5, -1.08, 0.3}, {15.1, -1.15, 0.7}, {17.2, -1.15, 1.1}}, 0.77, 0.7, 0.62, 0.48),
            digit(Bones.K1, Bones.K2, Bones.K3, new double[][]{{7.6, -2.65, 0}, {10.7, -3.02, 0.25}, {12.6, -3.2, 0.55}, {14.4, -3.2, 0.9}}, 0.67, 0.6, 0.53, 0.42));
    /** Ngón cái: xương gốc mang cả đốt bàn và đốt một, xương sau là đốt có móng. */
    public static final Digit THUMB = digit(Bones.THUMB, Bones.THUMB, Bones.THUMB2, new double[][]{{3, 2.2, 0.5}, {6.4, 4.2, 1.1}, {9.2, 5.5, 1.5}, {11.7, 6.3, 1.7}}, 1.28, 0.95, 0.82, 0.6);

    private final Vec3 wrist, along, palm;
    private final double scale;

    public HandShape(int side, Vec3 wrist, double scale) {
        this.wrist = wrist;
        this.scale = scale;
        along = Bones.armDirection(side);
        palm = Bones.palmDirection(side);
    }

    public double scale() { return scale; }
    public Vec3 at(double[] p) { return at(p[0], p[1], p[2]); }
    public Vec3 at(double down, double across, double out) { return wrist.add(along, down * scale).add(new Vec3(0, 0, across * scale)).add(palm, out * scale); }

    /** Ngược của at. */
    public double[] of(Vec3 p) {
        Vec3 r = p.sub(wrist).scale(1 / scale);
        return new double[]{r.dot(along), r.z(), r.dot(palm)};
    }

    private static Digit digit(int a, int b, int c, double[][] joints, double... radii) { return new Digit(new int[]{a, b, c}, joints, radii); }
}

package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.HandShape;
import dev.paperstage.actor.body.HandShape.Digit;
import dev.paperstage.actor.body.Skinning;
import dev.paperstage.actor.mesh.BlobField;
import dev.paperstage.actor.mesh.BlobField.Blob;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

/**
 * Bàn tay năm ngón rời, mỗi ngón ba đốt gắn xương riêng; có gò ngón cái, gò cạnh bàn tay, khớp nhô ở mu, móng và chỉ tay.
 * Móng và nếp gấp không dựng khối mà ghi khoảng cách tới chúng vào uv, bộ tô màu vẽ ra nét sắc ở mọi cỡ.
 */
final class Hands {
    private static final double CELL = 0.24;
    /** Chỉ tay: sinh đạo, trí đạo, tâm đạo; [dọc, ngang] cùng hệ với HandShape. */
    private static final double[][][] LINES = {
            {{7.2, 2.9}, {6, 1.5}, {4.2, 0.75}, {2, 0.8}}, {{7, 2.7}, {6.3, 0.6}, {5.3, -2}}, {{6.9, -3}, {7.4, -1}, {8.1, 1.4}}};
    private static final double FAR = 9;

    private final Vec3[] joints;
    private final Skinning skinning;
    private final double handScale;

    Hands(Figure figure) {
        joints = figure.joints;
        skinning = figure.skinning;
        handScale = figure.handScale;
    }

    /** Lưới mịn; cổ tay chia trọng số với cẳng tay nên liền màu liền nét. */
    Mesh hand(int s) {
        int o = Bones.side(s);
        HandShape shape = new HandShape(s, joints[Bones.HAND + o], handScale);
        List<Digit> digits = new ArrayList<>(HandShape.FINGERS);
        digits.add(HandShape.THUMB);
        List<Field> fingers = digits.stream().map(d -> finger(shape, d)).toList();
        Field palm = palm(shape), thumb = fingers.getLast();
        Field skin = (x, y, z) -> {
            double d = 1e9;
            for (int i = 0; i < 4; i++) d = Field.blend(d, fingers.get(i).at(x, y, z), 0.12 * handScale); // kẽ ngón sắc, không dính màng
            return Field.blend(Field.blend(palm.at(x, y, z), thumb.at(x, y, z), 1.1 * handScale), d, 0.8 * handScale);
        };
        Vec3 low = shape.at(-5, 0, 0), high = low;
        for (Digit d : digits) for (double[] p : d.joints()) {
            Vec3 q = shape.at(p);
            low = new Vec3(Math.min(low.x(), q.x()), Math.min(low.y(), q.y()), Math.min(low.z(), q.z()));
            high = new Vec3(Math.max(high.x(), q.x()), Math.max(high.y(), q.y()), Math.max(high.z(), q.z()));
        }
        Vec3 room = new Vec3(3, 3, 3);
        Mesh mesh = SurfaceNets.build(skin, low.sub(room), high.add(room), CELL);
        mesh.uv = new float[mesh.vertices() * 2];
        mesh.bones = new int[mesh.vertices() * 4];
        mesh.weights = new float[mesh.vertices() * 4];
        IntStream.range(0, mesh.vertices()).parallel().forEach(n -> {
            Vec3 p = new Vec3(mesh.positions[n * 3], mesh.positions[n * 3 + 1], mesh.positions[n * 3 + 2]);
            int near = 0;
            for (int i = 1; i < 5; i++) if (fingers.get(i).at(p.x(), p.y(), p.z()) < fingers.get(near).at(p.x(), p.y(), p.z())) near = i;
            boolean onFinger = fingers.get(near).at(p.x(), p.y(), p.z()) < palm.at(p.x(), p.y(), p.z()) + 0.6;
            double[] at = shape.of(p);
            mesh.uv[n * 2] = (float) (onFinger ? nail(at, digits.get(near)) : FAR);
            mesh.uv[n * 2 + 1] = (float) Math.min(onFinger ? folds(at, digits.get(near), near == 4) : FAR, palmLines(at));
            weigh(mesh, n, o, at, digits.get(near), near == 4);
        });
        return skinning.rotationCenters(mesh);
    }

    private static Blob blob(HandShape h, double[] a, double[] b, double ra, double rb, double k) { return new Blob(h.at(a), h.at(b), ra * h.scale(), rb * h.scale(), k * h.scale()); }

    private static double[] p(double... v) { return v; }

    private static Field finger(HandShape h, Digit d) {
        double[][] j = d.joints();
        double[] r = d.radii();
        List<Blob> blobs = new ArrayList<>();
        for (int i = 0; i < 3; i++) blobs.add(blob(h, j[i], j[i + 1], r[i] * (i > 0 ? 0.98 : 1), r[i + 1] * 0.95, 0.35));
        for (int i = 1; i < 3; i++) blobs.add(blob(h, j[i], j[i], r[i] * 1.03, r[i] * 1.03, 0.45)); // khớp hơi to hơn đốt
        return new BlobField(blobs);
    }

    private static Field palm(HandShape h) {
        List<Blob> blobs = new ArrayList<>(List.of(blob(h, p(-4.5, 0, 0), p(1.6, 0, 0), 1.72, 1.7, 1.5)));
        for (Digit d : HandShape.FINGERS) {
            double[] k = d.joints()[0];
            blobs.add(blob(h, p(1.8, k[1] * 0.5, 0), p(k[0] - 0.3, k[1], 0), 1.38, 0.98, 1.2));
            blobs.add(blob(h, p(k[0] - 0.1, k[1], -0.35), p(k[0] - 0.1, k[1], -0.35), 0.78, 0.78, 0.5)); // khớp bàn nhô ở mu tay
        }
        blobs.add(blob(h, p(2, 1.6, 0.8), p(5.8, 3.3, 1), 1.45, 1.08, 1.2)); // gò ngón cái
        blobs.add(blob(h, p(1.8, -1.5, 0.7), p(6.4, -2.5, 0.55), 1.2, 0.95, 1.1)); // gò cạnh bàn tay
        return new BlobField(blobs);
    }

    /** Hệ trục tại một khớp: tiến dọc đốt sau khớp, và độ cao về phía mu tay. */
    private static double[] frame(double[] at, double[] from, double[] to, boolean thumb) {
        double x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], l = Math.sqrt(x * x + y * y + z * z);
        x /= l;
        y /= l;
        z /= l;
        double px = at[0] - from[0], py = at[1] - from[1], pz = at[2] - from[2], along = px * x + py * y + pz * z;
        // mu ngón cái quay ra cạnh chứ không cùng phía với mu bàn tay
        double bx = 0, by = thumb ? 0.75 : 0, bz = thumb ? -0.66 : -1, d = bx * x + by * y + bz * z;
        bx -= d * x;
        by -= d * y;
        bz -= d * z;
        double n = Math.sqrt(bx * bx + by * by + bz * bz), up = (px * bx + py * by + pz * bz) / n;
        double side = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - along * along - up * up));
        return new double[]{along, up, side, l};
    }

    /** Khoảng cách (cm) tới mép móng, âm là trong móng. */
    private double nail(double[] at, Digit d) {
        double r = d.radii()[3];
        double[] f = frame(at, d.joints()[2], d.joints()[3], d == HandShape.THUMB);
        double round = r * 0.45, x = Math.abs(f[0] - f[3] + 0.12 * r) - r * 0.98 + round, y = f[2] - r * 0.76 + round;
        double box = Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - round;
        return Math.max(box, r * 0.2 - f[1]) * handScale;
    }

    /** Khoảng cách tới nếp gấp ở mặt trong các khớp ngón. */
    private double folds(double[] at, Digit d, boolean thumb) {
        double best = FAR;
        for (int i = thumb ? 2 : 0; i < 3; i++) {
            double[] f = frame(at, d.joints()[i], d.joints()[i + 1], thumb);
            best = Math.min(best, Math.hypot(f[0] - (i == 0 ? 1.3 : 0), Math.max(0, f[1] + 0.15) * 2));
        }
        return best * handScale;
    }

    private double palmLines(double[] at) {
        double best = FAR;
        for (double[][] line : LINES) for (int i = 0; i + 1 < line.length; i++) {
            double ax = line[i][0], ay = line[i][1], bx = line[i + 1][0] - ax, by = line[i + 1][1] - ay;
            double t = Math.clamp(((at[0] - ax) * bx + (at[1] - ay) * by) / (bx * bx + by * by), 0.0, 1.0);
            best = Math.min(best, Math.hypot(at[0] - ax - bx * t, at[1] - ay - by * t));
        }
        return Math.hypot(best, Math.max(0, 0.5 - at[2]) * 3) * handScale;
    }

    private static void weigh(Mesh mesh, int n, int o, double[] at, Digit d, boolean thumb) {
        // gốc bàn tay chuyển dần sang cẳng tay ở mọi phía, kể cả phía ngón cái: sót chỗ nào là gập cổ tay chỗ đó thò ra
        double arm = 1 - Smooth.ease((at[0] + 3.6) / 6.1);
        // qua một khớp thì trọng số chuyển dần trong chừng bề dày ngón
        double[] past = new double[3];
        for (int i = 0; i < 3; i++) past[i] = frame(at, d.joints()[i], d.joints()[i + 1], thumb)[0];
        int[] b;
        double[] w;
        if (thumb) {
            double[] f = frame(at, d.joints()[0], d.joints()[1], true);
            double first = Smooth.ease((f[0] + 0.4) / 2.6) * Smooth.ease((2.7 - Math.hypot(f[2], f[1])) / 1.2) * (1 - arm), tip = Smooth.ease((past[2] + 0.75) / 1.5);
            b = new int[]{Bones.HAND + o, Bones.FOREARM_TWIST + o, d.bones()[0] + o, d.bones()[2] + o};
            w = new double[]{1 - arm - first, arm, first * (1 - tip), first * tip};
        } else if (arm > 0) {
            b = new int[]{Bones.HAND + o, Bones.FOREARM_TWIST + o, 0, 0};
            w = new double[]{1 - arm, arm, 0, 0};
        } else {
            double first = Smooth.ease((past[0] + 1.2) / 2.2), second = Smooth.ease((past[1] + 0.7) / 1.4), third = Smooth.ease((past[2] + 0.6) / 1.2);
            b = new int[]{Bones.HAND + o, d.bones()[0] + o, d.bones()[1] + o, d.bones()[2] + o};
            w = new double[]{1 - first, first * (1 - second) * (1 - third), first * second * (1 - third), first * third};
        }
        for (int i = 0; i < 4; i++) {
            mesh.bones[n * 4 + i] = b[i];
            mesh.weights[n * 4 + i] = (float) w[i];
        }
    }
}

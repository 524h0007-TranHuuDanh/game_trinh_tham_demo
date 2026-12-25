package dev.paperstage.actor.body;

import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.DoubleUnaryOperator;
import java.util.stream.IntStream;

/** Gắn lưới vào xương: trọng số, xương phụ chống vặn, tâm xoay, và phép uốn quaternion kép. */
public final class Skinning {
    /** Đoạn thẳng đại diện một xương và bề dày phần thịt quanh nó. */
    private record Segment(Vec3 a, Vec3 b, double flesh) { }

    /** Bốn xương ảnh hưởng mạnh nhất tại một điểm. */
    record Weights(int[] bones, double[] weights) { }

    private final Vec3[] rest;
    private final double armUpper, armLower;
    private final Segment[] segments = new Segment[Bones.COUNT];

    public Skinning(Rig rig) {
        rest = rig.rest();
        armUpper = rig.armUpper();
        armLower = rig.armLower();
        // Khoảng cách tính từ mặt thịt chứ không từ lõi xương, nếu không sườn áo bị xương tay kéo theo khi giơ tay.
        put(Bones.HIPS, new Vec3(0, 89, 0), new Vec3(0, 101, 0), rig.hipFlesh());
        put(Bones.SPINE, new Vec3(0, 105, 0), new Vec3(0, 114, 0), rig.spineFlesh());
        put(Bones.CHEST, new Vec3(0, 119, 0), new Vec3(0, 135, 0), 9.5);
        put(Bones.NECK, new Vec3(0, 142, -1), new Vec3(0, 149, 0), 3.4);
        put(Bones.HEAD, new Vec3(0, 153, 0), new Vec3(0, 170, 0), 7);
        for (int s = -1; s <= 1; s += 2) {
            int o = Bones.side(s);
            Vec3 d = Bones.armDirection(s), up = rest[Bones.UPPER_ARM + o], hand = rest[Bones.HAND + o], toe = rest[Bones.TOE + o];
            put(Bones.CLAVICLE + o, new Vec3(s * 5, up.y() + 1.6, -1), up.add(new Vec3(-s * 4, 0, 0)), 3.5);
            put(Bones.UPPER_ARM + o, up.add(d), rest[Bones.FOREARM + o], 2.6);
            put(Bones.FOREARM + o, rest[Bones.FOREARM + o], hand, 2);
            put(Bones.HAND + o, hand.add(d, 1.5), hand.add(d, 8.5), 1.5);
            put(Bones.THIGH + o, rest[Bones.THIGH + o].add(new Vec3(0, -3, 0)), rest[Bones.SHIN + o], 6);
            put(Bones.SHIN + o, rest[Bones.SHIN + o], rest[Bones.FOOT + o].add(new Vec3(0, 3, 0)), 3.6);
            put(Bones.FOOT + o, rest[Bones.FOOT + o], toe.add(new Vec3(0, 1, -3)), 2.5);
            put(Bones.TOE + o, toe, toe.add(new Vec3(0, 0, 4)), 2.2);
        }
    }

    private void put(int bone, Vec3 a, Vec3 b, double flesh) { segments[bone] = new Segment(a, b, flesh); }

    private static double distance(Vec3 p, Segment s) {
        Vec3 ab = s.b().sub(s.a());
        double length = ab.dot(ab);
        double t = Math.clamp(p.sub(s.a()).dot(ab) / (length == 0 ? 1 : length), 0.0, 1.0);
        return p.sub(s.a().add(ab, t)).length();
    }

    /** Giảm dần mượt nên da không gãy. power càng lớn thì ranh giữa hai xương càng gọn. */
    Weights weightsAt(Vec3 p, int[] allowed, double power) {
        double[] far = new double[allowed.length];
        for (int i = 0; i < far.length; i++) far[i] = Math.max(0, distance(p, segments[allowed[i]]) - segments[allowed[i]].flesh()) + 1.3;
        int[] order = IntStream.range(0, far.length).boxed().sorted(Comparator.comparingDouble(i -> far[i]))
                .limit(4).mapToInt(Integer::intValue).toArray();
        int[] bones = new int[4];
        double[] weights = new double[4];
        double sum = 0;
        for (int i = 0; i < order.length; i++) {
            bones[i] = allowed[order[i]];
            weights[i] = Math.pow(far[order[0]] / far[order[i]], power);
            sum += weights[i];
        }
        for (int i = 0; i < 4; i++) weights[i] /= sum;
        return new Weights(bones, weights);
    }

    private static Vec3 vertex(float[] p, int n) { return new Vec3(p[n * 3], p[n * 3 + 1], p[n * 3 + 2]); }

    public Mesh weigh(Mesh mesh, int[] allowed, double power) {
        int count = mesh.vertices();
        mesh.bones = new int[count * 4];
        mesh.weights = new float[count * 4];
        IntStream.range(0, count).parallel().forEach(n -> {
            Weights w = weightsAt(vertex(mesh.positions, n), allowed, power);
            for (int i = 0; i < 4; i++) {
                mesh.bones[n * 4 + i] = w.bones()[i];
                mesh.weights[n * 4 + i] = (float) w.weights()[i];
            }
        });
        return mesh;
    }

    /** Như weigh nhưng cho ống quần rộng: từ đũng trở xuống bỏ dần ảnh hưởng của chân bên kia, kẻo hai ống dính nhau. */
    public Mesh weighLegs(Mesh mesh, double power, double crotch) {
        int[] legs = {Bones.HIPS, Bones.SPINE, Bones.THIGH, Bones.SHIN, Bones.THIGH + Bones.SIDE, Bones.SHIN + Bones.SIDE};
        weigh(mesh, legs, power);
        for (int n = 0; n < mesh.vertices(); n++) {
            Vec3 p = vertex(mesh.positions, n);
            double other = Smooth.ease((p.y() - crotch + 14) / 14), sum = 0;
            int away = Bones.side(p.x() < 0 ? 1 : -1);
            for (int i = n * 4; i < n * 4 + 4; i++) {
                if (mesh.bones[i] == Bones.THIGH + away || mesh.bones[i] == Bones.SHIN + away) mesh.weights[i] *= (float) other;
                sum += mesh.weights[i];
            }
            for (int i = n * 4; i < n * 4 + 4; i++) mesh.weights[i] /= (float) sum;
        }
        return mesh;
    }

    /** Hai xương phụ (bắp tay sát vai, cẳng tay sát cổ tay) rải độ xoắn đều cả đốt, không vặn gãy ở khớp. */
    public Mesh twistArms(Mesh mesh) {
        split(mesh, Bones.UPPER_ARM, Bones.DELTOID, armUpper, t -> 1 - Smooth.ease(t / 0.9));
        split(mesh, Bones.FOREARM, Bones.FOREARM_TWIST, armLower, t -> Smooth.ease((t - 0.1) / 0.85));
        return mesh;
    }

    /** Chuyển một phần trọng số của xương from sang xương phụ to, theo tỉ lệ share chạy dọc đốt. */
    private void split(Mesh mesh, int from, int to, double length, DoubleUnaryOperator share) {
        for (int n = 0; n < mesh.vertices(); n++) {
            Vec3 p = vertex(mesh.positions, n);
            int s = p.x() < 0 ? -1 : 1, o = Bones.side(s), at = n * 4, k = -1;
            for (int i = 0; i < 4 && k < 0; i++) if (mesh.bones[at + i] == from + o) k = i;
            if (k < 0 || mesh.weights[at + k] == 0) continue;
            double part = share.applyAsDouble(p.sub(rest[from + o]).dot(Bones.armDirection(s)) / length);
            if (part < 0.01) continue;
            int j = 0;
            for (int i = 1; i < 4; i++) if (mesh.weights[at + i] < mesh.weights[at + j]) j = i;
            if (j == k) continue;
            double value = mesh.weights[at + k], lost = mesh.weights[at + j];
            mesh.bones[at + j] = to + o;
            mesh.weights[at + j] = (float) (value * part);
            mesh.weights[at + k] = (float) (value * (1 - part));
            for (int i = 0; i < 4; i++) mesh.weights[at + i] = (float) (mesh.weights[at + i] / (1 - lost));
        }
    }

    private interface PairVisitor { void visit(int key, double low, double high); }

    private static void pairs(Mesh mesh, int n, PairVisitor visitor) {
        for (int i = 0; i < 4; i++) {
            if (mesh.weights[n * 4 + i] <= 0.02) continue;
            for (int j = i + 1; j < 4; j++) {
                int a = mesh.bones[n * 4 + i], b = mesh.bones[n * 4 + j];
                double wa = mesh.weights[n * 4 + i], wb = mesh.weights[n * 4 + j];
                if (wb <= 0.02 || a == b) continue;
                if (a < b) visitor.visit(a * 64 + b, wa, wb);
                else visitor.visit(b * 64 + a, wb, wa);
            }
        }
    }

    /**
     * Tâm xoay tối ưu cho từng đỉnh (Le và Hodgins 2016): da xoay quanh tâm này nên khuỷu, gối không phồng cũng không xẹp.
     * Chỉ mục ngược "cặp xương → các đỉnh" để mỗi đỉnh chỉ xét đúng vùng khớp của nó.
     */
    public Mesh rotationCenters(Mesh mesh) {
        Map<Integer, List<double[]>> found = new HashMap<>();
        for (int n = 0; n < mesh.vertices(); n += 2) {
            Vec3 p = vertex(mesh.positions, n);
            pairs(mesh, n, (key, a, b) -> found.computeIfAbsent(key, k -> new ArrayList<>()).add(new double[]{a, b, p.x(), p.y(), p.z()}));
        }
        mesh.centers = Arrays.copyOf(mesh.positions, mesh.positions.length);
        IntStream.range(0, mesh.vertices()).parallel().forEach(n -> {
            double[] sum = new double[4];
            pairs(mesh, n, (key, a, b) -> {
                for (double[] e : found.getOrDefault(key, List.of())) {
                    double off = a * e[1] - b * e[0];
                    if (off * off > 0.06) continue;
                    double s = a * b * e[0] * e[1] * Math.exp(-off * off * 100);
                    sum[0] += e[2] * s;
                    sum[1] += e[3] * s;
                    sum[2] += e[4] * s;
                    sum[3] += s;
                }
            });
            if (sum[3] <= 1e-9) return;
            for (int c = 0; c < 3; c++) mesh.centers[n * 3 + c] = (float) (sum[c] / sum[3]);
        });
        return mesh;
    }

    /** Uốn một loạt điểm theo tư thế dạng quaternion kép, không tạo rác mỗi khung hình. */
    static void deform(float[] out, float[] points, int[] bones, float[] weights, float[] dq) {
        for (int k = 0, m = 0; k < out.length; k += 3, m += 4) {
            int first = bones[m] * 8;
            double a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0;
            for (int i = 0; i < 4; i++) {
                double s = weights[m + i];
                if (s == 0) continue;
                int j = bones[m + i] * 8;
                if (dq[j] * dq[first] + dq[j + 1] * dq[first + 1] + dq[j + 2] * dq[first + 2] + dq[j + 3] * dq[first + 3] < 0) s = -s;
                a += dq[j] * s;
                b += dq[j + 1] * s;
                c += dq[j + 2] * s;
                d += dq[j + 3] * s;
                e += dq[j + 4] * s;
                f += dq[j + 5] * s;
                g += dq[j + 6] * s;
                h += dq[j + 7] * s;
            }
            double l = 1 / Math.sqrt(a * a + b * b + c * c + d * d);
            a *= l;
            b *= l;
            c *= l;
            d *= l;
            e *= l;
            f *= l;
            g *= l;
            h *= l;
            double x = points[k], y = points[k + 1], z = points[k + 2];
            double tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
            out[k] = (float) (x + d * tx + b * tz - c * ty + 2 * (d * e - h * a + b * g - c * f));
            out[k + 1] = (float) (y + d * ty + c * tx - a * tz + 2 * (d * f - h * b + c * e - a * g));
            out[k + 2] = (float) (z + d * tz + a * ty - b * tx + 2 * (d * g - h * c + a * f - b * e));
        }
    }
}

package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.body.Garment.Material;
import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.LandmarkWarp;
import dev.paperstage.actor.mesh.LandmarkWarp.Pair;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SurfaceNets;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.HeadLibrary;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

/**
 * Đầu, cổ, xương đòn và vai là một lưới giải phẫu liền khối (OBJ trong data/heads), khai ở body.upper = { model, shoulder, morph: { model, shoulder }, blend }:
 * morph là lưới cùng thứ tự đỉnh (ví dụ dáng nam), blend từ 0 tới 1 là trộn bao nhiêu phần.
 * Mặt nắn theo headMesh.skull.landmarks, vai dời về đúng khớp vai của khung xương, mép dưới tan dần vào mặt da dựng từ
 * bảng số đo nên không có đường nối. Hệ trục của lưới: cm, gốc ở đáy cằm; shoulder là khớp vai bên trái trong hệ đó.
 */
final class UpperBody {
    /** Đáy cằm trong tư thế gốc: thấp hơn khớp đầu 0,4 cm, khớp với cách đặt đầu bên trình duyệt. */
    private static final double CHIN = 0.4;
    /** Vùng hòa vào thân: theo độ cao ở ngực và theo quãng đường dọc cánh tay (cm). */
    private static final double CHEST_TOP = 137, CHEST_LOW = 125, ARM_NEAR = 4, ARM_FAR = 11;

    /** Da nằm sâu dưới mặt vải chừng này (cm). */
    private static final double TUCK = 0.9;

    /** Khoảng cách giữa các loại đỉnh trong faceMap; mảnh rời ít đỉnh hơn LOOSE là nhãn cầu hoặc màng miệng. */
    private static final int KIND = 100, LOOSE = 2000;

    private final Figure body;
    private final Mesh mesh;
    private final float[] headWeights;
    /** Lưới gốc trước khi nắn: cơ mặt đặt theo toạ độ này nên nắn mặt kiểu gì thì cơ vẫn đúng chỗ. */
    private final Mesh source;

    UpperBody(Figure body, JsonView sheet, HeadLibrary heads) {
        this.body = body;
        JsonView config = sheet.child("body").child("upper");
        source = heads.mesh(config.text("model", ""));
        double blend = config.number("blend", 0);
        JsonView morph = config.has("morph") && blend != 0 ? config.child("morph") : null;
        Mesh other = morph == null ? source : heads.mesh(morph.text("model", ""));
        if (other.vertices() != source.vertices()) throw new IllegalArgumentException("Lưới trộn " + morph.text("model", "") + " phải cùng số đỉnh với lưới gốc");
        Vec3 joint = morph == null ? config.vector("shoulder") : config.vector("shoulder").lerp(morph.vector("shoulder"), blend);
        Vec3 origin = body.joints[Bones.HEAD].sub(new Vec3(0, CHIN, 0));
        Vec3 shoulder = body.joints[Bones.UPPER_ARM + Bones.SIDE].sub(joint.add(origin));
        double neck = sheet.child("body").number("neck", 1);
        LandmarkWarp face = face(sheet);
        float[] positions = new float[source.positions.length];
        headWeights = new float[source.vertices()];
        IntStream.range(0, headWeights.length).parallel().forEach(i -> {
            Vec3 p = new Vec3(source.positions[i * 3], source.positions[i * 3 + 1], source.positions[i * 3 + 2]);
            double head = headWeight(p);
            headWeights[i] = (float) head;
            if (head > 0 && face != null) p = p.lerp(face.apply(p), head);
            Vec3 change = new Vec3(other.positions[i * 3] - source.positions[i * 3], other.positions[i * 3 + 1] - source.positions[i * 3 + 1], other.positions[i * 3 + 2] - source.positions[i * 3 + 2]);
            p = p.add(change, blend).add(origin);
            double side = Smooth.step(4, 12, Math.abs(p.x())) * (1 - head);
            p = p.add(new Vec3(Math.signum(p.x()) * shoulder.x(), shoulder.y(), shoulder.z()), side);
            double girth = 1 + (neck - 1) * Smooth.bell(p.y() - 145, 6) * (1 - head);
            p = new Vec3(p.x() * girth, p.y(), (p.z() + 1.5) * girth - 1.5);
            p = p.lerp(onSkin(p), melt(p));
            positions[i * 3] = (float) p.x();
            positions[i * 3 + 1] = (float) p.y();
            positions[i * 3 + 2] = (float) p.z();
        });
        mesh = new Mesh(positions, normals(positions, source.indices), source.indices.clone());
    }

    /** Phần da dựng từ số đo mà lưới này đã thay. */
    boolean replaces(double x, double y) { return y > CHEST_LOW && body.along(x, y) < ARM_FAR; }

    /** Ép phần vai, ngực nằm gọn dưới lớp vải (cloth âm là phía trong), từ đường cổ áo trở xuống và tới hết tay áo. */
    void tuckUnder(Field cloth, double sleeve) {
        float[] at = mesh.positions;
        IntStream.range(0, mesh.vertices()).parallel().forEach(i -> {
            Vec3 p = new Vec3(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
            double amount = (1 - headWeights[i]) * Smooth.step(-7, 0, body.neckline(p.x(), p.z()) - p.y())
                    * Smooth.step(1, -1, body.along(p.x(), p.y()) - sleeve);
            if (amount == 0) return;
            Vec3 q = p;
            for (int k = 0; k < 6; k++) {
                double out = cloth.at(q.x(), q.y(), q.z()) + TUCK;
                if (out <= 0) break;
                q = q.add(SurfaceNets.gradient(cloth, q, 0.2), -out);
            }
            p = p.lerp(q, amount);
            at[i * 3] = (float) p.x();
            at[i * 3 + 1] = (float) p.y();
            at[i * 3 + 2] = (float) p.z();
        });
        System.arraycopy(normals(at, mesh.indices), 0, mesh.normals, 0, at.length);
    }

    /** covered: chỗ nào âm là bị quần áo che. */
    Garment garment(Field covered) {
        boolean[] hidden = new boolean[mesh.vertices()];
        for (int i = 0; i < hidden.length; i++) {
            double x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], z = mesh.positions[i * 3 + 2];
            hidden[i] = headWeights[i] < 0.5 && (y < CHEST_LOW - 1.5 || body.along(x, y) > ARM_FAR + 1.5 || covered.at(x, y, z) < 0);
        }
        Mesh bound = body.bind(mesh, 4);
        followHead(bound);
        Mesh skin = body.skinning.rotationCenters(bound);
        skin.uv = faceMap();
        return Garment.of(Material.SKIN, skin.without(hidden).compact());
    }

    /** Mỗi đỉnh: x và y (cm, gốc ở cằm) trên lưới gốc, y cộng thêm KIND lần loại: 0 da, 1 trong miệng, 2 nhãn cầu. */
    private float[] faceMap() {
        int[] group = pieces(source), size = new int[group.length];
        for (int g : group) size[g]++;
        float[] map = new float[group.length * 2];
        for (int i = 0; i < group.length; i++) {
            float x = source.positions[i * 3], y = source.positions[i * 3 + 1], z = source.positions[i * 3 + 2];
            boolean loose = size[group[i]] < LOOSE, mouth = Math.abs(x) < 2.1 && y > 3.6 && y < 5.4;
            int kind = loose ? mouth ? 1 : 2 : mouth && z < 8.72 - 0.13 * x * x ? 1 : 0;
            map[i * 2] = x;
            map[i * 2 + 1] = y + KIND * kind;
        }
        return map;
    }

    /** Mảnh rời mà mỗi đỉnh thuộc về, gọi tên bằng một đỉnh trong mảnh. */
    private static int[] pieces(Mesh mesh) {
        int[] parent = IntStream.range(0, mesh.vertices()).toArray();
        for (int t = 0; t < mesh.indices.length; t++) {
            int a = root(parent, mesh.indices[t]), b = root(parent, mesh.indices[t - t % 3]);
            parent[a] = b;
        }
        for (int i = 0; i < parent.length; i++) parent[i] = root(parent, i);
        return parent;
    }

    private static int root(int[] parent, int i) {
        while (parent[i] != i) i = parent[i] = parent[parent[i]];
        return i;
    }

    /** Đầu cứng theo xương đầu, tan dần xuống cổ dọc theo mặt phẳng chạy từ cằm qua góc hàm tới gáy. */
    private static double headWeight(Vec3 p) { return Smooth.step(-3.5, 1.2, p.y() - (3.2 - 0.35 * p.z())); }

    private void followHead(Mesh m) {
        for (int n = 0; n < m.vertices(); n++) {
            int at = n * 4, least = 0;
            double sum = 0;
            for (int i = 0; i < 4; i++) {
                if (m.bones[at + i] == Bones.HEAD) m.weights[at + i] = 0;
                sum += m.weights[at + i];
                if (m.weights[at + i] < m.weights[at + least]) least = i;
            }
            double head = sum < 1e-6 ? 1 : headWeights[n];
            sum -= m.weights[at + least];
            for (int i = 0; i < 4; i++) m.weights[at + i] = sum < 1e-6 ? 0 : (float) (m.weights[at + i] / sum * (1 - head));
            m.bones[at + least] = Bones.HEAD;
            m.weights[at + least] = (float) head;
        }
    }

    private double melt(Vec3 p) {
        return Math.max(Smooth.step(CHEST_TOP, CHEST_LOW, p.y()), Smooth.step(ARM_NEAR, ARM_FAR, body.along(p.x(), p.y())));
    }

    /** Điểm gần nhất trên mặt da dựng từ bảng số đo. */
    private Vec3 onSkin(Vec3 p) {
        if (melt(p) == 0) return p;
        for (int i = 0; i < 8; i++) p = p.add(SurfaceNets.gradient(body::skin, p, 0.2), -body.skin(p.x(), p.y(), p.z()));
        return p;
    }

    private static LandmarkWarp face(JsonView sheet) {
        if (!sheet.has("headMesh") || !sheet.child("headMesh").has("skull") || !sheet.child("headMesh").child("skull").has("landmarks")) return null;
        List<Pair> pairs = new ArrayList<>();
        for (Object mark : sheet.child("headMesh").child("skull").child("landmarks").map().values()) {
            Vec3 from = JsonView.of(mark).vector("from"), to = JsonView.of(mark).vector("to");
            pairs.add(new Pair(from, to));
            if (from.x() != 0) pairs.add(new Pair(new Vec3(-from.x(), from.y(), from.z()), new Vec3(-to.x(), to.y(), to.z())));
        }
        return pairs.size() < 4 ? null : new LandmarkWarp(pairs);
    }

    /** Pháp tuyến trơn theo đỉnh, trọng số diện tích. */
    private static float[] normals(float[] p, int[] indices) {
        float[] out = new float[p.length];
        for (int t = 0; t < indices.length; t += 3) {
            int a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
            double ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
            double vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
            double[] n = {uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx};
            for (int v : new int[]{a, b, c}) for (int k = 0; k < 3; k++) out[v + k] += (float) n[k];
        }
        for (int i = 0; i < out.length; i += 3) {
            double l = Math.sqrt(out[i] * out[i] + out[i + 1] * out[i + 1] + out[i + 2] * out[i + 2]);
            if (l > 0) for (int k = 0; k < 3; k++) out[i + k] /= (float) l;
        }
        return out;
    }
}

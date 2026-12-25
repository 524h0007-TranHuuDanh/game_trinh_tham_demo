package dev.paperstage.actor.body;

import dev.paperstage.actor.mesh.GridSurface;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiFunction;
import java.util.function.DoubleUnaryOperator;
import java.util.function.IntToDoubleFunction;

/** Vải: hạt và ràng buộc khoảng cách (PBD nhiều bước nhỏ). Lưới hiển thị mịn gấp đôi lưới mô phỏng. */
public final class Cloth {
    /**
     * rest: vị trí hạt ở tư thế gốc; pinned: hàng i ghim bao nhiêu (0..1); keep: lực giữ dáng theo độ cao t;
     * back: vải được lùi vào trong mặt gốc tối đa bao nhiêu; bones: xương kéo phần ghim.
     */
    public record Pattern(int rows, int columns, boolean closed, int[] bones, BiFunction<Integer, Integer, Vec3> rest,
                          IntToDoubleFunction pinned, DoubleUnaryOperator keep, double stiffness, double gap, double pad,
                          double damping, DoubleUnaryOperator back) { }

    private final Pattern pattern;
    private final int count;
    private final float[] points, goal, previous, goalNormals;
    private final double[] x, velocity, old, inverseMass, keep, lengths, strengths, reaches;
    private final int[] skinBones, links, anchors;
    private final float[] skinWeights;
    private final Mesh mesh;
    private final float[] half;
    private boolean ready;

    public Cloth(Pattern p, Skinning skinning) {
        pattern = p;
        int rows = p.rows(), cols = p.columns();
        count = rows * cols;
        points = new float[count * 3];
        goal = new float[count * 3];
        previous = new float[count * 3];
        goalNormals = new float[count * 3];
        x = new double[count * 3];
        velocity = new double[count * 3];
        old = new double[count * 3];
        inverseMass = new double[count];
        keep = new double[count];
        skinBones = new int[count * 4];
        skinWeights = new float[count * 4];
        Vec3[] bind = new Vec3[count];
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                int a = i * cols + j;
                bind[a] = p.rest().apply(i, j);
                points[a * 3] = (float) bind[a].x();
                points[a * 3 + 1] = (float) bind[a].y();
                points[a * 3 + 2] = (float) bind[a].z();
                Skinning.Weights w = skinning.weightsAt(bind[a], p.bones(), 4);
                for (int k = 0; k < 4; k++) {
                    skinBones[a * 4 + k] = w.bones()[k];
                    skinWeights[a * 4 + k] = (float) w.weights()[k];
                }
                inverseMass[a] = 1 - p.pinned().applyAsDouble(i);
                keep[a] = p.keep().applyAsDouble((double) i / (rows - 1));
            }
        }
        List<double[]> list = linkAll(bind);
        links = new int[list.size() * 2];
        lengths = new double[list.size()];
        strengths = new double[list.size()];
        for (int i = 0; i < list.size(); i++) {
            double[] l = list.get(i);
            links[i * 2] = (int) l[0];
            links[i * 2 + 1] = (int) l[1];
            lengths[i] = l[2];
            strengths[i] = l[3];
        }
        List<double[]> tethers = tether(bind);
        anchors = new int[tethers.size() * 2];
        reaches = new double[tethers.size()];
        for (int i = 0; i < tethers.size(); i++) {
            anchors[i * 2] = (int) tethers.get(i)[0];
            anchors[i * 2 + 1] = (int) tethers.get(i)[1];
            reaches[i] = tethers.get(i)[2];
        }
        int fineRows = rows * 2 - 1, fineCols = p.closed() ? cols * 2 + 1 : cols * 2 - 1;
        mesh = new Mesh(new float[fineRows * fineCols * 3], new float[fineRows * fineCols * 3], GridSurface.indices(fineRows, fineCols));
        mesh.uv = GridSurface.uv(fineRows, fineCols);
        half = new float[rows * fineCols * 3];
    }

    /** Lưới hiển thị; positions và normals đổi sau mỗi step. */
    public Mesh mesh() { return mesh; }
    public int fineRows() { return pattern.rows() * 2 - 1; }
    public int fineColumns() { return pattern.closed() ? pattern.columns() * 2 + 1 : pattern.columns() * 2 - 1; }

    /** Dọc, ngang, chéo giữ hình; cách một hạt giữ cho vải không gập sắc. */
    private List<double[]> linkAll(Vec3[] bind) {
        int rows = pattern.rows(), cols = pattern.columns();
        boolean closed = pattern.closed();
        List<double[]> out = new ArrayList<>();
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                int a = i * cols + j;
                boolean right = closed || j + 1 < cols, right2 = closed || j + 2 < cols;
                if (right) link(out, bind, a, i * cols + wrap(j + 1), 1);
                if (i + 1 < rows) link(out, bind, a, a + cols, 1);
                if (right && i + 1 < rows) {
                    link(out, bind, a, (i + 1) * cols + wrap(j + 1), 0.35);
                    link(out, bind, i * cols + wrap(j + 1), a + cols, 0.35);
                }
                if (right2) link(out, bind, a, i * cols + wrap(j + 2), pattern.stiffness());
                if (i + 2 < rows) link(out, bind, a, a + cols * 2, pattern.stiffness() * 0.7);
            }
        }
        return out;
    }

    private void link(List<double[]> out, Vec3[] bind, int a, int b, double strength) {
        if (inverseMass[a] + inverseMass[b] > 0) out.add(new double[]{a, b, bind[a].sub(bind[b]).length(), strength});
    }

    /** Dây neo: hạt không được xa chỗ ghim hơn chiều dài vải, nên váy không bị giãn. */
    private List<double[]> tether(Vec3[] bind) {
        int cols = pattern.columns();
        List<double[]> out = new ArrayList<>();
        for (int j = 0; j < cols; j++) {
            int root = 0;
            double total = 0;
            for (int i = 0; i < pattern.rows(); i++) {
                if (i > 0) total += bind[i * cols + j].sub(bind[(i - 1) * cols + j]).length();
                if (inverseMass[i * cols + j] < 0.01) {
                    root = i;
                    total = 0;
                } else out.add(new double[]{i * cols + j, root * cols + j, total * 1.03});
            }
        }
        return out;
    }

    private int wrap(int j) {
        int cols = pattern.columns();
        return pattern.closed() ? (j + cols) % cols : Math.clamp(j, 0, cols - 1);
    }

    /** Bỏ đà đang có; nhịp sau vải treo lại từ đầu. */
    void reset() { ready = false; }

    void step(float[] dualQuaternions, double dt, Capsules obstacles, Vec3 wind) {
        float gx = goal[0], gy = goal[1], gz = goal[2];
        Skinning.deform(goal, points, skinBones, skinWeights, dualQuaternions);
        double jump = Math.sqrt((goal[0] - gx) * (goal[0] - gx) + (goal[1] - gy) * (goal[1] - gy) + (goal[2] - gz) * (goal[2] - gz));
        if (!ready || jump > 45) {
            for (int i = 0; i < x.length; i++) x[i] = goal[i];
            java.util.Arrays.fill(velocity, 0);
            System.arraycopy(goal, 0, previous, 0, goal.length);
            ready = true;
        }
        GridSurface.normals(goal, goalNormals, pattern.rows(), pattern.columns(), pattern.closed());
        // Số bước nhỏ theo thời gian thật.
        int steps = Math.clamp(Math.round(dt * 300), 2, 8);
        double h = dt / steps;
        for (int s = 1; s <= steps; s++) {
            integrate((double) s / steps, h, wind);
            for (int it = 0; it < 2; it++) solveLinks();
            solveTethers();
            collide(h, obstacles);
        }
        System.arraycopy(goal, 0, previous, 0, goal.length);
        refine(obstacles);
    }

    private void integrate(double u, double h, Vec3 wind) {
        double pull = h * 360, damp = Math.exp(-h * pattern.damping());
        double[] force = {wind.x(), wind.y() - 980, wind.z()};
        for (int i = 0; i < count; i++) {
            int k = i * 3;
            if (inverseMass[i] < 0.01) {
                for (int c = 0; c < 3; c++) x[k + c] = Smooth.lerp(previous[k + c], goal[k + c], u);
                continue;
            }
            double hold = Math.min(1, (keep[i] + (1 - inverseMass[i]) * 0.5) * pull);
            for (int c = 0; c < 3; c++) {
                velocity[k + c] += force[c] * h;
                old[k + c] = x[k + c];
                velocity[k + c] *= damp;
                x[k + c] += velocity[k + c] * h;
                x[k + c] += (goal[k + c] - x[k + c]) * hold;
            }
        }
    }

    private void solveLinks() {
        for (int c = 0; c < lengths.length; c++) {
            int a = links[c * 2], b = links[c * 2 + 1], at = a * 3, bt = b * 3;
            double wa = inverseMass[a], wb = inverseMass[b];
            double dx = x[bt] - x[at], dy = x[bt + 1] - x[at + 1], dz = x[bt + 2] - x[at + 2];
            double l = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (l == 0) l = 1e-5;
            double k = (l - lengths[c]) / l * strengths[c] / (wa + wb);
            if (l < lengths[c] && strengths[c] == 1) k *= 0.6;
            x[at] += dx * k * wa;
            x[at + 1] += dy * k * wa;
            x[at + 2] += dz * k * wa;
            x[bt] -= dx * k * wb;
            x[bt + 1] -= dy * k * wb;
            x[bt + 2] -= dz * k * wb;
        }
    }

    private void solveTethers() {
        for (int i = 0; i < reaches.length; i++) {
            int a = anchors[i * 2] * 3, r = anchors[i * 2 + 1] * 3;
            double dx = x[a] - x[r], dy = x[a + 1] - x[r + 1], dz = x[a + 2] - x[r + 2];
            double l = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (l > reaches[i]) {
                double k = reaches[i] / l;
                x[a] = x[r] + dx * k;
                x[a + 1] = x[r + 1] + dy * k;
                x[a + 2] = x[r + 2] + dz * k;
            }
        }
    }

    private void collide(double h, Capsules obstacles) {
        double[] caps = obstacles.data;
        for (int i = 0; i < count; i++) {
            if (inverseMass[i] < 0.01) continue;
            int k = i * 3;
            boolean hit = false;
            // Chặn lưng: vải không được lùi vào trong quá mức so với mặt gốc, nên không lật sang phía trong thân.
            double e = (goal[k] - x[k]) * goalNormals[k] + (goal[k + 1] - x[k + 1]) * goalNormals[k + 1]
                    + (goal[k + 2] - x[k + 2]) * goalNormals[k + 2]
                    - pattern.back().applyAsDouble((double) (i / pattern.columns()) / (pattern.rows() - 1));
            if (e > 0) for (int c = 0; c < 3; c++) x[k + c] += goalNormals[k + c] * e;
            for (int c = 0; c < obstacles.length; c += Capsules.STRIDE) {
                double r = caps[c + 6] + pattern.gap();
                double px = x[k] - caps[c], py = x[k + 1] - caps[c + 1], pz = x[k + 2] - caps[c + 2];
                double t = Math.max(0, Math.min(1, (px * caps[c + 3] + py * caps[c + 4] + pz * caps[c + 5]) * caps[c + 7]));
                double qx = px - caps[c + 3] * t, qy = py - caps[c + 4] * t, qz = pz - caps[c + 5] * t;
                double q = qx * qx + qy * qy + qz * qz;
                if (q < r * r && q > 1e-6) {
                    double push = r / Math.sqrt(q) - 1;
                    x[k] += qx * push;
                    x[k + 1] += qy * push;
                    x[k + 2] += qz * push;
                    hit = true;
                }
            }
            if (x[k + 1] < 0.8) {
                x[k + 1] = 0.8;
                hit = true;
            }
            for (int c = 0; c < 3; c++) velocity[k + c] = Math.clamp((x[k + c] - old[k + c]) / h, -600.0, 600.0) * (hit ? 0.9 : 1);
        }
    }

    private static double between(double a, double b, double c, double d) { return (-a + 9 * b + 9 * c - d) / 16; }

    /** Nội suy Catmull–Rom gấp đôi lưới để đường viền vải cong mượt, và giữ lưới mịn nằm ngoài thân. */
    private void refine(Capsules obstacles) {
        int rows = pattern.rows(), cols = fineColumns(), fine = fineRows();
        float[] out = mesh.positions;
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                int q = j >> 1;
                for (int c = 0; c < 3; c++) {
                    double v = (j & 1) == 0 ? x[(i * pattern.columns() + wrap(q)) * 3 + c]
                            : between(x[(i * pattern.columns() + wrap(q - 1)) * 3 + c], x[(i * pattern.columns() + wrap(q)) * 3 + c],
                            x[(i * pattern.columns() + wrap(q + 1)) * 3 + c], x[(i * pattern.columns() + wrap(q + 2)) * 3 + c]);
                    half[(i * cols + j) * 3 + c] = (float) v;
                }
            }
        }
        for (int i = 0; i < fine; i++) {
            int q = i >> 1, a = Math.clamp(q - 1, 0, rows - 1) * cols, b = Math.clamp(q, 0, rows - 1) * cols,
                    d = Math.clamp(q + 1, 0, rows - 1) * cols, e = Math.clamp(q + 2, 0, rows - 1) * cols;
            for (int j = 0; j < cols * 3; j++) {
                out[i * cols * 3 + j] = (i & 1) == 0 ? half[b * 3 + j]
                        : (float) between(half[a * 3 + j], half[b * 3 + j], half[d * 3 + j], half[e * 3 + j]);
            }
        }
        double[] caps = obstacles.data;
        for (int k = 0; k < out.length; k += 3) {
            for (int c = 0; c < obstacles.length; c += Capsules.STRIDE) {
                double px = out[k] - caps[c], py = out[k + 1] - caps[c + 1], pz = out[k + 2] - caps[c + 2];
                double t = Math.max(0, Math.min(1, (px * caps[c + 3] + py * caps[c + 4] + pz * caps[c + 5]) * caps[c + 7]));
                double dx = px - caps[c + 3] * t, dy = py - caps[c + 4] * t, dz = pz - caps[c + 5] * t;
                double r = caps[c + 6] + pattern.pad(), q = dx * dx + dy * dy + dz * dz;
                if (q < r * r && q > 0.01) {
                    double push = r / Math.sqrt(q) - 1;
                    out[k] += (float) (dx * push);
                    out[k + 1] += (float) (dy * push);
                    out[k + 2] += (float) (dz * push);
                }
            }
        }
        GridSurface.normals(out, mesh.normals, fine, cols, pattern.closed());
    }
}

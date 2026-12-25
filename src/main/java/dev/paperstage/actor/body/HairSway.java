package dev.paperstage.actor.body;

import dev.paperstage.math.Vec3;

/** Tóc dài: chuỗi con lắc treo sau gáy. Hình tóc vẽ sẵn được uốn theo chuỗi này nên vừa giữ nét vừa có đà. */
public final class HairSway {
    public static final int NODES = 5;
    private static final double SEGMENT = 9;

    private final double[] x = new double[NODES * 3];
    private final double[] old = new double[NODES * 3];
    private final double[] offset = new double[NODES * 3];
    private boolean ready;

    /** Độ lệch (x, y, z) của từng đốt so với lúc rủ thẳng. */
    public double[] offsets() { return offset; }

    void step(Vec3 root, double dt, Vec3 wind) {
        int n = Math.max(1, (int) Math.round(dt * 120));
        double k = dt / n;
        double[] anchor = {root.x(), root.y(), root.z()};
        double[] force = {wind.x() * 0.5, wind.y() * 0.5 - 980, wind.z() * 0.5};
        if (!ready) {
            for (int i = 0; i < NODES; i++) {
                x[i * 3] = root.x();
                x[i * 3 + 1] = root.y() - i * SEGMENT;
                x[i * 3 + 2] = root.z();
            }
            System.arraycopy(x, 0, old, 0, x.length);
            ready = true;
        }
        for (int s = 0; s < n; s++) {
            System.arraycopy(anchor, 0, x, 0, 3);
            for (int i = 1; i < NODES; i++) {
                int j = i * 3;
                double stiff = 0.05 / i;
                for (int c = 0; c < 3; c++) {
                    double v = (x[j + c] - old[j + c]) * 0.965;
                    old[j + c] = x[j + c];
                    x[j + c] += v + force[c] * k * k;
                }
                x[j] += (anchor[0] - x[j]) * stiff;
                x[j + 2] += (anchor[2] - x[j + 2]) * stiff;
            }
            for (int i = 1; i < NODES; i++) {
                int j = i * 3;
                double dx = x[j] - x[j - 3];
                // Tóc luôn rủ xuống, không lật ngược khi người hạ nhanh.
                double dy = Math.min(x[j + 1] - x[j - 2], -SEGMENT * 0.4);
                double dz = x[j + 2] - x[j - 1];
                double d = Math.sqrt(dx * dx + dy * dy + dz * dz);
                double l = SEGMENT / (d == 0 ? 1 : d);
                x[j] = x[j - 3] + dx * l;
                x[j + 1] = x[j - 2] + dy * l;
                x[j + 2] = x[j - 1] + dz * l;
            }
        }
        for (int i = 0; i < NODES; i++) {
            int j = i * 3;
            offset[j] = Math.clamp(x[j] - root.x(), -14.0, 14.0);
            offset[j + 1] = x[j + 1] - root.y() + i * SEGMENT;
            offset[j + 2] = x[j + 2] - root.z();
        }
    }
}

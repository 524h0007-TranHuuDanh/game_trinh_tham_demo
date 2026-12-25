package dev.paperstage.actor.mesh;

import dev.paperstage.math.Vec3;

import java.util.Arrays;
import java.util.stream.IntStream;

/** Biến hàm khoảng cách thành lưới liền khối (surface nets). Phần lấy mẫu và đặt đỉnh chạy song song. */
public final class SurfaceNets {
    private static final int[][] EDGES = edges();

    private SurfaceNets() { }

    private static int[][] edges() {
        int[][] out = new int[12][];
        int n = 0;
        for (int c = 0; c < 8; c++) {
            for (int b : new int[]{1, 2, 4}) if ((c & b) == 0) out[n++] = new int[]{c, c | b};
        }
        return out;
    }

    public static Mesh build(Field f, Vec3 low, Vec3 high, double h) {
        int nx = (int) Math.ceil((high.x() - low.x()) / h) + 1;
        int ny = (int) Math.ceil((high.y() - low.y()) / h) + 1;
        int nz = (int) Math.ceil((high.z() - low.z()) / h) + 1;
        float[] value = new float[nx * ny * nz];
        IntStream.range(0, nz).parallel().forEach(k -> {
            for (int j = 0; j < ny; j++) {
                for (int i = 0; i < nx; i++) value[i + nx * (j + ny * k)] = (float) f.at(low.x() + i * h, low.y() + j * h, low.z() + k * h);
            }
        });
        int[] corner = new int[8];
        for (int c = 0; c < 8; c++) corner[c] = (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2));

        // Đánh số trước các ô có mặt cắt qua, rồi mới tính vị trí đỉnh song song.
        int[] id = new int[value.length];
        Arrays.fill(id, -1);
        int[] cells = new int[value.length];
        int count = 0;
        for (int k = 0; k + 1 < nz; k++) {
            for (int j = 0; j + 1 < ny; j++) {
                for (int i = 0; i + 1 < nx; i++) {
                    int at = i + nx * (j + ny * k), inside = 0;
                    for (int c = 0; c < 8; c++) if (value[at + corner[c]] < 0) inside++;
                    if (inside == 0 || inside == 8) continue;
                    id[at] = count;
                    cells[count++] = at;
                }
            }
        }
        float[] positions = new float[count * 3];
        float[] normals = new float[count * 3];
        IntStream.range(0, count).parallel().forEach(v -> {
            int at = cells[v];
            double px = 0, py = 0, pz = 0;
            int crossings = 0;
            for (int[] e : EDGES) {
                float a = value[at + corner[e[0]]], b = value[at + corner[e[1]]];
                if (a < 0 == b < 0) continue;
                double t = (double) a / ((double) a - b);
                px += (e[0] & 1) + ((e[1] & 1) - (e[0] & 1)) * t;
                py += (e[0] >> 1 & 1) + ((e[1] >> 1 & 1) - (e[0] >> 1 & 1)) * t;
                pz += (e[0] >> 2) + ((e[1] >> 2) - (e[0] >> 2)) * t;
                crossings++;
            }
            Vec3 p = new Vec3(low.x() + h * (at % nx + px / crossings), low.y() + h * (at / nx % ny + py / crossings),
                    low.z() + h * (at / (nx * ny) + pz / crossings));
            Vec3 g = gradient(f, p, 0.25);
            for (int r = 0; r < 2; r++) {
                p = p.add(g, -f.at(p.x(), p.y(), p.z()));
                g = gradient(f, p, 0.25);
            }
            put(positions, v, p);
            put(normals, v, g);
        });

        Quads quads = new Quads();
        int row = nx, layer = nx * ny;
        for (int k = 1; k + 1 < nz; k++) {
            for (int j = 1; j + 1 < ny; j++) {
                for (int i = 1; i + 1 < nx; i++) {
                    int at = i + nx * (j + ny * k);
                    boolean s = value[at] < 0;
                    if (s != value[at + 1] < 0) quads.add(id[at - row - layer], id[at - layer], id[at], id[at - row], !s);
                    if (s != value[at + row] < 0) quads.add(id[at - 1 - layer], id[at - 1], id[at], id[at - layer], !s);
                    if (s != value[at + layer] < 0) quads.add(id[at - 1 - row], id[at - row], id[at], id[at - 1], !s);
                }
            }
        }
        return new Mesh(positions, normals, quads.toArray());
    }

    /** Hướng tăng nhanh nhất của hàm khoảng cách, độ dài 1. */
    public static Vec3 gradient(Field f, Vec3 p, double e) {
        double x = p.x(), y = p.y(), z = p.z();
        return new Vec3(f.at(x + e, y, z) - f.at(x - e, y, z), f.at(x, y + e, z) - f.at(x, y - e, z),
                f.at(x, y, z + e) - f.at(x, y, z - e)).normalized();
    }

    private static void put(float[] out, int i, Vec3 v) {
        out[i * 3] = (float) v.x();
        out[i * 3 + 1] = (float) v.y();
        out[i * 3 + 2] = (float) v.z();
    }

    private static final class Quads {
        private int[] data = new int[4096];
        private int n;

        void add(int a, int b, int c, int d, boolean flip) {
            if ((a | b | c | d) < 0) return;
            if (n + 6 > data.length) data = Arrays.copyOf(data, data.length * 2);
            int[] q = flip ? new int[]{a, c, b, a, d, c} : new int[]{a, b, c, a, c, d};
            System.arraycopy(q, 0, data, n, 6);
            n += 6;
        }

        int[] toArray() { return Arrays.copyOf(data, n); }
    }
}

package dev.paperstage.actor.mesh;

import dev.paperstage.math.Vec3;

import java.util.function.BiFunction;

/** Lưới hàng × cột: cổ áo, đai, vải. u đi xuống, v đi theo chiều góc tăng. */
public final class GridSurface {
    private GridSurface() { }

    public static Mesh build(int rows, int columns, boolean closed, BiFunction<Double, Double, Vec3> f) {
        float[] positions = new float[rows * columns * 3];
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < columns; j++) {
                Vec3 p = f.apply((double) i / (rows - 1), (double) j / (columns - 1));
                int k = (i * columns + j) * 3;
                positions[k] = (float) p.x();
                positions[k + 1] = (float) p.y();
                positions[k + 2] = (float) p.z();
            }
        }
        float[] normals = new float[positions.length];
        normals(positions, normals, rows, columns, closed);
        Mesh mesh = new Mesh(positions, normals, indices(rows, columns));
        mesh.uv = uv(rows, columns);
        return mesh;
    }

    public static float[] uv(int rows, int columns) {
        float[] uv = new float[rows * columns * 2];
        for (int i = 0, k = 0; i < rows; i++) {
            for (int j = 0; j < columns; j++, k += 2) {
                uv[k] = (float) j / (columns - 1);
                uv[k + 1] = 1 - (float) i / (rows - 1);
            }
        }
        return uv;
    }

    public static int[] indices(int rows, int columns) {
        int[] out = new int[(rows - 1) * (columns - 1) * 6];
        for (int i = 0, n = 0; i + 1 < rows; i++) {
            for (int j = 0; j + 1 < columns; j++, n += 6) {
                int a = i * columns + j;
                int[] q = {a, a + columns, a + 1, a + 1, a + columns, a + columns + 1};
                System.arraycopy(q, 0, out, n, 6);
            }
        }
        return out;
    }

    public static void normals(float[] p, float[] n, int rows, int columns, boolean closed) {
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < columns; j++) {
                int l = (i * columns + (j > 0 ? j - 1 : closed ? columns - 2 : 0)) * 3;
                int r = (i * columns + (j + 1 < columns ? j + 1 : closed ? 1 : j)) * 3;
                int u = (Math.max(0, i - 1) * columns + j) * 3;
                int d = (Math.min(rows - 1, i + 1) * columns + j) * 3;
                double ux = p[r] - p[l], uy = p[r + 1] - p[l + 1], uz = p[r + 2] - p[l + 2];
                double vx = p[d] - p[u], vy = p[d + 1] - p[u + 1], vz = p[d + 2] - p[u + 2];
                double x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux;
                double q = Math.sqrt(x * x + y * y + z * z);
                if (q == 0) q = 1;
                int k = (i * columns + j) * 3;
                n[k] = (float) (x / q);
                n[k + 1] = (float) (y / q);
                n[k + 2] = (float) (z / q);
            }
        }
    }
}

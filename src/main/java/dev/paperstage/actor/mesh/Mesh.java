package dev.paperstage.actor.mesh;

import java.util.Arrays;

/**
 * Lưới tam giác đang dựng, kèm phần gắn xương: mỗi đỉnh 4 xương, 4 trọng số và một tâm xoay.
 * Các mảng phẳng gửi thẳng được cho card đồ họa.
 */
public final class Mesh {
    public final float[] positions;
    public final float[] normals;
    public float[] uv;
    public int[] indices;
    public int[] bones;
    public float[] weights;
    public float[] centers;

    public Mesh(float[] positions, float[] normals, int[] indices) {
        this.positions = positions;
        this.normals = normals;
        this.indices = indices;
    }

    public int vertices() { return positions.length / 3; }

    /** Bỏ các tam giác bị che hết (cả ba đỉnh khuất) rồi bỏ luôn những đỉnh không còn ai dùng. */
    public Mesh without(boolean[] hidden) {
        int[] kept = new int[indices.length];
        int n = 0;
        for (int i = 0; i < indices.length; i += 3) {
            if (hidden[indices[i]] && hidden[indices[i + 1]] && hidden[indices[i + 2]]) continue;
            System.arraycopy(indices, i, kept, n, 3);
            n += 3;
        }
        indices = Arrays.copyOf(kept, n);
        return this;
    }

    public Mesh compact() {
        int[] map = new int[vertices()];
        Arrays.fill(map, -1);
        int used = 0;
        int[] remapped = new int[indices.length];
        int[] order = new int[vertices()];
        for (int i = 0; i < indices.length; i++) {
            int v = indices[i];
            if (map[v] < 0) {
                map[v] = used;
                order[used++] = v;
            }
            remapped[i] = map[v];
        }
        Mesh out = new Mesh(pick(positions, order, used, 3), pick(normals, order, used, 3), remapped);
        out.uv = uv == null ? null : pick(uv, order, used, 2);
        out.weights = weights == null ? null : pick(weights, order, used, 4);
        out.centers = centers == null ? null : pick(centers, order, used, 3);
        if (bones != null) {
            out.bones = new int[used * 4];
            for (int i = 0; i < used; i++) System.arraycopy(bones, order[i] * 4, out.bones, i * 4, 4);
        }
        return out;
    }

    private static float[] pick(float[] from, int[] order, int count, int size) {
        float[] out = new float[count * size];
        for (int i = 0; i < count; i++) System.arraycopy(from, order[i] * size, out, i * size, size);
        return out;
    }
}

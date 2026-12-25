package dev.paperstage.geometry;

import dev.paperstage.math.Vec2;

import java.util.Arrays;

/**
 * Cắt đa giác đơn thành tam giác bằng ear clipping trên danh sách liên kết vòng.
 * Chỉ đỉnh lõm mới có thể chặn một "tai", nên chỉ phải kiểm tra các đỉnh đó.
 */
public final class Triangulator {
    private Triangulator() { }

    public static int[] triangulate(Polygon2 polygon) {
        int n = polygon.size();
        int[] next = new int[n];
        int[] prev = new int[n];
        boolean[] reflex = new boolean[n];
        for (int i = 0; i < n; i++) {
            next[i] = (i + 1) % n;
            prev[i] = (i + n - 1) % n;
        }
        for (int i = 0; i < n; i++) reflex[i] = !isConvex(polygon, prev[i], i, next[i]);

        int[] triangles = new int[(n - 2) * 3];
        int count = 0;
        int current = 0;
        int remaining = n;
        int stuck = 0;
        while (remaining > 3) {
            int a = prev[current];
            int b = next[current];
            // Đi hết một vòng không thấy tai nghĩa là đa giác tự cắt; vẫn cắt tiếp để không bỏ trống cả mảng.
            boolean forced = stuck > remaining;
            if (forced || !reflex[current] && isEar(polygon, a, current, b, next, reflex)) {
                triangles[count++] = a;
                triangles[count++] = current;
                triangles[count++] = b;
                next[a] = b;
                prev[b] = a;
                reflex[a] = !isConvex(polygon, prev[a], a, b);
                reflex[b] = !isConvex(polygon, a, b, next[b]);
                remaining--;
                stuck = 0;
            } else {
                stuck++;
            }
            current = b;
        }
        if (remaining == 3) {
            triangles[count++] = prev[current];
            triangles[count++] = current;
            triangles[count++] = next[current];
        }
        return Arrays.copyOf(triangles, count);
    }

    private static boolean isConvex(Polygon2 p, int a, int b, int c) {
        return orient(p.get(a), p.get(b), p.get(c)) >= -1e-12;
    }

    private static boolean isEar(Polygon2 p, int a, int b, int c, int[] next, boolean[] reflex) {
        Vec2 va = p.get(a);
        Vec2 vb = p.get(b);
        Vec2 vc = p.get(c);
        for (int i = next[c]; i != a; i = next[i]) {
            if (!reflex[i]) continue;
            Vec2 q = p.get(i);
            if (orient(va, vb, q) > 1e-12 && orient(vb, vc, q) > 1e-12 && orient(vc, va, q) > 1e-12) return false;
        }
        return true;
    }

    private static double orient(Vec2 a, Vec2 b, Vec2 c) { return b.sub(a).cross(c.sub(a)); }
}

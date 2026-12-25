package dev.paperstage.geometry;

import dev.paperstage.math.Vec2;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.BitSet;
import java.util.Deque;
import java.util.List;

/** Rút gọn đường viền bằng Douglas–Peucker (dùng ngăn xếp, không đệ quy). */
public final class OutlineSimplifier {
    private OutlineSimplifier() { }

    public static Polygon2 simplify(Polygon2 polygon, double tolerance) {
        List<Vec2> pts = polygon.points();
        int n = pts.size();
        if (n <= 4) return polygon;
        int far = farthestFromFirst(pts);
        BitSet keep = new BitSet(n);
        keep.set(0);
        keep.set(far);
        Deque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[]{0, far});
        stack.push(new int[]{far, n});
        while (!stack.isEmpty()) {
            int[] range = stack.pop();
            Vec2 a = pts.get(range[0]);
            Vec2 b = pts.get(range[1] % n);
            double worst = tolerance;
            int index = -1;
            for (int i = range[0] + 1; i < range[1]; i++) {
                double d = distanceToSegment(pts.get(i), a, b);
                if (d > worst) {
                    worst = d;
                    index = i;
                }
            }
            if (index >= 0) {
                keep.set(index);
                stack.push(new int[]{range[0], index});
                stack.push(new int[]{index, range[1]});
            }
        }
        List<Vec2> out = new ArrayList<>();
        keep.stream().forEach(i -> out.add(pts.get(i)));
        return out.size() < 3 ? polygon : new Polygon2(out);
    }

    public static double distanceToSegment(Vec2 p, Vec2 a, Vec2 b) {
        Vec2 d = b.sub(a);
        double len2 = d.x() * d.x() + d.y() * d.y();
        double t = len2 < 1e-18 ? 0 : ((p.x() - a.x()) * d.x() + (p.y() - a.y()) * d.y()) / len2;
        return p.sub(a.lerp(b, Math.clamp(t, 0.0, 1.0))).length();
    }

    private static int farthestFromFirst(List<Vec2> pts) {
        Vec2 first = pts.getFirst();
        int best = 1;
        for (int i = 2; i < pts.size(); i++) {
            if (pts.get(i).sub(first).length() > pts.get(best).sub(first).length()) best = i;
        }
        return best;
    }
}

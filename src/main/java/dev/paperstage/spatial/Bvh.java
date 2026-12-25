package dev.paperstage.spatial;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Function;

/**
 * Cây phân cấp hộp bao (BVH) chia theo tiêu chí diện tích bề mặt (SAH) với 12 giỏ.
 * Dựng O(n log n); truy vấn vùng và bắn tia trung bình O(log n + k).
 */
public final class Bvh<T> {
    private static final int LEAF_SIZE = 4;
    private static final int BINS = 12;

    /** Nút lá có items; nút trong có hai con và items = null. */
    private record Node<T>(Aabb bounds, Node<T> left, Node<T> right, List<T> items) { }

    private final Function<T, Aabb> boundsOf;
    private final Node<T> root;

    public Bvh(List<T> items, Function<T, Aabb> boundsOf) {
        this.boundsOf = boundsOf;
        this.root = items.isEmpty() ? null : build(items);
    }

    /** Gọi visitor cho mọi vật có hộp bao chạm vùng area. */
    public void query(Aabb area, Consumer<T> visitor) {
        if (root != null) query(root, area, visitor);
    }

    /** Gọi visitor cho mọi vật có hộp bao bị tia cắt trong đoạn [0, maxT]. */
    public void raycast(Ray ray, double maxT, Consumer<T> visitor) {
        if (root != null) raycast(root, ray, maxT, visitor);
    }

    private void query(Node<T> node, Aabb area, Consumer<T> visitor) {
        if (!node.bounds.overlaps(area)) return;
        if (node.items == null) {
            query(node.left, area, visitor);
            query(node.right, area, visitor);
            return;
        }
        for (T item : node.items) if (boundsOf.apply(item).overlaps(area)) visitor.accept(item);
    }

    private void raycast(Node<T> node, Ray ray, double maxT, Consumer<T> visitor) {
        if (!node.bounds.hitBy(ray, maxT)) return;
        if (node.items == null) {
            raycast(node.left, ray, maxT, visitor);
            raycast(node.right, ray, maxT, visitor);
            return;
        }
        for (T item : node.items) if (boundsOf.apply(item).hitBy(ray, maxT)) visitor.accept(item);
    }

    private Node<T> build(List<T> items) {
        Aabb bounds = Aabb.EMPTY;
        Aabb centers = Aabb.EMPTY;
        for (T item : items) {
            Aabb box = boundsOf.apply(item);
            bounds = bounds.union(box);
            centers = centers.include(box.center());
        }
        int axis = longestAxis(centers);
        double low = component(centers.min(), axis);
        double extent = component(centers.max(), axis) - low;
        if (items.size() <= LEAF_SIZE || extent < 1e-9) return new Node<>(bounds, null, null, List.copyOf(items));

        int split = bestSplit(items, axis, low, extent);
        List<T> left = new ArrayList<>();
        List<T> right = new ArrayList<>();
        for (T item : items) (binOf(item, axis, low, extent) <= split ? left : right).add(item);
        return new Node<>(bounds, build(left), build(right), null);
    }

    /** Quét hai chiều qua các giỏ để tìm chỗ cắt có tổng (diện tích × số vật) nhỏ nhất. */
    private int bestSplit(List<T> items, int axis, double low, double extent) {
        Aabb[] boxes = new Aabb[BINS];
        int[] counts = new int[BINS];
        Arrays.fill(boxes, Aabb.EMPTY);
        for (T item : items) {
            int bin = binOf(item, axis, low, extent);
            boxes[bin] = boxes[bin].union(boundsOf.apply(item));
            counts[bin]++;
        }
        double[] rightCost = new double[BINS];
        Aabb box = Aabb.EMPTY;
        int count = 0;
        for (int i = BINS - 1; i > 0; i--) {
            box = box.union(boxes[i]);
            count += counts[i];
            rightCost[i - 1] = box.surface() * count;
        }
        box = Aabb.EMPTY;
        count = 0;
        int best = 0;
        double bestCost = Double.POSITIVE_INFINITY;
        for (int i = 0; i < BINS - 1; i++) {
            box = box.union(boxes[i]);
            count += counts[i];
            double cost = box.surface() * count + rightCost[i];
            if (cost < bestCost) {
                bestCost = cost;
                best = i;
            }
        }
        return best;
    }

    private int binOf(T item, int axis, double low, double extent) {
        double c = component(boundsOf.apply(item).center(), axis);
        return Math.min(BINS - 1, (int) ((c - low) / extent * BINS));
    }

    private static int longestAxis(Aabb box) {
        Vec3 d = box.max().sub(box.min());
        return d.x() >= d.y() && d.x() >= d.z() ? 0 : d.y() >= d.z() ? 1 : 2;
    }

    private static double component(Vec3 v, int axis) { return axis == 0 ? v.x() : axis == 1 ? v.y() : v.z(); }
}

package dev.paperstage.physics;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;

/**
 * Tìm đường bấm-chuột-để-đi: A* trên lưới ô 10 cm trong vùng được đi, rồi kéo thẳng các đoạn nhìn thấy nhau.
 * Ô bị chặn khi thân nhân vật đứng đó sẽ đụng một tờ giấy cứng, nên thêm đồ vào phòng là đường tự né.
 */
public final class GridPath {
    private static final double CELL = 0.1;
    private static final long WINDOW = 400_000;

    private final CollisionWorld world;
    private final double x0, y0;
    private final int nx, ny;
    private final byte[] state;

    /** bounds: {x nhỏ, x lớn, y nhỏ, y lớn}. */
    public GridPath(CollisionWorld world, List<Double> bounds) {
        this.world = world;
        x0 = bounds.get(0);
        y0 = bounds.get(2);
        nx = (int) Math.round((bounds.get(1) - x0) / CELL) + 1;
        ny = (int) Math.round((bounds.get(3) - y0) / CELL) + 1;
        state = new byte[nx * ny];
    }

    public boolean blocked(double x, double y) {
        double r = CharacterBody.RADIUS;
        Vec3 low = new Vec3(x, y, CharacterController.STEP_HEIGHT + 1e-3), high = new Vec3(x, y, CharacterBody.HEIGHT - r);
        boolean[] hit = {false};
        world.near(Aabb.EMPTY.include(low).include(high).grow(r), c -> {
            if (hit[0] || !c.solid()) return;
            SheetCollider.Closest near = c.closestTo(low, high);
            if (near.distance() < r - 0.01 && near.onSheet().z() >= CharacterController.STEP_HEIGHT) hit[0] = true;
        });
        return hit[0];
    }

    private boolean free(int i) {
        if (state[i] == 0) state[i] = (byte) (blocked(x0 + (i % nx) * CELL, y0 + (i / nx) * CELL) ? 2 : 1);
        return state[i] == 1;
    }

    private int cell(Vec3 p) {
        int x = Math.clamp(Math.round((p.x() - x0) / CELL), 0, nx - 1);
        int y = Math.clamp(Math.round((p.y() - y0) / CELL), 0, ny - 1);
        return y * nx + x;
    }

    /** Các điểm lần lượt phải đi qua; đích bị chặn thì tới ô trống gần đích nhất. Rỗng nếu đã ở đó. */
    public List<Vec3> find(Vec3 from, Vec3 to) {
        if ((long) nx * ny > WINDOW) {
            double pad = 9;
            GridPath part = new GridPath(world, List.of(
                    Math.max(x0, Math.min(from.x(), to.x()) - pad), Math.min(x0 + (nx - 1) * CELL, Math.max(from.x(), to.x()) + pad),
                    Math.max(y0, Math.min(from.y(), to.y()) - pad), Math.min(y0 + (ny - 1) * CELL, Math.max(from.y(), to.y()) + pad)));
            if ((long) part.nx * part.ny < (long) nx * ny) return part.search(from, to); // hai đầu quá xa thì cắt cũng vẫn rộng: cứ tìm trên phần đã cắt
        }
        return search(from, to);
    }

    private List<Vec3> search(Vec3 from, Vec3 to) {
        int start = cell(from), goal = cell(to), best = start;
        double[] cost = new double[nx * ny];
        int[] parent = new int[nx * ny];
        Arrays.fill(cost, Double.POSITIVE_INFINITY);
        boolean[] done = new boolean[nx * ny];
        cost[start] = 0;
        parent[start] = -1;
        PriorityQueue<double[]> open = new PriorityQueue<>(Comparator.comparingDouble(e -> e[0]));
        open.add(new double[]{distance(start, goal), start});
        while (!open.isEmpty()) {
            int at = (int) open.poll()[1];
            if (done[at]) continue;
            done[at] = true;
            if (distance(at, goal) < distance(best, goal)) best = at;
            if (at == goal) break;
            for (int dy = -1; dy <= 1; dy++) {
                for (int dx = -1; dx <= 1; dx++) {
                    int x = at % nx + dx, y = at / nx + dy;
                    if ((dx == 0 && dy == 0) || x < 0 || y < 0 || x >= nx || y >= ny) continue;
                    int next = y * nx + x;
                    // đi chéo thì hai ô kề cũng phải trống, không lách qua góc tủ
                    if (done[next] || !free(next) || (dx != 0 && dy != 0 && (!free(at + dx) || !free(at + dy * nx)))) continue;
                    double c = cost[at] + Math.hypot(dx, dy);
                    if (c >= cost[next]) continue;
                    cost[next] = c;
                    parent[next] = at;
                    open.add(new double[]{c + distance(next, goal), next});
                }
            }
        }
        List<Vec3> cells = new ArrayList<>();
        for (int i = best; i != start && i >= 0; i = parent[i]) cells.add(point(i, from.z()));
        return straighten(from, cells.reversed());
    }

    private List<Vec3> straighten(Vec3 from, List<Vec3> path) {
        List<Vec3> out = new ArrayList<>();
        Vec3 at = from;
        for (int i = 0; i < path.size(); ) {
            int far = i;
            while (far + 1 < path.size() && clear(at, path.get(far + 1))) far++;
            at = path.get(far);
            out.add(at);
            i = far + 1;
        }
        return out;
    }

    private boolean clear(Vec3 a, Vec3 b) {
        int steps = (int) Math.ceil(Math.hypot(b.x() - a.x(), b.y() - a.y()) / (CELL * 0.5));
        for (int i = 1; i <= steps; i++) {
            Vec3 p = a.lerp(b, (double) i / steps);
            if (!free(cell(p))) return false;
        }
        return true;
    }

    private Vec3 point(int i, double z) { return new Vec3(x0 + (i % nx) * CELL, y0 + (i / nx) * CELL, z); }

    /** Khoảng cách bát giác, đúng với lưới đi được 8 hướng. */
    private double distance(int a, int b) {
        int dx = Math.abs(a % nx - b % nx), dy = Math.abs(a / nx - b / nx);
        return Math.max(dx, dy) + (Math.sqrt(2) - 1) * Math.min(dx, dy);
    }
}

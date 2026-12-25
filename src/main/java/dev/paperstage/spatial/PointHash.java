package dev.paperstage.spatial;

import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Băm không gian cho điểm: tìm điểm gần nhất trong bán kính với chi phí trung bình O(1). */
public final class PointHash<T> {
    private record Cell(int x, int y, int z) { }
    public record Entry<T>(Vec3 point, T value) { }

    private final double radius;
    private final Map<Cell, List<Entry<T>>> cells = new HashMap<>();

    public PointHash(double radius) { this.radius = Math.max(radius, 1e-3); }

    public void add(Vec3 point, T value) {
        cells.computeIfAbsent(cellOf(point), k -> new ArrayList<>()).add(new Entry<>(point, value));
    }

    /** @return điểm gần nhất trong bán kính, hoặc null. */
    public Entry<T> nearest(Vec3 p) {
        Cell c = cellOf(p);
        Entry<T> best = null;
        double bestDistance = radius;
        for (int x = c.x - 1; x <= c.x + 1; x++) {
            for (int y = c.y - 1; y <= c.y + 1; y++) {
                for (int z = c.z - 1; z <= c.z + 1; z++) {
                    for (Entry<T> e : cells.getOrDefault(new Cell(x, y, z), List.of())) {
                        double d = e.point.distance(p);
                        if (d <= bestDistance) {
                            bestDistance = d;
                            best = e;
                        }
                    }
                }
            }
        }
        return best;
    }

    private Cell cellOf(Vec3 p) {
        return new Cell((int) Math.floor(p.x() / radius), (int) Math.floor(p.y() / radius),
                (int) Math.floor(p.z() / radius));
    }
}

package dev.paperstage.spatial;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Lưới ô băm cho mặt phẳng vô cực: chỉ ô có vật mới tốn bộ nhớ.
 * Camera chỉ tải những ô có hộp bao nằm trong khối nhìn.
 */
public final class ChunkGrid<T> {
    public static final double CELL_SIZE = 12;
    private static final int OFFSET = 1 << 23;

    public static final class Cell<T> {
        private final long key;
        private final List<T> items = new ArrayList<>();
        private Aabb bounds = Aabb.EMPTY;

        private Cell(long key) { this.key = key; }

        public long key() { return key; }
        public List<T> items() { return items; }
        public Aabb bounds() { return bounds; }

        /** Khoảng cách trên mặt đất từ một điểm tới mép ô (đứng trong ô là 0). */
        public double distance(Vec3 p) {
            double dx = Math.max(0, Math.max(bounds.min().x() - p.x(), p.x() - bounds.max().x()));
            double dy = Math.max(0, Math.max(bounds.min().y() - p.y(), p.y() - bounds.max().y()));
            return Math.hypot(dx, dy);
        }
    }

    private final Map<Long, Cell<T>> cells = new HashMap<>();

    public void insert(T item, Vec3 anchor, Aabb bounds) {
        Cell<T> cell = cells.computeIfAbsent(keyOf(anchor), Cell::new);
        cell.items.add(item);
        cell.bounds = cell.bounds.union(bounds);
    }

    public Cell<T> cell(long key) { return cells.get(key); }
    public Collection<Cell<T>> cells() { return cells.values(); }

    public List<Cell<T>> visible(Frustum frustum) {
        return cells.values().stream().filter(cell -> frustum.sees(cell.bounds)).toList();
    }

    /** Ghép hai số 24 bit để khóa vẫn chính xác khi gửi qua JavaScript (giới hạn 2^53). */
    public static long keyOf(Vec3 p) {
        long cx = (long) Math.floor(p.x() / CELL_SIZE) + OFFSET;
        long cy = (long) Math.floor(p.y() / CELL_SIZE) + OFFSET;
        return cx << 24 | cy;
    }
}

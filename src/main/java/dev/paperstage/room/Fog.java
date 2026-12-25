package dev.paperstage.room;

import dev.paperstage.math.Vec3;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/**
 * Sương mù trong nhà: chỗ nào chưa đi qua thì che kín. Mỗi khu khai "fog" trong data/house:
 * color là màu che, seen là những chỗ [x, y, bán kính] đã biết sẵn từ trước khi người chơi đặt chân tới.
 * Nhớ theo ô vuông nhỏ trên mặt sàn, giữ riêng cho từng map và khu.
 */
public final class Fog {
    private static final double CELL = 0.25, REACH = 1.45, MARGIN = 1.6; // mét
    private final Map<String, Set<Integer>> seen = new LinkedHashMap<>();

    /** Đánh dấu vùng quanh chỗ đang đứng; lần đầu vào khu thì mở luôn những chỗ đã biết sẵn. */
    public void walk(String key, JsonView fog, Vec3 at) {
        Set<Integer> cells = seen.get(key);
        if (cells == null) {
            seen.put(key, cells = new TreeSet<>());
            if (fog.has("seen"))
                for (Object spot : fog.list("seen")) {
                    List<?> s = (List<?>) spot;
                    open(cells, number(s.get(0)), number(s.get(1)), number(s.get(2)));
                }
        }
        open(cells, at.x(), at.y(), REACH);
    }

    public void reveal(String key, double x, double y, double radius) { open(seen.computeIfAbsent(key, k -> new TreeSet<>()), x, y, radius); }

    public boolean seen(String key, double x, double y) {
        return seen.getOrDefault(key, Set.of()).contains(cell(index(x), index(y)));
    }

    public void clear() { seen.clear(); }

    private static double number(Object value) { return ((Number) value).doubleValue(); }

    private static int index(double metres) { return (int) Math.floor(metres / CELL); }

    private static int cell(int x, int y) { return (x + 2048 << 12) | (y + 2048); }

    private static void open(Set<Integer> cells, double x, double y, double radius) {
        for (int i = index(x - radius); i <= index(x + radius); i++)
            for (int j = index(y - radius); j <= index(y + radius); j++)
                if (Math.hypot((i + 0.5) * CELL - x, (j + 0.5) * CELL - y) <= radius) cells.add(cell(i, j));
    }

    /** Tấm che của một khu cho trình duyệt: lưới ô phủ vùng đi được nới thêm lề, mỗi ô một byte đã thấy hay chưa. */
    public Map<String, Object> frame(String key, JsonView fog, List<Double> area) {
        int left = index(area.get(0) - MARGIN), right = index(area.get(1) + MARGIN);
        int low = index(area.get(2) - MARGIN), high = index(area.get(3) + MARGIN);
        int cols = right - left + 1, rows = high - low + 1;
        byte[] bytes = new byte[cols * rows];
        Set<Integer> cells = seen.getOrDefault(key, Set.of());
        for (int j = 0; j < rows; j++)
            for (int i = 0; i < cols; i++)
                if (cells.contains(cell(left + i, low + j))) bytes[j * cols + i] = -1;
        return Json.object("key", key, "color", fog.text("color", "#000000"), "at", List.of(left * CELL, low * CELL, cols * CELL, rows * CELL),
                "grid", List.of(cols, rows), "seen", Base64.getEncoder().encodeToString(bytes));
    }

    public Map<String, Object> save() {
        Map<String, Object> out = new LinkedHashMap<>();
        seen.forEach((key, cells) -> out.put(key, List.copyOf(cells)));
        return out;
    }

    public void restore(JsonView saved) {
        seen.clear();
        for (Object key : saved.map().keySet()) {
            Set<Integer> cells = new TreeSet<>();
            for (Object cell : new ArrayList<>(saved.list((String) key))) cells.add(((Number) cell).intValue());
            seen.put((String) key, cells);
        }
    }
}

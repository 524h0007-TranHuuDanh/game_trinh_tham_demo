package dev.paperstage.room;

import dev.paperstage.math.Vec3;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.GridPath;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Căn nhà nhiều khu (data/house): mỗi khu một vùng đi riêng, máy quay riêng và những mô hình chỉ vẽ khi nhân vật ở đó.
 * Khu nối với nhau bằng đồ vật kiểu "door". Trong một khu có thể có cầu thang: đi từ chân lên đỉnh theo đường đã khai.
 */
final class House {
    private static final double UPSTAIRS = 0.3;
    private final JsonView doc;

    House(JsonView doc) { this.doc = doc; }

    String home() { return doc.text("home", ""); }

    private JsonView zone(String id) { return doc.child("zones").child(id); }

    /** Vùng đi được của khu: {x nhỏ, x lớn, y nhỏ, y lớn}; khu không khai thì dùng của map. */
    List<Double> area(String id, List<Double> fallback) {
        return zone(id).has("area") ? java.util.Arrays.stream(zone(id).numbers("area")).boxed().toList() : fallback;
    }

    /** Sương mù của khu; null là khu không che. */
    JsonView fog(String id) { return zone(id).has("fog") ? zone(id).child("fog") : null; }

    Object camera(String id) { return zone(id).has("camera") ? zone(id).child("camera").map() : null; }

    /** Mô hình của các khu khác: không vẽ (vẫn va chạm). Mô hình không khu nào nhận thì thuộc khu gốc. */
    Set<String> unseen(String current, Iterable<String> placed) {
        Map<String, String> owner = new HashMap<>();
        for (Object key : doc.child("zones").map().keySet())
            if (zone((String) key).has("models"))
                zone((String) key).list("models").forEach(m -> owner.put(String.valueOf(m), (String) key));
        Set<String> out = new HashSet<>();
        for (String id : placed) if (!owner.getOrDefault(id, home()).equals(current)) out.add(id);
        return out;
    }

    /** Cửa đầu tiên phải qua để từ khu này tới khu kia (tìm theo chiều rộng), rỗng là không có lối. */
    String nextDoor(String from, String to, Map<String, JsonView> objects) {
        ArrayDeque<String[]> open = new ArrayDeque<>(); // [khu, cửa đầu tiên]
        Set<String> seen = new HashSet<>(Set.of(from));
        open.add(new String[]{from, ""});
        while (!open.isEmpty()) {
            String[] at = open.poll();
            for (Map.Entry<String, JsonView> e : objects.entrySet()) {
                JsonView o = e.getValue();
                if (!o.has("to") || !o.text("zone", home()).equals(at[0])) continue;
                String next = o.child("to").text("zone", home()), first = at[1].isEmpty() ? e.getKey() : at[1];
                if (next.equals(to)) return first;
                if (seen.add(next)) open.add(new String[]{next, first});
            }
        }
        return "";
    }

    /** Đường đi trong một khu, có cầu thang thì qua chân thang rồi mới lên, hoặc xuống hết thang rồi mới đi tiếp. */
    List<Vec3> route(String id, CollisionWorld world, List<Double> area, Vec3 from, Vec3 to) {
        boolean high = from.z() > UPSTAIRS, goal = to.z() > UPSTAIRS;
        if (!zone(id).has("stairs") || (!high && !goal)) return new GridPath(world, area).find(from, to);
        Vec3 foot = zone(id).child("stairs").vector("foot"), top = zone(id).child("stairs").vector("top");
        List<Vec3> path = new ArrayList<>();
        if (high && goal) path.add(to);
        else if (goal) {
            path.addAll(new GridPath(world, area).find(from, foot));
            path.add(foot);
            path.add(top);
            path.add(to);
        } else {
            path.add(top);
            path.add(foot);
            path.addAll(new GridPath(world, area).find(foot, to));
        }
        return path;
    }
}

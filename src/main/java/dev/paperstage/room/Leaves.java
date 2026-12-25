package dev.paperstage.room;

import dev.paperstage.math.Affine;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Cánh cửa xoay quanh bản lề. Đồ vật khai "leaf": {"model", "hinge": [x, y], "open": độ, "seconds"}. */
final class Leaves {
    private record Leaf(Vec3 hinge, double open, double seconds) { }

    private final Map<String, Leaf> leaves = new HashMap<>();   // theo mô hình
    private final Map<String, Double> swing = new HashMap<>();  // 0 khép .. 1 mở hết
    private final Set<String> opening = new HashSet<>();

    void load(JsonView objects) {
        leaves.clear();
        shut();
        if (objects == null) return;
        for (Object key : objects.map().keySet()) {
            JsonView o = objects.child((String) key);
            if (!o.has("leaf")) continue;
            JsonView leaf = o.child("leaf");
            double[] h = leaf.numbers("hinge");
            leaves.put(leaf.text("model", ""), new Leaf(new Vec3(h[0], h[1], 0), leaf.number("open", 70), leaf.number("seconds", 0.7)));
        }
    }

    void shut() {
        swing.clear();
        opening.clear();
    }

    Set<String> models() { return leaves.keySet(); }

    private static String model(JsonView door) { return door.has("leaf") ? door.child("leaf").text("model", "") : ""; }

    /** Vật xoay rồi ở yên đó (cái ghế, cánh tủ): bật là xoay tới góc open, tắt là về ngay ngắn. */
    void set(JsonView o, boolean turned) {
        if (turned) opening.add(model(o));
        else opening.remove(model(o));
    }

    /** Đã xoay sẵn từ đầu. */
    void preset(JsonView o) {
        opening.add(model(o));
        swing.put(model(o), 1.0);
    }

    void open(JsonView door) { if (door.has("leaf")) opening.add(model(door)); }

    /** Vừa bước qua: cánh cửa phía bên này còn đang mở, rồi khép lại sau lưng. */
    void closeBehind(JsonView door) {
        if (!door.has("leaf")) return;
        opening.remove(model(door));
        swing.put(model(door), 1.0);
    }

    void tick(double dt) {
        leaves.forEach((model, leaf) -> {
            double now = swing.getOrDefault(model, 0.0), goal = opening.contains(model) ? 1 : 0;
            if (now != goal) swing.put(model, goal > now ? Math.min(goal, now + dt / leaf.seconds) : Math.max(goal, now - dt / leaf.seconds));
        });
    }

    /** Khung của mô hình sau khi xoay quanh bản lề; mô hình không phải cánh cửa thì giữ nguyên. */
    Affine turn(String model, Affine frame) {
        Leaf leaf = leaves.get(model);
        double k = swing.getOrDefault(model, 0.0);
        if (leaf == null || k <= 0) return frame;
        Affine spin = Affine.placement(Vec3.ZERO, leaf.open * Smooth.lerp(0, 1, k * k * (3 - 2 * k)), 1);
        return spin.moved(leaf.hinge.sub(spin.point(leaf.hinge))).compose(frame);
    }
}

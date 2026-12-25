package dev.paperstage.actor.body;

import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;

import java.util.EnumMap;
import java.util.Map;

/**
 * Lớp chỉnh dáng đè lên chuyển động tự sinh: mỗi nút được ghim vào một điểm (cm, theo thân nhân vật:
 * x âm là bên phải của họ, y lên, z ra trước). Ghim và thả đều pha mượt; kéo đi thì theo đường cong.
 */
public final class PoseEdit {
    private static final double BLEND = 4; // một giây pha được chừng này lần, tức mất 0,25 giây

    private static final class Pin {
        Vec3 at, from, control;
        double weight, time, duration;
        boolean on;
    }

    private final Map<Handle, Pin> pins = new EnumMap<>(Handle.class);

    public void set(Handle handle, Vec3 at) {
        Pin p = pins.computeIfAbsent(handle, h -> new Pin());
        p.at = at;
        p.duration = 0;
        p.on = true;
    }

    /**
     * Đi từ chỗ đang đứng tới đích theo đường cong Bezier bậc hai.
     * through là điểm đường cong đi qua ở giữa chừng (kéo khúc giữa của nét để uốn); null thì đi thẳng.
     */
    public void move(Handle handle, Vec3 from, Vec3 to, Vec3 through, double seconds) {
        set(handle, from);
        Pin p = pins.get(handle);
        Vec3 middle = from.lerp(to, 0.5);
        p.from = from;
        p.control = through == null ? middle : middle.lerp(through, 2);
        p.at = to;
        p.time = 0;
        p.duration = Math.max(0.01, seconds);
        p.weight = 1;
    }

    public void release(Handle handle) {
        Pin p = pins.get(handle);
        if (p != null) p.on = false;
    }

    public void releaseAll() { pins.values().forEach(p -> p.on = false); }

    /** Các nút đang ghim và điểm đích của chúng. */
    public Map<Handle, Vec3> pinned() {
        Map<Handle, Vec3> out = new EnumMap<>(Handle.class);
        pins.forEach((h, p) -> { if (p.on) out.put(h, p.at); });
        return out;
    }

    void advance(double dt) {
        pins.values().forEach(p -> {
            p.weight = Math.clamp(p.weight + (p.on ? dt : -dt) * BLEND, 0.0, 1.0);
            if (p.duration > 0) {
                p.time += dt;
                if (p.time >= p.duration) p.duration = 0;
            }
        });
        pins.values().removeIf(p -> !p.on && p.weight <= 0);
    }

    boolean holds(Handle handle) { return pins.containsKey(handle); }

    /** Vị trí sau khi pha giữa chỗ tự nhiên và chỗ ghim. */
    Vec3 apply(Handle handle, Vec3 natural) {
        Pin p = pins.get(handle);
        if (p == null) return natural;
        Vec3 goal = p.at;
        if (p.duration > 0) {
            double t = Smooth.ease(p.time / p.duration);
            goal = p.from.lerp(p.control, t).lerp(p.control.lerp(p.at, t), t);
        }
        return natural.lerp(goal, Smooth.ease(p.weight));
    }
}

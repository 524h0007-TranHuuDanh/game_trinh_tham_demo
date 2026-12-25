package dev.paperstage.scene;

import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Phông vẽ tay của một map: các lớp ảnh xếp theo chiều sâu, khung máy quay khi chơi và vùng được phép đi.
 * Bất biến nên chụp lịch sử chỉ cần giữ tham chiếu.
 * view là {độ chúc (độ), khoảng cách (m), độ cao điểm ngắm (m)}; bounds là {x nhỏ, x lớn, y nhỏ, y lớn}. Rỗng là không đặt.
 * look là tông riêng đè lên tông màu của map (trời, nắng, nét mực, nhoè hậu cảnh), cùng cách ghi với mục look của phòng.
 */
public record Backdrop(List<Layer> layers, List<Double> view, List<Double> bounds, Map<String, Object> look) {
    public static final Backdrop NONE = new Backdrop(List.of(), List.of(), List.of(), Map.of());

    /** at là giữa cạnh đáy (lớp dựng đứng) hoặc tâm (lớp nằm trên đất); width theo trục y, height theo trục z hoặc x. */
    public record Layer(String id, String image, Vec3 at, double width, double height, boolean flat) { }

    public Backdrop with(Layer layer) {
        List<Layer> out = new ArrayList<>(layers);
        int i = 0;
        while (i < out.size() && !out.get(i).id().equals(layer.id())) i++;
        if (i == out.size()) out.add(layer);
        else out.set(i, layer);
        return new Backdrop(List.copyOf(out), view, bounds, look);
    }

    public Backdrop without(String id) {
        List<Layer> out = layers.stream().filter(l -> !l.id().equals(id)).toList();
        if (out.size() == layers.size()) throw new IllegalArgumentException("Map không có lớp cảnh '" + id + "'");
        return new Backdrop(out, view, bounds, look);
    }

    public Backdrop withView(List<Double> value) { return new Backdrop(layers, List.copyOf(value), bounds, look); }

    public Backdrop withBounds(List<Double> value) { return new Backdrop(layers, view, List.copyOf(value), look); }

    public Backdrop withLook(Map<String, Object> value) { return new Backdrop(layers, view, bounds, Map.copyOf(value)); }

    /** Kéo một vị trí về trong vùng được đi. */
    public Vec3 clamp(Vec3 p) {
        if (bounds.isEmpty()) return p;
        return new Vec3(Math.clamp(p.x(), bounds.get(0), bounds.get(1)), Math.clamp(p.y(), bounds.get(2), bounds.get(3)), p.z());
    }
}

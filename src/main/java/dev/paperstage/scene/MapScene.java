package dev.paperstage.scene;

import dev.paperstage.math.Vec3;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Dữ liệu một map: tông màu, điểm xuất phát và các mô hình đã đặt. */
public final class MapScene {
    private final String id;
    private final Map<String, Placement> placements = new LinkedHashMap<>();
    private Theme theme = Theme.DUSK;
    private Vec3 spawn = Vec3.ZERO;
    private Backdrop backdrop = Backdrop.NONE;

    public MapScene(String id) { this.id = id; }

    public String id() { return id; }
    public Theme theme() { return theme; }
    public void setTheme(Theme value) { theme = value; }
    public Vec3 spawn() { return spawn; }
    public void setSpawn(Vec3 value) { spawn = value; }
    public Backdrop backdrop() { return backdrop; }
    public void setBackdrop(Backdrop value) { backdrop = value; }
    public Collection<Placement> placements() { return placements.values(); }
    /** Thay toàn bộ nội dung, dùng khi hoàn tác. */
    public void restore(Theme newTheme, Vec3 newSpawn, List<Placement> items) {
        theme = newTheme;
        spawn = newSpawn;
        placements.clear();
        items.forEach(this::put);
    }

    public void put(Placement placement) { placements.put(placement.id(), placement); }
    public void remove(String placementId) { placements.remove(get(placementId).id()); }
    public void removeModel(String modelId) { placements.values().removeIf(p -> p.model().equals(modelId)); }

    public Placement get(String placementId) {
        Placement p = placements.get(placementId);
        if (p == null) throw new IllegalArgumentException("Map không có vật '" + placementId + "'");
        return p;
    }

    /** Sinh tên chưa dùng dạng model_1, model_2... */
    public String freshId(String model) {
        int n = 1;
        while (placements.containsKey(model + "_" + n)) n++;
        return model + "_" + n;
    }
}

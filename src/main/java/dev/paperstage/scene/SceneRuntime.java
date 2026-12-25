package dev.paperstage.scene;

import dev.paperstage.animation.Animator;
import dev.paperstage.math.Aabb;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.LightSource;
import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.SheetCollider;
import dev.paperstage.spatial.ChunkGrid;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Bản dựng từ MapScene để chạy: lưới ô cho hiển thị và BVH cho va chạm. Sửa map thì dựng lại. */
public final class SceneRuntime {
    private static final int MAX_LIGHTS = 24;

    /** Đèn đã đổi sang tọa độ thế giới. */
    public record WorldLight(Vec3 position, LightSource source, double scale) { }

    private final String id;
    private final Theme theme;
    private final ChunkGrid<PlacedModel> grid = new ChunkGrid<>();
    private final List<WorldLight> lights = new ArrayList<>();
    private final Map<String, Animator> animators = new HashMap<>();
    private final CollisionWorld collision;

    /** hidden: những vật đang bị giấu (rèm đã kéo, đèn đã tắt); loose: những vật người ta kéo, cầm đi được nên vẽ rời;
     *  unseen: những vật ở khu khác trong nhà, vẫn chặn đường nhưng không vẽ. */
    public SceneRuntime(String id, MapScene map, ModelLibrary library, SceneRuntime previous, Set<String> hidden, Set<String> loose, Set<String> unseen) {
        this.id = id;
        this.theme = map.theme();
        List<SheetCollider> colliders = new ArrayList<>();
        int slot = 0;
        for (Placement placement : map.placements()) {
            PaperModel model = library.find(placement.model());
            if (model == null || hidden.contains(placement.id())) continue;
            Affine frame = placement.frame();
            Aabb bounds = Aabb.EMPTY;
            int firstSlot = slot;
            for (PaperSheet sheet : model.sheets()) {
                if (sheet.visible() && !sheet.form().path().isEmpty()) {
                    // Dải, ống chạy theo đường cong không có mặt phẳng để va chạm, chỉ cần khung bao để hiện.
                    for (Vec3 p : sheet.form().path()) bounds = bounds.include(frame.point(p.add(sheet.position())));
                } else if (sheet.visible()) {
                    SheetCollider c = new SheetCollider(frame.compose(sheet.frame()), sheet, placement.id(), slot, sheet.solid());
                    colliders.add(c);
                    bounds = bounds.union(c.bounds());
                }
                slot++;
            }
            if (bounds.isEmpty() || unseen.contains(placement.id())) continue;
            Animator animator = placement.isAnimated() || loose.contains(placement.id()) ? animatorFor(placement, model, previous) : null;
            grid.insert(new PlacedModel(placement, model, frame, animator == null ? bounds : bounds.grow(0.5),
                    firstSlot, animator), placement.position(),
                    loose.contains(placement.id()) ? bounds.grow(6) : bounds); // vật bị dời đi vẫn phải vẽ dù chỗ đặt gốc khuất khỏi khung
            for (LightSource light : model.lights()) {
                lights.add(new WorldLight(frame.point(light.position()), light, placement.scale()));
            }
        }
        collision = new CollisionWorld(colliders);
    }

    public String id() { return id; }
    public Theme theme() { return theme; }
    public ChunkGrid<PlacedModel> grid() { return grid; }
    public CollisionWorld collision() { return collision; }

    public void advance(double dt) { animators.values().forEach(a -> a.advance(dt)); }

    public List<WorldLight> lightsNear(Vec3 center) {
        return lights.stream().sorted(Comparator.comparingDouble(l -> l.position.distance(center)))
                .limit(MAX_LIGHTS).toList();
    }

    /** Dấu vân tay nội dung của một ô: đổi vật hoặc đổi mô hình thì trình duyệt mới tải lại. */
    public static int revisionOf(ChunkGrid.Cell<PlacedModel> cell) {
        int hash = 1;
        for (PlacedModel item : cell.items()) {
            if (item.animator() != null) continue;
            hash = hash * 31 + item.placement().hashCode();
            hash = hash * 31 + Long.hashCode(item.model().revision());
            hash = hash * 31 + item.firstSlot();
        }
        return hash;
    }

    /** Giữ nguyên nhịp chuyển động khi cảnh được dựng lại. */
    private Animator animatorFor(Placement placement, PaperModel model, SceneRuntime previous) {
        Animator old = previous == null ? null : previous.animators.get(placement.id());
        Animator animator = old != null && old.model() == model && old.current().equals(placement.clip())
                ? old : new Animator(model, placement.clip(), placement.phase());
        animators.put(placement.id(), animator);
        return animator;
    }
}

package dev.paperstage.engine;

import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.paint.PaintLayer;
import dev.paperstage.scene.MapScene;
import dev.paperstage.scene.Placement;
import dev.paperstage.scene.Theme;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.ProjectStore;

import java.io.IOException;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Dữ liệu dự án đang mở: mô hình, map và phần đang chọn. */
public final class Workspace {
    private final ModelLibrary library = new ModelLibrary();
    private final Map<String, MapScene> maps = new LinkedHashMap<>();
    private final Selection selection = new Selection();
    private final Map<String, Long> savedRevisions = new HashMap<>();
    private final Set<String> savedMaps = new HashSet<>();
    private final ProjectStore store;
    private MapScene map = new MapScene("main");
    private String lead = "";
    /** Cắt cảnh phát khi người chơi bấm E cạnh người đi cùng; rỗng là không có. */
    private String meet = "";
    /** Người đứng cùng vai chính khi mở dự án; rỗng là không có ai. */
    private String partner = "";
    private int documentsSaved;

    public Workspace(ProjectStore store) {
        this.store = store;
        maps.put(map.id(), map);
    }

    public ModelLibrary library() { return library; }
    /** Dữ liệu diễn viên. */
    public DocumentStore documents() { return store.documents(); }
    /** Diễn viên đóng vai người chơi, rỗng là dùng con rối giấy. */
    public String lead() { return lead; }
    public void setLead(String id) { lead = id; }
    public String meet() { return meet; }
    public void setMeet(String name) { meet = name; }
    public String partner() { return partner; }
    public void setPartner(String id) { partner = id; }
    public Selection selection() { return selection; }
    public Collection<MapScene> maps() { return maps.values(); }
    public MapScene map() { return map; }

    public PaperModel selectedModel() {
        if (selection.model().isEmpty()) throw new IllegalArgumentException("Chưa chọn mô hình, hãy dùng: use <mô hình>");
        return library.get(selection.model());
    }

    public PaperSheet selectedSheet() {
        if (selection.sheet().isEmpty()) throw new IllegalArgumentException("Chưa chọn tờ giấy, hãy dùng: use <mô hình>/<tờ>");
        return selectedModel().sheet(selection.sheet());
    }

    public PaintLayer selectedLayer() { return selectedSheet().paint().layer(selection.layer()); }

    public void createMap(String id) {
        map = new MapScene(ModelLibrary.checkId(id));
        maps.put(id, map);
    }

    public void openMap(String id) {
        MapScene found = maps.get(id);
        if (found == null) throw new IllegalArgumentException("Không có map '" + id + "'");
        map = found;
    }

    public void deleteMap(String id) throws IOException {
        if (!maps.containsKey(id)) throw new IllegalArgumentException("Không có map '" + id + "'");
        if (map.id().equals(id)) throw new IllegalArgumentException("Đang mở map này, mở map khác trước đã");
        maps.remove(id);
        store.deleteMap(id);
    }

    /** Đặt lại danh sách mô hình và map sau khi hoàn tác, rồi bỏ những lựa chọn không còn tồn tại. */
    public void restore(List<PaperModel> models, List<MapScene> scenes) {
        library.clear();
        models.forEach(library::add);
        String current = map.id();
        maps.clear();
        scenes.forEach(m -> maps.put(m.id(), m));
        map = maps.getOrDefault(current, scenes.getLast());

        PaperModel model = library.find(selection.model());
        if (model == null) {
            selection.selectModel("");
            return;
        }
        if (!model.clips().containsKey(selection.clip())) selection.previewClip("");
        PaperSheet sheet = model.findSheet(selection.sheet());
        if (sheet == null) selection.selectSheet("");
        else if (sheet.paint().layers().stream().noneMatch(l -> l.name().equals(selection.layer()))) {
            selection.selectLayer(sheet.paint().layers().getFirst().name());
        }
    }

    public void deleteModel(String id) throws IOException {
        library.get(id);
        library.remove(id);
        maps.values().forEach(m -> m.removeModel(id));
        savedRevisions.remove(id);
        store.deleteModel(id);
        if (selection.model().equals(id)) selection.selectModel("");
    }

    /** Cảnh tạm của xưởng: chỉ có mô hình đang chọn đặt ở gốc tọa độ. */
    public MapScene stage() {
        MapScene stage = new MapScene("stage");
        stage.setTheme(Theme.STUDIO);
        if (library.find(selection.model()) != null) {
            stage.put(new Placement("stage", selection.model(), dev.paperstage.math.Vec3.ZERO, 0, 1, selection.clip(), 0));
        }
        return stage;
    }

    /** Số file dữ liệu diễn viên bị ghi hoặc xóa ở lần lưu gần nhất. */
    public int documentsSaved() { return documentsSaved; }

    /** Chỉ ghi những mô hình đã đổi từ lần lưu trước. @return số mô hình đã ghi. */
    public int save() throws IOException {
        int count = 0;
        for (PaperModel model : library.all()) {
            if (Long.valueOf(model.revision()).equals(savedRevisions.get(model.id()))) continue;
            store.saveModel(model);
            savedRevisions.put(model.id(), model.revision());
            count++;
        }
        for (MapScene m : maps.values()) store.saveMap(m);
        // File của những thứ đã lưu rồi bị hoàn tác phải xóa đi, nếu không lần mở sau chúng hiện lại.
        for (String id : List.copyOf(savedRevisions.keySet())) {
            if (library.find(id) != null) continue;
            store.deleteModel(id);
            savedRevisions.remove(id);
        }
        for (String id : savedMaps) if (!maps.containsKey(id)) store.deleteMap(id);
        savedMaps.clear();
        savedMaps.addAll(maps.keySet());
        store.saveSettings(map.id(), lead, partner, meet);
        documentsSaved = documents().save();
        return count;
    }

    public void load() throws IOException {
        library.clear();
        savedRevisions.clear();
        store.loadModels(library);
        library.all().forEach(m -> savedRevisions.put(m.id(), m.revision()));
        String current = store.setting("map", "");
        documents().load();
        lead = store.setting("lead", documents().has("characters/nurse") ? "nurse" : "");
        partner = store.setting("partner", "");
        meet = store.setting("meet", "");
        if (!documents().has("cutscene/" + meet)) meet = "";
        if (!documents().has("characters/" + partner)) partner = "";
        maps.clear();
        store.loadMaps().forEach(m -> maps.put(m.id(), m));
        if (maps.isEmpty()) maps.put("main", new MapScene("main"));
        map = maps.getOrDefault(current, maps.values().iterator().next());
        savedMaps.clear();
        savedMaps.addAll(maps.keySet());
        selection.selectModel("");
    }
}

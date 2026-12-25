package dev.paperstage.model;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;

/** Kho mô hình dùng chung cho mọi map. */
public final class ModelLibrary {
    private static final String ID_PATTERN = "[a-zA-Z0-9_-]{1,40}";

    private final Map<String, PaperModel> models = new LinkedHashMap<>();

    public Collection<PaperModel> all() { return models.values(); }
    public PaperModel find(String id) { return models.get(id); }

    public PaperModel get(String id) {
        PaperModel model = models.get(id);
        if (model == null) throw new IllegalArgumentException("Không có mô hình '" + id + "'");
        return model;
    }

    public PaperModel create(String id) {
        PaperModel model = new PaperModel(checkId(id));
        models.put(id, model);
        return model;
    }

    public void add(PaperModel model) { models.put(model.id(), model); }
    public void remove(String id) { models.remove(id); }
    public void clear() { models.clear(); }

    /** Tên cũng là tên file nên chỉ cho phép ký tự an toàn. */
    public static String checkId(String id) {
        if (!id.matches(ID_PATTERN)) {
            throw new IllegalArgumentException("Tên '" + id + "' chỉ được gồm chữ không dấu, số, _ và -");
        }
        return id;
    }
}

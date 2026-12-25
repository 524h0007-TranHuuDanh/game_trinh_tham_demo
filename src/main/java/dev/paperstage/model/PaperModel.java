package dev.paperstage.model;

import dev.paperstage.animation.AnimationClip;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

/** Mô hình múa rối giấy: nhiều tờ giấy ghép lại, kèm đèn và các chuyển động. */
public final class PaperModel {
    private final String id;
    private final Map<String, PaperSheet> sheets = new LinkedHashMap<>();
    private final Map<String, AnimationClip> clips = new LinkedHashMap<>();
    private final List<LightSource> lights = new ArrayList<>();
    private static final AtomicLong CLOCK = new AtomicLong();

    private long revision = CLOCK.incrementAndGet();

    public PaperModel(String id) { this.id = id; }

    public String id() { return id; }
    public Collection<PaperSheet> sheets() { return sheets.values(); }
    public Map<String, AnimationClip> clips() { return clips; }
    public List<LightSource> lights() { return lights; }

    /** Số phiên bản duy nhất trong toàn engine, đổi sau mỗi lần sửa. */
    public long revision() { return revision; }
    public void touch() { revision = CLOCK.incrementAndGet(); }

    public PaperSheet sheet(String name) {
        PaperSheet sheet = sheets.get(name);
        if (sheet == null) throw new IllegalArgumentException("Mô hình '" + id + "' không có tờ '" + name + "'");
        return sheet;
    }

    public PaperSheet findSheet(String name) { return sheets.get(name); }

    /** Thay toàn bộ nội dung, dùng khi hoàn tác. */
    public void restore(List<PaperSheet> newSheets, List<AnimationClip> newClips, List<LightSource> newLights) {
        sheets.clear();
        newSheets.forEach(s -> sheets.put(s.name(), s));
        clips.clear();
        newClips.forEach(c -> clips.put(c.name(), c));
        lights.clear();
        lights.addAll(newLights);
        touch();
    }

    public void put(PaperSheet sheet) {
        sheets.put(sheet.name(), sheet);
        touch();
    }

    public void remove(PaperSheet sheet) {
        sheets.remove(sheet.name());
        for (PaperSheet other : sheets.values()) if (other.parent().equals(sheet.name())) other.setParent("");
        touch();
    }
}

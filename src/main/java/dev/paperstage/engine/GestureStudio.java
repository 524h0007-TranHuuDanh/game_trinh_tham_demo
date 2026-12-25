package dev.paperstage.engine;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.body.Motion;
import dev.paperstage.actor.body.Sculptor;
import dev.paperstage.actor.pose.Clip;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Bàn dựng cử chỉ: một cuộn khung đang nắn dở trên người của một vai. Mỗi khung là một tư thế ghi theo tỉ lệ cơ thể,
 * chép vào data/behavior thì thành cử chỉ chung cho mọi nhân vật.
 */
public final class GestureStudio {
    private static final int UNDO = 60;

    /** Một khung ở mốc at (0..1 của cả cuộn). */
    private record Key(double at, Map<String, Object> stance) { }

    private record Snapshot(double seconds, boolean loop, List<Key> keys, int current) { }

    private String name = "";
    private int role = -1;
    private double seconds = 2, clock;
    private boolean loop = true, playing;
    private List<Key> keys = new ArrayList<>();
    private int current;
    private Playing reel;
    private Control control = Control.NONE;
    private Motion usual;
    private Actor model;
    private final Deque<Snapshot> undo = new ArrayDeque<>();

    public boolean open() { return role >= 0; }
    public int role() { return role; }
    public String name() { return name; }
    public boolean playing() { return playing; }
    public int current() { return current; }
    public double seconds() { return seconds; }
    public boolean loop() { return loop; }
    public List<Double> times() { return keys.stream().map(Key::at).toList(); }
    /** Đang xem tới đâu của cuộn, 0..1. */
    public double at() { return playing ? loop ? clock / seconds % 1 : Math.min(1, clock / seconds) : keys.get(current).at; }

    /** Mở bàn dựng. clip: băng có sẵn trong data/behavior/poses, null là làm mới từ dáng đứng thẳng. */
    @SuppressWarnings("unchecked")
    public void start(String title, int who, Actor actor, JsonView clip) {
        close();
        name = title;
        role = who;
        undo.clear();
        keys = new ArrayList<>();
        seconds = clip == null ? 2 : clip.number("seconds", 2);
        loop = clip == null || clip.flag("loop", true);
        if (clip == null) keys.add(new Key(0, new LinkedHashMap<>()));
        else for (JsonView f : clip.children("frames")) {
            Map<String, Object> stance = Sculptor.copy((Map<String, Object>) f.map());
            stance.remove("t");
            keys.add(new Key(f.number("t", 0), stance));
        }
        current = 0;
        playing = false;
        model = actor;
        usual = actor.character().animator().motion();
        actor.character().animator().motion(Motion.STILL);
        actor.performer().stopAll();
        reel = null;
        remake();
    }

    public void close() {
        if (model != null) {
            model.control(Control.NONE);
            model.character().animator().motion(usual);
        }
        model = null;
        role = -1;
    }

    /** Người mẫu vừa được dựng lại (đổi đồ, đổi hồ sơ) thì theo người mới. */
    void tick(Actor actor, double dt) {
        if (actor == null) {
            close();
            return;
        }
        if (actor != model) {
            model = actor;
            usual = actor.character().animator().motion();
            actor.character().animator().motion(Motion.STILL);
        }
        if (playing) clock += dt;
        reel.lead(playing ? clock : keys.get(current).at * seconds);
        actor.control(control);
        actor.heading(0.0);
    }

    private void remake() {
        Clip clip = Clip.read(JsonView.of(tree()));
        if (reel != null) {
            reel.swap(clip);
            return;
        }
        reel = new Playing(clip);
        Map<Part, Playing> all = new EnumMap<>(Part.class);
        for (Part p : Part.values()) if (p != Part.FACE) all.put(p, reel);
        control = new Control(null, null, null, null, null, Map.of(), all);
    }

    /** Khung đang nắn; lưu lại bước cũ trước để hoàn tác được. */
    public void edit(java.util.function.Consumer<Map<String, Object>> change) {
        Map<String, Object> stance = Sculptor.copy(keys.get(current).stance);
        change.accept(stance);
        playing = false;
        keys.set(current, new Key(keys.get(current).at, stance));
        remake();
    }

    public void remember() {
        undo.push(new Snapshot(seconds, loop, List.copyOf(keys), current));
        if (undo.size() > UNDO) undo.removeLast();
    }

    public boolean undo() {
        if (undo.isEmpty()) return false;
        Snapshot s = undo.pop();
        seconds = s.seconds;
        loop = s.loop;
        keys = new ArrayList<>(s.keys);
        current = s.current;
        remake();
        return true;
    }

    public void play(boolean on) {
        playing = on;
        clock = 0;
    }

    public void look(int index) {
        if (index < 0 || index >= keys.size()) throw new IllegalArgumentException("Cuộn này có " + keys.size() + " khung");
        current = index;
        playing = false;
    }

    /** Chốt thêm một khung ở mốc at, chép dáng đang xem làm chỗ bắt đầu. */
    public void add(double at) {
        if (at < 0 || at > 1) throw new IllegalArgumentException("Mốc nằm từ 0 tới 1");
        remember();
        Map<String, Object> stance = Sculptor.copy(keys.get(current).stance);
        keys.removeIf(k -> Math.abs(k.at - at) < 0.005);
        keys.add(new Key(at, stance));
        sort(at);
    }

    public void shift(double at) {
        remember();
        keys.set(current, new Key(Math.clamp(at, 0.0, 1.0), keys.get(current).stance));
        sort(Math.clamp(at, 0.0, 1.0));
    }

    private void sort(double at) {
        keys.sort(Comparator.comparingDouble(Key::at));
        for (int i = 0; i < keys.size(); i++) if (keys.get(i).at == at) current = i;
        playing = false;
        remake();
    }

    public void drop() {
        if (keys.size() == 1) throw new IllegalArgumentException("Cuộn phải còn ít nhất một khung");
        remember();
        keys.remove(current);
        current = Math.min(current, keys.size() - 1);
        remake();
    }

    public void timing(double length, boolean again) {
        if (length < 0.2 || length > 60) throw new IllegalArgumentException("Độ dài từ 0,2 tới 60 giây");
        remember();
        seconds = length;
        loop = again;
        remake();
    }

    /** Khung đang xem, chỉ gồm những số khác dáng đứng thẳng. */
    public Map<String, Object> stance() { return keys.get(current).stance; }

    /** Nội dung để ghi vào data/behavior/poses. */
    public Map<String, Object> tree() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("seconds", seconds);
        if (!loop) out.put("loop", false);
        out.put("frames", keys.stream().map(k -> {
            Map<String, Object> f = new LinkedHashMap<>();
            f.put("t", k.at);
            f.putAll(k.stance);
            return f;
        }).toList());
        return out;
    }

    /** Những phần cơ thể mà cử chỉ này thật sự dùng tới; phần còn lại vẫn rảnh để đi đứng, làm việc khác. */
    public Set<Part> parts() {
        Set<Part> out = EnumSet.noneOf(Part.class);
        for (Key k : keys) for (String field : k.stance.keySet()) {
            if (field.startsWith("hand") || field.startsWith("grip") || field.startsWith("point") || field.startsWith("thumb")) {
                if (!field.endsWith("Left")) out.add(Part.HAND_RIGHT);
                if (!field.endsWith("Right") && !field.equals("point")) out.add(Part.HAND_LEFT);
            } else if (field.equals("head")) out.add(Part.HEAD);
            else if (field.equals("torso") || field.equals("sway") || field.equals("shoulders") || field.equals("back") || field.equals("lie")) out.add(Part.TORSO);
            else out.add(Part.LEGS);
        }
        return out;
    }
}

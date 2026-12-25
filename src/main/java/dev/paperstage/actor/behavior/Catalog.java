package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.Visemes;
import dev.paperstage.actor.pose.Clip;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;

/**
 * Mọi dữ liệu hành vi đọc từ data/behavior. Thêm động tác, biểu cảm, sự kiện, bối cảnh mới chỉ là thêm dữ liệu.
 * vocabulary.json khai báo từ vựng và cho biết việc nào đóng vai nào (đứng nghỉ, đi, chạy, nhảy, nói chuyện).
 */
public final class Catalog {
    private final Map<String, Behavior> behaviors = new LinkedHashMap<>();
    private final Map<String, Event> events = new LinkedHashMap<>();
    private final Map<String, Clip> poses = new LinkedHashMap<>();
    private final Visemes visemes;
    private final CompatibilityGraph graph;
    private final Map<String, Meaning> meanings = new LinkedHashMap<>();
    private final Map<String, Situation> situations = new LinkedHashMap<>();
    private final JsonView roles;
    private final Map<String, FaceGroup> groups = new LinkedHashMap<>();
    private final FaceBook faces;
    private final Map<FaceChannel.Region, Double> lags = new EnumMap<>(FaceChannel.Region.class);

    /** Đọc thẳng từ một thư mục, dùng khi không cần sửa. */
    public Catalog(Path folder) throws IOException { this(files(folder)); }

    /** file: tên tài liệu (actions, poses…) → nội dung. */
    public Catalog(Function<String, JsonView> file) {
        JsonView vocabulary = file.apply("vocabulary");
        forEach(vocabulary.child("meanings"), (id, json) -> meanings.put(id, new Meaning(id, json.text("name", id))));
        forEach(vocabulary.child("situations"), (id, json) -> situations.put(id,
                new Situation(situations.size(), id, json.text("name", id), parts(json, "locks"))));
        if (situations.size() > 31) throw new IllegalArgumentException("Nhiều nhất 31 bối cảnh");
        roles = vocabulary.child("roles");
        for (FaceChannel.Region r : FaceChannel.Region.values()) lags.put(r, vocabulary.child("timing").number(r.key(), 0));
        JsonView poseFile = file.apply("poses");
        forEach(poseFile, (name, json) -> poses.put(name, Clip.read(json)));
        visemes = new Visemes(file.apply("visemes"));
        forEach(file.apply("actions"), (id, json) -> behaviors.put(id, action(id, json)));
        JsonView expressions = file.apply("expressions");
        faces = new FaceBook(expressions, new FacsTable(file.apply("facs")));
        forEach(expressions, (id, json) -> behaviors.put(id, expression(id, faces.full(id))));
        forEach(file.apply("groups"), (id, json) -> groups.put(id, group(id, json)));
        forEach(file.apply("events"), (id, json) -> events.put(id, event(id, json)));
        graph = new CompatibilityGraph(behaviors.values());
        check();
    }

    /** Bắt lỗi tham chiếu ngay lúc đọc, để một dữ liệu sai không nổ giữa trận. */
    private void check() {
        expression(neutral());
        pose(idlePose());
        moves().forEach(this::get);
        for (Behavior b : behaviors.values()) if (b instanceof Action a && !a.face().isEmpty()) expression(a.face());
        events.values().forEach(e -> e.branches().forEach(br -> br.steps().forEach(s -> get(s.act()))));
    }

    /** Phần mặt này đổi nét chậm hơn bao nhiêu giây (vocabulary.timing). */
    public double lag(FaceChannel.Region region) { return lags.get(region); }

    public String neutral() { return role("neutral"); }
    public String idlePose() { return role("idle"); }
    /** Đi, chạy, nhảy: những việc gắn với phím, theo đúng thứ tự đó. */
    public List<String> moves() { return List.of(role("walk"), role("run"), role("jump")); }
    /** Đang làm việc mang nghĩa này (đang quỳ, ngồi) mà bước đi thì phải thôi. */
    public Meaning stopsOnWalk() { return meaning(role("stopsOnWalk")); }
    public String talkAct() { return roles.text("talk", ""); }
    public String talkFace() { return roles.text("talkFace", ""); }

    private String role(String key) {
        String value = roles.text(key, "");
        if (value.isEmpty()) throw new IllegalArgumentException("vocabulary thiếu roles." + key);
        return value;
    }

    public Meaning meaning(String id) {
        Meaning m = meanings.get(id);
        if (m == null) throw new IllegalArgumentException("Không có ý nghĩa '" + id + "'");
        return m;
    }

    public Situation situation(String id) {
        Situation s = situations.get(id);
        if (s == null) throw new IllegalArgumentException("Không có bối cảnh '" + id + "'");
        return s;
    }

    public Collection<Meaning> meanings() { return meanings.values(); }
    public Collection<Situation> situations() { return situations.values(); }
    public Collection<String> poses() { return poses.keySet(); }

    public Behavior get(String id) {
        Behavior b = behaviors.get(id);
        if (b == null) throw new IllegalArgumentException("Không có mã '" + id + "'");
        return b;
    }

    public Expression expression(String id) {
        if (get(id) instanceof Expression e) return e;
        throw new IllegalArgumentException("'" + id + "' là hành động, không phải biểu cảm");
    }

    public Collection<FaceGroup> groups() { return groups.values(); }

    public FaceGroup group(String id) {
        FaceGroup g = groups.get(id);
        if (g == null) throw new IllegalArgumentException("Không có nhóm biểu cảm '" + id + "', hiện có: " + String.join(", ", groups.keySet()));
        return g;
    }

    /** Đường nét mặt của cắt cảnh; null nếu cảnh không khai. */
    public FaceTrack track(List<JsonView> keys) { return keys.isEmpty() ? null : faces.track(keys, 0, null); }

    public Event event(String id) {
        Event e = events.get(id);
        if (e == null) throw new IllegalArgumentException("Không có sự kiện '" + id + "'");
        return e;
    }

    public Clip pose(String name) {
        Clip clip = poses.get(name);
        if (clip == null) throw new IllegalArgumentException("Không có tư thế '" + name + "'");
        return clip;
    }

    public Collection<Behavior> behaviors() { return behaviors.values(); }
    public Collection<Event> events() { return events.values(); }
    public Visemes visemes() { return visemes; }
    CompatibilityGraph graph() { return graph; }

    private Action action(String id, JsonView json) {
        List<Way> ways = new ArrayList<>();
        for (JsonView w : json.children("ways")) {
            Clip clip = w.has("pose") ? pose(w.text("pose", "")) : null;
            if (clip != null && w.flag("mirror", false)) clip = clip.mirrored();
            ways.add(new Way(parts(w, "uses"), parts(w, "likes"), clip, ways.size()));
        }
        if (ways.isEmpty()) throw new IllegalArgumentException("Hành động '" + id + "' cần ít nhất một cách làm (ways)");
        return new Action(id, json.text("code", ""), json.text("name", id), rules(json), ways,
                json.number("seconds", 0), json.text("face", ""));
    }

    /** json: nội dung đã trộn với biểu cảm gốc. */
    private Expression expression(String id, JsonView json) {
        double[] mood = json.has("mood") ? json.numbers("mood") : new double[2];
        if (mood.length != 2) throw new IllegalArgumentException("Biểu cảm '" + id + "' cần mood gồm 2 số: dễ chịu, kích động");
        return new Expression(id, json.text("code", ""), json.text("name", id), rules(json),
                List.of(new Way(Part.FACE.bit(), 0, null, 0)), json.number("seconds", 0), json.text("facs", ""), json.text("base", ""), mood[0], mood[1],
                faces.look(id), faces.track(id));
    }

    private FaceGroup group(String id, JsonView json) {
        double[] hold = json.has("hold") ? json.numbers("hold") : new double[]{2.5, 5};
        List<FaceGroup.Pick> picks = new ArrayList<>();
        for (JsonView f : json.children("faces")) {
            double[] own = f.has("hold") ? f.numbers("hold") : hold;
            if (own.length != 2 || own[0] < 0.2 || own[1] < own[0]) throw new IllegalArgumentException("Nhóm '" + id + "': hold cần 2 số giây, ít nhất 0.2");
            double weight = f.number("weight", 1);
            if (weight <= 0) throw new IllegalArgumentException("Nhóm '" + id + "': weight phải lớn hơn 0");
            picks.add(new FaceGroup.Pick(expression(f.text("face", "")), weight, f.has("talk") ? f.flag("talk", true) : null, own[0], own[1]));
        }
        return new FaceGroup(id, json.text("name", id), known(json, "when", this::situation), picks);
    }

    private Event event(String id, JsonView json) {
        if (json.children("branches").isEmpty()) throw new IllegalArgumentException("Sự kiện '" + id + "' cần ít nhất một nhánh (branches)");
        return new Event(id, json.text("code", ""), json.text("name", id), json.children("branches").stream()
                .map(b -> new Event.Branch(known(b, "needs", this::situation), b.children("steps").stream()
                        .map(s -> new Event.Step(s.number("at", 0), s.text("act", ""), s.number("seconds", 0))).toList()))
                .toList());
    }

    private Behavior.Rules rules(JsonView json) {
        return new Behavior.Rules(known(json, "means", this::meaning), known(json, "never", this::meaning),
                known(json, "needs", this::situation), known(json, "forbidden", this::situation));
    }

    private static <T> Set<T> known(JsonView json, String key, Function<String, T> find) {
        Set<T> set = new LinkedHashSet<>();
        json.list(key).forEach(v -> set.add(find.apply((String) v)));
        return set;
    }

    private static <E extends Enum<E>> Set<E> names(JsonView json, String key, Class<E> type) {
        EnumSet<E> set = EnumSet.noneOf(type);
        json.list(key).forEach(v -> set.add(Enum.valueOf(type, (String) v)));
        return set;
    }

    private static int parts(JsonView json, String key) {
        return names(json, key, Part.class).stream().mapToInt(Part::bit).reduce(0, (a, b) -> a | b);
    }

    private interface Entry { void accept(String key, JsonView value); }

    private static void forEach(JsonView json, Entry entry) {
        for (Object key : json.map().keySet()) entry.accept((String) key, json.child((String) key));
    }

    private static Function<String, JsonView> files(Path folder) {
        return name -> {
            try {
                return JsonView.of(Json.parse(Files.readString(folder.resolve(name + ".json"))));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        };
    }
}

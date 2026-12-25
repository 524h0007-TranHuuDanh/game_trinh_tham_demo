package dev.paperstage.command;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.Handle;
import dev.paperstage.actor.body.Sculptor;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.engine.Engine;
import dev.paperstage.engine.GestureStudio;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Dựng cử chỉ ngay trên người 3D: kéo bàn chân thì gối tự gập, xoay khớp theo độ, chốt từng khung trên thanh thời gian.
 * Ghi xong là thành hành động chung, nhân vật nào cũng gọi được bằng act.
 */
final class GestureCommands implements CommandGroup {
    static final String POSES = DocumentStore.BEHAVIOR + "poses", ACTIONS = DocumentStore.BEHAVIOR + "actions";

    @Override
    public String title() { return "Dựng cử chỉ"; }

    /** Đang nắn thì chưa đụng tới dữ liệu, hoàn tác riêng bằng gesture.undo. */
    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("gesture.open", "gesture.open <tên> [partner]", "Mở bàn dựng: tên tư thế hay mã hành động có sẵn thì sửa tiếp, tên lạ thì làm mới", (e, a) -> {
                    String name = a.required(0, "tên cử chỉ");
                    int role = a.optional(1, "").equals("partner") ? 1 : 0;
                    Actor actor = e.hero(role).actor();
                    if (actor == null) throw new IllegalArgumentException("Chưa có diễn viên, gõ: hero.character detective");
                    if (e.cutscene() != null) throw new IllegalArgumentException("Đang chạy cắt cảnh, dừng cảnh rồi hãy dựng");
                    JsonView poses = e.workspace().documents().view(POSES), actions = e.workspace().documents().view(ACTIONS);
                    if (!poses.has(name) && actions.has(name))
                        for (JsonView w : actions.child(name).children("ways")) if (w.has("pose")) { name = w.text("pose", name); break; }
                    e.gestures().start(name, role, actor, poses.has(name) ? poses.child(name) : null);
                    return (poses.has(name) ? "Đang sửa " : "Đang dựng mới ") + name;
                }),
                new Command("gesture.close", "gesture.close", "Đóng bàn dựng, bỏ phần chưa ghi", (e, a) -> {
                    e.gestures().close();
                    return "Đã đóng bàn dựng";
                }),
                new Command("gesture.move", "gesture.move <nút> at=x,y,z", "Kéo nút (hand_r, foot_l, knee_r, elbow_l, hips, chest, head) tới một điểm, cm quanh chỗ đứng; khớp ở giữa tự gập theo", (e, a) -> {
                    Handle handle = Handle.named(a.required(0, "tên nút"));
                    Vec3 to = a.vector("at", null);
                    if (to == null) throw new IllegalArgumentException("Thiếu at=x,y,z");
                    if (!a.flag("hold", false)) open(e).remember();
                    open(e).edit(s -> sculptor(e).place(s, handle, to));
                    return "Đã kéo " + handle.id();
                }),
                new Command("gesture.grab", "gesture.grab [khớp]", "Bắt đầu cầm một khớp (hay một nút): từ đây tới lúc thả là một bước hoàn tác", (e, a) -> {
                    GestureStudio g = open(e);
                    g.remember();
                    if (!a.positional().isEmpty()) sculptor(e).grab(Sculptor.Joint.named(a.required(0, "tên khớp")), g.stance());
                    return "Đang cầm";
                }),
                new Command("gesture.turn", "gesture.turn <khớp> by=20 [axis=x|y|z]", "Xoay khớp (hip_r, knee_r, ankle_r, shoulder_l, elbow_l, chest, head, hips) thêm mấy độ; x là gập duỗi", (e, a) -> {
                    Sculptor.Joint joint = Sculptor.Joint.named(a.required(0, "tên khớp"));
                    String axis = a.text("axis", "x");
                    if (!List.of("x", "y", "z").contains(axis)) throw new IllegalArgumentException("Trục là x, y hoặc z");
                    if (!a.flag("hold", false)) open(e).remember();
                    open(e).edit(s -> sculptor(e).turn(s, joint, axis.charAt(0), a.number("by", 0)));
                    return "Đã xoay " + joint.name().toLowerCase(Locale.ROOT);
                }),
                new Command("gesture.drop", "gesture.drop", "Thả khớp đang cầm", (e, a) -> {
                    sculptor(e).drop();
                    return "Đã thả";
                }),
                new Command("gesture.touch", "gesture.touch <hand_r|hand_l> <chỗ>|none", "Đặt tay lên một chỗ trên người (CHIN, HIP, BELLY, KNEE, POCKET, NAPE...); ai cũng chạm đúng chỗ đó trên người mình", (e, a) -> {
                    String hand = a.required(0, "tay nào"), spot = a.required(1, "chỗ chạm");
                    String key = hand.equals("hand_l") ? "handLeft" : hand.equals("hand_r") ? "handRight" : null;
                    if (key == null) throw new IllegalArgumentException("Tay là hand_r hoặc hand_l");
                    if (!spot.equals("none")) dev.paperstage.actor.pose.Anchor.valueOf(spot);
                    open(e).remember();
                    open(e).edit(s -> {
                        if (spot.equals("none")) s.remove(key);
                        else s.put(key, spot);
                    });
                    return "Đã đặt tay";
                }),
                new Command("gesture.value", "gesture.value <trường> <số>|none", "Đặt thẳng một số đo của khung: gripRight, toeLeft, shoulders, back...", (e, a) -> {
                    String field = a.required(0, "tên trường"), text = a.required(1, "giá trị");
                    if (!NUMBERS.contains(field)) throw new IllegalArgumentException("Trường đặt được: " + String.join(", ", NUMBERS));
                    double value = text.equals("none") ? 0 : CommandArgs.toNumber(text);
                    if (!a.flag("hold", false)) open(e).remember();
                    open(e).edit(s -> {
                        if (text.equals("none")) s.remove(field);
                        else s.put(field, value);
                    });
                    return field + " = " + text;
                }),
                new Command("gesture.key", "gesture.key add|see|at|drop [số]", "Khung trên thanh thời gian: add 0.5 chốt thêm, see 2 xem khung số 2, at 0.4 dời khung đang xem, drop bỏ nó", (e, a) -> {
                    GestureStudio g = open(e);
                    switch (a.required(0, "việc")) {
                        case "add" -> g.add(CommandArgs.toNumber(a.required(1, "mốc 0..1")));
                        case "see" -> g.look((int) CommandArgs.toNumber(a.required(1, "số khung")) - 1);
                        case "at" -> g.shift(CommandArgs.toNumber(a.required(1, "mốc 0..1")));
                        case "drop" -> g.drop();
                        default -> throw new IllegalArgumentException("Việc là add, see, at hoặc drop");
                    }
                    return "Khung " + (g.current() + 1) + " trên " + g.times().size();
                }),
                new Command("gesture.time", "gesture.time <giây> [loop=yes|no]", "Cả cử chỉ dài mấy giây, có lặp lại không", (e, a) -> {
                    GestureStudio g = open(e);
                    g.timing(CommandArgs.toNumber(a.required(0, "số giây")), a.flag("loop", g.loop()));
                    return "Dài " + g.seconds() + " giây" + (g.loop() ? ", lặp lại" : ", một lần");
                }),
                new Command("gesture.play", "gesture.play [on|off]", "Chạy thử cử chỉ đang dựng", (e, a) -> {
                    GestureStudio g = open(e);
                    g.play(a.positional().isEmpty() ? !g.playing() : a.optional(0, "on").equals("on"));
                    return g.playing() ? "Đang chạy thử" : "Đã dừng";
                }),
                new Command("gesture.undo", "gesture.undo", "Lùi một bước nắn", (e, a) -> open(e).undo() ? "Đã lùi một bước" : "Hết bước để lùi"),
                new Command("gesture.state", "gesture.state", "Bàn dựng đang có gì: các khung, số đo, chỗ từng khớp (JSON)", (e, a) -> state(e)));
    }

    /** Ghi ra dữ liệu thì phải hoàn tác được như mọi lần sửa dữ liệu. */
    static final class Saving implements CommandGroup {
        @Override
        public String title() { return "Dựng cử chỉ"; }

        @Override
        public List<Command> commands() {
            return List.of(new Command("gesture.save", "gesture.save [tên]", "Ghi thành hành động chung cho mọi nhân vật, gọi bằng act (nhớ save để lưu ra đĩa)", (e, a) -> save(e, a.optional(0, open(e).name()))));
        }
    }

    private static final List<String> NUMBERS = List.of("gripRight", "gripLeft", "grip", "pointRight", "pointLeft", "toeRight", "toeLeft", "kneeRight", "kneeLeft", "shoulders", "back", "lie", "hips", "shift");

    @SuppressWarnings("unchecked")
    private static String save(Engine e, String name) {
        GestureStudio g = open(e);
        var parts = g.parts();
        if (parts.isEmpty()) throw new IllegalArgumentException("Chưa nắn gì cả, kéo một nút đã");
        var documents = e.workspace().documents();
        Map<String, Object> poses = new LinkedHashMap<>((Map<String, Object>) documents.tree(POSES)), actions = new LinkedHashMap<>((Map<String, Object>) documents.tree(ACTIONS));
        poses.put(name, g.tree());
        String used = "";
        for (var entry : actions.entrySet())
            if (JsonView.of(entry.getValue()).children("ways").stream().anyMatch(w -> w.text("pose", "").equals(name))) used = entry.getKey();
        String id = used.isEmpty() ? code(name) : used;
        if (used.isEmpty()) {
            if (actions.containsKey(id)) throw new IllegalArgumentException("Đã có hành động " + id + " dùng tư thế khác, đặt tên khác đi");
            Map<String, Object> way = new LinkedHashMap<>(), action = new LinkedHashMap<>();
            way.put("uses", parts.stream().map(Part::name).toList());
            way.put("pose", name);
            action.put("group", "tu_dung");
            action.put("code", "TD" + String.format("%02d", 1 + actions.values().stream().filter(v -> JsonView.of(v).text("code", "").startsWith("TD")).count()));
            action.put("name", name);
            if (parts.contains(Part.LEGS)) action.put("means", List.of("PLANTED"));
            else action.put("never", List.of("RUNNING"));
            if (!g.loop()) action.put("seconds", g.seconds());
            action.put("ways", List.of(way));
            actions.put(id, action);
        }
        e.editDocuments(() -> {
            documents.put(POSES, poses);
            documents.put(ACTIONS, actions);
        });
        return "Đã ghi " + name + ", ai cũng làm được bằng: act " + id;
    }

    /** "Rửa chén" thành RUA_CHEN. */
    private static String code(String name) {
        return Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                .toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_").replaceAll("^_|_$", "");
    }

    private static String state(Engine e) {
        GestureStudio g = e.gestures();
        if (!g.open()) return Json.write(Json.object("open", false, "poses", List.copyOf(e.catalog().poses())));
        Map<String, Object> joints = new LinkedHashMap<>(), handles = new LinkedHashMap<>();
        for (Sculptor.Joint j : Sculptor.Joint.values()) joints.put(j.name().toLowerCase(Locale.ROOT), list(sculptor(e).where(j)));
        for (Handle h : Handle.values()) handles.put(h.id(), list(sculptor(e).where(h)));
        return Json.write(Json.object("open", true, "name", g.name(), "role", g.role(), "seconds", g.seconds(), "loop", g.loop(), "playing", g.playing(),
                "at", g.at(), "current", g.current(), "keys", g.times(), "stance", g.stance(), "parts", g.parts().stream().map(Part::name).toList(),
                "joints", joints, "handles", handles));
    }

    private static List<Double> list(Vec3 v) { return List.of(round(v.x()), round(v.y()), round(v.z())); }
    private static double round(double v) { return Math.round(v * 10) / 10.0; }

    private static GestureStudio open(Engine e) {
        if (!e.gestures().open()) throw new IllegalArgumentException("Chưa mở bàn dựng, gõ: gesture.open \"Tên cử chỉ\"");
        return e.gestures();
    }

    private static Sculptor sculptor(Engine e) {
        return e.hero(open(e).role()).actor().character().animator().sculptor();
    }
}

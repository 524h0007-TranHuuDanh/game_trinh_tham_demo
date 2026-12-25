package dev.paperstage.command;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.Handle;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Chỉnh dáng kiểu nắm kéo trên model 3D. Khung lưới trên trình duyệt cũng chỉ gửi đúng các lệnh này. */
final class PoseCommands implements CommandGroup {
    private static final String POSES = DocumentStore.STYLE + "poses";

    @Override
    public String title() { return "Chỉnh dáng"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("pose.set", "pose.set <nút> at=x,y,z [partner]", "Ghim một nút (hand_r, elbow_l, chest...) vào một điểm, cm theo thân", (e, a) -> {
                    who(e, a, 1).pose().set(Handle.named(a.required(0, "tên nút")), point(a, "at"));
                    return "Đã ghim";
                }),
                new Command("pose.move", "pose.move <nút> to=x,y,z [from=x,y,z] [bend=x,y,z] [time=0.8] [partner]", "Đưa nút tới đích theo đường cong đi qua điểm bend", (e, a) -> {
                    Actor actor = who(e, a, 1);
                    Handle handle = Handle.named(a.required(0, "tên nút"));
                    actor.pose().move(handle, a.vector("from", actor.joint(handle)), point(a, "to"), a.vector("bend", null), a.number("time", 0.8));
                    return "Đang đưa " + handle.id();
                }),
                new Command("pose.clear", "pose.clear [nút|all] [partner]", "Thả nút đã ghim, người về chuyển động tự nhiên", (e, a) -> {
                    String name = a.optional(0, "all");
                    if (name.equals("all")) who(e, a, 1).pose().releaseAll();
                    else who(e, a, 1).pose().release(Handle.named(name));
                    return "Đã thả";
                }),
                new Command("pose.joints", "pose.joints [partner]", "Chỗ hiện tại của mọi nút (JSON)", (e, a) -> {
                    Actor actor = who(e, a, 0);
                    Map<String, Object> out = new LinkedHashMap<>();
                    for (Handle h : Handle.values()) out.put(h.id(), list(actor.joint(h)));
                    return Json.write(Map.of("joints", out, "pinned", actor.pose().pinned().keySet().stream().map(Handle::id).toList()));
                }),
                new Command("pose.save", "pose.save <tên> [partner]", "Ghi các nút đang ghim thành một dáng (nhớ save để lưu ra đĩa)", (e, a) -> {
                    String name = a.required(0, "tên dáng");
                    var pinned = who(e, a, 1).pose().pinned();
                    if (pinned.isEmpty()) throw new IllegalArgumentException("Chưa ghim nút nào");
                    Map<String, Object> all = poses(e), pose = new LinkedHashMap<>();
                    pinned.forEach((h, p) -> pose.put(h.id(), list(p)));
                    all.put(name, pose);
                    e.workspace().documents().put(POSES, all);
                    return "Đã ghi dáng " + name + " (" + pose.size() + " nút)";
                }),
                new Command("pose.use", "pose.use <tên> [partner] [time=0.8]", "Chuyển sang một dáng đã ghi", (e, a) -> {
                    String name = a.required(0, "tên dáng");
                    Actor actor = who(e, a, 1);
                    var all = e.workspace().documents().view(POSES);
                    if (!all.has(name)) throw new IllegalArgumentException("Không có dáng '" + name + "', hiện có: " + all.map().keySet());
                    JsonView pose = all.child(name);
                    actor.pose().releaseAll();
                    for (var id : pose.map().keySet()) {
                        Handle h = Handle.named(String.valueOf(id));
                        double[] v = pose.numbers(h.id());
                        actor.pose().move(h, actor.joint(h), new Vec3(v[0], v[1], v[2]), null, a.number("time", 0.8));
                    }
                    return "Đang vào dáng " + name;
                }),
                new Command("pose.list", "pose.list", "Liệt kê dáng đã ghi", (e, a) -> String.join(", ",
                        e.workspace().documents().view(POSES).map().keySet().stream().map(String::valueOf).toList())));
    }

    private static Actor who(Engine e, CommandArgs a, int index) {
        Actor actor = e.hero(a.optional(index, "").equals("partner") ? 1 : 0).actor();
        if (actor == null) throw new IllegalArgumentException("Chưa có diễn viên, gõ: hero.character detective");
        return actor;
    }

    private static Vec3 point(CommandArgs a, String key) {
        Vec3 v = a.vector(key, null);
        if (v == null) throw new IllegalArgumentException("Thiếu " + key + "=x,y,z");
        return v;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> poses(Engine e) {
        return new LinkedHashMap<>((Map<String, Object>) e.workspace().documents().tree(POSES));
    }

    private static List<Double> list(Vec3 v) { return List.of(round(v.x()), round(v.y()), round(v.z())); }

    private static double round(double v) { return Math.round(v * 10) / 10.0; }
}

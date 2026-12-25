package dev.paperstage.command;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.behavior.Behavior;
import dev.paperstage.actor.behavior.Performer;
import dev.paperstage.actor.behavior.Situation;
import dev.paperstage.engine.Engine;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.List;
import java.util.stream.Collectors;

/** Lệnh cho diễn viên: hành động, biểu cảm, bối cảnh, sự kiện và lời thoại. Bảng điều khiển cũng gửi đúng các lệnh này. */
final class ActorCommands implements CommandGroup {
    @Override
    public String title() { return "Diễn viên"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("hero.character", "hero.character [<mã>|none]", "Giao vai người chơi cho một diễn viên; bỏ trống thì cho biết mã vai đang giao", (e, a) -> {
                    if (a.positional().isEmpty()) return e.workspace().lead(); // mã gốc, không phải bộ đồ map đang mặc cho vai
                    String id = a.required(0, "mã nhân vật");
                    e.cast(id.equals("none") ? "" : id);
                    return id.equals("none") ? "Đã đổi về con rối giấy" : "Đã giao vai cho " + e.hero().actor().sheet().name();
                }),
                new Command("hero.partner", "hero.partner <mã>|none", "Gọi thêm một diễn viên đứng cùng vai chính", (e, a) -> {
                    String id = a.required(0, "mã nhân vật");
                    e.partner(id.equals("none") ? "" : id);
                    return id.equals("none") ? "Người đi cùng đã về" : "Đã gọi " + e.hero(1).actor().sheet().name();
                }),
                new Command("chat", "chat \"câu\" [partner]", "Nói một câu kiểu trò chuyện (phụ đề, không cận mặt)", (e, a) -> {
                    Actor who = a.optional(1, "").equals("partner") ? e.hero(1).actor() : actor(e);
                    if (who == null) throw new IllegalArgumentException("Chưa có người đi cùng, gõ: hero.partner detective");
                    who.chat(a.required(0, "câu thoại"));
                    return "Đang nói";
                }),
                new Command("actor.spread", "actor.spread [on|off] [partner]", "Đứng mẫu: dang hai tay, tách hai chân, nhìn thẳng (xem trên model 3D)", (e, a) -> {
                    boolean on = !a.optional(0, "on").equals("off");
                    var who = a.optional(1, "").equals("partner") ? e.hero(1).actor() : actor(e);
                    if (who == null) throw new IllegalArgumentException("Chưa có nhân vật đi cùng, gõ: hero.partner nurse");
                    who.spread(on);
                    return on ? "Đang đứng mẫu" : "Đã thôi đứng mẫu";
                }),
                new Command("actor.state", "actor.state", "Diễn viên đang làm gì, bối cảnh nào đang bật (JSON)", (e, a) -> {
                    Actor x = actor(e);
                    return Json.write(Json.object("character", x.sheet().id(), "position", HeroCommands.describe(e.hero()),
                            "doing", x.performer().doing().stream().map(Behavior::id).toList(),
                            "situations", x.performer().situations().stream().map(Situation::id).toList(),
                            "mood", x.performer().mood().id(), "line", x.line()));
                }),
                new Command("act", "act <mã>", "Làm (hoặc thôi) một hành động, biểu cảm", (e, a) -> act(actor(e), a.required(0, "mã"))),
                new Command("act.stop", "act.stop", "Thôi mọi việc, đứng thư thả", (e, a) -> {
                    actor(e).performer().stopAll();
                    return "Đứng thư thả";
                }),
                new Command("act.catalog", "act.catalog", "Danh mục bộ chuyển động theo nhóm: mã, tên, thời lượng, tay dùng, ý nghĩa", (e, a) -> catalog(e)),
                new Command("act.list", "act.list", "Liệt kê hành động, biểu cảm, sự kiện và bối cảnh", (e, a) -> list(actor(e))),
                new Command("situation", "situation <mã> [on|off]", "Bật tắt một sự thật của bối cảnh", (e, a) -> {
                    Performer p = actor(e).performer();
                    Situation s = actor(e).catalog().situation(a.required(0, "mã bối cảnh"));
                    boolean on = a.positional().size() < 2 ? !p.situations().contains(s) : a.positional().get(1).equals("on");
                    p.setSituation(s, on);
                    return "Bối cảnh \"" + s.name().toLowerCase() + "\": " + (on ? "bật" : "tắt");
                }),
                new Command("event", "event <mã>", "Cho một sự kiện xảy ra", (e, a) -> {
                    String id = a.required(0, "mã sự kiện");
                    actor(e).performer().react(id);
                    return "Sự kiện: " + actor(e).catalog().event(id).name();
                }),
                new Command("actor.turn", "actor.turn <độ>", "Xoay diễn viên so với góc nhìn (0 đối diện, 180 quay lưng)", (e, a) -> {
                    actor(e).turnTo(CommandArgs.toNumber(a.required(0, "số độ")), e.camera().yaw());
                    return "Đã xoay";
                }),
                new Command("talk", "talk [\"câu\"]", "Nói một câu kèm cận mặt; bỏ trống thì lấy câu đầu trong hồ sơ", (e, a) -> {
                    var lines = actor(e).sheet().data().list("lines");
                    String text = a.optional(0, lines.isEmpty() ? "" : String.valueOf(lines.getFirst()));
                    if (text.isEmpty()) throw new IllegalArgumentException("Thiếu câu thoại");
                    actor(e).say(text, e.camera().yaw());
                    return "Đang nói";
                }),
                new Command("talk.end", "talk.end", "Đóng hộp thoại", (e, a) -> {
                    actor(e).hush();
                    return "Đã đóng hộp thoại";
                }));
    }

    private static Actor actor(Engine e) {
        if (e.hero().actor() == null) throw new IllegalArgumentException("Chưa có diễn viên, gõ: hero.character nurse");
        return e.hero().actor();
    }

    /** Bấm việc đang làm thì thôi; không thì xin làm và báo bộ ghép đã xử lý thế nào. */
    private static String act(Actor actor, String id) {
        Performer p = actor.performer();
        String name = actor.catalog().get(id).name();
        if (p.isDoing(id) && p.isWished(id)) {
            p.stop(id);
            return "Thôi " + name.toLowerCase() + ".";
        }
        Performer.Outcome result = p.perform(id);
        if (!result.done()) throw new IllegalArgumentException("Không thể " + name.toLowerCase() + ": " + result.reason() + ".");
        if (!result.dropped().isEmpty()) return name + ". Phải dừng " + String.join(", ", result.dropped()) + ".";
        return result.way() > 0 ? name + ", đổi sang cách làm khác để ghép được." : name + ".";
    }

    private static String list(Actor actor) {
        return actor.catalog().behaviors().stream().map(Behavior::id).collect(Collectors.joining(" "))
                + "\nSự kiện: " + actor.catalog().events().stream().map(v -> v.id()).collect(Collectors.joining(" "))
                + "\nBối cảnh: " + actor.catalog().situations().stream().map(Situation::id).collect(Collectors.joining(" "));
    }

    /** Các hành động xếp theo nhóm khai trong data/behavior/actions.json ("group"). */
    private static String catalog(Engine e) {
        java.util.Map<String, StringBuilder> groups = new java.util.TreeMap<>();
        var json = (java.util.Map<?, ?>) e.workspace().documents().tree(DocumentStore.BEHAVIOR + "actions");
        json.forEach((id, value) -> {
            JsonView v = JsonView.of(value);
            double seconds = v.number("seconds", 0);
            String hands = v.children("ways").stream().flatMap(w -> w.list("uses").stream().map(Object::toString)).distinct()
                    .collect(java.util.stream.Collectors.joining("+"));
            groups.computeIfAbsent(v.text("group", "chưa_nhóm"), k -> new StringBuilder()).append(String.format("  %-12s %-6s %-18s %s  %s  %s%n", id, v.text("code", ""),
                    v.text("name", ""), seconds > 0 ? String.format("%.1fs", seconds) : "giữ", hands, v.list("means").stream().map(Object::toString).collect(Collectors.joining(","))));
        });
        StringBuilder out = new StringBuilder();
        groups.forEach((g, lines) -> out.append(g).append('\n').append(lines));
        return out.toString().stripTrailing();
    }
}

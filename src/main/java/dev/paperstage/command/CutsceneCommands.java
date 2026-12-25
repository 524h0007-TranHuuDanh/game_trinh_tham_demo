package dev.paperstage.command;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.Control;
import dev.paperstage.cutscene.CutscenePlayer;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Phát, tua cắt cảnh và ra lệnh nhìn, với tay trực tiếp lúc đang chơi. */
final class CutsceneCommands implements CommandGroup {
    @Override
    public String title() { return "Cắt cảnh"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("cut.list", "cut.list", "Liệt kê cắt cảnh trong data/cutscene", (e, a) -> e.workspace().documents()
                        .names().stream().filter(n -> n.startsWith(DocumentStore.CUTSCENE))
                        .map(n -> n.substring(DocumentStore.CUTSCENE.length())).collect(Collectors.joining(" "))),
                new Command("cut.play", "cut.play <tên>", "Phát một cắt cảnh từ đầu", (e, a) -> {
                    CutscenePlayer p = e.playCutscene(a.required(0, "tên cắt cảnh"));
                    return "Đang phát " + p.name() + " (" + p.seconds() + " giây)";
                }),
                new Command("cut.meet", "cut.meet <tên>|off", "Chọn cắt cảnh phát khi bấm E cạnh người đi cùng", (e, a) -> {
                    String name = a.required(0, "tên cắt cảnh hoặc off");
                    if (name.equals("off")) name = "";
                    else if (!e.workspace().documents().has("cutscene/" + name)) throw new IllegalArgumentException("Không có cắt cảnh '" + name + "'");
                    e.workspace().setMeet(name);
                    e.markChanged();
                    return name.isEmpty() ? "Bấm E cạnh người đi cùng không phát gì" : "Bấm E cạnh người đi cùng sẽ phát " + name;
                }),
                new Command("cut.pause", "cut.pause [on|off]", "Dừng hình; gõ lại (hoặc off) để chạy tiếp", (e, a) -> {
                    CutscenePlayer p = player(e);
                    String want = a.optional(0, "");
                    p.pause(want.isEmpty() ? !p.paused() : want.equals("on"));
                    return p.paused() ? "Đã dừng hình" : "Chạy tiếp";
                }),
                new Command("cut.seek", "cut.seek <giây>", "Tua tới một thời điểm và dừng ở đó", (e, a) -> {
                    CutscenePlayer p = e.seekCutscene(CommandArgs.toNumber(a.required(0, "số giây")));
                    return "Đang ở giây " + Math.round(p.time() * 100) / 100.0;
                }),
                new Command("cut.speed", "cut.speed <lần>", "Phát nhanh hay chậm (0.05 đến 4)", (e, a) -> {
                    player(e).speed(CommandArgs.toNumber(a.required(0, "tốc độ")));
                    return "Đã đổi tốc độ";
                }),
                new Command("cut.choose", "cut.choose <id>", "Chọn một câu hay cử chỉ khi cảnh đang đợi người chơi", (e, a) -> e.choose(a.required(0, "mã lựa chọn"))),
                new Command("cut.stop", "cut.stop", "Thoát cắt cảnh, trả lại cho người chơi", (e, a) -> {
                    e.stopCutscene();
                    return "Đã thoát cắt cảnh";
                }),
                new Command("cut.state", "cut.state", "Cắt cảnh đang ở đâu (JSON)", (e, a) -> {
                    CutscenePlayer p = e.cutscene();
                    return p == null ? "{}" : Json.write(Json.object("name", p.name(), "time", p.time(), "seconds", p.seconds(),
                            "paused", p.paused()));
                }),
                new Command("actor.look", "actor.look x,y,z|off", "Nhìn về một điểm (cm quanh chỗ đứng): mắt, đầu, cổ, ngực cùng theo",
                        (e, a) -> {
                            Actor x = actor(e);
                            Vec3 at = point(a.required(0, "x,y,z hoặc off"));
                            Control c = x.control();
                            x.control(new Control(at, c.handRight(), c.handLeft(), c.footRight(), c.footLeft(), c.bones(), Map.of()));
                            return at == null ? "Thôi nhìn" : "Đang nhìn";
                        }),
                new Command("actor.reach", "actor.reach right|left x,y,z|off", "Đưa một tay tới điểm (cm), thân tự cúi và xoay theo",
                        (e, a) -> {
                            Actor x = actor(e);
                            String hand = a.required(0, "right hoặc left");
                            if (!hand.equals("right") && !hand.equals("left")) throw new IllegalArgumentException("Tay: right hoặc left");
                            Vec3 at = point(a.required(1, "x,y,z hoặc off"));
                            Control c = x.control();
                            boolean right = hand.equals("right");
                            x.control(new Control(c.look(), right ? at : c.handRight(), right ? c.handLeft() : at,
                                    c.footRight(), c.footLeft(), c.bones(), Map.of()));
                            return at == null ? "Rút tay về" : "Đang với";
                        }));
    }

    private static Vec3 point(String text) {
        if (text.equals("off")) return null;
        String[] p = text.split(",");
        if (p.length != 3) throw new IllegalArgumentException("Cần x,y,z");
        return new Vec3(CommandArgs.toNumber(p[0]), CommandArgs.toNumber(p[1]), CommandArgs.toNumber(p[2]));
    }

    private static Actor actor(Engine e) {
        if (e.hero().actor() == null) throw new IllegalArgumentException("Chưa có diễn viên, gõ: hero.character nurse");
        return e.hero().actor();
    }

    private static CutscenePlayer player(Engine e) {
        if (e.cutscene() == null) throw new IllegalArgumentException("Chưa phát cắt cảnh nào, gõ: cut.play <tên>");
        return e.cutscene();
    }
}

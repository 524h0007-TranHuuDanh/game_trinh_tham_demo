package dev.paperstage.command;

import dev.paperstage.engine.Engine;

import java.util.List;

/** Lên sóng: mở buổi, trả lời, cảnh cáo, cấm, nhận thử thách, tắt sóng. */
final class StreamCommands implements CommandGroup {
    @Override
    public String title() { return "Lên sóng"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("stream.open", "stream.open", "Ngồi vào máy và mở cửa sổ lên sóng", (e, a) -> sit(e, "live")),
                new Command("stream.start", "stream.start [câu mở màn] [trò]", "Bật sóng (câu mở màn: openers trong data/stream)", (e, a) -> {
                    String result = e.stream().start(e.stage(), e.life().clock().day(), a.optional(0, ""));
                    String game = a.optional(1, "");
                    sit(e, "live");
                    return game.isEmpty() ? result : result + ". " + sit(e, game);
                }),
                new Command("stream.reply", "stream.reply <tên>", "Trả lời một người trong chat", (e, a) -> e.stream().reply(e.stage(), a.required(0, "tên người xem"))),
                new Command("stream.warn", "stream.warn <tên>", "Cảnh cáo, người đó im một lúc", (e, a) -> e.stream().warn(e.stage(), a.required(0, "tên người xem"))),
                new Command("stream.ban", "stream.ban <tên>", "Cấm khỏi phòng chat", (e, a) -> e.stream().ban(e.stage(), a.required(0, "tên người xem"))),
                new Command("stream.donate", "stream.donate accept|refuse", "Nhận hay từ chối thử thách kèm donate", (e, a) ->
                        e.stream().answer(e.stage(), a.required(0, "accept hoặc refuse").equals("accept"))),
                new Command("stream.end", "stream.end", "Tắt sóng, xem bảng tổng kết", (e, a) -> e.stream().end(e.stage())),
                new Command("stream.state", "stream.state", "Người xem, phòng chat, tổng kết", (e, a) -> e.stream().describe()));
    }

    /** Ngồi vào ghế, giữ dáng tay của cửa sổ sẽ mở rồi mở nó trong máy tính. */
    private static String sit(Engine e, String window) {
        e.refresh();
        e.life().hush();
        if (!window.equals("live")) e.stream().playing(window);
        String pose = window.equals("live") ? "Ngồi gõ phím" : e.workspace().documents().view("games/" + window).text("pose", "");
        return e.room().play(e.hero(), e.collision(), e.workspace().map().backdrop().bounds(), window, pose);
    }
}

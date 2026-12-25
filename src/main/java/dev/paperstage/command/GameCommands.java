package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.JsonView;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Trò chơi trong máy tính. Ván đấu chạy trên trình duyệt (60 nhịp một giây), engine giữ luật ở data/games,
 * cho nhân vật ngồi vào máy, phản ứng theo diễn biến và ghi thành tích.
 */
final class GameCommands implements CommandGroup {
    /** Thành tích trong phiên chơi: số ván thắng, thua, điểm cao nhất. */
    private final Map<String, int[]> records = new LinkedHashMap<>();

    @Override
    public String title() { return "Trò chơi trong máy"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("game.open", "game.open <trò>", "Ngồi vào máy và mở một trò trong data/games", (e, a) -> {
                    String id = a.required(0, "mã trò");
                    JsonView game = game(e, id);
                    e.life().hush();
                    e.stream().playing(id);
                    return e.room().play(e.hero(), e.collision(), e.workspace().map().backdrop().bounds(), id, game.text("pose", ""));
                }),
                new Command("game.event", "game.event <trò> <sự việc> [điểm]", "Báo diễn biến ván đấu: nhân vật phản ứng, thắng thua được ghi lại", (e, a) -> {
                    String id = a.required(0, "mã trò"), kind = a.required(1, "sự việc");
                    JsonView game = game(e, id);
                    if (kind.equals("win") || kind.equals("lose")) {
                        int[] record = records.computeIfAbsent(id, k -> new int[3]);
                        record[kind.equals("win") ? 0 : 1]++;
                        record[2] = Math.max(record[2], (int) Double.parseDouble(a.optional(2, "0")));
                    }
                    e.stream().event(e.stage(), kind);
                    if (!game.has("reactions") || !game.child("reactions").has(kind)) return "Đã ghi " + kind;
                    JsonView reaction = game.child("reactions").child(kind);
                    return e.room().react(reaction.text("mood", ""), reaction.number("seconds", 2), reaction.text("pose", ""));
                }),
                new Command("game.state", "game.state", "Thành tích các trò", (e, a) -> records.isEmpty() ? "Chưa chơi ván nào" : String.join("; ",
                        records.entrySet().stream().map(r -> String.format("%s: thắng %d, thua %d, cao nhất %d", r.getKey(), r.getValue()[0], r.getValue()[1], r.getValue()[2])).toList())));
    }

    private static JsonView game(Engine e, String id) {
        e.refresh();
        String name = DocumentStore.GAMES + id;
        if (!e.workspace().documents().has(name)) throw new IllegalArgumentException("Không có trò '" + id + "' trong data/games");
        return e.workspace().documents().view(name);
    }
}

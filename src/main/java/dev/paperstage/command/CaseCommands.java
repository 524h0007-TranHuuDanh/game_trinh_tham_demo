package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.storage.Json;

import java.util.List;
import java.util.function.BiFunction;

/** Hồ sơ điều tra: đọc giấy, khoanh, ghim, căng chỉ, tra cứu, gọi số. */
final class CaseCommands implements CommandGroup {
    @Override
    public String title() { return "Điều tra"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("case.show", "case.show", "Toàn bộ hồ sơ", (e, a) -> Json.pretty(e.casefile().describe())),
                act("case.read", "case.read <tờ>", "Mở một tờ giấy", (e, a) -> e.casefile().read(a.required(0, "tờ"))),
                act("case.circle", "case.circle <tờ:dòng>", "Khoanh một dòng (lần nữa là gỡ)", (e, a) -> e.casefile().circle(a.required(0, "dòng"))),
                act("case.move", "case.move <tờ:dòng> <x> <y>", "Dời một mẩu trên bảng", (e, a) -> e.casefile().move(a.required(0, "dòng"), number(a, 1), number(a, 2))),
                act("case.link", "case.link <dòng> <dòng> [nghĩa...]", "Căng chỉ đỏ, tự đặt nghĩa", (e, a) -> e.casefile().link(a.required(0, "mẩu thứ nhất"), a.required(1, "mẩu thứ hai"), a.optional(2, "").isEmpty() ? "" : a.rest(2))),
                act("case.unlink", "case.unlink <dòng> <dòng>", "Gỡ một sợi chỉ", (e, a) -> e.casefile().unlink(a.required(0, "mẩu thứ nhất"), a.required(1, "mẩu thứ hai"))),
                act("case.grid", "case.grid <cột> <hàng> <dấu>", "Ghi một ô trong tờ kẻ ô", (e, a) -> e.casefile().grid((int) number(a, 0), (int) number(a, 1), a.optional(2, ""))),
                act("case.name", "case.name <tên...>", "Viết tên vào cột trống", (e, a) -> e.casefile().name(a.optional(0, "").isEmpty() ? "" : a.rest(0))),
                act("case.answer", "case.answer <câu hỏi> <trả lời...>", "Tự trả lời một câu trên bảng", (e, a) -> e.casefile().answer(a.required(0, "câu hỏi"), a.rest(1))),
                act("case.accuse", "case.accuse <ai> <lúc nào: số> <mẩu> <mẩu> <cách>", "Nói ra một cái tên, kèm hai vật chứng đang ghim", (e, a) ->
                        e.casefile().accuse(a.required(0, "ai"), (int) number(a, 1), a.required(2, "mẩu thứ nhất"), a.required(3, "mẩu thứ hai"), a.required(4, "cách nói"))),
                act("case.restore", "case.restore <tờ:dòng>", "Vuốt thẳng một mẩu, ghim lại", (e, a) -> e.casefile().restore(a.required(0, "dòng"))),
                act("case.search", "case.search <chữ...>", "Tra trên mạng", (e, a) -> e.casefile().search(a.rest(0))),
                act("case.dial", "case.dial <số>", "Bấm số gọi thử", (e, a) -> e.casefile().dial(a.required(0, "số"))));
    }

    /** Lệnh có đổi hồ sơ: xong thì lưu. */
    private static Command act(String name, String usage, String about, BiFunction<Engine, CommandArgs, String> run) {
        return new Command(name, usage, about, (e, a) -> e.filed(run.apply(e, a)));
    }

    private static double number(CommandArgs a, int at) { return CommandArgs.toNumber(a.required(at, "số")); }
}

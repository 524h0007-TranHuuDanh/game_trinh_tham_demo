package dev.paperstage.command;

import java.util.List;

/** Hoàn tác và làm lại mọi thay đổi của dự án. */
final class HistoryCommands implements CommandGroup {
    @Override
    public String title() { return "Hoàn tác"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("undo", "undo", "Hoàn tác thao tác gần nhất (vật, tờ giấy, nét vẽ, chuyển động)",
                        (e, a) -> e.undo()),
                new Command("redo", "redo", "Làm lại thao tác vừa hoàn tác", (e, a) -> e.redo()));
    }
}

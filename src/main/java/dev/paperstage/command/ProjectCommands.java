package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.engine.Selection;

import java.util.List;

/** Lệnh chung cho dự án: lưu, mở, chọn. */
final class ProjectCommands implements CommandGroup {
    @Override
    public String title() { return "Dự án"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("save", "save", "Lưu mọi mô hình và map",
                        (e, a) -> "Đã lưu (" + e.workspace().save() + " mô hình, " + e.workspace().documentsSaved() + " file dữ liệu có thay đổi)"),
                new Command("load", "load", "Đọc lại dự án từ đĩa, bỏ các thay đổi chưa lưu", (e, a) -> {
                    e.load();
                    return "Đã đọc " + e.workspace().library().all().size() + " mô hình";
                }),
                new Command("status", "status", "Tóm tắt trạng thái engine", (e, a) -> status(e)),
                new Command("use", "use <mô hình>[/<tờ>[/<lớp>]]", "Chọn thứ để sửa", ProjectCommands::use));
    }

    private static String use(Engine engine, CommandArgs args) {
        String[] path = args.required(0, "tên mô hình").split("/");
        Selection selection = engine.workspace().selection();
        engine.workspace().library().get(path[0]);
        selection.selectModel(path[0]);
        if (path.length > 1) {
            engine.workspace().selectedModel().sheet(path[1]);
            selection.selectSheet(path[1]);
        }
        if (path.length > 2) selection.selectLayer(path[2]);
        engine.markChanged();
        return "Đang chọn " + String.join("/", path);
    }

    private static String status(Engine e) {
        var scene = e.activeScene();
        int sheets = e.workspace().library().all().stream().mapToInt(m -> m.sheets().size()).sum();
        return "Map: " + e.workspace().map().id() + " (" + e.workspace().map().placements().size() + " vật, "
                + scene.grid().cells().size() + " ô)\nThư viện: " + e.workspace().library().all().size() + " mô hình, "
                + sheets + " tờ giấy\nTexture: " + e.atlas().pageCount() + " trang\nNhân vật: "
                + HeroCommands.describe(e.hero());
    }
}

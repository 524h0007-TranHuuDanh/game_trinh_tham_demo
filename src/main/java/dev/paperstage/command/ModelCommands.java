package dev.paperstage.command;

import dev.paperstage.model.LightSource;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.storage.HeadLibrary;

import java.util.List;
import java.util.stream.Collectors;

/** Lệnh tạo và xem mô hình. */
final class ModelCommands implements CommandGroup {
    @Override
    public String title() { return "Mô hình"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("model.new", "model.new <tên>", "Tạo mô hình trống (thay mô hình cùng tên) và chọn nó", (e, a) -> {
                    PaperModel model = e.workspace().library().create(a.required(0, "tên mô hình"));
                    e.workspace().selection().selectModel("");
                    e.workspace().selection().selectModel(model.id());
                    e.markChanged();
                    return "Đã tạo mô hình " + model.id();
                }),
                new Command("model.list", "model.list", "Liệt kê mô hình", (e, a) -> e.workspace().library().all().stream()
                        .map(m -> m.id() + " (" + m.sheets().size() + " tờ)").collect(Collectors.joining("\n"))),
                new Command("model.show", "model.show [tên]", "Xem các tờ giấy của mô hình", (e, a) -> {
                    PaperModel m = a.positional().isEmpty() ? e.workspace().selectedModel()
                            : e.workspace().library().get(a.required(0, ""));
                    return m.sheets().stream().map(ModelCommands::describe).collect(Collectors.joining("\n"));
                }),
                new Command("model.delete", "model.delete <tên>", "Xóa hẳn mô hình, cả file đã lưu", (e, a) -> {
                    e.workspace().deleteModel(a.required(0, "tên mô hình"));
                    e.markChanged();
                    return "Đã xóa mô hình " + a.required(0, "");
                }),
                new Command("head.list", "head.list", "Liệt kê lưới đầu gốc trong data/heads", (e, a) -> String.join("\n", new HeadLibrary(e.root()).names())),
                new Command("head.import", "head.import <file.obj> <tên.obj>", "Nạp một lưới đầu OBJ trong thư mục dự án; chọn cho nhân vật bằng data.set <nhân vật> headMesh.skull.model <tên.obj>", (e, a) -> {
                    java.nio.file.Path file = e.root().resolve(a.required(0, "file OBJ")).normalize();
                    if (!file.startsWith(e.root()) || !java.nio.file.Files.isRegularFile(file)) throw new IllegalArgumentException("Không có file này trong thư mục dự án");
                    new HeadLibrary(e.root()).write(a.required(1, "tên lưới"), java.nio.file.Files.readAllBytes(file));
                    return "Đã nạp lưới đầu " + a.required(1, "");
                }),
                new Command("model.light", "model.light x,y,z color=#ffb070 radius=5 power=1 flicker=0.15",
                        "Gắn đèn vào mô hình đang chọn", (e, a) -> {
                    PaperModel model = e.workspace().selectedModel();
                    String[] at = a.required(0, "vị trí x,y,z").split(",");
                    if (at.length != 3) throw new IllegalArgumentException("Vị trí phải có dạng x,y,z");
                    model.lights().add(new LightSource(new dev.paperstage.math.Vec3(CommandArgs.toNumber(at[0]),
                            CommandArgs.toNumber(at[1]), CommandArgs.toNumber(at[2])), a.color("color", 0xffffb070),
                            a.number("radius", 5), a.number("power", 1), a.number("flicker", 0.15)));
                    model.touch();
                    e.markChanged();
                    return "Đã gắn đèn thứ " + model.lights().size();
                }),
                new Command("model.lights-off", "model.lights-off", "Bỏ hết đèn của mô hình đang chọn", (e, a) -> {
                    e.workspace().selectedModel().lights().clear();
                    e.workspace().selectedModel().touch();
                    e.markChanged();
                    return "Đã bỏ đèn";
                }));
    }

    private static String describe(PaperSheet s) {
        return String.format("%s  vị trí %.2f,%.2f,%.2f  xoay %.0f/%.0f/%.0f%s%s", s.name(), s.position().x(),
                s.position().y(), s.position().z(), s.rotation().yaw(), s.rotation().pitch(), s.rotation().roll(),
                s.solid() ? "  cứng" : "", s.parent().isEmpty() ? "" : "  theo " + s.parent());
    }
}

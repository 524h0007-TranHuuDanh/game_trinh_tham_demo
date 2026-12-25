package dev.paperstage.command;

import dev.paperstage.engine.Engine;

import java.nio.file.Path;
import java.util.List;
import java.util.Locale;

/** Điều khiển cửa sổ đang mở từ dòng lệnh: đổi chế độ, mở bảng, đặt góc nhìn, chụp hình để xem kết quả. */
final class ViewCommands implements CommandGroup {
    @Override
    public String title() { return "Cửa sổ xem"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("view.mode", "view.mode play|map|workshop|actor", "Đổi chế độ trên trình duyệt", (e, a) -> {
                    String mode = a.required(0, "chế độ").toUpperCase(Locale.ROOT);
                    if (!List.of("PLAY", "MAP", "WORKSHOP", "ACTOR").contains(mode)) {
                        throw new IllegalArgumentException("Chế độ: play, map, workshop, actor");
                    }
                    e.requestView(mode, "", Double.NaN, Double.NaN, Double.NaN, "");
                    return send(e, "Đã đổi chế độ " + mode);
                }),
                new Command("view.camera", "view.camera yaw=0 pitch=5 distance=6", "Đặt góc nhìn (độ, mét)", (e, a) -> {
                    e.requestView("", "", a.number("yaw", Double.NaN), a.number("pitch", Double.NaN),
                            a.number("distance", Double.NaN), "");
                    return send(e, "Đã đặt góc nhìn");
                }),
                new Command("view.focus", "view.focus <cm>", "Điểm ngắm khi soi nhân vật, tính từ mặt đất (92 giữa người, 158 đầu, 145 cổ)", (e, a) -> {
                    double cm;
                    try {
                        cm = Double.parseDouble(a.required(0, "độ cao cm"));
                    } catch (NumberFormatException ex) {
                        throw new IllegalArgumentException("Độ cao phải là số, ví dụ: view.focus 145");
                    }
                    if (cm < 0 || cm > 220) throw new IllegalArgumentException("Độ cao từ 0 đến 220 cm");
                    e.viewer(cm, e.viewer().plain(), e.viewer().skull());
                    return "Điểm ngắm ở " + cm + " cm";
                }),
                new Command("view.plain", "view.plain [on|off]", "Soi nhân vật trên nền trơn, bỏ map", (e, a) -> {
                    boolean on = !a.optional(0, "on").equals("off");
                    e.viewer(e.viewer().focusCm(), on, e.viewer().skull());
                    return on ? "Đã bật nền trơn" : "Đã trả nền map";
                }),
                new Command("view.skull", "view.skull off|wire|solid|both|face", "Hiện khung xương sọ mẫu của đầu: khung dây, mặt đặc, cả hai; face là mặt đã dán tranh nhưng bỏ tóc", (e, a) -> {
                    String mode = a.optional(0, "both");
                    if (!java.util.List.of("off", "wire", "solid", "both", "face").contains(mode)) throw new IllegalArgumentException("Chế độ phải là off, wire, solid, both hoặc face");
                    e.viewer(e.viewer().focusCm(), e.viewer().plain(), mode);
                    return mode.equals("off") ? "Đã ẩn khung sọ" : "Đang hiện khung sọ: " + mode;
                }),
                new Command("view.panel", "view.panel actor|console|commands|none", "Mở một bảng trên trình duyệt", (e, a) -> {
                    e.requestView("", a.required(0, "tên bảng"), Double.NaN, Double.NaN, Double.NaN, "");
                    return send(e, "Đã mở bảng");
                }),
                new Command("view.shot", "view.shot <file.png>", "Chụp khung cảnh đang hiện vào một file trong dự án", (e, a) -> {
                    String name = a.required(0, "tên file");
                    Path file = e.root().resolve(name).normalize();
                    if (!file.startsWith(e.root()) || !name.endsWith(".png")) {
                        throw new IllegalArgumentException("Cần một file .png trong thư mục dự án");
                    }
                    if (e.viewers() == 0) throw new IllegalArgumentException("Chưa có trình duyệt nào đang mở engine để chụp");
                    e.requestView("", "", Double.NaN, Double.NaN, Double.NaN, name);
                    return "Đang chụp " + name;
                }));
    }

    private static String send(Engine e, String done) {
        return e.viewers() == 0 ? done + " (chưa có trình duyệt nào đang mở)" : done;
    }
}

package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec3;
import dev.paperstage.paint.Colors;
import dev.paperstage.scene.Backdrop;
import dev.paperstage.scene.MapScene;
import dev.paperstage.scene.Placement;
import dev.paperstage.scene.Theme;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/** Lệnh dựng map. */
final class MapCommands implements CommandGroup {
    @Override
    public String title() { return "Map"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("map.new", "map.new <tên>", "Tạo map trống (thay map cùng tên) và mở nó", (e, a) -> {
                    e.workspace().createMap(a.required(0, "tên map"));
                    e.respawn();
                    return changed(e, "Đã tạo map " + a.required(0, ""));
                }),
                new Command("map.open", "map.open <tên>", "Mở map", (e, a) -> {
                    e.workspace().openMap(a.required(0, "tên map"));
                    e.respawn();
                    return changed(e, "Đã mở map " + a.required(0, ""));
                }),
                new Command("map.list", "map.list", "Liệt kê map",
                        (e, a) -> e.workspace().maps().stream().map(MapScene::id).collect(Collectors.joining("\n"))),
                new Command("map.delete", "map.delete <tên>", "Xóa hẳn một map (cả file)", (e, a) -> {
                    e.workspace().deleteMap(a.required(0, "tên map"));
                    return "Đã xóa map " + a.required(0, "");
                }),
                new Command("map.layer", "map.layer <mã> <ảnh trong data/sprites> at=x,y,z size=rộng,cao flat=0",
                        "Thêm hoặc sửa một lớp phông vẽ tay", (e, a) -> {
                            String id = a.required(0, "mã lớp"), image = a.required(1, "ảnh");
                            if (!java.nio.file.Files.isRegularFile(e.root().resolve("data/sprites").resolve(image))) {
                                throw new IllegalArgumentException("Không có ảnh data/sprites/" + image);
                            }
                            String[] size = a.text("size", "8,4").split(",");
                            if (size.length != 2) throw new IllegalArgumentException("size cần rộng,cao");
                            var map = e.workspace().map();
                            map.setBackdrop(map.backdrop().with(new Backdrop.Layer(id, image, a.vector("at", Vec3.ZERO),
                                    CommandArgs.toNumber(size[0]), CommandArgs.toNumber(size[1]), a.flag("flat", false))));
                            return changed(e, "Đã đặt lớp " + id);
                        }),
                new Command("map.layer.remove", "map.layer.remove <mã>", "Bỏ một lớp phông", (e, a) -> {
                    var map = e.workspace().map();
                    map.setBackdrop(map.backdrop().without(a.required(0, "mã lớp")));
                    return changed(e, "Đã bỏ lớp");
                }),
                new Command("map.layers", "map.layers", "Liệt kê các lớp phông của map đang mở", (e, a) -> e.workspace().map().backdrop()
                        .layers().stream().map(l -> String.format("%s  %s  at %.2f,%.2f,%.2f  size %.1f,%.1f%s", l.id(), l.image(),
                                l.at().x(), l.at().y(), l.at().z(), l.width(), l.height(), l.flat() ? "  nằm" : ""))
                        .collect(Collectors.joining("\n"))),
                new Command("map.view", "map.view <độ chúc> <khoảng cách> <độ cao ngắm> [độ xoay] [góc mở] | off", "Khung máy quay cố định khi chơi", (e, a) -> {
                    var map = e.workspace().map();
                    boolean off = a.required(0, "độ chúc hoặc off").equals("off");
                    map.setBackdrop(map.backdrop().withView(off ? List.of() : List.of(CommandArgs.toNumber(a.required(0, "độ chúc")),
                            CommandArgs.toNumber(a.required(1, "khoảng cách")), CommandArgs.toNumber(a.required(2, "độ cao ngắm")),
                            CommandArgs.toNumber(a.optional(3, "0")), CommandArgs.toNumber(a.optional(4, "0")))));
                    return changed(e, "Đã đặt khung máy quay");
                }),
                new Command("map.bounds", "map.bounds <x nhỏ> <x lớn> <y nhỏ> <y lớn> | off", "Vùng nhân vật được đi", (e, a) -> {
                    var map = e.workspace().map();
                    boolean off = a.required(0, "x nhỏ hoặc off").equals("off");
                    map.setBackdrop(map.backdrop().withBounds(off ? List.of() : List.of(CommandArgs.toNumber(a.required(0, "x nhỏ")),
                            CommandArgs.toNumber(a.required(1, "x lớn")), CommandArgs.toNumber(a.required(2, "y nhỏ")),
                            CommandArgs.toNumber(a.required(3, "y lớn")))));
                    return changed(e, "Đã đặt vùng đi");
                }),
                new Command("map.look", "map.look skyTop= skyBottom= ambient= key= fog= ground= light=x,y,z power= fill= reach= density= vignette= cel= person= form= tint= blur= paint= ink=màu,độ đậm,bề dày | off",
                        "Chỉnh riêng tông của map đang mở: trời, nắng, bóng, nét mực, nhoè hậu cảnh khi quay cận", MapCommands::look),
                new Command("map.theme", "map.theme dusk|moon|studio|cinema|night", "Đổi tông màu", (e, a) -> {
                    e.workspace().map().setTheme(Theme.parse(a.required(0, "tên tông màu")));
                    return changed(e, "Đã đổi tông màu");
                }),
                new Command("map.spawn", "map.spawn at=x,y,z", "Đặt điểm xuất phát của nhân vật", (e, a) -> {
                    e.workspace().map().setSpawn(a.vector("at", Vec3.ZERO));
                    e.respawn();
                    return changed(e, "Đã đặt điểm xuất phát");
                }),
                new Command("map.place", "map.place <mô hình> at=x,y,z yaw=0 scale=1 [clip= phase=0 id=]",
                        "Đặt mô hình lên map", MapCommands::place),
                new Command("map.move", "map.move <vật> at= by= yaw= scale= clip= phase=", "Dời, xoay hoặc phóng vật đã đặt", MapCommands::move),
                new Command("map.remove", "map.remove <vật>", "Bỏ vật khỏi map", (e, a) -> {
                    e.workspace().map().remove(a.required(0, "tên vật"));
                    return changed(e, "Đã bỏ " + a.required(0, ""));
                }),
                new Command("map.items", "map.items [từ khóa]", "Liệt kê vật trên map", (e, a) -> e.workspace().map().placements().stream()
                        .filter(p -> p.id().contains(a.optional(0, "")))
                        .map(p -> String.format("%s  %.2f,%.2f,%.2f  yaw %.0f  x%.2f", p.id(), p.position().x(),
                                p.position().y(), p.position().z(), p.yaw(), p.scale())).collect(Collectors.joining("\n"))));
    }

    private static final List<String> LOOK_COLORS = List.of("skyTop", "skyBottom", "ambient", "key", "fog", "ground", "tint", "cloudLight", "cloudDark", "orbColor");
    /** power nắng mạnh yếu; fill nắng hắt vào chỗ khuất; reach bóng đổ xa bao nhiêu mét; density sương; person nhân vật ăn sáng của cảnh bao nhiêu, tint màu phủ lên nhân vật; cel ánh sáng chia mấy mảng phẳng; paint hậu cảnh gom thành mảng màu nước cỡ bao nhiêu điểm ảnh; blur hậu cảnh nhoè. */
    private static final List<String> LOOK_NUMBERS = List.of("power", "fill", "reach", "density", "vignette", "cel", "person", "form", "blur", "paint", "detail", "clouds", "stars", "city", "rain", "hole");

    private static String look(Engine e, CommandArgs a) {
        var map = e.workspace().map();
        if (a.optional(0, "").equals("off")) {
            map.setBackdrop(map.backdrop().withLook(Map.of()));
            return changed(e, "Map dùng lại đúng tông màu gốc");
        }
        Map<String, Object> look = new TreeMap<>(map.backdrop().look());
        for (String key : LOOK_COLORS) if (a.has(key)) look.put(key, hex(a.color(key, 0)));
        for (String key : new String[]{"sight", "follow"}) if (a.has(key)) look.put(key, a.number(key, 0));
        for (String key : LOOK_NUMBERS) if (a.has(key)) look.put(key, a.number(key, 0));
        if (a.has("light")) {
            Vec3 d = a.vector("light", Vec3.ZERO);
            if (d.length() < 1e-6) throw new IllegalArgumentException("light cần một hướng khác 0,0,0");
            Vec3 way = d.normalized();
            look.put("light", List.of(way.x(), way.y(), way.z()));
        }
        if (a.has("ink")) {
            String[] ink = a.text("ink", "").split(",");
            if (ink.length != 3) throw new IllegalArgumentException("ink cần màu,độ đậm,bề dày, ví dụ ink=#2b2028,0.8,1");
            look.put("ink", Map.of("color", hex(Colors.parse(ink[0])), "strength", CommandArgs.toNumber(ink[1]), "width", CommandArgs.toNumber(ink[2])));
        }
        map.setBackdrop(map.backdrop().withLook(look));
        return changed(e, "Đã chỉnh tông của map");
    }

    private static String hex(int color) { return String.format("#%06x", color & 0xffffff); }

    private static String place(Engine e, CommandArgs a) {
        MapScene map = e.workspace().map();
        String model = a.required(0, "tên mô hình");
        e.workspace().library().get(model);
        String id = a.text("id", map.freshId(model));
        map.put(new Placement(id, model, a.vector("at", Vec3.ZERO), a.number("yaw", 0), positive(a.number("scale", 1)),
                a.text("clip", ""), a.number("phase", 0)));
        return changed(e, "Đã đặt " + id);
    }

    private static String move(Engine e, CommandArgs a) {
        MapScene map = e.workspace().map();
        Placement p = map.get(a.required(0, "tên vật"));
        map.put(new Placement(p.id(), p.model(), a.vector("at", p.position()).add(a.vector("by", Vec3.ZERO)),
                a.number("yaw", p.yaw()), positive(a.number("scale", p.scale())), a.text("clip", p.clip()), a.number("phase", p.phase())));
        return changed(e, "Đã dời " + p.id());
    }

    private static double positive(double scale) {
        if (scale <= 0) throw new IllegalArgumentException("scale phải lớn hơn 0");
        return scale;
    }

    private static String changed(Engine e, String message) {
        e.markChanged();
        return message;
    }
}

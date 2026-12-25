package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec3;
import dev.paperstage.paint.Cutout;
import dev.paperstage.scene.Backdrop;
import dev.paperstage.scene.MapScene;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Bộ dùng chung để dựng map: mỗi mảnh là một ảnh kèm cỡ thật (mét) và chỗ đặt mặc định, ghi trong data/kit/map.json.
 * Cả một map đã ưng thì làm mẫu cho map mới bằng map.copy.
 */
final class KitCommands implements CommandGroup {
    private static final String KIT = DocumentStore.KIT + "map";
    /** Điểm ảnh mờ hơn mức này coi như trống. */
    private static final int EMPTY = 40;

    @Override
    public String title() { return "Bộ dùng chung"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("kit.list", "kit.list", "Liệt kê các mảnh dựng map trong bộ", (e, a) -> {
                    StringBuilder out = new StringBuilder();
                    pieces(e).forEach((id, value) -> {
                        JsonView p = JsonView.of(value);
                        double[] size = p.numbers("size");
                        out.append(String.format("%s  %.2f x %.2f m%s  %s%n", id, size[0], size[1],
                                p.number("flat", 0) != 0 ? "  nằm" : "", p.text("image", "")));
                    });
                    return out.isEmpty() ? "Bộ chưa có mảnh nào" : out.toString().strip();
                }),
                new Command("kit.add", "kit.add <mảnh> at=x,y,z [id=]", "Đặt một mảnh của bộ lên map đang mở", (e, a) -> {
                    String name = a.required(0, "tên mảnh");
                    Object found = pieces(e).get(name);
                    if (found == null) throw new IllegalArgumentException("Bộ không có mảnh '" + name + "', gõ kit.list để xem");
                    JsonView p = JsonView.of(found);
                    double[] size = p.numbers("size"), at = p.numbers("at");
                    MapScene map = e.workspace().map();
                    String id = a.text("id", freeId(map, name));
                    map.setBackdrop(map.backdrop().with(new Backdrop.Layer(id, p.text("image", ""),
                            a.vector("at", new Vec3(at[0], at[1], at[2])), size[0], size[1], p.number("flat", 0) != 0)));
                    e.markChanged();
                    return "Đã đặt " + id;
                }),
                new Command("kit.keep", "kit.keep <mã lớp> <tên mảnh>", "Đưa nguyên một lớp của map đang mở vào bộ", (e, a) -> {
                    Backdrop.Layer layer = layer(e, a.required(0, "mã lớp"));
                    Map<String, Object> pieces = pieces(e);
                    String name = a.required(1, "tên mảnh");
                    pieces.put(name, piece(layer.image(), layer.width(), layer.height(), layer.at(), layer.flat()));
                    write(e, pieces);
                    return "Đã đưa " + name + " vào bộ";
                }),
                new Command("kit.cut", "kit.cut <mã lớp> <tên>", "Cắt một lớp thành từng món rời (tách ở chỗ trống) rồi đưa vào bộ", (e, a) -> {
                    Backdrop.Layer layer = layer(e, a.required(0, "mã lớp"));
                    String name = checkName(a.required(1, "tên"));
                    return cut(e, layer, name);
                }),
                new Command("kit.crop", "kit.crop <ảnh> <tên> rect=x,y,rộng,cao tall=<mét> [paper=30] [repeat=ngang,dọc] [flat=1]",
                        "Cắt một mảnh từ tờ thiết kế vào bộ; paper xoá nền giấy quanh món, repeat lát gạch soi gương", KitCommands::crop),
                new Command("map.copy", "map.copy <map mẫu> <tên mới>", "Tạo map mới giống map mẫu và mở nó", (e, a) -> {
                    String from = a.required(0, "map mẫu"), to = a.required(1, "tên mới");
                    MapScene source = e.workspace().maps().stream().filter(m -> m.id().equals(from)).findFirst()
                            .orElseThrow(() -> new IllegalArgumentException("Không có map '" + from + "'"));
                    if (e.workspace().maps().stream().anyMatch(m -> m.id().equals(to))) {
                        throw new IllegalArgumentException("Map '" + to + "' đã có");
                    }
                    e.workspace().createMap(to);
                    MapScene map = e.workspace().map();
                    map.restore(source.theme(), source.spawn(), List.copyOf(source.placements()));
                    map.setBackdrop(source.backdrop());
                    e.respawn();
                    e.markChanged();
                    return "Đã tạo map " + to + " từ " + from;
                }));
    }

    private static String crop(Engine e, CommandArgs a) throws IOException {
        String source = a.required(0, "ảnh trong data/sprites"), name = checkName(a.required(1, "tên mảnh"));
        Path sprites = e.root().resolve("data/sprites");
        if (!Files.isRegularFile(sprites.resolve(source))) throw new IllegalArgumentException("Không có ảnh data/sprites/" + source);
        BufferedImage sheet = ImageIO.read(sprites.resolve(source).toFile());
        int[] r = integers(a.text("rect", ""), 4, "rect cần x,y,rộng,cao");
        if (r[0] < 0 || r[1] < 0 || r[2] < 1 || r[3] < 1 || r[0] + r[2] > sheet.getWidth() || r[1] + r[3] > sheet.getHeight()) {
            throw new IllegalArgumentException("rect vượt ra ngoài ảnh " + sheet.getWidth() + "x" + sheet.getHeight());
        }
        double tall = a.number("tall", 0);
        if (tall <= 0) throw new IllegalArgumentException("tall phải lớn hơn 0");
        BufferedImage piece = new BufferedImage(r[2], r[3], BufferedImage.TYPE_INT_ARGB);
        var g = piece.createGraphics();
        g.drawImage(sheet.getSubimage(r[0], r[1], r[2], r[3]), 0, 0, null);
        g.dispose();
        if (a.number("paper", 0) > 0) piece = Cutout.trim(Cutout.removePaper(piece, a.number("paper", 0)));
        int[] repeat = integers(a.text("repeat", "1,1"), 2, "repeat cần ngang,dọc");
        piece = Cutout.enlarge(Cutout.mirrorTile(piece, repeat[0], repeat[1]), 2);
        Files.createDirectories(sprites.resolve("kit"));
        ImageIO.write(piece, "png", sprites.resolve("kit/" + name + ".png").toFile());
        Map<String, Object> pieces = pieces(e);
        double width = tall * piece.getWidth() / piece.getHeight();
        pieces.put(name, piece("kit/" + name + ".png", width, tall, Vec3.ZERO, a.flag("flat", false)));
        write(e, pieces);
        return String.format("Đã cắt %s: %.2f x %.2f m", name, width, tall);
    }

    private static int[] integers(String text, int count, String message) {
        String[] parts = text.split(",");
        if (parts.length != count) throw new IllegalArgumentException(message);
        int[] out = new int[count];
        for (int i = 0; i < count; i++) out[i] = (int) CommandArgs.toNumber(parts[i]);
        return out;
    }

    private static String checkName(String name) {
        if (!name.matches("[a-zA-Z0-9_\\-]+")) throw new IllegalArgumentException("Tên chỉ gồm chữ không dấu, số, _ và -");
        return name;
    }

    private static String cut(Engine e, Backdrop.Layer layer, String name) throws IOException {
        Path sprites = e.root().resolve("data/sprites");
        BufferedImage image = ImageIO.read(sprites.resolve(layer.image()).toFile());
        if (image == null) throw new IllegalArgumentException("Không đọc được ảnh " + layer.image());
        Files.createDirectories(sprites.resolve("kit"));
        Map<String, Object> pieces = pieces(e);
        List<String> made = new ArrayList<>();
        int w = image.getWidth(), h = image.getHeight(), start = -1;
        for (int x = 0; x <= w; x++) {
            boolean filled = x < w && filled(image, x, 0, 1, h);
            if (filled && start < 0) start = x;
            if (filled || start < 0) continue;
            // cắt bỏ khoảng trống phía trên, giữ đáy để món vẫn đứng đúng trên đất
            int top = 0;
            while (top < h && !filled(image, start, top, x - start, 1)) top++;
            if (x - start > 8) {
                String id = name + "_" + (made.size() + 1);
                String file = "kit/" + id + ".png";
                ImageIO.write(image.getSubimage(start, top, x - start, h - top), "png", sprites.resolve(file).toFile());
                pieces.put(id, piece(file, layer.width() * (x - start) / w, layer.height() * (h - top) / h,
                        new Vec3(layer.at().x(), 0, layer.at().z()), layer.flat()));
                made.add(id);
            }
            start = -1;
        }
        write(e, pieces);
        return "Đã cắt " + made.size() + " mảnh: " + String.join(", ", made);
    }

    private static boolean filled(BufferedImage image, int x0, int y0, int width, int height) {
        for (int y = y0; y < y0 + height; y++) {
            for (int x = x0; x < x0 + width; x++) if (image.getRGB(x, y) >>> 24 > EMPTY) return true;
        }
        return false;
    }

    private static Backdrop.Layer layer(Engine e, String id) {
        return e.workspace().map().backdrop().layers().stream().filter(l -> l.id().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Map không có lớp cảnh '" + id + "'"));
    }

    private static String freeId(MapScene map, String piece) {
        var used = map.backdrop().layers().stream().map(Backdrop.Layer::id).toList();
        if (!used.contains(piece)) return piece;
        int n = 2;
        while (used.contains(piece + "_" + n)) n++;
        return piece + "_" + n;
    }

    private static Map<String, Object> piece(String image, double width, double height, Vec3 at, boolean flat) {
        return Json.object("image", image, "size", List.of(round(width), round(height)),
                "at", List.of(at.x(), at.y(), at.z()), "flat", flat ? 1 : 0);
    }

    private static double round(double v) { return Math.round(v * 1000) / 1000.0; }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> pieces(Engine e) {
        DocumentStore documents = e.workspace().documents();
        return documents.has(KIT) ? (Map<String, Object>) documents.tree(KIT) : new LinkedHashMap<>();
    }

    private static void write(Engine e, Map<String, Object> pieces) {
        e.workspace().documents().put(KIT, pieces);
        e.markChanged();
    }
}

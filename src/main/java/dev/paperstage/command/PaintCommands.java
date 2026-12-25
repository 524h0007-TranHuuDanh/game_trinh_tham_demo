package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.geometry.ShapeFactory;
import dev.paperstage.math.Vec2;
import dev.paperstage.paint.Bitmap;
import dev.paperstage.paint.BlendMode;
import dev.paperstage.paint.Brush;
import dev.paperstage.paint.BrushStroke;
import dev.paperstage.paint.ColorSource;
import dev.paperstage.paint.Colors;
import dev.paperstage.paint.CoverageMask;
import dev.paperstage.paint.FloodFill;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PaintLayer;
import dev.paperstage.paint.Pattern;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/** Bộ công cụ vẽ trên tờ giấy đang chọn. Tọa độ tính bằng mét trên mặt giấy. */
final class PaintCommands implements CommandGroup {
    private static final String FILL_OPTIONS = " color= [to= pattern= opacity= seed= on=<lớp>]";

    @Override
    public String title() { return "Vẽ"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("paint.all", "paint.all" + FILL_OPTIONS, "Tô kín tờ giấy", (e, a) -> {
                    Polygon2 o = e.workspace().selectedSheet().outline();
                    return fill(e, a, box(o.minX(), o.minY(), o.maxX() - o.minX(), o.maxY() - o.minY()));
                }),
                new Command("paint.rect", "paint.rect x,y RỘNGxCAO" + FILL_OPTIONS, "Tô hình chữ nhật, x,y là góc dưới trái", (e, a) -> {
                    Vec2 p = a.point(0, "góc x,y");
                    Vec2 s = CommandArgs.toSize(a.required(1, "kích thước RỘNGxCAO"));
                    return fill(e, a, box(p.x(), p.y(), s.x(), s.y()));
                }),
                new Command("paint.ellipse", "paint.ellipse x,y RỘNGxCAO" + FILL_OPTIONS, "Tô hình bầu dục, x,y là tâm", (e, a) -> {
                    Vec2 p = a.point(0, "tâm x,y");
                    Vec2 s = CommandArgs.toSize(a.required(1, "kích thước RỘNGxCAO"));
                    Polygon2 round = ShapeFactory.create("circle", s.x(), s.y(), 0);
                    return fill(e, a, new Polygon2(round.points().stream()
                            .map(q -> new Vec2(q.x() + p.x(), q.y() + p.y() - s.y() / 2)).toList()));
                }),
                new Command("paint.poly", "paint.poly x,y x,y x,y ..." + FILL_OPTIONS, "Tô đa giác",
                        (e, a) -> fill(e, a, new Polygon2(a.points(0)))),
                new Command("paint.brush", "paint.brush x,y x,y ... size=0.05 color= [tip=round|dry|spray hardness=0.8 opacity=1 on=]",
                        "Vẽ nét cọ qua các điểm", (e, a) -> stroke(e, a, false)),
                new Command("paint.erase", "paint.erase x,y x,y ... size=0.1 [on=]", "Tẩy theo nét", (e, a) -> stroke(e, a, true)),
                new Command("paint.window", "paint.window x,y RỘNGxCAO [color=#ffb060 frame=#1a1214 lit=1]",
                        "Vẽ cửa sổ có song, lit=1 thì phát sáng", PaintCommands::window),
                new Command("paint.image", "paint.image <ảnh trong data/sprites> [x,y RỘNGxCAO on=]",
                        "Dán ảnh png lên tờ giấy, mặc định phủ kín tờ", PaintCommands::image),
                new Command("paint.bucket", "paint.bucket x,y tolerance=24" + FILL_OPTIONS, "Đổ màu vào vùng liền màu", PaintCommands::bucket),
                new Command("paint.pick", "paint.pick x,y", "Lấy màu tại một điểm", (e, a) -> {
                    PaintDocument doc = e.workspace().selectedSheet().paint();
                    Vec2 p = a.point(0, "điểm x,y");
                    int x = Math.clamp((int) doc.pixelX(p.x()), 0, doc.width() - 1);
                    int y = Math.clamp((int) doc.pixelY(p.y()), 0, doc.height() - 1);
                    return Colors.format(doc.composite(new dev.paperstage.paint.PixelRect(x, y, 1, 1))[0]);
                }),
                new Command("paint.clear", "paint.clear [on=]", "Xóa trắng lớp", (e, a) -> {
                    PaintDocument doc = e.workspace().selectedSheet().paint();
                    Polygon2 all = box(doc.meterU(0), doc.meterV(doc.height()), doc.width() / doc.pixelsPerMeter(),
                            doc.height() / doc.pixelsPerMeter());
                    doc.erase(layer(e, a), doc.maskOf(all));
                    return done(e, "Đã xóa lớp");
                }),
                new Command("layer.add", "layer.add <tên>", "Thêm lớp vẽ lên trên cùng và chọn nó", (e, a) -> {
                    String name = a.required(0, "tên lớp");
                    e.workspace().selectedSheet().paint().layer(name);
                    e.workspace().selection().selectLayer(name);
                    return done(e, "Đã thêm lớp " + name);
                }),
                new Command("layer.set", "layer.set <tên> opacity= visible= glow= blend=normal|multiply|screen move=+1|-1",
                        "Đổi tính chất lớp vẽ", PaintCommands::setLayer),
                new Command("layer.delete", "layer.delete <tên>", "Xóa lớp vẽ", (e, a) -> {
                    PaintDocument doc = e.workspace().selectedSheet().paint();
                    doc.removeLayer(existing(doc, a.required(0, "tên lớp")));
                    e.workspace().selection().selectLayer(doc.layers().getFirst().name());
                    return done(e, "Đã xóa lớp");
                }),
                new Command("layer.list", "layer.list", "Liệt kê lớp vẽ từ dưới lên", (e, a) -> e.workspace().selectedSheet()
                        .paint().layers().stream().map(PaintLayer::name).collect(Collectors.joining("\n"))));
    }

    /** Nguồn màu từ các tùy chọn color, to, pattern, seed. */
    static ColorSource source(PaintDocument doc, CommandArgs a, int color, int defaultSeed) {
        Pattern pattern = Pattern.parse(a.text("pattern", "flat"));
        return doc.fillSource(pattern, color, a.color("to", color), (int) a.number("seed", defaultSeed));
    }

    private static String fill(Engine e, CommandArgs a, Polygon2 shape) {
        PaintDocument doc = e.workspace().selectedSheet().paint();
        ColorSource source = source(doc, a, a.color("color", 0xff5a4640), 1);
        doc.paint(layer(e, a), doc.maskOf(shape), source, a.number("opacity", 1));
        return done(e, "Đã tô");
    }

    /** Mỗi điểm vẽ lấy trung bình vùng ảnh nó phủ, nên ảnh to thu nhỏ lại không bị rỗ. */
    private static String image(Engine e, CommandArgs a) {
        String name = a.required(0, "ảnh trong data/sprites");
        Path sprites = e.root().resolve("data/sprites"), file = sprites.resolve(name).normalize();
        BufferedImage picture;
        try {
            picture = file.startsWith(sprites) && Files.isRegularFile(file) ? ImageIO.read(file.toFile()) : null;
        } catch (IOException error) {
            throw new UncheckedIOException(error);
        }
        if (picture == null) throw new IllegalArgumentException("Không đọc được ảnh png data/sprites/" + name);
        PaintDocument doc = e.workspace().selectedSheet().paint();
        Polygon2 o = e.workspace().selectedSheet().outline();
        Vec2 p = a.positional().size() > 1 ? a.point(1, "góc x,y") : new Vec2(o.minX(), o.minY());
        Vec2 s = a.positional().size() > 1 ? CommandArgs.toSize(a.required(2, "kích thước RỘNGxCAO")) : new Vec2(o.maxX() - o.minX(), o.maxY() - o.minY());
        double left = doc.pixelX(p.x()), top = doc.pixelY(p.y() + s.y());
        double kx = picture.getWidth() / (s.x() * doc.pixelsPerMeter()), ky = picture.getHeight() / (s.y() * doc.pixelsPerMeter());
        ColorSource source = (x, y) -> average(picture, (x - left) * kx, (y - top) * ky, kx, ky);
        doc.paint(layer(e, a), doc.maskOf(box(p.x(), p.y(), s.x(), s.y())), source, 1);
        return done(e, "Đã dán ảnh " + name);
    }

    private static int average(BufferedImage picture, double x, double y, double width, double height) {
        int x0 = Math.clamp((int) x, 0, picture.getWidth() - 1), y0 = Math.clamp((int) y, 0, picture.getHeight() - 1);
        int x1 = Math.clamp((int) Math.ceil(x + width), x0 + 1, picture.getWidth());
        int y1 = Math.clamp((int) Math.ceil(y + height), y0 + 1, picture.getHeight());
        long red = 0, green = 0, blue = 0;
        for (int j = y0; j < y1; j++) {
            for (int i = x0; i < x1; i++) {
                int c = picture.getRGB(i, j);
                red += c >> 16 & 255;
                green += c >> 8 & 255;
                blue += c & 255;
            }
        }
        long n = (long) (x1 - x0) * (y1 - y0);
        return (int) (0xff000000L | red / n << 16 | green / n << 8 | blue / n);
    }

    private static String bucket(Engine e, CommandArgs a) {
        PaintDocument doc = e.workspace().selectedSheet().paint();
        Vec2 p = a.point(0, "điểm x,y");
        Bitmap visible = new Bitmap(doc.width(), doc.height(), doc.composite(doc.bounds()));
        CoverageMask region = FloodFill.region(visible, (int) doc.pixelX(p.x()), (int) doc.pixelY(p.y()),
                (int) a.number("tolerance", 24));
        doc.paint(layer(e, a), region, source(doc, a, a.color("color", 0xff5a4640), 1), a.number("opacity", 1));
        return done(e, "Đã đổ màu");
    }

    private static String stroke(Engine e, CommandArgs a, boolean eraser) {
        PaintDocument doc = e.workspace().selectedSheet().paint();
        Brush brush = new Brush(Brush.Tip.parse(a.text("tip", "round")), a.number("size", 0.05) * doc.pixelsPerMeter() / 2,
                a.number("hardness", 0.8), a.number("opacity", 1), a.color("color", 0xff1a1214), eraser);
        List<Vec2> points = a.points(0);
        if (points.isEmpty()) throw new IllegalArgumentException("Cần ít nhất một điểm x,y");
        BrushStroke stroke = new BrushStroke(doc, layer(e, a), brush);
        for (Vec2 p : points) stroke.extendTo(new Vec2(doc.pixelX(p.x()), doc.pixelY(p.y())));
        stroke.finish();
        return done(e, eraser ? "Đã tẩy" : "Đã vẽ");
    }

    private static String window(Engine e, CommandArgs a) {
        PaintDocument doc = e.workspace().selectedSheet().paint();
        Vec2 p = a.point(0, "góc x,y");
        Vec2 s = CommandArgs.toSize(a.required(1, "kích thước RỘNGxCAO"));
        int frame = a.color("frame", 0xff1a1214);
        int pane = a.color("color", 0xffffb060);
        boolean lit = a.flag("lit", true);
        double bar = Math.min(0.06, s.x() * 0.12);
        PaintLayer base = doc.layer("base");
        doc.paint(base, doc.maskOf(box(p.x() - bar, p.y() - bar, s.x() + bar * 2, s.y() + bar * 2)), ColorSource.flat(frame), 1);
        PaintLayer target = lit ? doc.layer("glow") : base;
        double w = (s.x() - bar) / 2;
        double h = (s.y() - bar) / 2;
        for (int i = 0; i < 4; i++) {
            Polygon2 glass = box(p.x() + (i % 2) * (w + bar), p.y() + (i / 2) * (h + bar), w, h);
            doc.paint(target, doc.maskOf(glass), ColorSource.flat(Colors.vary(pane, i, 3, 7, 0.12)), 1);
        }
        return done(e, "Đã vẽ cửa sổ");
    }

    private static String setLayer(Engine e, CommandArgs a) {
        PaintDocument doc = e.workspace().selectedSheet().paint();
        PaintLayer layer = existing(doc, a.required(0, "tên lớp"));
        layer.setOpacity(a.number("opacity", layer.opacity()));
        layer.setVisible(a.flag("visible", layer.visible()));
        layer.setGlow(a.number("glow", layer.glow()));
        if (a.has("blend")) layer.setBlend(parseBlend(a.text("blend", "")));
        if (a.has("move")) doc.moveLayer(layer, (int) a.number("move", 0));
        return done(e, "Đã sửa lớp " + layer.name());
    }

    private static BlendMode parseBlend(String name) {
        try {
            return BlendMode.valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Kiểu trộn phải là normal, multiply hoặc screen");
        }
    }

    private static PaintLayer existing(PaintDocument doc, String name) {
        return doc.layers().stream().filter(l -> l.name().equals(name)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không có lớp '" + name + "'"));
    }

    private static PaintLayer layer(Engine e, CommandArgs a) {
        return e.workspace().selectedSheet().paint().layer(a.text("on", e.workspace().selection().layer()));
    }

    private static Polygon2 box(double x, double y, double w, double h) { return Polygon2.of(x, y, x + w, y, x + w, y + h, x, y + h); }

    private static String done(Engine e, String message) {
        e.markPainted(e.workspace().selectedModel(), e.workspace().selectedSheet().paint());
        return message;
    }
}

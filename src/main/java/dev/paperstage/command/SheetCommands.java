package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.geometry.OutlineSimplifier;
import dev.paperstage.geometry.OutlineTracer;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.geometry.ShapeFactory;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.EdgeSnapper;
import dev.paperstage.model.Face;
import dev.paperstage.model.Form;
import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.model.Rotation;
import dev.paperstage.model.SheetEdge;
import dev.paperstage.paint.Colors;
import dev.paperstage.paint.PaintDocument;

import java.util.List;

/** Lệnh cắt, đặt, dán và ghép các tờ giấy của mô hình đang chọn. */
final class SheetCommands implements CommandGroup {
    private static final String FORM = "puff= soft= crease= creasesize= creaseangle= wave= waves= bend= taper= path=\"x,y,z ..\" radius= side=x,y,z";
    private static final int DEFAULT_COLOR = 0xff5a4640;

    @Override
    public String title() { return "Tờ giấy"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("sheet.add", "sheet.add <tên> shape=rect size=2x1 at=0,0,0 face=front [points=\"x,y ..\" yaw= pitch= "
                        + "roll= color= to= pattern= jitter=0.03 seed= solid=0 parent= rim= grain=1 ppu=72 " + FORM + "]",
                        "Cắt một tờ giấy mới và chọn nó", SheetCommands::add),
                new Command("sheet.attach", "sheet.attach <tên> base=<tờ> edge=top angle=90 len=1 [width= color= pattern= solid=]",
                        "Dán tờ mới vào một cạnh của tờ có sẵn rồi gập theo góc", SheetCommands::attach),
                new Command("sheet.set", "sheet.set [tên] at= by= face= yaw= pitch= roll= solid= visible= parent= rim= grain= " + FORM,
                        "Đổi vị trí, hướng và tính chất", SheetCommands::set),
                new Command("sheet.copy", "sheet.copy <tờ> <tên mới> [at= yaw= ...]",
                        "Chép tờ giấy, dùng chung bức vẽ", SheetCommands::copy),
                new Command("sheet.snap", "sheet.snap [tên] radius=0.3", "Hút tờ giấy vào mép gần nhất", (e, a) -> {
                    PaperSheet sheet = target(e, a, 0);
                    boolean moved = EdgeSnapper.snap(e.workspace().selectedModel(), sheet, a.number("radius", 0.3));
                    e.markChanged();
                    return moved ? "Đã khớp mép " + sheet.name() : "Không có mép nào đủ gần";
                }),
                new Command("sheet.cut", "sheet.cut [tên]", "Cắt tờ giấy theo đúng phần đã vẽ", SheetCommands::cut),
                new Command("sheet.delete", "sheet.delete [tên]", "Bỏ tờ giấy", (e, a) -> {
                    PaperSheet sheet = target(e, a, 0);
                    e.workspace().selectedModel().remove(sheet);
                    e.workspace().selection().selectSheet("");
                    e.markChanged();
                    return "Đã bỏ tờ " + sheet.name();
                }));
    }

    private static String add(Engine e, CommandArgs a) {
        PaperModel model = e.workspace().selectedModel();
        String name = ModelLibrary.checkId(a.required(0, "tên tờ giấy"));
        int seed = (int) a.number("seed", name.hashCode() & 0xffff);
        Vec2 size = sizeOf(a);
        Polygon2 shape = a.has("points")
                ? new Polygon2(List.of(a.text("points", "").trim().split("\\s+")).stream().map(CommandArgs::toPoint).toList())
                : ShapeFactory.create(a.text("shape", "rect"), size.x(), size.y(), seed);
        PaperSheet sheet = cutSheet(a, name, ShapeFactory.tear(shape, a.number("jitter", 0.03), seed), seed);
        sheet.setRotation(Face.parse(a.text("face", "front")).rotation());
        applyOptions(a, model, sheet);
        return finish(e, model, sheet, "Đã cắt tờ " + name);
    }

    private static String attach(Engine e, CommandArgs a) {
        PaperModel model = e.workspace().selectedModel();
        String name = ModelLibrary.checkId(a.required(0, "tên tờ giấy"));
        PaperSheet base = model.sheet(a.text("base", e.workspace().selection().sheet()));
        Polygon2 o = base.outline();
        Affine f = base.frame();
        double midU = (o.minX() + o.maxX()) / 2;
        double midV = (o.minY() + o.maxY()) / 2;
        SheetEdge edge = SheetEdge.parse(a.text("edge", "top"));
        boolean horizontal = edge == SheetEdge.TOP || edge == SheetEdge.BOTTOM;
        Vec3 hinge = switch (edge) {
            case TOP -> f.point(midU, o.maxY(), 0);
            case BOTTOM -> f.point(midU, o.minY(), 0);
            case LEFT -> f.point(o.minX(), midV, 0);
            case RIGHT -> f.point(o.maxX(), midV, 0);
        };
        Vec3 outward = switch (edge) {
            case TOP -> f.v();
            case BOTTOM -> f.v().scale(-1);
            case LEFT -> f.u().scale(-1);
            case RIGHT -> f.u();
        };
        double width = a.number("width", horizontal ? o.maxX() - o.minX() : o.maxY() - o.minY());
        double fold = Math.toRadians(a.number("angle", 90));
        Vec3 v = outward.scale(Math.cos(fold)).add(f.n().scale(Math.sin(fold)));
        Vec3 u = horizontal ? f.u() : f.v();
        int seed = (int) a.number("seed", name.hashCode() & 0xffff);
        Polygon2 shape = ShapeFactory.create(a.text("shape", "rect"), width, a.number("len", 1), seed);
        PaperSheet sheet = cutSheet(a, name, ShapeFactory.tear(shape, a.number("jitter", 0.03), seed), seed);
        sheet.setPosition(hinge);
        sheet.setRotation(Rotation.fromAxes(u, v.cross(u)));
        sheet.setSolid(a.flag("solid", base.solid()));
        sheet.setRimColor(a.color("rim", base.rimColor()));
        sheet.setGrain(a.number("grain", base.grain()));
        return finish(e, model, sheet, "Đã dán " + name + " vào " + base.name());
    }

    private static String set(Engine e, CommandArgs a) {
        PaperModel model = e.workspace().selectedModel();
        PaperSheet sheet = target(e, a, 0);
        if (a.has("face")) sheet.setRotation(Face.parse(a.text("face", "")).rotation());
        Rotation r = sheet.rotation();
        sheet.setRotation(new Rotation(a.number("yaw", r.yaw()), a.number("pitch", r.pitch()), a.number("roll", r.roll())));
        place(a, model, sheet);
        model.touch();
        e.markChanged();
        return "Đã sửa tờ " + sheet.name();
    }

    private static String copy(Engine e, CommandArgs a) {
        PaperModel model = e.workspace().selectedModel();
        PaperSheet copy = model.sheet(a.required(0, "tờ gốc")).copyAs(ModelLibrary.checkId(a.required(1, "tên mới")));
        if (a.has("face")) copy.setRotation(Face.parse(a.text("face", "")).rotation());
        applyOptions(a, model, copy);
        return finish(e, model, copy, "Đã chép thành " + copy.name());
    }

    private static String cut(Engine e, CommandArgs a) {
        PaperSheet sheet = target(e, a, 0);
        PaintDocument doc = sheet.paint();
        int[] pixels = doc.composite(doc.bounds());
        boolean[] filled = new boolean[pixels.length];
        for (int i = 0; i < pixels.length; i++) filled[i] = Colors.alpha(pixels[i]) > 110;
        List<Vec2> loop = OutlineTracer.trace(filled, doc.width(), doc.height());
        if (loop == null) throw new IllegalArgumentException("Tờ giấy chưa có nét vẽ nào để cắt");
        Polygon2 pixelsOutline = new Polygon2(loop);
        Polygon2 outline = new Polygon2(OutlineSimplifier.simplify(pixelsOutline, 1.1).points().stream()
                .map(p -> new Vec2(doc.meterU(p.x()), doc.meterV(p.y()))).toList());
        sheet.setOutline(outline);
        e.workspace().selectedModel().touch();
        e.markChanged();
        return "Đã cắt " + sheet.name() + " theo hình vẽ (" + outline.size() + " đỉnh)";
    }

    private static PaperSheet cutSheet(CommandArgs a, String name, Polygon2 outline, int seed) {
        int color = a.color("color", DEFAULT_COLOR);
        PaintDocument doc = PaintDocument.fitting(outline, Math.clamp(a.number("ppu", 72), 4.0, 256.0), color);
        if (a.has("color") || a.has("pattern")) {
            doc.paint(doc.layer("base"), doc.maskOf(Polygon2.of(outline.minX(), outline.minY(), outline.maxX(), outline.minY(),
                    outline.maxX(), outline.maxY(), outline.minX(), outline.maxY())), PaintCommands.source(doc, a, color, seed), 1);
        }
        return new PaperSheet(name, outline, doc);
    }

    private static void applyOptions(CommandArgs a, PaperModel model, PaperSheet sheet) {
        sheet.setRotation(sheet.rotation().add(new Rotation(a.number("yaw", 0), a.number("pitch", 0), a.number("roll", 0))));
        place(a, model, sheet);
    }

    private static void place(CommandArgs a, PaperModel model, PaperSheet sheet) {
        sheet.setPosition(a.vector("at", sheet.position()).add(a.vector("by", Vec3.ZERO)));
        sheet.setSolid(a.flag("solid", sheet.solid()));
        sheet.setVisible(a.flag("visible", sheet.visible()));
        sheet.setRimColor(a.color("rim", sheet.rimColor()));
        sheet.setGrain(a.number("grain", sheet.grain()));
        sheet.setForm(form(a, sheet.form()));
        String parent = a.text("parent", sheet.parent());
        if (!parent.isEmpty()) model.sheet(parent);
        sheet.setParent(parent);
    }

    /** Ống hay dải chạy theo đường cong thì chiều dài lấy đúng bằng đường cong. */
    private static Vec2 sizeOf(CommandArgs a) {
        Vec2 size = a.size("size", new Vec2(2, 1));
        if (!a.has("path")) return size;
        double length = Form.length(path(a.text("path", "")));
        return new Vec2(a.has("radius") ? 2 * Math.PI * a.number("radius", 0.02) : size.x(), length);
    }

    private static List<Vec3> path(String text) {
        List<Vec3> points = List.of(text.trim().split("\\s+")).stream().map(CommandArgs::toVector).toList();
        if (points.size() < 2) throw new IllegalArgumentException("Đường cong cần ít nhất hai điểm x,y,z");
        return points;
    }

    private static Form form(CommandArgs a, Form f) {
        return new Form(a.number("puff", f.puff()), a.number("soft", f.soft()), a.number("crease", f.crease()),
                Math.max(0.02, a.number("creasesize", f.creaseSize())), a.number("creaseangle", f.creaseAngle()), a.number("wave", f.wave()),
                Math.clamp(a.number("waves", f.waves()), 0.0, 60.0), Math.clamp(a.number("bend", f.bend()), -360.0, 360.0), a.number("taper", f.taper()),
                a.has("path") ? path(a.text("path", "")) : f.path(), a.has("path") ? a.has("radius") : f.tube(), a.vector("side", f.side()));
    }

    private static String finish(Engine e, PaperModel model, PaperSheet sheet, String message) {
        model.put(sheet);
        e.workspace().selection().selectSheet(sheet.name());
        e.markChanged();
        return message;
    }

    private static PaperSheet target(Engine e, CommandArgs a, int index) {
        return index < a.positional().size() ? e.workspace().selectedModel().sheet(a.required(index, ""))
                : e.workspace().selectedSheet();
    }
}

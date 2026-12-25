package dev.paperstage.storage;

import dev.paperstage.animation.AnimationClip;
import dev.paperstage.animation.Channel;
import dev.paperstage.animation.Keyframe;
import dev.paperstage.animation.Track;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.Form;
import dev.paperstage.model.LightSource;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.model.Rotation;
import dev.paperstage.paint.Bitmap;
import dev.paperstage.paint.BlendMode;
import dev.paperstage.paint.Colors;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PaintLayer;

import java.io.IOException;
import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

/** Chuyển mô hình sang JSON và ngược lại. Ảnh của từng lớp vẽ được giao cho ImageStore. */
public final class ModelCodec {
    /** Nơi cất ảnh, tách riêng để phần chuyển đổi không phụ thuộc vào thư mục. */
    interface ImageStore {
        void write(String name, Bitmap image) throws IOException;
        Bitmap read(String name) throws IOException;
    }

    private ModelCodec() { }

    static Map<String, Object> encode(PaperModel model, ImageStore images) throws IOException {
        Map<PaintDocument, String> owners = new IdentityHashMap<>();
        List<Object> sheets = new ArrayList<>();
        for (PaperSheet s : model.sheets()) {
            Map<String, Object> json = Json.object("name", s.name(), "position", vector(s.position()),
                    "rotation", List.of(s.rotation().yaw(), s.rotation().pitch(), s.rotation().roll()),
                    "outline", points(s.outline()), "rim", Colors.format(s.rimColor()),
                    "solid", s.solid(), "visible", s.visible(), "parent", s.parent());
            if (s.grain() < 1) json.put("grain", s.grain());
            if (!s.form().isFlat()) json.put("form", encodeForm(s.form()));
            String owner = owners.putIfAbsent(s.paint(), s.name());
            if (owner == null) json.put("paint", encodePaint(s, images));
            else json.put("paintOf", owner);
            sheets.add(json);
        }
        List<Object> lights = new ArrayList<>();
        for (LightSource l : model.lights()) {
            lights.add(Json.object("position", vector(l.position()), "color", Colors.format(l.color()),
                    "radius", l.radius(), "power", l.power(), "flicker", l.flicker()));
        }
        return Json.object("id", model.id(), "sheets", sheets, "lights", lights,
                "clips", model.clips().values().stream().map(ModelCodec::encodeClip).toList());
    }

    static PaperModel decode(JsonView json, ImageStore images) throws IOException {
        PaperModel model = new PaperModel(json.text("id", "unnamed"));
        for (JsonView s : json.children("sheets")) {
            PaintDocument paint = s.has("paintOf") ? model.sheet(s.text("paintOf", "")).paint()
                    : decodePaint(s.child("paint"), images);
            PaperSheet sheet = new PaperSheet(s.text("name", "sheet"), Polygon2.of(s.numbers("outline")), paint);
            double[] r = s.numbers("rotation");
            sheet.setPosition(s.vector("position"));
            sheet.setRotation(new Rotation(r[0], r[1], r[2]));
            sheet.setRimColor(Colors.parse(s.text("rim", "#b08d7c")));
            sheet.setGrain(s.number("grain", 1));
            if (s.has("form")) sheet.setForm(decodeForm(s.child("form")));
            sheet.setSolid(s.flag("solid", false));
            sheet.setVisible(s.flag("visible", true));
            sheet.setParent(s.text("parent", ""));
            model.put(sheet);
        }
        for (JsonView l : json.children("lights")) {
            model.lights().add(new LightSource(l.vector("position"), Colors.parse(l.text("color", "#ffffff")),
                    l.number("radius", 4), l.number("power", 1), l.number("flicker", 0)));
        }
        for (JsonView c : json.children("clips")) {
            AnimationClip clip = decodeClip(c);
            model.clips().put(clip.name(), clip);
        }
        return model;
    }

    public static Map<String, Object> encodeForm(Form f) {
        return Json.object("puff", f.puff(), "soft", f.soft(), "crease", f.crease(), "creaseSize", f.creaseSize(), "creaseAngle", f.creaseAngle(),
                "wave", f.wave(), "waves", f.waves(), "bend", f.bend(), "taper", f.taper(),
                "path", f.path().stream().map(ModelCodec::vector).toList(), "tube", f.tube(), "side", vector(f.side()));
    }

    private static Form decodeForm(JsonView f) {
        List<Vec3> path = f.list("path").stream().map(p -> new JsonView(Json.object("p", p)).vector("p")).toList();
        return new Form(f.number("puff", 0), f.number("soft", 0), f.number("crease", 0), f.number("creaseSize", 0.3), f.number("creaseAngle", 0),
                f.number("wave", 0), f.number("waves", 0), f.number("bend", 0), f.number("taper", 1), path, f.flag("tube", false), f.vector("side"));
    }

    private static Map<String, Object> encodePaint(PaperSheet sheet, ImageStore images) throws IOException {
        PaintDocument doc = sheet.paint();
        List<Object> layers = new ArrayList<>();
        for (PaintLayer layer : doc.layers()) {
            String file = sheet.name() + "." + layers.size() + ".png";
            images.write(file, layer.bitmap());
            layers.add(Json.object("name", layer.name(), "file", file, "opacity", layer.opacity(),
                    "visible", layer.visible(), "glow", layer.glow(), "blend", layer.blend().name()));
        }
        return Json.object("left", doc.left(), "top", doc.top(), "density", doc.pixelsPerMeter(),
                "width", doc.width(), "height", doc.height(), "paper", Colors.format(doc.paperColor()), "layers", layers);
    }

    private static PaintDocument decodePaint(JsonView json, ImageStore images) throws IOException {
        PaintDocument doc = new PaintDocument(json.number("left", 0), json.number("top", 1), json.number("density", 64),
                (int) json.number("width", 2), (int) json.number("height", 2), Colors.parse(json.text("paper", "#4a3a38")));
        for (JsonView l : json.children("layers")) {
            PaintLayer layer = new PaintLayer(l.text("name", "layer"), images.read(l.text("file", "")));
            layer.setOpacity(l.number("opacity", 1));
            layer.setVisible(l.flag("visible", true));
            layer.setGlow(l.number("glow", 0));
            layer.setBlend(BlendMode.valueOf(l.text("blend", "NORMAL")));
            doc.addLayer(layer);
        }
        return doc;
    }

    private static Map<String, Object> encodeClip(AnimationClip clip) {
        List<Object> tracks = new ArrayList<>();
        for (Track t : clip.tracks()) {
            List<Double> keys = new ArrayList<>();
            for (Keyframe k : t.keys()) {
                keys.add(k.time());
                keys.add(k.value());
            }
            tracks.add(Json.object("sheet", t.sheet(), "channel", t.channel().name(), "keys", keys));
        }
        return Json.object("name", clip.name(), "length", clip.length(), "loop", clip.loop(), "tracks", tracks);
    }

    private static AnimationClip decodeClip(JsonView json) {
        AnimationClip clip = new AnimationClip(json.text("name", "clip"), json.number("length", 1), json.flag("loop", true));
        for (JsonView t : json.children("tracks")) {
            Track track = clip.track(t.text("sheet", ""), Channel.parse(t.text("channel", "x")));
            double[] keys = t.numbers("keys");
            for (int i = 0; i + 1 < keys.length; i += 2) track.put(new Keyframe(keys[i], keys[i + 1]));
        }
        return clip;
    }

    private static List<Double> vector(Vec3 v) { return List.of(v.x(), v.y(), v.z()); }

    private static List<Double> points(Polygon2 polygon) {
        List<Double> out = new ArrayList<>();
        for (Vec2 p : polygon.points()) {
            out.add(p.x());
            out.add(p.y());
        }
        return out;
    }
}

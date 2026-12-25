package dev.paperstage.server;

import dev.paperstage.engine.Engine;
import dev.paperstage.engine.Selection;
import dev.paperstage.math.Affine;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.paint.Colors;
import dev.paperstage.scene.MapScene;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.ModelCodec;

import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/** Mô tả dự án cho các bảng điều khiển trên web. */
final class ProjectView {
    private ProjectView() { }

    static Map<String, Object> of(Engine engine) {
        MapScene map = engine.workspace().map();
        Selection s = engine.workspace().selection();
        PaperModel selected = engine.workspace().library().find(s.model());
        return Json.object("doc", engine.revision(),
                "models", engine.workspace().library().all().stream().map(PaperModel::id).toList(),
                "maps", engine.workspace().maps().stream().map(MapScene::id).toList(),
                "map", map.id(), "theme", map.theme().name().toLowerCase(java.util.Locale.ROOT),
                "items", map.placements().stream().map(p -> Json.object("id", p.id(), "model", p.model(),
                        "at", List.of(p.position().x(), p.position().y(), p.position().z()),
                        "yaw", p.yaw(), "scale", p.scale(), "clip", p.clip())).toList(),
                "selection", Json.object("model", s.model(), "sheet", s.sheet(), "layer", s.layer(), "clip", s.clip()),
                "sheets", selected == null ? List.of() : selected.sheets().stream().map(ProjectView::sheet).toList(),
                "clips", selected == null ? List.of() : List.copyOf(selected.clips().keySet()));
    }

    private static Map<String, Object> sheet(PaperSheet s) {
        return Json.object("name", s.name(), "at", List.of(s.position().x(), s.position().y(), s.position().z()),
                "rot", List.of(s.rotation().yaw(), s.rotation().pitch(), s.rotation().roll()),
                "frame", frame(s.frame()), "solid", s.solid(), "visible", s.visible(), "parent", s.parent(), "rim", Colors.format(s.rimColor()), "grain", s.grain(), "form", ModelCodec.encodeForm(s.form()),
                "paint", Json.object("left", s.paint().left(), "top", s.paint().top(), "density", s.paint().pixelsPerMeter(),
                        "width", s.paint().width(), "height", s.paint().height(), "paper", Colors.format(s.paint().paperColor())),
                "outline", s.outline().points().stream().flatMap(p -> List.of(p.x(), p.y()).stream()).toList(),
                "layers", s.paint().layers().stream().map(l -> Json.object("name", l.name(), "opacity", l.opacity(),
                        "visible", l.visible(), "glow", l.glow(), "blend", l.blend().name().toLowerCase(java.util.Locale.ROOT))).toList());
    }

    private static List<Double> frame(Affine f) {
        return Stream.of(f.u(), f.v(), f.n(), f.t()).flatMap(v -> Stream.of(v.x(), v.y(), v.z())).toList();
    }
}

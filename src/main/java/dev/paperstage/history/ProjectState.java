package dev.paperstage.history;

import dev.paperstage.animation.AnimationClip;
import dev.paperstage.animation.Channel;
import dev.paperstage.animation.Keyframe;
import dev.paperstage.animation.Track;
import dev.paperstage.engine.Workspace;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.LightSource;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.Form;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.model.Rotation;
import dev.paperstage.paint.BlendMode;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PaintLayer;
import dev.paperstage.scene.MapScene;
import dev.paperstage.scene.Placement;
import dev.paperstage.scene.Theme;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Ảnh chụp cấu trúc dự án, không kèm pixel. Các đối tượng được giữ theo tham chiếu,
 * giá trị của chúng được chép ra, nên so sánh bằng equals là biết có gì thay đổi.
 */
public record ProjectState(List<ModelState> models, List<MapState> maps, Map<String, String> documents, String lead) {
    public record LayerState(PaintLayer layer, double opacity, boolean visible, double glow, BlendMode blend) { }

    public record DocState(int paperColor, List<LayerState> layers) {
        static DocState of(PaintDocument doc) {
            return new DocState(doc.paperColor(), doc.layers().stream()
                    .map(l -> new LayerState(l, l.opacity(), l.visible(), l.glow(), l.blend())).toList());
        }

        void apply(PaintDocument doc) {
            for (LayerState s : layers) {
                s.layer.setOpacity(s.opacity);
                s.layer.setVisible(s.visible);
                s.layer.setGlow(s.glow);
                s.layer.setBlend(s.blend);
            }
            doc.restore(paperColor, layers.stream().map(LayerState::layer).toList());
        }
    }

    public record SheetState(PaperSheet sheet, Vec3 position, Rotation rotation, Polygon2 outline, PaintDocument paint,
                             DocState doc, int rim, double grain, Form form, boolean solid, boolean visible, String parent) {
        static SheetState of(PaperSheet s) {
            return new SheetState(s, s.position(), s.rotation(), s.outline(), s.paint(), DocState.of(s.paint()),
                    s.rimColor(), s.grain(), s.form(), s.solid(), s.visible(), s.parent());
        }

        PaperSheet apply() {
            sheet.setPosition(position);
            sheet.setRotation(rotation);
            if (sheet.outline() != outline) sheet.setOutline(outline);
            sheet.setPaint(paint);
            doc.apply(paint);
            sheet.setRimColor(rim);
            sheet.setGrain(grain);
            sheet.setForm(form);
            sheet.setSolid(solid);
            sheet.setVisible(visible);
            sheet.setParent(parent);
            return sheet;
        }
    }

    public record TrackState(String sheet, Channel channel, List<Keyframe> keys) { }

    public record ClipState(String name, double length, boolean loop, List<TrackState> tracks) {
        static ClipState of(AnimationClip c) {
            return new ClipState(c.name(), c.length(), c.loop(), c.tracks().stream()
                    .map(t -> new TrackState(t.sheet(), t.channel(), List.copyOf(t.keys()))).toList());
        }

        AnimationClip rebuild() {
            AnimationClip clip = new AnimationClip(name, length, loop);
            for (TrackState t : tracks) {
                Track track = clip.track(t.sheet, t.channel);
                t.keys.forEach(track::put);
            }
            return clip;
        }
    }

    public record ModelState(PaperModel model, List<SheetState> sheets, List<ClipState> clips, List<LightSource> lights) {
        static ModelState of(PaperModel m) {
            return new ModelState(m, m.sheets().stream().map(SheetState::of).toList(),
                    m.clips().values().stream().map(ClipState::of).toList(), List.copyOf(m.lights()));
        }

        /** Trả mô hình về đúng trạng thái đã chụp và đổi số phiên bản để cảnh được dựng lại. */
        public void apply() {
            model.restore(sheets.stream().map(SheetState::apply).toList(),
                    clips.stream().map(ClipState::rebuild).toList(), lights);
        }
    }

    public record MapState(MapScene map, Theme theme, Vec3 spawn, List<Placement> placements, dev.paperstage.scene.Backdrop backdrop) {
        static MapState of(MapScene m) { return new MapState(m, m.theme(), m.spawn(), List.copyOf(m.placements()), m.backdrop()); }

        public MapScene apply() {
            map.restore(theme, spawn, placements);
            map.setBackdrop(backdrop);
            return map;
        }
    }

    public static ProjectState capture(Workspace workspace) {
        return new ProjectState(workspace.library().all().stream().map(ModelState::of).toList(),
                workspace.maps().stream().map(MapState::of).toList(), workspace.documents().snapshot(), workspace.lead());
    }

    /** Mọi bức vẽ đang được dùng, mỗi bức một lần. */
    List<PaintDocument> paints() {
        List<PaintDocument> out = new ArrayList<>();
        models.forEach(m -> m.sheets.forEach(s -> out.add(s.paint)));
        return out.stream().distinct().toList();
    }
}

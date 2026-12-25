package dev.paperstage.server;

import dev.paperstage.engine.Engine;
import dev.paperstage.engine.ViewMode;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.LightSource;
import dev.paperstage.model.PaperModel;
import dev.paperstage.paint.Colors;
import dev.paperstage.scene.PlacedModel;
import dev.paperstage.scene.SceneRuntime;
import dev.paperstage.scene.Theme;
import dev.paperstage.spatial.ChunkGrid;
import dev.paperstage.storage.Json;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Đóng gói trạng thái mỗi nhịp thành JSON cho trình duyệt vẽ. */
final class FrameWriter {
    private FrameWriter() { }

    private static final double AHEAD = 14;
    /** Tầm (m) còn vẽ xe và người qua lại. */
    private static final double PASSERS = 24;

    /** Yêu cầu đổi cửa sổ xem do lệnh view.* đặt; null khi chưa có. */
    private static Object view(Engine.ViewRequest v) {
        if (v.number() == 0) return null;
        return Json.object("number", v.number(), "mode", v.mode(), "panel", v.panel(), "yaw", finite(v.yaw()),
                "pitch", finite(v.pitch()), "distance", finite(v.distance()), "shot", v.shot());
    }

    private static Double finite(double v) { return Double.isFinite(v) ? v : null; }

    static String write(Engine engine, HumanWriter human, HumanWriter partner, HumanWriter third, CrowdWriter crowd) {
        SceneRuntime scene = engine.activeScene();
        List<Object> chunks = new ArrayList<>();
        List<Object> actors = new ArrayList<>(), ahead = new ArrayList<>();
        // map lớn đặt "sight": ô trong tầm mới vẽ, vành ngoài thêm một quãng thì trình duyệt tải sẵn, xa nữa thì chỉ tính va chạm
        double sight = engine.mode() == ViewMode.PLAY && engine.workspace().map().backdrop().look().get("sight") instanceof Number n ? n.doubleValue() : 0;
        Vec3 here = engine.hero().body().position();
        var seen = sight > 0 ? new java.util.HashSet<Long>() : null;
        if (sight > 0) for (ChunkGrid.Cell<PlacedModel> cell : scene.grid().cells()) {
            double far = cell.distance(here);
            if (far > sight && far <= sight + AHEAD) ahead.add(List.of(cell.key(), SceneRuntime.revisionOf(cell)));
            if (far <= sight) seen.add(cell.key());
        }
        for (ChunkGrid.Cell<PlacedModel> cell : scene.grid().visible(engine.camera().frustum())) {
            if (seen != null && !seen.contains(cell.key())) continue;
            chunks.add(List.of(cell.key(), SceneRuntime.revisionOf(cell)));
            for (PlacedModel item : cell.items()) {
                if (item.animator() == null) continue;
                Vec3 shift = engine.mode() == ViewMode.WORKSHOP ? Vec3.ZERO : engine.room().shift(item.placement().id());
                if (shift == null) continue; // đang ở trên tay
                actors.add(actor(item.placement().id(), item.model(), item.animator().pose().solve(item.model(), engine.staged(item.placement().id(), item.frame().moved(shift)))));
            }
        }
        Vec3 hero = engine.hero().body().position();
        if (engine.mode() != ViewMode.WORKSHOP && engine.hero().actor() == null && engine.hero().animator() != null) {
            PaperModel model = engine.hero().animator().model();
            actors.add(actor("hero", model, engine.hero().animator().pose().solve(model, engine.hero().frame())));
        }
        for (var passer : engine.passers(PASSERS)) actors.add(actor(passer.id(), passer.model(), passer.frames()));
        Vec3 focus = engine.mode() == ViewMode.PLAY ? hero : engine.camera().eye().add(engine.camera().forward().scale(10));
        return Json.write(Json.object("tick", engine.tickCount(), "doc", engine.revision(), "scene", scene.id(), "theme", theme(scene.theme()),
                "atlas", engine.atlas().revision(), "pages", engine.atlas().pageCount(),
                "hero", List.of(hero.x(), hero.y(), hero.z()), "grounded", engine.hero().body().grounded(),
                "fade", engine.fadedSlots().stream().boxed().toList(), "chunks", chunks, "ahead", sight > 0 ? ahead : null, "actors", actors,
                "lights", scene.lightsNear(focus).stream().map(FrameWriter::light).toList(),
                "human", engine.mode() == ViewMode.WORKSHOP ? null : human.frame(),
                "partner", engine.mode() == ViewMode.WORKSHOP ? null : partner.frame(),
                "third", engine.mode() == ViewMode.WORKSHOP ? null : third.frame(),
                "crowd", engine.mode() == ViewMode.WORKSHOP ? null : crowd.frame(),
                "meet", engine.workspace().meet(), "marks", engine.marks(), "talk", engine.talk().frame(), "facing", engine.facing(), "tail", engine.cutscene() == null ? engine.tail().frame() : null, "chapter", engine.chapter(), "guide", engine.guideFrame(), "pressure", engine.pressure().frame(), "ending", engine.ending(), "aside", engine.cutscene() == null ? engine.echoes().frame() : null, "fog", engine.fogFrame(), "room", engine.mode() == ViewMode.WORKSHOP ? null : engine.room().frame(engine.hero()), "life", engine.mode() == ViewMode.WORKSHOP ? null : engine.life().frame(engine.room()), "stream", engine.mode() == ViewMode.WORKSHOP ? null : engine.stream().frame(engine.life().clock()), "story", engine.mode() == ViewMode.WORKSHOP ? null : engine.story().frame(), "cutscene", engine.cutscene() == null ? null : Json.object("name", engine.cutscene().name(),
                        "title", engine.cutscene().setting().title(), "time", engine.cutscene().time(), "fade", engine.cutscene().fade(), "voice", engine.cutscene().voice(), "wind", engine.cutscene().wind(), "mood", engine.cutscene().mood(), "impact", engine.cutscene().impact(), "plate", plate(engine), "choices", engine.cutscene().waiting() ? engine.cutscene().choices().stream().map(c -> Json.object("id", c.id(), "text", c.text())).toList() : List.of(), "playing", !engine.cutscene().choices().isEmpty(), "seconds", engine.cutscene().seconds(), "paused", engine.cutscene().paused()),
                "view", view(engine.viewRequest()),
                "viewer", Json.object("focus", engine.viewer().focusCm(), "plain", engine.viewer().plain(), "skull", engine.viewer().skull()),
                "style", engine.style(),
                "backdrop", engine.mode() == ViewMode.WORKSHOP ? null : backdrop(engine)));
    }

    private static Map<String, Object> plate(Engine engine) {
        var scene = engine.cutscene();
        double[] v = scene.plate();
        return scene.setting().plate().isEmpty() || v == null ? null
                : Json.object("image", scene.setting().plate(), "view", List.of(v[0], v[1], v[2], v[3]));
    }

    /** Phông vẽ tay, khung máy quay của map và của cắt cảnh. */
    private static Map<String, Object> backdrop(Engine engine) {
        var back = engine.workspace().map().backdrop();
        var scene = engine.cutscene();
        Map<String, Double> offsets = scene == null ? Map.of() : scene.offsets();
        List<Object> layers = back.layers().stream().<Object>map(l -> Json.object("id", l.id(), "image", l.image(),
                "at", List.of(l.at().x(), l.at().y() + offsets.getOrDefault(l.id(), 0.0), l.at().z()),
                "size", List.of(l.width(), l.height()), "flat", l.flat())).toList();
        double[] aim = scene == null ? null : scene.aim();
        double[] shot = scene == null ? null : scene.shot(), angle = scene == null ? null : scene.angle();
        return Json.object("layers", layers, "view", back.view(), "look", back.look(),
                "shot", shot == null ? null : List.of(shot[0], shot[1], shot[2]),
                "aim", aim == null ? null : List.of(aim[0], aim[1], aim[2]),
                "front", scene == null ? 0 : scene.front(),
                "frame", shot == null ? null : List.of(scene.frame()[0], scene.frame()[1]),
                "angle", angle == null ? null : List.of(angle[0], angle[1], angle[2]));
    }

    private static Map<String, Object> actor(String id, PaperModel model, Affine[] frames) {
        List<Double> m = new ArrayList<>(frames.length * 12);
        for (Affine f : frames) for (Vec3 v : List.of(f.u(), f.v(), f.n(), f.t())) {
            m.add(short4(v.x()));
            m.add(short4(v.y()));
            m.add(short4(v.z()));
        }
        return Json.object("id", id, "model", model.id(), "rev", model.revision(), "m", m);
    }

    private static double short4(double v) { return Math.round(v * 1e4) / 1e4; }

    private static List<Object> light(SceneRuntime.WorldLight light) {
        LightSource s = light.source();
        Vec3 p = light.position();
        return List.of(p.x(), p.y(), p.z(), Colors.red(s.color()) / 255.0, Colors.green(s.color()) / 255.0,
                Colors.blue(s.color()) / 255.0, s.radius() * light.scale(), s.power(), s.flicker());
    }

    private static Map<String, Object> theme(Theme t) {
        Vec3 d = t.lightDirection();
        return Json.object("name", t.name().toLowerCase(java.util.Locale.ROOT), "skyTop", t.skyTop(), "skyBottom", t.skyBottom(),
                "ambient", t.ambient(), "key", t.keyLight(), "fog", t.fog(), "ground", t.ground(),
                "density", t.fogDensity(), "light", List.of(d.x(), d.y(), d.z()));
    }
}

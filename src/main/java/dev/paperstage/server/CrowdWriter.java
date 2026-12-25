package dev.paperstage.server;

import dev.paperstage.actor.Actor;
import dev.paperstage.engine.Engine;
import dev.paperstage.scene.Crowd;
import dev.paperstage.scene.Hero;
import dev.paperstage.storage.Json;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Gói đám đông cho trình duyệt: danh sách hồ sơ nên tải sẵn, và tư thế của những người đang đứng quanh nhân vật. */
final class CrowdWriter {
    private final Engine engine;
    private final Map<String, HumanWriter> writers = new HashMap<>();

    CrowdWriter(Engine engine) { this.engine = engine; }

    Map<String, Object> frame() {
        Crowd crowd = engine.crowd();
        List<Object> here = new ArrayList<>();
        for (Crowd.Member m : crowd.members()) {
            Map<String, Object> one = new LinkedHashMap<>(writer(m.cast()).frame());
            one.put("cast", m.cast());
            one.put("caption", "");
            one.put("held", m.holds().isEmpty() ? null : m.holds());
            here.add(one);
        }
        return Json.object("want", crowd.offered().stream().map(id -> List.of(id, crowd.ready(id).number())).toList(), "here", here);
    }

    private HumanWriter writer(String id) {
        return writers.computeIfAbsent(id, key -> new HumanWriter(engine, () -> hero(key), () -> engine.crowd().ready(key).number()));
    }

    private Hero hero(String id) {
        for (Crowd.Member m : engine.crowd().members()) if (m.cast().equals(id)) return m.hero();
        Hero waiting = new Hero();
        waiting.setActor(actor(id));
        return waiting;
    }

    Actor actor(String id) {
        Crowd.Ready ready = engine.crowd().ready(id);
        if (ready == null) throw new IllegalArgumentException("Chưa dựng xong '" + id + "'");
        return ready.actor();
    }

    String sheet(String id) {
        actor(id);
        return writer(id).sheet();
    }
}

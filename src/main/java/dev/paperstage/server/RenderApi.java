package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;
import dev.paperstage.engine.Engine;
import dev.paperstage.engine.EngineLoop;
import dev.paperstage.engine.ViewMode;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec3;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.render.AtlasRegion;
import dev.paperstage.render.MeshBuffer;
import dev.paperstage.render.TextureAtlas;
import dev.paperstage.scene.Camera;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/** Các đường dẫn phục vụ việc vẽ: camera, lưới tam giác, texture và chọn vật bằng chuột. */
final class RenderApi {
    private static final double PICK_DISTANCE = 200;
    /** Số hàng pixel mỗi lần gửi. */
    private static final int STRIP = 32;

    private final Engine engine;
    private final EngineLoop loop;

    RenderApi(Engine engine, EngineLoop loop) {
        this.engine = engine;
        this.loop = loop;
    }

    /** Nhận camera và phím bấm của trình duyệt. */
    void view(HttpExchange x) throws Exception {
        JsonView json = JsonView.of(Json.parse(Http.text(x)));
        Camera camera = new Camera(json.vector("eye"), json.number("yaw", 0), json.number("pitch", 0.2),
                json.number("fov", 0.7), json.number("aspect", 1.6));
        ViewMode mode = ViewMode.valueOf(json.text("mode", "PLAY"));
        MoveInput input = new MoveInput(json.number("moveX", 0), json.number("moveY", 0),
                json.flag("run", false), json.flag("jump", false));
        loop.call(() -> {
            engine.look(camera, mode, input);
            if (json.has("cast")) engine.castSeen(json.list("cast").stream().map(String::valueOf).collect(java.util.stream.Collectors.toSet()));
            loop.inputReceived();
            return null;
        });
        Http.json(x, 200, "{}");
    }

    void pick(HttpExchange x) throws Exception {
        JsonView json = JsonView.of(Json.parse(Http.text(x)));
        String answer = loop.call(() -> {
            Ray ray = engine.camera().rayThrough(json.number("x", 0), json.number("y", 0));
            CollisionWorld.Hit hit = engine.activeScene().collision().raycast(ray, PICK_DISTANCE, c -> true);
            double down = -ray.direction().z();
            Object ground = down > 1e-6 ? vector(ray.at(ray.origin().z() / down)) : null;
            if (hit == null) return Json.write(Json.object("ground", ground));
            return Json.write(Json.object("ground", ground, "placement", hit.collider().placementId(),
                    "sheet", hit.collider().sheet().name(), "point", vector(hit.point())));
        });
        Http.json(x, 200, answer);
    }

    void chunk(HttpExchange x) throws Exception {
        Map<String, String> query = Http.query(x);
        long key = Long.parseLong(query.getOrDefault("key", "0"));
        byte[] mesh = loop.call(() -> {
            var scene = engine.activeScene();
            var cell = scene.id().equals(query.get("scene")) ? scene.grid().cell(key) : null;
            return cell == null ? new byte[0] : engine.mesher().cell(cell).toIndexedBytes();
        });
        Http.send(x, 200, "application/octet-stream", mesh);
    }

    void actor(HttpExchange x) throws Exception {
        String id = Http.query(x).getOrDefault("model", "");
        MeshBuffer buffer = new MeshBuffer();
        int[] counts = loop.call(() -> engine.mesher().actor(engine.workspace().library().get(id), buffer));
        x.getResponseHeaders().set("X-Counts", Arrays.stream(counts).mapToObj(String::valueOf).collect(Collectors.joining(",")));
        Http.send(x, 200, "application/octet-stream", buffer.toBytes());
    }

    void atlasChanges(HttpExchange x) throws Exception {
        int since = Integer.parseInt(Http.query(x).getOrDefault("since", "-1"));
        String json = loop.call(() -> {
            TextureAtlas atlas = engine.atlas();
            // Lần đầu thì gửi cả trang, nhanh hơn nhiều so với từng vùng nhỏ.
            List<AtlasRegion> areas = since >= 0 ? atlas.changesSince(since) : IntStream.range(0, atlas.pageCount())
                    .mapToObj(p -> new AtlasRegion(p, 0, 0, TextureAtlas.PAGE_SIZE, TextureAtlas.PAGE_SIZE)).toList();
            return Json.write(Json.object("revision", atlas.revision(), "pages", atlas.pageCount(), "areas",
                    areas.stream().map(a -> List.of(a.page(), a.x(), a.y(), a.width(), a.height())).toList()));
        });
        Http.json(x, 200, json);
    }

    void atlasRegion(HttpExchange x) throws Exception {
        Map<String, String> q = Http.query(x);
        int[] v = IntStream.of(0).boxed().flatMap(i -> List.of("page", "x", "y", "w", "h").stream())
                .mapToInt(k -> Integer.parseInt(q.getOrDefault(k, "0"))).toArray();
        int[] page = loop.call(() -> {
            int size = TextureAtlas.PAGE_SIZE;
            boolean valid = v[0] >= 0 && v[0] < engine.atlas().pageCount() && v[1] >= 0 && v[2] >= 0 && v[3] > 0 && v[4] > 0
                    && v[1] + v[3] <= size && v[2] + v[4] <= size;
            if (!valid) throw new IllegalArgumentException("Vùng texture không hợp lệ");
            return engine.atlas().page(v[0]);
        });
        if (Cached.overNetwork(x)) {
            Http.send(x, 200, "application/octet-stream", TextureAtlas.rgba(page, v[1], v[2], v[3], v[4]));
            return;
        }
        // cùng máy: gửi từng dải. Trình duyệt đọc dở rồi bỏ thì máy chủ chỉ giữ một dải chứ không giữ cả trang 16 MB
        x.getResponseHeaders().set("Content-Type", "application/octet-stream");
        x.getResponseHeaders().set("Cache-Control", "no-store");
        x.sendResponseHeaders(200, 4L * v[3] * v[4]);
        try (var out = x.getResponseBody()) {
            for (int y = 0; y < v[4]; y += STRIP) out.write(TextureAtlas.rgba(page, v[1], v[2] + y, v[3], Math.min(STRIP, v[4] - y)));
        }
    }

    private static List<Double> vector(Vec3 v) { return List.of(v.x(), v.y(), v.z()); }
}

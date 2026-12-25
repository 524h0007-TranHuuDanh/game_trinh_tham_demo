package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;
import dev.paperstage.actor.behavior.Behavior;
import dev.paperstage.actor.behavior.Catalog;
import dev.paperstage.actor.behavior.Expression;
import dev.paperstage.actor.behavior.Meaning;
import dev.paperstage.actor.behavior.Situation;
import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.pose.Anchor;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.command.CommandRegistry;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Keyframes;
import dev.paperstage.engine.EngineLoop;
import dev.paperstage.storage.Json;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** Phục vụ trình chỉnh sửa trên web và việc chụp hình: danh sách lệnh, các giá trị chọn được, ảnh gửi về. */
final class StudioApi {
    private static final long SHOT_TIMEOUT = 8000;

    private final Engine engine;
    private final EngineLoop loop;
    private final CommandRegistry commands;
    private String written = "";

    StudioApi(Engine engine, EngineLoop loop, CommandRegistry commands) {
        this.engine = engine;
        this.loop = loop;
        this.commands = commands;
    }

    void commands(HttpExchange x) throws Exception { Http.json(x, 200, Json.write(loop.call(commands::describe))); }

    /** Tên trường trong dữ liệu → những giá trị điền được, để giao diện gợi ý mà không phải chép sẵn. */
    void schema(HttpExchange x) throws Exception {
        Http.json(x, 200, loop.call(() -> {
            Catalog catalog = engine.catalog();
            List<String> parts = Arrays.stream(Part.values()).map(Enum::name).toList();
            List<String> anchors = Arrays.stream(Anchor.values()).map(Enum::name).toList();
            List<String> meanings = catalog.meanings().stream().map(Meaning::id).toList();
            List<String> situations = catalog.situations().stream().map(Situation::id).toList();
            List<String> acts = catalog.behaviors().stream().map(Behavior::id).toList();
            List<String> faces = catalog.behaviors().stream().filter(Expression.class::isInstance).map(Behavior::id).toList();
            Map<String, Object> options = Json.object("means", meanings, "never", meanings, "needs", situations,
                    "forbidden", situations, "uses", parts, "likes", parts, "locks", parts, "pose", List.copyOf(catalog.poses()),
                    "when", situations, "mode", List.of("pencil", "color"), "act", acts, "face", faces, "handRight", anchors, "handLeft", anchors);
            return Json.write(Json.object("options", options,
                    "channels", Arrays.stream(FaceChannel.values()).map(c -> c.key).toList(),
                    "muscles", Arrays.stream(FaceChannel.values()).map(c -> Json.object("key", c.key, "name", c.title, "low", c.low(),
                            "high", c.high(), "rest", c.rest(), "region", c.region().key())).toList(), "eases", Arrays.stream(Keyframes.Ease.values()).map(v -> v.name().toLowerCase(java.util.Locale.ROOT)).toList()));
        }));
    }

    /** Trình duyệt gửi ảnh PNG của khung cảnh; chỉ nhận đúng tên file mà lệnh view.shot vừa yêu cầu. */
    void shot(HttpExchange x) throws Exception {
        byte[] png = Http.body(x);
        String name = Http.query(x).getOrDefault("name", "");
        String wanted = loop.call(() -> engine.viewRequest().shot());
        if (name.isEmpty() || !name.equals(wanted)) throw new IllegalArgumentException("Không có yêu cầu chụp file này");
        Path file = engine.root().resolve(name).normalize();
        Files.createDirectories(file.getParent());
        Files.write(file, png);
        synchronized (this) {
            written = name;
            notifyAll();
        }
        Http.json(x, 200, "{\"ok\":true}");
    }

    synchronized void forget() { written = ""; }

    /** Đợi ảnh về. @return false nếu quá lâu, thường vì cửa sổ trình duyệt đang bị ẩn. */
    synchronized boolean await(String name) throws InterruptedException, IOException {
        long end = System.currentTimeMillis() + SHOT_TIMEOUT;
        while (!name.equals(written)) {
            long left = end - System.currentTimeMillis();
            if (left <= 0) return false;
            wait(left);
        }
        return true;
    }
}

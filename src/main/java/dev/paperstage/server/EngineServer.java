package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import dev.paperstage.command.CommandRegistry;
import dev.paperstage.command.CommandResult;
import dev.paperstage.engine.Engine;
import dev.paperstage.engine.EngineLoop;
import dev.paperstage.storage.HeadLibrary;
import dev.paperstage.storage.Json;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.zip.GZIPOutputStream;

/** Máy chủ HTTP mặc định chỉ mở trên localhost, nối trình duyệt và CLI với engine. */
public final class EngineServer {
    /** Người xem qua mạng ngoài nhận tối đa chừng này khung mỗi giây; trình duyệt tự nội suy nên vẫn mượt. */
    private static final long NETWORK_GAP_MS = 33;

    private final EngineLoop loop;
    private final Engine engine;
    private final CommandRegistry commands = new CommandRegistry();
    private final FrameBroadcaster frames;
    private final HttpServer server;
    private final StudioApi studio;
    private final WebFiles files = new WebFiles();

    public EngineServer(Engine engine, int port) throws IOException {
        // Tắt gom gói TCP, nếu không mỗi phản hồi nhỏ có thể trễ khoảng 40 ms.
        System.setProperty("sun.net.httpserver.nodelay", "true");
        this.engine = engine;
        HumanWriter human = new HumanWriter(engine, 0), partner = new HumanWriter(engine, 1), third = new HumanWriter(engine, 2);
        CrowdWriter crowd = new CrowdWriter(engine);
        this.frames = new FrameBroadcaster(human, partner, third, crowd);
        this.loop = new EngineLoop(engine, frames::publish);
        // -Dbind=0.0.0.0 chỉ dành cho container, nơi cổng được mở ra ngoài bởi Docker; Http.isLocal vẫn chặn trang lạ.
        server = HttpServer.create(new InetSocketAddress(InetAddress.getByName(System.getProperty("bind", "127.0.0.1")), port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        RenderApi render = new RenderApi(engine, loop);
        PaintApi paint = new PaintApi(engine, loop);
        StudioApi studio = this.studio = new StudioApi(engine, loop, commands);
        route("/api/commands", studio::commands);
        route("/api/schema", studio::schema);
        route("/api/shot", studio::shot);
        route("/", this::staticFile);
        route("/api/command", this::command);
        route("/api/stream", this::stream);
        route("/api/heard", this::heard);
        route("/api/project", x -> Http.json(x, 200, loop.call(() -> Json.write(ProjectView.of(engine)))));
        route("/api/view", render::view);
        route("/api/pick", render::pick);
        route("/api/chunk", render::chunk);
        route("/api/actor", render::actor);
        route("/api/atlas/changes", render::atlasChanges);
        route("/api/atlas/region", render::atlasRegion);
        route("/api/sprite/", this::sprite);
        route("/api/head/", this::head);
        route("/api/character", x -> Http.json(x, 200, loop.call(human::sheet)));
        route("/api/human/model", x -> Http.send(x, 200, "application/octet-stream", loop.call(human::model)));
        route("/api/partner/character", x -> Http.json(x, 200, loop.call(partner::sheet)));
        route("/api/partner/model", x -> Http.send(x, 200, "application/octet-stream", loop.call(partner::model)));
        route("/api/third/character", x -> Http.json(x, 200, loop.call(third::sheet)));
        route("/api/third/model", x -> Http.send(x, 200, "application/octet-stream", loop.call(third::model)));
        route("/api/crowd/", x -> {
            String[] path = x.getRequestURI().getPath().split("/"); // /api/crowd/<mã>/character|model
            if (path.length != 5) throw new IllegalArgumentException("Đường dẫn là /api/crowd/<mã>/character hoặc model");
            if (path[4].equals("character")) Http.json(x, 200, loop.call(() -> crowd.sheet(path[3])));
            else Http.send(x, 200, "application/octet-stream", HumanWriter.model(loop.call(() -> crowd.actor(path[3])))); // gói ngoài luồng engine: cả phố không khựng theo
        });
        route("/api/case", x -> Http.json(x, 200, loop.call(() -> Json.write(engine.casefile().describe()))));
        route("/api/city", x -> Http.json(x, 200, loop.call(() -> Json.write(engine.cityFrame()))));
        route("/api/paint/stroke", paint::stroke);
        route("/api/paint/image", paint::image);
        route("/api/paint/import", paint::importImage);
    }

    public void start() {
        loop.start();
        server.start();
    }

    private void command(HttpExchange x) throws Exception {
        String line = Http.text(x);
        String query = x.getRequestURI().getQuery();
        String group = query != null && query.startsWith("group=") ? query.substring(6) : "";
        boolean shooting = line.strip().startsWith("view.shot ");
        if (shooting) studio.forget();
        CommandResult result = loop.call(() -> {
            CommandResult r = commands.execute(engine, line, group);
            engine.refresh();
            return r;
        });
        if (shooting && result.ok()) {
            String name = loop.call(() -> engine.viewRequest().shot());
            result = studio.await(name) ? new CommandResult(true, "Đã chụp " + engine.root().resolve(name))
                    : new CommandResult(false, "Trình duyệt không gửi ảnh về; cửa sổ engine có đang bị ẩn không?");
        }
        Http.json(x, 200, Json.write(Json.object("ok", result.ok(), "message", result.message())));
    }

    /** Luồng sự kiện một chiều (Server-Sent Events) đẩy trạng thái mỗi nhịp. */
    private void stream(HttpExchange x) throws Exception {
        x.getResponseHeaders().set("Content-Type", "text/event-stream");
        x.getResponseHeaders().set("Cache-Control", "no-store");
        boolean far = Cached.overNetwork(x);
        if (far) x.getResponseHeaders().set("Content-Encoding", "gzip");
        x.sendResponseHeaders(200, 0);
        String id = String.valueOf(x.getRequestURI().getQuery());
        Pace pace = Pace.open(far ? id : "");
        frames.join();
        try (OutputStream out = far ? new GZIPOutputStream(x.getResponseBody(), 4096, true) : x.getResponseBody()) {
            FrameBroadcaster.Frame frame = new FrameBroadcaster.Frame("", -1);
            while (true) {
                long number = far ? pace.next() : 0; // chờ lượt trước rồi mới lấy khung, để khung luôn là mới nhất
                do frame = frames.after(frame.number()); while (frame.json().isEmpty());
                out.write(((far ? "id: " + number + "\n" : "") + "data: " + frame.json() + "\n\n").getBytes(StandardCharsets.UTF_8));
                out.flush();
                if (far) Thread.sleep(NETWORK_GAP_MS - 4);
            }
        } catch (IOException closedByBrowser) {
            // Người dùng đóng tab, không phải lỗi.
        } finally {
            frames.leave();
            pace.close(id);
        }
    }

    /** Trình duyệt ở xa báo đã nhận tới khung nào: thân là "mã luồng số thứ tự". */
    private void heard(HttpExchange x) throws IOException {
        String[] parts = Http.text(x).strip().split(" ");
        if (parts.length != 2) throw new IllegalArgumentException("Cần mã luồng và số khung");
        Pace.heard(parts[0], Long.parseLong(parts[1]));
        Http.json(x, 200, "{\"ok\":true}");
    }

    /** Ảnh nhân vật 2D trong data/sprites. */
    private void sprite(HttpExchange x) throws IOException {
        java.nio.file.Path base = engine.root().resolve("data/sprites");
        java.nio.file.Path file = base.resolve(x.getRequestURI().getPath().substring("/api/sprite/".length())).normalize();
        String type = file.toString().endsWith(".png") ? "image/png" : file.toString().endsWith(".webp") ? "image/webp" : null;
        if ("POST".equals(x.getRequestMethod()) && file.startsWith(base) && file.toString().endsWith(".png")) { // lưu tấm UV vẽ bù
            java.nio.file.Files.createDirectories(file.getParent());
            java.nio.file.Files.write(file, x.getRequestBody().readAllBytes());
            Http.send(x, 200, "text/plain; charset=utf-8", ("Đã lưu " + file).getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (!file.startsWith(base) || type == null || !java.nio.file.Files.isRegularFile(file)) {
            Http.send(x, 404, "text/plain; charset=utf-8", "Không có ảnh này".getBytes(StandardCharsets.UTF_8));
        } else {
            Http.send(x, 200, type, java.nio.file.Files.readAllBytes(file));
        }
    }

    /** Lưới đầu gốc trong data/heads: GET để đọc, POST để nạp. */
    private void head(HttpExchange x) throws IOException {
        HeadLibrary heads = new HeadLibrary(engine.root());
        String name = x.getRequestURI().getPath().substring("/api/head/".length());
        byte[] obj = null;
        if ("POST".equals(x.getRequestMethod())) heads.write(name, x.getRequestBody().readAllBytes());
        else obj = heads.read(name);
        boolean saved = "POST".equals(x.getRequestMethod());
        Http.send(x, saved || obj != null ? 200 : 404, "text/plain; charset=utf-8",
                obj != null ? obj : (saved ? "Đã nạp " + name : "Không có lưới đầu này").getBytes(StandardCharsets.UTF_8));
    }

    private void staticFile(HttpExchange x) throws IOException {
        String path = x.getRequestURI().getPath();
        if (path.equals("/")) path = "/index.html";
        byte[] body = files.read(path);
        if (body == null) Http.send(x, 404, "text/plain; charset=utf-8", "Không có trang này".getBytes(StandardCharsets.UTF_8));
        else Http.send(x, 200, WebFiles.type(path), body);
    }

    /** Xử lý yêu cầu; được phép ném mọi ngoại lệ, lỗi sẽ thành câu trả lời JSON. */
    @FunctionalInterface
    interface Handler {
        void handle(HttpExchange exchange) throws Exception;
    }

    private void route(String path, Handler handler) {
        server.createContext(path, x -> {
            if (!Http.isLocal(x)) {
                Http.json(x, 403, "{\"ok\":false,\"message\":\"Chỉ nhận kết nối từ máy này\"}");
                return;
            }
            try {
                handler.handle(x);
            } catch (IllegalArgumentException e) {
                Http.json(x, 400, Json.write(Json.object("ok", false, "message", e.getMessage())));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } catch (IOException e) {
                x.close();
            } catch (Exception e) {
                e.printStackTrace();
                Http.json(x, 500, Json.write(Json.object("ok", false, "message", String.valueOf(e.getMessage()))));
            }
        });
    }
}

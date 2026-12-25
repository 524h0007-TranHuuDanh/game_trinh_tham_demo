package dev.paperstage;

import dev.paperstage.engine.Engine;
import dev.paperstage.server.EngineServer;
import dev.paperstage.storage.ProjectStore;

import java.nio.file.Path;

/** Điểm khởi động: đọc dự án rồi mở máy chủ trên localhost. */
public final class App {
    private App() { }

    public static void main(String[] args) throws Exception {
        int port = Integer.getInteger("port", 8090);
        Path root = Path.of(System.getProperty("project", ".")).toAbsolutePath().normalize();
        Engine engine = new Engine(root, new ProjectStore(root.resolve("data")));
        engine.load();
        new EngineServer(engine, port).start();
        System.out.println("PaperStage: http://localhost:" + port);
    }
}

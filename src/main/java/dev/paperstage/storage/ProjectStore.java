package dev.paperstage.storage;

import java.util.concurrent.Future;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutionException;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.paint.Bitmap;
import dev.paperstage.scene.Backdrop;
import dev.paperstage.scene.MapScene;
import dev.paperstage.scene.Placement;
import dev.paperstage.scene.Theme;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;

/** Lưu dự án xuống đĩa: data/models, data/paint và data/maps. */
public final class ProjectStore {
    private static final int READERS = 12;

    private final Path models;
    private final Path paint;
    private final Path maps;
    private final Path settings;
    private final DocumentStore documents;

    public ProjectStore(Path root) {
        models = root.resolve("models");
        paint = root.resolve("paint");
        maps = root.resolve("maps");
        settings = root.resolve("project.json");
        documents = new DocumentStore(root);
    }

    public DocumentStore documents() { return documents; }

    /** Nhớ map đang mở và diễn viên đóng vai người chơi cho lần khởi động sau. */
    public void saveSettings(String map, String lead, String partner, String meet) throws IOException {
        writeText(settings, Json.write(Json.object("map", map, "lead", lead, "partner", partner, "meet", meet)));
    }

    public String setting(String key, String fallback) throws IOException {
        return Files.exists(settings) ? JsonView.of(Json.parse(Files.readString(settings))).text(key, fallback) : fallback;
    }

    // bản lưu game; máy chủ thử đặt -Dpaperstage.save=... để không đè lên bản đang chơi
    private Path game(String name) { return settings.resolveSibling(System.getProperty("paperstage.save", "save")).resolve(name + ".json"); }

    public void saveGame(String name, Object state) throws IOException { writeText(game(name), Json.pretty(state)); }

    /** null: chưa lưu lần nào. */
    public JsonView loadGame(String name) throws IOException {
        return Files.exists(game(name)) ? JsonView.of(Json.parse(Files.readString(game(name)))) : null;
    }

    public void deleteGame(String name) throws IOException { Files.deleteIfExists(game(name)); }

    public void saveModel(PaperModel model) throws IOException {
        Path folder = Files.createDirectories(paint.resolve(model.id()));
        List<String> written = new ArrayList<>();
        Object json = ModelCodec.encode(model, new FolderImages(folder, written));
        writeText(models.resolve(model.id() + ".json"), Json.write(json));
        for (Path file : list(folder, ".png")) {
            if (!written.contains(file.getFileName().toString())) Files.delete(file);
        }
    }

    public void deleteModel(String id) throws IOException {
        Files.deleteIfExists(models.resolve(id + ".json"));
        Path folder = paint.resolve(id);
        for (Path file : list(folder, ".png")) Files.delete(file);
        Files.deleteIfExists(folder);
    }

    public void loadModels(ModelLibrary library) throws IOException {
        // gần chín ngàn file nhỏ: thư mục nằm qua Docker thì mở từng file rất lâu, nên đọc nhiều mô hình một lúc
        try (var readers = Executors.newFixedThreadPool(READERS)) {
            List<Future<PaperModel>> coming = new ArrayList<>();
            for (Path file : list(models, ".json")) coming.add(readers.submit(() -> readModel(file)));
            for (Future<PaperModel> model : coming) library.add(model.get());
        } catch (ExecutionException e) {
            throw e.getCause() instanceof IOException io ? io : new IOException("Mô hình hỏng: " + e.getCause().getMessage(), e.getCause());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Đang nạp mô hình thì bị ngắt", e);
        }
    }

    private PaperModel readModel(Path file) throws IOException {
        JsonView json = JsonView.of(Json.parse(Files.readString(file)));
        Path folder = paint.resolve(ModelLibrary.checkId(json.text("id", "")));
        return ModelCodec.decode(json, new FolderImages(folder, new ArrayList<>()));
    }

    public void saveMap(MapScene map) throws IOException {
        List<Object> items = new ArrayList<>();
        for (Placement p : map.placements()) {
            items.add(Json.object("id", p.id(), "model", p.model(), "position", vector(p.position()),
                    "yaw", p.yaw(), "scale", p.scale(), "clip", p.clip(), "phase", p.phase()));
        }
        Backdrop back = map.backdrop();
        List<Object> layers = new ArrayList<>();
        for (Backdrop.Layer l : back.layers()) {
            layers.add(Json.object("id", l.id(), "image", l.image(), "at", vector(l.at()), "size", List.of(l.width(), l.height()), "flat", l.flat()));
        }
        writeText(maps.resolve(map.id() + ".json"), Json.write(Json.object("id", map.id(), "theme", map.theme().name(),
                "spawn", vector(map.spawn()), "placements", items, "layers", layers, "view", back.view(), "bounds", back.bounds(), "look", back.look())));
    }

    public void deleteMap(String id) throws IOException { Files.deleteIfExists(maps.resolve(id + ".json")); }

    public List<MapScene> loadMaps() throws IOException {
        List<MapScene> out = new ArrayList<>();
        for (Path file : list(maps, ".json")) {
            JsonView json = JsonView.of(Json.parse(Files.readString(file)));
            MapScene map = new MapScene(ModelLibrary.checkId(json.text("id", "")));
            map.setTheme(Theme.parse(json.text("theme", "dusk")));
            map.setSpawn(json.vector("spawn"));
            for (JsonView p : json.children("placements")) {
                map.put(new Placement(p.text("id", ""), p.text("model", ""), p.vector("position"),
                        p.number("yaw", 0), p.number("scale", 1), p.text("clip", ""), p.number("phase", 0)));
            }
            List<Backdrop.Layer> layers = new ArrayList<>();
            for (JsonView l : json.children("layers")) {
                double[] size = l.numbers("size");
                layers.add(new Backdrop.Layer(l.text("id", ""), l.text("image", ""), l.vector("at"), size[0], size[1], l.flag("flat", false)));
            }
            map.setBackdrop(new Backdrop(List.copyOf(layers), numbers(json, "view"), numbers(json, "bounds"),
                    look(json)));
            out.add(map);
        }
        return out;
    }

    private static Map<String, Object> look(JsonView json) {
        Map<String, Object> out = new TreeMap<>();
        if (json.has("look")) json.child("look").map().forEach((key, value) -> out.put(String.valueOf(key), value));
        return Map.copyOf(out);
    }

    private static List<Double> numbers(JsonView json, String key) {
        return json.has(key) ? java.util.Arrays.stream(json.numbers(key)).boxed().toList() : List.of();
    }

    private static List<Double> vector(Vec3 v) { return List.of(v.x(), v.y(), v.z()); }

    private static List<Path> list(Path folder, String suffix) throws IOException {
        if (!Files.isDirectory(folder)) return List.of();
        try (Stream<Path> files = Files.list(folder)) {
            return files.filter(f -> f.toString().endsWith(suffix)).sorted().toList();
        }
    }

    /** Ghi ra file tạm rồi đổi tên, để mất điện giữa chừng không làm hỏng file cũ. */
    private static void writeText(Path file, String text) throws IOException {
        Files.createDirectories(file.getParent());
        Path temp = file.resolveSibling(file.getFileName() + ".tmp");
        Files.writeString(temp, text);
        Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
    }

    /** Cất ảnh PNG trong một thư mục và nhớ những file đã ghi. */
    private record FolderImages(Path folder, List<String> written) implements ModelCodec.ImageStore {
        @Override
        public void write(String name, Bitmap image) throws IOException {
            BufferedImage out = new BufferedImage(image.width, image.height, BufferedImage.TYPE_INT_ARGB);
            out.setRGB(0, 0, image.width, image.height, image.pixels, 0, image.width);
            ImageIO.write(out, "png", folder.resolve(name).toFile());
            written.add(name);
        }

        @Override
        public Bitmap read(String name) throws IOException {
            BufferedImage in = ImageIO.read(folder.resolve(Path.of(name).getFileName()).toFile());
            return new Bitmap(in.getWidth(), in.getHeight(),
                    in.getRGB(0, 0, in.getWidth(), in.getHeight(), null, 0, in.getWidth()));
        }
    }
}

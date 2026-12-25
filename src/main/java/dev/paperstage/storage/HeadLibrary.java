package dev.paperstage.storage;

import dev.paperstage.actor.mesh.Mesh;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Các lưới đầu gốc (OBJ) trong data/heads. Hồ sơ nhân vật chọn một lưới bằng headMesh.skull.model rồi nắn theo mốc. */
public final class HeadLibrary {
    private static final Map<String, Mesh> PARSED = new ConcurrentHashMap<>();

    private final Path folder;

    public HeadLibrary(Path root) { folder = root.resolve("data/heads"); }

    public List<String> names() throws IOException {
        if (!Files.isDirectory(folder)) return List.of();
        try (var files = Files.list(folder)) {
            return files.map(f -> f.getFileName().toString()).filter(n -> n.endsWith(".obj")).sorted().toList();
        }
    }

    /** Nội dung OBJ, hoặc null nếu không có. */
    public byte[] read(String name) throws IOException {
        Path file = file(name);
        return Files.isRegularFile(file) ? Files.readAllBytes(file) : null;
    }

    public void write(String name, byte[] obj) throws IOException {
        Path file = file(name);
        String text = "\n" + new String(obj, StandardCharsets.UTF_8);
        if (!text.contains("\nv ") || !text.contains("\nf ")) throw new IllegalArgumentException("File không phải lưới OBJ (thiếu đỉnh hoặc mặt)");
        Files.createDirectories(folder);
        Files.write(file, obj);
    }

    /** Lưới tam giác đọc từ OBJ (chưa có pháp tuyến); giữ lại trong bộ nhớ tới khi file đổi. Người gọi không được sửa mảng. */
    public Mesh mesh(String name) {
        try {
            Path file = file(name);
            if (!Files.isRegularFile(file)) throw new IllegalArgumentException("Không có lưới " + name + " trong data/heads");
            String key = file.toAbsolutePath() + "@" + Files.getLastModifiedTime(file).toMillis();
            Mesh known = PARSED.get(key);
            if (known == null) PARSED.put(key, known = parse(Files.readString(file)));
            return known;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static Mesh parse(String text) {
        List<Float> points = new ArrayList<>();
        List<Integer> triangles = new ArrayList<>();
        for (String line : text.split("\r?\n")) {
            String[] part = line.trim().split("\\s+");
            if (part[0].equals("v")) for (int i = 1; i <= 3; i++) points.add(Float.parseFloat(part[i]));
            else if (part[0].equals("f")) for (int i = 3; i < part.length; i++) for (int c : new int[]{1, i - 1, i}) triangles.add(Integer.parseInt(part[c].split("/")[0]) - 1);
        }
        float[] positions = new float[points.size()];
        for (int i = 0; i < positions.length; i++) positions[i] = points.get(i);
        return new Mesh(positions, new float[positions.length], triangles.stream().mapToInt(Integer::intValue).toArray());
    }

    private Path file(String name) {
        if (!name.matches("[\\w-]+\\.obj")) throw new IllegalArgumentException("Tên lưới đầu chỉ gồm chữ không dấu, số, gạch và đuôi .obj");
        return folder.resolve(name);
    }
}

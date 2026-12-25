package dev.paperstage.storage;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;

/**
 * Dữ liệu của diễn viên (data/behavior, data/characters) nằm trong bộ nhớ dưới dạng văn bản JSON.
 * Sửa qua lệnh, chụp lại để hoàn tác bằng cách chép bảng tên → văn bản, và chỉ ghi file khi lưu.
 */
public final class DocumentStore {
    public static final String BEHAVIOR = "behavior/";
    public static final String CHARACTERS = "characters/";
    /** Cách vẽ: nét chì hay màu, và mọi con số của nét chì. */
    public static final String STYLE = "style/";
    public static final String CUTSCENE = "cutscene/";
    /** Bộ dùng chung: các mảnh dựng map. */
    public static final String KIT = "kit/";
    /** Đồ vật tương tác của một map: room/<tên map>. */
    public static final String ROOM = "room/";
    public static final String LIFE = "life/";
    public static final String GAMES = "games/";
    public static final String STREAM = "stream/";
    public static final String HOUSE = "house/";
    public static final String STORY = "story/";
    public static final String CITY = "city/";
    public static final String TALK = "talk/";
    public static final String CASE = "case/";
    /** Bám theo người khác, và những người đi cùng: tail/<tên>. */
    public static final String TAIL = "tail/";

    private final Path root;
    private final Map<String, String> texts = new TreeMap<>();
    private final Map<String, String> onDisk = new HashMap<>();
    private final Map<String, JsonView> views = new HashMap<>();
    private long version, viewed = -1;

    public DocumentStore(Path root) { this.root = root; }

    public void load() throws IOException {
        texts.clear();
        onDisk.clear();
        for (String folder : List.of(BEHAVIOR, CHARACTERS, STYLE, CUTSCENE, KIT, ROOM, LIFE, GAMES, STREAM, HOUSE, STORY, CITY, TALK, CASE, TAIL)) {
            Path dir = root.resolve(folder);
            if (!Files.isDirectory(dir)) continue;
            try (Stream<Path> files = Files.list(dir)) {
                for (Path file : files.filter(f -> f.toString().endsWith(".json")).toList()) {
                    String name = file.getFileName().toString();
                    texts.put(folder + name.substring(0, name.length() - 5), Files.readString(file));
                }
            }
        }
        onDisk.putAll(texts);
        version++;
    }

    /** Ghi những tài liệu đã đổi, xóa file của tài liệu đã bỏ. Trả về số file bị động tới. */
    public int save() throws IOException {
        int changed = 0;
        for (Map.Entry<String, String> e : texts.entrySet()) {
            if (e.getValue().equals(onDisk.get(e.getKey()))) continue;
            Path file = file(e.getKey());
            Files.createDirectories(file.getParent());
            Path temp = file.resolveSibling(file.getFileName() + ".tmp");
            Files.writeString(temp, e.getValue());
            Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
            changed++;
        }
        for (String name : onDisk.keySet()) {
            if (texts.containsKey(name)) continue;
            Files.deleteIfExists(file(name));
            changed++;
        }
        onDisk.clear();
        onDisk.putAll(texts);
        return changed;
    }

    private Path file(String name) { return root.resolve(name + ".json"); }

    /** Đổi mỗi khi nội dung đổi, để engine biết lúc cần dựng lại diễn viên. */
    public long version() { return version; }

    /** Có tài liệu tên đầy đủ này không; hỏi mỗi nhịp nên không dựng cả danh sách tên như names(). */
    public boolean has(String name) { return texts.containsKey(name); }

    public List<String> names() { return new ArrayList<>(texts.keySet()); }

    /** Cho phép gõ tắt: actions thay cho behavior/actions, nurse thay cho characters/nurse. */
    public String resolve(String name) {
        for (String full : List.of(name, BEHAVIOR + name, CHARACTERS + name, STYLE + name, CUTSCENE + name, KIT + name, ROOM + name, LIFE + name, GAMES + name, STREAM + name, HOUSE + name, STORY + name, CITY + name, TALK + name, CASE + name, TAIL + name)) {
            if (texts.containsKey(full)) return full;
        }
        throw new IllegalArgumentException("Không có tài liệu '" + name + "', gõ data.list để xem");
    }

    /** Nội dung đầy đủ: hồ sơ nhân vật có gốc thì đã trộn với gốc. */
    public String text(String name) { return Inheritance.text(texts, resolve(name)); }

    /** Chỉ phần tài liệu tự khai, chưa trộn với gốc. */
    public Object own(String name) { return Json.parse(texts.get(resolve(name))); }

    /** Một bản đọc mới, sửa thoải mái không ảnh hưởng kho. */
    public Object tree(String name) { return Json.parse(text(name)); }

    /** Bản chỉ đọc, giữ lại tới khi có tài liệu đổi: nhiều chỗ hỏi mỗi nhịp, phân tích lại từ đầu là phí. */
    public JsonView view(String name) {
        if (viewed != version) {
            views.clear();
            viewed = version;
        }
        return views.computeIfAbsent(resolve(name), full -> JsonView.of(tree(full)));
    }

    /** tree là nội dung đầy đủ; hồ sơ có gốc thì chỉ chỗ khác gốc được lưu. */
    public void put(String name, Object tree) { putOwn(name, Inheritance.own(texts, name, tree)); }

    /** Lưu nguyên phần tự khai, không so với gốc. */
    public void putOwn(String name, Object tree) {
        if (!name.matches("(behavior|characters|style|cutscene|kit|room)/[a-zA-Z0-9_\\-]+")) {
            throw new IllegalArgumentException("Tên tài liệu phải là behavior/<tên>, characters/<tên>, style/<tên>, cutscene/<tên> hoặc kit/<tên>, chữ không dấu");
        }
        texts.put(name, Json.pretty(tree));
        version++;
    }

    public void remove(String name) {
        texts.remove(resolve(name));
        version++;
    }

    public Map<String, String> snapshot() { return Map.copyOf(texts); }

    public void restore(Map<String, String> snapshot) {
        if (snapshot.equals(texts)) return;
        texts.clear();
        texts.putAll(snapshot);
        version++;
    }
}

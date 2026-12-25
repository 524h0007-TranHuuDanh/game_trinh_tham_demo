package dev.paperstage.command;

import dev.paperstage.actor.ShapeFit;
import dev.paperstage.actor.Shaper;
import dev.paperstage.engine.Engine;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.Inheritance;
import dev.paperstage.storage.JsonPath;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Xem và sửa mọi dữ liệu diễn viên: hành động, biểu cảm, tư thế, sự kiện, từ vựng, hồ sơ nhân vật.
 * Mọi thay đổi được dựng thử ngay, hoàn tác được, và chỉ ghi ra file khi gõ save.
 */
final class DataCommands implements CommandGroup {
    @Override
    public String title() { return "Dữ liệu diễn viên"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("data.list", "data.list [tài liệu] [đường.dẫn]", "Liệt kê tài liệu, hoặc các mục con ở một đường dẫn",
                        (e, a) -> list(e.workspace().documents(), a.optional(0, ""), a.optional(1, ""))),
                new Command("data.get", "data.get <tài liệu> [đường.dẫn]", "In giá trị dạng JSON", (e, a) -> {
                    DocumentStore docs = e.workspace().documents();
                    return Json.pretty(JsonPath.get(docs.tree(a.required(0, "tên tài liệu")),
                            JsonPath.split(a.optional(1, "")))).strip();
                }),
                new Command("data.set", "data.set <tài liệu> <đường.dẫn> <json>", "Gán giá trị; chữ không phải JSON thì coi là chuỗi",
                        (e, a) -> {
                            String path = a.required(1, "đường dẫn");
                            Object value = value(a.rest(2));
                            edit(e, a.required(0, "tên tài liệu"), tree -> JsonPath.set(tree, JsonPath.split(path), value));
                            return "Đã đặt " + path;
                        }),
                new Command("data.delete", "data.delete <tài liệu> <đường.dẫn>", "Bỏ một mục", (e, a) -> {
                    String path = a.required(1, "đường dẫn");
                    edit(e, a.required(0, "tên tài liệu"), tree -> JsonPath.remove(tree, JsonPath.split(path)));
                    return "Đã bỏ " + path;
                }),
                new Command("data.own", "data.own <tài liệu>", "In phần tài liệu tự khai, chưa trộn với hồ sơ gốc",
                        (e, a) -> Json.pretty(e.workspace().documents().own(a.required(0, "tên tài liệu"))).strip()),
                new Command("data.reset", "data.reset <tài liệu> <đường.dẫn>", "Bỏ phần nhân vật tự khai ở một mục để lấy lại của hồ sơ gốc", (e, a) -> {
                    DocumentStore docs = e.workspace().documents();
                    String full = docs.resolve(a.required(0, "tên tài liệu")), path = a.required(1, "đường dẫn");
                    Object tree = docs.own(full);
                    if (!JsonView.of(tree).has(Inheritance.BASE)) throw new IllegalArgumentException(full + " không kế thừa hồ sơ nào");
                    if (List.of("id", "name", Inheritance.BASE).contains(path)) throw new IllegalArgumentException("Mục " + path + " luôn là của riêng nhân vật");
                    JsonPath.remove(tree, JsonPath.split(path));
                    e.editDocuments(() -> docs.putOwn(full, tree));
                    return "Đã lấy lại " + path + " của gốc";
                }),
                new Command("data.copy", "data.copy <tài liệu> <đường.dẫn> <đường.dẫn mới>", "Nhân đôi một mục để sửa thành mục mới",
                        (e, a) -> {
                            String from = a.required(1, "đường dẫn"), to = a.required(2, "đường dẫn mới");
                            edit(e, a.required(0, "tên tài liệu"), tree -> {
                                Object value = Json.parse(Json.write(JsonPath.get(tree, JsonPath.split(from))));
                                JsonPath.set(tree, JsonPath.split(to), value);
                            });
                            return "Đã chép " + from + " thành " + to;
                        }),
                new Command("data.write", "data.write <tài liệu> <json>", "Ghi cả tài liệu (tạo mới nếu chưa có)", (e, a) -> {
                    String name = a.required(0, "tên tài liệu");
                    Object tree = Json.parse(a.rest(1));
                    DocumentStore docs = e.workspace().documents();
                    String full = name.contains("/") ? name : docs.resolve(name);
                    if (docs.names().contains(full)) keepKinds(docs.tree(full), tree, "");
                    e.editDocuments(() -> docs.put(full, tree));
                    return "Đã ghi " + full;
                }),
                new Command("character.list", "character.list", "Liệt kê nhân vật, dấu * là vai người chơi", (e, a) -> {
                    List<String> out = new ArrayList<>();
                    for (String name : e.workspace().documents().names()) {
                        if (!name.startsWith(DocumentStore.CHARACTERS)) continue;
                        String id = name.substring(DocumentStore.CHARACTERS.length());
                        out.add((id.equals(e.lead()) ? "* " : "  ") + id + "  "
                                + e.workspace().documents().view(name).text("name", ""));
                    }
                    return String.join("\n", out);
                }),
                new Command("character.new", "character.new <mã> base=mannequin name=\"Tên\"", "Tạo nhân vật kế thừa một hồ sơ gốc (base=, mặc định mannequin), hoặc chép đứt một nhân vật (from=)",
                        (e, a) -> {
                            String id = a.required(0, "mã nhân vật");
                            DocumentStore docs = e.workspace().documents();
                            if (docs.names().contains(DocumentStore.CHARACTERS + id)) {
                                throw new IllegalArgumentException("Đã có nhân vật '" + id + "'");
                            }
                            if (a.text("from", "").isEmpty()) {
                                Map<String, Object> child = new LinkedHashMap<>();
                                child.put(Inheritance.BASE, a.text("base", "mannequin"));
                                child.put("id", id);
                                child.put("name", a.text("name", id));
                                e.editDocuments(() -> docs.putOwn(DocumentStore.CHARACTERS + id, child));
                                return "Đã tạo " + id + " kế thừa " + child.get(Inheritance.BASE) + ". Gõ hero.character " + id + " để xem";
                            }
                            @SuppressWarnings("unchecked")
                            Map<String, Object> sheet = (Map<String, Object>) docs.tree(DocumentStore.CHARACTERS + a.text("from", "nurse"));
                            sheet.put("id", id);
                            sheet.put("name", a.text("name", id));
                            e.editDocuments(() -> docs.put(DocumentStore.CHARACTERS + id, sheet));
                            return "Đã tạo " + id + ". Gõ hero.character " + id + " để đóng vai";
                        }),
                new Command("character.base", "character.base <mã> [mã gốc|none]", "Xem hoặc đổi hồ sơ gốc; hình dáng giữ nguyên, chỉ chỗ khác gốc được lưu", (e, a) -> {
                    String id = a.required(0, "mã nhân vật"), base = a.optional(1, "");
                    if (base.isEmpty()) return e.workspace().documents().view(DocumentStore.CHARACTERS + id).text(Inheritance.BASE, "none");
                    edit(e, DocumentStore.CHARACTERS + id, tree -> {
                        if (!base.equals("none")) JsonPath.set(tree, List.of(Inheritance.BASE), base);
                        else if (JsonView.of(tree).has(Inheritance.BASE)) JsonPath.remove(tree, List.of(Inheritance.BASE));
                    });
                    return base.equals("none") ? id + " không còn kế thừa" : id + " kế thừa " + base;
                }),
                new Command("character.borrow", "character.borrow <nhân vật> <mẫu> <head|clothes|all>", "Mượn đầu (tranh, tóc, màu da) hoặc quần áo của nhân vật khác, dáng người giữ nguyên", (e, a) -> {
                    String part = a.optional(2, "all"), from = DocumentStore.CHARACTERS + a.required(1, "mã nhân vật mẫu");
                    if (!List.of("head", "clothes", "all").contains(part)) throw new IllegalArgumentException("Mượn head, clothes hoặc all");
                    DocumentStore docs = e.workspace().documents();
                    Object source = docs.tree(docs.resolve(from));
                    edit(e, DocumentStore.CHARACTERS + a.required(0, "mã nhân vật"), tree -> {
                        if (!part.equals("clothes")) Borrow.head(tree, source);
                        if (!part.equals("head")) Borrow.clothes(tree, source);
                    });
                    return "Đã mượn " + (part.equals("head") ? "đầu" : part.equals("clothes") ? "quần áo" : "đầu và quần áo") + " của " + a.required(1, "");
                }),
                new Command("shape.list", "shape.list [nhân vật]", "Liệt kê các thanh nắn dáng và hệ số của nhân vật", (e, a) -> {
                    DocumentStore docs = e.workspace().documents();
                    JsonView sheet = docs.view(DocumentStore.CHARACTERS + a.optional(0, e.lead()));
                    JsonView shape = sheet.has("shape") ? sheet.child("shape") : new JsonView(Map.of());
                    List<String> out = new ArrayList<>();
                    docs.view(SHAPE).map().forEach((key, rule) -> out.add(key + "  " + Json.write(shape.number((String) key, Shaper.neutral(JsonView.of(rule)))) + "  " + JsonView.of(rule).text("name", "")));
                    return String.join("\n", out);
                }),
                new Command("shape.set", "shape.set <nhân vật> <thanh> <hệ số>", "Nắn dáng: 1 là như số đo gốc, 1.1 là lớn hơn 10%", (e, a) -> {
                    String key = a.required(1, "thanh nắn");
                    if (!e.workspace().documents().view(SHAPE).has(key)) throw new IllegalArgumentException("Không có thanh nắn '" + key + "', gõ shape.list để xem");
                    double k = CommandArgs.toNumber(a.required(2, "hệ số"));
                    edit(e, DocumentStore.CHARACTERS + a.required(0, "mã nhân vật"), tree -> JsonPath.set(tree, List.of("shape", key), k));
                    return "Đã nắn " + key + " " + k;
                }),
                new Command("shape.fit", "shape.fit <nhân vật> <mẫu>", "Tự tìm hệ số các thanh nắn cho số đo và mốc mặt sát một nhân vật mẫu", (e, a) -> {
                    DocumentStore docs = e.workspace().documents();
                    String own = DocumentStore.CHARACTERS + a.required(0, "mã nhân vật");
                    ShapeFit.Result fit = ShapeFit.fit(Json.write(docs.view(own).map()), Json.write(docs.view(SHAPE).map()), e.shaped(a.required(1, "mã nhân vật mẫu")));
                    edit(e, own, tree -> JsonPath.set(tree, List.of("shape"), fit.shape()));
                    return "Đã nắn " + fit.shape().size() + " thanh, còn lệch trung bình " + String.format(java.util.Locale.ROOT, "%.2f", fit.rms()) + " cm. Lệch nhiều nhất: " + String.join(", ", fit.worst());
                }),
                new Command("character.delete", "character.delete <mã>", "Xóa một nhân vật", (e, a) -> {
                    String id = a.required(0, "mã nhân vật");
                    if (id.equals(e.workspace().lead()) || id.equals(e.lead())) throw new IllegalArgumentException("Đang đóng vai này, đổi vai trước đã");
                    e.editDocuments(() -> e.workspace().documents().remove(DocumentStore.CHARACTERS + id));
                    return "Đã xóa " + id;
                }));
    }

    /** Bảng khai các thanh nắn dáng. */
    private static final String SHAPE = DocumentStore.STYLE + "shape";

    private static void edit(Engine engine, String name, Consumer<Object> change) {
        DocumentStore docs = engine.workspace().documents();
        String full = docs.resolve(name);
        Object tree = docs.tree(full);
        Object before = docs.tree(full);
        change.accept(tree);
        keepKinds(before, tree, "");
        engine.editDocuments(() -> docs.put(full, tree));
    }

    /**
     * Trường đang là số thì vẫn phải là số, đang là nhóm thì vẫn là nhóm. Chỗ đọc dữ liệu lấy giá trị mặc định
     * khi sai kiểu, nên không chặn ở đây thì gõ nhầm sẽ lặng lẽ cho ra hình khác.
     */
    private static void keepKinds(Object before, Object after, String path) {
        if (before == null || after == null) return;
        if (!kind(before).equals(kind(after))) {
            throw new IllegalArgumentException(path + " đang là " + kind(before) + ", không đổi thành " + kind(after) + " được");
        }
        if (before instanceof Map<?, ?> a && after instanceof Map<?, ?> b) {
            a.forEach((k, v) -> keepKinds(v, b.get(k), path.isEmpty() ? String.valueOf(k) : path + "." + k));
        } else if (before instanceof List<?> a && after instanceof List<?> b && !a.isEmpty()) {
            for (int i = 0; i < b.size(); i++) keepKinds(a.get(Math.min(i, a.size() - 1)), b.get(i), path + "." + i);
        }
    }

    private static String kind(Object value) {
        return value instanceof Number ? "số" : value instanceof String ? "chữ" : value instanceof Boolean ? "đúng/sai"
                : value instanceof List<?> ? "danh sách" : "nhóm";
    }

    /** JSON nếu đọc được, không thì là một chuỗi (bỏ ngoặc kép bao ngoài). */
    private static Object value(String text) {
        if (text.isEmpty()) throw new IllegalArgumentException("Thiếu giá trị");
        try {
            return Json.parse(text);
        } catch (RuntimeException notJson) {
            if (text.startsWith("{") || text.startsWith("[")) throw notJson;
            return text.length() > 1 && text.startsWith("\"") && text.endsWith("\"") ? text.substring(1, text.length() - 1) : text;
        }
    }

    private static String list(DocumentStore docs, String name, String path) {
        if (name.isEmpty()) return String.join("\n", docs.names());
        Object value = JsonPath.get(docs.tree(name), JsonPath.split(path));
        Map<String, Object> items = new LinkedHashMap<>();
        if (value instanceof Map<?, ?> m) m.forEach((k, v) -> items.put(String.valueOf(k), v));
        else if (value instanceof List<?> l) for (int i = 0; i < l.size(); i++) items.put(String.valueOf(i), l.get(i));
        else return Json.write(value);
        return String.join("\n", items.entrySet().stream().map(e -> {
            String text = e.getValue() instanceof Map<?, ?> m && m.get("name") instanceof String s ? s : Json.write(e.getValue());
            return e.getKey() + "  " + (text.length() > 70 ? text.substring(0, 69) + "…" : text);
        }).toList());
    }
}

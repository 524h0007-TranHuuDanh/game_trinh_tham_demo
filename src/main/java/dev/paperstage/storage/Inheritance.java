package dev.paperstage.storage;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Hồ sơ nhân vật kế thừa nhau: mục base trỏ tới hồ sơ gốc, hồ sơ con chỉ giữ chỗ khác gốc.
 * Nhóm thì trộn theo từng khóa, danh sách và giá trị đơn thì con thay hẳn gốc, null là bỏ mục của gốc.
 */
public final class Inheritance {
    public static final String BASE = "base";

    private Inheritance() { }

    /** Nội dung đầy đủ của một tài liệu sau khi trộn với mọi đời gốc; tài liệu không có gốc thì trả nguyên văn. */
    public static String text(Map<String, String> texts, String name) {
        String own = texts.get(name);
        if (own == null || !name.startsWith(DocumentStore.CHARACTERS) || !own.contains("\"" + BASE + "\"")) return own;
        Map<String, Object> tree = resolve(texts, name, new LinkedHashSet<>());
        return tree.containsKey(BASE) ? Json.pretty(tree) : own;
    }

    /** Phần hồ sơ con cần lưu để trộn với gốc thì ra đúng full. */
    static Object own(Map<String, String> texts, String name, Object full) {
        if (!name.startsWith(DocumentStore.CHARACTERS) || !(full instanceof Map<?, ?> tree) || !(tree.get(BASE) instanceof String base)) return full;
        Map<String, Object> out = new LinkedHashMap<>();
        for (String key : new String[]{BASE, "id", "name"}) if (tree.get(key) != null) out.put(key, tree.get(key));
        Map<String, Object> parent = resolve(texts, DocumentStore.CHARACTERS + base, new LinkedHashSet<>(Set.of(name)));
        difference(parent, tree).forEach(out::putIfAbsent);
        return out;
    }

    private static Map<String, Object> resolve(Map<String, String> texts, String name, Set<String> seen) {
        if (!seen.add(name)) throw new IllegalArgumentException("Kế thừa vòng tròn: " + String.join(" → ", seen) + " → " + name);
        String text = texts.get(name);
        if (text == null) throw new IllegalArgumentException("Không có hồ sơ gốc '" + name.substring(DocumentStore.CHARACTERS.length()) + "'");
        if (!(Json.parse(text) instanceof Map<?, ?> own)) throw new IllegalArgumentException(name + " phải là một nhóm");
        return own.get(BASE) instanceof String base ? merge(resolve(texts, DocumentStore.CHARACTERS + base, seen), own) : merge(Map.of(), own);
    }

    /** Trộn own lên base theo đúng luật kế thừa. */
    public static Map<String, Object> merge(Map<?, ?> base, Map<?, ?> own) {
        Map<String, Object> out = new LinkedHashMap<>();
        base.forEach((k, v) -> out.put(String.valueOf(k), v));
        own.forEach((k, v) -> {
            String key = String.valueOf(k);
            if (v == null) out.remove(key);
            else if (v instanceof Map<?, ?> child) out.put(key, merge(out.get(key) instanceof Map<?, ?> parent ? parent : Map.of(), child));
            else out.put(key, v);
        });
        return out;
    }

    private static Map<String, Object> difference(Map<?, ?> base, Map<?, ?> full) {
        Map<String, Object> out = new LinkedHashMap<>();
        full.forEach((k, v) -> {
            Object old = base.get(k);
            if (v == null || Objects.equals(old, v)) return;
            out.put(String.valueOf(k), old instanceof Map<?, ?> a && v instanceof Map<?, ?> b ? difference(a, b) : v);
        });
        for (Object k : base.keySet()) if (full.get(k) == null) out.put(String.valueOf(k), null);
        return out;
    }
}

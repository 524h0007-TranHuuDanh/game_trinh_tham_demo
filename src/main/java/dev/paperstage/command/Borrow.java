package dev.paperstage.command;

import dev.paperstage.storage.JsonView;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Mượn đầu hoặc quần áo của một hồ sơ khác. Số đo người và hệ số nắn dáng không bao giờ bị đụng. */
final class Borrow {
    private static final List<String> HEAD = List.of("headTurn", "headMesh", "face", "light", "talkAngle"), CLOTHES = List.of("wear");
    private static final List<String> SKIN = List.of("skin", "skinShade", "blush");

    private Borrow() { }

    static void head(Object tree, Object source) {
        Map<String, Object> own = map(tree), from = map(source);
        Object marks = landmarks(own), theirs = landmarks(from);
        copy(own, from, HEAD);
        // Cùng loại lưới đầu thì giữ mốc của mình, để mặt vẫn đi theo gốc và các thanh nắn.
        if (marks != null && theirs != null) map(map(own.get("headMesh")).get("skull")).put("landmarks", marks);
        colors(own, from, true);
    }

    static void clothes(Object tree, Object source) {
        copy(map(tree), map(source), CLOTHES);
        colors(map(tree), map(source), false);
    }

    private static void copy(Map<String, Object> own, Map<String, Object> from, List<String> keys) {
        for (String key : keys) {
            if (from.containsKey(key)) own.put(key, from.get(key));
            else own.remove(key);
        }
    }

    /** Màu da đi theo đầu, các màu còn lại đi theo quần áo. */
    private static void colors(Map<String, Object> own, Map<String, Object> from, boolean skin) {
        Map<String, Object> mixed = new LinkedHashMap<>(map(skin ? own.get("colors") : from.get("colors")));
        for (String key : SKIN) mixed.put(key, map(skin ? from.get("colors") : own.get("colors")).get(key));
        own.put("colors", mixed);
    }

    private static Object landmarks(Map<String, Object> sheet) {
        for (String step : List.of("headMesh", "skull")) {
            if (!(sheet.get(step) instanceof Map<?, ?>)) return null;
            sheet = map(sheet.get(step));
        }
        return sheet.get("landmarks");
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value) { return (Map<String, Object>) JsonView.of(value).map(); }
}

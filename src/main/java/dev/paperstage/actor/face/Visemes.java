package dev.paperstage.actor.face;

import dev.paperstage.storage.JsonView;

import java.text.Normalizer;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Khẩu hình của từng chữ tiếng Việt. Dấu thanh không đổi dáng miệng nên được bỏ trước khi tra. */
public final class Visemes {
    private static final Map<FaceChannel, Double> OTHER = Map.of(FaceChannel.JAW, 0.2, FaceChannel.STRETCH, 0.2);
    private final Map<String, Map<FaceChannel, Double>> shapes = new HashMap<>();

    public Visemes(JsonView json) {
        for (Object key : json.map().keySet()) {
            Map<FaceChannel, Double> shape = new EnumMap<>(FaceChannel.class);
            json.child((String) key).map().forEach((k, v) -> shape.put(FaceChannel.of((String) k), ((Number) v).doubleValue()));
            shapes.put(Normalizer.normalize((String) key, Normalizer.Form.NFC), shape);
        }
    }

    Map<FaceChannel, Double> of(char letter) {
        String plain = Normalizer.normalize(String.valueOf(letter).toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("[\\x{323}\\x{300}\\x{301}\\x{303}\\x{309}]", "");
        return shapes.getOrDefault(Normalizer.normalize(plain, Normalizer.Form.NFC), OTHER);
    }
}

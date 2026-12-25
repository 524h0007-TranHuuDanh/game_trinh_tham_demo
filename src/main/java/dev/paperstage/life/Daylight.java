package dev.paperstage.life;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Trời sáng tối theo giờ: mục daylight của data/room liệt kê vài mốc trong ngày, giữa hai mốc thì pha dần.
 * Mỗi mốc: hour, ambient (ánh sáng chung), sun và power (ánh sáng lọt qua cửa sổ), top và low (màu trời), sky (trời ngoài cửa
 * phủ lên tranh đêm bao nhiêu, 0..1), orb và glow và size (mặt trời hay mặt trăng: chỗ [y, z] trên nền trời, màu, bán kính mét).
 */
final class Daylight {
    private static final List<String> COLOURS = List.of("ambient", "sun", "top", "low", "glow");
    private static final List<String> NUMBERS = List.of("power", "sky", "size");

    private Daylight() { }

    /** drawn: rèm đang kéo kín. Trả về null khi phòng không khai daylight. */
    static Map<String, Object> at(JsonView room, double hour, boolean drawn) {
        if (room == null || !room.has("daylight")) return null;
        JsonView sheet = room.child("daylight");
        List<JsonView> keys = sheet.children("keys");
        int next = 0;
        while (next < keys.size() && keys.get(next).number("hour", 0) <= hour) next++;
        JsonView a = keys.get((next + keys.size() - 1) % keys.size()), b = keys.get(next % keys.size());
        double span = (b.number("hour", 0) - a.number("hour", 0) + 24) % 24, past = (hour - a.number("hour", 0) + 24) % 24;
        double t = span == 0 ? 0 : Math.min(1, past / span);

        Map<String, Object> out = new java.util.LinkedHashMap<>();
        for (String key : COLOURS) out.put(key, mix(a.text(key, "#000000"), b.text(key, "#000000"), t));
        for (String key : NUMBERS) out.put(key, a.number(key, 0) + (b.number(key, 0) - a.number(key, 0)) * t);
        double[] from = a.numbers("orb"), to = b.numbers("orb");
        out.put("orb", List.of(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t));
        if (drawn) { // rèm kín: trong phòng gần như đêm, dù ngoài kia đang trưa
            double share = sheet.number("drawn", 0.75);
            out.put("ambient", mix((String) out.get("ambient"), keys.getFirst().text("ambient", "#000000"), share));
            out.put("power", (double) out.get("power") * (1 - share));
        }
        return out;
    }

    private static String mix(String a, String b, double t) {
        int x = Integer.parseInt(a.substring(1), 16), y = Integer.parseInt(b.substring(1), 16), out = 0;
        for (int shift = 16; shift >= 0; shift -= 8) {
            int p = x >> shift & 255, q = y >> shift & 255;
            out |= (int) Math.round(p + (q - p) * t) << shift;
        }
        return String.format("#%06x", out);
    }
}

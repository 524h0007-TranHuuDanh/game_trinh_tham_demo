package dev.paperstage.story;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Mạch truyện đọc từ data/story: mỗi "beat" là một chuyện xảy ra khi đủ ngày, đủ giờ và chuyện trước đã xong.
 * Ba loại: "message" (tin nhắn trên điện thoại, có thể trả lời), "chat" (một câu trong khung chat khi đang lên sóng)
 * và "photo" (chữ sau bức ảnh đổi đi). Câu trả lời cộng trừ "bond", quyết định đoạn kết.
 */
public final class Story {
    /** Nơi câu chuyện chạm vào game. */
    public interface World {
        void notice(String text);

        /** Chen một câu vào khung chat; false là chưa lên sóng, để lúc khác. */
        boolean chat(String name, String text);

        /** Mốc truyện này đã qua chưa. */
        boolean seen(String mark);
    }

    /** Tin để quá mốc "expires" mà không trả lời: người ta thôi đợi, nói câu "missed". */
    private static final String MISSED = "-";

    private JsonView doc;
    private String loaded = "";
    private final Map<String, Integer> fired = new LinkedHashMap<>(); // beat -> ngày xảy ra
    private final Map<String, String> chosen = new LinkedHashMap<>(); // tin nhắn -> câu đã trả lời
    private int bond, unread;

    public void load(String name, JsonView source) {
        doc = source;
        if (name.equals(loaded)) return;
        loaded = name;
        restart();
    }

    public void restart() {
        fired.clear();
        chosen.clear();
        bond = unread = 0;
    }

    public int bond() { return bond; }
    public boolean happened(String beat) { return fired.containsKey(beat); }

    public void tick(World world, int day, double hour) {
        if (doc == null) return;
        for (JsonView beat : doc.children("beats")) {
            String id = beat.text("id", "");
            if (beat.has("expires") && fired.containsKey(id) && !chosen.containsKey(id) && world.seen(beat.text("expires", ""))) chosen.put(id, MISSED);
            if (beat.has("needs") && !world.seen(beat.text("needs", ""))) continue;
            if (beat.has("not") && world.seen(beat.text("not", ""))) continue;
            if (fired.containsKey(id) || !ready(beat, day, hour) || beat.has("mark") && !world.seen(beat.text("mark", ""))) continue;
            switch (beat.text("kind", "message")) {
                case "chat" -> {
                    if (!world.chat(beat.text("from", ""), beat.text("text", ""))) continue;
                }
                case "photo" -> world.notice(beat.text("note", "Bức ảnh trên bàn có gì đó khác"));
                default -> {
                    unread++;
                    world.notice("Tin nhắn từ " + beat.text("from", "số lạ"));
                }
            }
            fired.put(id, day);
            return; // mỗi nhịp một chuyện, lời báo không đè nhau
        }
    }

    /** "after": chuyện trước đã xảy ra (tin nhắn có câu trả lời thì phải trả lời rồi) và đã qua "wait" ngày. */
    private boolean ready(JsonView beat, int day, double hour) {
        if (day < beat.number("day", 1) || day == beat.number("day", 1) && hour < beat.number("hour", 0)) return false;
        if (beat.has("bondMin") && bond < beat.number("bondMin", 0)) return false;
        if (beat.has("bondBelow") && bond >= beat.number("bondBelow", 0)) return false;
        String after = beat.text("after", "");
        if (after.isEmpty()) return true;
        Integer when = fired.get(after);
        return when != null && day - when >= beat.number("wait", 0) && (!beat(after).has("replies") && !beat(after).has("words") || chosen.containsKey(after));
    }

    private JsonView beat(String id) {
        return doc.children("beats").stream().filter(b -> b.text("id", "").equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không có đoạn truyện '" + id + "'"));
    }

    public String reply(String id, String choice) {
        need();
        if (!fired.containsKey(id)) throw new IllegalArgumentException("Chưa có tin nhắn '" + id + "'");
        if (chosen.containsKey(id)) return "Đã trả lời rồi";
        for (JsonView r : beat(id).children("replies")) {
            if (!r.text("id", "").equals(choice)) continue;
            chosen.put(id, choice);
            bond += (int) r.number("bond", 0);
            return r.text("answer", "Đã gửi");
        }
        throw new IllegalArgumentException("Tin này không có câu trả lời '" + choice + "'");
    }

    /**
     * Tin phải tự gõ: bàn phím gợi ý từng chữ theo thói quen của Khải ("words"), gửi cả câu.
     * "answers" đáp riêng cho câu có chứa một cụm nào đó, còn lại đáp bằng "answer".
     */
    public String type(String id, String text) {
        need();
        if (!fired.containsKey(id)) throw new IllegalArgumentException("Chưa có tin nhắn '" + id + "'");
        if (chosen.containsKey(id)) return "Đã trả lời rồi";
        if (!beat(id).has("words")) throw new IllegalArgumentException("Tin này trả lời bằng câu có sẵn (story.reply)");
        if (text.isBlank()) throw new IllegalArgumentException("Chưa gõ gì");
        chosen.put(id, text.strip());
        return answer(beat(id), text);
    }

    private static String answer(JsonView beat, String text) {
        if (beat.has("answers")) for (Map.Entry<?, ?> e : beat.child("answers").map().entrySet())
            if (text.contains(String.valueOf(e.getKey()))) return String.valueOf(e.getValue());
        return beat.text("answer", "");
    }

    public void read() { unread = 0; }

    public String describe() {
        need();
        StringBuilder out = new StringBuilder("Tin chưa đọc: " + unread);
        for (Object m : inbox()) {
            Map<?, ?> e = (Map<?, ?>) m;
            out.append("\n  [").append(e.get("id")).append("] ").append(e.get("from")).append(": ").append(e.get("text"));
            if (e.get("mine") != null) out.append("\n    Khải: ").append(e.get("mine")).append("\n    ").append(e.get("from")).append(": ").append(e.get("answer"));
            else if (e.get("words") != null) out.append("\n    (gõ: story.type ").append(e.get("id")).append(" <câu>; gợi ý ").append(e.get("words")).append(')');
            else for (Object c : (List<?>) e.get("choices")) out.append("\n    - ").append(((Map<?, ?>) c).get("id")).append(": ").append(((Map<?, ?>) c).get("text"));
        }
        return out.toString();
    }

    private List<Object> inbox() {
        List<Object> out = new ArrayList<>();
        for (Map.Entry<String, Integer> e : fired.entrySet()) {
            JsonView beat = beat(e.getKey());
            if (!beat.text("kind", "message").equals("message")) continue;
            String mine = null, answer = null;
            List<Object> choices = new ArrayList<>();
            if (beat.has("replies")) for (JsonView r : beat.children("replies")) {
                if (!chosen.containsKey(e.getKey())) choices.add(Json.object("id", r.text("id", ""), "text", r.text("text", "")));
                else if (r.text("id", "").equals(chosen.get(e.getKey()))) {
                    mine = r.text("text", "");
                    answer = r.text("answer", "");
                }
            }
            if (beat.has("words") && chosen.containsKey(e.getKey())) {
                mine = chosen.get(e.getKey());
                answer = answer(beat, mine);
            }
            if (MISSED.equals(chosen.get(e.getKey()))) {
                mine = null;
                answer = beat.text("missed", "");
            }
            out.add(Json.object("words", chosen.containsKey(e.getKey()) ? null : beat.map().get("words"), "id", e.getKey(), "from", beat.text("from", ""), "text", beat.text("text", ""), "day", e.getValue(),
                    "choices", choices, "mine", mine, "answer", answer));
        }
        return out;
    }

    /** Phần gửi cho trình duyệt: hộp tin và mặt sau bức ảnh lúc này. */
    public Map<String, Object> frame() {
        if (doc == null) return null;
        Map<String, Object> photo = null;
        for (String id : fired.keySet()) {
            JsonView beat = beat(id);
            if (beat.text("kind", "message").equals("photo")) photo = Json.object("back", beat.text("back", ""), "date", beat.text("date", ""));
        }
        return Json.object("unread", unread, "inbox", inbox(), "photo", photo);
    }

    public Map<String, Object> save() {
        return Json.object("fired", new LinkedHashMap<>(fired), "chosen", new LinkedHashMap<>(chosen), "bond", bond, "unread", unread);
    }

    public void restore(JsonView saved) {
        restart();
        if (saved.has("fired")) saved.child("fired").map().forEach((k, v) -> {
            if (doc != null && doc.children("beats").stream().anyMatch(b -> b.text("id", "").equals(k))) fired.put((String) k, ((Number) v).intValue());
        });
        if (saved.has("chosen")) saved.child("chosen").map().forEach((k, v) -> {
            if (fired.containsKey(k)) chosen.put((String) k, (String) v);
        });
        bond = (int) saved.number("bond", 0);
        unread = (int) saved.number("unread", 0);
    }

    private void need() {
        if (doc == null) throw new IllegalArgumentException("Phòng này không có mạch truyện (mục story trong data/room)");
    }
}

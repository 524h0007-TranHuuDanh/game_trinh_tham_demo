package dev.paperstage.cutscene;

import dev.paperstage.math.Keyframes;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Một cắt cảnh đọc từ data/cutscene: các đường số (xoay, đi, điểm nhìn, đích tay, góc xương, máy quay),
 * place {x, y, z}: chỗ đứng tính từ chỗ bắt đầu cảnh (m), thay cho move, nhấc khỏi đất cũng được; tempo: người phản ứng nhanh gấp mấy lần thường;
 * rate: cả cảnh chạy chậm hay nhanh; shown: người hiện rõ bao nhiêu (0 là không vẽ); impact: nét gió toả ra lúc va chạm.
 * đường nét mặt (faces: khóa biểu cảm nối mượt vào nhau), đường tư thế đổi theo nấc và đường sự kiện. Lấy mẫu không có trạng thái nên tua tới đâu cũng được.
 */
public record Timeline(double seconds, Map<String, Keyframes> tracks, List<Pose> poses, List<Cue> cues, List<JsonView> faces,
                       Partner partner, Partner third, List<Choice> choices, JsonView things, Setting setting) {
    /**
     * Bối cảnh riêng của cắt cảnh: map sẽ mở, bộ đồ vai chính, tranh phông 2D, và có tự trả về chỗ cũ khi hết hay không.
     * Đường plate {tâm x, tâm y, độ phóng, độ nhoè} chọn khung tranh phông; rỗng là không dùng.
     * title: tên hiện lúc kéo rèm, không ghi thì lấy tên file. extras: người đứng nền {cast, at [x, y] tính từ vai chính lúc bắt đầu, face, act, feel, from, until (giây)}.
     */
    public record Setting(String map, String lead, String plate, boolean back, String then, String done, List<Extra> extras, String title) {
        static final Setting NONE = new Setting("", "", "", false, "", "", List.of(), "");
    }

    /** Một lựa chọn lúc cảnh dừng chờ người chơi: câu hiện ra và đoạn diễn tiếp theo. */
    public record Choice(String id, String text, String next) { }

    /** Người đứng nền, chỉ có mặt từ giây from tới giây until. */
    public record Extra(String cast, double x, double y, double face, String act, String feel, double from, double until) {
        static Extra read(JsonView e) {
            double[] at = e.numbers("at");
            if (e.text("cast", "").isEmpty() || at.length != 2) throw new IllegalArgumentException("Mỗi người trong extras cần cast và at 2 số");
            return new Extra(e.text("cast", ""), at[0], at[1], e.number("face", 0), e.text("act", ""), e.text("feel", ""), e.number("from", 0), e.number("until", 1e9));
        }
    }

    /** Người diễn cùng: nhân vật nào, đứng lệch vai chính bao nhiêu mét lúc bắt đầu, và đường thời gian riêng. */
    public record Partner(String character, double x, double y, Timeline timeline) { }

    /** Từ lúc t các phần parts làm theo tư thế name; name rỗng là trả lại. */
    public record Pose(double t, String name, List<String> parts) { }

    /** Một việc xảy ra đúng một lần: act, stop, say, chat, hush, hold (cầm một món trong things; rỗng là đặt xuống), voice (giọng ngoài khung hình, "Tên: câu"; rỗng là thôi), situation, group (nhóm biểu cảm). */
    public record Cue(double t, String type, String value, boolean on) { }

    private static final Map<String, Integer> SIZES = Map.ofEntries(Map.entry("turn", 1), Map.entry("move", 2), Map.entry("run", 1), Map.entry("look", 3), Map.entry("handRight", 3),
            Map.entry("handLeft", 3), Map.entry("footRight", 3), Map.entry("footLeft", 3), Map.entry("camera", 3), Map.entry("shot", 3), Map.entry("frame", 2), Map.entry("front", 1), Map.entry("fade", 1),
            Map.entry("plate", 4), Map.entry("wind", 1), Map.entry("mood", 1), Map.entry("watch", 1), Map.entry("gaze", 1), Map.entry("aim", 3),
            Map.entry("place", 3), Map.entry("shown", 1), Map.entry("tempo", 1), Map.entry("rate", 1), Map.entry("impact", 1));
    private static final List<String> CUES = List.of("act", "stop", "say", "chat", "hush", "voice", "situation", "group", "hold");

    public static Timeline read(JsonView json) {
        double seconds = json.number("seconds", 0);
        if (!(seconds > 0 && seconds <= 600)) throw new IllegalArgumentException("Cắt cảnh cần seconds từ 0 đến 600");
        List<Choice> choices = json.children("choices").stream()
                .map(c -> new Choice(c.text("id", ""), c.text("text", ""), c.text("next", ""))).toList();
        for (Choice c : choices) if (c.id().isEmpty() || c.next().isEmpty()) throw new IllegalArgumentException("Mỗi lựa chọn cần id và next");
        return lane(json, seconds, partner(json, "partner", seconds), partner(json, "third", seconds), choices,
                json.has("things") ? json.child("things") : null,
                new Setting(json.text("map", ""), json.text("lead", ""), json.text("plate", ""), json.flag("back", false), json.text("then", ""), json.text("done", ""), json.children("extras").stream().map(Extra::read).toList(), json.text("title", "")));
    }

    private static Partner partner(JsonView json, String key, double seconds) {
        if (!json.has(key)) return null;
        JsonView p = json.child(key);
        String character = p.text("character", "");
        if (character.isEmpty()) throw new IllegalArgumentException("Mục " + key + " cần character");
        double[] at = p.has("at") ? p.numbers("at") : new double[]{0, -0.8};
        if (at.length != 2) throw new IllegalArgumentException(key + ".at cần 2 số");
        return new Partner(character, at[0], at[1], lane(p, seconds, null, null, List.of(), null, Setting.NONE));
    }

    private static Timeline lane(JsonView json, double seconds, Partner partner, Partner third, List<Choice> choices, JsonView things, Setting setting) {
        Map<String, Keyframes> tracks = new LinkedHashMap<>();
        if (json.has("tracks")) {
            for (Object name : json.child("tracks").map().keySet()) {
                String track = String.valueOf(name);
                int size = track.startsWith("bone:") ? 3 : track.startsWith("layer:") ? 1 : track.startsWith("prop:") ? 4 : track.startsWith("held:") ? 3 : SIZES.getOrDefault(track, 0);
                if (size == 0) throw new IllegalArgumentException("Không có đường '" + track + "'");
                List<Keyframes.Key> keys = new ArrayList<>();
                for (JsonView k : json.child("tracks").children(track)) keys.add(key(k, track, size));
                tracks.put(track, new Keyframes(keys));
            }
        }
        List<Pose> poses = json.children("poses").stream()
                .map(p -> new Pose(p.number("t", 0), p.text("name", ""), p.list("parts").stream().map(String::valueOf).toList()))
                .sorted(Comparator.comparingDouble(Pose::t)).toList();
        List<Cue> cues = json.children("events").stream().map(Timeline::cue).sorted(Comparator.comparingDouble(Cue::t)).toList();
        return new Timeline(seconds, tracks, poses, cues, json.children("faces"), partner, third, choices, things, setting);
    }

    private static Keyframes.Key key(JsonView k, String track, int size) {
        double[] value = null;
        if (k.map().get("v") instanceof Number n) value = new double[]{n.doubleValue()};
        else if (k.has("v")) value = k.numbers("v");
        if (value != null && value.length != size) throw new IllegalArgumentException("Đường " + track + " cần " + size + " số");
        return new Keyframes.Key(k.number("t", 0), value, Keyframes.Ease.named(k.text("ease", "smooth")));
    }

    private static Cue cue(JsonView e) {
        for (String type : CUES) {
            if (!e.has(type)) continue;
            Object v = e.map().get(type);
            return new Cue(e.number("t", 0), type, v instanceof String s ? s : "", e.flag("on", true));
        }
        throw new IllegalArgumentException("Sự kiện cần một trong " + CUES);
    }

    /** Giá trị của một đường tại lúc t, null nếu đường đang nhả ra hoặc không có. */
    public double[] sample(String track, double t) {
        Keyframes keys = tracks.get(track);
        return keys == null ? null : keys.sample(t);
    }
}

package dev.paperstage.story;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Hồ sơ điều tra (data/case): giấy tờ tìm được, lời đã nghe, những dòng người chơi tự khoanh, chỉ tự căng, bảng tự kẻ.
 * Không chỗ nào chấm đúng sai: nối gì cũng được, kết luận ai cũng được. Việc duy nhất hồ sơ làm là nhớ.
 * Mỗi dòng có khoá "tờ:số dòng".
 */
public final class CaseFile {
    /** Truyện ở ngoài hồ sơ. */
    public interface World {
        boolean knows(String mark);
        void mark(String mark);
        void talk(String id);
        /** Cuộc nói chuyện diễn ra ở bối cảnh set: sang đó nói, xong thì về. */
        default void stage(String set, String talk) { talk(talk); }
        /** Lời nói ra trước mặt người khác thì người nói cũng mất: hụt đi ngần này ở một nhu cầu. */
        default void hurt(String need, double amount) { }
    }

    private static final int MAX_SLIPS = 18;
    private final World world;
    private final Set<String> found = new LinkedHashSet<>(), nights = new LinkedHashSet<>();
    private final Map<String, List<String>> heard = new LinkedHashMap<>();
    private final Map<String, double[]> slips = new LinkedHashMap<>(), holes = new LinkedHashMap<>();
    private final Map<List<String>, String> strings = new LinkedHashMap<>();
    private final Map<String, String> grid = new LinkedHashMap<>(), answers = new LinkedHashMap<>(), blamed = new LinkedHashMap<>();
    /** Chữ người chơi nhặt được trong lúc nghe, mới nhất đứng cuối. */
    private final Set<String> words = new LinkedHashSet<>();
    private static final int MAX_WORDS = 14;
    private List<Object> results = List.of();
    private String name = "";
    private boolean smudge;
    private JsonView doc = new JsonView(Map.of());

    public CaseFile(World world) { this.world = world; }

    public CaseFile with(JsonView doc) {
        this.doc = doc;
        return this;
    }

    // ───── giấy tờ ─────

    private JsonView paper(String id) {
        return doc.children("docs").stream().filter(d -> d.text("id", "").equals(id)).findFirst().orElse(null);
    }

    /** Mở một tờ ra đọc là có nó trong hồ sơ. */
    public String read(String id) {
        JsonView paper = paper(id);
        if (paper == null || !met(paper)) throw new IllegalArgumentException("Không có tờ '" + id + "'");
        found.add(id);
        if (paper.has("mark")) world.mark(paper.text("mark", ""));
        return paper.text("title", "") + "\n" + String.join("\n", lines(id).values()).replaceAll("[{}]", "");
    }

    /** Giấy tờ có sẵn trong tay (người ta gửi qua máy, đem theo từ trước): tới lúc là tự có. */
    private void carry() {
        for (JsonView d : doc.children("docs")) if (d.flag("own", false) && met(d)) found.add(d.text("id", ""));
    }

    /** Lời nghe được trong một đoạn nói chuyện; chỉ những đoạn có tên trong "voices" mới chép lại. */
    public void hear(String talk, String who, String text) {
        if (text.isEmpty() || !doc.has("voices") || !doc.child("voices").has(talk)) return;
        List<String> said = heard.computeIfAbsent(talk, k -> new ArrayList<>());
        String line = who.isEmpty() ? text : who + ": " + text;
        if (!said.contains(line)) said.add(line);
    }

    private Map<Integer, String> lines(String id) {
        Map<Integer, String> out = new LinkedHashMap<>();
        JsonView paper = paper(id);
        if (paper != null) {
            List<JsonView> all = paper.children("lines");
            for (int i = 0; i < all.size(); i++) if (met(all.get(i))) out.put(i, all.get(i).text("t", ""));
        } else {
            List<String> said = heard.getOrDefault(id, List.of());
            for (int i = 0; i < said.size(); i++) out.put(i, said.get(i));
        }
        return out;
    }

    private static String owner(String key) { return key.substring(0, Math.max(0, key.lastIndexOf(':'))); }

    private String text(String key) {
        try {
            return lines(owner(key)).getOrDefault(Integer.parseInt(key.substring(key.lastIndexOf(':') + 1)), "");
        } catch (NumberFormatException e) {
            return "";
        }
    }

    private boolean met(JsonView o) {
        return (!o.has("after") || world.knows(o.text("after", ""))) && (!o.has("until") || !world.knows(o.text("until", "")))
                && o.list("needs").stream().allMatch(m -> world.knows(String.valueOf(m)));
    }

    /** Nhặt một chữ; nhặt lại lần nữa là gạch đi. Sổ đầy thì trang cũ nhất rơi ra. */
    public void keep(String word) {
        if (words.removeIf(w -> fold(w).equals(fold(word)))) return;
        words.add(word);
        if (words.size() > MAX_WORDS) words.remove(words.iterator().next());
    }

    public List<String> words() { return List.copyOf(words); }

    /** Tự tay ghi một dòng vào hồ sơ: điều vừa nhìn thấy, không phải lời ai nói. */
    public void write(String page, String text) {
        List<String> said = heard.computeIfAbsent(page, k -> new ArrayList<>());
        if (!said.contains(text)) said.add(text);
    }

    // ───── bảng ghim ─────

    /** Khoanh một dòng thì nó thành mẩu giấy trên bảng; khoanh lại lần nữa là gỡ. */
    public String circle(String key) {
        carry();
        if (text(key).isEmpty() || !found.contains(owner(key)) && !heard.containsKey(owner(key))) throw new IllegalArgumentException("Không có dòng " + key);
        if (slips.remove(key) != null) {
            strings.keySet().removeIf(s -> s.contains(key));
            return "Đã gỡ";
        }
        if (slips.size() >= MAX_SLIPS) return "Bảng chật rồi, gỡ bớt đã";
        holes.remove(key);
        slips.put(key, free());
        return "Đã ghim lên bảng";
    }

    /** Chỗ trống đầu tiên trên bảng, lệch nhẹ cho khỏi thẳng hàng như máy xếp. */
    private double[] free() {
        for (int i = 0; i < 24; i++) {
            double x = 115 + i % 5 * 190 + i * 37 % 23 - 11, y = 36 + i / 5 * 152 + i * 53 % 25 - 12;
            if (slips.values().stream().noneMatch(p -> Math.abs(p[0] - x) < 120 && Math.abs(p[1] - y) < 90)) return new double[] {x, y};
        }
        return new double[] {500, 320};
    }

    public String move(String key, double x, double y) {
        if (!slips.containsKey(key)) throw new IllegalArgumentException("Trên bảng không có mẩu đó");
        slips.put(key, new double[] {Math.clamp(x, 60, 940), Math.clamp(y, 20, 560)});
        return "Đã dời";
    }

    /** Căng chỉ giữa hai mẩu bất kỳ, tag là nghĩa người chơi tự đặt. */
    public String link(String a, String b, String tag) {
        if (!slips.containsKey(a) || !slips.containsKey(b) || a.equals(b)) throw new IllegalArgumentException("Cần hai mẩu khác nhau trên bảng");
        strings.put(pair(a, b), tag);
        for (JsonView step : doc.children("steps")) {
            if (!met(step) || world.knows(step.text("mark", ""))) continue;
            List<?> from = step.list("from");
            if (from.contains(owner(a)) || from.contains(owner(b))) world.mark(step.text("mark", ""));
        }
        return "Đã căng chỉ";
    }

    public String unlink(String a, String b) {
        strings.remove(pair(a, b));
        return "Đã gỡ chỉ";
    }

    private static List<String> pair(String a, String b) { return a.compareTo(b) < 0 ? List.of(a, b) : List.of(b, a); }

    // ───── tờ kẻ ô và câu tự trả lời ─────

    public String grid(int col, int row, String value) {
        grid.put(col + "|" + row, value);
        return "Đã ghi";
    }

    public String name(String text) {
        name = text.strip();
        smudge = false;
        return "Đã ghi";
    }

    public String answer(String id, String option) {
        for (JsonView ask : doc.children("asks"))
            if (ask.text("id", "").equals(id) && met(ask) && ask.list("options").contains(option)) {
                answers.put(id, option);
                world.mark("doan_" + id + "_" + fold(option).replace(' ', '_'));
                world.mark(ask.text("mark", "doan_" + id));
                return "Đã viết: " + option;
            }
        throw new IllegalArgumentException("Không có câu đó");
    }

    // ───── buộc tội ─────

    private JsonView blame() {
        JsonView blame = doc.has("blame") ? doc.child("blame") : null;
        return blame != null && met(blame) ? blame : null;
    }

    private static JsonView pick(JsonView blame, String list, String id) {
        return blame.children(list).stream().filter(v -> v.text("id", "").equals(id)).findFirst().orElse(null);
    }

    /**
     * Nói ra một cái tên: ai, lúc nào, hai mẩu đang ghim làm chứng, và nói kiểu gì.
     * Không chấm đúng sai. Để lại mốc "buoc_<ai>", "buoc_<ai>_<cách>" rồi người bị nêu tên phản ứng ở đoạn "toi_<ai>".
     */
    public String accuse(String who, int when, String a, String b, String way) {
        JsonView blame = blame();
        if (blame == null) throw new IllegalArgumentException("Chưa tới lúc nói ra một cái tên");
        JsonView person = pick(blame, "who", who);
        if (person == null || !met(person) || pick(blame, "ways", way) == null || when < 1 || when > blame.list("when").size())
            throw new IllegalArgumentException("Cần đủ: ai, lúc nào, nói kiểu gì");
        if (a.equals(b) || !slips.containsKey(a) || !slips.containsKey(b)) throw new IllegalArgumentException("Cần hai mẩu khác nhau đang ghim trên bảng");
        if (blamed.containsKey(who)) return "Người đó mình nói rồi. Lời đã ra khỏi miệng.";
        blamed.put(who, way);
        world.mark("buoc_" + who);
        world.mark("buoc_" + who + "_" + way);
        double cost = pick(blame, "ways", way).number("cost", 0);
        if (cost > 0) world.hurt("tinh_than", cost);
        world.talk("toi_" + who);
        return "Đã nói ra";
    }

    private Object blameView() {
        JsonView blame = blame();
        if (blame == null) return null;
        return Json.object("who", blame.children("who").stream().filter(this::met)
                        .map(p -> Json.object("id", p.text("id", ""), "name", p.text("name", ""), "said", blamed.getOrDefault(p.text("id", ""), ""))).toList(),
                "when", blame.list("when"), "ways", blame.list("ways"));
    }

    // ───── tới lúc thì có người tìm ─────

    /** Đoạn nói chuyện tự tới khi Khải về phòng: mục đầu trong "visits" đủ điều kiện và chưa xảy ra (mốc = "mark"). */
    private void visit() {
        for (JsonView v : doc.children("visits"))
            if (met(v) && !world.knows(v.text("mark", ""))) {
                if (v.has("set")) world.stage(v.text("set", ""), v.text("talk", ""));
                else world.talk(v.text("talk", ""));
                return;
            }
    }

    // ───── tra cứu, gọi số ─────

    /** Tìm theo chữ, bỏ dấu cũng được; ra tối đa bốn trang nên phải gõ cho trúng. */
    public String search(String query) {
        String[] want = query.strip().split("\\s+");
        Map<JsonView, Integer> score = new LinkedHashMap<>();
        for (JsonView page : doc.children("docs")) {
            if (!page.has("find") || !met(page) || query.strip().length() < 2) continue;
            int points = 0;
            for (Object key : page.list("find")) {
                String[] k = String.valueOf(key).split("\\s+");
                if (within(want, k)) points += String.valueOf(key).length();
            }
            if (points > 0) score.put(page, points);
        }
        results = new ArrayList<>(score.entrySet().stream().sorted((a, b) -> b.getValue() - a.getValue()).limit(4)
                .map(e -> Json.object("id", e.getKey().text("id", ""), "title", e.getKey().text("title", ""), "site", e.getKey().text("site", ""))).toList());
        return results.isEmpty() ? "Không tìm thấy trang nào" : results.size() + " trang";
    }

    /** Cụm từ khóa có nằm trọn trong câu gõ không. Từ gõ không dấu khớp mọi dấu; từ gõ có dấu thì phải đúng dấu, để "quen" có dấu khác với "quên". */
    private static boolean within(String[] typed, String[] key) {
        for (int i = 0; i + key.length <= typed.length; i++) {
            int n = 0;
            while (n < key.length && same(typed[i + n], key[n], typed)) n++;
            if (n == key.length) return true;
        }
        return false;
    }

    private static boolean same(String word, String key, String[] typed) {
        if (!fold(word).equals(fold(key))) return false;
        boolean marks = Arrays.stream(typed).anyMatch(w -> !fold(w).equals(w.toLowerCase()));
        return !marks || Normalizer.normalize(word.toLowerCase(), Normalizer.Form.NFC).equals(Normalizer.normalize(key.toLowerCase(), Normalizer.Form.NFC));
    }

    public String dial(String number) {
        String digits = number.replaceAll("\\D", "");
        for (JsonView n : doc.children("numbers"))
            if (n.text("number", "").equals(digits) && met(n)) {
                if (n.has("talk")) {
                    world.talk(n.text("talk", ""));
                    return "Có người bắt máy";
                }
                return n.text("say", "");
            }
        return digits.length() == 10 ? "Số máy quý khách vừa gọi hiện không liên lạc được." : "Số máy không đúng.";
    }

    private static String fold(String s) { return Words.fold(s); }

    // ───── những đêm ở nhà ─────

    /** Khải vừa về phòng mình. */
    public void home() {
        carry();
        for (JsonView night : doc.children("nights")) {
            String id = night.text("id", "");
            if (nights.contains(id) || !met(night)) continue;
            List<?> wanted = night.list("take");
            String key = slips.keySet().stream().filter(k -> wanted.contains(k) || wanted.contains(owner(k))).findFirst().orElse(null);
            if (key == null) continue;
            nights.add(id);
            holes.put(key, slips.remove(key));
            world.mark(id);
            break;
        }
        if (doc.list("names").contains(fold(name))) {
            name = "";
            smudge = true;
        }
        visit();
    }

    /** Vuốt thẳng một mẩu trong sọt rác rồi ghim lại chỗ cũ. */
    public String restore(String key) {
        double[] at = holes.remove(key);
        if (at == null) throw new IllegalArgumentException("Không có mẩu đó");
        slips.put(key, at);
        return "Đã ghim lại";
    }

    // ───── đưa ra ngoài ─────

    /** Những mẩu đang ghim: khoá và chữ, để đưa ra trước mặt người ta. */
    public Map<String, String> pinned() {
        Map<String, String> out = new LinkedHashMap<>();
        slips.keySet().forEach(k -> out.put(k, text(k).replaceAll("[{}]", "")));
        return out;
    }

    public Map<String, Object> describe() {
        carry();
        List<Object> papers = new ArrayList<>(), pins = new ArrayList<>(), links = new ArrayList<>(), gone = new ArrayList<>(), asks = new ArrayList<>();
        for (String id : found) if (paper(id) != null) papers.add(show(id, paper(id).text("title", ""), paper(id).text("kind", "paper"), paper(id).text("site", "")));
        for (String id : heard.keySet()) if (doc.has("voices") && doc.child("voices").has(id)) papers.add(show(id, doc.child("voices").text(id, id), "notes", ""));
        slips.forEach((k, at) -> pins.add(slip(k, at)));
        holes.forEach((k, at) -> gone.add(slip(k, at)));
        strings.forEach((p, tag) -> links.add(Json.object("a", p.get(0), "b", p.get(1), "tag", tag)));
        for (JsonView ask : doc.children("asks"))
            if (met(ask) || answers.containsKey(ask.text("id", "")))
                asks.add(Json.object("id", ask.text("id", ""), "ask", ask.text("ask", ""), "options", ask.list("options"), "answer", answers.getOrDefault(ask.text("id", ""), ""), "open", met(ask)));
        JsonView table = doc.has("grid") && met(doc.child("grid")) ? doc.child("grid") : null;
        return Json.object("docs", papers, "slips", pins, "strings", links, "holes", gone, "asks", asks, "results", results, "tags", doc.list("tags"), "blame", blameView(), "hands", doc.has("hands") ? doc.child("hands").map() : Map.of(),
                "grid", table == null ? null : Json.object("title", table.text("title", ""), "cols", table.list("cols"), "rows", table.list("rows"), "marks", new HashMap<>(grid), "name", name, "smudge", smudge));
    }

    private Object slip(String key, double[] at) {
        JsonView paper = paper(owner(key));
        return Json.object("key", key, "text", text(key), "kind", paper == null ? "notes" : paper.text("kind", "paper"),
                "from", paper == null ? doc.child("voices").text(owner(key), "") : paper.text("title", ""), "style", style(paper), "hand", paper == null ? "" : line(paper, key).text("hand", ""), "at", List.of(at[0], at[1]));
    }

    /** Tờ này trông ra sao: mẫu in, tiêu đề hành chính, ai viết, chữ ký, con dấu. Engine chỉ chuyển tiếp cho trang web. */
    private static Map<?, ?> style(JsonView paper) { return paper != null && paper.has("style") ? paper.child("style").map() : Map.of(); }

    private static JsonView line(JsonView paper, String key) { return paper.children("lines").get(Integer.parseInt(key.substring(key.lastIndexOf(':') + 1))); }

    private Object show(String id, String title, String kind, String site) {
        List<Object> rows = new ArrayList<>();
        JsonView paper = paper(id);
        lines(id).forEach((i, t) -> {
            JsonView line = paper == null ? null : paper.children("lines").get(i);
            rows.add(Json.object("key", id + ":" + i, "t", t, "ink", line == null ? "" : line.text("ink", ""), "side", line == null ? "" : line.text("side", ""), "hand", line == null ? "" : line.text("hand", ""), "spot", line == null ? List.of() : line.list("spot"), "pinned", slips.containsKey(id + ":" + i)));
        });
        return Json.object("id", id, "title", title, "kind", kind, "site", site, "size", paper == null ? List.of() : paper.list("size"), "draw", paper == null ? List.of() : paper.list("draw"), "style", style(paper), "lines", rows);
    }

    // ───── lưu ─────

    public Map<String, Object> save() {
        List<Object> links = new ArrayList<>();
        strings.forEach((p, tag) -> links.add(List.of(p.get(0), p.get(1), tag)));
        return Json.object("found", List.copyOf(found), "heard", heard, "slips", places(slips), "holes", places(holes), "strings", links,
                "grid", grid, "answers", answers, "nights", List.copyOf(nights), "words", List.copyOf(words), "blamed", blamed, "name", name, "smudge", smudge);
    }

    private static Map<String, Object> places(Map<String, double[]> from) {
        Map<String, Object> out = new LinkedHashMap<>();
        from.forEach((k, p) -> out.put(k, List.of(p[0], p[1])));
        return out;
    }

    public void clear() {
        for (var part : List.of(found, nights, words)) part.clear();
        for (var part : List.of(heard, slips, holes, strings, grid, answers, blamed)) part.clear();
        results = List.of();
        name = "";
        smudge = false;
    }

    public void restore(JsonView saved) {
        clear();
        saved.list("found").forEach(v -> found.add(String.valueOf(v)));
        saved.list("nights").forEach(v -> nights.add(String.valueOf(v)));
        saved.list("words").forEach(v -> words.add(String.valueOf(v)));
        if (saved.has("heard")) {
            JsonView all = saved.child("heard");
            for (Object k : all.map().keySet()) heard.put((String) k, new ArrayList<>(all.list((String) k).stream().map(String::valueOf).toList()));
        }
        for (var part : Map.of("slips", slips, "holes", holes).entrySet())
            if (saved.has(part.getKey())) {
                JsonView all = saved.child(part.getKey());
                for (Object k : all.map().keySet()) part.getValue().put((String) k, all.numbers((String) k));
            }
        for (Object s : saved.list("strings")) {
            List<?> v = (List<?>) s;
            strings.put(List.of(String.valueOf(v.get(0)), String.valueOf(v.get(1))), String.valueOf(v.get(2)));
        }
        for (var part : Map.of("grid", grid, "answers", answers, "blamed", blamed).entrySet())
            if (saved.has(part.getKey())) saved.child(part.getKey()).map().forEach((k, v) -> part.getValue().put(String.valueOf(k), String.valueOf(v)));
        name = saved.text("name", "");
        smudge = saved.flag("smudge", false);
    }
}

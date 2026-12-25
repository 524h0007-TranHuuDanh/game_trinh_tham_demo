package dev.paperstage.story;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;

/**
 * Cuộc nói chuyện trong lúc chơi (data/talk): từng câu một, có chỗ để người chơi chọn câu đáp, có chỗ để chìa một mẩu giấy ra.
 * "lines": [{who, text, mark?, need?, not?} | {choices: [{text, lines}]} | {show: [{of: [tờ hoặc tờ:dòng], lines, done?}], else: [[...], ...]}].
 * Chỗ chọn có thể có "limit" (giây; hết giờ thì nói "silence": [câu]) hoặc "hold" (giây; hai câu: giữ phím và buông phím).
 * Câu chọn có "instead" thì miệng Khải nói câu đó thay cho câu vừa chọn. Câu nào cũng có thể kèm "cam" {tilt, push, vertigo, hit} cho máy quay.
 * Có "film" {map, cutscene} thì nói hết là chiếu luôn cắt cảnh đó.
 * Chỗ hỏi tự do: {"ask": {patience, topics: [{id, words, of?, need?, not?, trust?, mood?, lines}], gestures: [{id, text, mood?, need?, lines}], vague: [[..]], guard: [..], again: [..], restless: [..], tired: [..]}}:
 * người chơi tự gõ câu hỏi, đưa một mẩu giấy, hay làm một cử chỉ. Hỏi trúng chuyện nào thì người ta kể chuyện đó; chưa đủ tin (trust) thì người ta né; hỏi mãi thì người ta mệt.
 * Chuyện đã hỏi thành mốc "hoi_<đoạn>_<chuyện>", cử chỉ thành "lam_<đoạn>_<cử chỉ>", nên về sau người khác nhắc lại được.
 * Đoạn có "doubts": [..] thì câu nào của người ta cũng ngắt được (talk.doubt): câu có "doubt" {lines, mood, mark} thì lòi ra chuyện, không thì họ phật ý.
 * Câu nào cũng có thể kèm "act", "feel" (người nói làm gì, mặt ra sao) và "crew" {tên: {act, feel}} cho những người đứng cạnh.
 * Nói hết thì ghi mốc "mark" của cả đoạn; bỏ ngang ở chỗ chìa giấy thì không, lần sau nói lại được.
 */
public final class Talk {
    /** Những gì cuộc nói chuyện cần biết và để lại. */
    public interface Table {
        boolean knows(String mark);
        void mark(String mark);
        Map<String, String> pinned();
        void heard(String talk, String who, String text);
        /** Câu này nặng chừng nào (cam.hit). */
        default void felt(double hit) { }
        /** Nói xong thì sang map này, chiếu cắt cảnh này. */
        default void film(String map, String cutscene) { }
        /** Chữ người chơi đã nhặt vào sổ tay. */
        default List<String> words() { return List.of(); }
        default void keep(String word) { }
        /** Vốn cụm từ của cả game, để bấm vào chữ nào thì ra trọn cụm đó. */
        default java.util.Set<String> phrases() { return java.util.Set.of(); }
    }

    private final Deque<JsonView> waiting = new ArrayDeque<>();
    private final Table table;
    private JsonView line;
    private String id = "", ending = "";
    private JsonView film;
    private int shrugs, chosen, swapped, silent;
    private double left, patience;
    private final Map<String, Integer> moods = new java.util.LinkedHashMap<>();
    private List<Object> doubts = List.of();
    private String asked = "";
    private boolean handing, doubted, uneasy;
    private int vague, questions;

    public Talk(Table table) { this.table = table; }

    /** Câu có "need" chỉ hiện khi đã qua mốc đó, câu có "not" thì tới mốc đó là thôi. */
    private boolean open(JsonView v) {
        return (!v.has("need") || table.knows(v.text("need", ""))) && (!v.has("not") || !table.knows(v.text("not", "")));
    }

    private List<JsonView> choices() { return line.has("choices") ? line.children("choices").stream().filter(this::open).toList() : List.of(); }

    /** Chữ trên các nút: câu đáp, hoặc những mẩu đang ghim kèm một câu để thôi. */
    private List<String> offers() {
        if (!line.has("show") && !handing) return choices().stream().map(c -> c.text("text", "")).toList();
        List<String> out = new ArrayList<>(table.pinned().values());
        out.add("Thôi, không đưa gì");
        return out;
    }

    private boolean asking() { return line.has("choices") || line.has("show") || handing; }

    public boolean active() { return line != null; }

    public void start(String name, JsonView doc) {
        waiting.clear();
        handing = doubted = uneasy = false;
        patience = 0;
        asked = "";
        doubts = doc.has("doubts") ? List.copyOf(doc.list("doubts")) : List.of();
        id = name;
        ending = doc.text("mark", "");
        film = doc.has("film") ? doc.child("film") : null;
        waiting.addAll(doc.children("lines"));
        step();
    }

    public String next() {
        need();
        if (asking()) throw new IllegalArgumentException("Chỗ này phải chọn: talk.choose <số>");
        asked = "";
        step(); // đang ở chỗ hỏi tự do thì đây là "thôi, không hỏi nữa"
        return say();
    }

    private JsonView desk() {
        need();
        if (!line.has("ask")) throw new IllegalArgumentException("Lúc này chưa hỏi được");
        return line.child("ask");
    }

    private int mood() { return moods.getOrDefault(id, 0); }

    private void feel(JsonView of) { if (of.has("mood")) moods.put(id, Math.clamp(mood() + (int) of.number("mood", 0), -4, 6)); }

    /** Hỏi bằng lời của mình. */
    public String ask(String text) {
        JsonView desk = desk();
        if (text.isBlank()) throw new IllegalArgumentException("Hỏi gì?");
        asked = text.strip();
        questions++;
        table.heard(id, "Khải", asked);
        JsonView best = null;
        int most = 0;
        for (JsonView t : desk.children("topics")) {
            int points = open(t) && t.has("words") ? Words.score(asked, t.list("words")) : 0;
            if (points > most) {
                most = points;
                best = t;
            }
        }
        return reply(desk, best);
    }

    /** Làm một cử chỉ thay cho lời nói. */
    public String gesture(int number) {
        JsonView desk = desk();
        List<JsonView> ways = gestures(desk);
        if (number < 1 || number > ways.size()) throw new IllegalArgumentException("Không có cử chỉ số " + number);
        JsonView way = ways.get(number - 1);
        asked = "";
        table.mark("lam_" + id + "_" + way.text("id", ""));
        feel(way);
        waiting.addFirst(line);
        first(way.children("lines"));
        step();
        return say();
    }

    private List<JsonView> gestures(JsonView desk) {
        return desk.children("gestures").stream().filter(g -> open(g) && !table.knows("lam_" + id + "_" + g.text("id", ""))).toList();
    }

    /** Lục túi lấy mẩu giấy ra; chọn mẩu nào thì như chọn câu đáp. */
    public String offer() {
        desk();
        if (table.pinned().isEmpty()) throw new IllegalArgumentException("Chưa ghim mẩu nào để đưa");
        handing = true;
        return say();
    }

    /** Người ta trả lời, rồi quay lại chỗ hỏi; hết kiên nhẫn thì đứng dậy luôn. */
    private String reply(JsonView desk, JsonView topic) {
        List<JsonView> answer = new ArrayList<>();
        String told = topic == null ? "" : "hoi_" + id + "_" + topic.text("id", "");
        boolean again = topic != null && table.knows(told), wary = topic != null && !again && mood() < topic.number("trust", -9);
        patience -= topic == null || again ? 0.5 : 1;
        if (topic == null) {
            List<?> lost = desk.list("vague");
            if (!lost.isEmpty()) ((List<?>) lost.get(vague++ % lost.size())).forEach(l -> answer.add(JsonView.of(l)));
        } else if (again) answer.addAll(desk.children("again"));
        else if (wary) answer.addAll(topic.has("guard") ? topic.children("guard") : desk.children("guard"));
        else {
            feel(topic);
            answer.addAll(topic.children("lines"));
            table.mark(told);
        }
        if (patience <= 0) answer.addAll(desk.children("tired"));
        else {
            if (patience <= 2 && !uneasy) answer.addAll(desk.children("restless"));
            uneasy |= patience <= 2;
            answer.add(line);
        }
        first(answer);
        step();
        return say();
    }

    /** Ngắt lời: “Khoan đã”. Trúng chỗ hở thì lòi ra chuyện; không thì người ta phật ý. */
    public String doubt() {
        need();
        if (!doubtful()) throw new IllegalArgumentException("Không có gì để ngắt");
        JsonView hole = line.has("doubt") ? line.child("doubt") : null;
        doubted = true;
        asked = "Khoan đã.";
        if (hole != null) {
            feel(hole);
            if (hole.has("mark")) table.mark(hole.text("mark", ""));
            first(hole.children("lines"));
        } else {
            moods.put(id, Math.max(-4, mood() - 1));
            waiting.addFirst(JsonView.of(doubts.get(questions++ % doubts.size())));
        }
        step();
        doubted = true;
        return say();
    }

    private boolean doubtful() {
        String who = line.text("who", "");
        return !doubts.isEmpty() && !doubted && !asking() && !line.has("ask") && !who.isEmpty() && !who.equals("Khải") && !who.equals("An") && !who.equals("Đức");
    }

    /** Nhặt một chữ vừa nghe vào sổ tay. */
    public String keep(String word) {
        String clean = word.replaceAll("^[\\p{Punct}“”‘’…]+|[\\p{Punct}“”‘’…]+$", "");
        if (clean.isBlank()) throw new IllegalArgumentException("Chữ gì?");
        table.keep(clean);
        return "Đã ghi: " + clean;
    }

    public String choose(int number) {
        need();
        if (!asking() || number < 1 || number > offers().size()) throw new IllegalArgumentException("Không có câu số " + number);
        if (handing) return handed(number);
        if (line.has("show")) return hand(number);
        JsonView picked = choices().get(number - 1);
        table.heard(id, "", picked.text("text", ""));
        chosen++;
        first(picked.children("lines"));
        if (picked.has("instead")) {
            swapped++;
            waiting.addFirst(JsonView.of(Json.object("who", "Khải", "text", picked.text("instead", ""), "struck", picked.text("text", ""))));
        }
        step();
        return say();
    }

    /** Đếm ngược chỗ chọn có giờ; hết giờ thì im lặng cũng là một câu trả lời. */
    public void tick(double seconds) {
        if (line == null || !line.has("limit") || (left -= seconds) > 0) return;
        silent++;
        List<JsonView> quiet = line.children("silence");
        first(quiet);
        step();
    }

    public Map<String, Object> tally() { return Json.object("chosen", chosen, "swapped", swapped, "silent", silent, "asked", questions, "moods", new java.util.LinkedHashMap<>(moods)); }

    public void restore(JsonView saved) {
        chosen = (int) saved.number("chosen", 0);
        swapped = (int) saved.number("swapped", 0);
        silent = (int) saved.number("silent", 0);
        questions = (int) saved.number("asked", 0);
        moods.clear();
        if (saved.has("moods")) saved.child("moods").map().forEach((k, v) -> moods.put(String.valueOf(k), ((Number) v).intValue()));
    }

    private String handed(int number) {
        List<String> keys = List.copyOf(table.pinned().keySet());
        handing = false;
        if (number > keys.size()) return say();
        String key = keys.get(number - 1), from = key.substring(0, key.lastIndexOf(':'));
        JsonView desk = desk(), found = null;
        for (JsonView t : desk.children("topics")) {
            if (!open(t) || !t.has("of")) continue;
            if (t.list("of").contains(key) || found == null && t.list("of").contains(from)) found = t;
        }
        asked = "";
        return reply(desk, found);
    }

    private String hand(int number) {
        List<String> keys = List.copyOf(table.pinned().keySet());
        if (number > keys.size()) {
            stop();
            return "Thôi";
        }
        String key = keys.get(number - 1), from = key.substring(0, key.lastIndexOf(':'));
        JsonView offer = line, found = null;
        for (JsonView s : offer.children("show")) if (open(s) && (s.list("of").contains(key) || found == null && s.list("of").contains(from))) found = s;
        if (found == null) {
            waiting.addFirst(offer);
            List<?> shrug = offer.list("else");
            first(((List<?>) shrug.get(shrugs++ % shrug.size())).stream().map(JsonView::of).toList());
        } else {
            if (!found.flag("done", false)) waiting.addFirst(offer);
            first(found.children("lines"));
        }
        step();
        return say();
    }

    private void first(List<JsonView> lines) {
        for (int i = lines.size() - 1; i >= 0; i--) waiting.addFirst(lines.get(i));
    }

    public void stop() {
        waiting.clear();
        handing = false;
        line = null;
    }

    private void step() {
        do line = waiting.pollFirst();
        while (line != null && (!open(line) || line.has("choices") && choices().isEmpty()));
        if (line == null) {
            if (!ending.isEmpty()) table.mark(ending);
            if (film != null) table.film(film.text("map", ""), film.text("cutscene", ""));
            return;
        }
        doubted = false;
        if (line.has("ask")) {
            if (patience == 0) patience = line.child("ask").number("patience", 6) + Math.clamp(mood(), -2, 2);
            return;
        }
        left = line.number("limit", 0);
        if (line.has("cam")) table.felt(line.child("cam").number("hit", 0));
        table.heard(id, line.text("who", ""), line.text("text", ""));
        // câu có "film" đổi cắt cảnh cuối đoạn: false là thôi chiếu (rẽ sang đường khác)
        if (line.has("film")) film = line.map().get("film") instanceof Map<?, ?> ? line.child("film") : null;
        if (line.has("mark")) table.mark(line.text("mark", ""));
    }

    private String say() {
        if (line == null) return "Hết chuyện";
        if (line.has("ask") && !handing) return "Hỏi gì? talk.ask <câu hỏi>, talk.gesture <số>, talk.offer, talk.next là thôi";
        if (!asking()) return line.text("who", "") + ": " + line.text("text", "");
        List<String> offers = offers();
        StringBuilder out = new StringBuilder(line.has("show") ? "Đưa ra:" : "Chọn:");
        for (int i = 0; i < offers.size(); i++) out.append(' ').append(i + 1).append(") ").append(offers.get(i));
        return out.toString();
    }

    private void need() {
        if (line == null) throw new IllegalArgumentException("Không đang nói chuyện với ai");
    }

    public Map<String, Object> frame() {
        if (line == null) return null;
        boolean desk = line.has("ask") && !handing;
        String text = line.text("text", "");
        return Json.object("id", id, "who", line.text("who", ""), "text", text, "bits", asking() || desk || text.isEmpty() ? null : Words.split(text, table.phrases()), "asked", asked, "doubt", doubtful(),
                "ask", desk ? Json.object("words", table.words(), "ways", gestures(line.child("ask")).stream().map(g -> g.text("text", "")).toList(), "slips", !table.pinned().isEmpty()) : null,
                "act", line.text("act", ""), "feel", line.text("feel", ""), "crew", line.map().get("crew"), "show", line.has("show") || handing, "choices", asking() ? offers() : List.of(),
                "limit", line.number("limit", 0), "hold", line.number("hold", 0), "struck", line.text("struck", ""), "cam", line.map().get("cam"));
    }
}

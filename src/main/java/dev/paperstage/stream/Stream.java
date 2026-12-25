package dev.paperstage.stream;

import dev.paperstage.life.Wallet;
import dev.paperstage.life.GameClock;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Một buổi phát sóng, luật đọc từ data/stream/&lt;tên&gt;.json: người xem, phòng chat, donate, thử thách, cấm người và bảng tổng kết.
 * Hai con số điều khiển phòng chat: "phong độ" (chơi hay thì tăng) và "độ nóng" (cà khịa nhiều thì tăng).
 */
public final class Stream {
    private record Message(int id, String name, String kind, String text, int amount) { }

    /** Thử thách đang treo: chờ nhận (accepted = false) hoặc đang làm. */
    private static final class Challenge {
        final String from, text, event;
        final int count, amount;
        int done;
        boolean accepted;
        double left;

        Challenge(String from, JsonView c) {
            this.from = from;
            this.text = c.text("text", "");
            this.event = c.text("event", "win");
            this.count = (int) c.number("count", 1);
            this.amount = (int) c.number("amount", 50);
            this.left = 25;
        }
    }

    private static final int SHOWN = 24;
    private final Random random;
    private final Lines lines;
    private final Map<String, Viewer> viewers = new LinkedHashMap<>();
    private final Deque<Message> chat = new ArrayDeque<>();
    private final Deque<String[]> pending = new ArrayDeque<>(); // [loại người, sự việc] chờ chen vào chat
    private final Map<String, Double> cooled = new LinkedHashMap<>();
    private JsonView doc;
    private String loaded = "";
    private boolean live;
    private Challenge challenge;
    private Map<String, Object> summary;
    private String said = "", lastSpeaker = "", game = "";
    private double saying, chatDue, donateDue, awayDue, time, watching, form, heat, boost, sum;
    private int number, streamedDay, streak, followers, peak, messages, right, wrong, earned, samples, shows;

    public Stream(Wallet wallet) { this(wallet, 7); }

    public Stream(Wallet wallet, long seed) {
        this.wallet = wallet;
        random = new Random(seed);
        lines = new Lines(random);
    }

    public void load(String name, JsonView source) {
        doc = source;
        if (name.equals(loaded)) return;
        loaded = name;
        restart();
    }

    public void restart() {
        live = false;
        summary = null;
        challenge = null;
        chat.clear();
        said = "";
        streamedDay = streak = followers = shows = 0;
    }

    private final Wallet wallet;


    public boolean active() { return doc != null; }

    /** Trò đang mở: thử thách của trò khác thì không ra. */
    public void playing(String id) { game = id; }
    public boolean live() { return live; }

    /** Người trong mạch truyện chen một câu vào khung chat. */
    public boolean inject(String name, String text) {
        if (!live) return false;
        post(name, "old", text, 0);
        return true;
    }

    public Map<String, Object> save() {
        return Json.object("followers", followers, "streak", streak, "streamedDay", streamedDay, "shows", shows);
    }

    public void restore(JsonView saved) {
        followers = (int) saved.number("followers", 0);
        streak = (int) saved.number("streak", 0);
        streamedDay = (int) saved.number("streamedDay", 0);
        shows = (int) saved.number("shows", 0);
    }
    public int money() { return wallet.balance(); }
    public int viewersNow() { return (int) Math.round(watching); }

    /** Mở sóng bằng một câu mở màn. */
    public String start(Stage stage, int day, String openerId) {
        need();
        if (live) throw new IllegalArgumentException("Đang lên sóng rồi");
        if (!stage.online()) throw new IllegalArgumentException("Mạng bị cắt vì nợ tiền nhà, trả nợ đã (bills.pay)");
        JsonView opener = null;
        for (JsonView o : doc.children("openers")) if (opener == null && (openerId.isEmpty() || o.text("id", "").equals(openerId))) opener = o;
        if (opener == null) throw new IllegalArgumentException("Không có câu mở màn '" + openerId + "'");
        viewers.clear();
        for (JsonView p : doc.children("people")) viewers.put(p.text("name", ""), new Viewer(p.text("name", ""), p.text("kind", "new")));
        chat.clear();
        pending.clear();
        cooled.clear();
        lines.forget();
        live = true;
        summary = null;
        challenge = null;
        streak = streamedDay == day - 1 ? streak + 1 : streamedDay == day ? streak : 0; // đều đặn từng ngày thì đông hơn
        streamedDay = day;
        time = sum = heat = awayDue = 0;
        samples = peak = messages = right = wrong = earned = 0;
        form = 50 + opener.number("form", 0);
        heat = Math.max(0, opener.number("heat", 0));
        boost = opener.number("viewers", 1) * stage.boost();
        watching = doc.number("base", 14) * boost * 0.4;
        chatDue = 0.6;
        donateDue = between(20, 40);
        say(stage, opener.text("say", "Chào cả nhà."), 4);
        for (int i = 0; i < 4; i++) pending.add(new String[]{"", "start"});
        return "Đã lên sóng";
    }

    /** Diễn biến từ trò chơi (hạ gục, trúng đòn, thắng...). */
    public void event(Stage stage, String kind) {
        if (!live) return;
        JsonView effects = doc.child("events");
        if (effects.has(kind)) form = clamp(form + effects.number(kind, 0));
        if (challenge != null && challenge.accepted && challenge.event.equals(kind) && ++challenge.done >= challenge.count) finish(stage, true);
        if (cooled.getOrDefault(kind, 0.0) > 0) return;
        cooled.put(kind, 4.0);
        JsonView khai = doc.child("khai");
        if (khai.has(kind) && random.nextDouble() < 0.7) say(stage, lines.pick(khai, kind), 3);
        for (int i = random.nextInt(3); i >= 0; i--) pending.add(new String[]{"", kind});
    }

    public void tick(Stage stage, GameClock clock, double seconds) {
        if (doc == null) return;
        if (saying > 0 && (saying -= seconds) <= 0) {
            said = "";
            stage.say("");
        }
        if (!live) return;
        double end = GameClock.parse(doc.text("end", "02:00")), start = GameClock.parse(doc.text("start", "21:00"));
        double hour = clock.hour();
        if (hour >= end && hour < end + 1 && end < start && time > 5) {
            end(stage);
            return;
        }
        time += seconds;
        cooled.replaceAll((k, v) -> v - seconds);
        viewers.values().forEach(v -> v.quiet -= seconds);
        boolean away = !stage.seated(doc.text("seat", "ghe"));
        if (away && (awayDue -= seconds) <= 0) {
            awayDue = 8;
            pending.add(new String[]{"", "away"});
        }
        form += (45 - form) * seconds / 90;
        heat = clamp(heat - seconds * 0.6);
        double target = Math.max(1, doc.number("base", 14) * boost * (0.4 + form / 50) * (1 + Math.min(streak, 7) * 0.08) + followers * 0.15 - heat * 0.12);
        watching += ((away ? target * 0.3 : target) - watching) * Math.min(1, seconds / 12);
        peak = Math.max(peak, viewersNow());
        sum += watching * seconds;
        if ((chatDue -= seconds) <= 0) {
            chatDue = between(0.6, 1.4) / Math.min(1.5, 0.3 + watching / 40);
            String[] next = pending.isEmpty() ? new String[]{"", "idle"} : pending.poll();
            speak(stage, next[0], next[1]);
        }
        if (challenge != null && (challenge.left -= seconds) <= 0) {
            if (challenge.accepted) finish(stage, false);
            else challenge = null;
        }
        if ((donateDue -= seconds) <= 0) donate(stage);
    }

    /** Một người (đúng tên, hoặc bốc theo loại) nói một câu về sự việc. */
    private void speak(Stage stage, String name, String event) {
        Viewer v = name.isEmpty() ? someone() : viewers.get(name);
        if (v == null || v.banned) return;
        JsonView bank = doc.child("lines");
        String text = bank.has(v.kind) ? lines.pick(bank.child(v.kind), event) : "";
        if (text.isEmpty()) text = lines.pick(bank.child("any"), event);
        if (text.isEmpty()) text = bank.has(v.kind) ? lines.pick(bank.child(v.kind), "idle") : "";
        if (text.isEmpty()) return;
        post(v.name, v.kind, text, 0);
        lastSpeaker = v.name;
        if (bad(v.kind)) {
            heat = clamp(heat + 6);
            stage.need("tinh_than", -0.5);
            if (random.nextDouble() < 0.25) stage.mood(doc.text("hurtMood", "DA_NGUA"), 1.5);
        }
    }

    /** Phong độ tốt thì fan nói nhiều, phong độ tệ thì kẻ cà khịa kéo tới. */
    private Viewer someone() {
        List<Viewer> here = viewers.values().stream().filter(v -> !v.banned && v.quiet <= 0 && !v.name.equals(lastSpeaker)).toList();
        double[] weight = here.stream().mapToDouble(v -> {
            JsonView k = doc.child("kinds").child(v.kind);
            return Math.max(0.02, k.number("weight", 1) * (1 + (form - 50) / 50 * k.number("likesForm", 0)));
        }).toArray();
        double r = random.nextDouble() * java.util.Arrays.stream(weight).sum();
        for (int i = 0; i < weight.length; i++) if ((r -= weight[i]) <= 0) return here.get(i);
        return here.isEmpty() ? null : here.getLast();
    }

    private void donate(Stage stage) {
        donateDue = between(30, 70) * (form > 65 ? 0.7 : 1);
        JsonView d = doc.child("donations");
        List<Viewer> givers = viewers.values().stream().filter(v -> !v.banned && !bad(v.kind)).toList();
        if (givers.isEmpty() || watching < 4) return;
        Viewer v = givers.get(random.nextInt(givers.size()));
        List<JsonView> challenges = d.children("challenges").stream().filter(c -> c.text("game", game).equals(game)).toList();
        if (challenge == null && !challenges.isEmpty() && random.nextDouble() < d.number("challengeChance", 0.4)) {
            challenge = new Challenge(v.name, challenges.get(random.nextInt(challenges.size())));
            post(v.name, v.kind, "Thử thách: " + challenge.text, challenge.amount);
            return;
        }
        List<?> amounts = d.list("amounts");
        int amount = ((Number) amounts.get(random.nextInt(amounts.size()))).intValue();
        earn(amount);
        post(v.name, v.kind, lines.pick(d, "notes"), amount);
        say(stage, lines.pick(doc.child("khai"), "donate").replace("{name}", v.name), 3);
    }

    /** Nhận hay từ chối thử thách đang treo. */
    public String answer(Stage stage, boolean accept) {
        needLive();
        if (challenge == null || challenge.accepted) throw new IllegalArgumentException("Không có thử thách nào đang chờ");
        say(stage, lines.pick(doc.child("khai"), accept ? "accept" : "refuse"), 3);
        if (!accept) {
            pending.add(new String[]{challenge.from, "refused"});
            challenge = null;
            return "Đã từ chối";
        }
        challenge.accepted = true;
        challenge.left = doc.child("donations").number("seconds", 90);
        return "Đã nhận: " + challenge.text;
    }

    private void finish(Stage stage, boolean done) {
        if (done) {
            earn(challenge.amount);
            form = clamp(form + 8);
            stage.need("tinh_than", 4);
        } else heat = clamp(heat + 18);
        say(stage, lines.pick(doc.child("khai"), done ? "challengeWin" : "challengeFail"), 3);
        for (int i = 0; i < 3; i++) pending.add(new String[]{"", done ? "challengeWin" : "challengeFail"});
        challenge = null;
    }

    private void earn(int amount) {
        wallet.earn(amount);
        earned += amount;
    }

    /** Trả lời một người. Đáp lại kẻ cà khịa thì chúng càng hăng. */
    public String reply(Stage stage, String name) {
        Viewer v = viewer(name);
        say(stage, lines.pick(doc.child("khai").child("reply"), v.kind).replace("{name}", v.name), 3.5);
        if (bad(v.kind)) heat = clamp(heat + 12);
        else {
            watching += 1;
            stage.need("tinh_than", 1);
        }
        pending.addFirst(new String[]{v.name, "reply"});
        chatDue = Math.min(chatDue, 1.2);
        return "Đã trả lời " + v.name;
    }

    public String warn(Stage stage, String name) {
        Viewer v = viewer(name);
        say(stage, lines.pick(doc.child("khai"), "warn").replace("{name}", v.name), 3);
        v.warned = true;
        v.quiet = 45;
        heat = clamp(heat - (bad(v.kind) ? 10 : -4));
        post("", "system", v.name + " bị cảnh cáo, im 45 giây", 0);
        return "Đã cảnh cáo " + v.name;
    }

    /** Cấm đúng người thì phòng chat dễ thở; cấm nhầm thì người ta bỏ đi. */
    public String ban(Stage stage, String name) {
        Viewer v = viewer(name);
        v.banned = true;
        boolean correct = bad(v.kind);
        say(stage, lines.pick(doc.child("khai"), "ban").replace("{name}", v.name), 3);
        post("", "system", v.name + " đã bị cấm", 0);
        if (correct) {
            right++;
            heat = clamp(heat - 30);
            stage.need("tinh_than", 4);
        } else {
            wrong++;
            heat = clamp(heat + 15);
            watching = Math.max(1, watching * 0.8);
            stage.need("tinh_than", -4);
        }
        for (int i = 0; i < 2; i++) pending.addFirst(new String[]{"", correct ? "banRight" : "banWrong"});
        return "Đã cấm " + v.name;
    }

    public String end(Stage stage) {
        needLive();
        live = false;
        shows++;
        challenge = null;
        int average = (int) Math.round(sum / Math.max(1, time));
        int gained = Math.max(-5, average / 4 + right - wrong * 2);
        followers = Math.max(0, followers + gained);
        summary = Json.object("minutes", (int) Math.round(time), "peak", peak, "average", average, "money", earned,
                "messages", messages, "right", right, "wrong", wrong, "gained", gained, "followers", followers, "total", wallet.balance());
        say(stage, lines.pick(doc.child("khai"), "end"), 4);
        return describe();
    }

    public String describe() {
        need();
        if (live) return String.format("Đang lên sóng: %d người xem, phong độ %d, độ nóng %d, tiền buổi này %d%s", viewersNow(), Math.round(form), Math.round(heat), earned,
                challenge == null ? "" : (challenge.accepted ? "; thử thách " + challenge.done + "/" + challenge.count : "; thử thách đang chờ: " + challenge.text))
                + chat.stream().skip(Math.max(0, chat.size() - 8)).map(m -> "\n  " + (m.name.isEmpty() ? "*" : m.name + " (" + m.kind + ")") + ": " + m.text).reduce("", String::concat);
        if (summary == null) return "Chưa lên sóng; kênh có " + followers + " người theo dõi, ví " + wallet.balance();
        return String.format("Hết sóng: cao nhất %s, trung bình %s người xem, thu %s, cấm đúng %s nhầm %s, theo dõi %s (%+d)", summary.get("peak"), summary.get("average"),
                summary.get("money"), summary.get("right"), summary.get("wrong"), summary.get("followers"), (Integer) summary.get("gained"));
    }

    /** Phần gửi cho trình duyệt mỗi nhịp. */
    public Map<String, Object> frame(GameClock clock) {
        if (doc == null) return null;
        double hour = clock.hour(), start = GameClock.parse(doc.text("start", "21:00"));
        if (!live) return Json.object("phase", summary == null ? "off" : "summary", "due", streamedDay != clock.day() && hour >= start && hour < start + doc.number("late", 2),
                "summary", summary, "said", said, "followers", followers, "money", wallet.balance(),
                "openers", doc.children("openers").stream().map(o -> Json.object("id", o.text("id", ""), "label", o.text("label", ""))).toList(),
                "games", doc.list("games"));
        List<Object> shown = new ArrayList<>();
        for (Message m : chat) {
            Viewer v = viewers.get(m.name);
            shown.add(Json.object("id", m.id, "name", m.name, "text", m.text, "amount", m.amount,
                    "colour", m.name.isEmpty() ? "#8b879c" : doc.child("kinds").child(m.kind).text("colour", "#ddd"), "banned", v != null && v.banned));
        }
        return Json.object("phase", "live", "due", false, "viewers", viewersNow(), "money", earned, "said", said, "chat", shown,
                "challenge", challenge == null ? null : Json.object("text", challenge.text, "from", challenge.from, "amount", challenge.amount,
                        "accepted", challenge.accepted, "done", challenge.done, "count", challenge.count, "left", (int) Math.ceil(challenge.left)));
    }

    /** Tên những người đã nói trong khung chat (cho kiểm thử và dòng lệnh). */
    public List<String> speakers(String kind) {
        return chat.stream().filter(m -> m.kind.equals(kind) && !m.name.isEmpty()).map(Message::name).distinct().toList();
    }

    public long said(String kind) { return chat.stream().filter(m -> m.kind.equals(kind)).count(); }

    private void post(String name, String kind, String text, int amount) {
        chat.addLast(new Message(++number, name, kind, text, amount));
        if (!name.isEmpty()) messages++;
        while (chat.size() > SHOWN) chat.removeFirst();
    }

    private void say(Stage stage, String text, double seconds) {
        if (text.isEmpty()) return;
        said = text;
        saying = seconds;
        stage.say(text);
    }

    private boolean bad(String kind) { return doc.child("kinds").child(kind).flag("bad", false); }
    private double between(double a, double b) { return a + random.nextDouble() * (b - a); }
    private static double clamp(double v) { return Math.max(0, Math.min(100, v)); }

    private Viewer viewer(String name) {
        needLive();
        for (Viewer v : viewers.values())
            if (v.name.equalsIgnoreCase(name) && !v.banned) return v;
        throw new IllegalArgumentException("Không có ai tên '" + name + "' trong phòng chat");
    }

    private void need() {
        if (doc == null) throw new IllegalArgumentException("Phòng này không khai buổi phát sóng (mục stream trong data/room)");
    }

    private void needLive() {
        need();
        if (!live) throw new IllegalArgumentException("Chưa lên sóng");
    }
}

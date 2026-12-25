package dev.paperstage.life;

import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.room.Room;
import dev.paperstage.scene.Hero;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Cuộc sống của nhân vật, đọc từ data/life/&lt;tên&gt;.json: nhu cầu, lịch trong ngày và những việc tự làm.
 * Tự sống cũng chỉ là ra lệnh cho phòng như người chơi (dùng đồ, giữ dáng), nên làm được gì bằng tay thì tự làm được nấy.
 * Người chơi động vào thì nhân vật thôi việc riêng, đợi yên tay "patience" giây rồi mới sống tiếp.
 */
public final class Life {
    /** Một việc đang làm dở: còn bao nhiêu giờ game, đã dùng tới đồ vật chính chưa. */
    private static final class Task {
        final String id;
        double left;
        boolean used, posed, ordered; // ordered: người chơi bảo làm, không cần theo lịch
        double waited;

        Task(String id, double hours) {
            this.id = id;
            this.left = hours;
        }
    }

    private final GameClock clock = new GameClock();
    private final Map<String, Double> needs = new LinkedHashMap<>();
    private final Random random = new Random(11);
    private JsonView doc, room;
    private String loaded = "";
    private Task task;
    private String previous = "";
    private double patience;
    private boolean auto = true;
    private final Wallet wallet = new Wallet();
    private final Delivery delivery = new Delivery();
    private int day;
    private final Bills bills = new Bills();
    private final Upgrades upgrades = new Upgrades();
    private double earned; // tiền công chưa tròn một nghìn

    /** life null: phòng không khai cuộc sống, đồng hồ đứng yên. */
    /** Trả true khi vừa sang cuộc sống khác (lúc đó mới cần mở bản lưu). */
    public boolean load(String name, JsonView life, JsonView roomSource) {
        doc = life;
        room = roomSource;
        if (name.equals(loaded)) return false;
        loaded = name;
        restart();
        return true;
    }

    public void restart() {
        task = null;
        previous = "";
        needs.clear();
        auto = true;
        wallet.reset(doc == null ? 0 : (int) doc.number("wallet", 0));
        delivery.load(doc != null && doc.has("delivery") ? doc.child("delivery") : null);
        day = 1;
        earned = 0;
        bills.load(doc != null && doc.has("bills") ? doc.child("bills") : null);
        upgrades.load(doc);
        if (doc == null) return;
        clock.restart(doc.text("start", "16:00"), doc.number("speed", 1));
        patience = doc.number("patience", 20);
        if (doc.has("needs")) for (Object key : doc.child("needs").map().keySet())
            needs.put((String) key, doc.child("needs").child((String) key).number("start", 70));
    }

    public GameClock clock() { return clock; }
    public Wallet wallet() { return wallet; }
    public Delivery delivery() { return delivery; }
    public Bills bills() { return bills; }
    public Upgrades upgrades() { return upgrades; }

    public Map<String, Object> save() {
        return Json.object("day", clock.day(), "time", clock.text(), "needs", new LinkedHashMap<>(needs), "wallet", wallet.balance(),
                "bills", bills.save(), "upgrades", upgrades.save());
    }

    public void restore(JsonView saved) {
        clock.restore((int) saved.number("day", 1), saved.text("time", clock.text()));
        day = clock.day();
        if (saved.has("needs")) {
            JsonView all = saved.child("needs");
            needs.replaceAll((id, value) -> all.number(id, value));
        }
        wallet.reset((int) saved.number("wallet", wallet.balance()));
        if (saved.has("bills")) bills.restore(saved.child("bills"));
        upgrades.restore(saved.list("upgrades"));
    }

    /** Đặt món qua điện thoại. */
    public String order(String id) {
        need();
        return delivery.order(id, wallet);
    }

    /** Nhận đồ ở cửa: trả mã món cầm lên tay. */
    public String receive() { return delivery.receive(); }

    /** Chuyện bên ngoài (buổi stream...) làm một nhu cầu lên hay xuống. */
    public void adjust(String need, double delta) { needs.computeIfPresent(need, (id, v) -> Math.max(0, Math.min(100, v + delta))); }
    public boolean active() { return doc != null; }

    /** Người chơi vừa ra lệnh: bỏ việc đang tự làm, lùi ra đợi. */
    public void hush() {
        if (doc == null) return;
        task = null;
        patience = doc.number("patience", 20);
    }

    public String auto(boolean value) {
        auto = value;
        task = null;
        patience = 0;
        return value ? "Nhân vật tự sống" : "Nhân vật đứng đợi lệnh";
    }

    public void tick(Room place, Hero hero, CollisionWorld world, List<Double> bounds, double seconds) {
        if (doc == null) return;
        double before = clock.hour();
        clock.advance(seconds);
        double hours = (clock.hour() - before + 24) % 24;
        live(hours);
        work(hours);
        if (clock.day() != day) {
            day = clock.day();
            place.newDay();
            String bill = bills.newDay(day, wallet);
            if (!bill.isEmpty()) place.notice(bill);
        }
        upgrades.signals().forEach(s -> place.signal(s, true));
        deliver(place, hours);
        if (!auto && (task == null || !task.ordered) || place.viewing()) return;
        if (patience > 0) {
            if (!place.moving()) patience -= seconds;
            return;
        }
        if (task != null && !task.ordered && !allowed(task.id)) task = null; // lịch đã sang khung khác
        if (task != null && task.used && task.posed && (task.left -= hours) <= 0) {
            previous = task.id;
            String next = activity(task.id).text("then", ""); // việc nối việc: nhận cơm xong thì ngồi ăn
            task = next.isEmpty() ? null : start(next);
            if (task != null) task.ordered = true;
        }
        if (place.moving()) return;
        if (task == null && auto) task = choose();
        if (task != null) carry(place, hero, world, bounds, seconds);
    }

    /** Bước tiếp theo của việc đang làm: chỉnh công tắc, tới chỗ, rồi vào dáng. */
    private void carry(Room place, Hero hero, CollisionWorld world, List<Double> bounds, double seconds) {
        JsonView activity = activity(task.id);
        String target = activity.text("use", ""), pose = activity.text("pose", "");
        JsonView now = block();
        if (!task.used && !task.ordered && now != null && now.has("set")) { // công tắc, rèm đúng với khung giờ trước đã
            JsonView set = now.child("set");
            for (Object key : set.map().keySet()) {
                String id = (String) key;
                if (place.isOn(id) == set.flag(id, false)) continue;
                place.idle("");
                place.use(hero, world, bounds, id);
                return;
            }
        }
        if (!task.used) {
            task.used = true;
            place.idle("");
            if (activity.has("order")) delivery.order(activity.text("order", ""), wallet);
            if (!target.isEmpty() && !target.equals(place.posedOn())) {
                place.all(activity.flag("all", false) ? target : "");
                place.use(hero, world, bounds, target);
            }
            return;
        }
        if (task.posed) return;
        if (activity.flag("stays", true) && !target.equals(place.posedOn())) {
            // đi chưa tới (bị kẹt, đường chắn): chờ một lát rồi bỏ, chọn việc khác
            if ((task.waited += seconds) > 8) {
                previous = task.id;
                task = null;
            }
            return;
        }
        task.posed = true;
        if (!pose.isEmpty()) place.idle(hero, pose);
    }

    private void live(double hours) {
        JsonView restore = task != null && task.posed && activity(task.id).has("restore") ? activity(task.id).child("restore") : null;
        needs.replaceAll((id, value) -> {
            double rate = doc.child("needs").child(id).number("perHour", -3) + upgrades.perHour(id);
            if (restore != null) rate += restore.number(id, 0);
            return Math.max(0, Math.min(100, value + rate * hours));
        });
    }

    /** Làm việc có "pay" thì ra tiền theo giờ game. */
    private void work(double hours) {
        if (task == null || !task.posed) return;
        earned += activity(task.id).number("pay", 0) * hours;
        int whole = (int) earned;
        earned -= whole;
        wallet.earn(whole);
    }

    private JsonView activity(String id) {
        JsonView all = doc.child("activities");
        if (!all.has(id)) throw new IllegalArgumentException("Không có việc '" + id + "', chọn một trong " + all.map().keySet());
        return all.child(id);
    }

    /** Khung giờ hiện tại trong lịch; khung vắt qua nửa đêm thì from lớn hơn to. */
    private JsonView block() {
        double hour = clock.hour();
        for (JsonView b : doc.children("schedule")) {
            double from = GameClock.parse(b.text("from", "0:00")), to = GameClock.parse(b.text("to", "0:00"));
            if (from <= to ? hour >= from && hour < to : hour >= from || hour < to) return b;
        }
        return null;
    }

    private boolean allowed(String id) {
        JsonView now = block();
        return now == null || now.list("do").contains(id);
    }

    /** Chấm điểm mỗi việc của khung giờ rồi bốc ngẫu nhiên trong ba việc đầu, để không giống cái máy. */
    private Task choose() {
        JsonView now = block();
        List<String> ids = now == null ? doc.child("activities").map().keySet().stream().map(String::valueOf).toList()
                : now.list("do").stream().map(String::valueOf).toList();
        record Scored(String id, double score) { }
        List<Scored> scored = new ArrayList<>();
        for (String id : ids) {
            if (ids.size() > 1 && id.equals(previous)) continue;
            JsonView a = activity(id);
            if (!wanted(a)) continue;
            double score = a.number("weight", 1);
            if (a.has("restore")) {
                JsonView restore = a.child("restore");
                for (Object key : restore.map().keySet()) {
                    Double level = needs.get((String) key);
                    if (level != null) score += restore.number((String) key, 0) * (100 - level) / 400;
                }
            }
            if (a.has("below")) { // việc giải cơn thiếu: càng thiếu càng gấp
                JsonView below = a.child("below");
                for (Object key : below.map().keySet())
                    score += (below.number((String) key, 0) - needs.getOrDefault((String) key, 100.0)) / 8;
            }
            if (score > 0) scored.add(new Scored(id, score));
        }
        if (scored.isEmpty()) return null;
        scored.sort(Comparator.comparingDouble(Scored::score).reversed());
        List<Scored> best = scored.subList(0, Math.min(3, scored.size()));
        double r = random.nextDouble() * best.stream().mapToDouble(Scored::score).sum();
        for (Scored s : best) if ((r -= s.score) <= 0) return start(s.id);
        return start(best.getFirst().id);
    }

    /** Việc có điều kiện: "below" là chỉ làm khi nhu cầu đã xuống thấp, đặt món thì phải đủ tiền và chưa có đơn. */
    private boolean wanted(JsonView activity) {
        if (activity.has("order") && (delivery.pending() || wallet.balance() < activity.number("cost", 0))) return false;
        if (!activity.has("below")) return true;
        JsonView below = activity.child("below");
        for (Object key : below.map().keySet())
            if (needs.getOrDefault((String) key, 100.0) >= below.number((String) key, 0)) return false;
        return true;
    }

    /** Đơn đặt món đi tiếp: chuông, gọi nhắc, bỏ về. Đang tự sống mà không bận ngủ thì xuống nhận. */
    private void deliver(Room place, double hours) {
        Delivery.Event event = delivery.tick(hours);
        place.signal("shipper", delivery.atDoor());
        if (event == Delivery.Event.NONE) return;
        place.notice(delivery.line(event, event.name()));
        if (event == Delivery.Event.LEFT || !auto) return;
        String fetch = doc.child("delivery").text("activity", "");
        if (fetch.isEmpty() || task != null && (task.id.equals(fetch) || !activity(task.id).flag("wakes", true))) return;
        task = start(fetch);
        task.ordered = true;
        place.idle("");
    }

    private Task start(String id) { return new Task(id, activity(id).number("hours", 1)); }

    /** Bảo làm ngay một việc. */
    public String perform(Room place, String id) {
        need();
        String name = activity(id).text("name", id);
        task = start(id);
        task.ordered = true;
        patience = 0;
        place.idle("");
        return "Đi " + name;
    }

    public String doing() { return task == null ? "" : activity(task.id).text("name", task.id); }

    public String describe() {
        need();
        StringBuilder out = new StringBuilder(String.format("Ngày %d, %s (1 giây = %s phút game); %s", clock.day(), clock.text(), clock.speed(),
                !auto ? "đang tắt tự sống" : task != null ? "đang " + doing() : patience > 0 ? "đợi lệnh" : "rảnh"));
        needs.forEach((id, value) -> out.append(String.format("; %s %d", doc.child("needs").child(id).text("name", id), Math.round(value))));
        return out.toString();
    }

    private void need() {
        if (doc == null) throw new IllegalArgumentException("Phòng này không khai cuộc sống (mục life trong data/room)");
    }

    /** Phần gửi cho trình duyệt mỗi nhịp; curtains: mã công tắc rèm đang bật. */
    public Map<String, Object> frame(Room place) {
        if (doc == null) return null;
        String curtain = room != null && room.has("daylight") ? room.child("daylight").text("curtain", "rem") : "rem";
        return Json.object("time", clock.text(), "day", clock.day(), "doing", doing(), "wallet", wallet.balance(),
                "needs", needs.entrySet().stream().map(e -> Json.object("name", doc.child("needs").child(e.getKey()).text("name", e.getKey()), "value", Math.round(e.getValue()))).toList(),
                "order", delivery.pending() ? delivery.describe() : "", "menu", delivery.menu(), "bills", bills.describe(clock.day()), "debt", bills.debt(), "shop", upgrades.list(),
                "light", Daylight.at(room, clock.hour(), place.isOn(curtain)));
    }
}

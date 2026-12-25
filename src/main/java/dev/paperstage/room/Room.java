package dev.paperstage.room;

import dev.paperstage.actor.body.Grasp;
import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.BodyAnimator;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.body.Pins;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.math.Noise;
import dev.paperstage.math.Vec3;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.GridPath;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.scene.Hero;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.Supplier;

/**
 * Căn phòng tương tác: đồ vật dùng được, ngồi và nằm, công tắc, đi tới chỗ bấm, hút thuốc và những cử chỉ tự phát.
 * Ngồi, nằm, bật tắt, cầm đồ đều là hành động từng bước (data/behavior/acts.json) do ActPlayer diễn, xếp hàng làm lần lượt.
 * Mọi thứ đọc từ data/room/&lt;tên map&gt;.json; engine không biết trước phòng có gì.
 */
public final class Room {
    private static final double REACH = 0.7;
    private static final double SMOKE_SECONDS = 24;
    private static final double ASH_SECONDS = 9;
    /** Đặt đồ xuống được khi chỗ đặt cách người chừng này (mét), xa hơn thì cất vào túi. */
    private static final double ARM_REACH = 0.95;
    private static final double STANDING_PULL = 0.12;
    /** Mỗi lần liếc món trên tay kéo dài chừng này. */
    private static final double GLANCE_SECONDS = 2.6;
    /** Gần mắt hơn chừng này (cm) thì không nhìn nữa. */
    private static final double TOO_CLOSE = 24;

    /** Hành động đang diễn và việc phải ghi nhận khi nó xong. */
    private record Running(ActPlayer player, boolean leaving, Runnable after) { }

    private JsonView acts;
    private final Props props = new Props();
    private final Leaves leaves = new Leaves();
    private final Map<String, Integer> said = new HashMap<>();       // đã chạm vào món này mấy lần
    private String voice = "";
    private double voiceLeft;
    private double still, restless = 5;                              // đứng yên bao lâu rồi, bao lâu thì cựa mình
    private final Deque<Supplier<Running>> jobs = new ArrayDeque<>();
    private Running running;
    private double settle, pull = STANDING_PULL; // 0 đứng .. 1 đã tì hẳn; nhích ra khỏi đồ đạc bao nhiêu mét
    private JsonView doc;
    private String map = "";
    private final Set<String> on = new HashSet<>();
    private String wayOut = "", lastWay = ""; // cách đứng dậy được dặn trước, cách đã dùng lần trước
    private String posed = "";          // mã đồ vật đang ngồi hoặc nằm
    private List<Vec3> path = List.of();
    private String pending = "";
    private String panel = "", panelType = "";
    private long panelNumber, noteNumber;
    private boolean viewing;
    private Runnable seated; // việc chờ tới lúc ngồi yên vào ghế mới làm
    private String resume = ""; // dáng đang giữ trước khi phản ứng, hết phản ứng thì về lại
    private String note = "";
    private String variant = "", lastVariant = "";
    private boolean forced;             // dáng do người chơi hay màn hình đang mở chỉ định
    private double variantLeft, smoke, ash, stuck, clock, strideX, strideY;
    private final Random random = new Random(7);
    private final Map<String, Playing> playing = new HashMap<>();
    private String lastMood = "";       // vẻ mặt của việc vừa xong, còn đọng lại một lúc
    private double lingering;
    private boolean engaged;            // phòng đang cầm dáng của nhân vật
    private boolean paused;             // đang soi nhân vật ở xưởng diễn xuất
    /** Mặt sàn đang đi, để tự đi lấy đồ rồi quay lại. */
    private record Floor(CollisionWorld world, List<Double> bounds) { }
    private Floor floor;
    private double watching;            // 0..1 đang chăm chú nhìn món trên tay hay chỗ dáng này cần nhìn
    private Vec3 watchedAt;
    private boolean errand;             // đang đi lấy hay cất một món, xong mới làm việc xếp hàng kế tiếp
    private House house;
    private Household household;
    private final Set<String> signals = new HashSet<>();            // chuyện đang diễn ra làm cảnh đổi: chuông cửa, ấm đang sôi...
    private final Map<String, Integer> progress = new HashMap<>();   // việc nhiều bước đang tới bước nào
    private double waiting, eating;                                  // giây còn phải chờ của một bước, của bữa ăn
    private String whole = "";                                       // việc nhiều bước được nhờ làm một mạch

    public void bind(Household value) { household = value; }

    /** Lời nhắc từ ngoài phòng (chuông cửa, shipper gọi). */
    public void notice(String text) { say(text); }

    public void signal(String name, boolean value) {
        if (value) signals.add(name);
        else signals.remove(name);
    }

    /** Sang ngày mới: những dấu vết "daily" (đã dọn rác) trở lại như cũ. */
    public void newDay() {
        if (doc == null || !doc.has("signals")) return;
        JsonView rules = doc.child("signals");
        for (Object key : rules.map().keySet()) if (rules.child((String) key).flag("daily", false)) signals.remove((String) key);
    }

    /** Việc nhiều bước nào được làm một mạch; rỗng là người chơi tự bấm từng bước. */
    public void all(String id) { whole = id; }

    /** Những người có "cast" (hồ sơ nhân vật) đang được diễn viên thật đứng thế, nên hình giấy phải ẩn. */
    private Set<String> stood = Set.of();

    public void standIn(Set<String> ids) { stood = ids; }

    /** Những người đứng yên trên map đang có mặt ở khu này: "cast" là hồ sơ, "face" hướng mặt (độ, 0 nhìn ra máy quay), "act" việc đang làm. */
    public List<dev.paperstage.scene.Crowd.Place> people() {
        List<dev.paperstage.scene.Crowd.Place> out = new java.util.ArrayList<>();
        for (var entry : objects().entrySet()) {
            JsonView o = entry.getValue();
            if (!o.has("cast") || !present(entry.getKey()) || !zoneOf(o).equals(zone)) continue;
            double[] at = o.numbers("at");
            out.add(new dev.paperstage.scene.Crowd.Place(entry.getKey(), List.of(o.text("cast", "")), new Vec3(at[0], at[1], 0), 0, 0, o.number("face", 0), o.text("act", ""), o.has("holds") ? o.child("holds").map() : Map.of(), o.text("feel", "")));
        }
        return out;
    }

    /** Hồ sơ những người đứng quanh đây trong tầm reach, để dựng và tải sẵn trước khi tới nơi. */
    public Set<String> cast(Vec3 here, double reach) {
        Set<String> out = new java.util.LinkedHashSet<>();
        people().stream().filter(p -> Math.hypot(p.at().x() - here.x(), p.at().y() - here.y()) < reach).forEach(p -> out.addAll(p.cast()));
        return out;
    }

    /** "gone": mốc làm món này mất hẳn (tiệm dẹp, người ta dọn đi), kể cả người lẽ ra còn đứng đó. */
    /** Hết chuyện ("gone") hay đang có mặt ở chỗ khác ("elsewhere": mã người đó ở chỗ kia) thì không đứng đây. */
    private boolean gone(JsonView o) {
        return o.has("gone") && household != null && household.seen(o.text("gone", "")) || o.has("elsewhere") && offers(o.text("elsewhere", ""));
    }

    /** Người đứng yên khai trong phòng, không phải người đi đường (họ tự né mình). */
    public boolean fixed(String key) { return objects().containsKey(key); }

    /** Ai trên map đang nói đoạn này; rỗng là không có mặt ai. */
    public String speaker(String talk) {
        for (var entry : objects().entrySet()) if (entry.getValue().has("cast") && entry.getValue().text("talk", "").equals(talk) && present(entry.getKey())) return entry.getKey();
        return "";
    }

    /** Người này có đang đứng trên map không (kể cả khi đã hết chuyện mà vẫn ở lại). */
    public boolean present(String id) {
        if (!objects().containsKey(id)) return false;
        JsonView o = object(id);
        return available(o) || !gone(o) && o.flag("stays", false) && (!o.has("after") || household != null && household.seen(o.text("after", "")));
    }

    public double[] spot(String id) { return object(id).numbers("at"); }

    /** Công tắc đang bật cùng các chuyện đang diễn ra. */
    private Set<String> lit() {
        Set<String> out = new HashSet<>(on);
        out.addAll(signals);
        if (posed() && object(posed).has("signal")) out.add(object(posed).text("signal", ""));
        return out;
    }

    /** "when": chỉ có khi chuyện đó đang diễn ra; "unless": hết khi chuyện đó đã xảy ra. */
    boolean available(JsonView o) {
        if (o.has("after") && (household == null || !household.seen(o.text("after", "")))) return false;
        if (o.has("until") && household != null && household.seen(o.text("until", ""))) return false;
        if (gone(o)) return false;
        return (!o.has("when") || signals.contains(o.text("when", ""))) && (!o.has("unless") || !signals.contains(o.text("unless", "")));
    }

    /** Món này đang có mặt và dùng được không: bản đồ hỏi trước khi mời đi. */
    public boolean offers(String id) { return objects().containsKey(id) && available(object(id)); }

    /** Đồ vật đầu tiên trong danh sách đang dùng được; nằm ở khu khác trong nhà thì trả cái cửa dẫn qua đó. */
    public String wayTo(List<String> candidates) {
        for (String id : candidates) {
            if (!offers(id)) continue;
            String there = zoneOf(object(id));
            if (there.equals(zone)) return id;
            String door = house.nextDoor(zone, there, objects());
            if (!door.isEmpty()) return door;
        }
        return "";
    }

    /** Chỗ đứng để dùng một đồ vật. */
    public Vec3 approach(String id) { return standPoint(object(id)); }

    /** Đường đi bộ giữa hai điểm, né đồ, biết leo cầu thang. */
    public List<Vec3> path(CollisionWorld world, List<Double> bounds, Vec3 from, Vec3 to) { return route(world, area(bounds), from, to); }

    /** Tấm biển của một đồ vật: mã, tên, việc làm được và chỗ treo nhãn (đỉnh khối bao). */
    public Map<String, Object> sign(String id) {
        JsonView o = object(id);
        double[] at = o.numbers("at"), size = o.has("size") ? o.numbers("size") : new double[]{0, 0, 1};
        return Json.object("id", id, "name", o.text("name", id), "verb", o.text("verb", ""),
                "at", List.of(at[0], at[1], (at.length > 2 ? at[2] : 0) + Math.min(1.35, size[2])));
    }

    /** Các lối đi của khu đang đứng: cửa, cầu thang, chỗ qua map khác. */
    public List<Object> exits() {
        List<Object> out = new ArrayList<>();
        for (Map.Entry<String, JsonView> e : objects().entrySet()) {
            JsonView o = e.getValue();
            if ((o.has("to") || o.text("action", "").equals("travel")) && zoneOf(o).equals(zone) && available(o)) out.add(sign(e.getKey()));
        }
        return out;
    }

    private JsonView consumable() {
        JsonView thing = props.right().isEmpty() ? null : props.thing(props.right());
        return thing != null && thing.has("consume") ? thing : null;
    }

    private void restore(JsonView from) {
        if (household == null || !from.has("restore")) return;
        JsonView all = from.child("restore");
        for (Object key : all.map().keySet()) household.restore((String) key, all.number((String) key, 0));
    }

    /** Xong một bước: đổi cảnh, giữ dáng và chờ; bước cuối thì được bù nhu cầu và cầm thành quả lên. */
    private void advance(Hero hero, String id) {
        JsonView o = object(id);
        List<JsonView> steps = o.children("steps");
        int i = progress.getOrDefault(id, 0);
        JsonView step = steps.get(i);
        if (step.has("on")) step.list("on").forEach(v -> signals.add(String.valueOf(v)));
        if (step.has("off")) step.list("off").forEach(v -> signals.remove(String.valueOf(v)));
        waiting = step.number("seconds", 0);
        String pose = step.text("pose", ""), words = step.text("note", "");
        if (!pose.isEmpty()) react("", waiting, pose);
        if (!words.isEmpty()) say(words);
        if (i + 1 < steps.size()) {
            progress.put(id, i + 1);
            if (whole.equals(id)) jobs.add(() -> {
                perform(hero, id);
                return null;
            });
            return;
        }
        progress.remove(id);
        whole = "";
        jobs.add(() -> {
            restore(o);
            String made = o.text("gives", "");
            if (!made.isEmpty()) props.take(made, true);
            return null;
        });
    }

    /** Người chơi giành lại quyền giữa lúc đang làm dở: thôi chờ, mở lại những gì đang che. */
    private void interrupt() {
        whole = "";
        if (waiting <= 0) return;
        waiting = 0;
        jobs.clear();
        variant = "";
        forced = false;
        variantLeft = 0;
        objects().values().forEach(o -> {
            if (o.has("reset")) o.list("reset").forEach(v -> signals.remove(String.valueOf(v)));
        });
    }
    private String zone = "";            // khu trong nhà đang đứng
    private Runnable onward;             // việc làm tiếp sau khi qua cửa
    private String begin = "";          // dáng mở màn: vào phòng là đang ngồi sẵn

    /** Gọi khi đổi map hoặc dữ liệu; source null nghĩa là map này không phải phòng. */
    public void load(String mapId, JsonView source, JsonView actSource, JsonView houseSource) {
        house = houseSource == null ? null : new House(houseSource);
        if (!mapId.equals(map)) zone = house == null ? "" : house.home();
        boolean fresh = !mapId.equals(map);
        map = mapId;
        doc = source;
        acts = actSource;
        props.load(source);
        leaves.load(source == null || !source.has("objects") ? null : source.child("objects"));
        if (!fresh) return;
        reset();
        on.clear();
        if (doc != null) objects().forEach((id, o) -> {
            if (!o.flag("start", false)) return;
            on.add(id);
            if (o.has("leaf")) leaves.preset(o);
        });
        begin = doc == null ? "" : doc.text("begin", "");
    }

    /** Đưa phòng về lúc mở màn: nhân vật bị đặt lại chỗ thì không còn ngồi hay nằm nữa. */
    public void restart() {
        reset();
        begin = doc == null ? "" : doc.text("begin", "");
    }

    private void reset() {
        signals.clear();
        leaves.shut();
        said.clear();
        voice = "";
        progress.clear();
        waiting = eating = 0;
        whole = "";
        jobs.clear();
        errand = false;
        running = null;
        props.reset();
        forced = false;
        settle = 0;
        pull = STANDING_PULL;
        posed = pending = panel = panelType = note = variant = "";
        path = List.of();
        smoke = ash = variantLeft = 0;
        viewing = false;
        resume = "";
        seated = null;
        onward = null;
        zone = house == null ? "" : house.home();
    }

    public boolean active() { return doc != null; }
    public boolean paused() { return paused; }

    public String pause(boolean value) {
        if (paused && !value) restart();
        paused = value;
        return value ? "Phòng tạm nghỉ, nhân vật để cho bạn điều khiển" : "Phòng chơi tiếp";
    }

    public boolean posed() { return !posed.isEmpty(); }
    /** Khu trong nhà đang đứng; rỗng là phòng không chia khu. */
    public String zone() { return zone; }

    /** Sương mù của khu đang đứng; null là không che. */
    public JsonView veil() { return house == null || doc == null ? null : house.fog(zone); }

    /** Vùng đi được của khu đang đứng. */
    public List<Double> area(List<Double> fallback) { return house == null ? fallback : house.area(zone, fallback); }

    /** Mô hình thuộc khu khác, không gửi đi vẽ. */
    public Set<String> unseen(Iterable<String> placed) { return house == null ? Set.of() : house.unseen(zone, placed); }

    private String zoneOf(JsonView o) { return house == null ? "" : o.text("zone", house.home()); }

    private List<Vec3> route(CollisionWorld world, List<Double> bounds, Vec3 from, Vec3 to) {
        return house == null ? new GridPath(world, bounds).find(from, to) : house.route(zone, world, bounds, from, to);
    }
    /** Đồ vật đang ngồi, nằm lên; rỗng là đang đứng. */
    public String posedOn() { return posed; }
    public boolean isOn(String id) { return on.contains(id); }
    /** Người chơi đang xem một màn hình của phòng. */
    public boolean viewing() { return viewing; }
    /** Đang giữa một hành động (kéo ghế, ngồi xuống, với tay...). */
    public boolean busy() { return running != null || errand || waiting > 0 || !jobs.isEmpty(); }
    /** Còn đang đi hay đang làm: chưa nên giao việc mới. */
    public boolean moving() { return busy() || !path.isEmpty() || !pending.isEmpty(); }
    public Set<String> loose() {
        Set<String> out = new HashSet<>(props.loose());
        out.addAll(leaves.models());
        return out;
    }

    /** Khung vẽ của một mô hình đã đặt, tính cả cánh cửa đang xoay. */
    public dev.paperstage.math.Affine turned(String placement, dev.paperstage.math.Affine frame) { return leaves.turn(placement, frame); }
    /** Vật đã đặt đang bị kéo lệch bao xa (mét); null là nó đang trên tay nhân vật. */
    public Vec3 shift(String placement) { return doc == null ? Vec3.ZERO : props.shift(placement); }

    private Map<String, JsonView> objects() {
        Map<String, JsonView> out = new java.util.LinkedHashMap<>();
        if (doc == null || !doc.has("objects")) return out;
        for (Object key : doc.child("objects").map().keySet()) out.put((String) key, doc.child("objects").child((String) key));
        return out;
    }

    private JsonView object(String id) {
        JsonView o = objects().get(id);
        if (o == null) throw new IllegalArgumentException("Phòng không có đồ vật '" + id + "'");
        return o;
    }

    private String poseKind() { return posed.isEmpty() ? "stand" : object(posed).text("pose", "sit"); }

    /** Những vật đã đặt đang bị giấu vì công tắc ở trạng thái kia. */
    public Set<String> hidden() {
        Set<String> out = new HashSet<>();
        objects().forEach((id, o) -> {
            String key = on.contains(id) ? "offModels" : "onModels";
            if (o.has(key)) o.list(key).forEach(v -> out.add(String.valueOf(v)));
        });
        // "model" là hình của người hay món đồ đó trên map: chưa tới lúc thì không có mặt, hết chuyện thì đi, trừ khi có "stays"
        Set<String> here = new HashSet<>(), away = new HashSet<>();
        objects().values().stream().filter(o -> o.has("model")).forEach(o -> (available(o) || !gone(o) && o.flag("stays", false) && (!o.has("after") || household != null && household.seen(o.text("after", ""))) ? here : away).add(o.text("model", "")));
        away.removeAll(here);
        out.addAll(away);
        for (String id : stood) if (objects().containsKey(id)) out.add(object(id).text("model", ""));
        if (doc != null && doc.has("signals")) {
            Set<String> lit = lit();
            JsonView rules = doc.child("signals");
            for (Object key : rules.map().keySet()) {
                JsonView rule = rules.child((String) key);
                String list = lit.contains((String) key) ? "hide" : "show"; // "show" là chỉ thấy khi đang diễn ra
                if (rule.has(list)) rule.list(list).forEach(v -> out.add(String.valueOf(v)));
            }
        }
        return out;
    }

    /** Một nhịp chơi: tự đi, giữ tư thế, chạy cử chỉ. move được gọi khi nhân vật còn đi bằng vật lý. */
    public void tick(Hero hero, MoveInput input, CollisionWorld world, double dt, java.util.function.Consumer<MoveInput> move) {
        engaged = true;
        clock += dt;
        leaves.tick(dt);
        if (voiceLeft > 0 && (voiceLeft -= dt) <= 0) voice = "";
        if (!begin.isEmpty()) {
            hero.teleport(standPoint(object(begin)));
            place(hero, begin);
            begin = "";
        }
        boolean keys = input.x() != 0 || input.y() != 0;
        if (keys) {
            dropErrand();
            path = List.of();
            pending = "";
            onward = null;
            interrupt();
            if (posed() && (running == null || !running.leaving())) leave(hero);
        }
        Actor actor = hero.actor();
        if (path.isEmpty()) errand = false;
        waiting -= Math.min(waiting, dt);
        while (running == null && !errand && waiting <= 0 && !jobs.isEmpty()) running = jobs.poll().get();
        if (running != null) running.player().hurry(keys);
        if (running != null && running.player().whole()) {
            strideX = strideY = 0;
            attend(actor, null, dt);
            running.player().tick(dt);
            settle = running.player().settle();
            pull = running.player().pull();
            feel(actor, dt);
            finish();
            smoulder(dt);
            return;
        }
        if (running != null) {
            running.player().tick(dt);
            finish();
        }
        if (posed()) {
            JsonView o = object(posed);
            settle += (o.number("settle", 1) - settle) * Math.min(1, dt * 6);
            pull += (o.number("pull", 0.5) - pull) * Math.min(1, dt * 6);
            if (actor != null) {
                actor.character().animator().face(o.number("face", 0));
                actor.update(dt, 0, 0, false, false);
            }
        } else {
            settle -= settle * Math.min(1, dt * 6);
            pull += (STANDING_PULL - pull) * Math.min(1, dt * 6);
            if (!path.isEmpty()) walk(hero, world, dt, move);
            else {
                move.accept(ease(input, dt));
                if (!pending.isEmpty() && running == null) arrive(hero);
            }
        }
        smoulder(dt);
        gesture(hero, dt);
        feel(actor, dt);
    }

    /** Nét mặt đi theo việc: bước đang làm trước, rồi dư âm của nó, rồi dáng đang giữ, sau cùng là vẻ thường ngày trong phòng. */
    private void feel(Actor actor, double dt) {
        String doing = running == null ? "" : running.player().mood();
        lingering -= dt;
        if (!doing.isEmpty()) {
            lastMood = doing;
            lingering = running.player().linger();
        } else if (lingering > 0) doing = lastMood;
        else {
            String kind = poseKind();
            JsonView now = entry(kind, variant), usual = doc.has("mood") ? doc.child("mood") : null;
            doing = smoke > 0 && usual != null && usual.has("smoke") ? usual.text("smoke", "")
                    : now != null && now.has("mood") ? now.text("mood", "") : usual == null ? "" : usual.text(kind, "");
        }
        if (actor != null) actor.performer().cue(doing);
    }

    private void finish() {
        if (!running.player().done()) return;
        Runnable after = running.after();
        running = null;
        after.run();
    }

    /** Diễn hành động tên này trên một đồ vật; không có trong dữ liệu thì làm thẳng phần việc của nó. */
    private Running play(Hero hero, String name, JsonView on, Vec3 origin, double facing, boolean leaving, String thing, Runnable use, Runnable after) {
        boolean known = hero.actor() != null && acts != null && acts.has(name);
        if (!known) {
            use.run();
            after.run();
            return null;
        }
        Act act = Act.read(acts.child(name), hero.actor().catalog());
        ActPlayer.Events events = new ActPlayer.Events() {
            @Override
            public void take(String hand) { props.take(thingFor(hand), !hand.startsWith("left")); }

            @Override
            public void put(String hand) { props.put(!hand.startsWith("left")); }

            @Override
            public void use() { use.run(); }

            /** "right", "left" là món của hành động; "left:bat_lua" là một món gọi đích danh. */
            private String thingFor(String hand) {
                int i = hand.indexOf(':');
                return i < 0 ? thing : hand.substring(i + 1);
            }
        };
        return new Running(new ActPlayer(act, hero, props, on, origin, facing, settle, pull, events), leaving, after);
    }

    /** Rời chế độ chơi (sang xưởng nhân vật, dựng map, cắt cảnh): trả nhân vật về như thường. */
    public void release(Hero hero) { release(hero, true); }

    /** Cắt cảnh tự đặt chỗ đứng cho diễn viên thì không dời họ nữa (step = false). */
    public void release(Hero hero, boolean step) {
        if (!engaged) return;
        engaged = false;
        if (step && posed()) hero.teleport(standPoint(object(posed)));
        reset();
        if (hero.actor() == null) return;
        hero.actor().control(Control.NONE);
        hero.actor().hold(null, null);
        hero.actor().performer().cue("");
        hero.actor().heading(null);
    }

    private void walk(Hero hero, CollisionWorld world, double dt, java.util.function.Consumer<MoveInput> move) {
        Vec3 at = hero.body().position();
        while (!path.isEmpty() && flat(at, path.getFirst()) < (path.size() > 1 ? 0.12 : 0.025)) path = new ArrayList<>(path.subList(1, path.size()));
        if (path.isEmpty()) {
            move.accept(ease(MoveInput.NONE, dt));
            return;
        }
        Vec3 to = path.getFirst();
        double dx = to.x() - at.x(), dy = to.y() - at.y(), far = Math.hypot(dx, dy);
        double k = path.size() == 1 ? Math.min(1, far * 2.6 + 0.08) : 1;
        move.accept(ease(new MoveInput(dx / far * k, dy / far * k, false, false), dt));
        // Kẹt ở góc thì bỏ cuộc thay vì dậm chân mãi.
        double moved = Math.hypot(hero.body().position().x() - at.x(), hero.body().position().y() - at.y());
        stuck = moved < 0.0008 ? stuck + dt : 0;
        if (stuck > 0.6) {
            path = List.of();
            stuck = 0;
        }
    }

    /** Cất bước và dừng chân từ từ, không vọt đi hay khựng lại. */
    private MoveInput ease(MoveInput wanted, double dt) {
        double k = 1 - Math.exp(-dt * 11);
        strideX += (wanted.x() - strideX) * k;
        strideY += (wanted.y() - strideY) * k;
        if (wanted.x() == 0 && wanted.y() == 0 && Math.hypot(strideX, strideY) < 0.02) strideX = strideY = 0;
        return new MoveInput(strideX, strideY, wanted.run(), wanted.jump());
    }

    private Vec3 standPoint(JsonView o) {
        double[] p = o.has("stand") ? o.numbers("stand") : o.numbers("at");
        return new Vec3(p[0], p[1], p.length > 2 ? p[2] : 0);
    }

    private static double flat(Vec3 a, Vec3 b) { return Math.hypot(a.x() - b.x(), a.y() - b.y()); }

    /** Đi tới một điểm trên sàn. */
    public String go(Hero hero, CollisionWorld world, List<Double> bounds, double x, double y) {
        need();
        onward = null;
        List<Double> area = area(bounds);
        floor = new Floor(world, area);
        dropErrand();
        if (posed() || busy()) {
            if (posed()) leave(hero);
            jobs.add(() -> {
                go(hero, world, bounds, x, y);
                return null;
            });
            return String.format("Xong việc đang làm rồi đi tới %.2f,%.2f", x, y);
        }
        pending = "";
        Vec3 from = hero.body().position();
        path = route(world, area, from, new Vec3(x, y, 0));
        stuck = 0;
        return path.isEmpty() ? "Đã ở đó" : String.format("Đi qua %d chặng tới %.2f,%.2f", path.size(), path.getLast().x(), path.getLast().y());
    }

    /** Dùng một đồ vật: ở xa thì đi tới rồi mới làm. */
    public String use(Hero hero, CollisionWorld world, List<Double> bounds, String id) {
        need();
        seated = null;
        onward = null;
        JsonView o = object(id);
        String name = o.text("name", id);
        if (o.has("requires") && !poseKind().equals(o.text("requires", ""))) return say("Ngồi vào ghế đã rồi mới dùng được " + name);
        if (posed.equals(id)) return stand(hero, "");
        if (!available(o)) return say("Chưa có gì ở đó");
        if (consumable() != null && !o.text("needs", "").isEmpty()) return say("Đang cầm đồ ăn, ngồi xuống ăn đã");
        if (o.has("requires")) return perform(hero, id);
        List<Double> area = area(bounds);
        floor = new Floor(world, area);
        dropErrand();
        if (posed() || busy()) {
            if (posed()) leave(hero);
            jobs.add(() -> {
                use(hero, world, bounds, id);
                return null;
            });
            return "Xong việc đang làm rồi tới " + name;
        }
        if (!zoneOf(o).equals(zone)) { // khác khu: qua cửa trước đã, rồi mới tới đó
            String door = house.nextDoor(zone, zoneOf(o), objects());
            if (door.isEmpty()) return say("Không có lối tới " + name);
            use(hero, world, bounds, door);
            onward = () -> {
                Runnable then = seated; // việc hẹn lúc ngồi yên phải giữ qua lần đi này
                use(hero, world, bounds, id);
                seated = then;
            };
            return "Đi tới " + name;
        }
        Vec3 goal = standPoint(o);
        String bring = o.text("bring", ""), held = props.right();
        boolean back = props.placed(held) && !held.equals(bring);
        // đang cầm đồ ăn thì không đi lấy gì thêm: tay bận, lấy không được mà cứ thử lại mãi
        boolean fetch = consumable() == null && !back && !bring.isEmpty() && !held.equals(bring) && flat(standPoint(props.spot(bring)), goal) > REACH;
        if (back || fetch) { // cất hoặc lấy món đó trước, rồi mới tới đây
            approach(hero, back ? held : bring);
            hold(hero, back ? "" : bring);
            jobs.add(() -> {
                use(hero, world, bounds, id);
                return null;
            });
            return (back ? "Đi cất " : "Đi lấy ") + props.thing(back ? held : bring).text("name", "đồ") + " rồi tới " + name;
        }
        if (flat(hero.body().position(), goal) <= (o.has("enter") || o.has("act") ? 0.12 : REACH)) {
            path = List.of(); // vừa qua cửa còn đang bước vô mà đã tới nơi: thôi bước, kẻo nằm xuống rồi còn treo một chặng đi
            return perform(hero, id);
        }
        path = route(world, area, hero.body().position(), goal);
        pending = id;
        stuck = 0;
        return path.isEmpty() ? perform(hero, id) : "Đang đi tới " + name;
    }

    /** Đi tới chỗ món đồ đang nằm rồi quay mặt về nó. Chưa biết mặt sàn, đang ngồi nằm hay đã đứng gần thì thôi. */
    private void approach(Hero hero, String id) {
        if (posed() || floor == null || !props.placed(id)) return;
        jobs.add(() -> {
            if (reachable(hero, id)) return null;
            path = route(floor.world(), floor.bounds(), hero.body().position(), standPoint(props.spot(id)));
            stuck = 0;
            errand = !path.isEmpty();
            return null;
        });
        jobs.add(() -> {
            JsonView thing = props.thing(id);
            Vec3 at = hero.body().position();
            return play(hero, thing.text("approach", ""), thing, at, bearing(at, props.spot(id).vector("at")), false, id, () -> { }, () -> { });
        });
    }

    /** Người chơi đổi ý giữa đường: thôi việc đang đi lấy. */
    private void dropErrand() {
        if (!errand) return;
        errand = false;
        path = List.of();
        jobs.clear();
    }

    private static double bearing(Vec3 from, Vec3 to) { return Math.toDegrees(Math.atan2(to.y() - from.y(), from.x() - to.x())); }

    /** Đứng yên tại chỗ mà với tới món này được: đồ bỏ túi thì lúc nào cũng được. */
    private boolean reachable(Hero hero, String id) {
        return !props.placed(id) || props.right().equals(id) || flat(hero.body().position(), props.spot(id).vector("at")) < ARM_REACH;
    }

    private void arrive(Hero hero) {
        String id = pending;
        pending = "";
        if (flat(hero.body().position(), standPoint(object(id))) <= REACH + 0.3) perform(hero, id);
    }

    private String perform(Hero hero, String id) {
        JsonView o = object(id);
        String name = o.text("name", id);
        if (o.text("action", "panel").equals("door")) {
            jobs.add(() -> { // với tay nắm cửa, mở ra; lối không có cửa thì chỉ nhìn đường rồi bước
                Vec3 at = hero.body().position();
                Vec3 aim = o.has("grips") ? props.grip(o, "tay").at() : o.vector("at");
                String act = o.text("act", "") + (props.right().isEmpty() || !o.has("grips") ? "" : "_trai"); // tay phải bận thì mở bằng tay trái
                return play(hero, act, o, at, bearing(at, aim), false, "", () -> leaves.open(o), () -> { });
            });
            jobs.add(() -> {
                JsonView to = o.child("to");
                zone = to.text("zone", house.home());
                hero.teleport(to.vector("at"));
                if (hero.actor() != null) hero.actor().character().animator().face(to.number("face", 0));
                strideX = strideY = 0;
                if (to.has("door")) leaves.closeBehind(object(to.text("door", "")));
                if (to.has("step")) path = List.of(new Vec3(to.numbers("step")[0], to.numbers("step")[1], to.vector("at").z()));
                Runnable then = onward;
                onward = null;
                if (then != null) then.run();
                return null;
            });
            return "Qua " + name;
        }
        if (o.text("action", "panel").equals("pose")) {
            String doing = o.text("doing", o.text("pose", "sit").equals("lie") ? "nằm" : "ngồi");
            if (!o.has("enter")) {
                place(hero, id);
                return "Đang " + doing;
            }
            jobs.add(() -> {
                posed = id;
                return play(hero, o.text("enter", ""), o, seat(o), o.number("face", 0), false, "", () -> { }, () -> place(hero, id));
            });
            return "Chuẩn bị " + doing;
        }
        if (o.text("action", "panel").equals("steps")) {
            JsonView step = o.children("steps").get(progress.getOrDefault(id, 0));
            empty(hero);
            jobs.add(() -> {
                Vec3 at = hero.body().position();
                String act = step.text("act", "");
                if (act.isEmpty()) {
                    if (hero.actor() != null) hero.actor().character().animator().face(o.number("face", 0));
                    advance(hero, id);
                    return null;
                }
                return play(hero, act, o, at, bearing(at, props.grip(o, "tay").at()), false, "", () -> advance(hero, id), () -> { });
            });
            return step.text("name", name);
        }
        Runnable commit = () -> commit(id);
        if (!o.text("needs", "").isEmpty() && !o.text("action", "panel").equals("look")) { // phải cầm trên tay mới xem được
            hold(hero, o.text("needs", ""));
            if (o.has("view")) // ngắm món đang cầm một lúc rồi mới mở bảng xem
                jobs.add(() -> play(hero, o.text("view", ""), o, hero.body().position(), heading(hero), false, "", () -> { }, () -> { }));
            jobs.add(() -> {
                commit.run();
                return null;
            });
            return "Cầm " + name + " lên";
        }
        if (o.text("action", "panel").equals("look")) { // cầm lên ngắm một lúc rồi đặt lại
            hold(hero, o.text("needs", ""));
            jobs.add(() -> play(hero, o.text("view", ""), o, hero.body().position(), heading(hero), false, "", () -> { }, () -> { }));
            empty(hero);
            return o.text("verb", "Ngắm") + " " + name;
        }
        if (!o.has("act") || o.has("cast")) { // người đứng đó thì act là việc của họ (quạt lò, rửa chén), không phải của Khải
            if (o.has("idle") && !props.right().isEmpty()) { // cần cả hai tay
                empty(hero);
                jobs.add(() -> {
                    commit.run();
                    return null;
                });
            } else commit.run();
            return o.text("action", "panel").equals("toggle") ? name + (on.contains(id) ? ": bật" : ": tắt") : "Mở " + name;
        }
        empty(hero);
        jobs.add(() -> {
            Vec3 at = hero.body().position();
            return play(hero, o.text("act", ""), o, at, bearing(at, props.grip(o, o.text("aim", "tay")).at()), false, o.text("thing", ""), commit, () -> { });
        });
        return o.text("verb", "Dùng") + " " + name;
    }

    /** Kết quả của việc dùng một đồ vật: bật tắt công tắc hoặc mở màn hình xem. */
    private void commit(String id) {
        JsonView o = object(id);
        if (o.has("says")) murmur(id, o);
        if (o.text("action", "panel").equals("say")) return;
        if (o.text("action", "panel").equals("travel")) {
            if (household != null) household.travel(o.text("map", ""), o.text("cutscene", ""), o.numbers("arrive"));
            return;
        }
        if (o.text("action", "panel").equals("talk")) {
            if (household != null) household.talk(o.text("talk", ""));
            return;
        }
        if (o.text("action", "panel").equals("receive")) {
            String thing = household == null ? "" : household.receive();
            if (!thing.isEmpty()) props.take(thing, true);
            signals.remove(o.text("when", ""));
            return;
        }
        if (o.text("action", "panel").equals("toggle")) {
            if (!on.remove(id)) on.add(id);
            if (o.has("leaf")) leaves.set(o, on.contains(id));
            if (o.has("tells")) signals.add(o.text("tells", "")); // làm xong thì báo cho phòng, đồ khác dựa vào đó mà hiện hay ẩn
            return;
        }
        if (o.has("idle")) idle(o.text("idle", ""));
        open(o.text("panel", "note"), id);
    }

    /** Lời nhủ thầm khi chạm vào một món: mỗi lần một câu, hết thì giữ câu cuối. */
    private void murmur(String id, JsonView o) {
        List<?> says = o.list("says");
        int n = Math.min(said.merge(id, 1, Integer::sum), says.size());
        voice = o.text("who", "") + ": " + says.get(n - 1);
        voiceLeft = 1.8 + voice.length() * 0.055;
    }

    private static Vec3 seat(JsonView o) {
        double[] p = o.numbers("seat");
        return new Vec3(p[0], p[1], p[2]);
    }

    /** Đã ngồi hoặc nằm yên vào chỗ. */
    private void place(Hero hero, String id) {
        JsonView o = object(id);
        posed = id;
        path = List.of();
        settle = o.number("settle", 1);
        pull = o.number("pull", 0.5);
        hero.teleport(seat(o));
        variant = "";
        forced = false;
        variantLeft = 0;
        if (seated != null) {
            Runnable then = seated;
            seated = null;
            jobs.add(() -> {
                then.run();
                return null;
            });
        }
    }

    /** way: tên hành động đứng dậy muốn dùng; rỗng là chọn ngẫu nhiên trong mục leave của đồ vật. */
    public String stand(Hero hero, String way) {
        if (!posed()) return "Đang đứng sẵn";
        if (!way.isEmpty() && !ways(object(posed)).contains(way)) return "Không có cách đứng dậy '" + way + "', chọn một trong " + ways(object(posed));
        wayOut = way;
        leave(hero);
        return "Đang đứng dậy";
    }

    /** Bỏ những việc còn xếp hàng, cất đồ trên tay rồi đứng dậy. Đang dở tay thì xong nhịp đó đã. */
    private void leave(Hero hero) {
        eating = 0;
        jobs.clear();
        if (running != null && running.leaving()) return;
        empty(hero);
        jobs.add(() -> {
            if (!posed()) return null;
            JsonView o = object(posed);
            variant = "";
            forced = false;
            variantLeft = 0;
            return play(hero, wayOut(o), o, seat(o), o.number("face", 0), true, "", () -> { }, () -> {
                posed = "";
                if (!o.has("leave")) hero.teleport(standPoint(o));
            });
        });
    }

    private static List<String> ways(JsonView o) {
        return o.map().get("leave") instanceof List<?> many ? many.stream().map(String::valueOf).toList() : List.of(o.text("leave", ""));
    }

    /** Cách đứng dậy lần này: người chơi đã dặn thì theo, không thì bốc một cách khác lần trước. */
    private String wayOut(JsonView o) {
        List<String> all = ways(o), fresh = all.stream().filter(w -> !w.equals(lastWay)).toList();
        String way = !wayOut.isEmpty() ? wayOut : fresh.isEmpty() ? all.getFirst() : fresh.get(random.nextInt(fresh.size()));
        wayOut = "";
        return lastWay = way;
    }

    /** Hai tay phải trống: đang hút thì dụi, đang cầm gì thì để lại chỗ cũ. */
    private void empty(Hero hero) {
        jobs.add(() -> putAway(hero));
    }

    /** Cầm món này lên (đang cầm món khác thì cất trước); rỗng là chỉ cất. */
    private void hold(Hero hero, String thing) {
        jobs.add(() -> props.right().equals(thing) ? null : putAway(hero));
        if (thing.isEmpty()) return;
        jobs.add(() -> props.right().equals(thing) || consumable() != null ? null : handle(hero, "take", thing, () -> props.take(thing, true)));
    }

    private Running putAway(Hero hero) {
        String thing = props.right();
        if (thing.isEmpty() || consumable() != null) return null; // đồ ăn thì giữ trên tay tới khi ăn xong
        boolean lit = smoke > 0 && thing.equals(cigarette());
        smoke = 0;
        return handle(hero, "put", thing, () -> {
            props.put(true);
            if (lit) ash = ASH_SECONDS;
        });
    }

    private static double heading(Hero hero) { return hero.actor() == null ? 0 : hero.actor().character().animator().yaw(); }

    private String cigarette() { return doc.text("cigarette", ""); }

    /** Động tác tay với một món đồ: way là "take" hoặc "put"; chỗ để ở xa thì lấy ra, cất vào túi. */
    private Running handle(Hero hero, String way, String id, Runnable after) {
        JsonView thing = props.thing(id);
        if (thing == null) {
            after.run();
            return null;
        }
        if (way.equals("put") && props.placed(id)) props.settleNear(id, hero.body().position());
        boolean near = props.placed(id) || thing.has("grips") && flat(hero.body().position(), props.grip(thing, "vat").at()) < ARM_REACH;
        String act = thing.text(way, "");
        if (way.equals("put") && !near) act = thing.text("pocket", act);
        double facing = heading(hero);
        return play(hero, act, thing, hero.body().position(), facing, false, id, () -> { }, after);
    }

    /**
     * Bấm thẳng vào món đang cầm. Mục touch của món nói phải làm gì: { "use": đồ vật } mở xem đồ vật đó,
     * { "item": món túi đồ } như bấm trong túi, { "idle": { sit: dáng, ... } } làm một cử chỉ với nó.
     */
    public String touch(Hero hero) {
        need();
        String id = props.right();
        JsonView thing = id.isEmpty() ? null : props.thing(id);
        if (thing == null) return "Tay đang không cầm gì";
        String name = thing.text("name", id);
        JsonView touch = thing.has("touch") ? thing.child("touch") : null;
        if (touch == null || busy() && !touch.has("item")) return touch == null ? name : "Đang dở tay";
        if (touch.has("item")) return item(hero, touch.text("item", ""));
        if (touch.has("use")) {
            JsonView o = object(touch.text("use", ""));
            if (o.has("view")) jobs.add(() -> play(hero, o.text("view", ""), o, hero.body().position(), heading(hero), false, "", () -> { }, () -> { }));
            jobs.add(() -> {
                commit(touch.text("use", ""));
                return null;
            });
            return "Xem " + name;
        }
        JsonView entry = entry(poseKind(), touch.child("idle").text(poseKind(), ""));
        if (entry == null) return name;
        begin(entry, entry.number("seconds", 8));
        playing.remove(variant); // làm lại từ đầu cử chỉ
        return name;
    }

    private void begin(JsonView entry, double seconds) {
        variant = entry.text("pose", "");
        forced = false;
        variantLeft = seconds;
    }

    /** Màn hình đang xem vừa đóng: cất món đã lấy ra để xem, thôi gõ phím. */
    public String finished(Hero hero) {
        need();
        viewing = false;
        resume = "";
        if (forced) idle("");
        JsonView now = entry(poseKind(), variant);
        String kept = now == null ? "" : now.text("hold", "");
        if (smoke <= 0 && !props.right().isEmpty() && !props.right().equals(kept)) empty(hero);
        return "Đã cất";
    }

    private void open(String type, String id) {
        panelType = type;
        panel = id;
        panelNumber++;
        viewing = true;
    }

    private String say(String text) {
        note = text;
        noteNumber++;
        return text;
    }

    /** Mở một trò trong máy: chưa ngồi ghế thì ngồi đã, rồi giữ dáng tay của trò đó. */
    public String play(Hero hero, CollisionWorld world, List<Double> bounds, String game, String pose) {
        need();
        String screen = "", seat = "";
        for (Map.Entry<String, JsonView> e : objects().entrySet())
            if (e.getValue().text("panel", "").equals("computer")) {
                screen = e.getKey();
                seat = e.getValue().text("seat", "");
            }
        if (screen.isEmpty()) return "Phòng này không có máy tính";
        Runnable start = () -> {
            if (!pose.isEmpty()) idle(pose);
            open("computer", game);
        };
        if (posed.equals(seat)) {
            seated = null;
            jobs.add(() -> {
                start.run();
                return null;
            });
        } else {
            use(hero, world, bounds, seat);
            seated = start;
        }
        return "Mở " + game;
    }

    /** Nhân vật phản ứng với chuyện vừa xảy ra trong game: đổi nét mặt, có khi đổi dáng một lúc. */
    public String react(String mood, double seconds, String pose) {
        need();
        if (!mood.isEmpty()) {
            lastMood = mood;
            lingering = seconds;
        }
        if (!pose.isEmpty() && entry(poseKind(), pose) != null) {
            if (resume.isEmpty() && forced) resume = variant;
            variant = pose;
            forced = true;
            variantLeft = seconds;
            playing.remove(pose);
        }
        return "Phản ứng " + mood;
    }

    /** Dùng một món trong túi đồ. */
    public String item(Hero hero, String id) {
        need();
        JsonView items = doc.child("items");
        if (!items.has(id)) throw new IllegalArgumentException("Túi đồ không có '" + id + "'");
        JsonView item = items.child(id);
        String thing = item.text("thing", "");
        if (consumable() != null && !thing.isEmpty()) return say("Đang cầm đồ ăn, ngồi xuống ăn đã");
        if (props.placed(props.right())) approach(hero, props.right());
        if (item.text("kind", "").equals("smoke")) {
            if (poseKind().equals("lie")) return say("Đang nằm, ngồi dậy đã rồi hẵng hút");
            if (smoke > 0) {
                empty(hero);
                return say("Dụi thuốc vào gạt tàn");
            }
            hold(hero, thing);
            jobs.add(() -> {
                smoke = SMOKE_SECONDS;
                ash = 0;
                return null;
            });
            return say("Châm một điếu thuốc");
        }
        if (!thing.isEmpty()) hold(hero, thing);
        jobs.add(() -> {
            open(item.text("panel", "note"), id);
            return null;
        });
        return "Mở " + item.text("name", id);
    }

    /** Như idle, nhưng lấy món mà dáng đó cần, hoặc cất món đang cầm nếu không cần, rồi mới vào dáng. */
    public String idle(Hero hero, String pose) {
        need();
        JsonView wanted = entry(poseKind(), pose);
        if (wanted == null || wanted.text("hold", "").equals(props.right())) return idle(pose);
        hold(hero, wanted.text("hold", ""));
        jobs.add(() -> {
            idle(pose);
            return null;
        });
        return "Đi lấy đồ rồi giữ dáng " + pose;
    }

    /** Chọn cử chỉ kế tiếp của tư thế hiện tại, hoặc ép một tư thế để thử. */
    public String idle(String pose) {
        need();
        variant = pose;
        forced = !pose.isEmpty();
        variantLeft = pose.isEmpty() ? 0 : 3600;
        return pose.isEmpty() ? "Trở lại tự nhiên" : "Giữ dáng " + pose;
    }

    private JsonView entry(String kind, String pose) {
        JsonView idle = doc.has("idle") ? doc.child("idle") : null;
        if (idle == null || !idle.has(kind)) return null;
        return idle.children(kind).stream().filter(e -> e.text("pose", "").equals(pose)).findFirst().orElse(null);
    }

    /** Dáng cầm món đang có trên tay, khi dáng của cả người chưa lo việc đó. */
    private String carrying(String kind) {
        JsonView thing = props.right().isEmpty() ? null : props.thing(props.right()), now = entry(kind, variant);
        if (thing == null || forced || now != null && now.text("hold", "").equals(props.right())) return "";
        return thing.text("carry", "");
    }

    private String restingPose(String kind) {
        JsonView idle = doc.has("idle") ? doc.child("idle") : null;
        return idle == null || !idle.has(kind) ? "" : idle.children(kind).getFirst().text("pose", "");
    }

    private void smoulder(double dt) {
        if (smoke > 0) smoke -= dt;
        if (ash > 0) ash -= dt;
    }

    /** Lần đầu vào tư thế là dáng đầu tiên; sau đó chọn ngẫu nhiên theo trọng số. Dáng cần cầm đồ thì đi lấy đồ đã. */
    /** Đứng yên một lúc thì cựa mình (gãi đầu, thở dài...); cất bước là thôi ngay. */
    private void fidget(Hero hero, double dt) {
        if (posed() || !doc.has("idle") || !doc.child("idle").has("stand")) return;
        boolean walking = !path.isEmpty() || strideX != 0 || strideY != 0;
        if (walking && !variant.isEmpty() && !forced) {
            variant = "";
            variantLeft = 0;
        }
        if (walking || busy() || !variant.isEmpty() || !props.right().isEmpty() || smoke > 0) {
            still = 0;
            return;
        }
        if ((still += dt) < restless) return;
        still = 0;
        restless = 6 + random.nextDouble() * 8;
        choose(hero, "stand");
    }

    private void choose(Hero hero, String kind) {
        JsonView idle = doc.has("idle") ? doc.child("idle") : null;
        if (idle == null || !idle.has(kind)) return;
        boolean smoking = smoke > 0;
        List<JsonView> choices = idle.children(kind).stream().filter(c -> !smoking || !c.has("hold") && !c.has("handRight"))
                .filter(c -> !c.text("pose", "").equals(lastVariant)) // vừa làm xong thì không lặp lại ngay
                .filter(c -> !c.has("hold") || reachable(hero, c.text("hold", ""))).toList();
        if (choices.isEmpty()) return;
        JsonView pick = choices.getFirst();
        if (!variant.isEmpty() || !posed()) {
            double total = choices.stream().mapToDouble(c -> c.number("weight", 1)).sum(), r = random.nextDouble() * total;
            for (JsonView c : choices) {
                pick = c;
                if ((r -= c.number("weight", 1)) <= 0) break;
            }
        }
        JsonView chosen = pick;
        lastVariant = pick.text("pose", "");
        double seconds = pick.number("seconds", 6 + random.nextDouble() * 6);
        Supplier<Running> begin = () -> {
            begin(chosen, seconds);
            return null;
        };
        if (!smoking) hold(hero, chosen.text("hold", ""));
        jobs.add(begin);
    }

    private void gesture(Hero hero, double dt) {
        Actor actor = hero.actor();
        String kind = poseKind();
        fidget(hero, dt);
        if (smoke < 0) {
            smoke = 0;
            if (!busy()) jobs.add(() -> putAway(hero));
        }
        JsonView food = consumable();
        if (food != null && posed() && !kind.equals("lie") && !busy()) { // có chỗ ngồi là ăn
            JsonView meal = food.child("consume");
            if (eating <= 0) {
                eating = meal.number("seconds", 10);
                variant = meal.text("pose", "");
                forced = true;
                variantLeft = eating + 1;
                playing.remove(variant);
            } else if ((eating -= dt) <= 0) {
                restore(meal);
                props.put(true);
                variant = "";
                forced = false;
                variantLeft = 0;
            }
        }
        JsonView held = entry(kind, variant);
        if (held != null && held.has("hold") && !held.text("hold", "").equals(props.right())) {
            variant = ""; // món đồ của dáng này đã cất đi rồi
            variantLeft = 0;
        }
        variantLeft -= dt;
        if (variantLeft <= 0 && !resume.isEmpty()) {
            idle(resume);
            resume = "";
        }
        if (variantLeft <= 0 && !busy() && (carrying(kind).isEmpty() || props.placed(props.right())) && (posed() || !variant.isEmpty() || doc.has("idle") && doc.child("idle").has(kind))) {
            if (posed()) choose(hero, kind);
            else {
                variant = "";
                forced = false;
            }
        }
        if (actor == null) return;
        Map<Part, Playing> poses = new EnumMap<>(Part.class);
        Pins.Touch right = null, left = null;
        Vec3 look = null, study = heldInSight(actor);
        // giữa hai dáng (đang với lấy đồ) thì vẫn ngồi, nằm yên theo dáng nghỉ của đồ vật
        String shown = variant.isEmpty() && posed() ? object(posed).text("rest", restingPose(kind)) : variant;
        if (!shown.isEmpty()) {
            Playing body = playing(actor, shown);
            for (Part part : Part.values()) if (part != Part.FACE) poses.put(part, body);
            JsonView now = entry(kind, variant);
            if (now != null && !now.has("hold")) {
                right = rest(hero, now, "handRight", 1);
                left = rest(hero, now, "handLeft", 2);
            }
            if (now != null && now.has("look")) study = stage(hero, props.grip(object(posed), now.text("look", "")).at());
        }
        String carry = carrying(kind);
        if (!carry.isEmpty()) {
            Playing hands = playing(actor, carry);
            // đang ngồi, nằm thì tay rỗi cứ để yên; dáng cầm đồ lúc đứng sẽ thả nó xuống xuyên qua đùi
            for (Part part : posed() ? List.of(Part.HAND_RIGHT, Part.HEAD) : List.of(Part.HAND_RIGHT, Part.HAND_LEFT, Part.HEAD)) poses.put(part, hands);
            right = null;
            if (!posed()) left = null;
        }
        if (smoke > 0 && doc.has("smokePose")) {
            poses.put(Part.HAND_RIGHT, playing(actor, doc.text("smokePose", "")));
            right = null;
        }
        if (running != null) {
            Control hands = running.player().control();
            poses.putAll(hands.poses());
            if (hands.pins() != null) {
                right = hands.poses().containsKey(Part.HAND_RIGHT) ? hands.pins().handRight() : right;
                left = hands.poses().containsKey(Part.HAND_LEFT) ? hands.pins().handLeft() : left;
            }
            if (hands.look() != null) look = hands.look();
        }
        Pins pins = right == null && left == null ? null : new Pins(null, null, null, right, left);
        attend(actor, look == null ? study : null, dt);
        actor.hold(grasp(props.right()), grasp(props.left()));
        actor.control(poses.isEmpty() && look == null ? Control.NONE : new Control(look, null, null, null, null, Map.of(), poses, pins));
    }

    /** Chuyển từ từ sang nhìn một điểm (cm quanh chỗ đứng); null là thôi nhìn. */
    private void attend(Actor actor, Vec3 at, double dt) {
        if (actor == null) return;
        if (at != null) watchedAt = at;
        watching += ((at == null ? 0 : 1) - watching) * Math.min(1, dt * 5);
        if (watching < 0.01) watchedAt = at;
        actor.study(watchedAt, watchedAt == null ? 0 : watching);
    }

    /**
     * Món trên tay đang được nhìn vào, hay null. Mục watch của món là phần thời gian mắt đặt vào nó:
     * ảnh, điện thoại, sách là 1; ly nước, điếu thuốc thì chỉ liếc từng lúc. Tay trái đang làm việc (bật lửa) được nhìn trước.
     */
    private Vec3 heldInSight(Actor actor) {
        for (int side : new int[]{1, -1}) {
            String id = side > 0 ? props.left() : props.right();
            JsonView thing = id.isEmpty() ? null : props.thing(id);
            if (thing == null) continue;
            double share = thing.number("watch", thing.text("shape", "card").equals("card") ? 1 : 0);
            if (Noise.hash((int) Math.floor(clock / GLANCE_SECONDS), 0, 11) >= share) continue;
            Vec3 at = thing.vector("at");
            Vec3 where = actor.character().animator().inHand(side, at.x(), at.y(), at.z());
            return where.distance(actor.eyes()) < TOO_CLOSE ? null : where; // đang kề miệng uống, hút thì không ai nhìn nó
        }
        return null;
    }

    private Grasp.Held grasp(String id) {
        JsonView thing = id.isEmpty() ? null : props.thing(id);
        if (thing == null) return null;
        return new Grasp.Held(thing.text("shape", "card"), thing.vector("size"), thing.vector("at"),
                thing.has("turn") ? thing.vector("turn") : Vec3.ZERO, thing.has("thumb") ? thing.vector("thumb") : null);
    }

    private static Vec3 stage(Hero hero, Vec3 at) { return hero.toBody(at); }

    /** Bàn tay đặt trên một điểm bám suốt dáng này; tap là nhấp lên xuống (cm) như gõ phím. */
    private Pins.Touch rest(Hero hero, JsonView entry, String key, int seed) {
        if (!posed() || !entry.has(key)) return null;
        Props.Grip grip = props.grip(object(posed), entry.text(key, ""));
        double tap = entry.number("tap", 0) * Math.max(0, Math.sin(clock * (9.5 + seed * 1.7)) * Math.sin(clock * 1.3 + seed * 2));
        double slide = entry.number("tap", 0) * 2.5 * Math.sin(clock * (0.9 + seed * 0.23) + seed);
        return new Pins.Touch(stage(hero, grip.at()).add(new Vec3(0, tap, slide)), ActPlayer.direction(grip.into()), null, 1);
    }

    private Playing playing(Actor actor, String pose) {
        return playing.computeIfAbsent(pose, name -> new Playing(actor.catalog().pose(name)));
    }

    /** Dữ liệu đổi thì băng tư thế đọc lại. */
    public void forgetPoses() { playing.clear(); }

    private void need() {
        if (doc == null) throw new IllegalArgumentException("Map này chưa có data/room/" + map + ".json");
    }

    /** Vật gần nhất đang đứng kề, để bấm E. */
    private String focus(Vec3 at) {
        String best = "";
        double bestFar = REACH;
        for (Map.Entry<String, JsonView> e : objects().entrySet()) {
            if (e.getValue().has("requires") || !available(e.getValue()) || !zoneOf(e.getValue()).equals(zone) || Math.abs(at.z() - standPoint(e.getValue()).z()) > 0.5) continue;
            double far = flat(at, standPoint(e.getValue()));
            if (far < bestFar) {
                best = e.getKey();
                bestFar = far;
            }
        }
        return best;
    }

    public String describe(Hero hero) {
        need();
        Vec3 p = hero.body().position();
        return String.format("%s tại %.2f,%.2f,%.2f; dáng %s%s%s; bật: %s; đồ vật: %s", poseKind(), p.x(), p.y(), p.z(),
                variant.isEmpty() ? "tự do" : variant, busy() ? ", đang làm dở" : "", props.right().isEmpty() ? "" : ", tay cầm " + props.right(), on, String.join(" ", objects().keySet()));
    }

    /** Một điểm trên món đang cầm ở tay phải (cm theo bàn tay) ra thế giới (mét). */
    private static Vec3 fromHand(Hero hero, Vec3 at) { return fromHand(hero, -1, at); }

    private static Vec3 fromHand(Hero hero, int side, Vec3 at) {
        BodyAnimator body = hero.actor().character().animator();
        Vec3 feet = hero.body().position(), p = body.inHand(side, at.x(), at.y(), at.z()).scale(hero.actor().unit());
        return new Vec3(feet.x() - p.z(), feet.y() + p.x(), feet.z() + p.y() - body.raised() / 100);
    }

    /** Tên bước sẽ làm khi bấm vào món đang đứng cạnh; rỗng là món đó không làm theo bước. */
    private String nextStep(String id) {
        JsonView o = id.isEmpty() ? null : object(id);
        return o == null || !o.text("action", "panel").equals("steps") ? "" : o.children("steps").get(progress.getOrDefault(id, 0)).text("name", "");
    }

    private String nextStep(Hero hero) { return posed() ? "" : nextStep(focus(hero.body().position())); }

    /** Phần gửi cho trình duyệt mỗi nhịp; null khi map không phải phòng. */
    public Map<String, Object> frame(Hero hero) {
        if (doc == null) return null;
        Actor actor = hero.actor();
        double raised = actor == null ? 0 : actor.character().animator().raised() / 100;
        List<Object> tip = null;
        JsonView held = props.thing(props.right());
        if (actor != null && smoke > 0 && held != null && held.has("tip")) {
            Vec3 at = fromHand(hero, held.vector("tip"));
            tip = List.of(at.x(), at.y(), at.z());
        }
        Map<String, Object> holding = null;
        if (actor != null && held != null) {
            Vec3 at = fromHand(hero, held.vector("at")), size = held.vector("size");
            holding = Json.object("id", props.right(), "at", List.of(at.x(), at.y(), at.z()), "radius", Math.max(size.x(), size.y()) / 200);
        }
        List<Object> steam = new ArrayList<>();
        if (doc.has("things")) for (Object key : doc.child("things").map().keySet()) {
            String id = (String) key;
            JsonView thing = props.thing(id);
            if (!thing.has("steam") || !props.placed(id)) continue;
            boolean inHand = actor != null && props.right().equals(id);
            Vec3 top = thing.vector("steam"), at = inHand ? fromHand(hero, top) : props.spot(id).vector("base").add(new Vec3(0, 0, thing.numbers("size")[1] / 100));
            steam.add(List.of(at.x(), at.y(), at.z()));
        }
        return Json.object("id", map, "zone", zone, "home", house == null ? "" : house.home(), "camera", house == null ? null : house.camera(zone), "steam", steam, "voice", voice, "pose", poseKind(), "posed", posed, "focus", posed() || busy() ? "" : focus(hero.body().position()),
                "on", List.copyOf(lit()), "step", nextStep(hero), "paused", paused, "panel", panelNumber == 0 ? null : Json.object("number", panelNumber, "type", panelType, "id", panel),
                "note", noteNumber == 0 ? null : Json.object("number", noteNumber, "text", note),
                "smoke", tip, "ash", ash > 0, "right", props.right(), "left", props.left(), "holding", holding, "raised", raised,
                "settle", settle, "pull", pull, "acting", running != null && running.player().whole());
    }
}

package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FacePose;
import dev.paperstage.actor.face.LiveFace;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.actor.pose.Posture;
import dev.paperstage.math.Smooth;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashSet;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Diễn viên: nhận yêu cầu, hỏi đồ thị tương thích, rồi giao việc cho thân và mặt. */
public final class Performer {
    private static final int CONTROL = 1000;
    private static final int STORY = 300;
    public static final int PLAYER = 100;
    private static final List<Part> BODY = List.of(Part.LEGS, Part.TORSO, Part.HEAD, Part.HAND_RIGHT, Part.HAND_LEFT);

    /** Phần thân mà diễn viên điều khiển. */
    public interface Body {
        void assign(Part part, Playing clip, boolean busy);
        void posture(Posture posture);
    }

    /** Điều gì đã xảy ra với một yêu cầu. dropped: các việc phải dừng, kèm lý do. */
    public record Outcome(boolean done, int way, List<String> dropped, String reason) { }

    /** Nếu bấm bây giờ thì sao: ghép thêm được, phải bỏ việc khác, hay bối cảnh cấm. */
    public enum Fit { FREE, REPLACES, FORBIDDEN }

    private record Wish(Behavior behavior, int priority, long order, double ends) { }

    private record Scheduled(double at, String act, double seconds) { }

    private final Catalog catalog;
    private final Body body;
    private final List<LiveFace> faces = new ArrayList<>();
    private final Map<String, Wish> wishes = new LinkedHashMap<>();
    private final List<Scheduled> schedule = new ArrayList<>();
    private final Set<Situation> situations = new LinkedHashSet<>();
    private final Map<Integer, Playing> playing = new HashMap<>();
    private final Playing idle;
    private final FacePose from = new FacePose();
    private final FacePose shown = new FacePose();
    private List<CompatibilityGraph.Node> chosen = new ArrayList<>();
    private Expression mood;
    /** Vẻ mặt khi không có việc gì cần tới mặt: bình thường, hoặc cái mà nhóm biểu cảm vừa chọn. */
    private Expression resting;
    private String group = "";
    private FaceGroup using;
    private String cue = "";
    private FaceGroup cuedGroup;
    private Expression cuedFace;
    private double nextPick;
    private int picks;
    private boolean spoke;
    private FaceRig rig;
    private Look directed;
    private int source;
    private double moodAge;
    private double time;
    private double moodTime = 9;
    private double moodBlend = 1;
    private double haste = 1;
    private double tears;
    private double flush;
    private long orders;
    private int gait;
    private int version;

    public Performer(Catalog catalog, Body body) {
        this.catalog = catalog;
        this.body = body;
        idle = new Playing(catalog.pose(catalog.idlePose()));
        mood = resting = catalog.expression(catalog.neutral());
        cast();
    }

    public void addFace(LiveFace face) { faces.add(face); }
    public void removeFace(LiveFace face) { faces.remove(face); }
    public Set<Situation> situations() { return Set.copyOf(situations); }
    public List<Behavior> doing() { return chosen.stream().map(CompatibilityGraph.Node::behavior).toList(); }
    public boolean isDoing(String id) { return chosen.stream().anyMatch(n -> n.behavior().id().equals(id)); }
    public boolean isWished(String id) { return wishes.containsKey(id); }
    public Expression mood() { return mood; }
    /** Tăng mỗi khi việc đang làm hoặc bối cảnh đổi, để giao diện biết lúc cần vẽ lại. */
    public int version() { return version; }

    public Outcome perform(String id) { return perform(id, PLAYER, 0); }

    public Outcome perform(String id, int priority, double seconds) {
        Behavior wanted = catalog.get(id);
        List<CompatibilityGraph.Node> before = chosen;
        double length = seconds > 0 ? seconds : wanted.seconds();
        Wish old = wishes.get(id);
        wishes.put(id, new Wish(wanted, priority, ++orders, length > 0 ? time + length : Double.POSITIVE_INFINITY));
        solve();
        CompatibilityGraph.Node mine = chosen.stream().filter(n -> n.behavior() == wanted).findFirst().orElse(null);
        if (mine == null) {
            String reason = whyNot(wanted);
            if (old != null) wishes.put(id, old);
            else wishes.remove(id);
            solve();
            return new Outcome(false, 0, List.of(), reason);
        }
        List<String> dropped = new ArrayList<>();
        for (CompatibilityGraph.Node n : before) {
            if (n.behavior().id().equals(catalog.neutral()) || doing().contains(n.behavior())) continue;
            String why = CompatibilityGraph.conflict(n, mine);
            if (!why.isEmpty()) dropped.add(n.behavior().name().toLowerCase() + " (" + why + ")");
        }
        // Việc làm lâu dài thay hẳn việc cũ; động tác làm một lần thì xong sẽ trả lại việc cũ.
        if (length <= 0) {
            wishes.values().removeIf(w -> w.behavior != wanted && w.priority == priority && !doing().contains(w.behavior));
        }
        return new Outcome(true, mine.way().rank(), dropped, "");
    }

    public void stop(String id) {
        if (wishes.remove(id) != null) solve();
    }

    public void stopAll() {
        wishes.values().removeIf(w -> w.priority < CONTROL);
        schedule.clear();
        solve();
    }

    public Fit preview(String id) {
        Behavior wanted = catalog.get(id);
        CompatibilityGraph graph = catalog.graph();
        if (graph.nodes(wanted).stream().noneMatch(n -> graph.allows(n, situations))) return Fit.FORBIDDEN;
        List<Behavior> keep = new ArrayList<>(ordered().stream().map(Wish::behavior)
                .filter(b -> b != wanted && doing().contains(b)).toList());
        keep.add(wanted);
        for (CompatibilityGraph.Node n : graph.solve(keep, situations)) if (n == null) return Fit.REPLACES;
        return Fit.FREE;
    }

    private String whyNot(Behavior wanted) {
        CompatibilityGraph graph = catalog.graph();
        List<CompatibilityGraph.Node> options = graph.nodes(wanted);
        if (options.stream().noneMatch(n -> graph.allows(n, situations))) return "bối cảnh không cho phép";
        for (CompatibilityGraph.Node busy : chosen) {
            if (options.stream().allMatch(n -> !CompatibilityGraph.conflict(n, busy).isEmpty())) {
                return CompatibilityGraph.conflict(options.getFirst(), busy) + " (đang " + busy.behavior().name().toLowerCase() + ")";
            }
        }
        return "đang bận việc quan trọng hơn";
    }

    /** Bật tắt một sự thật của bối cảnh. Việc đang làm mà không còn hợp sẽ tự đổi cách làm hoặc dừng. */
    public void setSituation(Situation s, boolean on) {
        if (on ? situations.add(s) : situations.remove(s)) solve();
    }

    public void react(String eventId) {
        Event event = catalog.event(eventId);
        Event.Branch branch = event.branches().stream().filter(b -> situations.containsAll(b.needs())).findFirst().orElse(null);
        if (branch == null) return;
        wishes.values().removeIf(w -> w.priority == STORY);
        schedule.clear();
        branch.steps().forEach(s -> schedule.add(new Scheduled(time + s.at(), s.act(), s.seconds())));
        schedule.sort(Comparator.comparingDouble(Scheduled::at));
        solve();
    }

    /** Người chơi điều khiển chân: 0 đứng, 1 đi, 2 chạy, 3 đang trên không. Đang quỳ, ngồi mà bước đi thì đứng hẳn dậy. */
    public void walking(int newGait) {
        if (newGait == gait) return;
        gait = newGait;
        catalog.moves().forEach(wishes::remove);
        if (gait > 0) {
            wishes.values().removeIf(w -> w.behavior.rules().means().contains(catalog.stopsOnWalk()));
            Behavior move = catalog.get(catalog.moves().get(gait - 1));
            wishes.put(move.id(), new Wish(move, CONTROL, 0, Double.POSITIVE_INFINITY));
        }
        solve();
    }

    private List<Wish> ordered() {
        return wishes.values().stream().sorted(Comparator.comparingInt(Wish::priority).reversed()
                .thenComparing(Comparator.comparingLong(Wish::order).reversed())).toList();
    }

    /** Chỉ chạy khi yêu cầu hoặc bối cảnh đổi. Nét mặt đi kèm chỉ chen vào khi mặt còn rảnh. */
    private void solve() {
        CompatibilityGraph graph = catalog.graph();
        List<Behavior> wanted = new ArrayList<>(ordered().stream().map(Wish::behavior).toList());
        CompatibilityGraph.Node[] answer = graph.solve(wanted, situations);
        List<Behavior> kept = new ArrayList<>();
        List<Behavior> companions = new ArrayList<>();
        for (int i = 0; i < answer.length; i++) {
            if (answer[i] == null) continue;
            kept.add(wanted.get(i));
            if (wanted.get(i) instanceof Action a && !a.face().isEmpty()) companions.add(catalog.get(a.face()));
        }
        if (!companions.isEmpty()) {
            kept.addAll(companions);
            answer = graph.solve(kept, situations);
        }
        List<CompatibilityGraph.Node> result = new ArrayList<>();
        for (CompatibilityGraph.Node n : answer) if (n != null) result.add(n);
        chosen = result;
        version++;
        cast();
    }

    /** Chia phần cơ thể: phần bắt buộc trước, phần muốn thêm sau, còn lại đứng thư thả. */
    private void cast() {
        Map<Part, CompatibilityGraph.Node> owner = new EnumMap<>(Part.class);
        int free = -1;
        for (CompatibilityGraph.Node n : chosen) free &= ~n.way().uses();
        for (Situation s : situations) free &= ~s.locks();
        for (CompatibilityGraph.Node n : chosen) {
            if (n.way().clip() == null) continue;
            int taken = n.way().uses() | n.way().likes() & free;
            free &= ~taken;
            for (Part part : BODY) if ((taken & part.bit()) != 0) owner.put(part, n);
        }
        for (Part part : BODY) {
            CompatibilityGraph.Node n = owner.get(part);
            Playing clip = n == null ? idle : playing.computeIfAbsent(n.id(), id -> new Playing(n.way().clip()));
            body.assign(part, clip, n != null);
        }
        playing.keySet().removeIf(id -> chosen.stream().noneMatch(n -> n.id() == id));
        Expression next = chosen.stream().map(CompatibilityGraph.Node::behavior).filter(Expression.class::isInstance)
                .map(Expression.class::cast).findFirst().orElse(resting);
        if (next != mood) changeMood(next);
    }

    /** Cảm xúc có quán tính: hai cảm xúc càng xa nhau thì chuyển càng lâu; giật mình thì nhanh. */
    private void changeMood(Expression next) {
        from.set(shown);
        double distance = Math.hypot(mood.pleasure() - next.pleasure(), mood.arousal() - next.arousal());
        moodBlend = (0.18 + 0.42 * distance) / (1 + Math.max(0, next.arousal() - mood.arousal()) * 1.4);
        haste = 1 / (1 + Math.max(0, next.arousal() - mood.arousal()) * 1.4);
        mood = next;
        moodTime = 0;
        moodAge = 0;
    }

    /** Bàn chỉnh cơ mặt đang đè lên mọi biểu cảm; null là không chỉnh gì. */
    public FaceRig rig() { return rig; }
    public void rig(FaceRig value) { rig = value; }

    /** Đạo diễn (cắt cảnh) quyết định vẻ mặt ở nhịp này; null là để diễn viên tự lo. */
    public void direct(Look look) { directed = look; }

    /** Vẻ mặt đang nhắm tới lúc này. */
    public Look look() { return rig != null ? rig.look() : directed != null ? directed : mood.look(moodAge); }
    public double moodAge() { return moodAge; }
    /** Diễn lại biểu cảm đang có từ khung hình đầu. */
    public void replay() { moodAge = 0; }

    /** Nhóm biểu cảm được gọi tên; rỗng là chỉ bật theo bối cảnh. */
    public void group(String id) { group = id.isEmpty() ? "" : catalog.group(id).id(); }
    /**
     * Vẻ mặt mà việc đang làm gợi ra (nhìn ảnh thì buồn, lướt điện thoại thì cười thầm): tên một biểu cảm hay một nhóm, rỗng là thôi.
     * Chỉ là vẻ mặt nền, nên lời thoại, sự kiện, nhóm gọi tên và bối cảnh vẫn đè lên được.
     */
    public void cue(String id) {
        if (id.equals(cue)) return;
        cue = id;
        cuedGroup = catalog.groups().stream().filter(g -> g.id().equals(id)).findFirst().orElse(null);
        cuedFace = cuedGroup != null || id.isEmpty() ? null : catalog.expression(id);
    }

    /** Nhóm đang chạy, null nếu không có. */
    public FaceGroup group() { return using; }

    /** Mặt đang rảnh thì đổi qua lại giữa các vẻ mặt của nhóm; bắt đầu hay thôi nói thì đổi luôn nếu vẻ mặt cũ không còn hợp. */
    private void pickFace() {
        FaceGroup now = !group.isEmpty() ? catalog.group(group) : catalog.groups().stream()
                .filter(g -> !g.when().isEmpty() && situations.containsAll(g.when()))
                .max(Comparator.comparingInt(g -> g.when().size())).orElse(cuedGroup);
        boolean speaking = faces.stream().anyMatch(LiveFace::speaking);
        Expression next = resting;
        if (now == null) next = cuedFace != null ? cuedFace : catalog.expression(catalog.neutral());
        else if (now != using || time >= nextPick || speaking != spoke
                && now.picks().stream().noneMatch(p -> p.face() == resting && p.fits(speaking, situations))) {
            FaceGroup.Pick pick = now.pick(resting, speaking, situations, Smooth.noise(++picks * 1.7 + 3));
            next = pick == null ? catalog.expression(catalog.neutral()) : pick.face();
            nextPick = time + (pick == null ? 1 : Smooth.lerp(pick.low(), pick.high(), Smooth.noise(picks * 2.3 + 9)));
        }
        using = now;
        spoke = speaking;
        if (next == resting) return;
        resting = next;
        cast();
    }

    /** Đổi nguồn vẻ mặt (biểu cảm, cắt cảnh, bàn chỉnh) thì lướt từ mặt đang có, không giật. */
    private void express(double dt) {
        int now = rig != null ? 2 : directed != null ? 1 : 0;
        if (now != source) {
            source = now;
            from.set(shown);
            moodTime = 0;
            moodBlend = now == 2 ? 0.12 : 0.35;
            haste = now == 2 ? 0 : 1;
        }
        moodTime += dt;
        moodAge += dt;
        Look want = look();
        shown.mix(from, want.face(), c -> Smooth.ease((moodTime - catalog.lag(c.region()) * haste) / moodBlend));
        if (rig == null) {
            // Dư âm: khóc xong mắt còn ướt, má còn đỏ một lúc.
            double fade = Math.exp(-dt / 5);
            tears = Math.max(shown.get(FaceChannel.TEARS, 0), tears * fade);
            flush = Math.max(shown.get(FaceChannel.FLUSH, 0), flush * fade);
            shown.set(FaceChannel.TEARS, tears);
            shown.set(FaceChannel.FLUSH, flush);
        }
        faces.forEach(f -> f.wish().set(shown));
        body.posture(want.posture());
    }

    /** Chỉ cập nhật nét mặt, dùng khi cảnh đang dừng hình mà người chỉnh vẫn kéo cơ mặt. */
    public void touchUp(double dt) { express(dt); }

    /** Dữ liệu vừa đổi: làm tiếp những việc diễn viên cũ đang làm, nếu chúng còn tồn tại. */
    public void adopt(Performer old) {
        for (Situation s : old.situations) {
            catalog.situations().stream().filter(n -> n.id().equals(s.id())).forEach(situations::add);
        }
        for (Wish w : old.ordered().reversed()) {
            if (w.priority != PLAYER || catalog.behaviors().stream().noneMatch(b -> b.id().equals(w.behavior.id()))) continue;
            perform(w.behavior.id(), PLAYER, w.ends == Double.POSITIVE_INFINITY ? 0 : w.ends - old.time);
        }
        if (catalog.groups().stream().anyMatch(g -> g.id().equals(old.group))) group = old.group;
        if (old.rig != null && catalog.behaviors().stream().anyMatch(b -> b.id().equals(old.rig.base().id()))) {
            rig = old.rig.on(catalog.expression(old.rig.base().id()), old.rig.amount(), old.rig.time());
        }
        solve();
    }

    public void update(double dt) {
        time += dt;
        while (!schedule.isEmpty() && schedule.getFirst().at <= time) {
            Scheduled s = schedule.removeFirst();
            perform(s.act, STORY, s.seconds);
        }
        if (wishes.values().removeIf(w -> w.ends <= time)) solve();
        pickFace();
        express(dt);
    }
}

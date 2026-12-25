package dev.paperstage.scene;

import dev.paperstage.actor.Actor;
import dev.paperstage.math.Vec3;

import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Predicate;
import java.util.function.Supplier;
import java.util.function.ToDoubleBiFunction;

/**
 * Những người vẽ đầy đủ đang ở quanh nhân vật: đứng bắt chuyện, rửa chén, hay đi ngang qua.
 * Diễn viên được dựng sẵn ở luồng nền và giữ lại, nên người ta bước vào khung hình mà máy không khựng;
 * chưa dựng xong thì chỗ đó vẫn là hình giấy. Mỗi hồ sơ chỉ có một người, không ai gặp chính mình ngoài phố.
 */
public final class Crowd {
    /** Nhiều nhất chừng này người thật một lúc, để máy yếu còn thở. */
    private static final int SEATS = 6;
    /** Đang ở trong tầm thì đi xa thêm chừng này mét mới trả lại hình giấy, khỏi chớp qua chớp lại. */
    private static final double LEAVE = 3;
    /** Gần chừng này (m) thì người ta đưa mắt nhìn mình. */
    private static final double NOTICE = 3.5;

    /**
     * Một chỗ đang cần người. key: mã đồ vật hay người đi đường; cast: những hồ sơ đóng được, lấy người đầu tiên còn rảnh;
     * facing: hướng mặt (độ, 0 là nhìn về phía máy quay), null là đi đâu nhìn đó; act: việc đang làm; feel: nét mặt đang giữ (mã trong expressions).
     */
    public record Place(String key, List<String> cast, Vec3 at, double vx, double vy, Double facing, String act, Map<?, ?> holds, String feel) {
        boolean walking() { return facing == null; }
    }

    /** Một người thật đang đứng vào chỗ key. */
    public static final class Member {
        private final String key, cast;
        private final Hero hero = new Hero();
        private String act = "", line = "";
        private Map<?, ?> holds = Map.of();

        /** Đồ đang cầm: { right, left }, mỗi món khai như things của phòng. */
        public Map<?, ?> holds() { return holds; }

        private Member(String key, String cast) {
            this.key = key;
            this.cast = cast;
        }

        public String key() { return key; }
        public String cast() { return cast; }
        public Hero hero() { return hero; }
    }

    /** Hồ sơ đã dựng xong: number đổi mỗi lần dựng lại để trình duyệt biết phải tải lại. */
    public record Ready(Actor actor, int number) { }

    private record Built(String id, Actor actor) { }

    private final ExecutorService maker = Executors.newSingleThreadExecutor(task -> {
        Thread t = new Thread(task, "crowd-maker");
        t.setDaemon(true);
        t.setPriority(Thread.MIN_PRIORITY);
        return t;
    });
    private final ConcurrentLinkedQueue<Built> built = new ConcurrentLinkedQueue<>();
    private final Map<String, Ready> ready = new LinkedHashMap<>();
    private final Set<String> making = new HashSet<>(), broken = new HashSet<>();
    private final Map<String, Member> members = new LinkedHashMap<>();
    private List<String> wanted = List.of();
    private int numbers, round;

    /** Dựng trước mấy hồ sơ này, theo đúng thứ tự. make: chụp dữ liệu ngay lúc gọi, phần dựng lưới chạy ở luồng nền. */
    public void prepare(Collection<String> ids, java.util.function.Function<String, Supplier<Actor>> make) {
        for (Built b = built.poll(); b != null; b = built.poll()) {
            making.remove(b.id);
            if (b.actor == null) broken.add(b.id);
            else ready.put(b.id, new Ready(b.actor, ++numbers));
        }
        wanted = List.copyOf(ids);
        for (String id : wanted) {
            if (ready.containsKey(id) || broken.contains(id) || !making.add(id)) continue;
            Supplier<Actor> work = make.apply(id);
            int mine = round;
            maker.execute(() -> {
                Actor actor = null;
                try {
                    actor = work.get();
                } catch (RuntimeException e) {
                    System.err.println("Không dựng được " + id + ": " + e.getMessage());
                }
                if (mine == round) built.add(new Built(id, actor));
            });
        }
    }

    /** Dữ liệu vừa đổi: ai có hồ sơ khác trước thì dựng lại, còn lại giữ nguyên. */
    public void forget(Predicate<Actor> stale) {
        broken.clear();
        ready.values().removeIf(r -> stale.test(r.actor));
        members.values().removeIf(m -> !ready.containsKey(m.cast));
    }

    /** Sang chỗ khác: ai cũng về. Hồ sơ đã dựng vẫn giữ. */
    public void clear() { members.clear(); }

    /** Bỏ hết, kể cả hồ sơ đang dựng dở (mở dự án khác). */
    public void reset() {
        round++;
        built.clear();
        making.clear();
        broken.clear();
        ready.clear();
        members.clear();
        wanted = List.of();
    }

    /** Xếp người vào chỗ rồi cho mỗi người sống một nhịp. seen: trình duyệt đã tải xong người này chưa. */
    public void tick(List<Place> places, Vec3 eye, double reach, Predicate<Ready> seen, ToDoubleBiFunction<Vec3, Boolean> ground, double dt) {
        Map<String, Place> here = new LinkedHashMap<>();
        places.stream().sorted(java.util.Comparator.comparingDouble(p -> far(p.at, eye))).forEach(p -> here.put(p.key, p));
        members.values().removeIf(m -> !here.containsKey(m.key) || !here.get(m.key).cast.contains(m.cast) || far(here.get(m.key).at, eye) > reach + LEAVE);
        for (Place p : here.values()) {
            if (members.size() >= SEATS || far(p.at, eye) > reach) break;
            if (members.containsKey(p.key)) continue;
            String who = free(p, seen);
            if (who != null) seat(p, who, ground);
        }
        for (Member m : members.values()) live(m, here.get(m.key), eye, ground, dt);
    }

    private String free(Place p, Predicate<Ready> seen) {
        int from = Math.floorMod(p.key.hashCode(), p.cast.size());
        for (int i = 0; i < p.cast.size(); i++) {
            String id = p.cast.get((from + i) % p.cast.size());
            Ready r = ready.get(id);
            if (r != null && seen.test(r) && members.values().stream().noneMatch(m -> m.cast.equals(id))) return id;
        }
        return null;
    }

    private void seat(Place p, String who, ToDoubleBiFunction<Vec3, Boolean> ground) {
        Member m = new Member(p.key, who);
        Actor actor = ready.get(who).actor;
        actor.restart();
        m.hero.setActor(actor);
        m.hero.rewind(new Vec3(p.at.x(), p.at.y(), ground.applyAsDouble(p.at, p.walking())));
        double face = p.walking() ? Math.toDegrees(Math.atan2(p.vy, -p.vx)) : p.facing;
        actor.heading(p.facing);
        actor.character().animator().face(face);
        members.put(p.key, m);
        for (int i = 0; i < 45; i++) m.hero.carry(m.hero.body().position(), p.vx, p.vy, 1.0 / 60); // xoay và vào dáng xong mới ra mắt
    }

    private void live(Member m, Place p, Vec3 eye, ToDoubleBiFunction<Vec3, Boolean> ground, double dt) {
        Actor actor = m.hero.actor();
        // chỗ đứng không giao việc thì làm thói quen khai trong hồ sơ ("act", "holds")
        JsonView own = actor.sheet().data();
        String act = p.act.isEmpty() ? own.text("act", "") : p.act;
        m.holds = !p.holds.isEmpty() ? p.holds : own.has("holds") ? own.child("holds").map() : Map.of();
        if (!act.equals(m.act)) {
            if (!m.act.isEmpty()) actor.performer().stop(m.act);
            m.act = act;
            if (!m.act.isEmpty()) actor.performer().perform(m.act);
        }
        actor.wear(p.feel);
        if (!p.walking()) actor.heading(p.facing);
        Vec3 now = m.hero.body().position();
        double z = ground.applyAsDouble(p.at, p.walking());
        m.hero.carry(new Vec3(p.at.x(), p.at.y(), now.z() + Math.clamp(z - now.z(), -1.2 * dt, 1.2 * dt)), p.vx, p.vy, dt);
        boolean close = far(p.at, eye) < NOTICE && ahead(m, eye);
        actor.study(close ? m.hero.toBody(eye) : null, close ? 1 : 0);
    }

    /** Mình có đang ở phía trước mặt người đó không: chẳng ai ngoái cổ ra sau lưng để nhìn. */
    private static boolean ahead(Member m, Vec3 eye) {
        double yaw = Math.toRadians(m.hero.actor().character().animator().yaw());
        Vec3 to = eye.sub(m.hero.body().position());
        return -Math.cos(yaw) * to.x() + Math.sin(yaw) * to.y() > -0.2 * Math.hypot(to.x(), to.y());
    }

    private static double far(Vec3 a, Vec3 b) { return Math.hypot(a.x() - b.x(), a.y() - b.y()); }

    /** Người đứng ở chỗ key nói một câu: miệng mấp máy, tay ra điệu theo. Rỗng là thôi nói. */
    public void say(String key, String text) {
        Member m = members.get(key);
        if (m == null || m.line.equals(text)) return;
        m.line = text;
        m.hero.actor().face().speak(text);
        if (!text.isEmpty() && m.act.isEmpty()) m.hero.actor().performer().perform("NOI_CHUYEN", 40, Math.min(5, 1.2 + text.length() * 0.045));
    }

    public Collection<Member> members() { return members.values(); }
    public boolean seated(String key) { return members.containsKey(key); }
    public Set<String> keys() { return Set.copyOf(members.keySet()); }
    public Ready ready(String id) { return ready.get(id); }

    /** Những hồ sơ map này cần mà đã dựng xong, để trình duyệt tải sẵn. */
    public List<String> offered() {
        List<String> out = new ArrayList<>(wanted);
        out.removeIf(id -> !ready.containsKey(id));
        return out;
    }
}

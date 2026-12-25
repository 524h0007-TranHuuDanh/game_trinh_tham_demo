package dev.paperstage.room;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.body.BodyAnimator;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.body.Pins;
import dev.paperstage.actor.pose.Clip;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.actor.pose.Stance;
import dev.paperstage.math.Keyframes;
import dev.paperstage.math.Quat;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.scene.Hero;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;

/**
 * Diễn một hành động: mỗi nhịp tính hông, bàn chân, bàn tay phải ở đâu trong thế giới rồi ghim cơ thể vào đó.
 * Đoạn nào cũng bắt đầu từ đúng tư thế đang có, và mọi đường đi đều trơn, nên không có chỗ nào giật hay nhảy cóc.
 */
final class ActPlayer {
    /** Bàn chân cao hơn chừng này (mét) là đang ở trên giường, trên không, không phải trên sàn. */
    private static final double ON_FLOOR = 0.17;
    /** Chỗ diễn cao hơn chừng này (mét) là đang đứng trên sàn gác, không phải trên mặt giường hay ghế. */
    private static final double UPPER_FLOOR = 1.5;

    /** Chuyện xảy ra giữa chừng: cầm, đặt một món, hay dùng đồ vật. */
    interface Events {
        void take(String hand);
        void put(String hand);
        void use();
    }

    /** Một mốc của đoạn đang diễn. Điểm nào cũng tính lại mỗi nhịp vì đồ vật có thể đang bị kéo. */
    private record Key(double t, Vec3 root, double face, Stance stance, java.util.function.Supplier<Vec3> hips,
                       java.util.function.Supplier<Vec3> footRight, java.util.function.Supplier<Vec3> footLeft, Vec3 push,
                       double settle, double pull, Act.Step step) { }

    private final Act act;
    private final Hero hero;
    private final Actor actor;
    private final BodyAnimator body;
    private final Props props;
    private final JsonView object;
    private final Vec3 origin;
    private final double facing;
    private final Events events;

    private int next;              // bước kế tiếp chưa diễn
    private List<Key> keys = List.of();
    private Playing band;
    private String mood = "";
    private Vec3 hipDrift = Vec3.ZERO, rightDrift = Vec3.ZERO, leftDrift = Vec3.ZERO; // đà còn lại lúc bắt đầu đoạn (m/s)
    private double time, rate = 1, pace, walkX, walkY, settle, pull;
    private int fired;
    private Control control = Control.NONE;

    /** origin, facing: chỗ và hướng (độ) của đồ vật; object null là không gắn với đồ vật nào. */
    ActPlayer(Act act, Hero hero, Props props, JsonView object, Vec3 origin, double facing, double settle, double pull, Events events) {
        this.act = act;
        this.hero = hero;
        this.actor = hero.actor();
        this.body = actor.character().animator();
        this.props = props;
        this.object = object;
        this.origin = origin;
        this.facing = facing;
        this.settle = settle;
        this.pull = pull;
        this.events = events;
        advance();
    }

    boolean done() { return keys.isEmpty() && next >= act.steps().size(); }
    boolean whole() { return act.parts().isEmpty(); }
    /** Người chơi đang giục thì làm nhanh tay hơn. */
    void hurry(boolean on) { rate += ((on ? 1.7 : 1) - rate) * 0.1; }
    /** 0 đang đứng, 1 đã tì hẳn vào đồ vật: phần vẽ dựa vào đây để chuyển góc nhìn từ từ. */
    double settle() { return settle; }
    double pull() { return pull; }
    Control control() { return control; }

    private Act.Step step(int i) { return act.steps().get(i); }

    /** Từ hệ trục của đồ vật (cm) ra thế giới (mét). */
    private Vec3 world(Vec3 p) { return shifted(new Vec3(origin.x(), origin.y(), origin.z() > UPPER_FLOOR ? origin.z() : 0), Quat.aboutY(facing).rotate(p), 0.01); }
    private Vec3 heading(Vec3 d) { return d == null ? null : Quat.aboutY(facing).rotate(d); }

    private static Vec3 shifted(Vec3 from, Vec3 stage, double unit) {
        return new Vec3(from.x() - stage.z() * unit, from.y() + stage.x() * unit, from.z() + stage.y() * unit);
    }

    private Vec3 stage(Vec3 world) { return hero.toBody(world); }

    static Vec3 direction(Vec3 world) { return world == null ? null : new Vec3(world.y(), world.z(), -world.x()); }

    private Vec3 resolve(Act.Spot spot) { return spot.grip() != null ? props.grip(object, spot.grip()).at() : world(spot.at()); }

    /** Vẻ mặt đang mang trong hành động này; rỗng là để phòng tự lo. */
    String mood() { return mood; }
    double linger() { return act.linger(); }

    private void feel(Act.Step step) { if (step != null && !step.mood().isEmpty()) mood = step.mood(); }

    /** Tiến một nhịp; người đi bộ giữa chừng cũng do đây dời chỗ. */
    void tick(double dt) {
        if (done()) return;
        if (keys.isEmpty()) walk(dt * rate);
        else hold(dt);
    }

    private void walk(double dt) {
        Act.Step s = step(next);
        feel(s);
        Vec3 at = hero.body().position(), goal = world(s.walk());
        double dx = goal.x() - at.x(), dy = goal.y() - at.y(), far = Math.hypot(dx, dy);
        // còn đi tiếp chặng nữa thì chỉ chậm lại ở góc, chặng cuối mới dừng hẳn
        double end = next + 1 < act.steps().size() && step(next + 1).walk() != null ? 0.5 : 0.1;
        pace = Math.min(pace + 3.2 * dt, Math.min(s.speed() * rate, Math.sqrt(2 * 1.6 * far) + end));
        double speed = pace;
        boolean last = far <= (end > 0.3 ? 0.06 : 0.012);
        // vận tốc đổi hướng dần nên qua góc là lượn, không gãy
        double turn = Math.min(1, dt * 12), aim = far < 1e-6 ? 0 : speed / far;
        walkX += (dx * aim - walkX) * turn;
        walkY += (dy * aim - walkY) * turn;
        hero.teleport(new Vec3(at.x() + walkX * dt, at.y() + walkY * dt, at.z()));
        actor.heading(s.face() == null ? null : (Double) (facing + s.face()));
        control = Control.NONE;
        actor.control(control);
        actor.update(dt / rate, walkX, walkY, false, false);
        actor.heading(null);
        if (last) {
            next++;
            advance();
        }
    }

    /** Dựng các mốc cho đoạn đứng yên kế tiếp, mốc đầu là tư thế ngay lúc này. */
    private void advance() {
        keys = List.of();
        if (next >= act.steps().size() || step(next).walk() != null) return;
        Vec3 feet = hero.body().position();
        double unit = actor.unit(), yaw = body.yaw();
        Pins now = body.standing();
        Vec3 hips0 = shifted(feet, now.hips(), unit), right0 = shifted(feet, now.footRight(), unit), left0 = shifted(feet, now.footLeft(), unit);
        Pins drift = body.drift();
        hipDrift = shifted(Vec3.ZERO, drift.hips(), unit);
        rightDrift = shifted(Vec3.ZERO, drift.footRight(), unit);
        leftDrift = shifted(Vec3.ZERO, drift.footLeft(), unit);
        List<Key> out = new ArrayList<>();
        List<Clip.Key> bands = new ArrayList<>();
        Stance first = step(next).stance() == null ? Stance.STANDING : step(next).stance();
        out.add(new Key(0, feet, yaw, first, () -> hips0, () -> right0, () -> left0, props.pushed(object), settle, pull, null));
        double t = 0;
        while (next < act.steps().size() && step(next).walk() == null) {
            Act.Step s = step(next++);
            Key before = out.getLast();
            t += s.seconds();
            Vec3 root = s.root() == null ? before.root() : world(s.root());
            double face = s.face() == null ? before.face() : before.face() + wrap(facing + s.face() - before.face());
            Stance stance = s.stance() == null ? before.stance() : s.stance();
            boolean moved = s.stance() != null || s.root() != null || s.face() != null;
            Pins plant = moved ? body.plant(stance, face) : null;
            out.add(new Key(t, root, face, stance, place(s.hips(), plant == null ? null : plant.hips(), root, before.hips()),
                    place(s.footRight(), plant == null || s.stay() ? null : plant.footRight(), root, before.footRight()),
                    place(s.footLeft(), plant == null || s.stay() ? null : plant.footLeft(), root, before.footLeft()),
                    s.push() == null ? before.push() : world(s.push()).sub(world(Vec3.ZERO)),
                    s.settle() == null ? before.settle() : s.settle(), s.pull() == null ? before.pull() : s.pull(), s));
        }
        double total = t;
        out.forEach(k -> bands.add(new Clip.Key(k.t() / total, k.stance())));
        keys = out;
        band = new Playing(new Clip(total, bands, false));
        time = pace = walkX = walkY = 0;
        fired = 1;
    }

    private java.util.function.Supplier<Vec3> place(Act.Spot spot, Vec3 planted, Vec3 root, java.util.function.Supplier<Vec3> before) {
        if (spot != null) return () -> resolve(spot);
        if (planted == null) return before;
        Vec3 fixed = shifted(root, planted, actor.unit());
        return () -> fixed;
    }

    private static double wrap(double a) { return ((a + 180) % 360 + 360) % 360 - 180; }

    private void hold(double dt) {
        time = Math.min(keys.getLast().t(), time + dt * rate);
        int i = 1;
        while (i < keys.size() - 1 && keys.get(i).t() <= time) i++;
        Key from = keys.get(i - 1), to = keys.get(i);
        feel(to.step());
        double u = Math.clamp((time - from.t()) / (to.t() - from.t()), 0.0, 1.0);
        band.lead(time);
        boolean whole = whole();
        if (whole) {
            // đồ vật dời trước, rồi mới tới các điểm bám trên nó
            if (object != null) props.push(object, curve(Key::push));
            hero.teleport(curve(Key::root));
            body.face(curve(k -> new Vec3(k.face(), 0, 0)).x());
            settle = curve(k -> new Vec3(k.settle(), k.pull(), 0)).x();
            pull = curve(k -> new Vec3(k.settle(), k.pull(), 0)).y();
        }
        Pins.Touch right = touch(from, to, Act.Step::handRight, u);
        Pins.Touch left = touch(from, to, Act.Step::handLeft, u);
        Vec3 look = to.step().look() == null ? null : stage(resolve(to.step().look()));
        Pins pins = whole ? new Pins(stage(curve(k -> k.hips().get()).add(coast(hipDrift))), stage(foot(from, to, u, Key::footRight, true).add(coast(rightDrift))),
                stage(foot(from, to, u, Key::footLeft, false).add(coast(leftDrift))), right, left) : new Pins(null, null, null, right, left);
        Map<Part, Playing> poses = new EnumMap<>(Part.class);
        Set<Part> parts = whole ? EnumSet.allOf(Part.class) : act.parts();
        for (Part part : parts) if (part != Part.FACE) poses.put(part, band);
        control = new Control(look, null, null, null, null, Map.of(), poses, pins);
        if (whole) {
            actor.control(control);
            actor.update(dt, 0, 0, false, false);
        }
        fire();
        if (time >= keys.getLast().t()) advance();
    }

    /** Đà cũ tan dần: trôi thêm một chút rồi về đúng đường. */
    private Vec3 coast(Vec3 speed) { return speed.scale(time * Math.exp(-time / 0.13)); }

    private void fire() {
        while (fired < keys.size()) {
            Key k = keys.get(fired);
            double at = Smooth.lerp(keys.get(fired - 1).t(), k.t(), k.step().when());
            if (time < at) return;
            fired++;
            if (!k.step().take().isEmpty()) events.take(k.step().take());
            if (!k.step().put().isEmpty()) events.put(k.step().put());
            if (k.step().use()) events.use();
        }
    }

    /** Đường trơn qua mọi mốc: chỗ nào giữ nguyên thì đứng yên hẳn, chỗ nào đi tiếp thì không khựng. */
    private Vec3 curve(Function<Key, Vec3> value) {
        List<Keyframes.Key> all = new ArrayList<>(keys.size());
        for (Key k : keys) {
            Vec3 v = value.apply(k);
            all.add(new Keyframes.Key(k.t(), new double[]{v.x(), v.y(), v.z()}, Keyframes.Ease.SMOOTH));
        }
        double[] v = new Keyframes(all).sample(time);
        return new Vec3(v[0], v[1], v[2]);
    }

    /** Chân đổi chỗ trên sàn thì phải nhấc lên bước, chân phải trước chân trái sau; lên giường thì đi theo đường cong. */
    private Vec3 foot(Key from, Key to, double u, Function<Key, java.util.function.Supplier<Vec3>> which, boolean lead) {
        Vec3 a = which.apply(from).get(), b = which.apply(to).get();
        if (to.step().lift() > 0) return a.lerp(b, Smooth.ease(u)).add(new Vec3(0, 0, hop(a, b, u, to)));
        if (a.z() > ON_FLOOR || b.z() > ON_FLOOR) return curve(k -> which.apply(k).get());
        double far = Math.hypot(b.x() - a.x(), b.y() - a.y());
        double v = lead ? Smooth.ease(u / 0.6) : Smooth.ease((u - 0.4) / 0.6);
        double lift = far < 0.02 ? 0 : Math.min(0.07, 0.02 + far * 0.14) * Math.sin(Math.PI * v);
        return a.lerp(b, v).add(new Vec3(0, 0, lift));
    }

    /** Quãng nhấc khỏi mặt nệm (mét) khi đổi chỗ từ a sang b; đứng yên thì không nhấc. */
    private static double hop(Vec3 a, Vec3 b, double u, Key to) {
        return to.step().lift() * 0.01 * Smooth.ease(a.distance(b) / 0.08) * Math.sin(Math.PI * Smooth.ease(u));
    }

    private Pins.Touch touch(Key from, Key to, Function<Act.Step, Act.Spot> which, double u) {
        Act.Spot before = from.step() == null ? null : which.apply(from.step()), now = which.apply(to.step());
        if (now == null) return null;
        Vec3 at = resolve(now);
        if (before != null && !before.equals(now)) {
            Vec3 start = resolve(before);
            at = start.lerp(at, Smooth.ease(u)).add(new Vec3(0, 0, hop(start, at, u, to)));
        }
        Vec3 into = into(now), old = before == null || before.equals(now) ? null : into(before);
        // gần tới nơi bàn tay mới úp xuống, vừa rời đi thì buông xuôi lại: lơ lửng giữa chừng mà đã bẻ cổ tay thì trông như bị quặt
        double press = into == null ? 1 - Smooth.ease(u / 0.35) : old != null || before != null && before.equals(now) ? 1 : Smooth.ease((u - 0.5) / 0.5);
        Act.Spot shaped = into == null && old != null ? before : now;
        return new Pins.Touch(stage(at), into == null ? old : into, shaped.fingers() == null ? null : heading(shaped.fingers()), press);
    }

    private Vec3 into(Act.Spot spot) { return spot.grip() != null ? direction(props.grip(object, spot.grip()).into()) : heading(spot.into()); }
}

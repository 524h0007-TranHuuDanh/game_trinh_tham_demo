package dev.paperstage.cutscene;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.behavior.Catalog;
import dev.paperstage.actor.behavior.FaceTrack;
import dev.paperstage.actor.behavior.Look;
import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.body.Grasp;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.math.Vec3;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Đầu phát cắt cảnh: mỗi nhịp đổi đường thời gian thành đúng những lệnh mà gameplay cũng dùng. */
public final class CutscenePlayer {
    /** Những gì đầu phát cần ở engine. */
    public interface Stage {
        /** role 0 là vai chính, 1 là người đi cùng, 2 là người thứ ba. */
        Actor actor(int role);
        /** Đi theo hướng này một nhịp; vật lý và diễn viên cùng tiến. */
        void step(int role, MoveInput input, double dt);
        /** Đặt vào đúng chỗ này, không qua vật lý: đá bay, vật nhau, té ngã. heading (độ) là hướng mặt, NaN là giữ như cũ. */
        void place(int role, Vec3 spot, double heading, double dt);
        void rewind(int role, Vec3 start);
        void camera(double yaw, double pitch, double distance);
        double cameraYaw();
        /** Mắt của người target nằm ở đâu, tính bằng cm quanh chỗ đứng của người đang nhìn; null là không có ai. */
        Vec3 othersEyes(int viewer, int target);
    }

    private final String name;
    /** Một người trong cảnh: đường thời gian riêng, chỗ bắt đầu, tư thế đang giữ. */
    private static final class Lane {
        final int role;
        final Timeline timeline;
        final Vec3 start;
        final Map<String, Playing> playing = new HashMap<>();
        int nextCue;
        Catalog catalog;
        FaceTrack faces;
        String held = "";

        Lane(int role, Timeline timeline, Vec3 start) {
            this.role = role;
            this.timeline = timeline;
            this.start = start;
        }

        /** Vẻ mặt đạo diễn muốn lúc này; dữ liệu biểu cảm đổi thì dịch lại. */
        Look look(Actor actor, double time) {
            if (catalog != actor.catalog()) {
                catalog = actor.catalog();
                faces = catalog.track(timeline.faces());
            }
            return faces == null ? null : faces.at(time);
        }
    }

    private final Timeline timeline;
    private final List<Lane> lanes = new ArrayList<>();
    private double time;
    private double speed = 1;
    private double owed;
    private boolean paused;
    private double[] camera = new double[0];
    private String voice = "";
    private List<Timeline.Choice> choices;
    private JsonView things;

    public CutscenePlayer(String name, Timeline timeline, Vec3 start) {
        this.name = name;
        this.timeline = timeline;
        lanes.add(new Lane(0, timeline, start));
        Timeline.Partner p = timeline.partner();
        if (p != null) lanes.add(new Lane(1, p.timeline(), start.add(new Vec3(p.x(), p.y(), 0))));
        Timeline.Partner q = timeline.third();
        if (q != null) lanes.add(new Lane(2, q.timeline(), start.add(new Vec3(q.x(), q.y(), 0))));
        choices = timeline.choices();
        things = timeline.things();
    }

    /**
     * Diễn tiếp từ đoạn trước mà không đặt lại ai: chỗ ngồi, đà tóc và món đang cầm giữ nguyên.
     * Đoạn không có lựa chọn riêng (một cử chỉ chen vào) thì diễn xong quay về các lựa chọn cũ.
     */
    public void follow(CutscenePlayer before, Stage stage) {
        if (choices.isEmpty() && !timeline.setting().back()) choices = before.choices;
        if (things == null) things = before.things;
        for (Lane lane : lanes)
            for (Lane old : before.lanes)
                if (old.role == lane.role) {
                    lane.held = old.held;
                    hold(stage.actor(lane.role), lane.held);
                }
    }

    /** Đã diễn hết đoạn và đang đợi người chơi chọn. */
    public boolean waiting() { return finished() && !choices.isEmpty(); }
    public List<Timeline.Choice> choices() { return choices; }

    /** Khai báo của món người này đang cầm, để trình duyệt vẽ; null là tay không. */
    public Object held(int role) {
        for (Lane lane : lanes) if (lane.role == role && !lane.held.isEmpty() && things != null && things.has(lane.held)) return things.child(lane.held).map();
        return null;
    }

    private void hold(Actor actor, String id) {
        JsonView thing = id.isEmpty() || things == null || !things.has(id) ? null : things.child(id);
        actor.hold(thing == null ? null : new Grasp.Held(thing.text("shape", "card"), thing.vector("size"), thing.vector("at"),
                thing.has("turn") ? thing.vector("turn") : Vec3.ZERO, thing.has("thumb") ? thing.vector("thumb") : null), null);
    }

    public String name() { return name; }
    public Timeline.Setting setting() { return timeline.setting(); }
    /** Khung tranh phông lúc này {tâm x, tâm y, độ phóng, độ nhoè}; null là không có. */
    public double[] plate() { return timeline.sample("plate", time); }
    public double wind() { double[] v = timeline.sample("wind", time); return v == null ? 0 : v[0]; }
    /** Cảnh trầm xuống tới đâu: 0 như thường, 1 tối và lạnh hẳn, mép khung khép lại. */
    public double mood() { double[] v = timeline.sample("mood", time); return v == null ? 0 : v[0]; }
    private double value(String track, double fallback) { double[] v = timeline.sample(track, time); return v == null ? fallback : v[0]; }
    /** Nét gió lúc va chạm, 0 là không có. */
    public double impact() { return value("impact", 0); }
    /** Người này hiện rõ bao nhiêu: 0 là không có mặt (góc nhìn thứ nhất), giữa chừng là bóng mờ. */
    public double shown(int role) {
        for (Lane lane : lanes) if (lane.role == role) { double[] v = lane.timeline.sample("shown", time); return v == null ? 1 : v[0]; }
        return 1;
    }
    public Vec3 start() { return lanes.getFirst().start; }

    /** Khung hình lúc này {khoảng cách, độ cao ngắm, lệch về ai: -1 vai chính, 1 người đi cùng}; null là máy tự bám. */
    public double[] shot() { return timeline.sample("shot", time); }

    /** Điểm ngắm nằm ở đâu trong khung {ngang, dọc}: 0 là giữa, -1 mép trái hoặc dưới, 1 mép phải hoặc trên. */
    public double[] frame() { double[] v = timeline.sample("frame", time); return v == null ? new double[2] : v; }

    /** Hai người đứng ngang hàng thì ai vẽ đè lên: âm là vai chính, còn lại là người đi cùng. */
    public double front() { double[] v = timeline.sample("front", time); return v == null ? 0 : v[0]; }

    /** Chỗ đặt máy lúc này {góc ngang, góc chúc (độ), đứng cách bao xa (m)}; null là máy của map. */
    public double[] angle() { double[] v = timeline.sample("camera", time); return v == null ? null : v; }

    /** Độ dời hiện tại (m, theo trục y) của các lớp phông được cắt cảnh điều khiển. */
    public Map<String, Double> offsets() {
        Map<String, Double> out = new HashMap<>();
        for (String track : timeline.tracks().keySet()) {
            double[] v = track.startsWith("layer:") ? timeline.sample(track, time) : null;
            if (v != null) out.put(track.substring(6), v[0]);
        }
        return out;
    }
    /** Đạo cụ của cảnh: mọi mô hình có đường "prop:" hay "held:"; hết cảnh thì trở lại như phòng khai. */
    public java.util.Set<String> props() {
        java.util.Set<String> out = new java.util.HashSet<>();
        for (String track : timeline.tracks().keySet()) if (track.startsWith("prop:") || track.startsWith("held:")) out.add(track.substring(5));
        return out;
    }

    /**
     * Khung của một đạo cụ lúc này. "prop:<id>" {x, y, z (m, lệch khỏi chỗ đặt), lăn (độ, quanh trục X)};
     * "held:<id>" {ngang, cao, ra phía máy (cm quanh chân vai chính)}, cùng hệ với handRight, handLeft nên món đồ nằm đúng giữa hai tay.
     */
    public dev.paperstage.math.Affine prop(String id, dev.paperstage.math.Affine frame, Vec3 lead) {
        double[] held = timeline.sample("held:" + id, time);
        if (held != null) return new dev.paperstage.math.Affine(frame.u(), frame.v(), frame.n(), lead.add(new Vec3(-held[2] / 100, held[0] / 100, held[1] / 100)));
        double[] p = timeline.sample("prop:" + id, time);
        if (p == null) return frame;
        double c = Math.cos(Math.toRadians(p[3])), s = Math.sin(Math.toRadians(p[3]));
        var roll = new dev.paperstage.math.Affine(new Vec3(1, 0, 0), new Vec3(0, c, s), new Vec3(0, -s, c), frame.t().add(new Vec3(p[0], p[1], p[2])));
        return roll.compose(new dev.paperstage.math.Affine(frame.u(), frame.v(), frame.n(), Vec3.ZERO));
    }

    /** Độ phủ đen của màn hình: 0 là rõ, 1 là tối hẳn (đường fade của cắt cảnh). */
    public double fade() { double[] v = timeline.sample("fade", time); return v == null ? 0 : v[0]; }
    /** Câu của người không có mặt trong khung hình, dạng "Tên: câu"; rỗng là im. */
    public String voice() { return voice; }
    /** Điểm máy ngắm vào (m, toạ độ map); null là ngắm người. */
    public double[] aim() { return timeline.sample("aim", time); }
    public double time() { return time; }
    public double seconds() { return timeline.seconds(); }
    public boolean paused() { return paused; }
    public boolean finished() { return time >= timeline.seconds() - 1e-9; }
    public void pause(boolean value) { paused = value; }
    public void speed(double value) { speed = Math.clamp(value, 0.05, 4.0); }

    /** Một nhịp của engine: phát nhanh chậm thì chạy nhiều hay ít nhịp nhỏ, mỗi nhịp dài như nhau. */
    public void advance(Stage stage, double dt) {
        if (paused) {
            for (Lane lane : lanes) stage.actor(lane.role).touchUpFace(dt);
            return;
        }
        owed += speed;
        while (owed >= 1 && (!finished() || waiting())) {
            owed -= 1;
            tick(stage, dt);
        }
    }

    /** Tua: diễn lại từ đầu tới lúc đó, nên đà của lò xo, vải, tóc đều đúng như phát bình thường. */
    public void seek(Stage stage, double to, double dt) {
        for (Lane lane : lanes) {
            stage.rewind(lane.role, lane.start);
            lane.nextCue = 0;
            lane.playing.clear();
            lane.held = "";
            hold(stage.actor(lane.role), "");
        }
        voice = "";
        time = 0;
        owed = 0;
        camera = new double[0];
        double end = Math.clamp(to, 0.0, timeline.seconds()) - dt / 2;
        while (time < end) tick(stage, dt);
    }

    private void tick(Stage stage, double wall) {
        double dt = wall * Math.clamp(value("rate", 1), 0.05, 4.0);
        double[] view = timeline.sample("camera", time);
        // Có đường máy quay thì hướng đứng tính theo sân khấu (máy ở góc 0): cắt sang góc khác, người vẫn đứng yên.
        double facing = view == null ? stage.cameraYaw() : 0;
        for (Lane lane : lanes) tick(stage, lane, facing, dt);
        if (view != null && !java.util.Arrays.equals(view, camera)) {
            camera = view;
            stage.camera(view[0], view[1], view[2]);
        }
        time = Math.min(time + dt, timeline.seconds() + dt);
    }

    private void tick(Stage stage, Lane lane, double cameraYaw, double dt) {
        Actor actor = stage.actor(lane.role);
        List<Timeline.Cue> cues = lane.timeline.cues();
        while (lane.nextCue < cues.size() && cues.get(lane.nextCue).t() <= time + 1e-9) {
            fire(stage, lane, actor, cues.get(lane.nextCue++));
        }
        actor.gust(wind());
        actor.performer().direct(lane.look(actor, time));
        double[] turn = lane.timeline.sample("turn", time), move = lane.timeline.sample("move", time), run = lane.timeline.sample("run", time);
        actor.control(control(lane, actor));
        double[] watch = lane.timeline.sample("watch", time);
        double[] gaze = lane.timeline.sample("gaze", time);
        int target = gaze != null ? (int) gaze[0] : lane.role == 0 ? 1 : 0;
        actor.watch(watch == null ? null : stage.othersEyes(lane.role, target), watch == null ? 0 : watch[0]);
        double[] pace = lane.timeline.sample("tempo", time), place = lane.timeline.sample("place", time);
        actor.tempo(pace == null ? 1 : pace[0]);
        if (place != null) {
            stage.place(lane.role, start().add(new Vec3(place[0], place[1], place[2])), turn == null ? Double.NaN : turn[0] - Math.toDegrees(cameraYaw), dt);
            return;
        }
        boolean walking = move != null && Math.hypot(move[0], move[1]) > 0.05;
        if (turn != null && !walking) actor.turnTo(turn[0], cameraYaw);
        stage.step(lane.role, walking ? new MoveInput(move[0], move[1], run != null && run[0] > 0.5, false) : MoveInput.NONE, dt);
    }

    private Control control(Lane lane, Actor actor) {
        Timeline timeline = lane.timeline;
        Map<Part, Playing> poses = new EnumMap<>(Part.class);
        for (Timeline.Pose p : timeline.poses()) {
            if (p.t() > time + 1e-9) break;
            for (Part part : Part.values()) {
                if (part == Part.FACE || !p.parts().isEmpty() && !p.parts().contains(part.name())) continue;
                if (p.name().isEmpty()) poses.remove(part);
                else poses.put(part, lane.playing.computeIfAbsent(p.name() + "@" + p.t(), k -> new Playing(actor.catalog().pose(p.name()))));
            }
        }
        Map<Integer, Vec3> bones = new HashMap<>();
        for (String track : timeline.tracks().keySet()) {
            if (!track.startsWith("bone:")) continue;
            Vec3 angle = vector(timeline, track);
            if (angle != null) bones.put(Bones.named(track.substring(5)), angle);
        }
        return new Control(vector(timeline, "look"), vector(timeline, "handRight"), vector(timeline, "handLeft"),
                vector(timeline, "footRight"), vector(timeline, "footLeft"), bones, poses);
    }

    private Vec3 vector(Timeline timeline, String track) {
        double[] v = timeline.sample(track, time);
        return v == null ? null : new Vec3(v[0], v[1], v[2]);
    }

    private void fire(Stage stage, Lane lane, Actor actor, Timeline.Cue cue) {
        switch (cue.type()) {
            case "hold" -> hold(actor, lane.held = cue.value());
            case "act" -> actor.performer().perform(cue.value());
            case "stop" -> {
                if (cue.value().isEmpty()) actor.performer().stopAll();
                else actor.performer().stop(cue.value());
            }
            case "say" -> actor.say(cue.value(), stage.cameraYaw());
            case "chat" -> actor.chat(cue.value());
            case "hush" -> actor.hush();
            case "voice" -> voice = cue.value();
            case "group" -> actor.performer().group(cue.value());
            case "situation" -> actor.performer().setSituation(actor.catalog().situation(cue.value()), cue.on());
            default -> throw new IllegalStateException(cue.type());
        }
    }

    /** Thử trước mọi mã và tên tư thế, để lỗi báo ngay khi bấm phát chứ không phải giữa cảnh. */
    public void check(Actor lead, Actor partner, Actor third) {
        for (Lane lane : lanes) check(lane.timeline, lane.role == 0 ? lead : lane.role == 1 ? partner : third);
    }

    private static void check(Timeline timeline, Actor actor) {
        actor.catalog().track(timeline.faces());
        for (Timeline.Pose p : timeline.poses()) if (!p.name().isEmpty()) actor.catalog().pose(p.name());
        for (Timeline.Cue c : timeline.cues()) {
            if (c.type().equals("act") || c.type().equals("stop") && !c.value().isEmpty()) actor.catalog().get(c.value());
            if (c.type().equals("group") && !c.value().isEmpty()) actor.catalog().group(c.value());
            if (c.type().equals("situation")) actor.catalog().situation(c.value());
        }
        for (String track : timeline.tracks().keySet()) if (track.startsWith("bone:")) Bones.named(track.substring(5));
    }
}

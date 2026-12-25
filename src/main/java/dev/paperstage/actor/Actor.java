package dev.paperstage.actor;

import dev.paperstage.actor.body.Grasp;
import dev.paperstage.actor.body.Handle;
import dev.paperstage.actor.body.PoseEdit;
import dev.paperstage.math.Smooth;
import dev.paperstage.math.Vec3;
import dev.paperstage.actor.behavior.Catalog;
import dev.paperstage.actor.behavior.Performer;
import dev.paperstage.actor.body.Character3D;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.body.Rig;
import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FaceProfile;
import dev.paperstage.actor.face.LiveFace;
import dev.paperstage.actor.wardrobe.Outfit;

/** Một diễn viên trong cảnh: thân, mặt và bộ ghép hành vi. */
public final class Actor {
    private static final double MOVING = 0.05;
    private static final double CM = 100;

    private final CharacterSheet sheet;
    private final Catalog catalog;
    private final Character3D character;
    private Performer performer;
    private final FaceProfile profile;
    private LiveFace face;
    private LiveFace portrait;
    private String line = "";
    private String caption = "";
    private boolean suspicious;
    private Control control = Control.NONE;
    private Double heading;
    private Vec3 watched;
    private double attention;

    /** previous: diễn viên trước khi dữ liệu đổi; hồ sơ không đổi thì dùng lại lưới và xương, không dựng lại. */
    public Actor(CharacterSheet sheet, Catalog catalog, Actor previous) {
        this.sheet = sheet;
        this.catalog = catalog;
        if (previous != null && previous.sheet.source().equals(sheet.source())) {
            character = previous.character;
        } else {
            Rig rig = new Rig(sheet.data().child("body"), sheet.data().child("collision"));
            character = new Character3D(rig, Outfit.dress(rig, sheet.data(), sheet.heads()));
        }
        performer = new Performer(catalog, character.animator());
        profile = new FaceProfile(sheet.data().child("face"), catalog.visemes());
        face = new LiveFace(profile);
        performer.addFace(face);
    }

    public CharacterSheet sheet() { return sheet; }
    public Catalog catalog() { return catalog; }
    public Character3D character() { return character; }
    public Performer performer() { return performer; }
    /** Gió thổi ngang cảnh, làm bay tóc và vải. */
    public void gust(double value) { character.animator().gust(value); }

    /** Gương mặt trên người trong cảnh. */
    public LiveFace face() { return face; }
    /** Gương mặt cận cảnh khi đang thoại, không thì null. */
    public LiveFace portrait() { return portrait; }
    public String line() { return line; }
    /** Câu đang nói khi trò chuyện thường: hiện phụ đề, không mở cận mặt. */
    public String caption() { return caption; }

    public PoseEdit pose() { return character.animator().edit(); }
    public Vec3 joint(Handle handle) { return character.animator().joint(handle); }

    public void spread(boolean on) { character.animator().spread(on); }

    /** Vừa làm việc khác vừa nói: miệng mấp máy, không quay về máy quay, đang đi vẫn nói được. */
    public void chat(String text) {
        hush();
        caption = text;
        face.speak(text);
    }

    /** vx, vy: vận tốc trong thế giới (mét/giây). Đi đâu thì quay mặt về đó. */
    /** Giữ nét mặt này cho tới khi đổi; rỗng là để mặt tự sống. */
    public void wear(String feel) { performer.direct(feel.isEmpty() ? null : catalog.expression(feel).look(1)); }

    /** Phản ứng nhanh gấp mấy lần lúc thường: đánh nhau thì đòn phải tới ngay. */
    public void tempo(double value) { character.animator().tempo(value); }

    /** Bước theo vận tốc này nhưng mặt giữ hướng heading (độ; NaN là như cũ): lùi, né, lết. */
    public void glide(double dt, double vx, double vy, double toward) {
        Double before = heading;
        if (!Double.isNaN(toward)) heading = toward;
        else if (heading == null) heading = character.animator().yaw();
        update(dt, vx, vy, Math.hypot(vx, vy) > 2.6, false);
        heading = before;
    }

    public void update(double dt, double vx, double vy, boolean run, boolean airborne) {
        boolean moving = Math.hypot(vx, vy) > MOVING;
        if (moving && portrait != null) hush(); // cận mặt thì đứng lại; câu trò chuyện thường vẫn nói tiếp
        performer.walking(airborne ? 3 : moving ? run ? 2 : 1 : 0);
        if (heading != null) character.animator().face(heading);
        else if (moving) character.animator().face(Math.toDegrees(Math.atan2(vy, -vx)));
        character.animator().move(vy * CM, -vx * CM, run);
        performer.update(dt);
        character.animator().control(control);
        character.update(dt);
        // Mắt đi nốt phần mà đầu chưa quay tới.
        if (control.look() != null) {
            face.wish().set(FaceChannel.GAZE_X, character.animator().gazeX());
            face.wish().set(FaceChannel.GAZE_Y, character.animator().gazeY());
        }
        if (watched != null && attention > 0) {
            double[] gaze = character.animator().gazeAt(watched);
            mixGaze(FaceChannel.GAZE_X, gaze[0]);
            mixGaze(FaceChannel.GAZE_Y, gaze[1]);
        }
        face.attention(watched == null ? 0 : attention);
        face.update(dt);
        if (portrait != null) portrait.update(dt);
    }

    private void mixGaze(FaceChannel channel, double aimed) {
        for (int side = 0; side < 2; side++) face.wish().set(channel, side, Smooth.lerp(face.wish().get(channel, side), aimed, attention));
    }

    /** Con ngươi bám một điểm (cm quanh chỗ đứng), đầu và nét mặt vẫn tự do; weight 0 là trả mắt về cho nét mặt. */
    public void watch(Vec3 point, double weight) {
        watched = point;
        attention = Math.clamp(weight, 0.0, 1.0);
    }
    /** Chăm chú nhìn một điểm: đầu xoay thêm cho vừa tầm mắt rồi con ngươi bám đúng vào đó. */
    public void study(Vec3 point, double weight) {
        character.animator().study(weight > 0.5 ? point : null);
        watch(point, weight);
    }
    /** Điểm giữa hai mắt, cm quanh chỗ đứng. */
    public Vec3 eyes() { return character.animator().eyes(); }

    /** Cảnh dừng hình mà đang chỉnh cơ mặt thì chỉ mặt đổi theo. */
    public void touchUpFace(double dt) {
        if (performer.rig() == null) return;
        performer.touchUp(dt);
        face.update(dt);
    }

    /** Giữ mặt về một hướng (độ) dù đang bước ngang hay lùi; null là đi đâu quay mặt về đó. */
    public void heading(Double degrees) { heading = degrees; }
    /** Một xentimét trên người bằng bao nhiêu mét trong cảnh. */
    public double unit() { return sheet.data().number("height", 1) / CM; }

    /** Điều khiển đè lên chuyển động tự sinh, giữ nguyên tới khi đặt cái khác. */
    public void control(Control value) { control = value; }
    public Control control() { return control; }

    /** Món đang cầm, để ngón tay nắm theo hình món đó. */
    public void hold(Grasp.Held right, Grasp.Held left) { character.animator().hold(right, left); }

    /** Về trạng thái lúc mới vào cảnh, để cắt cảnh phát hay tua đều ra một kết quả. */
    public void restart() {
        hush();
        heading = null;
        watch(null, 0);
        control = Control.NONE;
        gust(0);
        tempo(1);
        hold(null, null);
        character.reset();
        performer = new Performer(catalog, character.animator());
        face = new LiveFace(profile);
        performer.addFace(face);
    }

    /** Quay mặt theo góc nhìn: 0 là đối diện máy quay đang có góc ngang cameraYaw (radian). */
    public void turnTo(double degrees, double cameraYaw) { character.animator().face(degrees - Math.toDegrees(cameraYaw)); }

    public double walkSpeed() { return sheet.data().child("speed").number("walk", 1.6); }
    public double runSpeed() { return sheet.data().child("speed").number("run", 3.7); }

    /** Mở cận mặt và nói một câu; miệng mấp máy theo chữ. */
    public void say(String text, double cameraYaw) {
        hush();
        line = text;
        turnTo(sheet.data().number("talkAngle", 22), cameraYaw);
        if (!catalog.talkAct().isEmpty()) performer.perform(catalog.talkAct());
        suspicious = !catalog.talkFace().isEmpty() && performer.group() == null && performer.mood().id().equals(catalog.neutral())
                && performer.perform(catalog.talkFace()).done();
        portrait = new LiveFace(profile);
        performer.addFace(portrait);
        performer.update(0);
        for (int i = 0; i < 40; i++) portrait.update(0.05);
        portrait.speak(text);
        face.speak(text);
    }

    public void hush() {
        if (!caption.isEmpty()) {
            caption = "";
            face.speak("");
        }
        if (portrait == null) return;
        if (!catalog.talkAct().isEmpty()) performer.stop(catalog.talkAct());
        if (suspicious) performer.stop(catalog.talkFace());
        performer.removeFace(portrait);
        face.speak("");
        portrait = null;
        line = "";
    }
}

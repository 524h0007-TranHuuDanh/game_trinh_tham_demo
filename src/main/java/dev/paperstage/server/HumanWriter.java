package dev.paperstage.server;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.behavior.Action;
import dev.paperstage.actor.behavior.Behavior;
import dev.paperstage.actor.behavior.Expression;
import dev.paperstage.actor.behavior.Performer;
import dev.paperstage.actor.behavior.Situation;
import dev.paperstage.actor.body.BodyAnimator;
import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.LiveFace;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Quat;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.Json;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Gói diễn viên cho trình duyệt: lưới gửi một lần, còn mỗi nhịp chỉ gửi tư thế, vải và nét mặt dạng nhị phân.
 * Thứ tự các trường phải khớp với web/js/human/human.js. Chỉ được gọi từ luồng engine.
 */
final class HumanWriter {
    private static final double CLOTH_SCALE = 100;
    /** Số nấc trong một đơn vị khi gửi lưới: 1/1024 cm. */
    private static final int FINE = 1024;

    private final Engine engine;
    /** 0 là vai chính, 1 là người đi cùng. */
    private final int role;
    private Map<String, Object> state;
    private long stateStamp = -1;

    private final java.util.function.Supplier<dev.paperstage.scene.Hero> who;
    private final java.util.function.IntSupplier number;

    HumanWriter(Engine engine, int role) { this(engine, role, () -> engine.hero(role), () -> engine.castNumber(role)); }

    /** Người trong đám đông: không có vai, who là chỗ đang đứng (null khi mới chỉ dựng sẵn). */
    HumanWriter(Engine engine, java.util.function.Supplier<dev.paperstage.scene.Hero> who, java.util.function.IntSupplier number) { this(engine, -1, who, number); }

    private HumanWriter(Engine engine, int role, java.util.function.Supplier<dev.paperstage.scene.Hero> who, java.util.function.IntSupplier number) {
        this.engine = engine;
        this.role = role;
        this.who = who;
        this.number = number;
    }

    Map<String, Object> frame() {
        Actor actor = who.get().actor();
        if (actor == null) return null;
        LiveFace portrait = actor.portrait();
        Vec3 at = who.get().body().position();
        return Json.object("at", List.of(at.x(), at.y(), at.z()), "caption", engine.cutscene() != null && actor.caption().isEmpty() ? actor.line() : actor.caption(), "scale", actor.sheet().data().number("height", 1), "name", actor.sheet().name(), "held", role < 0 || engine.cutscene() == null || engine.cutscene().held(role) == null ? null : Json.object("right", engine.cutscene().held(role)), "heading", actor.character().animator().yaw(), "raised", engine.cutscene() == null ? 0 : actor.character().animator().raised() / 100,
                "shown", role < 0 || engine.cutscene() == null ? 1 : engine.cutscene().shown(role),
                "key", key(), "mien", mien(actor.face()), "data", engine.catalogNumber(), "body", base64(body(actor)),
                // trong cắt cảnh chỉ có phụ đề: khung chân dung trò chuyện không chen vào
                "portrait", portrait == null || engine.cutscene() != null ? null : mien(portrait), "line", engine.cutscene() != null ? "" : actor.line(), "state", role < 0 ? null : state(actor));
    }

    /** Mức co cho mặt vẽ (tranh hay 3D), thứ tự khớp MIEN trong head_art.js: khúc đầu là trung bình, rồi từng bên trái, phải màn hình. */
    private static List<Double> mien(LiveFace face) {
        int n = MIEN.length;
        Double[] out = new Double[n * 3];
        for (int i = 0; i < n; i++) {
            double left = shown(face, MIEN[i], 0), right = shown(face, MIEN[i], 1);
            out[i] = round((left + right) / 2);
            out[n + i] = round(left);
            out[2 * n + i] = round(right);
        }
        return List.of(out);
    }

    private static final FaceChannel[] MIEN = {FaceChannel.EYELID, FaceChannel.JAW, FaceChannel.INNER_BROW, FaceChannel.OUTER_BROW, FaceChannel.LOWER_BROW,
            FaceChannel.FROWN, FaceChannel.CHEEK, FaceChannel.CORNER_DOWN, FaceChannel.STRETCH, FaceChannel.PUCKER, FaceChannel.GAZE_X,
            FaceChannel.GAZE_Y, FaceChannel.FLUSH, FaceChannel.TEARS, FaceChannel.UPPER_LIP, FaceChannel.DROOP_BROW, FaceChannel.PUPIL, FaceChannel.EYE_RING,
            FaceChannel.LOWER_LIP, FaceChannel.CHIN, FaceChannel.PUFF, FaceChannel.TEETH, FaceChannel.NOSTRIL, FaceChannel.SKEW, FaceChannel.GLOOM};

    /** Mí mắt tính cả lúc chớp. */
    private static double shown(LiveFace face, FaceChannel c, int side) {
        double v = face.act().get(c, side);
        return c == FaceChannel.EYELID ? face.blink() * Math.min(1.25, v) : v;
    }

    private static double round(double v) { return Math.round(v * 1000) / 1000.0; }

    private static String base64(ByteBuffer buffer) { return Base64.getEncoder().encodeToString(buffer.array()); }

    private static ByteBuffer little(int size) { return ByteBuffer.allocate(size).order(ByteOrder.LITTLE_ENDIAN); }

    /** tư thế (8 số mỗi xương), 4 độ gập, vị trí và hướng đầu, đà tóc; rồi vị trí và pháp tuyến của vải. */
    private static ByteBuffer body(Actor actor) {
        BodyAnimator a = actor.character().animator();
        List<Mesh> cloths = actor.character().garments().stream().filter(g -> g.cloth() != null).map(Garment::mesh).toList();
        int floats = a.dualQuaternions().length + 4 + 3 + 4 + a.hair().offsets().length;
        ByteBuffer out = little(floats * 4 + cloths.stream().mapToInt(m -> m.positions.length * 3).sum());
        for (float v : a.dualQuaternions()) out.putFloat(v);
        for (double v : a.bends()) out.putFloat((float) v);
        Vec3 head = a.position(Bones.HEAD);
        out.putFloat((float) head.x()).putFloat((float) head.y()).putFloat((float) head.z());
        Quat q = a.rotation(Bones.HEAD);
        out.putFloat((float) q.x()).putFloat((float) q.y()).putFloat((float) q.z()).putFloat((float) q.w());
        for (double v : a.hair().offsets()) out.putFloat((float) v);
        for (Mesh m : cloths) {
            for (float v : m.positions) out.putShort((short) Math.round(v * CLOTH_SCALE));
            for (float v : m.normals) out.put((byte) Math.round(v * 127));
        }
        return out;
    }

    /** Việc đang làm, bối cảnh và nút nào đang bấm được; chỉ tính lại khi có thay đổi. */
    private Map<String, Object> state(Actor actor) {
        Performer p = actor.performer();
        long stamp = (long) engine.catalogNumber() << 40 | (long) engine.castNumber(role) << 20 | p.version();
        if (stamp == stateStamp) return state;
        Map<String, Object> fit = new LinkedHashMap<>();
        for (Behavior b : actor.catalog().behaviors()) {
            Performer.Fit f = p.preview(b.id());
            if (f != Performer.Fit.FREE) fit.put(b.id(), f.name());
        }
        stateStamp = stamp;
        state = Json.object("doing", p.doing().stream().map(Behavior::id).toList(),
                "text", String.join("  +  ", p.doing().stream().map(b -> b.name() + " " + b.code()).toList()),
                "on", p.situations().stream().map(Situation::id).toList(), "fit", fit);
        return state;
    }

    /** Đổi vai thì trình duyệt tải lại. */
    private int key() { return number.getAsInt(); }

    /** Hồ sơ nhân vật và danh sách những việc bấm được, cho phần vẽ và bảng điều khiển. */
    String sheet() {
        Actor actor = who.get().actor();
        if (actor == null) return "{\"sheet\":null}";
        List<Object> acts = new ArrayList<>(), events = new ArrayList<>(), situations = new ArrayList<>();
        for (Behavior b : actor.catalog().behaviors()) {
            String facs = b instanceof Expression e ? e.facs() : "";
            boolean auto = actor.catalog().moves().contains(b.id());
            acts.add(Json.object("id", b.id(), "code", b.code(), "name", b.name(), "action", b instanceof Action, "facs", facs, "auto", auto));
        }
        actor.catalog().events().forEach(e -> events.add(Json.object("id", e.id(), "code", e.code(), "name", e.name())));
        for (Situation s : actor.catalog().situations()) situations.add(Json.object("id", s.id(), "name", s.name()));
        Object source = Json.parse(actor.sheet().source());
        return Json.write(Json.object("key", key(), "data", engine.catalogNumber(), "sheet", source,
                "acts", acts, "events", events, "situations", situations));
    }

    /** Số mảnh; mỗi mảnh: đầu mục 6 số nguyên (cờ 8: uv là khoảng cách tới móng và nếp gấp), rồi vị trí, pháp tuyến, uv, xương, trọng số, tâm xoay, tam giác. */
    byte[] model() {
        Actor actor = who.get().actor();
        if (actor == null) throw new IllegalArgumentException("Chưa có diễn viên nào");
        return model(actor);
    }

    /** Lưới của một diễn viên; người đang đi lại vẫn gọi được từ luồng khác, vì vải lấy lệch một nhịp thì nhịp sau đã gửi lại. */
    static byte[] model(Actor actor) {
        List<Garment> garments = actor.character().garments();
        int size = 4;
        for (Garment g : garments) {
            Mesh m = g.mesh();
            size += 24 + m.positions.length * 8 + (m.uv == null ? 0 : m.uv.length * 4) + m.indices.length * 4
                    + (m.bones == null ? 0 : m.vertices() * (4 + 16 + 12));
        }
        ByteBuffer out = little(size).putInt(garments.size());
        for (Garment g : garments) {
            Mesh m = g.mesh();
            out.putInt(g.material().code()).putInt(m.vertices()).putInt(m.indices.length)
                    .putInt((g.cloth() != null ? 1 : 0) | (m.uv != null ? 2 : 0) | (m.bones != null ? 4 : 0) | (g.fine() ? 8 : 0))
                    .putInt(g.cloth() != null ? g.cloth().fineRows() : 0).putInt(g.cloth() != null ? g.cloth().fineColumns() : 0);
            for (float v : m.positions) out.putFloat(trim(v, FINE));
            for (float v : m.normals) out.putFloat(trim(v, FINE / 2));
            if (m.uv != null) for (float v : m.uv) out.putFloat(trim(v, FINE * 4));
            if (m.bones != null) {
                for (int v : m.bones) out.put((byte) v);
                for (float v : m.weights) out.putFloat(trim(v, FINE));
                for (float v : m.centers != null ? m.centers : m.positions) out.putFloat(trim(v, FINE));
            }
            for (int v : m.indices) out.putInt(v);
        }
        return out.array();
    }

    /** Bỏ phần lẻ dưới 1/steps: mắt không thấy, mà đuôi số toàn 0 nên nén nhẹ gần một nửa. steps là luỹ thừa của 2. */
    private static float trim(float v, int steps) { return (float) Math.round(v * steps) / steps; }
}

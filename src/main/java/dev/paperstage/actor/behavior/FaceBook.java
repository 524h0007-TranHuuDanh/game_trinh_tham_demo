package dev.paperstage.actor.behavior;

import dev.paperstage.actor.pose.Posture;
import dev.paperstage.math.Keyframes;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.Inheritance;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Dịch biểu cảm trong data/behavior/expressions.json thành vẻ mặt. Một biểu cảm khai:
 * base: kế thừa biểu cảm khác, chỉ ghi chỗ khác; facs, extra: công thức AU và phần ngoài FACS;
 * muscles: { cơ: mức | [trái, phải] } đè lên từng cơ; amount: cả vẻ mặt mạnh nhẹ bao nhiêu lần;
 * keys: [{ t, face, amount, muscles, ease }] các khung hình nối mượt vào nhau, loop: lặp lại sau bấy nhiêu giây.
 */
final class FaceBook {
    private static final JsonView NOTHING = new JsonView(Map.of());

    private final JsonView all;
    private final FacsTable facs;

    FaceBook(JsonView all, FacsTable facs) {
        this.all = all;
        this.facs = facs;
    }

    /** Nội dung đầy đủ sau khi trộn với mọi đời gốc. Tên và ký hiệu là của riêng từng biểu cảm. */
    JsonView full(String id) { return new JsonView(resolve(id, new LinkedHashSet<>())); }

    private Map<String, Object> resolve(String id, Set<String> seen) {
        if (!seen.add(id)) throw new IllegalArgumentException("Biểu cảm kế thừa vòng tròn: " + String.join(" → ", seen) + " → " + id);
        if (!all.has(id)) throw new IllegalArgumentException("Không có biểu cảm '" + id + "'");
        JsonView own = all.child(id);
        if (!own.has(Inheritance.BASE)) return Inheritance.merge(Map.of(), own.map());
        Map<String, Object> parent = new LinkedHashMap<>(resolve(own.text(Inheritance.BASE, ""), seen));
        parent.remove("code");
        parent.remove("name");
        return Inheritance.merge(parent, own.map());
    }

    /** Vẻ mặt đứng yên: lấy của gốc (hoặc công thức riêng), nhân mức chung, rồi đè từng cơ. full đã chặn kế thừa vòng tròn. */
    Look look(String id) {
        JsonView own = all.child(id);
        boolean child = own.has(Inheritance.BASE);
        Look from = child ? look(own.text(Inheritance.BASE, "")) : null;
        Look start = child && !own.has("facs") ? from.with(part(own, "extra"))
                : new Look(facs.compile(own.text("facs", ""), part(own, "extra")), child ? from.posture() : posture(own));
        if (child && own.has("posture")) start = new Look(start.face(), posture(own));
        return start.scaled(own.number("amount", 1)).with(part(own, "muscles"));
    }

    private static Posture posture(JsonView json) {
        JsonView p = part(json, "posture");
        return new Posture(p.has("torso") ? p.vector("torso") : Vec3.ZERO, p.has("head") ? p.vector("head") : Vec3.ZERO,
                p.number("shoulders", 0), p.number("tremble", 0), p.number("breath", 1));
    }

    /** Các khung hình của biểu cảm; null nếu nó đứng yên. */
    FaceTrack track(String id) {
        JsonView json = full(id);
        return json.children("keys").isEmpty() ? null : track(json.children("keys"), json.number("loop", 0), look(id));
    }

    /** own: vẻ mặt của khóa không nói lấy biểu cảm nào; null thì khóa như vậy là chỗ nhả ra. */
    FaceTrack track(List<JsonView> list, double loop, Look own) {
        List<Keyframes.Key> keys = new ArrayList<>();
        for (JsonView k : list) {
            String face = k.text("face", "");
            Look from = face.isEmpty() ? own : still(face);
            if (from == null && k.has("muscles")) from = new Look(new dev.paperstage.actor.face.FacePose(), Posture.CALM);
            Look look = from == null ? null : from.scaled(k.number("amount", 1)).with(part(k, "muscles"));
            keys.add(new Keyframes.Key(k.number("t", 0), look == null ? null : look.numbers(), Keyframes.Ease.named(k.text("ease", "smooth"))));
        }
        return FaceTrack.of(keys, loop);
    }

    private Look still(String id) {
        full(id);
        return look(id);
    }

    private static JsonView part(JsonView json, String key) { return json.has(key) ? json.child(key) : NOTHING; }
}

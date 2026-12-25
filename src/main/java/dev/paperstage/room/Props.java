package dev.paperstage.room;

import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Những thứ trong phòng người ta động vào được: đồ đạc bị kéo đi, món đang nằm trên tay, và các điểm bám. */
final class Props {
    /** Điểm bám trong thế giới (mét) và hướng lòng bàn tay ép vào. */
    record Grip(Vec3 at, Vec3 into) { }

    private JsonView doc;
    private final Map<String, Vec3> shifts = new HashMap<>();
    private String right = "", left = "";

    void load(JsonView value) { doc = value; }

    void reset() {
        shifts.clear();
        lying.clear();
        right = left = "";
    }

    String right() { return right; }
    String left() { return left; }

    void take(String thing, boolean rightHand) {
        if (rightHand) right = thing;
        else left = thing;
    }

    void put(boolean rightHand) { take("", rightHand); }

    JsonView thing(String id) {
        JsonView things = doc != null && doc.has("things") ? doc.child("things") : null;
        return things != null && things.has(id) ? things.child(id) : null;
    }

    private static List<String> names(JsonView o, String key) { return o.list(key).stream().map(String::valueOf).toList(); }

    /** Những vật đã đặt trên map có thể bị kéo hay cầm đi. */
    Set<String> loose() {
        Set<String> out = new HashSet<>();
        if (doc == null) return out;
        for (String group : List.of("objects", "things")) {
            if (!doc.has(group)) continue;
            JsonView all = doc.child(group);
            for (Object key : all.map().keySet()) out.addAll(names(all.child((String) key), "moves"));
        }
        return out;
    }

    /** Món có vài chỗ đặt (spots) thì đang nằm ở chỗ nào; chỗ ghi đầu tiên là chỗ ban đầu. */
    private final Map<String, String> lying = new HashMap<>();

    /** Món này có chỗ đặt hẳn hoi, không bỏ túi được. */
    boolean placed(String id) { return thing(id) != null && thing(id).has("spots"); }

    /** Chỗ món đồ đang nằm: { at, into, base, stand }. */
    JsonView spot(String id) {
        JsonView spots = thing(id).child("spots");
        return spots.child(lying.getOrDefault(id, (String) spots.map().keySet().iterator().next()));
    }

    /** Chọn chỗ đặt gần người nhất cho món sắp để xuống; mô hình của nó dời theo sang đó. */
    void settleNear(String id, Vec3 from) {
        JsonView spots = thing(id).child("spots");
        String best = null;
        for (Object key : spots.map().keySet()) {
            if (best == null || spots.child((String) key).vector("at").sub(from).length() < spots.child(best).vector("at").sub(from).length()) best = (String) key;
        }
        lying.put(id, best);
        Vec3 home = spots.child((String) spots.map().keySet().iterator().next()).vector("base"), now = spots.child(best).vector("base");
        names(thing(id), "moves").forEach(model -> shifts.put(model, now.sub(home)));
    }

    /** Vật đang bị dời đi bao xa; null là nó đang nằm trên tay người. */
    Vec3 shift(String placement) {
        for (String held : List.of(right, left)) {
            JsonView thing = held.isEmpty() ? null : thing(held);
            if (thing != null && names(thing, "moves").contains(placement)) return null;
        }
        return shifts.getOrDefault(placement, Vec3.ZERO);
    }

    /** Kéo cả bộ đồ của một đồ vật (ghế và cái áo vắt trên ghế) tới chỗ lệch này. */
    void push(JsonView object, Vec3 by) { names(object, "moves").forEach(id -> shifts.put(id, by)); }

    Vec3 pushed(JsonView object) {
        List<String> all = object == null ? List.of() : names(object, "moves");
        return all.isEmpty() ? Vec3.ZERO : shifts.getOrDefault(all.getFirst(), Vec3.ZERO);
    }

    /** Điểm bám theo tên: của chính đồ vật thì đi theo khi nó bị kéo, không thì tìm trong points của phòng. */
    Grip grip(JsonView object, String name) {
        if (object != null && object.has("spots") && name.equals("vat")) return read(spot(idOf(object)));
        if (object != null && object.has("grips") && object.child("grips").has(name)) {
            Grip g = read(object.child("grips").child(name));
            return new Grip(g.at.add(pushed(object)), g.into);
        }
        if (doc.has("points") && doc.child("points").has(name)) return read(doc.child("points").child(name));
        throw new IllegalArgumentException("Phòng không có điểm bám '" + name + "'");
    }

    private String idOf(JsonView object) {
        JsonView things = doc.child("things");
        for (Object key : things.map().keySet()) if (things.child((String) key).map() == object.map()) return (String) key;
        throw new IllegalArgumentException("Món này không có trong things của phòng");
    }

    private static Grip read(JsonView g) { return new Grip(g.vector("at"), g.has("into") ? g.vector("into") : null); }
}

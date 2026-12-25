package dev.paperstage.life;

import dev.paperstage.storage.JsonView;
import dev.paperstage.storage.Json;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Một đơn đặt món, đọc từ mục "delivery" trong data/life: chờ theo giờ game, shipper bấm chuông, gọi nhắc,
 * không ai nhận thì bỏ về (tiền đã trả là mất). Mỗi lúc chỉ có một đơn.
 */
public final class Delivery {
    /** Chuyện vừa xảy ra trong nhịp này. */
    public enum Event { NONE, ARRIVED, CALLING, LEFT }

    private JsonView doc;
    private JsonView dish;       // món đang đặt; null là không có đơn
    private boolean atDoor, called;
    private double left;         // giờ game còn lại của chặng đang đi

    private java.util.function.Predicate<String> seen = mark -> false;

    /** Để biết món quen lúc này gồm những gì. */
    public void knows(java.util.function.Predicate<String> marks) { seen = marks; }

    void load(JsonView value) {
        doc = value;
        restart();
    }

    void restart() { dish = null; atDoor = called = false; }

    public boolean pending() { return dish != null; }
    public boolean atDoor() { return atDoor; }

    public String order(String id, Wallet wallet) {
        if (doc == null) throw new IllegalArgumentException("Không có chỗ nào giao tới đây");
        if (dish != null) return "Đang chờ " + dish.text("name", "món") + ", nhận xong rồi đặt tiếp";
        JsonView wanted = id.equals(USUAL) && usual() != null ? usual() : dish(id);
        if (!wallet.spend((int) wanted.number("price", 0))) return "Không đủ tiền mua " + wanted.text("name", id);
        dish = wanted;
        atDoor = called = false;
        left = wanted.number("hours", 0.5);
        return "Đã đặt " + wanted.text("name", id);
    }

    Event tick(double hours) {
        if (dish == null) return Event.NONE;
        left -= hours;
        if (!atDoor) {
            if (left > 0) return Event.NONE;
            atDoor = true;
            left = doc.number("patience", 1);
            return Event.ARRIVED;
        }
        if (left <= 0) {
            restart();
            return Event.LEFT;
        }
        if (called || left > doc.number("patience", 1) / 2) return Event.NONE;
        called = true;
        return Event.CALLING;
    }

    /** Nhận túi đồ ở cửa: trả về mã món cầm lên tay; rỗng là shipper chưa tới. */
    String receive() {
        if (!atDoor) return "";
        String thing = dish.text("thing", "");
        restart();
        return thing;
    }

    /** Câu báo cho mỗi chuyện, ghi trong data; món nào có câu riêng thì dùng câu của món. */
    String line(Event event, String fallback) {
        String key = event.name().toLowerCase();
        return dish != null && dish.has(key) ? dish.text(key, fallback) : doc.text(key, fallback);
    }

    public String describe() {
        if (doc == null) return "Không có chỗ nào giao tới đây";
        if (dish == null) return "Chưa đặt gì";
        return dish.text("name", "Món") + (atDoor ? ": shipper đang đứng ngoài cửa" : String.format(": còn %d phút nữa tới", Math.round(left * 60)));
    }

    public List<Object> menu() {
        List<Object> out = new ArrayList<>();
        JsonView usual = usual();
        if (usual != null) out.add(Json.object("id", USUAL, "name", "Gọi như mọi khi", "note", usual.text("name", ""), "price", (int) usual.number("price", 0)));
        if (doc != null) for (JsonView d : doc.children("menu"))
            out.add(Json.object("id", d.text("id", ""), "name", d.text("name", ""), "price", (int) d.number("price", 0)));
        return out;
    }

    private static final String USUAL = "nhu_moi_khi";

    /** Món quen: mục cuối cùng trong "usual" mà mốc "after" đã qua. */
    private JsonView usual() {
        JsonView found = null;
        if (doc != null) for (JsonView u : doc.children("usual"))
            if (!u.has("after") || seen.test(u.text("after", ""))) found = u;
        return found;
    }

    private JsonView dish(String id) {
        for (JsonView d : doc.children("menu")) if (d.text("id", "").equals(id)) return d;
        throw new IllegalArgumentException("Không có món '" + id + "', chọn một trong " + menu().stream().map(m -> ((Map<?, ?>) m).get("id")).toList());
    }
}

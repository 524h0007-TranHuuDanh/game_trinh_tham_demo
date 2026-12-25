package dev.paperstage.life;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Đồ nâng cấp máy và phòng, đọc từ mục "upgrades" trong data/life. Mỗi món có thể kéo thêm người xem ("viewers"),
 * bù nhu cầu theo giờ ("perHour") hoặc làm phòng đổi cảnh ("signal").
 */
public final class Upgrades {
    private List<JsonView> items = List.of();
    private final Set<String> owned = new LinkedHashSet<>();

    void load(JsonView life) {
        items = life == null || !life.has("upgrades") ? List.of() : life.children("upgrades");
        owned.clear();
    }

    public String buy(String id, Wallet wallet) {
        JsonView item = items.stream().filter(i -> i.text("id", "").equals(id)).findFirst().orElseThrow(() ->
                new IllegalArgumentException("Không bán '" + id + "', chọn một trong " + items.stream().map(i -> i.text("id", "")).toList()));
        String name = item.text("name", id);
        if (owned.contains(id)) return "Có " + name + " rồi";
        if (!wallet.spend((int) item.number("price", 0))) return "Không đủ tiền mua " + name;
        owned.add(id);
        return "Đã mua " + name;
    }

    private List<JsonView> mine() { return items.stream().filter(i -> owned.contains(i.text("id", ""))).toList(); }

    /** Tích các hệ số của đồ đã mua. */
    public double factor(String key) { return mine().stream().mapToDouble(i -> i.number(key, 1)).reduce(1, (a, b) -> a * b); }

    double perHour(String need) {
        return mine().stream().mapToDouble(i -> i.has("perHour") ? i.child("perHour").number(need, 0) : 0).sum();
    }

    List<String> signals() { return mine().stream().map(i -> i.text("signal", "")).filter(s -> !s.isEmpty()).toList(); }

    public List<Object> list() {
        List<Object> out = new ArrayList<>();
        for (JsonView i : items) out.add(Json.object("id", i.text("id", ""), "name", i.text("name", ""), "note", i.text("note", ""),
                "price", (int) i.number("price", 0), "owned", owned.contains(i.text("id", ""))));
        return out;
    }

    List<String> save() { return List.copyOf(owned); }

    void restore(List<?> saved) {
        owned.clear();
        saved.forEach(v -> owned.add(String.valueOf(v)));
    }
}

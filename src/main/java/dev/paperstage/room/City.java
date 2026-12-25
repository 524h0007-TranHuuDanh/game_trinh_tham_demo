package dev.paperstage.room;

import dev.paperstage.storage.JsonView;
import dev.paperstage.storage.Json;

import java.util.*;
import java.util.function.Predicate;

/**
 * Phường của Khải trên bản đồ điện thoại: đường, ngã rẽ, địa điểm và cách tìm đường (data/city).
 * Đường "closed" thì ghi rõ lý do và không đi; đường "avoid" bị tính dài gấp mấy lần nên chẳng bao giờ được chọn, mà không nói.
 */
public final class City {
    public record Route(List<String> nodes, int metres, int minutes, List<String> streets) {
        public String say() { return metres + " m, khoảng " + minutes + " phút" + (streets.isEmpty() ? "" : ", qua " + String.join(" rồi ", streets)); }
    }

    private record Edge(String to, String street, double length, double cost) {}

    private final JsonView data;
    private final Map<String, double[]> nodes = new LinkedHashMap<>();
    private final Map<String, List<Edge>> edges = new HashMap<>();

    public City(JsonView data) {
        this.data = data;
        for (Object key : data.child("nodes").map().keySet()) {
            String id = String.valueOf(key);
            List<?> at = data.child("nodes").list(id);
            nodes.put(id, new double[]{((Number) at.get(0)).doubleValue(), ((Number) at.get(1)).doubleValue()});
        }
        for (Object o : data.list("streets")) {
            JsonView street = JsonView.of(o);
            if (street.has("closed")) continue;
            List<?> path = street.list("path");
            for (int i = 1; i < path.size(); i++) link(String.valueOf(path.get(i - 1)), String.valueOf(path.get(i)), street);
        }
    }

    private void link(String a, String b, JsonView street) {
        double length = Math.hypot(nodes.get(a)[0] - nodes.get(b)[0], nodes.get(a)[1] - nodes.get(b)[1]) * data.number("metres", 8);
        String name = street.text("name", "");
        double cost = length * street.number("avoid", 1);
        edges.computeIfAbsent(a, k -> new ArrayList<>()).add(new Edge(b, name, length, cost));
        edges.computeIfAbsent(b, k -> new ArrayList<>()).add(new Edge(a, name, length, cost));
    }

    public Route route(String from, String to) {
        record Reach(String node, double cost) {}
        Map<String, Double> best = new HashMap<>(Map.of(from, 0.0));
        Map<String, Edge> via = new HashMap<>();
        Map<String, String> back = new HashMap<>();
        PriorityQueue<Reach> open = new PriorityQueue<>(Comparator.comparingDouble(Reach::cost));
        open.add(new Reach(from, 0));
        while (!open.isEmpty()) {
            Reach at = open.poll();
            if (at.node().equals(to)) break;
            for (Edge e : edges.getOrDefault(at.node(), List.of())) {
                double cost = at.cost() + e.cost();
                if (cost >= best.getOrDefault(e.to(), Double.MAX_VALUE)) continue;
                best.put(e.to(), cost);
                via.put(e.to(), e);
                back.put(e.to(), at.node());
                open.add(new Reach(e.to(), cost));
            }
        }
        if (!from.equals(to) && !via.containsKey(to)) throw new IllegalArgumentException("Không có đường tới đó");
        LinkedList<String> path = new LinkedList<>(List.of(to));
        LinkedList<String> streets = new LinkedList<>();
        double metres = 0;
        for (String at = to; !at.equals(from); at = back.get(at)) {
            Edge e = via.get(at);
            metres += e.length();
            if (streets.isEmpty() || !streets.getFirst().equals(e.street())) streets.addFirst(e.street());
            path.addFirst(back.get(at));
        }
        return new Route(path, (int) Math.round(metres / 10) * 10, (int) Math.ceil(metres / data.number("walk", 80)), streets);
    }

    /** Nơi đang đứng, theo map. */
    public String here(String map) { return data.child("home").text(map, "nha"); }

    /** Các địa điểm đã biết; seen cho hỏi mốc truyện đã qua. */
    public List<JsonView> places(Predicate<String> seen) {
        return data.list("places").stream().map(JsonView::of).filter(p -> !p.has("after") || seen.test(p.text("after", ""))).toList();
    }

    public JsonView place(String id, Predicate<String> seen) {
        return places(seen).stream().filter(p -> p.text("id", "").equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Chưa biết chỗ '" + id + "', gõ city.list để xem"));
    }

    /** Đồ vật bấm vào là đi tới đó từ map này, rỗng nếu chỗ đó chưa đi được. */
    public static String door(JsonView place, String map) { return place.has("go") ? place.child("go").text(map, "") : ""; }

    /** Cho bản đồ trên điện thoại: đường sá, địa điểm kèm lộ trình từ chỗ đang đứng. */
    public Map<String, Object> describe(String map, Predicate<String> seen, Predicate<String> open) {
        String here = here(map);
        List<Object> places = new ArrayList<>();
        for (JsonView p : places(seen)) {
            Route route = route(here, p.text("node", ""));
            String door = door(p, map);
            places.add(Json.object("id", p.text("id", ""), "name", p.text("name", ""), "note", p.text("note", ""), "node", p.text("node", ""),
                    "path", route.nodes(), "say", route.say(), "ride", map.equals("pho") && p.has("at"), "door", !door.isEmpty() && open.test(door) ? door : ""));
        }
        return Json.object("title", data.text("title", ""), "here", here, "nodes", data.map().get("nodes"), "streets", data.map().get("streets"), "places", places);
    }
}

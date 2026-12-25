package dev.paperstage.storage;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** Đường dẫn vào cây JSON, các bậc cách nhau bằng dấu chấm: VAY_TAY.ways.0.uses. Rỗng là cả tài liệu. */
public final class JsonPath {
    private JsonPath() { }

    public static List<String> split(String path) { return path.isEmpty() ? List.of() : Arrays.asList(path.split("\\.")); }

    public static Object get(Object tree, List<String> path) {
        for (String step : path) tree = child(tree, step);
        return tree;
    }

    /** Gán giá trị; đối tượng ở giữa đường còn thiếu thì tạo mới, chỉ số bằng độ dài dãy là thêm vào cuối. */
    public static void set(Object tree, List<String> path, Object value) {
        if (path.isEmpty()) throw new IllegalArgumentException("Thiếu đường dẫn");
        for (String step : path.subList(0, path.size() - 1)) {
            if (tree instanceof Map<?, ?> m && !m.containsKey(step)) put(tree, step, new java.util.LinkedHashMap<String, Object>());
            tree = child(tree, step);
        }
        put(tree, path.getLast(), value);
    }

    public static void remove(Object tree, List<String> path) {
        if (path.isEmpty()) throw new IllegalArgumentException("Thiếu đường dẫn");
        Object parent = get(tree, path.subList(0, path.size() - 1));
        child(parent, path.getLast());
        if (parent instanceof Map<?, ?> m) m.remove(path.getLast());
        else ((List<?>) parent).remove(Integer.parseInt(path.getLast()));
    }

    private static Object child(Object tree, String step) {
        if (tree instanceof Map<?, ?> m && m.containsKey(step)) return m.get(step);
        if (tree instanceof List<?> l && step.matches("\\d+") && Integer.parseInt(step) < l.size()) return l.get(Integer.parseInt(step));
        throw new IllegalArgumentException("Không có mục '" + step + "'");
    }

    @SuppressWarnings("unchecked")
    private static void put(Object tree, String step, Object value) {
        if (tree instanceof Map<?, ?> m) {
            ((Map<String, Object>) m).put(step, value);
            return;
        }
        if (tree instanceof List<?> l && step.matches("\\d+") && Integer.parseInt(step) <= l.size()) {
            List<Object> list = (List<Object>) l;
            int i = Integer.parseInt(step);
            if (i == list.size()) list.add(value);
            else list.set(i, value);
            return;
        }
        throw new IllegalArgumentException("Không gán được vào '" + step + "'");
    }
}

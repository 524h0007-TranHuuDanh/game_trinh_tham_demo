package dev.paperstage.actor.behavior;

import dev.paperstage.actor.pose.Part;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Đồ thị tương thích. Nút: một cách làm cụ thể. Cạnh: hai nút làm cùng lúc được.
 * Mỗi nút giữ sẵn dãy bit "đi được với ai" nên hỏi một nút có hợp cả nhóm chỉ là phép AND.
 * Chọn nhóm tốt nhất là bài toán cụm có trọng số lớn nhất; số yêu cầu cùng lúc rất nhỏ nên nhánh cận ra đáp án đúng ngay.
 */
final class CompatibilityGraph {
    private static final int MAX_WISHES = 16;

    record Node(int id, Behavior behavior, Way way) { }

    private final List<Node> nodes = new ArrayList<>();
    private final Map<Behavior, List<Node>> byBehavior = new HashMap<>();
    private final long[][] fits;
    private final Map<Integer, long[]> allowed = new HashMap<>();
    private final int words;

    CompatibilityGraph(Collection<Behavior> behaviors) {
        for (Behavior b : behaviors) {
            List<Node> own = new ArrayList<>();
            for (Way w : b.ways()) {
                Node n = new Node(nodes.size(), b, w);
                nodes.add(n);
                own.add(n);
            }
            byBehavior.put(b, own);
        }
        words = (nodes.size() + 63) >> 6;
        fits = new long[nodes.size()][words];
        for (Node a : nodes) {
            for (Node b : nodes) {
                if (a != b && conflict(a, b).isEmpty()) fits[a.id][b.id >> 6] |= 1L << b.id;
            }
        }
    }

    List<Node> nodes(Behavior b) { return byBehavior.get(b); }

    /** Vì sao hai nút không đi được với nhau; rỗng là đi được. Luật nằm gọn ở đây, dữ liệu nằm trong data/behavior. */
    static String conflict(Node a, Node b) {
        if (a.behavior == b.behavior) return "cùng một việc";
        String clash = clash(a.behavior, b.behavior);
        if (clash.isEmpty()) clash = clash(b.behavior, a.behavior);
        if (!clash.isEmpty()) return clash;
        int shared = a.way.uses() & b.way.uses();
        if (shared == 0) return "";
        return "cùng cần " + String.join(", ", Arrays.stream(Part.values())
                .filter(p -> (shared & p.bit()) != 0).map(p -> p.label).toList());
    }

    private static String clash(Behavior a, Behavior b) {
        Set<Meaning> never = b.rules().never();
        List<String> found = a.rules().means().stream().filter(never::contains).map(m -> m.name()).toList();
        return found.isEmpty() ? "" : b.name() + " không đi với " + String.join(", ", found);
    }

    private static int mask(Set<Situation> situations) {
        int m = 0;
        for (Situation s : situations) m |= 1 << s.index();
        return m;
    }

    private long[] allowed(Set<Situation> now) {
        return allowed.computeIfAbsent(mask(now), key -> {
            int locked = 0;
            for (Situation s : now) locked |= s.locks();
            long[] set = new long[words];
            for (Node n : nodes) {
                Behavior.Rules r = n.behavior.rules();
                boolean banned = r.forbidden().stream().anyMatch(now::contains);
                if (now.containsAll(r.needs()) && !banned && (n.way.uses() & locked) == 0) set[n.id >> 6] |= 1L << n.id;
            }
            return set;
        });
    }

    boolean allows(Node n, Set<Situation> now) { return (allowed(now)[n.id >> 6] >>> n.id & 1) != 0; }

    /**
     * wishes: các việc muốn làm, quan trọng nhất đứng đầu. Việc đứng trước luôn thắng mọi việc đứng sau cộng lại;
     * các đáp án ngang nhau thì lấy đáp án dùng cách làm ưa hơn. Trả về mảng song song với wishes, null là phải bỏ.
     */
    Node[] solve(List<Behavior> wishes, Set<Situation> now) {
        Search search = new Search(wishes, allowed(now));
        search.visit(0, 0);
        return search.best;
    }

    private final class Search {
        private final List<Behavior> wishes;
        private final int count;
        private final long[][] open;
        private final Node[] current;
        final Node[] best;
        private double top = -1;

        Search(List<Behavior> wishes, long[] start) {
            this.wishes = wishes;
            count = Math.min(wishes.size(), MAX_WISHES);
            open = new long[count + 1][words];
            System.arraycopy(start, 0, open[0], 0, words);
            current = new Node[count];
            best = new Node[wishes.size()];
        }

        void visit(int i, double score) {
            if (i == count) {
                if (score > top) {
                    top = score;
                    System.arraycopy(current, 0, best, 0, count);
                }
                return;
            }
            // Lấy hết phần còn lại cũng không hơn được thì thôi.
            if (score + (1 << count - i) <= top) return;
            double weight = 1 << count - 1 - i;
            for (Node n : nodes(wishes.get(i))) {
                if ((open[i][n.id >> 6] >>> n.id & 1) == 0) continue;
                for (int w = 0; w < words; w++) open[i + 1][w] = open[i][w] & fits[n.id][w];
                current[i] = n;
                visit(i + 1, score + weight - n.way.rank() / 256.0);
            }
            current[i] = null;
            System.arraycopy(open[i], 0, open[i + 1], 0, words);
            visit(i + 1, score);
        }
    }
}

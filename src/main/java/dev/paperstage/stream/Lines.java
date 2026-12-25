package dev.paperstage.stream;

import dev.paperstage.storage.JsonView;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Random;

/** Chọn câu từ khuôn trong dữ liệu; câu vừa dùng gần đây thì tránh. */
final class Lines {
    private static final int MEMORY = 14;
    private final Deque<String> recent = new ArrayDeque<>();
    private final Random random;

    Lines(Random random) { this.random = random; }

    void forget() { recent.clear(); }

    /** bank[event], thiếu thì trả chuỗi rỗng. */
    String pick(JsonView bank, String event) {
        if (bank == null || !bank.has(event)) return "";
        List<?> all = bank.list(event);
        if (all.isEmpty()) return "";
        List<?> fresh = all.stream().filter(l -> !recent.contains(String.valueOf(l))).toList();
        List<?> from = fresh.isEmpty() ? all : fresh;
        String line = String.valueOf(from.get(random.nextInt(from.size())));
        recent.addLast(line);
        while (recent.size() > MEMORY) recent.removeFirst();
        return line;
    }
}

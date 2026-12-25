package dev.paperstage.animation;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Dãy khung khóa của một kênh, luôn xếp tăng theo thời gian để tìm nhị phân. */
public final class Track {
    private final String sheet;
    private final Channel channel;
    private final List<Keyframe> keys = new ArrayList<>();

    public Track(String sheet, Channel channel) {
        this.sheet = sheet;
        this.channel = channel;
    }

    public String sheet() { return sheet; }
    public Channel channel() { return channel; }
    public List<Keyframe> keys() { return Collections.unmodifiableList(keys); }

    /** Thêm khung khóa; trùng thời điểm thì thay giá trị. */
    public void put(Keyframe key) {
        int index = firstAfter(key.time());
        if (index > 0 && Math.abs(keys.get(index - 1).time() - key.time()) < 1e-6) keys.set(index - 1, key);
        else keys.add(index, key);
    }

    /** Nội suy mượt giữa hai khung khóa kề nhau, O(log n). */
    public double sample(double time) {
        if (keys.isEmpty()) return 0;
        int next = firstAfter(time);
        if (next == 0) return keys.getFirst().value();
        if (next == keys.size()) return keys.getLast().value();
        Keyframe a = keys.get(next - 1);
        Keyframe b = keys.get(next);
        double t = (time - a.time()) / (b.time() - a.time());
        return a.value() + (b.value() - a.value()) * t * t * (3 - 2 * t);
    }

    private int firstAfter(double time) {
        int low = 0;
        int high = keys.size();
        while (low < high) {
            int mid = (low + high) >>> 1;
            if (keys.get(mid).time() <= time) low = mid + 1;
            else high = mid;
        }
        return low;
    }
}

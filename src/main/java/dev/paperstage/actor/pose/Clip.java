package dev.paperstage.actor.pose;

import dev.paperstage.math.Smooth;
import dev.paperstage.storage.JsonView;

import java.util.List;

/** Băng tư thế lặp lại (loop tắt thì chạy một lần rồi giữ khung cuối): vài khung, mỗi khung ở một mốc 0..1 của vòng. */
public record Clip(double seconds, List<Key> keys, boolean loop) {
    public Clip(double seconds, List<Key> keys) { this(seconds, keys, true); }

    public record Key(double at, Stance stance) { }

    /** Đang ở giữa hai khung nào và đã đi được bao nhiêu phần. */
    public record Sample(Stance from, Stance to, double blend) { }

    public static Clip read(JsonView json) {
        return new Clip(json.number("seconds", 1), json.children("frames").stream()
                .map(f -> new Key(f.number("t", 0), Stance.read(f))).toList(), json.flag("loop", true));
    }

    public Clip mirrored() {
        return new Clip(seconds, keys.stream().map(k -> new Key(k.at(), k.stance().mirrored())).toList(), loop);
    }

    public Sample sample(double time) {
        double u = loop ? (time / seconds) % 1 : Math.min(1, time / seconds);
        int i = keys.size() - 1;
        while (i > 0 && keys.get(i).at() > u) i--;
        Key a = keys.get(i);
        if (!loop && i + 1 == keys.size()) return new Sample(a.stance(), a.stance(), 0);
        Key b = keys.get((i + 1) % keys.size());
        double end = i + 1 < keys.size() ? b.at() : 1 + keys.getFirst().at();
        return new Sample(a.stance(), b.stance(), Smooth.ease((u - a.at()) / Math.max(1e-6, end - a.at())));
    }
}

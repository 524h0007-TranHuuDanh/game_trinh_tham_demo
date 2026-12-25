package dev.paperstage.actor.behavior;

import dev.paperstage.math.Keyframes;

import java.util.ArrayList;
import java.util.List;

/**
 * Vẻ mặt đổi theo thời gian: các khóa nối mượt vào nhau, mọi cơ cùng đi từ khóa này sang khóa kia.
 * loop: cả vòng dài bao nhiêu giây, hết vòng thì trở về khóa đầu; 0 là chạy một lượt rồi giữ khóa cuối.
 */
public record FaceTrack(Keyframes keys, double loop) {
    /** Vẻ mặt tại lúc t; null nếu chưa tới khóa đầu hoặc đang nhả ra. */
    public Look at(double t) {
        double[] v = keys.sample(loop > 0 ? start() + mod(t - start()) : t);
        return v == null ? null : Look.of(v);
    }

    public double start() { return keys.keys().getFirst().t(); }
    /** Lúc khóa cuối, hoặc hết vòng. */
    public double end() { return loop > 0 ? start() + loop : keys.keys().getLast().t(); }

    private double mod(double t) { return t < 0 ? 0 : t % loop; }

    static FaceTrack of(List<Keyframes.Key> keys, double loop) {
        Keyframes sorted = new Keyframes(keys);
        if (loop <= 0) return new FaceTrack(sorted, 0);
        Keyframes.Key first = sorted.keys().getFirst(), last = sorted.keys().getLast();
        if (loop <= last.t() - first.t()) throw new IllegalArgumentException("loop phải dài hơn khóa cuối (" + (last.t() - first.t()) + " giây)");
        List<Keyframes.Key> round = new ArrayList<>(sorted.keys());
        round.add(new Keyframes.Key(first.t() + loop, first.value(), first.ease()));
        return new FaceTrack(new Keyframes(round), loop);
    }
}

package dev.paperstage.actor.body;

import dev.paperstage.math.Smooth;

/** Nhiễu mượt không lặp lại, cùng thời điểm và cùng kênh thì luôn ra cùng một số (để tua và kiểm thử được). */
final class Noise {
    private Noise() { }

    /** Số ngẫu nhiên trong [-1, 1] gắn với mốc i của kênh. */
    static double at(long i, int channel) {
        long h = i * 0x9E3779B97F4A7C15L + channel * 0xC2B2AE3D27D4EB4FL;
        h = (h ^ (h >>> 30)) * 0xBF58476D1CE4E5B9L;
        h = (h ^ (h >>> 27)) * 0x94D049BB133111EBL;
        h ^= h >>> 31;
        return (h >>> 11) * 0x1.0p-52 - 1;
    }

    /** Đường cong trơn đi qua các mốc ngẫu nhiên cách nhau một đơn vị thời gian. */
    static double smooth(double t, int channel) {
        long i = (long) Math.floor(t);
        return Smooth.lerp(at(i, channel), at(i + 1, channel), Smooth.ease(t - i));
    }
}

package dev.paperstage.actor.face;

import dev.paperstage.math.Smooth;

import java.util.List;
import java.util.Map;

/** Một khuôn mặt đang sống: nhận biểu cảm và lời nói, điều khiển cơ mặt. Phần vẽ kéo lưới mặt ma-nơ-canh hoặc đổi nét tranh theo các mức co này. */
public final class LiveFace {
    private static final double LETTERS_PER_SECOND = 12.5;
    private static final double MAX_STEP = 0.05;
    private static final int SEED_LENGTH = 11;
    private static final List<FaceChannel> SPEECH = List.of(FaceChannel.JAW, FaceChannel.STRETCH, FaceChannel.PUCKER,
            FaceChannel.CHIN, FaceChannel.LOWER_LIP);

    /** Cơ này co thì cơ kia bị kéo theo, đúng như mặt thật. Thứ tự có ý nghĩa: liên động truyền tiếp được. */
    private record Link(FaceChannel from, FaceChannel to, double share) { }

    private static final List<Link> LINKS = List.of(new Link(FaceChannel.CHEEK, FaceChannel.EYE_RING, 0.3),
            new Link(FaceChannel.UPPER_LIP, FaceChannel.EYE_RING, 0.3), new Link(FaceChannel.FROWN, FaceChannel.EYE_RING, 0.12),
            new Link(FaceChannel.EYE_RING, FaceChannel.LOWER_BROW, 0.3), new Link(FaceChannel.CORNER_DOWN, FaceChannel.CHIN, 0.35),
            new Link(FaceChannel.JAW, FaceChannel.LOWER_BROW, -0.06));

    /** Cơ rung khi run: kênh, nhịp, biên độ, độ lệch pha. */
    private record Shake(FaceChannel channel, double rate, double size, double phase) { }

    private static final List<Shake> SHAKES = List.of(new Shake(FaceChannel.CORNER_DOWN, 27, 0.16, 6),
            new Shake(FaceChannel.CHIN, 33, 0.22, 6), new Shake(FaceChannel.JAW, 21, 0.03, 3), new Shake(FaceChannel.STRETCH, 24, 0.06, 7));

    private final FaceProfile profile;
    private final FacePose wish = new FacePose();
    private final FacePose act = new FacePose();
    private final FacePose speed = new FacePose();
    private final FacePose target = new FacePose();
    private final double seed;
    private double time;
    private double blink = 1;
    private double attention;
    private String speech;
    private double speechStart;

    public LiveFace(FaceProfile profile) {
        this.profile = profile;
        for (FaceChannel c : FaceChannel.values()) speed.set(c, 0);
        seed = Smooth.noise(profile.seed + SEED_LENGTH * 7.3) * 50;
        time = seed;
    }

    /** Mức co mong muốn; bộ diễn xuất ghi vào đây mỗi nhịp. */
    public FacePose wish() { return wish; }
    public FacePose act() { return act; }
    public double blink() { return blink; }
    public boolean speaking() { return speech != null; }

    /** Đang chăm chú nhìn ai (0..1) thì mắt bớt đảo. */
    public void attention(double value) { attention = value; }

    public void speak(String text) {
        speech = text.isBlank() ? null : text;
        speechStart = time;
    }

    public void update(double dt) {
        dt = Math.min(dt, MAX_STEP);
        time += dt;
        aim();
        wanderEyes();
        tremble();
        contract(dt);
        blink = blinkAt(time);
    }

    private void aim() {
        target.set(wish);
        for (FaceChannel c : FaceChannel.values()) if (c.muscle()) target.scale(c, profile.strength);
        target.scale(FaceChannel.JAW, profile.jawOpening);
        if (speech != null) shapeWords();
        // Giữ nét: mắt trợn và con ngươi co tới một mức rồi thôi, mọi nhân vật đều theo.
        for (int s = 0; s < 2; s++) {
            double lid = target.get(FaceChannel.EYELID, s);
            if (lid > 1) target.set(FaceChannel.EYELID, s, 1 + Smooth.limit(lid - 1, 0.08, 0.19));
            target.set(FaceChannel.PUPIL, s, Smooth.lerp(1, target.get(FaceChannel.PUPIL, s), 0.6));
        }
        for (Link l : LINKS) for (int s = 0; s < 2; s++) target.add(l.to, s, target.get(l.from, s) * l.share);
    }

    private void shapeWords() {
        double spoken = (time - speechStart) * LETTERS_PER_SECOND;
        int at = (int) spoken;
        if (at >= speech.length()) {
            speech = null;
            return;
        }
        // Miệng người lướt từ chữ này sang chữ kế chứ không dừng ở từng chữ.
        Map<FaceChannel, Double> shape = profile.visemes.of(speech.charAt(at));
        Map<FaceChannel, Double> next = at + 1 < speech.length() ? profile.visemes.of(speech.charAt(at + 1)) : Map.of();
        double slide = Smooth.ease(spoken - at);
        for (FaceChannel c : SPEECH) {
            boolean jaw = c == FaceChannel.JAW;
            for (int s = 0; s < 2; s++) {
                double mood = target.get(c, s);
                double size = jaw ? 0.75 + 0.3 * Math.min(1, mood) : 1;
                target.set(c, s, Smooth.lerp(shape.getOrDefault(c, 0.0), next.getOrDefault(c, 0.0), slide) * size + mood * (jaw ? 0.06 : 0.3));
            }
        }
        target.set(FaceChannel.TEETH, 0);
        target.add(FaceChannel.OUTER_BROW, Math.max(0, Math.sin(time * 5.1)) * 0.22);
    }

    /** Mắt đảo nhẹ từng nhịp nên không bao giờ nhìn trơ một chỗ. */
    private void wanderEyes() {
        double beat = Math.floor(time / 1.1 + seed), free = 1 - attention * 0.7;
        target.add(FaceChannel.GAZE_X, (Smooth.noise(beat) - 0.5) * 0.16 * free);
        target.add(FaceChannel.GAZE_Y, (Smooth.noise(beat + 31) - 0.5) * 0.1 * free);
    }

    private void tremble() {
        double amount = target.get(FaceChannel.TREMBLE, 0);
        if (amount <= 0.01) return;
        for (Shake k : SHAKES) {
            double n = Math.sin(time * k.rate) * Math.sin(time * 3.1 + k.phase) * k.size * amount;
            target.add(k.channel, 0, n);
            target.add(k.channel, 1, n * 0.8);
        }
    }

    /** Lò xo của từng cơ, tích phân ẩn nên ổn định với mọi bước thời gian. */
    private void contract(double dt) {
        for (FaceChannel c : FaceChannel.values()) {
            double w = c.speed;
            double damping = c.muscle() ? 0.8 : 1;
            for (int s = 0; s < 2; s++) {
                double x = act.get(c, s);
                double v = (speed.get(c, s) + (target.get(c, s) - x) * w * w * dt) / (1 + 2 * w * damping * dt + w * w * dt * dt);
                speed.set(c, s, v);
                act.set(c, s, x + v * dt);
            }
        }
    }

    /** Chớp mắt: đóng nhanh, mở chậm, thời điểm ngẫu nhiên nhưng lặp lại được. */
    private double blinkAt(double t) {
        double n = Math.floor(t / 3.4 + seed);
        double b = t - (n + 0.15 + 0.6 * Smooth.noise(n + seed) - seed) * 3.4;
        if (b < 0 || b > 0.3) return 1;
        if (b < 0.08) return 1 - Smooth.ease(b / 0.08);
        return b < 0.12 ? 0 : Smooth.ease((b - 0.12) / 0.18);
    }
}

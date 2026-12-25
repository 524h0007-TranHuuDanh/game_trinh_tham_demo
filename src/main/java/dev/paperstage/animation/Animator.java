package dev.paperstage.animation;

import dev.paperstage.model.PaperModel;

/** Phát chuyển động của một vật và hòa trộn mượt khi đổi từ chuyển động này sang chuyển động khác. */
public final class Animator {
    private static final double BLEND_SECONDS = 0.18;

    private final PaperModel model;
    private String current;
    private String previous = "";
    private double time;
    private double previousTime;
    private double blend = 1;

    public Animator(PaperModel model, String clip, double phase) {
        this.model = model;
        this.current = clip;
        this.time = phase;
    }

    public PaperModel model() { return model; }
    public String current() { return current; }

    public void play(String clip) {
        if (clip.equals(current)) return;
        previous = current;
        previousTime = time;
        current = clip;
        time = 0;
        blend = 0;
    }

    public void advance(double dt) {
        time += dt;
        previousTime += dt;
        blend = Math.min(1, blend + dt / BLEND_SECONDS);
    }

    public Pose pose() {
        Pose pose = new Pose();
        apply(pose, current, time, blend);
        if (blend < 1) apply(pose, previous, previousTime, 1 - blend);
        return pose;
    }

    private void apply(Pose pose, String clipName, double at, double weight) {
        AnimationClip clip = model.clips().get(clipName);
        if (clip != null) clip.addTo(pose, at, weight);
    }
}

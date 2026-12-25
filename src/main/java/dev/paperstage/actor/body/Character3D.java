package dev.paperstage.actor.body;

import java.util.List;

/** Một nhân vật đang sống: bộ xương, quần áo, vải. */
public final class Character3D {
    private final Rig rig;
    private final List<Garment> garments;
    private BodyAnimator animator;

    public Character3D(Rig rig, List<Garment> garments) {
        this.rig = rig;
        this.garments = garments;
        this.animator = new BodyAnimator(rig);
    }

    public BodyAnimator animator() { return animator; }
    public List<Garment> garments() { return garments; }

    /** Làm lại từ đầu (giữ lưới và chất chuyển động) để phát cắt cảnh lần nào cũng ra đúng như nhau. */
    public void reset() {
        Motion motion = animator.motion();
        animator = new BodyAnimator(rig);
        animator.motion(motion);
        for (Garment g : garments) if (g.cloth() != null) g.cloth().reset();
    }

    public void update(double dt) {
        animator.update(dt);
        Capsules obstacles = rig.skirtObstacles(animator.positions(), animator.rotations());
        for (Garment g : garments) {
            if (g.cloth() != null) g.cloth().step(animator.dualQuaternions(), dt, obstacles, animator.wind(14));
        }
    }
}

package dev.paperstage.scene;

import dev.paperstage.actor.Actor;
import dev.paperstage.animation.Animator;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.physics.CharacterBody;
import dev.paperstage.physics.CharacterController;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.MoveInput;

/** Nhân vật người chơi: nối vật lý với chuyển động. Là một diễn viên có xương, hoặc một con rối giấy lật người. */
public final class Hero {
    private static final double TURN_SPEED = 900;

    private final CharacterBody body = new CharacterBody();
    private final CharacterController controller = new CharacterController();
    private String modelId = "hero";
    private Animator animator;
    private double yaw;
    private double targetYaw;
    private Actor actor;

    public CharacterBody body() { return body; }
    public String modelId() { return modelId; }
    public void setModelId(String id) { modelId = id; }
    public Animator animator() { return animator; }

    /** Diễn viên đang đóng vai này, null nếu là con rối giấy. */
    public Actor actor() { return actor; }

    public void setActor(Actor value) {
        actor = value;
        if (value == null) controller.resetSpeeds();
        else controller.setSpeeds(value.walkSpeed(), value.runSpeed());
    }

    /** Từ thế giới (mét) sang cm quanh chỗ đứng của diễn viên, là hệ mà bộ xương hiểu: x sang phải, y lên, z về phía máy. */
    public Vec3 toBody(Vec3 world) {
        Vec3 d = world.sub(body.position()).scale(1 / actor.unit());
        return new Vec3(d.y(), d.z(), -d.x());
    }

    /** Ngược lại với toBody. */
    public Vec3 fromBody(Vec3 at) { return body.position().add(new Vec3(-at.z(), at.x(), at.y()).scale(actor.unit())); }

    public void update(MoveInput input, CollisionWorld world, double dt) {
        controller.step(body, input, world, dt);
        if (Math.abs(input.y()) > 0.1) targetYaw = input.y() > 0 ? 0 : 180;
        double turn = TURN_SPEED * dt;
        yaw += Math.clamp(targetYaw - yaw, -turn, turn);
        if (actor != null) {
            actor.update(dt, body.velocity().x(), body.velocity().y(), input.run(), !body.grounded());
            return;
        }
        if (animator != null) {
            animator.play(clipFor(body));
            animator.advance(dt);
        }
    }

    /** Có người khác lo đường đi (làn người đi bộ ngoài phố): đặt vào chỗ spot, chân bước theo vận tốc vx, vy. */
    public void carry(Vec3 spot, double vx, double vy, double dt) {
        body.teleport(spot);
        actor.update(dt, vx, vy, false, false);
    }

    /** Đạo diễn đặt chỗ từng nhịp: chân tự bước theo quãng vừa dời, rời đất thì thôi bước; mặt quay theo heading chứ không theo đường đi. */
    public void glide(Vec3 spot, double heading, double dt) {
        Vec3 way = spot.sub(body.position()).scale(1 / Math.max(dt, 1e-6));
        boolean aloft = spot.z() > 0.03, far = Math.hypot(way.x(), way.y()) > 12; // xa quá là nhảy cảnh, không phải chạy
        body.teleport(spot);
        actor.glide(dt, aloft || far ? 0 : way.x(), aloft || far ? 0 : way.y(), heading);
    }

    /** Nối lại mô hình sau khi thư viện thay đổi. */
    public void bind(ModelLibrary library) {
        PaperModel model = library.find(modelId);
        if (model == null) animator = null;
        else if (animator == null || animator.model() != model) animator = new Animator(model, "idle", 0);
    }

    public Affine frame() { return Affine.placement(body.position(), yaw, 1); }

    public void teleport(Vec3 position) { body.teleport(position); }

    /** Đứng lại chỗ bắt đầu, quay mặt ra trước: điểm xuất phát của cắt cảnh. */
    public void rewind(Vec3 position) {
        body.teleport(position);
        yaw = targetYaw = 0;
    }

    private static String clipFor(CharacterBody body) {
        if (!body.grounded()) return "jump";
        double speed = Math.hypot(body.velocity().x(), body.velocity().y());
        return speed > 3.4 ? "run" : speed > 0.3 ? "walk" : "idle";
    }
}

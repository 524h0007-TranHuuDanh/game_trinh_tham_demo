package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.scene.Hero;

import java.util.List;

/** Lệnh điều khiển nhân vật, dùng để thử vật lý ngay từ dòng lệnh. */
final class HeroCommands implements CommandGroup {
    private static final double MAX_SECONDS = 60;

    @Override
    public String title() { return "Nhân vật người chơi"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("hero.at", "hero.at [at=x,y,z]", "Xem vị trí hoặc dịch chuyển nhân vật", (e, a) -> {
                    if (a.has("at")) e.hero().teleport(a.vector("at", Vec3.ZERO));
                    return describe(e.hero());
                }),
                new Command("hero.walk", "hero.walk dir=x,y time=1 run=0 jump=0", "Cho nhân vật đi thử bằng vật lý thật", HeroCommands::walk),
                new Command("hero.model", "hero.model <mô hình>", "Đổi mô hình nhân vật", (e, a) -> {
                    e.hero().setModelId(e.workspace().library().get(a.required(0, "tên mô hình")).id());
                    e.hero().setActor(null);
                    e.markChanged();
                    return "Đã đổi nhân vật";
                }));
    }

    static String describe(Hero hero) {
        Vec3 p = hero.body().position();
        return String.format("%.2f,%.2f,%.2f %s", p.x(), p.y(), p.z(), hero.body().grounded() ? "đang đứng" : "trên không");
    }

    private static String walk(Engine e, CommandArgs a) {
        Vec2 dir = CommandArgs.toPoint(a.text("dir", "0,0"));
        double seconds = Math.clamp(a.number("time", 1), 0.0, MAX_SECONDS);
        boolean run = a.flag("run", false);
        boolean jump = a.flag("jump", false);
        e.refresh();
        double top = 0;
        for (int i = 0; i < seconds / Engine.TICK_SECONDS; i++) {
            e.stepHero(new MoveInput(dir.x(), dir.y(), run, jump && i == 0));
            top = Math.max(top, e.hero().body().position().z());
        }
        e.stepHero(MoveInput.NONE);
        return describe(e.hero()) + String.format(", cao nhất %.2f", top);
    }
}

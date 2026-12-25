package dev.paperstage.command;

import dev.paperstage.animation.AnimationClip;
import dev.paperstage.animation.Channel;
import dev.paperstage.animation.Keyframe;
import dev.paperstage.animation.Track;
import dev.paperstage.engine.Engine;
import dev.paperstage.model.PaperModel;

import java.util.List;
import java.util.stream.Collectors;

/** Lệnh tạo chuyển động cho mô hình đang chọn. */
final class AnimationCommands implements CommandGroup {
    @Override
    public String title() { return "Chuyển động"; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("anim.new", "anim.new <tên> length=1 loop=1", "Tạo chuyển động trống", (e, a) -> {
                    PaperModel model = e.workspace().selectedModel();
                    String name = a.required(0, "tên chuyển động");
                    model.clips().put(name, new AnimationClip(name, a.number("length", 1), a.flag("loop", true)));
                    return changed(e, "Đã tạo chuyển động " + name);
                }),
                new Command("anim.key", "anim.key <chuyển động> <tờ> <kênh> 0:0 0.5:20 1:0",
                        "Đặt khung khóa dạng giây:giá_trị; kênh x y z yaw pitch roll", AnimationCommands::key),
                new Command("anim.play", "anim.play [tên]", "Xem thử trong xưởng; bỏ trống để dừng", (e, a) -> {
                    String name = a.optional(0, "");
                    if (!name.isEmpty()) clip(e, name);
                    e.workspace().selection().previewClip(name);
                    return changed(e, name.isEmpty() ? "Đã dừng" : "Đang phát " + name);
                }),
                new Command("anim.delete", "anim.delete <tên>", "Xóa chuyển động", (e, a) -> {
                    e.workspace().selectedModel().clips().remove(clip(e, a.required(0, "tên chuyển động")).name());
                    return changed(e, "Đã xóa chuyển động");
                }),
                new Command("anim.list", "anim.list", "Liệt kê chuyển động", (e, a) -> e.workspace().selectedModel().clips().values()
                        .stream().map(c -> c.name() + " (" + c.length() + " giây, " + c.tracks().size() + " kênh)")
                        .collect(Collectors.joining("\n"))));
    }

    private static String key(Engine e, CommandArgs a) {
        AnimationClip clip = clip(e, a.required(0, "tên chuyển động"));
        String sheet = e.workspace().selectedModel().sheet(a.required(1, "tên tờ")).name();
        Track track = clip.track(sheet, Channel.parse(a.required(2, "kênh")));
        a.required(3, "khung khóa dạng giây:giá_trị");
        for (String pair : a.positional().subList(3, a.positional().size())) {
            String[] parts = pair.split(":");
            if (parts.length != 2) throw new IllegalArgumentException("'" + pair + "' phải có dạng giây:giá_trị");
            track.put(new Keyframe(CommandArgs.toNumber(parts[0]), CommandArgs.toNumber(parts[1])));
        }
        return changed(e, "Đã đặt khung khóa cho " + sheet);
    }

    private static AnimationClip clip(Engine e, String name) {
        AnimationClip clip = e.workspace().selectedModel().clips().get(name);
        if (clip == null) throw new IllegalArgumentException("Mô hình không có chuyển động '" + name + "'");
        return clip;
    }

    private static String changed(Engine e, String message) {
        e.workspace().selectedModel().touch();
        e.markChanged();
        return message;
    }
}

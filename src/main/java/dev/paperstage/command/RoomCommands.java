package dev.paperstage.command;

import dev.paperstage.engine.Engine;

import java.util.List;

/** Lệnh trong phòng tương tác. Bấm E, bấm chuột trên web đều đi qua đây. */
final class RoomCommands implements CommandGroup {
    @Override
    public String title() { return "Phòng tương tác"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("guide", "guide [on|off]", "Đường chỉ dưới chân tới việc đang làm, bật tắt", (e, a) -> e.guide(a.optional(0, ""))),
                new Command("room.go", "room.go x,y", "Tự đi tới một điểm, né đồ đạc", (e, a) -> {
                    var p = a.point(0, "điểm x,y");
                    ready(e);
                    e.life().hush();
                    return e.room().go(e.hero(), e.collision(), e.workspace().map().backdrop().bounds(), p.x(), p.y());
                }),
                new Command("room.use", "room.use <đồ vật> [all]", "Dùng một đồ vật: ngồi, nằm, bật tắt, mở xem; việc nhiều bước thì mỗi lần một bước, all là làm một mạch", (e, a) -> {
                    ready(e);
                    e.life().hush();
                    e.room().all(a.optional(1, "").equals("all") ? a.required(0, "mã đồ vật") : "");
                    return e.room().use(e.hero(), e.collision(), e.workspace().map().backdrop().bounds(), a.required(0, "mã đồ vật"));
                }),
                new Command("room.stand", "room.stand [cách]", "Đứng dậy; cách là tên hành động trong mục leave của đồ vật, bỏ trống thì tự chọn", (e, a) -> {
                    ready(e);
                    e.life().hush();
                    return e.room().stand(e.hero(), a.optional(0, ""));
                }),
                new Command("room.item", "room.item <món>", "Dùng một món trong túi đồ", (e, a) -> {
                    ready(e);
                    e.life().hush();
                    return e.room().item(e.hero(), a.required(0, "mã món đồ"));
                }),
                new Command("room.touch", "room.touch", "Bấm vào món đang cầm trên tay: xem ảnh, mở điện thoại, uống một ngụm", (e, a) -> {
                    ready(e);
                    e.life().hush();
                    return e.room().touch(e.hero());
                }),
                new Command("room.idle", "room.idle [tên dáng]", "Ép một cử chỉ để xem thử; bỏ trống là để tự nhiên", (e, a) -> {
                    ready(e);
                    String pose = String.join(" ", a.positional());
                    if (!pose.isEmpty()) e.catalog().pose(pose);
                    e.life().hush();
                    return e.room().idle(e.hero(), pose);
                }),
                new Command("room.done", "room.done", "Xem xong: cất món vừa lấy ra, thôi gõ phím; trình duyệt tự gọi khi đóng màn hình", (e, a) -> {
                    ready(e);
                    return e.room().finished(e.hero());
                }),
                new Command("room.pause", "room.pause on|off", "Tạm ngưng cử chỉ của phòng để dựng diễn xuất; trình duyệt tự gọi ở tab Nhân vật",
                        (e, a) -> e.room().pause(!a.optional(0, "on").equals("off"))),
                new Command("room.fog", "room.fog [on|off|reset|x,y,bán_kính]", "Sương mù che chỗ chưa đi qua: xem, bật tắt, che lại, mở một chỗ; màu và chỗ biết sẵn khai ở data/house", (e, a) -> {
                    ready(e);
                    return e.fog(a.optional(0, ""));
                }),
                new Command("room.state", "room.state", "Nhân vật đang làm gì, công tắc nào bật", (e, a) -> {
                    ready(e);
                    return e.room().describe(e.hero());
                }));
    }

    private static void ready(Engine e) { e.refresh(); }
}

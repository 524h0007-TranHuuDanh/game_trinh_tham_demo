package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.life.Life;

import java.util.List;

/** Lệnh cho đồng hồ và cuộc sống tự động của nhân vật. */
final class LifeCommands implements CommandGroup {
    @Override
    public String title() { return "Cuộc sống"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("life.time", "life.time [HH:MM]", "Xem hay đặt giờ trong game", (e, a) -> {
                    Life life = ready(e);
                    String at = a.optional(0, "");
                    if (!at.isEmpty()) life.clock().set(at);
                    return "Bây giờ là " + life.clock().text() + ", ngày " + life.clock().day();
                }),
                new Command("life.speed", "life.speed <phút game mỗi giây>", "Cho thời gian chạy nhanh, chậm; 0 là đứng", (e, a) -> {
                    Life life = ready(e);
                    life.clock().speed(Double.parseDouble(a.required(0, "tốc độ")));
                    return "Một giây bằng " + life.clock().speed() + " phút trong game";
                }),
                new Command("life.do", "life.do <việc>", "Bảo nhân vật làm ngay một việc trong data/life", (e, a) ->
                        ready(e).perform(e.room(), a.required(0, "mã việc"))),
                new Command("life.auto", "life.auto on|off", "Bật tắt việc nhân vật tự sống", (e, a) ->
                        ready(e).auto(!a.optional(0, "on").equals("off"))),
                new Command("food.menu", "food.menu", "Món đặt được, giá và tiền trong ví", (e, a) -> {
                    Life life = ready(e);
                    return "Ví còn " + life.wallet().balance() + "k. " + life.delivery().menu();
                }),
                new Command("food.order", "food.order <mã món>", "Đặt món giao tới nhà", (e, a) -> ready(e).order(a.required(0, "mã món"))),
                new Command("food.state", "food.state", "Đơn đang giao tới đâu", (e, a) -> ready(e).delivery().describe()),
                new Command("shop.list", "shop.list", "Đồ nâng cấp và tiền nhà", (e, a) -> {
                    Life life = ready(e);
                    return "Ví " + life.wallet().balance() + "k. " + life.bills().describe(life.clock().day()) + ". " + life.upgrades().list();
                }),
                new Command("shop.buy", "shop.buy <mã đồ>", "Mua đồ nâng cấp máy, phòng", (e, a) -> {
                    Life life = ready(e);
                    return life.upgrades().buy(a.required(0, "mã đồ"), life.wallet());
                }),
                new Command("bills.pay", "bills.pay", "Trả tiền nhà đang nợ", (e, a) -> {
                    Life life = ready(e);
                    return life.bills().pay(life.wallet());
                }),
                new Command("life.state", "life.state", "Giờ, việc đang làm và các nhu cầu", (e, a) -> ready(e).describe()));
    }

    private static Life ready(Engine e) {
        e.refresh();
        return e.life();
    }
}

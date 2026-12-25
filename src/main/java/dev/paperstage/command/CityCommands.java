package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.room.City;
import dev.paperstage.storage.JsonView;

import java.util.List;
import java.util.stream.Collectors;

/** Bản đồ phường: xem địa điểm, hỏi đường, đi tới. */
final class CityCommands implements CommandGroup {
    @Override
    public String title() { return "Bản đồ"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("city.list", "city.list", "Những chỗ Khải biết", (e, a) -> e.city().places(e::knows).stream()
                        .map(p -> p.text("id", "") + " — " + p.text("name", "")).collect(Collectors.joining("\n"))),
                new Command("city.route", "city.route <chỗ>", "Đường ngắn nhất tới một chỗ (theo cách của Khải)", (e, a) -> {
                    City city = e.city();
                    JsonView place = city.place(a.required(0, "mã địa điểm"), e::knows);
                    return "Tới " + place.text("name", "") + ": " + city.route(city.here(e.mapName()), place.text("node", "")).say();
                }),
                new Command("city.go", "city.go <chỗ>", "Đi tới đó", CityCommands::go));
    }

    private static String go(Engine e, CommandArgs a) {
        JsonView place = e.city().place(a.required(0, "mã địa điểm"), e::knows);
        if (e.mapName().equals("pho") && place.has("at")) {
            double[] at = place.numbers("at");
            e.hero().rewind(new dev.paperstage.math.Vec3(at[0], at[1], 0));
            return "Đã tới " + place.text("name", "");
        }
        String door = City.door(place, e.mapName());
        if (door.isEmpty() || !e.room().offers(door)) return "Giờ chưa có lý do gì để tới " + place.text("name", "");
        e.life().hush();
        return e.room().use(e.hero(), e.collision(), e.workspace().map().backdrop().bounds(), door);
    }
}

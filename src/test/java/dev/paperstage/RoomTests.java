package dev.paperstage;

import dev.paperstage.actor.body.BodyAnimator;
import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.body.Garment;
import dev.paperstage.command.CommandRegistry;
import dev.paperstage.command.CommandResult;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.ProjectStore;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/** Sống trong phòng: ngồi, nằm, cầm đồ đều phải liền mạch và tay chân bám đúng vật thật. */
final class RoomTests {
    private static final double TICK = 1.0 / 60;
    /** Khớp hông, đầu không bao giờ đổi vận tốc quá chừng này trong một nhịp (m/s); nhảy cóc 2 cm là đã 1,2. */
    private static final double JERK = 0.7;

    private RoomTests() { }

    private static final class Watch {
        final Engine engine;
        final CommandRegistry commands = new CommandRegistry();
        private final Vec3[] at = new Vec3[2], speed = new Vec3[2];

        /** extra: thư mục dữ liệu cần thêm, ví dụ mô hình khi kiểm thử cần va chạm thật. */
        Watch(String... extra) throws Exception {
            Path temp = Files.createTempDirectory("paperstage");
            for (String folder : List.of("data/behavior", "data/characters", "data/style", "data/room", "data/life", "data/games", "data/stream", "data/house", "data/story", "data/city", "data/talk", "data/tail", "data/case", "data/maps", "data/kit", "data/heads")) copy(Path.of(folder), temp.resolve(folder));
            for (String folder : extra) copy(Path.of(folder), temp.resolve(folder));
            copy(Path.of("src/test/resources/cutscene"), temp.resolve("data/cutscene"));
            Files.copy(Path.of("data/project.json"), temp.resolve("data/project.json")); // map mở đầu của game thật
            engine = new Engine(temp, new ProjectStore(temp.resolve("data")));
            engine.load();
            run("map.open phong_khai");
            run("hero.character detective");
            engine.refresh();
            engine.update();
        }

        private static void copy(Path from, Path to) throws Exception {
            if (!Files.isDirectory(from)) return;
            try (var files = Files.walk(from)) {
                for (Path file : files.toList()) {
                    Path target = to.resolve(from.relativize(file).toString());
                    if (Files.isDirectory(file)) Files.createDirectories(target);
                    else Files.copy(file, target);
                }
            }
        }

        void run(String line) {
            CommandResult r = commands.execute(engine, line);
            if (!r.ok()) throw new AssertionError(line + " -> " + r.message());
        }

        /** Nhảy tới ngày giờ đó rồi cho game chạy vài nhịp, đủ để mọi chuyện đến hạn xảy ra. */
        void pass(int day, String time) {
            engine.life().clock().restore(day, time);
            for (int i = 0; i < 10; i++) engine.update();
        }

        BodyAnimator body() { return engine.hero().actor().character().animator(); }

        Vec3 world(Vec3 stage) {
            Vec3 feet = engine.hero().body().position(), p = stage.add(new Vec3(0, -body().raised(), 0)).scale(engine.hero().actor().unit());
            return new Vec3(feet.x() - p.z(), feet.y() + p.x(), feet.z() + p.y());
        }

        Vec3 bone(int bone) { return world(body().position(bone)); }

        private String zone = "";
        boolean stairs; // đi cầu thang: vận tốc đứng đổi ở hai đầu dốc là đúng, chỉ xét phương ngang

        void step(String when) {
            engine.update();
            if (!engine.room().zone().equals(zone)) { // qua cửa là sang khu khác, không tính là giật
                zone = engine.room().zone();
                at[0] = at[1] = speed[0] = speed[1] = null;
            }
            int[] bones = {Bones.HIPS, Bones.HEAD};
            for (int i = 0; i < 2; i++) {
                Vec3 now = bone(bones[i]), v = at[i] == null ? null : now.sub(at[i]).scale(1 / TICK);
                if (v != null && stairs) v = new Vec3(v.x(), v.y(), 0);
                if (v != null && speed[i] != null && v.distance(speed[i]) > JERK) {
                    throw new AssertionError(when + ": khớp " + bones[i] + " giật " + v.distance(speed[i]) + " m/s trong một nhịp");
                }
                at[i] = now;
                speed[i] = v;
            }
        }

        /** Chạy tới khi điều này đúng, quá lâu là hỏng. */
        void until(String what, java.util.function.BooleanSupplier done) {
            for (int i = 0; i < 3000; i++) {
                if (done.getAsBoolean()) return;
                step(what);
            }
            throw new AssertionError("chờ mãi không " + what);
        }

        String state() { return commands.execute(engine, "room.state").message(); }
        boolean idle() { return !engine.room().busy(); }
    }

    private static void expect(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    private static String ask(Watch w, String line) {
        CommandResult r = w.commands.execute(w.engine, line);
        if (!r.ok()) throw new AssertionError(line + " -> " + r.message());
        return r.message();
    }

    /** Đêm nhậu: bấm chọn tới hết thì ghi mốc, mở đường qua nhà cô Hạnh, đi tiếp tới lúc ghim mối điều tra. */
    static void nightOutLeadsToTheCase() throws Exception {
        Watch w = new Watch();
        copyScenes(w);
        w.run("life.auto off");
        expect(ask(w, "city.go linh".replace("linh", "tiem")).length() > 0, "đi nhậu");
        w.run("cut.play nhau_1");
        for (int i = 0; i < 400 && w.engine.cutscene() != null; i++) {
            for (int k = 0; k < 40 && w.engine.cutscene() != null; k++) w.engine.update();
            if (w.engine.cutscene() == null) break;
            w.run("cut.speed 4");
            var choices = w.engine.cutscene().choices();
            if (w.engine.cutscene().waiting()) w.run("cut.choose " + choices.get(0).id());
        }
        expect(w.engine.knows("nhau"), "nhậu xong phải ghi mốc nhau");
        expect(!w.engine.room().offers("di_nhau") && w.engine.room().offers("di_nha_linh"), "nhậu xong thì tới lượt qua nhà cô Hạnh");
        expect(!ask(w, "city.list").contains("nuoc"), "chưa điều tra thì chưa biết quán");
        w.run("story.mark anh_tho");
        w.run("story.mark dieu_tra");
        for (String id : new String[] {"minh", "vy"}) {
            w.run("talk.start " + id);
            for (int i = 0; i < 40 && w.engine.talk().active(); i++) w.run(w.engine.talk().frame().toString().contains("choices=[]") ? "talk.next" : "talk.choose 1");
        }
        expect(!w.engine.knows("xong_minh"), "chưa nối chỉ thì chưa xong chuyện Minh");
        w.run("case.read so_linh");
        expect(ask(w, "case.circle so_linh:4").contains("ghim"), "khoanh thì thành mẩu trên bảng");
        w.run("case.circle minh:1");
        expect(ask(w, "case.link so_linh:4 minh:1 cùng một người").equals("Đã căng chỉ"), "nối gì cũng được, không chấm đúng sai");
        expect(w.engine.knows("xong_minh"), "đã tự nghĩ về Minh thì chuyện đi tiếp");
        expect(ask(w, "case.search linh").contains("trang"), "tra ra bài báo");
        w.run("story.mark gap_loan");
        w.run("talk.start hau");
        finish(w);
        expect(ask(w, "case.search tìm người quen").contains("Không") && ask(w, "case.search KHÔ CÁ").contains("trang") && ask(w, "case.search kho ca").contains("trang"), "tìm không cần dấu, nhưng gõ có dấu thì phải trúng dấu");
        w.run("case.dial 0458220746");
        finish(w);
        expect(w.engine.knows("hen_thao"), "gọi đúng số thì hẹn được");
        w.run("case.circle hau:0");
        w.run("case.name Khải");
        w.run("map.open pho");
        for (int i = 0; i < 10; i++) w.engine.update();
        w.run("map.open phong_khai");
        for (int i = 0; i < 10; i++) w.engine.update();
        expect(w.engine.knows("dem_1") && ask(w, "case.show").contains("\"smudge\": true"), "ngủ một đêm thì mất một mẩu, tên bị nhoè");
        w.run("case.restore hau:0");
        w.run("story.mark gap_thao");
        w.run("case.read trang_tamsu");
        w.run("case.circle trang_tamsu:0");
        w.run("talk.start quan");
        while (!w.engine.talk().frame().toString().contains("show=true")) w.run("talk.next");
        w.run("talk.choose " + (1 + List.copyOf(w.engine.casefile().pinned().keySet()).indexOf("trang_tamsu:0")));
        expect(!w.engine.knows("mo_tu"), "đưa chuyện đồn thì thầy chưa mở tủ");
        while (!w.engine.talk().frame().toString().contains("show=true")) w.run("talk.next");
        w.run("talk.choose " + (1 + List.copyOf(w.engine.casefile().pinned().keySet()).indexOf("hau:0")));
        finish(w);
        expect(w.engine.knows("mo_tu"), "có người khác từng nghe Linh nói thì tủ mở");
        expect(ask(w, "city.list").contains("nuoc"), "ghim mối rồi thì bản đồ có quán");
    }

    /** Chờ luồng nền dựng xong diễn viên. */
    private static void gathered(Watch w, String key) throws Exception {
        for (int i = 0; i < 400 && !w.engine.crowd().seated(key); i++) {
            w.engine.update();
            Thread.sleep(20);
        }
    }

    /** Người có "cast" thì lại gần là người vẽ đầy đủ đứng vào, đi xa hay sang map khác thì trả lại hình giấy. */
    static void paperPeopleTurnRealUpClose() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("story.mark dung_tro");
        w.run("map.open pho");
        w.engine.update();
        var room = w.engine.room();
        var at = room.spot("sau");
        w.engine.hero(0).teleport(new dev.paperstage.math.Vec3(at[0] - 3, at[1], 0.1));
        w.engine.update();
        expect(!w.engine.crowd().seated("sau") && !room.hidden().contains("nguoi_sau_1"), "chưa dựng xong thì hình giấy vẫn đứng đó");
        gathered(w, "sau");
        expect(w.engine.crowd().seated("sau") && room.hidden().contains("nguoi_sau_1"), "lại gần thì bà Sáu thật đứng vào chỗ hình giấy");
        w.engine.hero(0).teleport(new dev.paperstage.math.Vec3(at[0], at[1] - 60, 0.1));
        for (int i = 0; i < 5; i++) w.engine.update();
        expect(!w.engine.crowd().seated("sau") && !room.hidden().contains("nguoi_sau_1"), "đi xa thì trả lại hình giấy");
        w.run("map.open phong_khai");
        for (int i = 0; i < 5; i++) w.engine.update();
        expect(w.engine.crowd().members().isEmpty(), "sang map khác thì không ai đi theo");
        expect(w.engine.hero(2).actor() == null, "đám đông không chiếm chỗ người thứ ba của cắt cảnh");
    }

    /** Đứng trước mặt ai bắt chuyện được thì bấm là phải mở lời, kể cả người đang dở tay (quạt lò, rửa chén). */
    static void everyoneAnswersWhenSpokenTo() throws Exception {
        StringBuilder silent = new StringBuilder();
        for (String map : List.of("pho", "phong_khai", "quan_mua", "tiem_minh", "phong_quan", "giang_duong", "nha_linh", "tro_linh")) {
            var objects = dev.paperstage.storage.JsonView.of(dev.paperstage.storage.Json.parse(Files.readString(Path.of("data/room/" + map + ".json")))).child("objects").map();
            for (var entry : objects.entrySet()) {
                var one = dev.paperstage.storage.JsonView.of(entry.getValue());
                if (!one.text("action", "").equals("talk")) continue;
                Watch w = new Watch();
                w.run("life.auto off");
                if (one.has("after")) w.run("story.mark " + one.text("after", ""));
                w.run("map.open " + map);
                w.engine.update();
                double[] stand = one.numbers("stand");
                w.engine.hero(0).teleport(new dev.paperstage.math.Vec3(stand[0], stand[1], 0.1));
                w.engine.update();
                w.run("room.use " + entry.getKey());
                for (int i = 0; i < 900 && !w.engine.talk().active(); i++) w.engine.update();
                if (!w.engine.talk().active()) silent.append(' ').append(map).append('/').append(entry.getKey());
            }
        }
        expect(silent.isEmpty(), "bấm nói chuyện mà không mở lời:" + silent);
    }

    /** Đêm ngồi bệt dưới chiếu, sáng ra phải đứng: dáng của bối cảnh trước không được dính qua bối cảnh sau. */
    static void posesStayInTheirScene() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("story.stage canh_tro_dem dem_nam");
        for (int i = 0; i < 5; i++) w.engine.update();
        expect(w.engine.hero(0).actor().performer().isDoing("NGOI_BET_DAT"), "đêm ở phòng trọ thì Khải ngồi bệt");
        w.run("story.stage canh_tro_sang an_di");
        for (int i = 0; i < 5; i++) w.engine.update();
        expect(!w.engine.hero(0).actor().performer().isDoing("NGOI_BET_DAT"), "sáng ra Khải vẫn còn ngồi bệt");
    }

    /** Bữa giỗ thì bà Tư ngồi mâm trước tiệm, sạp hột vịt phải trống; ăn xong dọn mâm thì bà về sạp. */
    static void nobodyStandsInTwoPlaces() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("map.open pho");
        w.engine.update();
        var room = w.engine.room();
        expect(room.present("tu") && !room.present("gio_ngoai"), "ngày thường bà Tư ở sạp");
        w.run("story.mark ran_2");
        expect(!room.present("tu") && room.present("gio_ngoai") && room.present("mam_gio"), "bữa giỗ bà Tư ở mâm, không ở sạp");
        expect(room.hidden().contains("nguoi_tu_1") && !room.hidden().contains("mam_gio_1"), "hình giấy ở sạp phải ẩn, mâm phải hiện");
        w.run("story.mark di_gio");
        expect(room.present("tu") && !room.present("gio_ngoai") && !room.present("mam_gio"), "giỗ xong thì dọn mâm, bà về sạp");
    }

    /** Người thật đẩy Khải ra cho khỏi lún vào nhau: ai đứng ở chân cầu thang là Khải kẹt trên đó, không xuống bếp được. */
    static void nobodyBlocksTheStairs() throws Exception {
        Watch w = new Watch("data/models", "data/paint");
        w.run("life.auto off");
        w.run("story.mark doan_ai_viet");
        w.run("map.open phong_khai");
        w.engine.update();
        Vec3 upstairs = w.engine.hero(0).body().position();
        double[] an = w.engine.room().spot("an_bep");
        w.engine.hero(0).teleport(new Vec3(an[0] - 0.8, an[1], 0.1)); // xuống đứng gần cho An, Đức thật dựng xong đã
        gathered(w, "an_bep");
        gathered(w, "duc_bep");
        w.engine.hero(0).teleport(upstairs);
        w.engine.update();
        w.run("room.use duc_bep");
        for (int i = 0; i < 4000 && !w.engine.talk().active(); i++) {
            w.engine.update();
            if (w.engine.hero(0).body().position().y() < -9 && !w.engine.crowd().seated("an_bep")) Thread.sleep(10); // máy chạy nhanh hơn thật: chờ An đứng vào chỗ
        }
        expect(w.engine.talk().active(), "Khải kẹt ở " + w.engine.hero(0).body().position() + ", không xuống bếp được");
    }

    /** Ai được gọi ra phố, vô nhà cũng phải dựng được, làm được việc của mình; hồ sơ hỏng thì người đó đứng mãi bằng hình giấy mà không ai hay. */
    static void everyoneCanBeSeated() throws Exception {
        Watch w = new Watch();
        var actions = w.engine.workspace().documents().view("behavior/actions");
        java.util.Set<String> cast = new java.util.TreeSet<>();
        for (Path file : Files.list(Path.of("data/room")).toList()) {
            var room = dev.paperstage.storage.JsonView.of(dev.paperstage.storage.Json.parse(Files.readString(file)));
            for (var o : room.has("objects") ? room.child("objects").map().values() : List.of()) {
                var one = dev.paperstage.storage.JsonView.of(o);
                if (!one.has("cast")) continue;
                cast.add(one.text("cast", ""));
                expect(!one.text("model", "").isEmpty() || file.getFileName().toString().matches("(anh|canh)_.*"), file + ": người có cast phải có model để giấu hình giấy"); // phòng chụp ảnh và bối cảnh cảnh thoại không có hình giấy nào
                expect(one.text("act", "").isEmpty() || actions.has(one.text("act", "")), file + " không có hành động " + one.text("act", ""));
            }
            for (var lane : room.has("traffic") ? room.children("traffic") : List.<dev.paperstage.storage.JsonView>of()) if (lane.has("cast")) lane.list("cast").forEach(id -> cast.add(String.valueOf(id)));
        }
        expect(cast.size() >= 10, "phố phải có nhiều người: " + cast);
        for (String id : cast) {
            w.run("hero.character " + id);
            String act = w.engine.hero(0).actor().sheet().data().text("act", "");
            if (!act.isEmpty()) w.run("act " + act);
            for (int i = 0; i < 20; i++) w.engine.update();
        }
    }

    /** Dựng một cử chỉ trên người Khải rồi ai cũng làm được; kéo chân thì gối gập, chân kia đứng yên; lùi được từng bước. */
    static void gesturesAreShared() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("gesture.open \"Thử tay\"");
        for (int i = 0; i < 90; i++) w.engine.update();
        var body = w.engine.hero(0).actor().character().animator();
        var hand = dev.paperstage.actor.body.Handle.HAND_R;
        var foot = dev.paperstage.actor.body.Handle.FOOT_L;
        var other = body.joint(dev.paperstage.actor.body.Handle.FOOT_R);
        w.run("gesture.move foot_l at=22,22,25");
        for (int i = 0; i < 180; i++) w.engine.update(); // kéo từng nút một, như tay người
        w.run("gesture.move hand_r at=-32,130,30");
        for (int i = 0; i < 180; i++) w.engine.update();
        expect(body.joint(foot).distance(new dev.paperstage.math.Vec3(22, 22, 25)) < 4, "bàn chân phải tới chỗ kéo: " + body.joint(foot));
        expect(body.joint(hand).distance(new dev.paperstage.math.Vec3(-32, 130, 30)) < 6, "bàn tay phải tới chỗ kéo: " + body.joint(hand));
        expect(body.joint(dev.paperstage.actor.body.Handle.FOOT_R).distance(other) < 2, "chân kia phải đứng yên");
        expect(body.bends()[3] > 0.05, "gối trái phải tự gập");
        double knee = body.bends()[2];
        w.run("gesture.turn knee_r by=40");
        for (int i = 0; i < 120; i++) w.engine.update();
        expect(body.bends()[2] > knee + 0.1, "xoay gối 40 độ thì gối phải gập");
        w.run("gesture.undo");
        w.run("gesture.key add 0.5");
        w.run("gesture.move hand_r at=-30,90,20");
        w.run("gesture.save");
        w.run("gesture.close");
        w.run("hero.character duc");
        w.run("act THU_TAY");
        w.engine.update();
        expect(w.engine.hero(0).actor().performer().isDoing("THU_TAY"), "Đức phải làm được cử chỉ dựng trên người Khải");
        w.run("undo");
    }

    private static void finish(Watch w) {
        for (int i = 0; i < 60 && w.engine.talk().active(); i++) w.run(w.engine.talk().frame().toString().contains("choices=[]") ? "talk.next" : "talk.choose 1");
    }

    /** Nghe tới câu An hỏi "tối đó mày ở đâu", chỗ chọn có giờ đầu tiên của đoạn này. */
    private static void askWhere(Watch w) {
        w.run("talk.start ran_4");
        while (w.engine.talk().frame().toString().contains("limit=0.0")) w.run(w.engine.talk().frame().toString().contains("choices=[]") ? "talk.next" : "talk.choose 1");
    }

    /** Người chơi chọn một đằng, Khải nói một nẻo; hết giờ thì im lặng là câu trả lời; càng về cuối thở càng không ăn thua. */
    static void pressureSpeaksForHim() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        askWhere(w);
        w.run("talk.choose 2");
        String said = w.engine.talk().frame().toString();
        expect(said.contains("text=Tao ở nhà.") && said.contains("struck=“Tao không nhớ.”"), "chọn không nhớ mà miệng nói ở nhà: " + said);
        askWhere(w);
        for (int i = 0; i < 60 * 8; i++) w.engine.update();
        expect(w.engine.talk().frame().toString().contains("text=Tao ở nhà."), "hết giờ thì nó tự trả lời");
        expect(w.engine.tally().get("swapped").equals(1) && w.engine.tally().get("silent").equals(1), "sổ đếm: " + w.engine.tally());
        finish(w);
        expect(w.engine.knows("ran_4"), "nói hết thì ghi mốc");
        double calm = w.engine.pressure().level();
        w.run("story.mark xong_me");
        for (int i = 0; i < 60 * 20; i++) w.engine.update();
        double heavy = w.engine.pressure().level();
        expect(heavy > calm && heavy > 0.8, "gần cuối thì nặng: " + calm + " -> " + heavy);
        w.run("pressure.breathe");
        expect(w.engine.pressure().level() > heavy - 0.05, "lúc này hít thở không còn gỡ được");
        w.run("pressure 0");
        expect(w.engine.pressure().level() == 0, "người dễ chóng mặt tắt được");
    }

    /** Đang ở dưới nhà mà chơi lại từ đầu: khu được vẽ phải là phòng ngủ, không phải tầng trệt. */
    static void restartFromDownstairs() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("room.use cua_phong");
        w.until("xuống nhà", () -> !w.engine.room().zone().equals("phong_ngu"));
        for (int i = 0; i < 5; i++) w.engine.update();
        var downstairs = w.engine.activeScene();
        w.run("save.reset");
        w.engine.update();
        expect(w.engine.room().zone().equals("phong_ngu"), "phải về phòng ngủ");
        expect(w.engine.activeScene() != downstairs, "cảnh vẫn là của tầng trệt, phòng ngủ sẽ trống trơn");
    }

    /** Dựng lại một phòng mà quên đặt lại khu khác thì cả tầng nhà, hay An với Đức dưới bếp, biến mất không báo lỗi. */
    static void houseIsComplete() throws Exception {
        for (String home : new String[] {"khai:phong_khai", "nha_linh:nha_linh", "tro_linh:tro_linh"}) {
            String[] at = home.split(":");
            var house = dev.paperstage.storage.JsonView.of(dev.paperstage.storage.Json.parse(Files.readString(Path.of("data/house", at[0] + ".json"))));
            var map = dev.paperstage.storage.JsonView.of(dev.paperstage.storage.Json.parse(Files.readString(Path.of("data/maps", at[1] + ".json"))))
                    .children("placements").stream().map(p -> p.text("id", "")).toList();
            for (Object zone : house.child("zones").map().keySet())
                for (Object model : house.child("zones").child((String) zone).has("models") ? house.child("zones").child((String) zone).list("models") : List.of())
                    expect(map.contains(String.valueOf(model)), at[1] + " thiếu '" + model + "' ở khu " + zone);
        }
    }

    /** Từ phòng Khải tới tận bến xe: tìm ra đường, không tràn ngăn xếp; đứng giữa đường thì xe không đâm vào. */
    static void freeQuestionsAndTailing() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("map.open pho");
        for (String mark : new String[] {"nhau", "anh_tho", "dieu_tra", "gap_minh", "xong_minh"}) w.run("story.mark " + mark);
        w.run("hero.at at=-3.75,170.4,0");
        w.run("talk.start rinh");
        for (int i = 0; i < 20 && w.engine.talk().active(); i++) w.run(String.valueOf(w.engine.talk().frame().get("choices")).equals("[]") ? "talk.next" : "talk.choose 1");
        expect(w.engine.knows("rinh"), "bàn xong thì bắt đầu theo");
        for (int i = 0; i < 60; i++) w.engine.update();
        expect(w.engine.tail().describe().contains("đang bám"), "phải đang bám: " + w.engine.tail().describe());
        w.run("tail.shoot");
        expect(w.engine.tail().describe().contains("còn 4 kiểu"), "chụp thì mất một kiểu: " + w.engine.tail().describe());

        w.run("talk.start vy");
        for (int i = 0; i < 40 && w.engine.talk().frame().get("ask") == null; i++) w.run(String.valueOf(w.engine.talk().frame().get("choices")).equals("[]") ? "talk.next" : "talk.choose 1");
        expect(w.engine.talk().frame().get("ask") != null, "tới chỗ hỏi tự do");
        w.run("talk.ask sao mua hai ổ bánh mì vậy");
        expect(w.engine.knows("hoi_vy_banh_mi"), "hỏi trúng chuyện thì ghi lại");
    }

    static void longWayThroughTraffic() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        for (String id : new String[] {"chay_1", "bo_1"}) w.run("model.new " + id);
        w.run("map.open pho");
        for (String mark : new String[] {"nhau", "anh_tho", "dieu_tra", "gap_minh", "xong_minh", "rinh", "gap_vy", "xong_vy", "gap_loan", "xong_loan", "gap_hau", "xong_hau", "hen_thao"}) w.run("story.mark " + mark);
        for (int i = 0; i < 400; i++) {
            w.engine.update();
            if (i % 40 == 0) Thread.sleep(25); // đường dài tìm ở luồng riêng
        }
        String guide = String.valueOf(w.engine.guideFrame());
        expect(guide.contains("id=thao") && !guide.contains("path=[]"), "phải dắt được tới bến xe: " + guide.substring(0, Math.min(200, guide.length())));
        w.engine.hero(0).teleport(new dev.paperstage.math.Vec3(-1.6, 30, 0.1));
        for (int i = 0; i < 60 * 12; i++) {
            w.engine.update();
            var me = w.engine.hero(0).body().position();
            for (var p : w.engine.passers(20)) {
                expect(Math.hypot(p.at().x() - me.x(), p.at().y() - me.y()) > 0.25, "có xe tông vào người: " + p.id());
            }
        }
        expect(!w.engine.passers(24).isEmpty(), "phố phải có người qua lại");
    }

    /** Bản đồ né con hẻm cũ mà không nói; bàn phím, món quen, sương mù đều chạy bằng lệnh. */
    static void habitsAndFog() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        String way = ask(w, "city.route linh".replace("linh", "tiem"));
        expect(way.contains("Tiệm sửa xe An"), way);
        var city = w.engine.city();
        var route = city.route("nha", "tro");
        expect(!route.streets().contains("Hẻm 47"), "đường quen phải né Hẻm 47: " + route.say());
        expect(ask(w, "talk.start giup_1").startsWith("Đang"), "bắt chuyện được");
        for (int i = 0; i < 20 && w.engine.talk().frame().toString().contains("choices=[]"); i++) w.run("talk.next");
        expect(w.engine.talk().frame().toString().contains("choices"), "có chỗ chọn câu đáp");
        w.run("talk.choose 2");
        for (int i = 0; i < 20 && w.engine.talk().active(); i++) w.run("talk.next");
        expect(w.engine.knows("giup_1"), "nói hết thì ghi mốc");
        w.run("story.mark nhau");
        w.pass(1, "17:00");
        expect(ask(w, "story.state").contains("story.type an_day"), "An phải nhắn sau đêm nhậu");
        w.run("story.type an_day Đang tới liền");
        expect(ask(w, "story.state").contains("Đang tới liền"), "câu tự gõ phải nằm trong hộp tin");
        expect(ask(w, "food.order nhu_moi_khi").contains("Cơm tấm"), "món quen");
        expect(ask(w, "room.fog").contains("đang bật"), "sương mù bật sẵn");
    }

    private static void copyScenes(Watch w) throws Exception {
        for (var scene : java.util.Objects.requireNonNull(new java.io.File("data/cutscene").listFiles((d, n) -> n.startsWith("nhau_") || n.startsWith("ket_")))) {
            w.engine.workspace().documents().put("cutscene/" + scene.getName().replace(".json", ""), Json.parse(Files.readString(scene.toPath())));
        }
    }

    /** Kéo ghế ra bằng tay, ngồi xuống, đứng dậy rồi ghế về chỗ cũ. */
    static void chairIsMovedByHand() throws Exception {
        for (String way : List.of("dung_ghe", "dung_ghe_dap")) chairIsMovedBy(way);
    }

    private static void chairIsMovedBy(String way) throws Exception {
        Watch w = new Watch();
        for (int i = 0; i < 20; i++) w.step("ngồi yên");
        w.run("room.stand " + way);
        double pulled = 0, slide = 0, lift = 0;
        Vec3 rest = null;
        for (int i = 0; i < 1200 && w.engine.room().posed(); i++) {
            w.step("đứng dậy");
            Vec3 moved = w.engine.room().shift("ghe");
            pulled = Math.max(pulled, Math.abs(moved.y()));
            Vec3 palm = w.world(w.body().inHand(-1, 7, 2.4, 0)).sub(moved);
            // ghế đang lùi thì tay phải nằm yên trên tay ghế, tức là đứng yên so với ghế
            if (rest == null && moved.y() < -0.03) rest = palm;
            if (rest != null && moved.y() > -0.30 && slide < 1 && lift == 0) slide = Math.max(slide, palm.distance(rest));
            if (moved.y() < -0.30) lift = 1;
        }
        if (w.engine.room().posed()) throw new AssertionError("không đứng dậy được");
        if (pulled < 0.3) throw new AssertionError("ghế phải lùi ra, mới lùi " + pulled);
        if (slide > 0.02) throw new AssertionError("tay trượt trên tay ghế " + slide + " m");
        near(0, w.engine.room().shift("ghe").length(), 1e-6, "ghế về chỗ cũ");
        w.run("room.use ghe");
        w.until("ngồi vào ghế", () -> w.engine.room().posed() && w.idle());
        near(0, w.engine.room().shift("ghe").length(), 1e-6, "ngồi vào rồi ghế sát bàn");
        near(1.34, w.bone(Bones.HIPS).y(), 0.05, "hông nằm trên đệm ghế");
    }

    /** Lên giường phải ngồi xuống mép trước rồi mới nằm; xuống giường thì ngược lại. */
    static void bedIsEnteredFromItsEdge() throws Exception {
        Watch w = new Watch();
        w.run("room.use giuong");
        w.until("bắt đầu lên giường", () -> w.state().startsWith("lie"));
        double[] sat = {0};
        w.until("nằm xuống", () -> {
            Vec3 hips = w.bone(Bones.HIPS), head = w.bone(Bones.HEAD);
            if (hips.z() < 0.72 && hips.y() > -0.05 && head.z() > 1) sat[0] += TICK;
            return w.idle();
        });
        if (sat[0] < 1) throw new AssertionError("phải ngồi ở mép giường một lúc, mới " + sat[0] + " giây");
        if (w.bone(Bones.HEAD).z() > 0.85) throw new AssertionError("đầu chưa nằm xuống: " + w.bone(Bones.HEAD));
        w.run("room.stand");
        w.until("đứng dậy", () -> !w.engine.room().posed() && w.idle());
        if (w.bone(Bones.HIPS).z() < 0.95) throw new AssertionError("chưa đứng thẳng");
    }

    /** Để yên cả một ngày đêm: ngủ ban ngày, thức ban đêm, kéo rèm đúng giờ, không kẹt ở việc nào. */
    static void aWholeDayOnHisOwn() throws Exception {
        Watch w = new Watch();
        w.run("life.speed 2"); // tua nhanh hơn nữa thì cử chỉ mở cửa (tính bằng giây thật) ăn lấn cả giờ ngủ
        w.engine.update();
        var room = w.engine.room();
        var clock = w.engine.life().clock();
        java.util.Set<String> seen = new java.util.TreeSet<>();
        double last = clock.hour(), passed = 0, stuck = 0;
        int asleep = 0, sleepHours = 0, working = 0;
        while (passed < 24) {
            w.engine.update();
            double hour = clock.hour();
            passed += (hour - last + 24) % 24;
            if ((int) hour != (int) last) {
                if (hour >= 8 && hour < 16) {
                    sleepHours++;
                    if (room.posedOn().equals("giuong") && room.isOn("rem") && !room.isOn("cong_tac")) asleep++;
                }
                if ((hour >= 22 || hour < 2) && room.posedOn().equals("ghe")) working++;
                if (hour >= 19 && hour < 20 && room.isOn("rem")) throw new AssertionError("tối rồi mà rèm vẫn kéo");
            }
            last = hour;
            seen.add(w.engine.life().doing());
            stuck = room.moving() ? stuck + TICK : 0;
            if (stuck > 40) throw new AssertionError("kẹt ở " + w.state() + " lúc " + clock.text());
        }
        if (asleep < sleepHours - 1) throw new AssertionError("ban ngày chỉ ngủ " + asleep + "/" + sleepHours + " giờ");
        if (working < 2) throw new AssertionError("ban đêm không ngồi máy");
        if (seen.size() < 6) throw new AssertionError("làm quá ít việc: " + seen);
    }

    /** Người chơi ra lệnh thì việc tự làm nhường ngay, chỉ tiếp tục sau một lúc không ai động vào. */
    static void playerComesFirst() throws Exception {
        Watch w = new Watch();
        w.run("life.time 10:00");
        w.run("room.use cua_so");
        for (int i = 0; i < 60 * 15; i++) w.engine.update();
        if (!w.engine.room().posedOn().equals("cua_so")) throw new AssertionError("vừa bảo ra cửa sổ mà đã tự đi chỗ khác");
        for (int i = 0; i < 60 * 40; i++) w.engine.update();
        if (!w.engine.room().posedOn().equals("giuong")) throw new AssertionError("bỏ mặc lâu rồi mà không đi ngủ: " + w.state());
    }

    /** Mở trò chơi thì Khải ngồi vào máy, cầm đúng thứ; thua thì đổi dáng một lúc rồi về lại. */
    static void sitsDownToPlay() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("room.stand");
        w.until("đứng dậy", () -> !w.engine.room().posed() && w.idle());
        w.run("game.open ban_sung");
        w.until("ngồi vào máy", () -> w.engine.room().posedOn().equals("ghe") && w.idle() && w.state().contains("Ngồi cầm chuột"));
        if (!w.engine.room().viewing()) throw new AssertionError("màn hình chưa mở");
        w.run("game.event ban_sung lose 120");
        for (int i = 0; i < 30; i++) w.engine.update();
        if (!w.state().contains("Ngồi trầm ngâm")) throw new AssertionError("thua mà không phản ứng: " + w.state());
        for (int i = 0; i < 60 * 7; i++) w.engine.update();
        if (!w.state().contains("Ngồi cầm chuột")) throw new AssertionError("hết phản ứng phải cầm chuột lại: " + w.state());
        String records = w.commands.execute(w.engine, "game.state").message();
        if (!records.contains("thua 1") || !records.contains("120")) throw new AssertionError(records);
    }

    /** Lệnh lên sóng đưa Khải vào ghế, mở miệng nói, chơi game thì chat biết, tắt sóng ra tổng kết. */
    static void goesLive() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("life.time 21:00");
        w.run("stream.start vui ban_sung");
        w.until("ngồi vào máy", () -> w.engine.room().posedOn().equals("ghe") && w.idle() && w.state().contains("Ngồi cầm chuột"));
        for (int i = 0; i < 60 * 12; i++) w.engine.update();
        w.run("game.event ban_sung win 100");
        String live = w.commands.execute(w.engine, "stream.state").message();
        if (!live.contains("Đang lên sóng") || !live.contains("\n  ")) throw new AssertionError(live);
        w.run("stream.end");
        String done = w.commands.execute(w.engine, "stream.state").message();
        if (!done.contains("Hết sóng")) throw new AssertionError(done);
    }

    /** Từ giường xuống nhà, mở cửa chính ra thềm, rồi tự về giường: đúng khu, lên xuống thang đúng độ cao, không kẹt. */
    static void walksThroughTheHouse() throws Exception {
        Watch w = new Watch("data/models", "data/paint");
        w.stairs = true;
        w.run("life.auto off");
        w.run("room.stand");
        w.until("đứng dậy", () -> !w.engine.room().posed() && w.idle());
        w.run("room.use cua_chinh");
        double[] last = {Double.NaN}; // độ cao nhịp trước, chỉ tính khi đã ở tầng dưới
        w.until("ra tới thềm", () -> {
            double z = w.engine.hero().body().position().z();
            boolean down = w.engine.room().zone().equals("tang_duoi"), jumped = down && Math.abs(z - last[0]) > 0.05;
            last[0] = down ? z : Double.NaN;
            if (jumped) throw new AssertionError("giật nấc trên cầu thang: " + z);
            return w.engine.room().zone().equals("them") && w.idle();
        });
        w.run("room.use giuong");
        w.until("về tới giường", () -> w.engine.room().zone().equals("phong_ngu") && w.engine.room().posedOn().equals("giuong") && w.idle());
    }

    /** Đặt cơm, xuống nhận, mang lên ăn; pha cà phê; tắm; xem tivi; quên nhận thì shipper bỏ về. */
    static void livesWithChores() throws Exception {
        Watch w = new Watch("data/models", "data/paint");
        w.stairs = true;
        w.run("life.auto off");
        w.run("room.stand");
        w.until("đứng dậy", () -> !w.engine.room().posed() && w.idle());
        int money = w.engine.life().wallet().balance();
        w.run("food.order com_tam");
        if (w.engine.life().wallet().balance() != money - 35) throw new AssertionError("đặt cơm mà chưa trừ tiền");
        w.run("life.speed 10");
        w.until("shipper tới", () -> w.engine.life().delivery().atDoor());
        w.run("life.speed 0");
        w.run("room.use shipper");
        w.until("nhận hộp cơm", () -> w.state().contains("tay cầm hop_com") && w.idle());
        w.run("room.use ghe");
        w.until("ngồi ăn hết", () -> w.engine.room().posedOn().equals("ghe") && !w.state().contains("hop_com"));
        w.run("room.use am_nuoc all");
        w.until("pha xong ly cà phê", () -> w.state().contains("tay cầm coc_nong") && w.idle());
        // tay đang cầm ly mà ra cửa sổ (chỗ hay đem ly cà phê theo): phải tới nơi, không loay hoay mãi
        w.run("room.use cua_so");
        w.until("ra cửa sổ khi đang cầm ly", () -> w.engine.room().zone().equals("phong_ngu") && !w.engine.room().moving());
        w.run("room.stand");
        w.until("rời cửa sổ", () -> !w.engine.room().posed() && w.idle());
        w.run("room.use voi_sen all");
        w.until("tắm xong", () -> w.engine.room().zone().equals("ve_sinh") && w.idle() && !w.state().contains("rem_tam"));
        w.run("room.use sofa");
        w.until("ngồi sofa uống hết ly", () -> w.engine.room().posedOn().equals("sofa") && !w.state().contains("coc_nong"));
        money = w.engine.life().wallet().balance();
        w.run("food.order tra_sua");
        w.run("life.speed 10");
        w.until("shipper đợi lâu bỏ về", () -> !w.engine.life().delivery().pending());
        if (w.engine.life().wallet().balance() != money - 30) throw new AssertionError("bỏ đơn thì tiền vẫn mất");
    }

    /** Nhiều ngày liền: truyện đi tới hẹn gặp, thiếu tiền nhà thì cắt mạng, trả xong lại lên sóng, lưu rồi mở lại còn nguyên. */
    static void livesAcrossDays() throws Exception {
        Watch w = new Watch();
        w.run("life.auto off");
        w.run("story.mark dieu_tra");
        for (String[] day : new String[][] {{"2", "tam_anh", "con"}, {"3", "", ""}, {"4", "hom_do", "khong"}, {"5", "", ""}, {"6", "ve_truong", "hen"}, {"7", "", ""}}) {
            w.pass(Integer.parseInt(day[0]), "20:00");
            if (!day[1].isEmpty()) w.run("story.reply " + day[1] + " " + day[2]);
        }
        if (!w.engine.story().happened("gap_lai") || w.engine.story().happened("giu_ky_niem"))
            throw new AssertionError("trả lời chân thành mà không được hẹn gặp, bond " + w.engine.story().bond());
        w.pass(8, "09:00");
        if (w.engine.life().bills().debt() == 0) throw new AssertionError("không đủ tiền nhà mà không ghi nợ");
        w.pass(10, "09:00");
        if (w.commands.execute(w.engine, "stream.start").ok()) throw new AssertionError("bị cắt mạng mà vẫn lên sóng được");
        w.engine.life().wallet().earn(600);
        w.pass(11, "09:00");
        if (w.engine.life().bills().debt() != 0) throw new AssertionError("có tiền mà không trả nợ");
        w.run("shop.buy led");
        for (int i = 0; i < 5; i++) w.engine.update();
        if (w.engine.room().hidden().contains("den_led")) throw new AssertionError("mua đèn mà không thấy");
        w.run("save.now");
        int money = w.engine.life().wallet().balance(), bond = w.engine.story().bond();
        w.run("load");
        w.engine.refresh();
        w.engine.update();
        if (w.engine.life().wallet().balance() != money || w.engine.story().bond() != bond || w.engine.life().clock().day() != 11)
            throw new AssertionError("mở lại bản lưu bị lệch: ví " + w.engine.life().wallet().balance() + ", ngày " + w.engine.life().clock().day());
        if (w.engine.room().hidden().contains("den_led")) throw new AssertionError("đồ đã mua mất sau khi mở lại");
        w.run("save.reset");
        w.engine.update();
        if (w.engine.story().bond() != 0 || w.engine.life().clock().day() != 1) throw new AssertionError("chơi lại mà còn dính bản cũ");
    }

    /** Món cầm trên tay thì không còn nằm ở chỗ cũ; công tắc chỉ bật khi ngón tay tới nơi. */
    static void handsReallyTouchThings() throws Exception {
        Watch w = new Watch();
        w.run("room.use anh");
        w.until("cầm ảnh lên", () -> w.state().contains("tay cầm anh"));
        if (w.engine.room().shift("khung_anh") != null) throw new AssertionError("ảnh vẫn còn nằm trên bàn");
        w.run("room.use may_tinh");
        w.until("đặt ảnh xuống để gõ phím", () -> w.state().contains("Ngồi gõ phím") && !w.state().contains("tay cầm"));
        if (w.engine.room().shift("khung_anh") == null) throw new AssertionError("ảnh phải về lại bàn");
        w.run("room.use cong_tac");
        w.until("bật đèn", () -> w.state().contains("cong_tac]"));
        double far = w.world(w.body().inHand(-1, 14, 0, 0)).distance(new Vec3(2.85, 0.17, 1.22));
        if (far > 0.14) throw new AssertionError("đèn sáng khi tay còn cách công tắc " + far + " m");
    }

    /** Đang ngồi cầm ảnh mà vào cắt cảnh thì phòng nhả người, trả đồ về chỗ; hết cảnh không bị dính tư thế cũ. */
    /** Mở cửa kho thì vào góc nhìn thứ nhất, An bay vô đúng lúc, xong về nhà; kể với cô Hạnh xong thì ra mộ, bé Linh hiện mờ, rồi hết truyện. */
    static void endsAtTheGrave() throws Exception {
        Watch w = new Watch();
        copyScenes(w);
        w.run("life.auto off");
        w.run("story.mark xong_ngankeo");
        expect(w.engine.room().offers("cua_kho"), "biết chuyện rồi thì cửa kho mới mở được");
        film(w, "mo_kho", "ket_doi_mat");
        w.engine.update();
        expect(w.engine.cutscene().shown(0) == 0, "đầu cảnh nhìn bằng mắt Khải nên không thấy Khải");
        double highest = 0, slowest = 1;
        while (w.engine.cutscene().time() < 72) {
            double before = w.engine.cutscene().time();
            w.engine.update();
            double rate = (w.engine.cutscene().time() - before) * 60;
            if (rate > 0) slowest = Math.min(slowest, rate);
            highest = Math.max(highest, w.engine.hero(1).body().position().z());
        }
        expect(highest > 0.15, "An phải bay lên khỏi đất: " + highest);
        expect(slowest < 0.4, "lúc va chạm thời gian phải chậm lại: " + slowest);
        rollOut(w);
        expect(w.engine.knows("xong_dung") && w.engine.workspace().map().id().equals("phong_khai"), "đánh nhau xong thì về nhà");
        expect(!w.engine.room().offers("cua_kho"), "cửa kho chỉ mở một lần");

        film(w, "cong_xanh", "ket_nghia_trang");
        for (int i = 0; i < 6000 && w.engine.crowd().members().isEmpty(); i++) { w.engine.update(); Thread.sleep(2); }
        expect(w.engine.crowd().members().stream().anyMatch(m -> m.cast().equals("duc")), "Đức phải đứng phía sau");
        w.run("cut.seek 80");
        double faint = w.engine.cutscene().shown(1);
        expect(faint > 0.4 && faint < 0.95, "bé Linh chỉ là bóng mờ: " + faint);
        w.run("cut.pause off");
        rollOut(w);
        expect(w.engine.knows("het") && w.engine.crowd().members().stream().noneMatch(m -> m.key().startsWith("extra")), "hết truyện thì người đứng nền về hết");
    }

    private static void film(Watch w, String talk, String cutscene) {
        w.run("talk.start " + talk);
        for (int i = 0; i < 60 && w.engine.talk().active(); i++) w.run(w.engine.talk().frame().toString().contains("choices=[]") ? "talk.next" : "talk.choose 1");
        for (int i = 0; i < 30 && w.engine.cutscene() == null; i++) w.engine.update();
        expect(w.engine.cutscene() != null && w.engine.cutscene().name().equals(cutscene), "nói xong " + talk + " phải chiếu " + cutscene);
    }

    private static void rollOut(Watch w) {
        w.run("cut.speed 4");
        for (int i = 0; i < 20000 && w.engine.cutscene() != null; i++) w.engine.update();
        expect(w.engine.cutscene() == null, "cảnh phải tự hết");
    }

    static void cutsceneTakesOver() throws Exception {
        Watch w = new Watch();
        w.run("room.use anh");
        w.until("cầm ảnh lên", () -> w.state().contains("tay cầm anh"));
        w.run("cut.play di_dao");
        for (int i = 0; i < 30; i++) w.engine.update();
        if (w.engine.room().posed()) throw new AssertionError("cắt cảnh chạy mà vẫn tính là đang ngồi");
        if (w.engine.room().shift("khung_anh") == null) throw new AssertionError("ảnh vẫn dính trên tay trong cắt cảnh");
        w.run("cut.stop");
        for (int i = 0; i < 30; i++) w.engine.update();
        if (!w.state().startsWith("stand")) throw new AssertionError("hết cảnh phải đứng: " + w.state());
    }

    /** Lên giường, xuống giường, ra ghế ngồi, đạp ghế: bàn tay luôn ở ngoài mặt vải đùi. */
    static void handsStayOutOfTrousers() throws Exception {
        Watch w = new Watch();
        for (int i = 0; i < 60; i++) w.step("ngồi yên");
        for (String line : List.of("room.use giuong", "room.stand", "room.use ghe", "room.stand dung_ghe_dap")) {
            w.run(line);
            for (int i = 0; i < 900; i++) {
                w.step(line);
                for (int side = 0; side < 2; side++) {
                    int o = side * Bones.SIDE;
                    Vec3 elbow = w.body().position(Bones.FOREARM + o), wrist = w.body().position(Bones.HAND + o), finger = w.body().position(Bones.F1 + o);
                    double bent = Math.toDegrees(Math.acos(Math.clamp(wrist.sub(elbow).normalized().dot(finger.sub(wrist).normalized()), -1.0, 1.0)));
                    if (bent > 80) throw new AssertionError(line + ": cổ tay bẻ " + bent + " độ ở nhịp " + i);
                    for (int leg = 0; leg < 2; leg++) {
                        double gap = gap(finger, w.body().position(Bones.THIGH + leg * Bones.SIDE), w.body().position(Bones.SHIN + leg * Bones.SIDE)) - TROUSERS;
                        if (gap < -2) throw new AssertionError(line + ": ngón tay lún vào quần " + -gap + " cm ở nhịp " + i);
                    }
                }
            }
        }
    }

    private static final double TROUSERS = 9.8; // bán kính đùi kể cả vải, thêm nửa bề dày ngón tay (cm)

    private static double gap(Vec3 p, Vec3 a, Vec3 b) {
        Vec3 d = b.sub(a);
        return p.distance(a.add(d, Math.clamp(p.sub(a).dot(d) / d.dot(d), 0.0, 1.0)));
    }

    static void outfitFollowsMap() throws Exception {
        Watch w = new Watch();
        if (!w.engine.lead().equals("detective_nha")) throw new AssertionError("trong phòng phải mặc đồ ở nhà: " + w.engine.lead());
        w.run("map.new ngoai_troi");
        w.engine.refresh();
        if (!w.engine.lead().equals("detective")) throw new AssertionError("ra phố phải mặc đồ thường: " + w.engine.lead());
    }

    static void phoneFacesHisEyes() throws Exception {
        Watch w = new Watch();
        w.run("room.use giuong");
        for (int i = 0; i < 1200 && !w.state().startsWith("lie"); i++) w.step("lên giường");
        for (int i = 0; i < 400; i++) w.step("nằm");
        w.run("room.idle Nằm lướt điện thoại");
        w.until("rút điện thoại ra", () -> w.state().contains("tay cầm dien_thoai"));
        for (int i = 0; i < 400; i++) w.step("lướt điện thoại");
        BodyAnimator body = w.body();
        for (int i = 0; i < 200; i++) {
            w.step("lướt điện thoại");
            Vec3 screen = body.inHand(-1, 11, 2, 0), out = body.inHand(-1, 11, 3, 0).sub(screen);
            Vec3 eyes = body.position(Bones.HEAD).add(body.rotation(Bones.HEAD).rotate(new Vec3(0, 12, 10))).sub(screen).normalized();
            double off = Math.toDegrees(Math.acos(Math.clamp(out.normalized().dot(eyes), -1.0, 1.0)));
            if (off > 35) throw new AssertionError("màn hình lệch khỏi mắt " + off + " độ");
        }
    }

    /** Trọng số cẳng tay phải đổi dần giữa hai đỉnh kề nhau; một mảng gắn cứng vào bàn tay là gập cổ tay thì mảng đó thò ra. */
    static void handGrowsOutOfTheForearm() throws Exception {
        Watch w = new Watch();
        int hands = 0;
        for (Garment g : w.engine.hero().actor().character().garments()) {
            if (!g.fine()) continue;
            Mesh mesh = g.mesh();
            boolean joined = false;
            for (int i = 0; i < mesh.indices.length; i += 3) for (int e = 0; e < 3; e++) {
                double a = onForearm(mesh, mesh.indices[i + e]), b = onForearm(mesh, mesh.indices[i + (e + 1) % 3]);
                joined |= a > 0.99;
                if (Math.abs(a - b) > 0.2) throw new AssertionError("da cổ tay đứt mạch: trọng số cẳng tay nhảy từ " + a + " sang " + b);
            }
            if (joined) hands++;
        }
        if (hands != 2) throw new AssertionError("phải có hai bàn tay nối vào cẳng tay, thấy " + hands);
    }

    private static double onForearm(Mesh mesh, int n) {
        double sum = 0;
        for (int k = 0; k < 4; k++) for (int s = -1; s <= 1; s += 2)
            if (mesh.bones[n * 4 + k] == Bones.FOREARM_TWIST + Bones.side(s)) sum += mesh.weights[n * 4 + k];
        return sum;
    }

    /** Ra cửa sổ thì tự ghé bàn lấy ly, ly không nghiêng đổ, uống được, rời đi thì ly nằm lại trên bậu cửa. */
    static void coffeeGoesToTheWindow() throws Exception {
        Watch w = new Watch();
        w.run("room.use cua_so");
        w.until("lấy ly cà phê", () -> w.state().contains("tay cầm ly_ca_phe"));
        w.until("ra tới cửa sổ", () -> w.state().startsWith("gaze") && w.state().contains("Ngắm cửa sổ cầm ly"));
        BodyAnimator body = w.body();
        double nearest = 99, steepest = 0;
        for (int i = 0; i < 1200; i++) {
            w.step("ngắm cửa sổ");
            if (i < 60) continue;
            Vec3 rim = body.inHand(-1, 9.4, 5.6, 7.6), up = rim.sub(body.inHand(-1, 9.4, 5.6, -2.8)).normalized();
            Vec3 mouth = body.position(Bones.HEAD).add(body.rotation(Bones.HEAD).rotate(new Vec3(0, 3, 11)));
            double tilt = Math.toDegrees(Math.acos(Math.clamp(up.y(), -1.0, 1.0)));
            nearest = Math.min(nearest, rim.distance(mouth));
            steepest = Math.max(steepest, tilt);
            if (rim.distance(mouth) > 18 && tilt > 25) throw new AssertionError("ly nghiêng " + tilt + " độ khi chưa uống");
        }
        if (nearest > 9 || steepest > 60) throw new AssertionError("uống không tới miệng: còn cách " + nearest + " cm, nghiêng nhất " + steepest + " độ");
        w.run("room.use giuong");
        w.until("đặt ly xuống rồi đi", () -> w.state().startsWith("lie"));
        if (w.engine.room().shift("ly_ca_phe").distance(new Vec3(2.11, -0.99, 0.08)) > 0.01) throw new AssertionError("ly không nằm trên bậu cửa: " + w.engine.room().shift("ly_ca_phe"));
    }

    /** Tên nét mặt, tên dáng ghi trong phòng và hành động mà gõ sai thì tới lượt nó mới vỡ, nên soát trước hết. */
    static void roomMoodsExist() throws Exception {
        Path behavior = Path.of("data/behavior");
        java.util.Set<Object> faces = new java.util.HashSet<>(((java.util.Map<?, ?>) Json.parse(Files.readString(behavior.resolve("expressions.json")))).keySet());
        java.util.Set<Object> groups = new java.util.HashSet<>(((java.util.Map<?, ?>) Json.parse(Files.readString(behavior.resolve("groups.json")))).keySet());
        java.util.Set<Object> poses = new java.util.HashSet<>(((java.util.Map<?, ?>) Json.parse(Files.readString(behavior.resolve("poses.json")))).keySet());
        references(Json.parse(Files.readString(behavior.resolve("groups.json"))), "face", faces);
        poses.addAll(List.of("sit", "lie", "stand", "sofa", "gaze")); // kiểu dùng của đồ vật cũng ghi ở khóa này
        ((java.util.Map<?, ?>) Json.parse(Files.readString(behavior.resolve("poses.json")))).forEach((name, pose) -> {
            if (name.toString().startsWith("Ngồi") && pose.toString().contains("back=90")) throw new AssertionError(name + " là dáng ngồi mà lại nằm ngửa");
        });
        java.util.Set<Object> moods = new java.util.HashSet<>(faces);
        moods.addAll(groups);
        for (Path file : List.of(behavior.resolve("acts.json"), Path.of("data/room/phong_khai.json"))) {
            Object doc = Json.parse(Files.readString(file));
            references(doc, "mood", moods);
            references(doc, "pose", poses);
        }
    }

    private static void references(Object node, String key, java.util.Set<Object> known) {
        if (node instanceof java.util.Map<?, ?> map) {
            if (map.get(key) instanceof String name && !known.contains(name)) throw new AssertionError(key + " không có: " + name);
            map.values().forEach(v -> references(v, key, known));
        } else if (node instanceof List<?> list) list.forEach(v -> references(v, key, known));
    }

    static void trouserLegsAreApart() throws Exception {
        Watch w = new Watch();
        for (Garment g : w.engine.hero().actor().character().garments()) {
            if (g.material() != Garment.Material.TROUSERS) continue;
            float[] p = g.mesh().positions;
            int[] t = g.mesh().indices;
            for (int i = 0; i < t.length; i += 3) for (int k = 0; k < 3; k++) {
                int a = t[i + k] * 3, b = t[i + (k + 1) % 3] * 3;
                if (p[a] * p[b] < 0 && p[a + 1] < 60) throw new AssertionError("vải nối hai ống ở độ cao " + p[a + 1]);
            }
        }
    }

    private static void near(double expected, double actual, double tolerance, String what) {
        if (Math.abs(expected - actual) > tolerance) throw new AssertionError(what + ": cần " + expected + ", được " + actual);
    }
}

package dev.paperstage;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.Actor;
import dev.paperstage.actor.behavior.BehaviorTests;
import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.command.CommandRegistry;
import dev.paperstage.command.CommandResult;
import dev.paperstage.engine.Engine;
import dev.paperstage.geometry.OutlineTracer;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.geometry.ShapeFactory;
import dev.paperstage.geometry.Triangulator;
import dev.paperstage.math.Aabb;
import dev.paperstage.math.Ray;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.paint.Brush;
import dev.paperstage.paint.Bitmap;
import dev.paperstage.paint.DistanceField;
import dev.paperstage.paint.FloodFill;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.render.SkylinePacker;
import dev.paperstage.spatial.Bvh;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.ProjectStore;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Kiểm thử không cần thư viện ngoài; chạy bằng test.cmd. */
public final class EngineTests {
    private interface Test { void run() throws Exception; }

    private static int failures;
    /** Chạy từng phần song song: tham số i/n chỉ chạy các bài có số thứ tự chia n dư i. */
    private static int order, part, parts = 1;

    public static void main(String[] args) {
        if (args.length > 0) {
            part = Integer.parseInt(args[0].split("/")[0]);
            parts = Integer.parseInt(args[0].split("/")[1]);
        }
        check("cắt tam giác giữ nguyên diện tích", EngineTests::triangulationKeepsArea);
        check("BVH cho kết quả giống duyệt từng vật", EngineTests::bvhMatchesBruteForce);
        check("dò viền ra đúng hình chữ L", EngineTests::tracerFindsOutline);
        check("trường khoảng cách đúng như tính trực tiếp", EngineTests::distanceFieldIsExact);
        check("xếp texture không chồng nhau", EngineTests::packerNeverOverlaps);
        check("đổ màu dừng ở đường biên", EngineTests::floodFillStopsAtWall);
        check("JSON đọc lại đúng chữ tiếng Việt", EngineTests::jsonRoundTrip);
        check("nhân vật leo được cầu thang", EngineTests::heroClimbsStairs);
        check("tường chặn nhân vật kể cả khi chạy", EngineTests::wallBlocksHero);
        check("nhảy lên được thùng rồi rơi xuống", EngineTests::heroJumpsOnCrate);
        check("dán mép đúng vị trí và hướng", EngineTests::attachFoldsAtEdge);
        check("hoàn tác khôi phục màu", EngineTests::undoRestoresPixels);
        check("hoàn tác dời vật, tờ giấy, lớp màu và chuyển động", EngineTests::undoRestoresStructure);
        check("một lần kéo, một kịch bản hay một nét cọ là một bước", EngineTests::undoGroupsSteps);
        check("lưu sau khi hoàn tác không để lại file thừa", EngineTests::saveAfterUndo);
        check("lưu rồi mở lại giữ nguyên dữ liệu", EngineTests::saveAndLoad);
        check("tờ giấy phồng, cuộn ống, chạy theo đường cong đúng hình", EngineTests::sheetsTakeShape);
        check("lệnh sai báo lỗi, không làm hỏng engine", EngineTests::badCommandsFail);
        check("ghép hành động với biểu cảm đúng luật", BehaviorTests::combining);
        check("biểu cảm kế thừa nhau, đè được từng cơ từng bên", BehaviorTests::inheritingFaces);
        check("khung hình biểu cảm nối mượt và lặp kín", BehaviorTests::movingFaces);
        check("nhóm biểu cảm theo bối cảnh", BehaviorTests::faceGroups);
        check("chỉnh cơ mặt bằng lệnh: ghi biểu cảm, đặt khung hình, đặt vào cắt cảnh", EngineTests::riggingFaces);
        check("bối cảnh và bước chân đổi cách làm", BehaviorTests::situations);
        check("sự kiện chạy hết rồi trở lại bình thường", BehaviorTests::events);
        check("đồ thị tương thích cho đáp án như vét cạn", BehaviorTests::graphMatchesBruteForce);
        check("diễn viên đi, làm việc và nói qua lệnh", EngineTests::actorWalksAndTalks);
        check("sửa dữ liệu diễn viên bằng lệnh, sai thì không đổi, hoàn tác và lưu được", EngineTests::actorDataIsEditable);
        check("đứng yên vẫn dồn trọng tâm, chân không rời đất và chỉnh được bằng lệnh", EngineTests::idleBodyStaysAlive);
        check("cắt cảnh: tua ra đúng như phát, không giật, khớp trong giới hạn, giữ thăng bằng", EngineTests::cutsceneIsSmoothAndRepeatable);
        check("hai người cùng diễn: đi cạnh nhau, tua lặp đúng, thoát cảnh thì người đi cùng về", EngineTests::twoActorsWalkAndTalk);
        check("nhân vật mới tạo từ lệnh đóng vai được", EngineTests::newCharacterPlays);
        check("nhân vật kế thừa ma-nơ-canh: chỉ lưu chỗ khác, gốc đổi thì đổi theo", EngineTests::inheritance);
        check("đầu, cổ, vai liền khối: đầu theo xương đầu, vai theo khớp, mặc áo thì nằm trong áo", EngineTests::upperBody);
        check("trộn nữ sang nam, tự nắn theo mẫu, mượn đầu và quần áo", EngineTests::castFromMannequin);
        check("mọi nhân vật chung một gốc: lưới sọ, cơ mặt, thông số đầu lấy từ ma-nơ-canh", EngineTests::oneRoot);
        check("thanh nắn dáng đổi số đo và mốc mặt, sai thì từ chối", EngineTests::shaping);
        check("ghim nút khung xương: tới đúng chỗ, ghi thành dáng, thả ra được", EngineTests::poseHandles);
        check("nạp lưới đầu OBJ và chặn file sai", EngineTests::headsImport);
        check("trong phòng: tay không lún vào quần, cổ tay không bẻ quặp", RoomTests::handsStayOutOfTrousers);
        check("về phòng mặc đồ ở nhà, ra phố mặc đồ thường", RoomTests::outfitFollowsMap);
        check("nằm lướt điện thoại: rút máy từ túi, màn hình hướng về mắt", RoomTests::phoneFacesHisEyes);
        check("mỗi cử chỉ trong phòng có nét mặt và dáng có thật", RoomTests::roomMoodsExist);
        check("hai ống quần jean không dính nhau", RoomTests::trouserLegsAreApart);
        check("ngồi ghế: tay kéo ghế ra, ghế về chỗ cũ, không khớp nào giật", RoomTests::chairIsMovedByHand);
        check("lên xuống giường phải qua mép giường", RoomTests::bedIsEnteredFromItsEdge);
        check("bàn tay mọc liền từ cẳng tay", RoomTests::handGrowsOutOfTheForearm);
        check("cầm ly cà phê ra cửa sổ ngắm, uống không đổ", RoomTests::coffeeGoesToTheWindow);
        check("cầm đồ, bật đèn bằng tay thật", RoomTests::handsReallyTouchThings);
        check("mắt bám đúng người đối diện dù đầu quay đi, khách của cắt cảnh không ở lại dự án", EngineTests::eyesFollowTheOther);
        check("để yên một ngày đêm: tự ngủ, dậy, làm việc, không kẹt", RoomTests::aWholeDayOnHisOwn);
        check("người chơi ra lệnh thì nhân vật nhường", RoomTests::playerComesFirst);
        check("mở trò chơi: ngồi vào máy, cầm chuột, phản ứng khi thua", RoomTests::sitsDownToPlay);
        check("chơi giỏi và chơi dở cho hai phòng chat khác nhau", StreamTests::playingWellChangesTheChat);
        check("một buổi stream trọn vẹn: cấm đúng, cấm nhầm, tổng kết", StreamTests::aWholeShow);
        check("lệnh lên sóng: ngồi vào máy, Khải nói, tắt sóng", RoomTests::goesLive);
        check("từ giường xuống nhà mở cửa chính rồi quay lên", RoomTests::walksThroughTheHouse);
        check("đặt cơm, pha cà phê, tắm, xem tivi", RoomTests::livesWithChores);
        check("nhiều ngày: truyện, tiền nhà, lưu và mở lại", RoomTests::livesAcrossDays);
        check("đang ngồi mà vào cắt cảnh thì phòng nhả nhân vật", RoomTests::cutsceneTakesOver);
        check("đêm nhậu nhập vai rồi mở mạch điều tra", RoomTests::nightOutLeadsToTheCase);
        check("màn kết: cửa kho, dao, nghĩa trang rồi hết", RoomTests::endsAtTheGrave);
        check("đường quen, gõ gợi ý, món quen, sương mù", RoomTests::habitsAndFog);
        check("chỗ chọn có giờ, câu bị tráo, sức ép, hơi thở", RoomTests::pressureSpeaksForHim);
        check("chơi lại từ tầng trệt thì phòng ngủ vẫn đủ đồ", RoomTests::restartFromDownstairs);
        check("vật nào trong nhà được nhắc tới cũng có trên map", RoomTests::houseIsComplete);
        check("hỏi bằng lời mình và bám theo người ta", RoomTests::freeQuestionsAndTailing);
        check("dắt đường suốt phố, xe cộ nhường người", RoomTests::longWayThroughTraffic);
        check("người trên phố lại gần thì thành người thật", RoomTests::paperPeopleTurnRealUpClose);
        check("người ngoài phố ai cũng dựng được", RoomTests::everyoneCanBeSeated);
        check("bấm nói chuyện thì ai cũng mở lời", RoomTests::everyoneAnswersWhenSpokenTo);
        check("dáng của bối cảnh trước không dính qua bối cảnh sau", RoomTests::posesStayInTheirScene);
        check("một người không đứng hai nơi", RoomTests::nobodyStandsInTwoPlaces);
        check("từ trên phòng đi xuống bếp được, không ai chặn cầu thang", RoomTests::nobodyBlocksTheStairs);
        check("cử chỉ dựng một lần, ai cũng làm được", RoomTests::gesturesAreShared);
        check("JSON nhiều dòng trong kịch bản và nguyên văn trong lệnh", EngineTests::scriptsKeepJson);
        System.out.println(failures == 0 ? "TẤT CẢ ĐẠT" : failures + " KIỂM THỬ LỖI");
        System.exit(failures == 0 ? 0 : 1);
    }

    private static void triangulationKeepsArea() {
        for (String shape : List.of("rect", "gable", "arch", "cloth", "cloud", "hill", "circle")) {
            for (int seed = 0; seed < 20; seed++) {
                Polygon2 p = ShapeFactory.tear(ShapeFactory.create(shape, 3, 2, seed), 0.03, seed);
                int[] t = Triangulator.triangulate(p);
                double area = 0;
                for (int i = 0; i < t.length; i += 3) {
                    area += Math.abs(p.get(t[i + 1]).sub(p.get(t[i])).cross(p.get(t[i + 2]).sub(p.get(t[i])))) / 2;
                }
                near(Polygon2.signedArea(p.points()), area, 1e-6, shape + " seed " + seed);
            }
        }
    }

    private static void bvhMatchesBruteForce() {
        Random random = new Random(4);
        List<Aabb> boxes = new ArrayList<>();
        for (int i = 0; i < 2000; i++) boxes.add(Aabb.EMPTY.include(point(random, 50)).grow(random.nextDouble()));
        Bvh<Aabb> tree = new Bvh<>(boxes, b -> b);
        for (int i = 0; i < 200; i++) {
            Aabb area = Aabb.EMPTY.include(point(random, 50)).grow(4);
            Set<Aabb> found = new HashSet<>();
            tree.query(area, found::add);
            equal(boxes.stream().filter(area::overlaps).collect(java.util.stream.Collectors.toSet()), found, "query");
            Ray ray = new Ray(point(random, 50), point(random, 1).normalized());
            Set<Aabb> hit = new HashSet<>();
            tree.raycast(ray, 60, hit::add);
            equal(boxes.stream().filter(b -> b.hitBy(ray, 60)).collect(java.util.stream.Collectors.toSet()), hit, "raycast");
        }
    }

    private static void tracerFindsOutline() {
        boolean[] f = new boolean[100];
        for (int y = 2; y < 8; y++) for (int x = 2; x < 8; x++) f[y * 10 + x] = x < 5 || y > 4;
        List<Vec2> loop = OutlineTracer.trace(f, 10, 10);
        equal(6, loop.size(), "số đỉnh");
        near(27, Math.abs(Polygon2.signedArea(loop)), 1e-9, "diện tích");
    }

    private static void distanceFieldIsExact() {
        Random random = new Random(2);
        int size = 30;
        boolean[] in = new boolean[size * size];
        for (int i = 0; i < in.length; i++) in[i] = random.nextInt(12) > 0;
        float[] field = DistanceField.inside(in, size, size);
        for (int i = 0; i < in.length; i++) {
            double best = 1e9;
            for (int y = -1; y <= size; y++) {
                for (int x = -1; x <= size; x++) {
                    boolean inside = x >= 0 && y >= 0 && x < size && y < size && in[y * size + x];
                    if (!inside) best = Math.min(best, Math.hypot(x - i % size, y - i / size));
                }
            }
            near(best, field[i], 1e-4, "pixel " + i);
        }
    }

    private static void packerNeverOverlaps() {
        Random random = new Random(9);
        SkylinePacker packer = new SkylinePacker(512);
        boolean[] used = new boolean[512 * 512];
        int placed = 0;
        for (int i = 0; i < 300; i++) {
            int w = 5 + random.nextInt(60);
            int h = 5 + random.nextInt(60);
            int[] at = packer.insert(w, h);
            if (at == null) continue;
            placed++;
            for (int y = at[1]; y < at[1] + h; y++) {
                for (int x = at[0]; x < at[0] + w; x++) {
                    if (used[y * 512 + x]) throw new AssertionError("chồng nhau ở " + x + "," + y);
                    used[y * 512 + x] = true;
                }
            }
        }
        if (placed < 120) throw new AssertionError("chỉ xếp được " + placed);
    }

    private static void floodFillStopsAtWall() {
        Bitmap b = new Bitmap(20, 20);
        for (int y = 0; y < 20; y++) b.pixels[y * 20 + 10] = 0xff000000;
        float[] mask = FloodFill.region(b, 2, 2, 10).values();
        int count = 0;
        for (float v : mask) if (v > 0) count++;
        equal(200, count, "số pixel");
    }

    private static void jsonRoundTrip() {
        Object value = Json.object("tên", "Cầu \"thang\"\n", "số", -1.25, "dãy", List.of(1.0, true));
        equal(value, Json.parse(Json.write(value)), "json");
    }

    private static void heroClimbsStairs() throws Exception {
        Session s = new Session();
        s.run("model.new stairs");
        for (int i = 0; i < 6; i++) {
            s.run("sheet.add r" + i + " size=2x0.3 at=" + i * 0.4 + ",0," + i * 0.3 + " solid=1 jitter=0");
            s.run("sheet.add t" + i + " face=top size=2x0.4 at=" + i * 0.4 + ",0," + (i + 1) * 0.3 + " solid=1 jitter=0");
        }
        s.run("map.place stairs at=1,0,0");
        s.run("hero.walk dir=1,0 time=1.25");
        Vec3 p = s.engine.hero().body().position();
        near(1.8, p.z(), 1e-6, "độ cao ở bậc trên cùng, x = " + p.x());
        s.run("hero.walk dir=1,0 time=1.5");
        near(0, s.engine.hero().body().position().z(), 1e-6, "rơi xuống đất sau cầu thang");
    }

    private static void wallBlocksHero() throws Exception {
        Session s = new Session();
        s.run("model.new wall");
        s.run("sheet.add w size=6x3 solid=1 jitter=0");
        s.run("map.place wall at=2,0,0");
        s.run("map.place wall at=-2,0,0 yaw=30");
        s.run("hero.walk dir=1,0 time=3 run=1");
        near(2 - 0.24, s.engine.hero().body().position().x(), 0.01, "dừng sát tường");
        s.run("hero.walk dir=-1,0 time=1.2 run=1");
        Vec3 p = s.engine.hero().body().position();
        double side = (p.x() + 2) * Math.cos(Math.PI / 6) + p.y() * Math.sin(Math.PI / 6);
        near(0.24, side, 0.01, "trượt dọc tường nghiêng, vẫn ở đúng phía");
    }

    private static void heroJumpsOnCrate() throws Exception {
        Session s = new Session();
        s.run("model.new box");
        s.run("sheet.add f size=1x0.8 solid=1 jitter=0");
        s.run("sheet.add t face=top size=1x2 at=0,0,0.8 solid=1 jitter=0");
        s.run("map.place box at=1,0,0");
        s.run("hero.walk dir=1,0 time=1");
        near(0, s.engine.hero().body().position().z(), 1e-6, "chưa nhảy thì bị thùng chặn");
        s.run("hero.walk dir=1,0 time=0.75 jump=1");
        near(0.8, s.engine.hero().body().position().z(), 1e-6, "đứng trên thùng");
        s.run("hero.walk dir=1,0 time=1");
        near(0, s.engine.hero().body().position().z(), 1e-6, "xuống đất");
    }

    private static void attachFoldsAtEdge() throws Exception {
        Session s = new Session();
        s.run("model.new box");
        s.run("sheet.add f size=2x1 jitter=0");
        s.run("sheet.attach lid base=f edge=top angle=-90 len=0.5 jitter=0");
        s.run("sheet.attach side base=f edge=right angle=-90 len=0.5 color=#aa8844 to=#221100 jitter=0");
        PaperSheet lid = s.engine.workspace().library().get("box").sheet("lid");
        same(new Vec3(0.5, 0, 1), lid.frame().point(0, 0.5, 0), "mép sau của nắp");
        PaperSheet side = s.engine.workspace().library().get("box").sheet("side");
        same(new Vec3(0.5, 1, 0.5), side.frame().point(0, 0.5, 0), "mép sau của má phải");
        s.run("sheet.set side by=0.07,0.05,0");
        s.run("sheet.snap side radius=0.2");
        same(new Vec3(0, 1, 0.5), side.position(), "hút lại vào mép");
    }

    private static void undoRestoresPixels() throws Exception {
        Session s = new Session();
        s.run("model.new a");
        s.run("sheet.add p size=1x1 color=#336699 jitter=0");
        s.run("paint.ellipse 0,0.5 0.5x0.5 color=#ff0000");
        equal("#ff0000", s.run("paint.pick 0,0.5"), "sau khi tô");
        s.run("undo");
        equal("#336699", s.run("paint.pick 0,0.5"), "sau khi hoàn tác");
        s.run("redo");
        equal("#ff0000", s.run("paint.pick 0,0.5"), "sau khi làm lại");
    }

    private static void undoRestoresStructure() throws Exception {
        Session s = new Session();
        s.run("model.new a");
        s.run("sheet.add p size=2x1 color=#336699 jitter=0");
        s.run("anim.new sway length=2");
        s.run("anim.key sway p roll 0:0 2:0");
        s.run("map.new m");
        s.run("map.place a at=1,2,0");
        List<String> states = new ArrayList<>();
        List<String> edits = List.of("map.move a_1 by=3,0,0", "map.remove a_1", "map.theme moon", "sheet.set p at=1,1,1 yaw=45",
                "sheet.attach q base=p edge=top len=1", "paint.ellipse 0,0 1x0.5 color=#ff0000 on=them",
                "layer.set them opacity=0.5", "layer.delete them", "sheet.cut p", "sheet.delete p",
                "anim.key sway q roll 1:30", "model.delete a");
        for (String edit : edits) {
            states.add(snapshot(s));
            s.run(edit);
        }
        String end = snapshot(s);
        for (int i = edits.size() - 1; i >= 0; i--) {
            s.run("undo");
            equal(states.get(i), snapshot(s), "hoàn tác " + edits.get(i));
        }
        for (int i = 0; i < edits.size(); i++) s.run("redo");
        equal(end, snapshot(s), "làm lại hết");
    }

    /** Mọi thứ người dùng thấy được, gồm cả pixel. */
    private static String snapshot(Session s) {
        StringBuilder out = new StringBuilder(s.run("map.items") + s.engine.workspace().map().theme());
        for (var model : s.engine.workspace().library().all()) {
            out.append('\n').append(model.id());
            for (PaperSheet sheet : model.sheets()) {
                out.append(sheet.name()).append(sheet.position()).append(sheet.rotation()).append(sheet.outline().points());
                for (var layer : sheet.paint().layers()) {
                    out.append(layer.name()).append(layer.opacity()).append(java.util.Arrays.hashCode(layer.bitmap().pixels));
                }
            }
            for (var clip : model.clips().values()) {
                for (var track : clip.tracks()) out.append(track.sheet()).append(track.keys());
            }
        }
        return out.toString();
    }

    private static void sheetsTakeShape() throws Exception {
        Session s = new Session();
        s.run("model.new hinh");
        s.run("sheet.add goi face=top size=0.6x0.4 puff=0.15 jitter=0");
        s.run("sheet.add thung size=0.6x0.3 bend=360 jitter=0");
        s.run("sheet.add ong path=\"0,0,0 0,0,1\" radius=0.05 jitter=0");
        PaperSheet pillow = s.engine.workspace().selectedModel().sheet("goi");
        near(0.15, shaped(pillow, 0, 0.2).z(), 1e-6, "giữa gối phồng hết cỡ");
        near(0, shaped(pillow, 0.3, 0.2).z(), 1e-6, "mép gối nằm sát mặt phẳng");
        PaperSheet bin = s.engine.workspace().selectedModel().sheet("thung");
        near(0, shaped(bin, -0.3, 0.1).distance(shaped(bin, 0.3, 0.1)), 1e-9, "hai mép thùng khép kín");
        PaperSheet pipe = s.engine.workspace().selectedModel().sheet("ong");
        Vec3 side = shaped(pipe, 0.03, 0.5);
        near(0.05, Math.hypot(side.x(), side.y()), 1e-6, "thành ống cách trục đúng bán kính");
        s.run("sheet.set goi puff=0.02");
        s.run("undo");
        near(0.15, s.engine.workspace().library().get("hinh").sheet("goi").form().puff(), 1e-9, "hoàn tác hình khối");
        s.run("save");
        s.run("load");
        PaperSheet back = s.engine.workspace().library().get("hinh").sheet("ong");
        near(0, shaped(back, 0.03, 0.5).distance(side), 1e-4, "lưu rồi mở lại giữ nguyên đường cong");
    }

    /** Điểm (u, v) trên tờ giấy sau khi biến khối, theo trục của mô hình. */
    private static Vec3 shaped(PaperSheet sheet, double u, double v) {
        return sheet.frame().point(sheet.form().on(sheet.outline(), sheet.rotation()).at(u, v));
    }

    private static void undoGroupsSteps() throws Exception {
        Session s = new Session();
        s.run("model.new a");
        s.run("sheet.add p size=1x1 color=#336699 jitter=0");
        s.run("map.place a at=0,0,0");
        for (int i = 1; i <= 5; i++) s.commands.execute(s.engine, "map.move a_1 at=" + i + ",0,0", "keo1");
        s.run("status");
        s.run("use a/p");
        s.run("undo");
        equal("a_1  0.00,0.00,0.00  yaw 0  x1.00", s.run("map.items"), "cả lần kéo");

        s.engine.beginStroke(new Brush(Brush.Tip.ROUND, 20, 1, 1, 0xffff0000, false));
        s.engine.extendStroke(10, 36);
        s.engine.extendStroke(60, 36);
        s.engine.endStroke();
        s.run("undo");
        equal("#336699", s.run("paint.pick -0.1,0.5"), "cả nét cọ");

        Files.writeString(s.engine.root().resolve("k.paper"), "model.new b\nsheet.add q\nmap.place b");
        s.run("run k.paper");
        s.run("undo");
        equal("a (1 tờ)", s.run("model.list"), "cả kịch bản");
        equal("a_1  0.00,0.00,0.00  yaw 0  x1.00", s.run("map.items"), "vật do kịch bản đặt");
    }

    private static void saveAfterUndo() throws Exception {
        Session s = new Session();
        s.run("save");
        s.run("model.new a");
        s.run("sheet.add p");
        s.run("map.new m");
        s.run("save");
        s.run("undo");
        s.run("undo");
        s.run("undo");
        s.run("save");
        s.run("load");
        equal("", s.run("model.list"), "mô hình đã hoàn tác");
        equal("main", s.run("map.list"), "map đã hoàn tác");
        equal("Không còn gì để hoàn tác", s.run("undo"), "lịch sử sau khi mở lại");
    }

    private static void saveAndLoad() throws Exception {
        Session s = new Session();
        s.run("model.new a");
        s.run("sheet.add p size=1x1 color=#336699 jitter=0 at=1,2,3 yaw=20 solid=1");
        s.run("sheet.copy p q at=0,0,0");
        s.run("paint.rect -0.2,0.2 0.4x0.4 color=#00ff00 on=glow");
        s.run("anim.new sway length=2");
        s.run("anim.key sway q roll 0:0 1:15 2:0");
        s.run("map.new m");
        s.run("map.theme moon");
        s.run("map.place a at=4,5,0 clip=sway");
        String before = s.run("model.show a") + s.run("map.items");
        s.run("save");
        s.run("load");
        equal(before, s.run("model.show a") + s.run("map.items"), "mô tả");
        s.run("use a/p");
        equal("#00ff00", s.run("paint.pick 0,0.4"), "màu");
        equal("sway (2.0 giây, 1 kênh)", s.run("anim.list"), "chuyển động");
    }

    private static void badCommandsFail() throws Exception {
        Session s = new Session();
        for (String line : List.of("khong.co", "sheet.add x", "model.new ../hack", "run ../../x", "map.place ma",
                "hero.at at=1,2", "\"hở", "map.theme tim")) {
            if (s.commands.execute(s.engine, line).ok()) throw new AssertionError("phải báo lỗi: " + line);
        }
        s.engine.update();
    }

    private static void actorWalksAndTalks() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry commands = new CommandRegistry();
        Actor actor = engine.hero().actor();
        if (actor == null) throw new AssertionError("nữ chính phải được giao vai sẵn");
        for (int i = 0; i < 60; i++) engine.stepHero(new MoveInput(1, 0, false, false));
        near(actor.walkSpeed(), Math.hypot(engine.hero().body().velocity().x(), engine.hero().body().velocity().y()), 0.05, "tốc độ đi");
        equal(true, actor.performer().isDoing("DI"), "đang đi");
        for (int i = 0; i < 30; i++) engine.update();
        for (String line : List.of("act VAY_TAY", "act CUOI_TUOI", "situation DANGER on", "event CUU_NGUOI", "talk \"Xin chào\"", "actor.turn 180")) {
            CommandResult r = commands.execute(engine, line);
            if (!r.ok()) throw new AssertionError(line + " -> " + r.message());
        }
        for (int i = 0; i < 120; i++) engine.update();
        equal(false, actor.performer().isDoing("DI"), "đã đứng lại");
        equal("Xin chào", actor.line(), "câu thoại");
        if (actor.portrait() == null) throw new AssertionError("đang thoại phải có cận mặt");
        for (float v : actor.character().animator().dualQuaternions()) if (!Float.isFinite(v)) throw new AssertionError("tư thế hỏng");
        equal(true, commands.execute(engine, "talk.end").ok(), "đóng thoại");
        equal("", actor.line(), "hết thoại");
        equal(false, commands.execute(engine, "act KHONG_CO").ok(), "mã sai phải báo lỗi");
    }

    /** Engine có bản sao dữ liệu diễn viên trong thư mục tạm, sửa thoải mái không đụng dự án. */
    private static Engine actorEngine(Path temp) throws Exception {
        for (String folder : List.of("data/behavior", "data/characters", "data/style", "data/cutscene", "data/heads")) {
            Files.createDirectories(temp.resolve(folder));
            // game không còn cắt cảnh nào; vài cảnh mẫu nằm riêng cho kiểm thử
            Path from = folder.equals("data/cutscene") ? Path.of("src/test/resources/cutscene") : Path.of(folder);
            try (var files = Files.list(from)) {
                for (Path file : files.toList()) Files.copy(file, temp.resolve(folder).resolve(file.getFileName()));
            }
        }
        Engine engine = new Engine(temp, new ProjectStore(temp.resolve("data")));
        engine.load();
        engine.refresh();
        return engine;
    }

    private static String run(CommandRegistry commands, Engine engine, String line, boolean ok) {
        CommandResult r = commands.execute(engine, line);
        engine.refresh();
        if (r.ok() != ok) throw new AssertionError(line + " -> " + r.message());
        return r.message();
    }

    private static void actorDataIsEditable() throws Exception {
        Path temp = Files.createTempDirectory("paperstage");
        Engine engine = actorEngine(temp);
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "data.copy actions VAY_TAY VAY_HAI_LAN", true);
        run(c, engine, "data.set actions VAY_HAI_LAN.name \"Vẫy hai lần\"", true);
        run(c, engine, "act VAY_HAI_LAN", true);
        equal(true, engine.hero().actor().performer().isDoing("VAY_HAI_LAN"), "hành động mới dùng được ngay");
        run(c, engine, "data.set poses \"Thư thả\".handRight \"HIP\"", true);
        String before = run(c, engine, "data.get actions VAY_TAY", true);
        run(c, engine, "data.set actions VAY_TAY.ways {\"sai\": 1}", false);
        equal(before, run(c, engine, "data.get actions VAY_TAY", true), "dữ liệu sai không được giữ");
        run(c, engine, "data.set nurse wear.hem abc", false);
        int casts = engine.castNumber(0);
        run(c, engine, "data.set nurse wear.hem 100", true);
        equal(true, engine.castNumber(0) > casts, "đổi trang phục thì dựng lại lưới");
        run(c, engine, "undo", true);
        equal(true, run(c, engine, "data.get nurse wear.hem", true).equals("103.7"), "hoàn tác dữ liệu");
        run(c, engine, "save", true);
        Engine again = new Engine(temp, new ProjectStore(temp.resolve("data")));
        again.load();
        equal("\"Vẫy hai lần\"", run(c, again, "data.get actions VAY_HAI_LAN.name", true), "lưu rồi mở lại còn nguyên");
    }

    private static void idleBodyStaysAlive() throws Exception {
        Path temp = Files.createTempDirectory("paperstage");
        Engine engine = actorEngine(temp);
        CommandRegistry c = new CommandRegistry();
        double lively = hipTravel(engine);
        if (lively < 4) throw new AssertionError("hông phải đổi bên khi đứng lâu, mới đi được " + lively + " cm");
        for (String key : List.of("hipShift", "hipTilt", "drift")) run(c, engine, "data.set style/motion " + key + " 0", true);
        double still = hipTravel(engine);
        if (still > lively / 2) throw new AssertionError("tắt bằng lệnh mà hông vẫn đi " + still + " cm");
    }

    /** Hông đi qua lại bao xa trong nửa phút đứng yên; mỗi nhịp bàn chân phải còn ở trên mặt đất. */
    private static double hipTravel(Engine engine) {
        var body = engine.hero().actor().character().animator();
        double low = Double.MAX_VALUE, high = -Double.MAX_VALUE;
        for (int i = 0; i < 1800; i++) {
            engine.update();
            if (i < 120) continue;
            double x = body.position(Bones.HIPS).x();
            low = Math.min(low, x);
            high = Math.max(high, x);
            for (int foot : new int[]{Bones.FOOT, Bones.FOOT + Bones.SIDE}) {
                double y = body.position(foot).y();
                if (!(y > 6 && y < 14)) throw new AssertionError("cổ chân rời đất: " + y);
            }
        }
        return high - low;
    }

    private static void twoActorsWalkAndTalk() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "cut.play di_dao", true);
        equal(true, engine.hero(1).actor() != null, "cắt cảnh gọi được người đi cùng");
        Vec3 lead = engine.hero(0).body().position(), other = engine.hero(1).body().position();
        run(c, engine, "cut.seek 9.5", true);
        Vec3 leadNow = engine.hero(0).body().position(), otherNow = engine.hero(1).body().position();
        equal(true, leadNow.sub(lead).length() > 3 && otherNow.sub(other).length() > 3, "cả hai cùng đi");
        equal(true, leadNow.sub(otherNow).length() < 1.6, "đi cạnh nhau, không bỏ nhau");
        equal(false, engine.hero(1).actor().caption().isEmpty(), "người đi cùng vừa đi vừa nói");
        run(c, engine, "cut.seek 20", true);
        run(c, engine, "cut.seek 9.5", true);
        equal(true, engine.hero(1).body().position().sub(otherNow).length() < 1e-6, "tua lại ra đúng chỗ cũ");
        run(c, engine, "cut.stop", true);
        equal(true, engine.hero(1).actor() == null, "thoát cảnh thì người đi cùng về");
    }

    private static double jaw(Engine engine) { return engine.hero(0).actor().performer().look().face().get(dev.paperstage.actor.face.FaceChannel.JAW, 0); }

    private static void riggingFaces() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "face.base MIM_CUOI", true);
        run(c, engine, "face.set ham=0.4 mo=1,0", true);
        run(c, engine, "face.save THU_1 name=\"Thử một\"", true);
        String own = run(c, engine, "data.get behavior/expressions THU_1", true);
        equal(true, own.contains("MIM_CUOI") && own.contains("ham") && !own.contains("facs"), "biểu cảm mới chỉ ghi chỗ khác gốc: " + own);
        equal(0.4, jaw(engine), "ghi xong gương mặt giữ nguyên");
        run(c, engine, "face.base THU_1 amount=0.5", true);
        run(c, engine, "face.save THU_1", true);
        equal(0.2, jaw(engine), "ghi đè với mức chung một nửa");
        run(c, engine, "face.set ham=0.4", true);
        run(c, engine, "face.save THU_1", true);
        run(c, engine, "face.key CHUOI t=0", true);
        run(c, engine, "face.base KHOC", true);
        run(c, engine, "face.key CHUOI t=1 ease=inout", true);
        run(c, engine, "face.key CHUOI t=2 face=MIM_CUOI amount=0.8", true);
        run(c, engine, "face.key CHUOI t=2 face=CHUOI", false);
        run(c, engine, "face.loop CHUOI 2.5", true);
        run(c, engine, "face.base CHUOI at=0", true);
        equal(0.4, jaw(engine), "khung hình đầu đúng như lúc đặt");
        run(c, engine, "face.delete THU_1", false);
        run(c, engine, "face.save THU_2", false);
        run(c, engine, "face.set ham=x", false);
        run(c, engine, "cut.new canh_thu seconds=3", true);
        run(c, engine, "cut.play canh_thu", true);
        run(c, engine, "cut.face THU_1 t=0.5", true);
        run(c, engine, "cut.face BINH_THUONG t=1.5 ease=inout", true);
        run(c, engine, "cut.face off t=2.5", true);
        run(c, engine, "cut.seek 1", true);
        double middle = jaw(engine);
        equal(true, middle > 0.05 && middle < 0.35, "giữa hai khóa thì nét mặt ở giữa: " + middle);
        run(c, engine, "cut.unface t=0.5", true);
        run(c, engine, "cut.stop", true);
        run(c, engine, "undo", true);
    }

    private static void cutsceneIsSmoothAndRepeatable() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "cut.play kiem_tra", true);
        var animator = engine.hero().actor().character().animator();
        Vec3[] before = null;
        double fastest = 0, leastHip = 200;
        String worst = "";
        for (int i = 1; i <= 1800; i++) {
            engine.update();
            animator = engine.hero().actor().character().animator();
            Vec3[] now = new Vec3[Bones.COUNT];
            for (int b = 0; b < Bones.COUNT; b++) {
                now[b] = animator.position(b);
                if (!Double.isFinite(now[b].length())) throw new AssertionError("tư thế hỏng ở nhịp " + i);
                if (before != null && now[b].sub(before[b]).length() > fastest) {
                    fastest = now[b].sub(before[b]).length();
                    worst = "xương " + b + " giây " + i / 60.0;
                }
            }
            for (int[] joint : new int[][]{{Bones.NECK, Bones.CHEST}, {Bones.HEAD, Bones.NECK}, {Bones.CHEST, Bones.SPINE}}) {
                var rel = animator.rotation(joint[1]).inverse().mul(animator.rotation(joint[0]));
                double angle = Math.toDegrees(2 * Math.acos(Math.min(1, Math.abs(rel.w()))));
                if (angle > 46) throw new AssertionError("khớp " + joint[0] + " gập " + angle);
            }
            leastHip = Math.min(leastHip, now[Bones.HIPS].y());
            before = now;
        }
        // 1 nhịp là 1/60 giây: hơn 8 cm mỗi nhịp là giật.
        if (fastest > 8) throw new AssertionError("chuyển động giật " + fastest + " cm một nhịp, " + worst);
        if (leastHip > 70) throw new AssertionError("phải ngồi được, hông thấp nhất " + leastHip);

        run(c, engine, "cut.seek 10", true);
        Vec3 head = engine.hero().actor().character().animator().position(Bones.HEAD);
        Vec3 hand = engine.hero().actor().character().animator().position(Bones.HAND);
        run(c, engine, "cut.seek 24", true);
        run(c, engine, "cut.seek 10", true);
        same(head, engine.hero().actor().character().animator().position(Bones.HEAD), "tua lại đầu phải đúng chỗ cũ");
        same(hand, engine.hero().actor().character().animator().position(Bones.HAND), "tua lại tay phải đúng chỗ cũ");
        run(c, engine, "cut.stop", true);
        run(c, engine, "actor.look 120,150,60", true);
        for (int i = 0; i < 90; i++) engine.update();
        Vec3 face = engine.hero().actor().character().animator().rotation(Bones.HEAD).rotate(new Vec3(0, 0, 1));
        if (face.x() < 0.5) throw new AssertionError("đầu phải quay sang bên được nhìn, x=" + face.x());
        run(c, engine, "data.set cutscene/kiem_tra tracks.turn [{\"t\":0,\"v\":[1,2]}]", false);
    }

    private static void eyesFollowTheOther() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        double[] seen = new double[2];
        run(c, engine, "data.set cutscene/di_dao partner.at [0,-1]", true);
        run(c, engine, "data.set cutscene/di_dao partner.tracks.move [{\"t\":0,\"v\":[0,0]}]", true);
        for (int turn = 0; turn < 2; turn++) {
            // cùng một cảnh, chỉ khác đầu lệch sang hai phía: con ngươi phải bù ngược lại
            run(c, engine, "data.set cutscene/di_dao tracks.watch [{\"t\":0,\"v\":1}]", true);
            run(c, engine, "data.set cutscene/di_dao tracks.bone:HEAD [{\"t\":0,\"v\":[0," + (turn == 0 ? 12 : -12) + ",0]}]", true);
            run(c, engine, "data.set cutscene/di_dao tracks.move [{\"t\":0,\"v\":[0,0]}]", true);
            run(c, engine, "data.set cutscene/di_dao tracks.turn [{\"t\":0,\"v\":-90}]", true);
            run(c, engine, "cut.play di_dao", true);
            run(c, engine, "cut.seek 2", true);
            var me = engine.hero(0);
            var other = engine.hero(1);
            double[] aim = me.actor().character().animator().gazeAt(me.toBody(other.fromBody(other.actor().eyes())));
            seen[turn] = aim[0];
            double got = me.actor().face().act().get(FaceChannel.GAZE_X, 0);
            if (Math.abs(got - aim[0]) > 0.15) throw new AssertionError("mắt lệch người đối diện: " + got + " thay vì " + aim[0]);
            equal("", engine.workspace().partner(), "đang diễn cũng không ghi khách vào dự án");
            run(c, engine, "cut.stop", true);
            equal(true, engine.hero(1).actor() == null, "hết cảnh thì khách phải về");
        }
        if (Math.abs(seen[0] - seen[1]) < 0.2) throw new AssertionError("đầu quay hai phía mà mắt không bù: " + seen[0] + " và " + seen[1]);
    }

    private static void newCharacterPlays() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "character.new y_ta_2 from=nurse name=\"Y tá hai\"", true);
        run(c, engine, "hero.character y_ta_2", true);
        equal("Y tá hai", engine.hero().actor().sheet().name(), "đổi vai");
        run(c, engine, "data.delete y_ta_2 wear.skirt", true);
        run(c, engine, "character.delete y_ta_2", false);
        run(c, engine, "hero.character none", true);
        run(c, engine, "character.delete y_ta_2", true);
        equal(true, engine.hero().actor() == null, "về con rối giấy");
    }

    private static void inheritance() throws Exception {
        Path temp = Files.createTempDirectory("paperstage");
        Engine engine = actorEngine(temp);
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "character.new con base=mannequin name=\"Con\"", true);
        run(c, engine, "hero.character con", true);
        run(c, engine, "data.set con body.torso.0.1 5.5", true);
        run(c, engine, "data.set con colors.skin \"#112233\"", true);
        equal(Set.of("base", "id", "name", "body", "colors"), engine.workspace().documents().own("con") instanceof java.util.Map<?, ?> own ? own.keySet() : Set.of(), "con chỉ lưu chỗ khác");
        int casts = engine.castNumber(0);
        run(c, engine, "data.set mannequin body.hand 0.9", true);
        equal("0.9", run(c, engine, "data.get con body.hand", true), "gốc đổi thì con đổi theo");
        equal(true, engine.castNumber(0) > casts, "gốc đổi thì con đang diễn được dựng lại");
        equal("5.5", run(c, engine, "data.get con body.torso.0.1", true), "chỗ con tự khai thì giữ");
        run(c, engine, "data.reset con colors", true);
        equal(run(c, engine, "data.get mannequin colors", true), run(c, engine, "data.get con colors", true), "lấy lại của gốc");
        run(c, engine, "data.delete con light", true);
        run(c, engine, "data.get con light", false);
        run(c, engine, "character.base mannequin con", false);
        run(c, engine, "character.delete mannequin", false);
        String nurse = Json.write(engine.workspace().documents().view("nurse").child("headMesh").map());
        run(c, engine, "character.base nurse mannequin", true);
        equal(nurse.length(), Json.write(engine.workspace().documents().view("nurse").child("headMesh").map()).length(), "gắn gốc không đổi hình nhân vật");
        run(c, engine, "save", true);
        Engine again = new Engine(temp, new ProjectStore(temp.resolve("data")));
        again.load();
        equal("0.9", run(c, again, "data.get con body.hand", true), "lưu rồi mở lại vẫn kế thừa");
    }

    private static void shaping() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "character.new con", true);
        run(c, engine, "hero.character con", true);
        run(c, engine, "shape.set con shoulders 1.2", true);
        run(c, engine, "shape.set mannequin jaw 1.1", true);
        dev.paperstage.storage.JsonView sheet = engine.hero().actor().sheet().data(), raw = engine.workspace().documents().view("con");
        near(raw.child("body").numbers("shoulder")[0] * 1.2, sheet.child("body").numbers("shoulder")[0], 1e-9, "vai rộng thêm 20%");
        near(jaw(raw) * 1.1, jaw(sheet), 1e-9, "hàm theo gốc");
        run(c, engine, "shape.set con shoulders 9", false);
        run(c, engine, "shape.set con khong_co 1", false);
        equal(true, run(c, engine, "shape.list con", true).contains("shoulders  1.2"), "liệt kê hệ số");
        run(c, engine, "undo", true);
        near(jaw(raw), jaw(engine.hero().actor().sheet().data()), 1e-9, "hoàn tác nắn");
    }

    private static void castFromMannequin() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        for (String[] pair : new String[][]{{"nu", "nurse", "0"}, {"nam", "detective", "1"}}) {
            String id = pair[0], model = pair[1];
            run(c, engine, "character.new " + id, true);
            run(c, engine, "shape.fit " + id + " " + model, true);
            var shape = engine.workspace().documents().view(id).child("shape");
            near(Double.parseDouble(pair[2]), shape.number("gender", 0), 0.1, "tự nắn nhận ra dáng của " + model);
            var mine = dev.paperstage.storage.JsonView.of(Json.parse(engine.shaped(id))).child("body");
            var goal = dev.paperstage.storage.JsonView.of(Json.parse(engine.shaped(model))).child("body");
            near(goal.numbers("shoulder")[0], mine.numbers("shoulder")[0], 0.3, "bề ngang vai");
            near(goal.numbers("bust")[2], mine.numbers("bust")[2], 0.5, "độ nhô khối ngực");
            run(c, engine, "character.borrow " + id + " " + model + " all", true);
            equal(shape.map(), engine.workspace().documents().view(id).child("shape").map(), "mượn đồ không đụng dáng người");
            equal(engine.workspace().documents().view(model).child("wear").map(), engine.workspace().documents().view(id).child("wear").map(), "mặc đúng đồ");
            run(c, engine, "hero.character " + id, true);
            for (var g : engine.hero().actor().character().garments()) {
                for (float v : g.mesh().positions) equal(true, Float.isFinite(v), "lưới không hỏng");
            }
        }
        run(c, engine, "shape.set nam gender 1.5", false);
        run(c, engine, "character.borrow nam nurse shoes", false);
        run(c, engine, "hero.character mannequin", true);
        double[] female = headAndShoulders(engine);
        run(c, engine, "shape.set mannequin gender 1", true);
        equal(true, headAndShoulders(engine)[1] > female[1] + 1, "dáng nam vai rộng hơn");
    }

    private static void oneRoot() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        var docs = engine.workspace().documents();
        var root = docs.view("mannequin");
        equal(false, root.child("face").child("muscles").map().isEmpty(), "gốc khai cơ mặt");
        for (String id : List.of("nurse", "detective")) {
            equal("mannequin", docs.view(id).text("base", ""), id + " kế thừa ma-nơ-canh");
            equal(root.child("face").child("muscles").map(), docs.view(id).child("face").child("muscles").map(), "cơ mặt chung của " + id);
            equal(root.child("headMesh").child("skull").text("model", "gốc"), docs.view(id).child("headMesh").child("skull").text("model", ""), "lưới sọ chung của " + id);
        }
        run(c, engine, "data.set mannequin face.moHam 0.9", true);
        run(c, engine, "data.set mannequin face.dien 0.5", true);
        near(0.5, docs.view("nurse").child("face").number("dien", 0), 1e-9, "sửa gốc thì nhân vật đổi theo");
        near(0.52, docs.view("nurse").child("face").number("moHam", 0), 1e-9, "chỗ nhân vật tự khai thì giữ");
    }

    private static void upperBody() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "hero.character mannequin", true);
        double[] base = headAndShoulders(engine);
        near(167, base[0], 2, "đỉnh sọ");
        near(9.2, base[2], 2.5, "đầu có bề sâu phía trước");
        run(c, engine, "shape.set mannequin shoulders 1.2", true);
        run(c, engine, "shape.set mannequin nose 1.5", true);
        double[] shaped = headAndShoulders(engine);
        near(base[0], shaped[0], 0.05, "nắn vai không đụng đỉnh sọ");
        equal(true, shaped[1] > base[1] + 1.5, "vai rộng ra");
        equal(true, shaped[2] > base[2] + 0.3, "mũi nhô ra");
        run(c, engine, "data.set mannequin body.upper.model khong_co.obj", false);
    }

    /** Đỉnh cao nhất, nửa bề ngang ở vai (cao 132–137) và điểm nhô trước nhất của đầu; soát luôn trọng số xương. */
    private static double[] headAndShoulders(Engine engine) {
        double top = 0, wide = 0, front = 0;
        for (var g : engine.hero().actor().character().garments()) {
            var m = g.mesh();
            for (int i = 0; i < m.vertices(); i++) {
                double x = m.positions[i * 3], y = m.positions[i * 3 + 1], z = m.positions[i * 3 + 2], sum = 0;
                for (int k = 0; k < 4; k++) sum += m.weights[i * 4 + k];
                near(1, sum, 1e-3, "tổng trọng số");
                top = Math.max(top, y);
                if (y > 132 && y < 137) wide = Math.max(wide, Math.abs(x));
                if (y > 148) front = Math.max(front, z);
            }
        }
        return new double[]{top, wide, front};
    }

    private static double jaw(dev.paperstage.storage.JsonView sheet) {
        return sheet.child("headMesh").child("skull").child("landmarks").child("góc hàm").numbers("to")[0];
    }

    private static void poseHandles() throws Exception {
        Engine engine = actorEngine(Files.createTempDirectory("paperstage"));
        CommandRegistry c = new CommandRegistry();
        run(c, engine, "hero.character nurse", true);
        for (int i = 0; i < 30; i++) engine.update();
        run(c, engine, "pose.set hand_r at=-30,125,25", true);
        run(c, engine, "pose.set chest at=0,120,8", true);
        for (int i = 0; i < 60; i++) engine.update();
        var hand = engine.hero().actor().joint(dev.paperstage.actor.body.Handle.HAND_R);
        near(-30, hand.x(), 4, "cổ tay x");
        near(125, hand.y(), 4, "cổ tay y");
        run(c, engine, "pose.save gio_tay", true);
        run(c, engine, "pose.clear all", true);
        for (int i = 0; i < 60; i++) engine.update();
        equal(true, engine.hero().actor().pose().pinned().isEmpty(), "đã thả");
        run(c, engine, "pose.use gio_tay", true);
        equal(2, engine.hero().actor().pose().pinned().size(), "dáng có 2 nút");
        run(c, engine, "pose.set tai at=0,0,0", false);
    }

    private static void headsImport() throws Exception {
        Session s = new Session();
        Files.writeString(s.engine.root().resolve("dau.obj"), "v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n");
        Files.writeString(s.engine.root().resolve("hong.obj"), "khong phai luoi");
        s.run("head.import dau.obj mau.obj");
        equal("mau.obj", s.run("head.list"), "danh sách lưới đầu");
        equal(false, s.commands.execute(s.engine, "head.import hong.obj hong.obj").ok(), "chặn file không phải OBJ");
        equal(false, s.commands.execute(s.engine, "head.import dau.obj ../ra_ngoai.obj").ok(), "chặn tên thoát thư mục");
    }

    private static void scriptsKeepJson() {
        var lines = dev.paperstage.command.Script.split(List.of("// chú thích", "", "data.write behavior/x {", "  \"a\": [1, 2]", "}", "save"));
        equal(2, lines.size(), "số lệnh");
        equal(3, lines.getFirst().number(), "dòng bắt đầu");
        equal("save", lines.get(1).text(), "lệnh sau khối JSON");
    }

    /** Một engine trống trong thư mục tạm. */
    private static final class Session {
        final Engine engine;
        final CommandRegistry commands = new CommandRegistry();

        Session() throws Exception {
            Path folder = Files.createTempDirectory("paperstage");
            engine = new Engine(folder, new ProjectStore(folder.resolve("data")));
            engine.load();
            engine.refresh();
        }

        String run(String line) {
            CommandResult r = commands.execute(engine, line);
            if (!r.ok()) throw new AssertionError(line + " -> " + r.message());
            return r.message();
        }
    }

    private static Vec3 point(Random r, double size) {
        return new Vec3((r.nextDouble() - 0.5) * size, (r.nextDouble() - 0.5) * size, (r.nextDouble() - 0.5) * size);
    }

    private static void near(double expected, double actual, double tolerance, String what) {
        if (Math.abs(expected - actual) > tolerance) throw new AssertionError(what + ": cần " + expected + ", được " + actual);
    }

    private static void same(Vec3 expected, Vec3 actual, String what) {
        if (expected.distance(actual) > 1e-6) throw new AssertionError(what + ": cần " + expected + ", được " + actual);
    }

    private static void equal(Object expected, Object actual, String what) {
        if (!expected.equals(actual)) throw new AssertionError(what + ": cần " + expected + ", được " + actual);
    }

    private static void check(String name, Test test) {
        if (order++ % parts != part) return;
        try {
            test.run();
            System.out.println("đạt  " + name);
        } catch (Throwable e) {
            failures++;
            System.out.println("LỖI  " + name + ": " + e);
        }
    }
}

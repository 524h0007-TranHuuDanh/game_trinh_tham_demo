package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FacePose;
import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.actor.pose.Posture;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Luật ghép hành động với biểu cảm. Nằm cùng gói để so đồ thị tương thích với vét cạn. */
public final class BehaviorTests {
    private BehaviorTests() { }

    private static Catalog catalog;

    private static Catalog catalog() throws IOException {
        if (catalog == null) catalog = new Catalog(Path.of("data/behavior"));
        return catalog;
    }

    private static Performer actor() throws IOException {
        return new Performer(catalog(), new Performer.Body() {
            @Override public void assign(Part part, Playing clip, boolean busy) { }
            @Override public void posture(Posture posture) { }
        });
    }

    private static void expect(boolean condition, String what) {
        if (!condition) throw new AssertionError(what);
    }

    private static boolean doing(Performer p, String... ids) {
        for (String id : ids) if (!p.isDoing(id)) return false;
        return true;
    }

    private static void wait(Performer p, double seconds) {
        for (int i = 0; i < seconds * 20; i++) p.update(0.05);
    }

    /** Dữ liệu thật, thêm vài biểu cảm thử. */
    private static Catalog with(String expressions) throws IOException {
        java.util.Map<String, Object> all = new java.util.LinkedHashMap<>();
        read("expressions").map().forEach((k, v) -> all.put((String) k, v));
        JsonView.of(Json.parse(expressions)).map().forEach((k, v) -> all.put((String) k, v));
        return new Catalog(name -> {
            try {
                return name.equals("expressions") ? new JsonView(all) : read(name);
            } catch (IOException e) {
                throw new java.io.UncheckedIOException(e);
            }
        });
    }

    private static JsonView read(String name) throws IOException {
        return JsonView.of(Json.parse(java.nio.file.Files.readString(Path.of("data/behavior", name + ".json"))));
    }

    /** Kế thừa, đè từng cơ, mức chung, chặn vòng tròn. */
    public static void inheritingFaces() throws IOException {
        Catalog c = with("{\"A\":{\"base\":\"CUOI_TUOI\",\"amount\":0.5,\"muscles\":{\"ham\":0.1,\"mo\":[1,0]}},\"B\":{\"base\":\"A\",\"muscles\":{\"le\":0.4}}}");
        FacePose smile = c.expression("CUOI_TUOI").still().face(), half = c.expression("A").still().face(), child = c.expression("B").still().face();
        expect(Math.abs(half.get(FaceChannel.CHEEK, 0) - smile.get(FaceChannel.CHEEK, 0) / 2) < 1e-9, "mức chung một nửa thì má nâng một nửa");
        expect(half.get(FaceChannel.EYELID, 0) == 1 && half.get(FaceChannel.EYELID, 1) == 0, "đè được từng bên mắt");
        expect(child.get(FaceChannel.JAW, 0) == 0.1 && child.get(FaceChannel.TEARS, 1) == 0.4, "cháu giữ phần của con và thêm phần mình");
        expect(c.expression("B").pleasure() == c.expression("CUOI_TUOI").pleasure(), "cảm xúc cũng kế thừa");
        try {
            with("{\"A\":{\"base\":\"B\"},\"B\":{\"base\":\"A\"}}");
            throw new AssertionError("kế thừa vòng tròn phải báo lỗi");
        } catch (IllegalArgumentException expected) {
            expect(expected.getMessage().contains("vòng tròn"), "lỗi nói rõ vòng tròn");
        }
    }

    /** Khung hình nối nhau không giật, vòng lặp khép kín, đúng giá trị tại khóa. */
    public static void movingFaces() throws IOException {
        Catalog c = with("{\"A\":{\"base\":\"BINH_THUONG\",\"loop\":3,\"keys\":[{\"t\":0},{\"t\":1,\"face\":\"CUOI_TUOI\"},{\"t\":2,\"face\":\"KHOC\",\"ease\":\"inout\"}]}}");
        Expression e = c.expression("A");
        double before = e.look(0).face().get(FaceChannel.CHEEK, 0);
        for (double t = 0; t < 7; t += 0.01) {
            double now = e.look(t).face().get(FaceChannel.CHEEK, 0);
            expect(Math.abs(now - before) < 0.03, "nét mặt giật ở giây " + t);
            before = now;
        }
        expect(Math.abs(e.look(4).face().get(FaceChannel.CHEEK, 0) - c.expression("CUOI_TUOI").still().face().get(FaceChannel.CHEEK, 0)) < 1e-9, "tới khóa thì đúng vẻ mặt của khóa");
    }

    /** Nhóm theo bối cảnh: tự bật, chỉ dùng vẻ mặt hợp lúc, nhường biểu cảm được yêu cầu, hết bối cảnh thì về bình thường. */
    public static void faceGroups() throws IOException {
        Performer p = actor();
        p.setSituation(catalog().situation("DANGER"), true);
        Set<String> seen = new LinkedHashSet<>();
        for (int i = 0; i < 800; i++) {
            p.update(0.05);
            seen.add(p.mood().id());
        }
        Set<String> allowed = new LinkedHashSet<>(catalog().group("NGUY_HIEM").picks().stream().map(x -> x.face().id()).toList());
        expect(seen.size() >= 3 && allowed.containsAll(seen), "gặp nguy thì đổi qua lại trong nhóm, đã thấy " + seen);
        p.perform("CUOI_TUOI");
        wait(p, 6);
        expect(p.mood().id().equals("CUOI_TUOI"), "biểu cảm được yêu cầu đứng trên nhóm");
        p.stop("CUOI_TUOI");
        p.setSituation(catalog().situation("DANGER"), false);
        wait(p, 1);
        expect(p.mood().id().equals(catalog().neutral()), "hết nguy thì về bình thường");
    }

    public static void combining() throws IOException {
        Performer p = actor();
        p.walking(2);
        p.perform("OM_MAT_KHOC");
        expect(doing(p, "CHAY", "OM_MAT_KHOC", "KHOC"), "đang chạy thì ôm mặt khóc được");

        p = actor();
        p.perform("OM_MAT_KHOC");
        p.perform("VAY_TAY");
        expect(doing(p, "VAY_TAY") && !doing(p, "OM_MAT_KHOC"), "ôm mặt khóc và vẫy tay không cùng lúc");
        wait(p, 4);
        expect(doing(p, "OM_MAT_KHOC") && !doing(p, "VAY_TAY"), "vẫy xong thì trở lại ôm mặt khóc");

        p = actor();
        p.perform("OM_MAT_KHOC");
        Performer.Outcome point = p.perform("CHI_TAY");
        expect(point.done() && doing(p, "OM_MAT_KHOC", "CHI_TAY"), "ôm mặt khóc mà chỉ tay: đổi sang ôm mặt một tay");

        p = actor();
        p.perform("KHOC");
        p.perform("VAY_TAY");
        expect(doing(p, "KHOC", "VAY_TAY"), "khóc lặng và vẫy tay tiễn biệt thì được");

        p = actor();
        p.perform("OM_MAT_KHOC");
        p.perform("CUOI_TUOI");
        expect(!doing(p, "OM_MAT_KHOC"), "cười tươi thì thôi ôm mặt khóc");

        p = actor();
        p.perform("NGOI_XOM");
        p.perform("OM_MAT_KHOC");
        expect(doing(p, "NGOI_XOM", "OM_MAT_KHOC"), "ngồi xổm ôm mặt khóc");
    }

    public static void situations() throws IOException {
        Performer p = actor();
        p.setSituation(catalog().situation("RIGHT_HAND_BUSY"), true);
        expect(p.perform("VAY_TAY").way() == 1, "tay phải cầm đồ thì vẫy tay trái");
        p.setSituation(catalog().situation("TIED"), true);
        expect(!doing(p, "VAY_TAY"), "bị trói thì ngừng vẫy");
        expect(p.perform("GAT_DAU").done(), "bị trói vẫn gật đầu được");

        p = actor();
        p.setSituation(catalog().situation("MUST_BE_QUIET"), true);
        expect(!p.perform("GAO_KHOC").done(), "phải im lặng thì không gào khóc");

        p = actor();
        p.perform("QUY_SO_CUU");
        p.walking(1);
        expect(!doing(p, "QUY_SO_CUU"), "đang quỳ mà bước đi thì đứng dậy");
        p.walking(0);
        expect(!doing(p, "QUY_SO_CUU"), "dừng lại không tự quỳ tiếp");

        p = actor();
        p.perform("KHOANH_TAY");
        p.walking(2);
        expect(!doing(p, "KHOANH_TAY"), "chạy thì buông tay đang khoanh");
        p.walking(0);
        expect(doing(p, "KHOANH_TAY"), "dừng lại thì khoanh tay tiếp");
    }

    public static void events() throws IOException {
        for (Event event : catalog().events()) {
            Performer p = actor();
            p.react(event.id());
            wait(p, 14);
            expect(p.doing().isEmpty(), "sự kiện chạy hết rồi trở lại bình thường: " + event.name());
        }
    }

    public static void graphMatchesBruteForce() throws IOException {
        CompatibilityGraph graph = catalog().graph();
        List<Behavior> all = List.copyOf(catalog().behaviors());
        List<Situation> facts = List.copyOf(catalog().situations());
        Random random = new Random(7);
        for (int round = 0; round < 3000; round++) {
            int count = 1 + random.nextInt(6);
            List<Behavior> wishes = new ArrayList<>();
            while (wishes.size() < count) {
                Behavior b = all.get(random.nextInt(all.size()));
                if (!wishes.contains(b)) wishes.add(b);
            }
            Set<Situation> now = new LinkedHashSet<>();
            if (random.nextBoolean()) now.add(facts.get(random.nextInt(facts.size())));
            CompatibilityGraph.Node[] answer = graph.solve(wishes, now);
            double score = 0;
            for (int i = 0; i < count; i++) {
                if (answer[i] == null) continue;
                score += weight(count, i, answer[i]);
                for (int j = 0; j < i; j++) {
                    expect(answer[j] == null || CompatibilityGraph.conflict(answer[i], answer[j]).isEmpty(), "hai việc phạm luật");
                }
            }
            double best = brute(graph, wishes, now, new ArrayList<>(), 0, 0);
            expect(Math.abs(score - best) < 1e-9, "khác vét cạn ở nhóm " + round + ": " + score + " và " + best);
        }
    }

    private static double weight(int count, int i, CompatibilityGraph.Node n) { return (1 << count - 1 - i) - n.way().rank() / 256.0; }

    private static double brute(CompatibilityGraph graph, List<Behavior> wishes, Set<Situation> now,
                                List<CompatibilityGraph.Node> taken, int i, double score) {
        if (i == wishes.size()) return score;
        double best = brute(graph, wishes, now, taken, i + 1, score);
        for (CompatibilityGraph.Node n : graph.nodes(wishes.get(i))) {
            if (!graph.allows(n, now) || taken.stream().anyMatch(o -> !CompatibilityGraph.conflict(o, n).isEmpty())) continue;
            taken.add(n);
            best = Math.max(best, brute(graph, wishes, now, taken, i + 1, score + weight(wishes.size(), i, n)));
            taken.removeLast();
        }
        return best;
    }
}

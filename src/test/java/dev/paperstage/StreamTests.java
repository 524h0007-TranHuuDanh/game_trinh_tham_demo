package dev.paperstage;

import dev.paperstage.life.GameClock;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;
import dev.paperstage.stream.Stage;
import dev.paperstage.stream.Stream;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.Set;

/** Luật buổi phát sóng, chạy không cần engine. */
final class StreamTests {
    private StreamTests() { }

    /** Sân khấu giả: cộng dồn những gì buổi stream làm với nhân vật. */
    private static final class Fake implements Stage {
        double spirit;
        int spoke;

        @Override public void say(String text) { if (!text.isEmpty()) spoke++; }
        @Override public void mood(String mood, double seconds) { }
        @Override public void need(String id, double delta) { spirit += delta; }
        @Override public boolean seated(String seat) { return true; }
    }

    private static final class Show {
        final Stream stream = new Stream(new dev.paperstage.life.Wallet(), 5);
        final Fake stage = new Fake();
        final GameClock clock = new GameClock();

        Show() throws Exception {
            stream.load("khai", JsonView.of(Json.parse(Files.readString(Path.of("data/stream/khai.json")))));
            clock.restart("21:00", 1);
            stream.start(stage, 1, "vui");
        }

        void play(double seconds, String event, double every) {
            for (double t = 0, next = every; t < seconds && stream.live(); t += 0.1) {
                clock.advance(0.1);
                stream.tick(stage, clock, 0.1);
                if (t >= next) {
                    stream.event(stage, event);
                    next += every;
                }
            }
        }
    }

    /** Chơi giỏi và chơi dở cho hai phòng chat khác hẳn nhau. */
    static void playingWellChangesTheChat() throws Exception {
        Show good = new Show(), poor = new Show();
        int goodBad = 0, poorBad = 0;
        for (int i = 0; i < 12; i++) {
            good.play(8, "perfect", 2);
            poor.play(8, "lose", 4);
            goodBad += (int) (good.stream.said("toxic") + good.stream.said("anti"));
            poorBad += (int) (poor.stream.said("toxic") + poor.stream.said("anti"));
        }
        if (good.stream.viewersNow() < poor.stream.viewersNow() * 1.4) throw new AssertionError("người xem: " + good.stream.viewersNow() + " / " + poor.stream.viewersNow());
        if (poorBad < goodBad * 2) throw new AssertionError("câu khó nghe: giỏi " + goodBad + ", dở " + poorBad);
    }

    /** Cấm đúng thì đỡ, cấm nhầm thì mất người xem; mở đến tắt có bảng tổng kết, không câu nào lặp ngay. */
    static void aWholeShow() throws Exception {
        Show s = new Show();
        s.play(60, "lose", 5);
        Set<String> bad = new HashSet<>(s.stream.speakers("toxic"));
        bad.addAll(s.stream.speakers("anti"));
        if (bad.isEmpty()) throw new AssertionError("chơi dở mà không ai cà khịa");
        double before = s.stage.spirit;
        s.stream.ban(s.stage, bad.iterator().next());
        if (s.stage.spirit <= before) throw new AssertionError("cấm đúng mà không nhẹ người");
        s.play(5, "kill", 1);
        String fan = s.stream.speakers("fan").getFirst();
        s.stream.reply(s.stage, fan);
        int watching = s.stream.viewersNow();
        s.stream.ban(s.stage, fan);
        if (s.stream.viewersNow() >= watching) throw new AssertionError("cấm nhầm mà không mất người xem");
        try {
            s.stream.reply(s.stage, fan);
            throw new AssertionError("người bị cấm vẫn trả lời được");
        } catch (IllegalArgumentException expected) {
            // đúng: người đã cấm không còn trong phòng
        }
        s.play(400, "win", 40); // tới 02:00 thì tự tắt
        if (s.stream.live()) throw new AssertionError("quá giờ mà chưa tắt sóng: " + s.clock.text());
        String summary = s.stream.describe();
        if (!summary.contains("cấm đúng 1 nhầm 1")) throw new AssertionError(summary);
        if (s.stage.spoke < 3) throw new AssertionError("Khải không nói gì");
    }
}

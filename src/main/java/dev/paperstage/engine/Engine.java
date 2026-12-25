package dev.paperstage.engine;

import dev.paperstage.room.Fog;
import dev.paperstage.actor.body.Motion;
import dev.paperstage.actor.body.Control;
import dev.paperstage.actor.Actor;
import dev.paperstage.actor.CharacterSheet;
import dev.paperstage.actor.Shaper;
import dev.paperstage.actor.behavior.Catalog;
import dev.paperstage.cutscene.CutscenePlayer;
import dev.paperstage.cutscene.Timeline;
import dev.paperstage.history.History;
import dev.paperstage.history.ProjectState;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.PaperModel;
import dev.paperstage.paint.Brush;
import dev.paperstage.paint.BrushStroke;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PixelPatch;
import dev.paperstage.paint.PixelRect;
import dev.paperstage.physics.CollisionWorld;
import dev.paperstage.physics.MoveInput;
import dev.paperstage.life.Life;
import dev.paperstage.room.Household;
import dev.paperstage.room.Room;
import dev.paperstage.room.City;
import dev.paperstage.story.Story;
import dev.paperstage.story.Talk;
import dev.paperstage.story.Echoes;
import dev.paperstage.story.Pressure;
import dev.paperstage.story.CaseFile;
import dev.paperstage.stream.Stage;
import dev.paperstage.storage.Json;
import dev.paperstage.stream.Stream;
import dev.paperstage.render.SheetMesher;
import dev.paperstage.render.TextureAtlas;
import dev.paperstage.scene.Camera;
import dev.paperstage.scene.Crowd;
import dev.paperstage.scene.Hero;
import dev.paperstage.scene.OcclusionFinder;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.HeadLibrary;
import dev.paperstage.storage.Inheritance;
import dev.paperstage.storage.JsonView;
import dev.paperstage.scene.SceneRuntime;
import dev.paperstage.scene.Tail;
import dev.paperstage.scene.Traffic;
import dev.paperstage.storage.ProjectStore;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.BitSet;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** Trung tâm của engine. Chỉ được gọi từ luồng của EngineLoop nên không cần khóa. */
public final class Engine {
    public static final double TICK_SECONDS = 1.0 / 60;

    private final Path root;
    private final Workspace workspace;
    private final History history;
    private final TextureAtlas atlas = new TextureAtlas();
    private final SheetMesher mesher = new SheetMesher(atlas);
    private final Hero hero = new Hero();
    /** Người đi cùng: một diễn viên thứ hai, do lệnh hero.partner hoặc cắt cảnh gọi ra. */
    private final Hero partner = new Hero();
    private String partnerId = "";
    private String builtPartner = "";
    private int partnerCasts;
    /** Người thứ ba chỉ có mặt khi một cắt cảnh gọi ra. */
    private final Hero third = new Hero();
    private String thirdId = "";
    private int thirdCasts;
    private String builtThird = "";
    /** Vai đi cùng trước khi cắt cảnh gọi người khác; null nghĩa là cắt cảnh không đổi gì. */
    private String partnerBefore;
    private final Set<PaintDocument> repainted = Collections.newSetFromMap(new IdentityHashMap<>());
    private Camera camera = new Camera(new Vec3(-12, 0, 4), 0, 0.25, 0.7, 1.6);
    private MoveInput input = MoveInput.NONE;
    private ViewMode mode = ViewMode.PLAY;
    private long outfitVersion = -1;
    private String outfitMap = "";
    private JsonView outfits;
    private SceneRuntime mapScene;
    private SceneRuntime stageScene;
    private BrushStroke stroke;
    private boolean dirty = true;
    private long revision;
    private long tick;
    private Catalog catalog;
    private Actor prepared;
    private long styleVersion = -1;
    private Object style;
    private int casts;
    private int catalogs;
    private long builtVersion = -1;
    private String builtLead = "";
    private Map<String, String> builtBehavior = Map.of();
    private String castError = "";
    private CutscenePlayer cutscene;
    private final Room room = new Room();
    private final Life life = new Life();
    private final Stream stream = new Stream(life.wallet());
    /** Buổi stream chạm vào nhân vật, phòng và nhu cầu qua đây. */
    private final Stage live = new Stage() {
        @Override
        public void say(String text) {
            if (hero.actor() == null) return;
            if (text.isEmpty()) hero.actor().hush();
            else hero.actor().chat(text);
        }

        @Override
        public void mood(String mood, double seconds) { room.react(mood, seconds, ""); }

        @Override
        public void need(String id, double delta) { life.adjust(id, delta); }

        @Override
        public boolean seated(String seat) { return room.posedOn().equals(seat); }

        @Override
        public double boost() { return life.upgrades().factor("viewers"); }

        @Override
        public boolean online() { return !life.bills().cut(life.clock().day()); }
    };
    private final ProjectStore saves;
    private final Story story = new Story();
    private final Story.World tale = new Story.World() {
        @Override
        public boolean seen(String mark) { return watched.contains(mark); }

        @Override
        public void notice(String text) { room.notice(text); }

        @Override
        public boolean chat(String name, String text) { return stream.inject(name, text); }
    };
    private static final double AUTOSAVE_SECONDS = 30;
    private double unsaved;
    /** Chỗ đã đi qua ở mọi nơi; giữ riêng một bản lưu vì cả những map không có cuộc sống cũng cần nhớ. */
    private final Fog fog = new Fog();
    private final Guide guide = new Guide();
    private final Traffic traffic = new Traffic();
    private boolean foggy = true;
    private static final String FOG_SAVE = "suong_mu";
    private long roomVersion = -1;
    private String roomMap = "";
    private ViewRequest view = new ViewRequest(0, "", "", Double.NaN, Double.NaN, Double.NaN, "");
    private volatile int viewers;

    public Engine(Path root, ProjectStore store) {
        this.root = root;
        this.workspace = new Workspace(store);
        this.history = new History(workspace);
        life.delivery().knows(watched::contains);
        this.saves = store;
        room.bind(new Household() {
            @Override
            public String receive() { return life.receive(); }

            @Override
            public void restore(String need, double amount) { life.adjust(need, amount); }

            @Override
            public void travel(String map, String cutscene, double[] to) {
                trip = new String[]{map, cutscene};
                landing = to;
            }

            @Override
            public boolean seen(String mark) { return watched.contains(mark); }

            @Override
            public void talk(String id) { Engine.this.talk(id); }
        });
    }

    /** Chuyến đi đã hẹn {map, cắt cảnh mở đầu}: làm ở đầu nhịp sau, khi phòng cũ đã xong việc của nó. */
    private String[] trip;
    private double[] landing;

    private void depart() {
        String[] to = trip;
        trip = null;
        if (workspace.maps().stream().noneMatch(m -> m.id().equals(to[0]))) {
            room.notice("Chưa có đường tới đó");
            return;
        }
        // cảnh có mốc "done" thì còn diễn lại tới khi đi hết; cảnh thường thì xem một lần
        String full = DocumentStore.CUTSCENE + to[1];
        String done = to[1].isEmpty() || !workspace.documents().has(full) ? "" : workspace.documents().view(full).text("done", workspace.documents().view(full).text("then", ""));
        boolean first = !to[1].isEmpty() && (done.isEmpty() ? watched.add(to[1]) : true);
        save();
        workspace.openMap(to[0]);
        markChanged();
        refresh();
        if (!first) {
            respawn();
            if (landing != null && landing.length >= 2) hero.rewind(new Vec3(landing[0], landing[1], 0));
        } else playCutscene(to[1]);
    }

    /** Thư mục dự án; các lệnh chỉ được đọc file trong này. */
    public Path root() { return root; }
    public Workspace workspace() { return workspace; }
    public History history() { return history; }
    public TextureAtlas atlas() { return atlas; }
    public SheetMesher mesher() { return mesher; }
    public Hero hero() { return hero; }
    /** role 0 là vai chính, 1 là người đi cùng. */
    public Hero hero(int role) { return role == 0 ? hero : role == 1 ? partner : third; }
    public Camera camera() { return camera; }
    public Room room() { return room; }
    public Life life() { return life; }
    public Stream stream() { return stream; }
    public Stage stage() { return live; }
    public Story story() { return story; }

    private final CaseFile casefile = new CaseFile(new CaseFile.World() {
        @Override
        public boolean knows(String mark) { return watched.contains(mark); }

        @Override
        public void mark(String mark) { Engine.this.mark(mark); }

        @Override
        public void talk(String id) { Engine.this.talk(id); }

        @Override
        public void stage(String set, String talk) { Engine.this.stage(set, talk); }

        @Override
        public void hurt(String need, double amount) { life.adjust(need, -amount); }
    });

    /** Cảnh đã hẹn {bối cảnh, đoạn nói}: sang ở đầu nhịp sau. away: đang ở bối cảnh, nói xong thì về phòng. */
    private String[] stageNext;
    private boolean away;

    private void enter(String set) {
        workspace.openMap(set);
        markChanged();
        refresh();
        respawn();
        lastPlace = set;
    }

    public String stage(String set, String talk) {
        stageNext = new String[]{set, talk};
        return "Sang " + set;
    }

    /** Sang bối cảnh: đặt Khải đúng chỗ, đúng dáng ("stage" trong data/room) rồi mới bắt chuyện. */
    private void staged() {
        String[] to = stageNext;
        stageNext = null;
        if (workspace.maps().stream().noneMatch(m -> m.id().equals(to[0]))) {
            talk(to[1]);
            return;
        }
        enter(to[0]);
        String full = DocumentStore.ROOM + to[0];
        if (workspace.documents().has(full) && workspace.documents().view(full).has("stage") && hero.actor() != null) {
            JsonView at = workspace.documents().view(full).child("stage");
            double[] p = at.numbers("at");
            hero.teleport(new Vec3(p[0], p[1], 0));
            hero.actor().turnTo(at.number("face", 0), camera.yaw());
            hero.actor().performer().stopAll(); // dáng của bối cảnh trước không theo qua đây
            if (!at.text("act", "").isEmpty()) hero.actor().performer().perform(at.text("act", ""));
        }
        talk(to[1]);
        away = true;
    }

    /** Hồ sơ điều tra, đọc theo data/case/khai. */
    public CaseFile casefile() {
        String full = DocumentStore.CASE + "khai";
        return workspace.documents().has(full) ? casefile.with(workspace.documents().view(full)) : casefile;
    }

    /** Hồ sơ vừa đổi thì ghi luôn. */
    public String filed(String message) {
        save();
        return message;
    }

    private final Talk talk = new Talk(new Talk.Table() {
        @Override
        public boolean knows(String mark) { return watched.contains(mark); }

        @Override
        public void mark(String mark) { Engine.this.mark(mark); }

        @Override
        public Map<String, String> pinned() { return casefile().pinned(); }

        @Override
        public void heard(String talk, String who, String text) { casefile().hear(talk, who, text); }

        @Override
        public void felt(double hit) { pressure.hit(hit); }

        @Override
        public List<String> words() { return casefile().words(); }

        @Override
        public void keep(String word) {
            casefile().keep(word);
            save();
        }

        @Override
        public Set<String> phrases() { return phrasebook(); }

        @Override
        public void film(String map, String cutscene) {
            trip = new String[]{map, cutscene};
            landing = null;
        }
    });
    private final Pressure pressure = new Pressure();

    private Set<String> phrases = Set.of();
    private long phraseVersion = -1;

    /** Vốn cụm từ: mọi khoá của mọi chỗ hỏi tự do trong data/talk, đã bỏ dấu. */
    private Set<String> phrasebook() {
        DocumentStore documents = workspace.documents();
        if (phraseVersion == documents.version()) return phrases;
        phraseVersion = documents.version();
        Set<String> out = new java.util.HashSet<>();
        for (String name : documents.names()) {
            if (!name.startsWith(DocumentStore.TALK)) continue;
            for (JsonView line : documents.view(name).children("lines"))
                if (line.has("ask")) for (JsonView topic : line.child("ask").children("topics"))
                    for (Object key : topic.list("words")) for (String part : String.valueOf(key).split("\\+")) out.add(dev.paperstage.story.Words.fold(part));
        }
        return phrases = out;
    }

    private final Tail tail = new Tail(new Tail.World() {
        @Override
        public boolean knows(String mark) { return watched.contains(mark); }

        @Override
        public void mark(String mark) { Engine.this.mark(mark); }

        @Override
        public void talk(String id) { Engine.this.talk(id); }

        @Override
        public void film(String id) { reel = id; }

        @Override
        public boolean talking() { return talk.active(); }

        @Override
        public void aside(String text) { echoes.now(text); }

        @Override
        public void note(String page, String text) { casefile().write(page, text); }

        @Override
        public boolean blocked(Vec3 from, Vec3 to) {
            Vec3 way = to.sub(from);
            double far = way.length();
            return far > 0.4 && mapScene.collision().raycast(new dev.paperstage.math.Ray(from, way.scale(1 / far)), far - 0.35, c -> c.solid()) != null;
        }
    });

    /** Cắt cảnh chờ chiếu ngay tại chỗ, ở đầu nhịp sau. */
    private String reel = "";

    public Tail tail() { return tail; }

    private Map<String, JsonView> tails = Map.of();
    private long tailVersion = -1;

    private void shadow() {
        DocumentStore documents = workspace.documents();
        if (tailVersion != documents.version()) {
            tailVersion = documents.version();
            Map<String, JsonView> out = new java.util.TreeMap<>();
            for (String name : documents.names()) if (name.startsWith(DocumentStore.TAIL)) out.put(name.substring(DocumentStore.TAIL.length()), documents.view(name));
            tails = out;
        }
        if (!tails.isEmpty()) tail.tick(tails, mapName(), hero.body().position(), TICK_SECONDS);
        if (hero.actor() != null && tail.hiding() != squatting) {
            squatting = tail.hiding();
            if (squatting) hero.actor().performer().perform(HIDE);
            else hero.actor().performer().stop(HIDE);
        }
        if (tail.facing() != null && hero.actor() != null) {
            Vec3 me = hero.body().position(), them = tail.facing();
            hero.actor().heading(Math.toDegrees(Math.atan2(them.y() - me.y(), me.x() - them.x())));
            turnedTo = true;
        } else if (turnedTo && hero.actor() != null) {
            hero.actor().heading(null);
            turnedTo = false;
        }
    }

    private static final String HIDE = "NGOI_XOM";
    private boolean turnedTo, squatting;

    public Pressure pressure() { return pressure; }

    /** Sổ đếm của cả cuộc chơi, chỉ đưa ra ở màn kết. */
    public Map<String, Object> tally() {
        Map<String, Object> out = new java.util.LinkedHashMap<>(talk.tally());
        out.put("walked", Math.round(guide.walked()));
        out.put("breaths", pressure.breaths());
        return out;
    }

    /** Truyện đang tới đâu: mọi mốc đã ghi, và kết nào sẽ chiếu nếu hết ngay lúc này. */
    public String progress() {
        JsonView rule = endingRule();
        return dev.paperstage.storage.Json.write(dev.paperstage.storage.Json.object("marks", List.copyOf(watched), "ending", rule == null ? "toi_nha" : rule.text("id", "toi_nha")));
    }

    public Object ending() {
        if (!watched.contains("het") || !endingFilm().isEmpty()) return null; // kết có phim riêng thì chiếu xong mới đếm
        Map<String, Object> out = tally();
        JsonView rule = endingRule();
        out.put("ket", rule == null ? "toi_nha" : rule.text("id", "toi_nha"));
        return out;
    }

    /** Kết đang khớp: mục đầu trong "endings" của story/ket đủ mốc; không mục nào khớp thì là kết gốc. */
    private JsonView endingRule() { return endingRules().findFirst().orElse(null); }

    private java.util.stream.Stream<JsonView> endingRules() {
        String full = DocumentStore.STORY + "ket";
        if (!workspace.documents().has(full)) return java.util.stream.Stream.empty();
        return workspace.documents().view(full).children("endings").stream()
                .filter(k -> k.list("needs").stream().allMatch(m -> watched.contains(String.valueOf(m))));
    }

    /** Phim riêng của kết còn phải chiếu sau khi truyện hết ("instead" thì đã chiếu thay phim khác rồi). */
    private String endingFilm() {
        JsonView rule = watched.contains("het") ? endingRule() : null;
        if (rule == null || rule.has("instead")) return "";
        String film = rule.text("film", "");
        return watched.contains(film) || !workspace.documents().has(DocumentStore.CUTSCENE + film) ? "" : film;
    }

    public Talk talk() {
        if (talk.active() && !talkMap.equals(mapName())) talk.stop(); // sang chỗ khác thì thôi nói
        return talk;
    }

    private String talkMap = "";

    private final Echoes echoes = new Echoes(this::knows, this::mark, this::talk);

    public Echoes echoes() { return echoes; }

    private void remember() {
        if (mode != ViewMode.PLAY) return;
        if (!mapName().equals(lastPlace)) {
            lastPlace = mapName();
            if (lastPlace.equals("phong_khai")) casefile().home();
            markChanged();
        }
        nudge();
        if (workspace.documents().has(DocumentStore.STORY + "ap_luc")) pressure.tick(workspace.documents().view(DocumentStore.STORY + "ap_luc"), this::knows, TICK_SECONDS);
        if (talk().active()) talk.tick(TICK_SECONDS);
        String full = DocumentStore.STORY + "ky_uc";
        if (talk.active() || !workspace.documents().has(full)) return;
        echoes.step(workspace.documents().view(full).children("spots"), mapName(), hero.body().position().x(), hero.body().position().y(), TICK_SECONDS);
    }

    private String lastPlace = "", stuckAt = "";
    private double stuck;
    private int nudges;

    /** Ở lâu trong một chương mà chưa nhúc nhích: để lọt một câu bâng quơ ("hints" của chương), mỗi lần cách nhau một lúc. */
    private void nudge() {
        String full = DocumentStore.STORY + "chuong";
        if (!workspace.documents().has(full)) return;
        JsonView now = workspace.documents().view(full).children("chapters").stream().filter(c -> !watched.contains(c.text("mark", ""))).findFirst().orElse(null);
        if (now == null) return;
        if (!stuckAt.equals(now.text("mark", ""))) {
            stuckAt = now.text("mark", "");
            stuck = nudges = 0;
        }
        stuck += TICK_SECONDS;
        List<?> hints = now.list("hints");
        if (nudges >= hints.size() || stuck < 150 + nudges * 120 || !echoes.quiet()) return;
        echoes.say(String.valueOf(hints.get(nudges++)));
    }

    public String talk(String id) {
        String full = DocumentStore.TALK + id;
        if (!workspace.documents().has(full)) throw new IllegalArgumentException("Không có đoạn nói chuyện '" + id + "'");
        talkMap = mapName();
        talk.start(id, workspace.documents().view(full));
        return "Đang nói chuyện";
    }

    /** Chương đang chơi: mục đầu tiên trong data/story/chuong mà mốc chưa qua. */
    public Object chapter() {
        String full = DocumentStore.STORY + "chuong";
        if (!workspace.documents().has(full)) return null;
        for (JsonView c : workspace.documents().view(full).children("chapters"))
            if (!watched.contains(c.text("mark", ""))) return Json.object("title", c.text("title", ""), "goal", c.text("goal", ""), "place", c.text("place", ""));
        return null;
    }

    /** Phường trên bản đồ điện thoại. */
    public City city() { refresh(); return new City(workspace.documents().view("city/pho")); }

    public Map<String, Object> cityFrame() { return city().describe(roomMap, watched::contains, room::offers); }

    public boolean knows(String mark) { return watched.contains(mark); }

    public List<String> marks() { return List.copyOf(watched); }

    private void guideTick() {
        String full = DocumentStore.STORY + "guide";
        if (!workspace.documents().has(full)) return;
        guide.tick(workspace.documents().view(full), room, mapScene.collision(), workspace.map().backdrop().bounds(), mapName(),
                nextMark(), hero.body().position(), watched::contains, this::mark);
    }

    /** Mốc của chương đang chơi; rỗng là hết truyện hoặc chưa có. */
    private String nextMark() {
        String full = DocumentStore.STORY + "chuong";
        if (!workspace.documents().has(full)) return "";
        for (JsonView c : workspace.documents().view(full).children("chapters"))
            if (!watched.contains(c.text("mark", ""))) return c.text("mark", "");
        return "";
    }

    /** Bật, tắt đường chỉ; trả trạng thái. */
    public String guide(String state) {
        if (state.equals("on") || state.equals("off")) guide.show(state.equals("on"));
        return "Đường chỉ dẫn: " + (guide.on() ? "bật" : "tắt");
    }

    /** Xe và người qua lại quanh nhân vật; trong cắt cảnh thì phố vắng. */
    public List<Traffic.Passer> passers(double sight) {
        return mode == ViewMode.PLAY && cutscene == null && room.active() ? traffic.near(hero.body().position(), sight, this::knows).stream().filter(p -> !crowd.seated(p.id())).toList() : List.of();
    }

    public Object guideFrame() {
        return mode == ViewMode.PLAY && room.active() && cutscene == null && !room.paused() ? guide.frame(room, hero.body().position()) : null;
    }

    /** Ghi một mốc truyện (ghim bảng, dựng lại góc học...), lưu luôn. */
    public String mark(String name) {
        refresh();
        if (watched.add(name)) {
            markChanged(); // người và đồ có thể vừa tới hoặc vừa đi
            save();
        }
        return "Đã ghi mốc " + name;
    }

    public String mapName() { return roomMap; }

    /** Khung vẽ của một vật rời: cánh cửa đang xoay, đạo cụ đang được cắt cảnh điều khiển. */
    public dev.paperstage.math.Affine staged(String id, dev.paperstage.math.Affine frame) {
        var turned = room.turned(id, frame);
        return cutscene == null ? turned : cutscene.prop(id, turned, hero.body().position());
    }

    /** Những cắt cảnh mở đầu một nơi đã xem rồi: mỗi cảnh chỉ diễn một lần trong một cuộc chơi. */
    private final Set<String> watched = new java.util.LinkedHashSet<>();

    private static final String MARK_SAVE = "moc_truyen", CASE_SAVE = "ho_so";

    /** Ghi lại cuộc sống, kênh stream và mạch truyện của map đang chơi. */
    public String save() {
        refresh();
        unsaved = 0; // đặt trước: map không có cuộc sống mà không về 0 thì nhịp nào cũng ghi đĩa
        try {
            saves.saveGame(MARK_SAVE, Json.object("watched", List.copyOf(watched), "tally", tally(), "pressure", pressure.save()));
            saves.saveGame(CASE_SAVE, casefile.save());
            var walked = fog.save();
            if (!walked.isEmpty()) saves.saveGame(FOG_SAVE, walked);
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được game: " + e.getMessage(), e);
        }
        if (!life.active()) return "Map này không có gì để lưu";
        try {
            saves.saveGame(roomMap, Json.object("life", life.save(), "stream", stream.save(), "story", story.save(), "watched", List.copyOf(watched)));
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được game: " + e.getMessage(), e);
        }
        return "Đã lưu ngày " + life.clock().day() + ", " + life.clock().text();
    }

    public String newGame() {
        refresh();
        try {
            saves.deleteGame(roomMap);
            saves.deleteGame(FOG_SAVE);
            saves.deleteGame(MARK_SAVE);
            saves.deleteGame(CASE_SAVE);
            casefile.clear();
            fog.clear();
        } catch (IOException e) {
            throw new IllegalStateException("Không xoá được bản lưu: " + e.getMessage(), e);
        }
        respawn();
        life.restart();
        stream.restart();
        story.restart();
        watched.clear();
        talk.stop();
        talk.restore(JsonView.of(Map.of()));
        guide.walked(0);
        tail.clear();
        pressure.restart();
        echoes.stop();
        unsaved = 0;
        return "Chơi lại từ ngày đầu";
    }

    private void resume() {
        try {
            JsonView saved = saves.loadGame(roomMap);
            if (saved == null) return;
            life.restore(saved.child("life"));
            stream.restore(saved.child("stream"));
            story.restore(saved.child("story"));
            saved.list("watched").forEach(v -> watched.add(String.valueOf(v)));
        } catch (IOException | IllegalArgumentException e) {
            System.err.println("Bản lưu hỏng, chơi mới: " + e.getMessage());
        }
    }
    private String fogKey() { return roomMap + "/" + room.zone(); }

    /** Tấm che cho trình duyệt; null là chỗ này không có sương, đang cắt cảnh hay đang dựng map. */
    public Object fogFrame() {
        JsonView veil = room.veil();
        if (!foggy || veil == null || cutscene != null || mode != ViewMode.PLAY) return null;
        return fog.frame(fogKey(), veil, room.area(workspace.map().backdrop().bounds()));
    }

    /** on, off: bật tắt; reset: che lại hết; "x,y,bán kính": mở một chỗ; bỏ trống: hỏi. */
    public String fog(String what) {
        switch (what) {
            case "on", "off" -> foggy = what.equals("on");
            case "reset" -> fog.clear();
            case "" -> { }
            default -> {
                String[] v = what.split(",");
                if (v.length != 3) throw new IllegalArgumentException("Dùng: room.fog on|off|reset|x,y,bán_kính");
                fog.reveal(fogKey(), Double.parseDouble(v[0]), Double.parseDouble(v[1]), Double.parseDouble(v[2]));
            }
        }
        var at = hero.body().position();
        return (foggy ? "Sương mù đang bật" : "Sương mù đang tắt") + (room.veil() == null ? "; chỗ này không có sương" : "; khu " + fogKey() + (fog.seen(fogKey(), at.x(), at.y()) ? ", chỗ đang đứng đã thấy" : ", chỗ đang đứng chưa thấy"));
    }

    public CollisionWorld collision() { return mapScene.collision(); }
    public ViewMode mode() { return mode; }
    public long revision() { return revision; }
    public long tickCount() { return tick; }

    public void load() throws IOException {
        workspace.load();
        try {
            watched.clear();
            JsonView marked = saves.loadGame(MARK_SAVE);
            if (marked != null) {
                marked.list("watched").forEach(v -> watched.add(String.valueOf(v)));
                if (marked.has("tally")) {
                    talk.restore(marked.child("tally"));
                    guide.walked(marked.child("tally").number("walked", 0));
                }
                if (marked.has("pressure")) pressure.restore(marked.child("pressure"));
            }
            JsonView filed = saves.loadGame(CASE_SAVE);
            casefile.clear();
            if (filed != null) casefile.restore(filed);
            JsonView walked = saves.loadGame(FOG_SAVE);
            if (walked != null) fog.restore(walked);
        } catch (IOException | IllegalArgumentException | ClassCastException e) {
            System.err.println("Bản lưu sương mù hỏng, che lại từ đầu: " + e.getMessage());
        }
        history.clear();
        atlas.clear();
        builtVersion = -1;
        builtBehavior = Map.of();
        roomVersion = -1;
        roomMap = "";
        room.load("", null, null, null);
        life.load("", null, null);
        stream.load("", null);
        story.load("", null);
        hero.setActor(null);
        partner.setActor(null);
        partnerId = "";
        third.setActor(null);
        thirdId = "";
        crowd.reset();
        gestures.close();
        cutscene = null;
        partnerBefore = null;
        sceneLead = "";
        mapBefore = "";
        partnerId = workspace.partner();
        markChanged();
        respawn();
        recast();
        if (partner.actor() != null) partner.rewind(hero.body().position().add(new Vec3(0, 1.0, 0)));
    }

    /** Giao vai người chơi cho một diễn viên trong data/characters; rỗng là về con rối giấy. */
    public void cast(String id) {
        if (!id.isEmpty() && !workspace.documents().has(DocumentStore.CHARACTERS + id)) {
            throw new IllegalArgumentException("Không có nhân vật '" + id + "'");
        }
        String before = workspace.lead();
        workspace.setLead(id);
        recast();
        if (!castError.isEmpty()) {
            String error = castError;
            workspace.setLead(before);
            recast();
            throw new IllegalArgumentException(error);
        }
    }

    /** Gọi một diễn viên ra đứng cùng vai chính; rỗng là cho về. */
    public void partner(String id) {
        summon(id);
        workspace.setPartner(id);
    }

    /** Gọi ra mà không ghi vào dự án: cắt cảnh dùng đường này, nên lưu giữa chừng cũng không để lại người lạ trong phòng. */
    private void summon(String id) {
        if (!id.isEmpty() && !workspace.documents().has(DocumentStore.CHARACTERS + id)) {
            throw new IllegalArgumentException("Không có nhân vật '" + id + "'");
        }
        boolean arriving = partner.actor() == null;
        partnerId = id;
        recast();
        if (!castError.isEmpty()) throw new IllegalArgumentException(castError);
        if (arriving && !id.isEmpty()) partner.rewind(hero.body().position().add(new Vec3(0, -0.8, 0)));
    }

    /**
     * Sửa dữ liệu diễn viên. Dựng thử ngay; dữ liệu sai thì trả lại như cũ và báo lỗi,
     * nên engine không bao giờ giữ một trạng thái không chạy được.
     */
    public void editDocuments(Runnable change) {
        Map<String, String> before = workspace.documents().snapshot();
        try {
            change.run();
            validate(before);
            DocumentStore documents = workspace.documents();
            for (String name : documents.names()) {
                if (name.startsWith(DocumentStore.CUTSCENE) && !documents.text(name).equals(before.get(name))) {
                    Timeline.read(documents.view(name));
                }
            }
        } catch (RuntimeException e) {
            workspace.documents().restore(before);
            recast();
            throw new IllegalArgumentException("Dữ liệu không hợp lệ, chưa đổi gì: " + e.getMessage(), e);
        }
        recast();
    }

    private Catalog readCatalog() {
        DocumentStore documents = workspace.documents();
        return new Catalog(name -> documents.view(DocumentStore.BEHAVIOR + name));
    }

    private Actor readActor(String id, Catalog from, Actor previous) {
        return new Actor(CharacterSheet.parse(sheetText(workspace.documents().snapshot(), DocumentStore.CHARACTERS + id), new HeadLibrary(root())), from, previous);
    }

    /** Hồ sơ nhân vật id đã trộn với gốc và đã nắn dáng. */
    public String shaped(String id) { return sheetText(workspace.documents().snapshot(), DocumentStore.CHARACTERS + id); }

    /** Hồ sơ như diễn viên nhận: đã trộn với gốc và đã nắn dáng. */
    private static String sheetText(Map<String, String> texts, String name) {
        return Shaper.apply(Inheritance.text(texts, name), texts.get(DocumentStore.STYLE + "shape"));
    }

    /** Hồ sơ name có khác đi giữa hai bản dữ liệu không, kể cả khi chỉ gốc của nó đổi. Vốn đã hỏng từ trước thì coi như không đổi. */
    private static boolean sheetChanged(Map<String, String> before, Map<String, String> now, String name) {
        String old = null;
        try {
            if (before.containsKey(name)) old = sheetText(before, name);
        } catch (RuntimeException broken) {
            try {
                sheetText(now, name);
            } catch (RuntimeException still) {
                return false;
            }
        }
        return !sheetText(now, name).equals(old);
    }

    /**
     * Đọc thử bộ hành vi, vai chính và những hồ sơ vừa đổi, để lỗi lộ ra ngay ở lệnh vừa gõ.
     * Lưới của vai chính dựng ở đây được giữ lại cho bước dựng diễn viên nên không tốn công hai lần.
     */
    private void validate(Map<String, String> before) {
        Catalog fresh = readCatalog();
        prepared = null;
        DocumentStore documents = workspace.documents();
        Map<String, String> now = documents.snapshot();
        for (String name : documents.names()) {
            if (!name.startsWith(DocumentStore.CHARACTERS)) continue;
            String id = name.substring(DocumentStore.CHARACTERS.length());
            boolean lead = id.equals(lead());
            if (!lead && !sheetChanged(before, now, name)) continue;
            Actor actor = readActor(id, fresh, lead ? hero.actor() : null);
            actor.update(TICK_SECONDS, 0, 0, false, false);
            if (lead) prepared = actor;
        }
    }

    /** Vai chính như đang hiện ra trên map này: cùng một người, về phòng thì thay đồ ở nhà. */
    public String lead() { return sceneLead.isEmpty() ? dressed(workspace.lead()) : sceneLead; }

    /** Bộ đồ cắt cảnh đang phát đòi cho vai chính; map và chỗ đứng trước đó để trả về khi hết cảnh. */
    private String sceneLead = "", mapBefore = "";
    private Vec3 placeBefore;

    /** Bộ đồ của một vai trên map đang mở, theo "outfits" trong data/room; không khai thì mặc như thường. */
    private String dressed(String id) {
        DocumentStore documents = workspace.documents();
        String map = workspace.map().id();
        if (outfitVersion != documents.version() || !outfitMap.equals(map)) {
            outfitVersion = documents.version();
            outfitMap = map;
            String name = DocumentStore.ROOM + map;
            JsonView room = documents.has(name) ? documents.view(name) : null;
            outfits = room == null || !room.has("outfits") ? null : room.child("outfits");
        }
        String worn = outfits == null ? id : outfits.text(id, id);
        return documents.has(DocumentStore.CHARACTERS + worn) ? worn : id;
    }

    /** Dựng lại diễn viên nếu dữ liệu hoặc vai diễn đã đổi. */
    private void recast() {
        DocumentStore documents = workspace.documents();
        String lead = lead(), with = dressed(partnerId);
        if (builtVersion == documents.version() && builtLead.equals(lead) && builtPartner.equals(with) && builtThird.equals(thirdId)) return;
        builtVersion = documents.version();
        builtLead = lead;
        builtPartner = with;
        builtThird = thirdId;
        castError = "";
        try {
            Map<String, String> behavior = new TreeMap<>(documents.snapshot());
            behavior.keySet().removeIf(k -> !k.startsWith(DocumentStore.BEHAVIOR));
            if (behavior.isEmpty()) {
                catalog = null;
                hero.setActor(null);
                partner.setActor(null);
                third.setActor(null);
                return;
            }
            if (!behavior.equals(builtBehavior) || catalog == null) {
                catalog = readCatalog();
                builtBehavior = behavior;
                catalogs++;
            }
            if (place(hero, lead)) casts++;
            prepared = null;
            if (place(partner, with)) partnerCasts++;
            if (place(third, thirdId)) thirdCasts++;
        } catch (RuntimeException e) {
            castError = String.valueOf(e.getMessage());
            System.err.println("Không dựng được diễn viên: " + castError);
            hero.setActor(null);
            partner.setActor(null);
            third.setActor(null);
        }
    }

    /** Dựng diễn viên id vào chỗ của who; trả về true nếu lưới đổi nên trình duyệt phải tải lại. */
    private boolean place(Hero who, String id) {
        DocumentStore documents = workspace.documents();
        if (id.isEmpty() || !documents.has(DocumentStore.CHARACTERS + id)) {
            who.setActor(null);
            return false;
        }
        Actor old = who.actor();
        String source = sheetText(documents.snapshot(), DocumentStore.CHARACTERS + id);
        Actor next = prepared != null && prepared.sheet().source().equals(source)
                ? new Actor(prepared.sheet(), catalog, prepared) : readActor(id, catalog, old);
        if (old != null) next.performer().adopt(old.performer());
        next.character().animator().motion(readMotion(documents, next.sheet().data()));
        who.setActor(next);
        return old == null || old.character() != next.character();
    }

    /** Chất chuyển động trong style/motion; chưa có tài liệu thì người đứng như cũ. */
    private static Motion readMotion(DocumentStore documents, JsonView character) {
        String name = DocumentStore.STYLE + "motion";
        Motion shared = documents.has(name) ? Motion.read(documents.view(name)) : Motion.STILL;
        return character.has("motion") ? Motion.variant(character.child("motion"), shared) : shared;
    }

    /** Nội dung style/drawing cho trình duyệt; null là vẽ màu như cũ. Chỉ đọc lại khi dữ liệu đổi. */
    public Object style() {
        DocumentStore documents = workspace.documents();
        if (styleVersion != documents.version()) {
            styleVersion = documents.version();
            String name = DocumentStore.STYLE + "drawing";
            style = documents.has(name) ? documents.tree(name) : null;
        }
        return style;
    }

    /** Đổi mỗi lần lưới diễn viên được dựng lại, để trình duyệt biết phải tải lại. */
    public int castNumber(int role) { return role == 0 ? casts : role == 1 ? partnerCasts : thirdCasts; }
    /** Đổi mỗi lần bộ hành vi được đọc lại. */
    public int catalogNumber() { return catalogs; }

    /** Bộ hành vi đang dùng, đọc lại nếu dữ liệu đã đổi. */
    public Catalog catalog() {
        recast();
        if (catalog == null) throw new IllegalArgumentException("Dự án chưa có data/behavior");
        return catalog;
    }

    /**
     * Yêu cầu gửi cho trình duyệt đang mở: đổi chế độ, mở bảng, đặt góc nhìn hoặc chụp hình.
     * number tăng mỗi lần nên trình duyệt làm đúng một lần; NaN hoặc rỗng là giữ nguyên.
     */
    public record ViewRequest(long number, String mode, String panel, double yaw, double pitch, double distance, String shot) { }

    public ViewRequest viewRequest() { return view; }

    /** Cách soi nhân vật ở chế độ Nhân vật: độ cao điểm ngắm (cm) và nền trơn thay cho map. */
    public record Viewer(double focusCm, boolean plain, String skull) { }

    private Viewer viewer = new Viewer(92, false, "off");

    public Viewer viewer() { return viewer; }

    public void viewer(double focusCm, boolean plain, String skull) { viewer = new Viewer(focusCm, plain, skull); }

    public void requestView(String mode, String panel, double yaw, double pitch, double distance, String shot) {
        view = new ViewRequest(Math.max(view.number() + 1, System.currentTimeMillis()), mode, panel, yaw, pitch, distance, shot);
    }

    /** Số trình duyệt đang xem, do máy chủ cập nhật. Đọc và ghi từ luồng khác nhau. */
    public int viewers() { return viewers; }
    public void setViewers(int count) { viewers = count; }

    public void respawn() {
        hero.teleport(workspace.map().spawn());
        room.restart();
        markChanged(); // về lại khu đầu tiên trong nhà thì đồ đạc khu đó phải được dựng lại
    }

    public void look(Camera newCamera, ViewMode newMode, MoveInput newInput) {
        camera = newCamera;
        mode = newMode;
        input = newMode == ViewMode.PLAY ? newInput : MoveInput.NONE;
    }

    public void stopInput() { input = MoveInput.NONE; }

    /** Báo rằng mô hình hoặc map đã đổi; cảnh sẽ được dựng lại ở nhịp kế tiếp. */
    public void markChanged() { dirty = true; }

    /** Báo rằng bức vẽ đã đổi; texture sẽ được nướng lại một lần ở nhịp kế tiếp. */
    public void markPainted(PaperModel model, PaintDocument paint) {
        repainted.add(paint);
        model.touch();
        markChanged();
    }

    public void update() {
        if (trip != null && cutscene == null) depart();
        if (stageNext != null && cutscene == null) staged();
        else if (away && !talk.active() && cutscene == null) {
            away = false;
            if (hero.actor() != null) hero.actor().performer().stopAll();
            enter("phong_khai"); // về thẳng, không tính là một lần "vừa về phòng" nữa
        }
        if (!reel.isEmpty() && cutscene == null) {
            String now = reel;
            reel = "";
            playCutscene(now);
        }
        if (mode != ViewMode.WORKSHOP && cutscene == null && !talk.active() && hero.actor() != null && !endingFilm().isEmpty()) playCutscene(endingFilm());
        refresh();
        tick++;
        if (mode == ViewMode.WORKSHOP) stageScene.advance(TICK_SECONDS);
        else mapScene.advance(TICK_SECONDS);
        if (mode == ViewMode.WORKSHOP) return;
        if (cutscene == null) remember();
        if (cutscene == null || hero.actor() == null) {
            boolean living = room.active() && mode == ViewMode.PLAY && !room.paused() && !gestures.open();
            if (!living) room.release(hero);
            if (living) {
                var hidden = room.hidden();
                String zone = room.zone();
                if (input.x() != 0 || input.y() != 0) life.hush();
                shadow();
                gather();
                if (tail.busy()) guide.clear();
                else guideTick();
                traffic.tick(hero.body().position(), talk.active(), TICK_SECONDS);
                room.tick(hero, input, mapScene.collision(), TICK_SECONDS, this::stepHero);
                JsonView veil = room.veil();
                if (veil != null) fog.walk(fogKey(), veil, hero.body().position());
                if (stream.live()) life.hush(); // đang lên sóng thì không tự bỏ đi làm việc khác
                stream.tick(live, life.clock(), TICK_SECONDS);
                story.tick(tale, life.clock().day(), life.clock().hour());
                if ((unsaved += TICK_SECONDS) >= AUTOSAVE_SECONDS) save();
                life.tick(room, hero, mapScene.collision(), workspace.map().backdrop().bounds(), TICK_SECONDS);
                if (!hidden.equals(room.hidden())) markChanged();
                // qua khu khác thì danh sách vật được vẽ đổi theo
                if (!zone.equals(room.zone())) markChanged();
            } else stepHero(input);
            if (partner.actor() != null) stepRole(1, follow());
            if (!living) standDown();
            return;
        }
        room.release(hero, false);
        cutscene.advance(stage, TICK_SECONDS);
        standBehind();
        if (cutscene.finished() && cutscene.setting().back() && !cutscene.waiting()) stopCutscene();
    }

    /** Người đi cùng bám theo vai chính: xa quá tầm thì đi tới, tới gần thì dừng. */
    private MoveInput follow() {
        Vec3 gap = hero.body().position().add(partner.body().position().scale(-1));
        double far = Math.hypot(gap.x(), gap.y());
        boolean walking = Math.hypot(partner.body().velocity().x(), partner.body().velocity().y()) > 0.2;
        if (far < (walking ? 1.0 : 1.35)) return MoveInput.NONE;
        return new MoveInput(gap.x() / far, gap.y() / far, far > 3.5, false);
    }

    public CutscenePlayer cutscene() { return cutscene; }
    private Timeline.Setting lastSetting;

    /** Cắt cảnh đang phát vừa bị sửa: dựng lại từ cùng chỗ đứng rồi dừng hình ở giây đó. */
    public void reloadCutscene(double seconds) {
        if (cutscene == null) return;
        playCutscene(cutscene.name(), cutscene.start());
        seekCutscene(seconds);
    }

    public CutscenePlayer playCutscene(String name) { return playCutscene(name, null); }

    private CutscenePlayer playCutscene(String name, Vec3 from) {
        String asked = name; // kết đang khớp có thể có phim chiếu thay cho phim chung
        name = endingRules().filter(k -> asked.equals(k.text("instead", ""))).map(k -> k.text("film", asked)).findFirst().orElse(asked);
        standDown();
        refresh();
        if (hero.actor() == null) throw new IllegalArgumentException("Cắt cảnh cần một diễn viên, gõ: hero.character nurse");
        String full = DocumentStore.CUTSCENE + name;
        if (!workspace.documents().has(full)) throw new IllegalArgumentException("Không có cắt cảnh '" + name + "'");
        Timeline timeline = Timeline.read(workspace.documents().view(full));
        stopCutscene();
        var setting = timeline.setting();
        if (!setting.lead().isEmpty() && !workspace.documents().has(DocumentStore.CHARACTERS + setting.lead())) {
            throw new IllegalArgumentException("Không có nhân vật '" + setting.lead() + "'");
        }
        if (!setting.map().isEmpty() && !setting.map().equals(workspace.map().id())) {
            String here = workspace.map().id();
            placeBefore = hero.body().position();
            workspace.openMap(setting.map());
            mapBefore = here;
        }
        sceneLead = setting.lead();
        markChanged();
        refresh();
        var document = workspace.documents().view(full);
        double[] at = document.has("start") ? document.numbers("start") : null;
        Vec3 start = from != null ? from : at == null ? hero.body().position() : new Vec3(at[0], at[1], 0);
        CutscenePlayer next = new CutscenePlayer(name, timeline, start);
        if (timeline.partner() != null) {
            String before = partnerId;
            summon(timeline.partner().character());
            partnerBefore = before;
        }
        if (timeline.third() != null) summonThird(timeline.third().character());
        next.check(hero.actor(), partner.actor(), third.actor());
        cutscene = next;
        if (!next.props().isEmpty()) { // đạo cụ chỉ được dựng rời khi đã biết cảnh nào đang phát
            markChanged();
            refresh();
        }
        next.seek(stage, 0, TICK_SECONDS);
        lastSetting = timeline.setting();
        return next;
    }

    /** Tua cắt cảnh đang phát tới một giây rồi dừng hình ở đó. */
    public CutscenePlayer seekCutscene(double seconds) {
        if (cutscene == null) throw new IllegalArgumentException("Chưa phát cắt cảnh nào, gõ: cut.play <tên>");
        refresh();
        cutscene.seek(stage, seconds, TICK_SECONDS);
        cutscene.pause(true);
        return cutscene;
    }

    public void stopCutscene() {
        if (cutscene == null) return;
        var setting = lastSetting;
        cutscene = null;
        standDown();
        for (int role = 0; role < 3; role++) {
            Actor actor = hero(role).actor();
            if (actor == null) continue;
            actor.hush();
            actor.hold(null, null);
            actor.control(Control.NONE);
            actor.watch(null, 0);
            actor.performer().stopAll();
            actor.performer().direct(null);
            actor.performer().group("");
        }
        if (partnerBefore != null) summon(partnerBefore);
        partnerBefore = null;
        sceneLead = "";
        if (!mapBefore.isEmpty()) workspace.openMap(mapBefore);
        markChanged();
        refresh();
        if (!mapBefore.isEmpty() && placeBefore != null) hero.rewind(placeBefore);
        mapBefore = "";
        summonThird("");
        if (setting != null) leave(setting);
    }

    /** Cảnh có nơi phải tới khi xong (then) thì đưa về đó; done ghi lại là đã qua đoạn này. */
    private void leave(Timeline.Setting setting) {
        if (!setting.done().isEmpty()) watched.add(setting.done());
        if (setting.then().isEmpty() || workspace.map().id().equals(setting.then())) return;
        workspace.openMap(setting.then());
        markChanged();
        refresh();
        respawn();
        save();
    }

    private final Crowd crowd = new Crowd();
    public Crowd crowd() { return crowd; }

    /** Trong tầm này (m) thì hình giấy được thay bằng người vẽ đầy đủ: ngoài khung hình một quãng, nên không ai thấy lúc đổi. */
    private static final double CROWD_REACH = 15;
    /** Hai người đứng gần nhau tới đâu là vừa (m). */
    private static final double ELBOW_ROOM = 0.46;
    private long crowdVersion = -1;
    private Set<String> castSeen = Set.of();

    /** Trình duyệt báo đã tải xong những ai ("mã:số"), để hình giấy không biến mất trước khi người thật hiện ra. */
    public void castSeen(Set<String> ready) { castSeen = ready; }

    /**
     * Người có "cast" trong data/room và người đi bộ của làn có "cast": đứng xa là hình giấy cho nhẹ máy,
     * Khải lại gần thì người vẽ đầy đủ vào đúng chỗ đó, tới sát thì đưa mắt nhìn theo.
     */
    private void gather() {
        Set<String> ids = new java.util.LinkedHashSet<>(room.cast(hero.body().position(), CROWD_REACH * 3));
        ids.addAll(tail.cast());
        ids.addAll(traffic.cast());
        rehearse(ids);
        Vec3 me = hero.body().position();
        List<Crowd.Place> places = new ArrayList<>(tail.places());
        places.addAll(room.people());
        places.addAll(traffic.strollers(me, CROWD_REACH + 6, this::knows));
        CollisionWorld world = mapScene.collision();
        Map<String, Object> said = talk.frame();
        meetEyes(said, places, me);
        String who = said == null ? "" : String.valueOf(said.get("who")), speaker = said == null ? "" : speaker(String.valueOf(said.get("id")), who);
        act(said, speaker);
        if (!acting.isEmpty()) places.replaceAll(p -> !acting.containsKey(p.key()) ? p : new Crowd.Place(p.key(), p.cast(), p.at(), p.vx(), p.vy(), p.facing(),
                acting.get(p.key()).text("act", p.act()), p.holds(), acting.get(p.key()).text("feel", p.feel())));
        crowd.tick(places, me.add(new Vec3(0, 0, 1.5)), CROWD_REACH, r -> viewers == 0 || castSeen.contains(r.actor().sheet().id() + ":" + r.number()),
                (at, walking) -> world.groundBelow(new Vec3(at.x(), at.y(), 0.6)), TICK_SECONDS);
        boolean mine = who.equals("Khải") || who.equals("Tui");
        for (Crowd.Member m : crowd.members()) {
            crowd.say(m.key(), m.key().equals(speaker) && !mine && !who.isEmpty() ? String.valueOf(said.get("text")) : "");
            if (room.posed() || !room.fixed(m.key())) continue;
            Vec3 gap = me.sub(m.hero().body().position());
            double far = Math.hypot(gap.x(), gap.y());
            if (far > 0.01 && far < ELBOW_ROOM) hero.body().shove(new Vec3(gap.x() / far, gap.y() / far, 0).scale((ELBOW_ROOM - far) * 0.3));
        }
        if (hero.actor() != null && !heroLine.equals(mine ? said.get("text") : "")) {
            heroLine = mine ? String.valueOf(said.get("text")) : "";
            hero.actor().face().speak(heroLine);
        }
        room.standIn(crowd.keys());
    }

    /** Lúc nói chuyện, từng người đang làm gì, mặt ra sao (khai trong lời thoại); hết chuyện thì ai về việc nấy. */
    private final Map<String, JsonView> acting = new java.util.HashMap<>();
    private Object actedLine;

    private void act(Map<String, Object> said, String speaker) {
        if (said == null) {
            acting.clear();
            actedLine = null;
            return;
        }
        Object now = List.of(said.get("who"), said.get("text"), said.get("act"), said.get("feel"));
        if (now.equals(actedLine)) return;
        actedLine = now;
        boolean mine = said.get("who").equals("Khải");
        String act = String.valueOf(said.get("act")), feel = String.valueOf(said.get("feel"));
        Map<String, Object> mood = new java.util.HashMap<>();
        if (!act.isEmpty()) mood.put("act", act);
        if (!feel.isEmpty()) mood.put("feel", feel);
        if (!speaker.isEmpty() && !mood.isEmpty()) acting.put(speaker, JsonView.of(mood));
        if (mine && hero.actor() != null && !act.isEmpty()) hero.actor().performer().perform(act, 60, 2.6);
        if (said.get("crew") instanceof Map<?, ?> others) others.forEach((name, v) -> {
            String key = speaker(String.valueOf(said.get("id")), String.valueOf(name));
            if (!key.isEmpty()) acting.put(key, JsonView.of(v));
            else if (name.equals("Khải") && hero.actor() != null) hero.actor().performer().perform(JsonView.of(v).text("act", "NHIN_TAY"), 60, 2.6);
        });
    }

    /** Quay về phía nhau chừng này phần: chừa một chút mặt cho máy quay, như diễn viên đứng trên sân khấu. */
    private static final double OPEN_STANCE = 0.82;

    /** Nói chuyện thì hai người quay lại với nhau. Đang ngồi, hay đang dở việc ở chỗ đứng (rửa chén, quạt lò) thì giữ nguyên. */
    private void meetEyes(Map<String, Object> said, List<Crowd.Place> places, Vec3 me) {
        String other = said == null ? "" : room.speaker(String.valueOf(said.get("id")));
        if (other.isEmpty()) return;
        for (int i = 0; i < places.size(); i++) {
            Crowd.Place p = places.get(i);
            if (!p.key().equals(other)) continue;
            Vec3 gap = p.at().sub(me);
            if (Math.hypot(gap.x(), gap.y()) > NEAR_ENOUGH) return;
            if (hero.actor() != null && !room.posed() && !room.moving()) hero.actor().character().animator().face(OPEN_STANCE * Math.toDegrees(Math.atan2(gap.y(), -gap.x())));
            if (p.act().isEmpty() && p.facing() != null) places.set(i, new Crowd.Place(p.key(), p.cast(), p.at(), p.vx(), p.vy(), OPEN_STANCE * Math.toDegrees(Math.atan2(-gap.y(), gap.x())), p.act(), p.holds(), p.feel()));
            return;
        }
    }

    /** Xa hơn chừng này (m) thì là gọi với, không phải đứng nói chuyện. */
    private static final double NEAR_ENOUGH = 3;

    /** Chỗ đứng của người đang đối đáp với vai chính, để máy quay ghé lại gần hai người; null là không ai ở đó. */
    public List<Double> facing() {
        Map<String, Object> said = talk().frame();
        if (said == null) return null;
        String who = String.valueOf(said.get("who")), id = String.valueOf(said.get("id")), key = speaker(id, who);
        String at = key.isEmpty() ? room.speaker(id) : key;
        return crowd.members().stream().filter(m -> m.key().equals(at)).findFirst().map(m -> m.hero().body().position())
                .map(p -> List.of(p.x(), p.y(), p.z())).orElse(null);
    }

    private static final Set<String> FRIENDS = Set.of("An", "Đức", "Linh");

    /** Khoá của người đang nói: bạn đi cùng thì đúng đứa đó, còn lại là người mình đang đứng trước mặt. */
    private String speaker(String talk, String who) {
        if (who.isEmpty()) return "";
        String near = tail.who(who);
        if (!near.isEmpty()) return near;
        String here = room.speaker(talk);
        Crowd.Member member = crowd.members().stream().filter(m -> m.key().equals(here)).findFirst().orElse(null);
        if (!FRIENDS.contains(who) || member != null && member.hero().actor().sheet().name().equals(who)) return here;
        // bối cảnh có cả đám ngồi đó: ai nói thì đúng người đó mấp máy, không chỉ người đứng tên đoạn nói
        return crowd.members().stream().filter(m -> room.fixed(m.key()) && m.hero().actor().sheet().name().equals(who)).map(Crowd.Member::key).findFirst().orElse("");
    }

    /** Dựng sẵn mấy hồ sơ này ở luồng nền; hồ sơ nào vừa đổi thì dựng lại. */
    private void rehearse(Set<String> ids) {
        DocumentStore documents = workspace.documents();
        if (crowdVersion != documents.version()) {
            crowdVersion = documents.version();
            crowd.forget(old -> old.catalog() != catalog || !documents.has(DocumentStore.CHARACTERS + old.sheet().id())
                    || !sheetText(documents.snapshot(), DocumentStore.CHARACTERS + old.sheet().id()).equals(old.sheet().source()));
        }
        ids.removeIf(id -> !documents.has(DocumentStore.CHARACTERS + id));
        crowd.prepare(ids, id -> {
            Map<String, String> texts = documents.snapshot();
            Catalog from = catalog;
            return () -> {
                Actor actor = new Actor(CharacterSheet.parse(sheetText(texts, DocumentStore.CHARACTERS + id), new HeadLibrary(root())), from, null);
                String style = DocumentStore.STYLE + "motion";
                Motion shared = texts.containsKey(style) ? Motion.read(JsonView.of(dev.paperstage.storage.Json.parse(texts.get(style)))) : Motion.STILL;
                actor.character().animator().motion(actor.sheet().data().has("motion") ? Motion.variant(actor.sheet().data().child("motion"), shared) : shared);
                return actor;
            };
        });
    }

    /** Người đứng nền của cắt cảnh (extras): đứng yên một chỗ, không nhìn theo ai. */
    private void standBehind() {
        List<Timeline.Extra> extras = cutscene.setting().extras();
        if (extras.isEmpty()) return;
        Set<String> ids = new java.util.LinkedHashSet<>();
        for (Timeline.Extra e : extras) ids.add(e.cast());
        rehearse(ids);
        List<Crowd.Place> places = new ArrayList<>();
        for (int i = 0; i < extras.size(); i++) {
            Timeline.Extra e = extras.get(i);
            if (cutscene.time() < e.from() || cutscene.time() >= e.until()) continue;
            places.add(new Crowd.Place("extra" + i, List.of(e.cast()), cutscene.start().add(new Vec3(e.x(), e.y(), 0)), 0, 0, e.face(), e.act(), Map.of(), e.feel()));
        }
        Vec3 away = new Vec3(1e5, 0, 0);
        crowd.tick(places, away, 1e6, r -> viewers == 0 || castSeen.contains(r.actor().sheet().id() + ":" + r.number()), (spot, walking) -> 0.0, TICK_SECONDS);
    }

    private String heroLine = "";

    private void standDown() {
        if (crowd.members().isEmpty()) return;
        crowd.clear();
        room.standIn(Set.of());
        markChanged();
    }

    private void summonThird(String id) {
        if (thirdId.equals(id)) return;
        thirdId = id;
        recast();
        if (!castError.isEmpty()) throw new IllegalArgumentException(castError);
    }

    /** Người chơi chọn một câu hay cử chỉ lúc cảnh đang đợi. */
    public String choose(String id) {
        if (cutscene == null || !cutscene.waiting()) throw new IllegalArgumentException("Chưa tới lúc chọn");
        var choice = cutscene.choices().stream().filter(c -> c.id().equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Không có lựa chọn '" + id + "'"));
        String full = DocumentStore.CUTSCENE + choice.next();
        if (!workspace.documents().has(full)) throw new IllegalArgumentException("Không có cắt cảnh '" + choice.next() + "'");
        Timeline timeline = Timeline.read(workspace.documents().view(full));
        CutscenePlayer next = new CutscenePlayer(choice.next(), timeline, cutscene.start());
        next.check(hero.actor(), partner.actor(), third.actor());
        next.follow(cutscene, stage);
        cutscene = next;
        lastSetting = timeline.setting();
        return choice.text();
    }

    private final CutscenePlayer.Stage stage = new CutscenePlayer.Stage() {
        @Override
        public Actor actor(int role) { return hero(role).actor(); }

        @Override
        public void step(int role, MoveInput move, double dt) { stepRole(role, move, dt); }

        @Override
        public void place(int role, Vec3 spot, double heading, double dt) { hero(role).glide(spot, heading, dt); }

        @Override
        public void rewind(int role, Vec3 start) {
            hero(role).rewind(start);
            hero(role).actor().restart();
        }

        @Override
        public void camera(double yaw, double pitch, double distance) { requestView("", "", yaw, pitch, distance, ""); }

        @Override
        public double cameraYaw() { return camera.yaw(); }

        @Override
        public Vec3 othersEyes(int viewer, int target) {
            Hero me = hero(viewer), other = hero(Math.clamp(target, 0, 2));
            if (me.actor() == null || other.actor() == null) return null;
            return me.toBody(other.fromBody(other.actor().eyes()));
        }
    };

    /** Chạy vật lý nhân vật một nhịp; lệnh hero.walk cũng dùng hàm này để thử mà không cần trình duyệt. */
    public void stepHero(MoveInput move) { stepRole(0, move); }

    /** Bàn dựng cử chỉ đang mở trên người vai nào. */
    private final GestureStudio gestures = new GestureStudio();
    public GestureStudio gestures() { return gestures; }

    private void stepRole(int role, MoveInput move) { stepRole(role, move, TICK_SECONDS); }

    private void stepRole(int role, MoveInput move, double dt) {
        if (gestures.open() && gestures.role() == role) gestures.tick(hero(role).actor(), TICK_SECONDS);
        hero(role).update(move, mapScene.collision(), dt);
        List<Double> area = role == 0 && room.active() ? room.area(workspace.map().backdrop().bounds()) : workspace.map().backdrop().bounds();
        hero(role).body().keepInside(area);
    }

    /** Áp dụng mọi thay đổi đang chờ. */
    public void refresh() {
        recast();
        loadRoom();
        repainted.forEach(atlas::refresh);
        repainted.clear();
        if (!dirty) return;
        dirty = false;
        revision++;
        atlas.prepare(workspace.library().all().stream().flatMap(m -> m.sheets().stream()).toList());
        Set<String> stagedProps = cutscene == null ? Set.of() : cutscene.props(); // đạo cụ của cắt cảnh: vẽ rời và luôn hiện
        Set<String> loose = new java.util.HashSet<>(room.loose()), unseen = new java.util.HashSet<>();
        if (mode != ViewMode.WORKSHOP) unseen.addAll(room.unseen(workspace.map().placements().stream().map(p -> p.id()).toList()));
        loose.addAll(stagedProps);
        unseen.removeAll(stagedProps);
        mapScene = new SceneRuntime("map:" + workspace.map().id(), workspace.map(), workspace.library(), mapScene, room.hidden(), loose, unseen);
        stageScene = new SceneRuntime("stage:" + workspace.selection().model(), workspace.stage(), workspace.library(), stageScene, Set.of(), Set.of(), Set.of());
        hero.bind(workspace.library());
    }

    /** Đọc lại data/room khi đổi map hay sửa dữ liệu. */
    private void loadRoom() {
        DocumentStore documents = workspace.documents();
        String map = workspace.map().id();
        if (roomVersion == documents.version() && roomMap.equals(map)) return;
        boolean moved = !roomMap.equals(map);
        roomVersion = documents.version();
        roomMap = map;
        String name = DocumentStore.ROOM + map;
        String acts = DocumentStore.BEHAVIOR + "acts";
        String plan = documents.has(name) ? DocumentStore.HOUSE + documents.view(name).text("house", "") : "";
        room.load(map, documents.has(name) ? documents.view(name) : null, documents.has(acts) ? documents.view(acts) : null,
                documents.has(plan) ? documents.view(plan) : null);
        room.forgetPoses();
        JsonView sheet = room.active() ? documents.view(name) : null;
        String who = sheet == null ? "" : DocumentStore.LIFE + sheet.text("life", "");
        boolean fresh = life.load(map + " " + who, documents.has(who) ? documents.view(who) : null, sheet);
        String tales = sheet == null ? "" : DocumentStore.STORY + sheet.text("story", "");
        story.load(map + " " + tales, documents.has(tales) ? documents.view(tales) : null);
        String show = sheet == null ? "" : DocumentStore.STREAM + sheet.text("stream", "");
        stream.load(map + " " + show, documents.has(show) ? documents.view(show) : null);
        traffic.load(sheet, workspace.library());
        if (fresh) resume();
        if (moved) respawn();
        dirty = true;
    }

    public SceneRuntime activeScene() {
        refresh();
        return mode == ViewMode.WORKSHOP ? stageScene : mapScene;
    }

    /** Các tờ giấy cần làm mờ; chỉ tính khi đang chơi. */
    public BitSet fadedSlots() {
        if (mode != ViewMode.PLAY || room.posed()) return new BitSet(); // ngồi, nằm thì máy quay đã chọn góc sẵn, không khoét đồ đạc
        CollisionWorld world = mapScene.collision();
        if (cutscene != null && cutscene.aim() != null) return new BitSet(); // máy quay đặt sẵn thì vật chắn là cố ý
        return OcclusionFinder.find(world, camera, hero.body().position());
    }

    public void beginStroke(Brush brush) {
        endStroke();
        history.begin();
        stroke = new BrushStroke(workspace.selectedSheet().paint(), workspace.selectedLayer(), brush);
    }

    public PixelRect extendStroke(double x, double y) {
        if (stroke == null) throw new IllegalArgumentException("Chưa bắt đầu nét cọ");
        return stroke.extendTo(new dev.paperstage.math.Vec2(x, y));
    }

    public void endStroke() {
        if (stroke == null) return;
        stroke.finish();
        stroke = null;
        markPainted(workspace.selectedModel(), workspace.selectedSheet().paint());
        history.commit("nét cọ", "");
    }

    public String undo() {
        History.Step step = history.undo();
        if (step == null) return "Không còn gì để hoàn tác";
        apply(step.before(), step);
        return "Đã hoàn tác: " + step.label();
    }

    public String redo() {
        History.Step step = history.redo();
        if (step == null) return "Không còn gì để làm lại";
        apply(step.after(), step);
        return "Đã làm lại: " + step.label();
    }

    /** Đưa dự án về trạng thái đã chụp; chỉ sửa và nướng lại những phần khác với hiện tại. */
    private void apply(ProjectState target, History.Step step) {
        ProjectState current = ProjectState.capture(workspace);
        for (ProjectState.ModelState model : target.models()) {
            if (current.models().contains(model)) continue;
            model.apply();
            model.sheets().forEach(s -> repainted.add(s.paint()));
        }
        for (PixelPatch patch : step.patches()) {
            repainted.add(patch.document());
            workspace.library().all().stream()
                    .filter(m -> m.sheets().stream().anyMatch(s -> s.paint() == patch.document()))
                    .forEach(PaperModel::touch);
        }
        String mapBefore = workspace.map().id();
        workspace.restore(target.models().stream().map(ProjectState.ModelState::model).toList(),
                target.maps().stream().map(ProjectState.MapState::apply).toList());
        workspace.documents().restore(target.documents());
        workspace.setLead(target.lead());
        if (!workspace.map().id().equals(mapBefore)) respawn();
        markChanged();
    }
}

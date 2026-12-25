package dev.paperstage.command;

import dev.paperstage.actor.Actor;
import dev.paperstage.actor.behavior.Behavior;
import dev.paperstage.actor.behavior.Expression;
import dev.paperstage.actor.behavior.FaceGroup;
import dev.paperstage.actor.behavior.FaceRig;
import dev.paperstage.actor.behavior.FaceTrack;
import dev.paperstage.actor.behavior.Look;
import dev.paperstage.actor.behavior.Performer;
import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.cutscene.CutscenePlayer;
import dev.paperstage.engine.Engine;
import dev.paperstage.math.Keyframes;
import dev.paperstage.storage.DocumentStore;
import dev.paperstage.storage.Inheritance;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/**
 * Cơ mặt: kéo từng cơ, ghi thành biểu cảm mới kế thừa biểu cảm đang đứng, đặt khung hình, xếp nhóm theo hoàn cảnh.
 * Bàn chỉnh trên trình duyệt cũng chỉ gửi đúng các lệnh này. who=partner là chỉnh người đi cùng.
 */
final class FaceCommands implements CommandGroup {
    private static final String EXPRESSIONS = DocumentStore.BEHAVIOR + "expressions";
    private static final String GROUPS = DocumentStore.BEHAVIOR + "groups";
    /** Hai khung hình gần nhau hơn mức này coi là một. */
    private static final double SAME_TIME = 0.02;

    @Override
    public String title() { return "Cơ mặt"; }

    @Override
    public List<Command> commands() {
        List<Command> all = new ArrayList<>(rigging());
        all.addAll(keyframes());
        all.addAll(groups());
        all.addAll(directing());
        return all;
    }

    private static List<Command> rigging() {
        return List.of(
                new Command("face.muscles", "face.muscles", "Mọi cơ mặt chỉnh được, mức thấp nhất, cao nhất và lúc nghỉ", (e, a) -> Arrays.stream(FaceChannel.values())
                        .map(c -> c.key + "  " + c.title + "  " + c.low() + " → " + c.high() + ", nghỉ " + c.rest()).collect(Collectors.joining("\n"))),
                new Command("face.base", "face.base <biểu cảm> [amount=1] [at=giây] [who=partner]", "Đặt gương mặt đứng trên một biểu cảm để chỉnh tiếp; các cơ đã ghim giữ nguyên", (e, a) -> {
                    Performer p = who(e, a).performer();
                    Expression base = catalog(e, a).expression(a.required(0, "mã biểu cảm"));
                    double amount = a.number("amount", 1), at = a.number("at", 0);
                    p.rig(p.rig() == null ? new FaceRig(base, amount, at) : p.rig().on(base, amount, at));
                    return "Đang chỉnh trên nền " + base.name();
                }),
                new Command("face.set", "face.set <cơ>=<mức | trái,phải>... [who=partner]", "Ghim một hay nhiều cơ mặt, ví dụ: face.set goMa=0.6 mo=1,0 (xem face.muscles)", (e, a) -> {
                    FaceRig rig = rig(e, a);
                    int count = 0;
                    for (FaceChannel c : FaceChannel.values()) {
                        if (!a.has(c.key)) continue;
                        String[] v = a.text(c.key, "").split(",");
                        if (v.length > 2) throw new IllegalArgumentException(c.key + " cần một số hoặc trái,phải");
                        rig.pin(c, CommandArgs.toNumber(v[0]), CommandArgs.toNumber(v[v.length - 1]));
                        count++;
                    }
                    if (count == 0) throw new IllegalArgumentException("Chưa có cơ nào, ví dụ: face.set goMa=0.6. Gõ face.muscles để xem tên");
                    return "Đã ghim " + count + " cơ";
                }),
                new Command("face.free", "face.free <cơ|all> [who=partner]", "Thả một cơ về mức của biểu cảm nền", (e, a) -> {
                    String key = a.optional(0, "all");
                    if (key.equals("all")) rig(e, a).freeAll();
                    else rig(e, a).free(FaceChannel.of(key));
                    return "Đã thả";
                }),
                new Command("face.off", "face.off [who=partner]", "Thôi chỉnh, trả gương mặt lại cho diễn viên", (e, a) -> {
                    who(e, a).performer().rig(null);
                    return "Đã thôi chỉnh";
                }),
                new Command("face.state", "face.state [who=partner]", "Gương mặt đang ra sao (JSON): nền, mức từng cơ, cơ đang ghim, nhóm đang chạy", (e, a) -> state(who(e, a).performer())),
                new Command("face.save", "face.save <mã> [name=\"Tên\"] [who=partner]", "Ghi gương mặt đang chỉnh thành biểu cảm. Mã mới thì kế thừa biểu cảm nền, chỉ ghi các cơ đã đổi (nhớ save để lưu ra đĩa)", (e, a) -> {
                    String id = code(a.required(0, "mã biểu cảm"));
                    FaceRig rig = rig(e, a);
                    if (rig.base().track() != null) throw new IllegalArgumentException("Biểu cảm " + rig.base().id() + " có khung hình, dùng face.key để ghi vào từng khung");
                    String name = a.text("name", "");
                    boolean known = e.workspace().documents().view(EXPRESSIONS).has(id);
                    edit(e, EXPRESSIONS, all -> {
                        Map<String, Object> own = child(all, id);
                        Map<String, Object> muscles = new LinkedHashMap<>();
                        double amount = rig.amount();
                        if (id.equals(rig.base().id())) { // chỉnh tiếp chính nó: mức chung mới nhân vào mức chung và mức riêng đã có
                            muscles.putAll(child(own, "muscles"));
                            if (amount != 1) muscles.replaceAll((key, old) -> level(rig.look(), FaceChannel.of(key)));
                            amount *= JsonView.of(own).number("amount", 1);
                        } else {
                            if (rig.base().base().equals(id)) throw new IllegalArgumentException(rig.base().id() + " đang kế thừa " + id + ", không đổi ngược lại được");
                            for (String key : List.of("facs", "extra", "muscles", "amount", "posture", "keys", "loop")) own.remove(key);
                            own.put(Inheritance.BASE, rig.base().id());
                        }
                        muscles.putAll(rig.muscles());
                        if (!name.isEmpty() || !own.containsKey("name")) own.put("name", name.isEmpty() ? id : name);
                        if (amount != 1) own.put("amount", round(amount));
                        else own.remove("amount");
                        if (!muscles.isEmpty()) own.put("muscles", muscles);
                        all.put(id, own);
                    });
                    who(e, a).performer().rig(new FaceRig(catalog(e, a).expression(id), 1, 0));
                    return (known ? "Đã sửa biểu cảm " : "Đã tạo biểu cảm ") + id;
                }),
                new Command("face.delete", "face.delete <mã>", "Xóa một biểu cảm; còn chỗ nào dùng thì báo và không xóa", (e, a) -> {
                    String id = a.required(0, "mã biểu cảm");
                    known(e, id);
                    for (int role = 0; role < 2; role++) {
                        Actor actor = e.hero(role).actor();
                        if (actor != null && actor.performer().rig() != null && actor.performer().rig().base().id().equals(id)) actor.performer().rig(null);
                    }
                    edit(e, EXPRESSIONS, all -> all.remove(id));
                    return "Đã xóa " + id;
                }));
    }

    private static List<Command> keyframes() {
        return List.of(
                new Command("face.key", "face.key <mã> t=<giây> [ease=smooth] [face=<biểu cảm có sẵn>] [amount=1] [who=partner]", "Đặt gương mặt đang chỉnh, hoặc một biểu cảm có sẵn, làm khung hình của biểu cảm ở giây đó; các khung tự nối mượt", (e, a) -> {
                    String id = code(a.required(0, "mã biểu cảm"));
                    double t = time(a);
                    String face = a.text("face", "");
                    if (face.equals(id)) throw new IllegalArgumentException("Khung hình không thể lấy chính " + id);
                    FaceRig rig = face.isEmpty() ? rig(e, a) : new FaceRig(catalog(e, a).expression(face), a.number("amount", 1), 0);
                    Map<String, Object> key = key(t, a);
                    boolean own = id.equals(rig.base().id());
                    if (own) key.put("muscles", rig.look().difference(rig.base().still()));
                    else {
                        if (rig.base().track() != null) throw new IllegalArgumentException("Nền " + rig.base().id() + " đã có khung hình, chọn một biểu cảm đứng yên làm khung");
                        pose(key, rig);
                    }
                    edit(e, EXPRESSIONS, all -> {
                        Map<String, Object> mine = child(all, id);
                        if (mine.isEmpty()) {
                            mine.put("name", id);
                            mine.put(Inheritance.BASE, rig.base().id());
                        }
                        place(mine, "keys", key);
                        all.put(id, mine);
                    });
                    who(e, a).performer().rig(new FaceRig(catalog(e, a).expression(id), 1, t));
                    return "Đã đặt khung hình " + t + " giây của " + id;
                }),
                new Command("face.unkey", "face.unkey <mã> t=<giây>", "Bỏ khung hình của biểu cảm ở giây đó", (e, a) -> {
                    String id = a.required(0, "mã biểu cảm");
                    double t = time(a);
                    known(e, id);
                    edit(e, EXPRESSIONS, all -> {
                        Map<String, Object> mine = child(all, id);
                        drop(mine, "keys", t);
                        if (!mine.containsKey("keys")) mine.remove("loop");
                        all.put(id, mine);
                    });
                    return "Đã bỏ khung hình " + t + " giây";
                }),
                new Command("face.loop", "face.loop <mã> <giây|0>", "Lặp lại các khung hình, cả vòng dài bấy nhiêu giây; 0 là chạy một lượt", (e, a) -> {
                    String id = a.required(0, "mã biểu cảm");
                    double seconds = CommandArgs.toNumber(a.required(1, "số giây"));
                    known(e, id);
                    edit(e, EXPRESSIONS, all -> {
                        Map<String, Object> mine = child(all, id);
                        if (seconds > 0) mine.put("loop", seconds);
                        else mine.remove("loop");
                        all.put(id, mine);
                    });
                    return seconds > 0 ? "Lặp mỗi " + seconds + " giây" : "Chạy một lượt";
                }),
                new Command("face.play", "face.play <mã> [who=partner]", "Thôi chỉnh và diễn biểu cảm từ khung hình đầu", (e, a) -> {
                    Performer p = who(e, a).performer();
                    String id = catalog(e, a).expression(a.required(0, "mã biểu cảm")).id();
                    p.rig(null);
                    Performer.Outcome out = p.perform(id);
                    if (!out.done()) throw new IllegalArgumentException("Chưa diễn được: " + out.reason());
                    p.replay();
                    return "Đang diễn " + id;
                }));
    }

    private static List<Command> groups() {
        return List.of(
                new Command("face.group", "face.group <nhóm>|off [who=partner]", "Cho diễn viên tự đổi qua lại các vẻ mặt của một nhóm; off là chỉ theo bối cảnh", (e, a) -> {
                    String id = a.required(0, "tên nhóm hoặc off");
                    who(e, a).performer().group(id.equals("off") ? "" : id);
                    return id.equals("off") ? "Nhóm chỉ bật theo bối cảnh" : "Đang dùng nhóm " + id;
                }),
                new Command("face.groups", "face.groups", "Liệt kê nhóm biểu cảm và hoàn cảnh tự bật", (e, a) -> e.catalog().groups().stream()
                        .map(g -> g.id() + "  " + g.name() + (g.when().isEmpty() ? "" : "  [khi " + g.when().stream().map(s -> s.name().toLowerCase()).collect(Collectors.joining(" + ")) + "]")
                                + "  " + g.picks().stream().map(p -> p.face().id()).collect(Collectors.joining(", "))).collect(Collectors.joining("\n"))),
                new Command("face.join", "face.join <nhóm> <biểu cảm> [weight=1] [talk=on|off|any] [name=\"Tên nhóm\"]", "Thêm biểu cảm vào nhóm (nhóm chưa có thì tạo). talk: chỉ dùng lúc đang nói hay lúc im", (e, a) -> {
                    String id = code(a.required(0, "tên nhóm")), face = a.required(1, "mã biểu cảm"), talk = a.text("talk", "any"), name = a.text("name", "");
                    if (!List.of("on", "off", "any").contains(talk)) throw new IllegalArgumentException("talk là on, off hoặc any");
                    double weight = a.number("weight", 1);
                    edit(e, GROUPS, all -> {
                        Map<String, Object> mine = child(all, id);
                        if (!name.isEmpty() || !mine.containsKey("name")) mine.put("name", name.isEmpty() ? id : name);
                        List<Object> faces = list(mine, "faces");
                        faces.removeIf(f -> JsonView.of(f).text("face", "").equals(face));
                        Map<String, Object> pick = new LinkedHashMap<>(Map.of("face", face));
                        if (weight != 1) pick.put("weight", weight);
                        if (!talk.equals("any")) pick.put("talk", talk.equals("on"));
                        faces.add(pick);
                        mine.put("faces", faces);
                        all.put(id, mine);
                    });
                    return "Nhóm " + id + " có thêm " + face;
                }),
                new Command("face.leave", "face.leave <nhóm> [biểu cảm]", "Bỏ một biểu cảm khỏi nhóm; không ghi biểu cảm thì xóa cả nhóm", (e, a) -> {
                    String id = e.catalog().group(a.required(0, "tên nhóm")).id(), face = a.optional(1, "");
                    edit(e, GROUPS, all -> {
                        if (face.isEmpty()) {
                            all.remove(id);
                            return;
                        }
                        Map<String, Object> mine = child(all, id);
                        List<Object> faces = list(mine, "faces");
                        if (!faces.removeIf(f -> JsonView.of(f).text("face", "").equals(face))) throw new IllegalArgumentException("Nhóm không có " + face);
                        mine.put("faces", faces);
                        all.put(id, mine);
                    });
                    return face.isEmpty() ? "Đã xóa nhóm " + id : "Đã bỏ " + face;
                }),
                new Command("face.when", "face.when <nhóm> <BỐI_CẢNH,...|none> [hold=từ,tới]", "Nhóm tự bật khi đủ các bối cảnh này; hold: mỗi vẻ mặt giữ bao nhiêu giây", (e, a) -> {
                    String id = e.catalog().group(a.required(0, "tên nhóm")).id(), when = a.required(1, "bối cảnh hoặc none"), hold = a.text("hold", "");
                    edit(e, GROUPS, all -> {
                        Map<String, Object> mine = child(all, id);
                        mine.put("when", when.equals("none") ? List.of() : List.of(when.split(",")));
                        if (!hold.isEmpty()) mine.put("hold", Arrays.stream(hold.split(",")).map(CommandArgs::toNumber).toList());
                        all.put(id, mine);
                    });
                    return "Đã đặt hoàn cảnh cho nhóm " + id;
                }));
    }

    private static List<Command> directing() {
        return List.of(
                new Command("cut.new", "cut.new <tên> [seconds=6]", "Tạo một cắt cảnh trống", (e, a) -> {
                    String name = DocumentStore.CUTSCENE + a.required(0, "tên cắt cảnh");
                    if (!name.matches("cutscene/[a-z0-9_]+")) throw new IllegalArgumentException("Tên cắt cảnh chỉ gồm chữ thường không dấu, số và _");
                    if (e.workspace().documents().has(name)) throw new IllegalArgumentException("Đã có cắt cảnh này");
                    double seconds = a.number("seconds", 6);
                    e.editDocuments(() -> e.workspace().documents().put(name, Json.object("seconds", seconds)));
                    return "Đã tạo " + name;
                }),
                new Command("cut.face", "cut.face [biểu cảm|off] [t=giây] [amount=1] [ease=smooth] [who=partner]",
                        "Đặt khóa nét mặt vào cắt cảnh đang phát: biểu cảm ghi tên, hoặc gương mặt đang chỉnh; off là trả mặt lại cho diễn viên", (e, a) -> {
                    CutscenePlayer p = player(e);
                    double t = Math.round(a.number("t", p.time()) * 100) / 100.0;
                    String face = a.optional(0, "");
                    Map<String, Object> key = key(t, a);
                    if (face.equals("off")) key.put("face", "");
                    else if (!face.isEmpty()) {
                        key.put("face", catalog(e, a).expression(face).id());
                        if (a.number("amount", 1) != 1) key.put("amount", a.number("amount", 1));
                    } else {
                        FaceRig rig = who(e, a).performer().rig();
                        if (rig == null) throw new IllegalArgumentException("Ghi mã biểu cảm, hoặc chỉnh cơ mặt trước (face.set)");
                        if (rig.base().track() == null) pose(key, rig);
                        else {
                            key.put("face", rig.base().id());
                            key.put("muscles", rig.look().difference(rig.base().still()));
                        }
                    }
                    direct(e, a, p.name(), lane -> place(lane, "faces", key));
                    e.reloadCutscene(t);
                    return "Đã đặt khóa nét mặt ở giây " + t;
                }),
                new Command("cut.unface", "cut.unface t=<giây> [who=partner]", "Bỏ khóa nét mặt ở giây đó", (e, a) -> {
                    CutscenePlayer p = player(e);
                    double t = time(a), now = p.time();
                    direct(e, a, p.name(), lane -> drop(lane, "faces", t));
                    e.reloadCutscene(now);
                    return "Đã bỏ khóa nét mặt ở giây " + t;
                }));
    }

    private static Object level(Look look, FaceChannel c) { return Look.json(look.face().get(c, 0), look.face().get(c, 1)); }

    private static String state(Performer p) {
        FaceRig rig = p.rig();
        Expression base = rig == null ? p.mood() : rig.base();
        Look look = p.look();
        FaceTrack track = base.track();
        FaceGroup group = p.group();
        Map<String, Object> values = new LinkedHashMap<>();
        for (FaceChannel c : FaceChannel.values()) values.put(c.key, List.of(round(look.face().get(c, 0)), round(look.face().get(c, 1))));
        return Json.write(Json.object("rig", rig != null, "base", base.id(), "name", base.name(), "amount", rig == null ? 1 : rig.amount(),
                "time", round(rig == null ? p.moodAge() : rig.time()), "end", track == null ? 0 : track.end(), "loop", track == null ? 0 : track.loop(),
                "values", values, "pins", rig == null ? List.of() : List.copyOf(rig.muscles().keySet()), "group", group == null ? "" : group.id()));
    }

    private static Map<String, Object> key(double t, CommandArgs a) {
        Map<String, Object> key = new LinkedHashMap<>();
        key.put("t", t);
        String ease = a.text("ease", "smooth");
        Keyframes.Ease.named(ease);
        if (!ease.equals("smooth")) key.put("ease", ease);
        return key;
    }

    /** Gương mặt đang chỉnh, ghi theo kiểu kế thừa: biểu cảm nền, mạnh nhẹ, và chỉ các cơ đã đổi. */
    private static void pose(Map<String, Object> key, FaceRig rig) {
        key.put("face", rig.base().id());
        if (rig.amount() != 1) key.put("amount", rig.amount());
        if (!rig.muscles().isEmpty()) key.put("muscles", rig.muscles());
    }

    private static void place(Map<String, Object> owner, String list, Map<String, Object> key) {
        List<Object> keys = list(owner, list);
        double t = (Double) key.get("t");
        keys.removeIf(k -> near(k, t));
        keys.add(key);
        keys.sort(Comparator.comparingDouble(k -> JsonView.of(k).number("t", 0)));
        owner.put(list, keys);
    }

    private static void drop(Map<String, Object> owner, String list, double t) {
        List<Object> keys = list(owner, list);
        if (!keys.removeIf(k -> near(k, t))) throw new IllegalArgumentException("Không có khung hình nào ở giây " + t);
        if (keys.isEmpty()) owner.remove(list);
        else owner.put(list, keys);
    }

    private static boolean near(Object key, double t) { return Math.abs(JsonView.of(key).number("t", 0) - t) < SAME_TIME; }

    /** Sửa đường thời gian của vai chính, hoặc mục partner nếu who=partner. */
    private static void direct(Engine e, CommandArgs a, String name, Consumer<Map<String, Object>> change) {
        boolean partner = role(a) == 1;
        edit(e, DocumentStore.CUTSCENE + name, tree -> {
            if (!partner) {
                change.accept(tree);
                return;
            }
            if (!tree.containsKey("partner")) throw new IllegalArgumentException("Cắt cảnh này không có người diễn cùng");
            Map<String, Object> lane = child(tree, "partner");
            change.accept(lane);
            tree.put("partner", lane);
        });
    }

    @SuppressWarnings("unchecked")
    private static void edit(Engine engine, String name, Consumer<Map<String, Object>> change) {
        DocumentStore docs = engine.workspace().documents();
        Map<String, Object> tree = new LinkedHashMap<>((Map<String, Object>) docs.tree(name));
        change.accept(tree);
        engine.editDocuments(() -> docs.put(name, tree));
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> child(Map<String, Object> owner, String key) {
        return owner.get(key) instanceof Map<?, ?> m ? new LinkedHashMap<>((Map<String, Object>) m) : new LinkedHashMap<>();
    }

    private static List<Object> list(Map<String, Object> owner, String key) {
        return owner.get(key) instanceof List<?> l ? new ArrayList<>(l) : new ArrayList<>();
    }

    private static String code(String id) {
        if (!id.matches("[A-Za-z0-9_]+")) throw new IllegalArgumentException("Mã chỉ gồm chữ không dấu, số và _");
        return id;
    }

    private static void known(Engine e, String id) {
        if (!e.workspace().documents().view(EXPRESSIONS).has(id)) throw new IllegalArgumentException("Không có biểu cảm '" + id + "'");
    }

    private static double time(CommandArgs a) {
        if (!a.has("t")) throw new IllegalArgumentException("Thiếu t=<giây>");
        double t = a.number("t", 0);
        if (t < 0 || t > 600) throw new IllegalArgumentException("t từ 0 tới 600 giây");
        return Math.round(t * 100) / 100.0;
    }

    private static int role(CommandArgs a) {
        String who = a.text("who", "");
        if (!List.of("", "hero", "partner").contains(who)) throw new IllegalArgumentException("who là hero hoặc partner");
        return who.equals("partner") ? 1 : 0;
    }

    private static Actor who(Engine e, CommandArgs a) {
        Actor actor = e.hero(role(a)).actor();
        if (actor == null) throw new IllegalArgumentException("Chưa có diễn viên, gõ: hero.character detective");
        return actor;
    }

    private static dev.paperstage.actor.behavior.Catalog catalog(Engine e, CommandArgs a) { return who(e, a).catalog(); }

    /** Bàn chỉnh của diễn viên; chưa mở thì mở ngay trên vẻ mặt đang có. */
    private static FaceRig rig(Engine e, CommandArgs a) {
        Performer p = who(e, a).performer();
        if (p.rig() == null) p.rig(new FaceRig(p.mood(), 1, p.moodAge()));
        return p.rig();
    }

    private static CutscenePlayer player(Engine e) {
        if (e.cutscene() == null) throw new IllegalArgumentException("Chưa phát cắt cảnh nào, gõ: cut.play <tên>");
        return e.cutscene();
    }

    private static double round(double v) { return Math.round(v * 100) / 100.0; }
}

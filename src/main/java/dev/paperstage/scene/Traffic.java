package dev.paperstage.scene;

import dev.paperstage.animation.Animator;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.ModelLibrary;
import dev.paperstage.model.PaperModel;
import dev.paperstage.storage.JsonView;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

/**
 * Xe và người qua lại ngoài phố, đọc từ mục "traffic" của data/room/&lt;map&gt;:
 * mỗi làn có đường gấp khúc (path), các mô hình thay phiên (models), số lượt (count), tốc độ (speed, m/giây).
 * Ai cũng né nhân vật: thấy đứng chắn thì chậm lại rồi lách sang một bên, và không húc đuôi người đi trước.
 */
public final class Traffic {
    /** Một bóng đang có trong tầm nhìn, sẵn sàng để vẽ. */
    public record Passer(String id, PaperModel model, Affine[] frames, Vec3 at) { }

    /** front: hướng mũi của mô hình lúc chưa xoay, tính bằng độ. wide: khoảng chừa ngang khi lách. */
    private record Lane(double[][] path, double length, double speed, double front, double wide, double look, String until, List<String> cast) { }

    private static final class Rider {
        final String id;
        final Lane lane;
        final PaperModel model;
        final Animator animator;
        final double keen;
        double at, pace, side, yaw;
        Vec3 spot = Vec3.ZERO;

        Rider(String id, Lane lane, PaperModel model, String clip, double at, double keen) {
            this.id = id;
            this.lane = lane;
            this.model = model;
            this.at = at;
            this.keen = keen;
            this.pace = lane.speed * keen;
            this.animator = new Animator(model, clip, at);
            double[] p = along(lane, at);
            yaw = p[2];
            spot = new Vec3(p[0], p[1], 0);
        }
    }

    private Object source = List.of();
    private List<List<Rider>> lanes = List.of();

    /** Cùng dữ liệu thì giữ nguyên người đang đi, chỉ dựng lại khi đổi map hoặc sửa file. */
    public void load(JsonView room, ModelLibrary library) {
        List<JsonView> wanted = room == null ? List.of() : room.children("traffic");
        List<?> raw = wanted.stream().map(JsonView::map).toList();
        if (raw.equals(source)) return;
        source = raw;
        lanes = new ArrayList<>();
        for (JsonView w : wanted) {
            double[][] path = w.list("path").stream().map(p -> ((List<?>) p).stream().mapToDouble(v -> ((Number) v).doubleValue()).toArray()).toArray(double[][]::new);
            double length = 0;
            for (int i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
            Lane lane = new Lane(path, length, w.number("speed", 4), w.number("front", 180), w.number("wide", 0.8), w.number("look", 3), w.text("until", ""),
                    w.has("cast") ? w.list("cast").stream().map(String::valueOf).toList() : List.of());
            // mô hình chưa dựng thì bỏ qua, làn vẫn chạy với những mô hình còn lại
            List<PaperModel> models = w.list("models").stream().map(m -> library.find(String.valueOf(m))).filter(java.util.Objects::nonNull).toList();
            if (models.isEmpty()) continue;
            int count = (int) w.number("count", 4);
            List<Rider> riders = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                double jitter = ((i * 37 + 11) % 23) / 23.0;
                riders.add(new Rider(w.text("id", "lan") + "_" + i, lane, models.get(i % models.size()), w.text("clip", ""),
                        (i + 0.7 * jitter) * length / count, 0.88 + 0.24 * jitter));
            }
            lanes.add(riders);
        }
    }

    /** hush: đang có người nói chuyện, ai chưa tới thì đứng chờ ngoài khung hình, như đoàn phim chặn đường. */
    public void tick(Vec3 hero, boolean hush, double dt) {
        for (List<Rider> lane : lanes) for (Rider r : lane) step(r, lane, hero, hush, dt);
    }

    private static void step(Rider r, List<Rider> lane, Vec3 hero, boolean hush, double dt) {
        Lane l = r.lane;
        double[] p = along(l, r.at);
        double c = Math.cos(Math.toRadians(p[2])), s = Math.sin(Math.toRadians(p[2]));
        double dx = hero.x() - p[0], dy = hero.y() - p[1], ahead = dx * c + dy * s, across = -dx * s + dy * c;
        double wish = l.speed * r.keen, aside = 0;
        if (ahead > -1.4 && ahead < l.look + 0.6 && Math.abs(across) < l.wide) {
            aside = across > 0 ? across - l.wide : across + l.wide;
            boolean clear = Math.abs(across - r.side) > l.wide * 0.75;
            if (!clear) wish *= ahead < l.look * 0.45 && ahead > 0 ? 0.08 : 0.35;
        }
        if (hush && ahead > 9 && ahead < 15) wish = 0;
        for (Rider o : lane) {
            double gap = o == r ? l.length : ((o.at - r.at) % l.length + l.length) % l.length;
            if (gap > 0.01 && gap < l.look) wish = Math.min(wish, o.pace * 0.9);
        }
        r.pace += (wish - r.pace) * (1 - Math.exp(-dt * (wish < r.pace ? 5 : 1.6)));
        // lách ngang phải ăn theo đà đi tới, đứng yên thì không trượt ngang
        r.side += Math.clamp(aside - r.side, -r.pace * 0.55 * dt - 0.12 * dt, r.pace * 0.55 * dt + 0.12 * dt);
        r.at = (r.at + r.pace * dt) % l.length;
        r.animator.advance(dt * r.pace / l.speed);
        double[] q = along(l, r.at);
        double turn = ((q[2] - r.yaw) % 360 + 540) % 360 - 180;
        r.yaw += turn * (1 - Math.exp(-dt * 7));
        double cq = Math.cos(Math.toRadians(q[2])), sq = Math.sin(Math.toRadians(q[2]));
        r.spot = new Vec3(q[0] - sq * r.side, q[1] + cq * r.side, 0);
    }

    /** {x, y, hướng đi theo độ} ở quãng đường at. */
    private static double[] along(Lane lane, double at) {
        double left = at;
        for (int i = 1; ; i++) {
            double[] a = lane.path[i - 1], b = lane.path[i];
            double dx = b[0] - a[0], dy = b[1] - a[1], step = Math.hypot(dx, dy);
            if (left <= step || i == lane.path.length - 1) {
                double t = step == 0 ? 0 : Math.min(1, left / step);
                return new double[]{a[0] + dx * t, a[1] + dy * t, Math.toDegrees(Math.atan2(dy, dx))};
            }
            left -= step;
        }
    }

    /** Những người đi bộ đang trong tầm mà làn của họ có người thật để đóng ("cast"). */
    public List<Crowd.Place> strollers(Vec3 here, double sight, Predicate<String> knows) {
        List<Crowd.Place> out = new ArrayList<>();
        for (List<Rider> lane : lanes) for (Rider r : lane) {
            if (r.lane.cast.isEmpty() || !r.lane.until.isEmpty() && knows.test(r.lane.until)) continue;
            if (Math.hypot(r.spot.x() - here.x(), r.spot.y() - here.y()) > sight) continue;
            double yaw = Math.toRadians(r.yaw);
            out.add(new Crowd.Place(r.id, r.lane.cast, r.spot, Math.cos(yaw) * r.pace, Math.sin(yaw) * r.pace, null, "", Map.of(), ""));
        }
        return out;
    }

    /** Mọi hồ sơ mà các làn có thể gọi tới. */
    public java.util.Set<String> cast() {
        java.util.Set<String> out = new java.util.LinkedHashSet<>();
        for (List<Rider> lane : lanes) if (!lane.isEmpty()) out.addAll(lane.getFirst().lane.cast);
        return out;
    }

    /** Làn có "until" thì tới mốc đó là vắng hẳn. */
    public List<Passer> near(Vec3 here, double sight, Predicate<String> knows) {
        List<Passer> out = new ArrayList<>();
        for (List<Rider> lane : lanes) for (Rider r : lane) {
            if (!r.lane.until.isEmpty() && knows.test(r.lane.until)) continue;
            if (Math.hypot(r.spot.x() - here.x(), r.spot.y() - here.y()) > sight) continue;
            out.add(new Passer(r.id, r.model, r.animator.pose().solve(r.model, Affine.placement(r.spot, r.yaw - r.lane.front, 1)), r.spot));
        }
        return out;
    }
}

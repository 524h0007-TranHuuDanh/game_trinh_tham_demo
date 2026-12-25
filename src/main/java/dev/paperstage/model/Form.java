package dev.paperstage.model;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Noise;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;

import java.util.List;

/**
 * Hình khối của tờ giấy khi không còn phẳng. Các phép chồng lên nhau theo thứ tự:
 * đi theo đường cong (path) hoặc cuộn tròn (bend), rồi phồng (puff), nhăn (crease) và gấp nếp (wave).
 *
 * @param puff        phồng tối đa, mét; mặt cong một phần tư hình tròn tính từ mép
 * @param soft        bề rộng phần bo tròn sát mép, mét; 0 là bo tới tận giữa (gối), nhỏ là khối bo góc (nệm)
 * @param crease      độ nhô của nếp nhăn vải, mét
 * @param creaseSize  khoảng cách giữa các nếp nhăn, mét
 * @param creaseAngle hướng nếp nhăn, độ
 * @param wave        biên độ nếp gấp đều (rèm), mét
 * @param waves       số nếp gấp theo bề ngang
 * @param bend        cuộn quanh trục đứng, độ; 360 là ống kín
 * @param taper       bề ngang ở đỉnh so với đáy: 0.8 là thon lên, 1.2 là loe
 * @param path        đường cong tờ giấy chạy theo, tính theo trục của mô hình
 * @param tube        true: cuộn thành ống dọc đường cong; false: dải phẳng
 * @param side        hướng bề ngang của dải
 */
public record Form(double puff, double soft, double crease, double creaseSize, double creaseAngle, double wave, double waves,
                   double bend, double taper, List<Vec3> path, boolean tube, Vec3 side) {
    public static final Form FLAT = new Form(0, 0, 0, 0.3, 0, 0, 0, 0, 1, List.of(), false, Vec3.ZERO);
    private static final double STEP = 1e-3;

    public boolean isFlat() { return equals(FLAT); }

    public Surface on(Polygon2 outline, Rotation rotation) { return new Surface(outline, rotation.at(Vec3.ZERO)); }

    /** Đường cong trơn qua các điểm cho trước. */
    public static Vec3 along(List<Vec3> path, double t) {
        int last = path.size() - 1;
        double at = Math.clamp(t, 0.0, 1.0) * last;
        int i = Math.min((int) at, last - 1);
        double k = at - i;
        Vec3 b = path.get(i), c = path.get(i + 1);
        Vec3 a = i > 0 ? path.get(i - 1) : b.scale(2).sub(c), d = i + 2 <= last ? path.get(i + 2) : c.scale(2).sub(b);
        return b.scale(2).add(c.sub(a), k).add(a.scale(2).sub(b.scale(5)).add(c.scale(4)).sub(d), k * k)
                .add(b.scale(3).sub(a).sub(c.scale(3)).add(d), k * k * k).scale(0.5);
    }

    public static double length(List<Vec3> path) {
        double sum = 0;
        for (int i = 0; i < 64; i++) sum += along(path, i / 64.0).distance(along(path, (i + 1) / 64.0));
        return sum;
    }

    /** Mặt cong của một tờ cụ thể, tính trong tọa độ cục bộ của tờ (n là phía nhìn thấy). */
    public final class Surface {
        private static final int SAMPLES = 96;
        private final Polygon2 outline;
        private final double width, height, middle, rounding;
        private final Vec3[] centers, across, facing;

        private Surface(Polygon2 outline, Affine axes) {
            this.outline = outline;
            width = outline.maxX() - outline.minX();
            height = outline.maxY() - outline.minY();
            middle = (outline.minX() + outline.maxX()) / 2;
            rounding = soft > 0 ? soft : Math.min(width, height) / 2;
            boolean curved = path.size() > 1;
            centers = new Vec3[curved ? SAMPLES + 1 : 0];
            across = new Vec3[centers.length];
            facing = new Vec3[centers.length];
            Vec3 previous = null;
            for (int i = 0; i < centers.length; i++) {
                double t = (double) i / SAMPLES;
                Vec3 along = along(path, Math.min(1, t + 0.004)).sub(along(path, Math.max(0, t - 0.004))).normalized();
                Vec3 seed = previous != null && tube ? previous : side.length() > 0 ? side
                        : Math.abs(along.z()) > 0.95 ? new Vec3(0, 1, 0) : along.cross(new Vec3(0, 0, 1)).scale(-1);
                Vec3 u = seed.perpendicularTo(along);
                previous = u;
                centers[i] = axes.toLocal(along(path, t));
                across[i] = axes.localDirection(u);
                facing[i] = axes.localDirection(u.cross(along));
            }
        }

        /** Độ dài cạnh lưới tối đa theo hai phương quanh một điểm: chỗ cong gắt thì chia nhỏ. */
        public Vec2 detail(double u, double v) {
            double x = Math.max(width / 6, 0.03), y = Math.max(height / 6, 0.03);
            if (tube && path.size() > 1) {
                // Hai đầu bo tròn cần vòng dày, giữa thân thưa theo số khúc cong.
                double r = width / (2 * Math.PI), end = Math.min(v - outline.minY(), outline.maxY() - v);
                double body = path.size() == 2 ? height : height / (path.size() - 1) / 3;
                double ring = end < r ? r * (0.2 + 0.5 * end / r) : Math.max(body, r * 0.7);
                double fold = crease == 0 ? Double.POSITIVE_INFINITY : creaseSize / 3;
                if (r < 0.03) ring = Math.max(ring, r * 0.8); // dây, song sắt: nhìn từ xa, chia thô là đủ tròn
                return new Vec2(Math.min(width / (r < 0.012 ? 4 : r < 0.03 ? 6 : 12), fold), Math.min(ring, fold));
            }
            if (path.size() > 1) y = Math.min(y, height / (4 * (path.size() - 1)));
            if (bend != 0) x = width / Math.max(4, Math.abs(bend) / 18);
            if (wave != 0) x = Math.min(x, width / Math.max(1, waves) / 7);
            if (crease != 0) {
                x = Math.min(x, creaseSize / 5);
                y = Math.min(y, creaseSize / 5);
            }
            if (puff != 0) {
                double near = rim(u, v), fine = near < rounding ? Math.max(0.006, rounding * (0.18 + 0.5 * near / rounding)) : Double.POSITIVE_INFINITY;
                x = Math.min(x, fine);
                y = Math.min(y, fine);
            }
            return new Vec2(x, y);
        }

        public Vec3 at(double u, double v) {
            double t = height == 0 ? 0 : (v - outline.minY()) / height, k = 1 + (taper - 1) * t, x = (u - middle) * k;
            double lift = lift(u, v, t);
            if (centers.length > 0) {
                double s = Math.clamp(t, 0.0, 1.0) * SAMPLES;
                int i = Math.min((int) s, SAMPLES - 1);
                double f = s - i;
                Vec3 c = centers[i].lerp(centers[i + 1], f), a = across[i].lerp(across[i + 1], f), n = facing[i].lerp(facing[i + 1], f);
                if (!tube) return c.add(a, x).add(n, lift);
                double r = width / (2 * Math.PI), end = Math.min(t, 1 - t) * height / r;
                double cap = end < 1 ? Math.sqrt(Math.max(0, 1 - (1 - end) * (1 - end))) : 1, angle = (u - middle) / r;
                double reach = (r * k + lift) * cap;
                return c.add(a, Math.sin(angle) * reach).add(n, Math.cos(angle) * reach);
            }
            if (bend != 0) {
                double r = width / Math.toRadians(bend), angle = (u - middle) / r;
                return new Vec3(middle + Math.sin(angle) * (r * k + lift), v, Math.cos(angle) * (r * k + lift) - r);
            }
            return new Vec3(middle + x, v, lift);
        }

        public Vec3 normal(double u, double v) {
            double e = Math.min(STEP, Math.min(width, height) / 50);
            Vec3 n = at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e)));
            return n.length() < 1e-14 ? new Vec3(0, 0, 1) : n.normalized();
        }

        private double lift(double u, double v, double t) {
            double out = 0, dome = 1;
            if (puff != 0 || crease != 0) {
                double inside = Math.min(1, rim(u, v) / rounding);
                dome = Math.sqrt(1 - (1 - inside) * (1 - inside));
                out = puff * dome;
            }
            if (crease != 0) {
                double c = Math.cos(Math.toRadians(creaseAngle)), s = Math.sin(Math.toRadians(creaseAngle));
                double a = (u * c + v * s) / creaseSize, b = (v * c - u * s) / creaseSize;
                double bent = a + 1.6 * Noise.fractal(a * 0.5 + 7, b * 0.35, 5, 2);
                double ridge = 1 - Math.abs(2 * Noise.value(bent, b * 0.4, 17) - 1);
                out += crease * (ridge * ridge + 0.5 * Noise.value(a * 2.1, b * 1.3, 31)) * (puff != 0 ? dome : 1);
            }
            if (wave != 0) {
                double turn = (u - outline.minX()) / width * waves + 0.35 * Noise.value(u * 5, v * 1.3, 3);
                out += wave * Math.sin(turn * 2 * Math.PI) * (0.65 + 0.35 * (1 - t));
            }
            return out;
        }

        /** Khoảng cách từ điểm tới mép tờ giấy; ngoài tờ giấy là 0. */
        private double rim(double u, double v) {
            if (!outline.contains(u, v)) return 0;
            double best = Double.POSITIVE_INFINITY;
            for (int i = 0; i < outline.size(); i++) {
                Vec2 a = outline.get(i), b = outline.get(i + 1);
                double dx = b.x() - a.x(), dy = b.y() - a.y(), size = dx * dx + dy * dy;
                double k = size == 0 ? 0 : Math.clamp(((u - a.x()) * dx + (v - a.y()) * dy) / size, 0.0, 1.0);
                best = Math.min(best, Math.hypot(u - a.x() - dx * k, v - a.y() - dy * k));
            }
            return best;
        }
    }
}

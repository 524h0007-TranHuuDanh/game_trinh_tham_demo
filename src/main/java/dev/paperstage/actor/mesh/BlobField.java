package dev.paperstage.actor.mesh;

import dev.paperstage.math.Vec3;

import java.util.ArrayList;
import java.util.List;

/** Nhiều khối viên nang hai đầu khác bán kính, hòa vào nhau. Dùng cho bàn tay, giày, tay áo. */
public final class BlobField implements Field {
    /** a, b: hai đầu; ra, rb: bán kính hai đầu; k: độ hòa với các khối trước. */
    public record Blob(Vec3 a, Vec3 b, double ra, double rb, double k) { }

    private static final int STRIDE = 10;
    private final double[] data;

    public BlobField(List<Blob> blobs) {
        data = new double[blobs.size() * STRIDE];
        int i = 0;
        for (Blob o : blobs) {
            Vec3 ab = o.b().sub(o.a());
            double length = ab.dot(ab);
            double[] v = {o.a().x(), o.a().y(), o.a().z(), ab.x(), ab.y(), ab.z(), length == 0 ? 1 : length, o.ra(), o.rb(), o.k()};
            System.arraycopy(v, 0, data, i, STRIDE);
            i += STRIDE;
        }
    }

    public static List<Blob> join(List<Blob> a, List<Blob> b) {
        List<Blob> all = new ArrayList<>(a);
        all.addAll(b);
        return all;
    }

    @Override
    public double at(double x, double y, double z) {
        double d = 1e9;
        for (int o = 0; o < data.length; o += STRIDE) {
            double px = x - data[o], py = y - data[o + 1], pz = z - data[o + 2];
            double t = Math.max(0, Math.min(1, (px * data[o + 3] + py * data[o + 4] + pz * data[o + 5]) / data[o + 6]));
            double dx = px - data[o + 3] * t, dy = py - data[o + 4] * t, dz = pz - data[o + 5] * t;
            double e = Math.sqrt(dx * dx + dy * dy + dz * dz) - (data[o + 7] + (data[o + 8] - data[o + 7]) * t);
            d = Field.blend(d, e, data[o + 9]);
        }
        return d;
    }
}

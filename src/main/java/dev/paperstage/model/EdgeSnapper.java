package dev.paperstage.model;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.spatial.PointHash;

import java.util.ArrayList;
import java.util.List;

/** Hút mép: dời tờ giấy để góc hoặc trung điểm cạnh của nó khớp với tờ gần nhất. */
public final class EdgeSnapper {
    private EdgeSnapper() { }

    /** @return true nếu tìm được chỗ khớp trong bán kính và đã dời tờ giấy. */
    public static boolean snap(PaperModel model, PaperSheet moving, double radius) {
        PointHash<String> hash = new PointHash<>(radius);
        for (PaperSheet sheet : model.sheets()) {
            if (sheet != moving) for (Vec3 p : anchors(sheet)) hash.add(p, sheet.name());
        }
        Vec3 bestShift = null;
        for (Vec3 p : anchors(moving)) {
            PointHash.Entry<String> match = hash.nearest(p);
            if (match == null) continue;
            Vec3 shift = match.point().sub(p);
            if (bestShift == null || shift.length() < bestShift.length()) bestShift = shift;
        }
        if (bestShift == null) return false;
        moving.setPosition(moving.position().add(bestShift));
        model.touch();
        return true;
    }

    /** Bốn góc và bốn trung điểm cạnh của hộp bao. */
    private static List<Vec3> anchors(PaperSheet sheet) {
        Polygon2 o = sheet.outline();
        Affine frame = sheet.frame();
        double[] us = {o.minX(), (o.minX() + o.maxX()) / 2, o.maxX()};
        double[] vs = {o.minY(), (o.minY() + o.maxY()) / 2, o.maxY()};
        List<Vec3> out = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            for (int j = 0; j < 3; j++) if (i != 1 || j != 1) out.add(frame.point(us[i], vs[j], 0));
        }
        return out;
    }
}

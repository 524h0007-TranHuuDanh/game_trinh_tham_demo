package dev.paperstage.render;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.geometry.Triangulator;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec2;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.Form;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.model.Rotation;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.scene.PlacedModel;
import dev.paperstage.spatial.ChunkGrid;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.WeakHashMap;
import java.util.function.Consumer;
import java.util.stream.IntStream;

/** Đổi tờ giấy thành tam giác: mặt trước cộng dải mép mỏng để thấy bề dày của giấy. */
public final class SheetMesher {
    private static final double THICKNESS = 0.03;

    private final TextureAtlas atlas;
    private final Map<Polygon2, int[]> triangles = new WeakHashMap<>();
    private final Map<PaperSheet, Curve> curves = new WeakHashMap<>();

    public SheetMesher(TextureAtlas atlas) { this.atlas = atlas; }

    /** Gộp mọi vật đứng yên trong một ô thành một lưới duy nhất. */
    public MeshBuffer cell(ChunkGrid.Cell<PlacedModel> cell) {
        MeshBuffer out = new MeshBuffer();
        for (PlacedModel item : cell.items()) {
            if (item.animator() != null) continue;
            int slot = item.firstSlot();
            for (PaperSheet sheet : item.model().sheets()) {
                if (sheet.visible()) append(out, sheet, item.frame().compose(sheet.frame()), slot, true);
                slot++;
            }
        }
        return out;
    }

    /** Lưới của vật chuyển động, để nguyên tọa độ cục bộ từng tờ. @return số đỉnh của mỗi tờ. */
    public int[] actor(PaperModel model, MeshBuffer out) {
        Affine identity = new Affine(new Vec3(1, 0, 0), new Vec3(0, 1, 0), new Vec3(0, 0, 1), Vec3.ZERO);
        int[] counts = new int[model.sheets().size()];
        int i = 0;
        for (PaperSheet sheet : model.sheets()) {
            int before = out.vertexCount();
            if (sheet.visible()) append(out, sheet, identity, 0, false);
            counts[i++] = out.vertexCount() - before;
        }
        return counts;
    }

    /** indexed: tam giác ghi bằng số thứ tự đỉnh (lưới đứng yên); không thì liệt kê thẳng từng đỉnh. */
    private void append(MeshBuffer out, PaperSheet sheet, Affine frame, int slot, boolean indexed) {
        Polygon2 outline = sheet.outline();
        AtlasRegion region = atlas.region(sheet);
        if (!sheet.form().isFlat()) {
            curved(out, sheet, region, frame, slot, indexed);
            return;
        }
        int first = out.vertexCount();
        Vec3 normal = frame.n().normalized();
        for (int index : triangles.computeIfAbsent(outline, Triangulator::triangulate)) {
            emit(out, sheet.paint(), region, frame, outline.get(index), 0, normal, slot);
        }
        for (int i = 0; i < outline.size(); i++) {
            Vec2 a = outline.get(i);
            Vec2 b = outline.get(i + 1);
            Vec3 side = frame.direction(new Vec3(b.y() - a.y(), a.x() - b.x(), 0)).normalized();
            emit(out, sheet.paint(), region, frame, a, 0, side, slot);
            emit(out, sheet.paint(), region, frame, a, -THICKNESS, side, slot);
            emit(out, sheet.paint(), region, frame, b, 0, side, slot);
            emit(out, sheet.paint(), region, frame, b, 0, side, slot);
            emit(out, sheet.paint(), region, frame, a, -THICKNESS, side, slot);
            emit(out, sheet.paint(), region, frame, b, -THICKNESS, side, slot);
        }
        if (indexed) for (int i = first; i < out.vertexCount(); i++) out.index(i);
    }

    /** Lưới đã chia của một tờ cong; chỉ dựng lại khi hình khối, hướng hoặc đường cắt đổi. */
    private record Curve(Form form, Rotation rotation, Polygon2 outline, float[] corners, int[] index) { }
    /** Mỗi đỉnh tám số: chỗ trên bức vẽ (2), vị trí (3), pháp tuyến (3). Để mảng số vì cả phố có hàng trăm nghìn đỉnh. */
    private static final int CORNER = 8;

    private void curved(MeshBuffer out, PaperSheet sheet, AtlasRegion region, Affine frame, int slot, boolean indexed) {
        Curve curve = curves.get(sheet);
        if (curve == null || !curve.form.equals(sheet.form()) || !curve.rotation.equals(sheet.rotation()) || curve.outline != sheet.outline()) {
            curve = tessellate(sheet);
            curves.put(sheet, curve);
        }
        if (!indexed) {
            for (int i : curve.index) corner(out, sheet, region, frame, curve.corners, i * CORNER, slot);
            return;
        }
        int first = out.vertexCount();
        for (int i = 0; i < curve.corners.length; i += CORNER) corner(out, sheet, region, frame, curve.corners, i, slot);
        for (int i : curve.index) out.index(first + i);
    }

    private static void corner(MeshBuffer out, PaperSheet sheet, AtlasRegion region, Affine frame, float[] c, int i, int slot) {
        emit(out, sheet.paint(), region, new Vec2(c[i], c[i + 1]), frame.point(new Vec3(c[i + 2], c[i + 3], c[i + 4])),
                frame.direction(new Vec3(c[i + 5], c[i + 6], c[i + 7])).normalized(), slot);
    }

    /** Chia nhỏ tới khi đủ mịn rồi đặt từng đỉnh lên mặt cong. Cạnh chung được chia như nhau nên không hở. */
    private Curve tessellate(PaperSheet sheet) {
        Form.Surface surface = sheet.form().on(sheet.outline(), sheet.rotation());
        Map<Vec2, Integer> known = new HashMap<>();
        List<float[]> corners = new ArrayList<>();
        IntStream.Builder order = IntStream.builder();
        Consumer<Vec2> put = p -> order.add(known.computeIfAbsent(p, q -> {
            Vec3 at = surface.at(q.x(), q.y()), up = surface.normal(q.x(), q.y());
            corners.add(new float[]{(float) q.x(), (float) q.y(), (float) at.x(), (float) at.y(), (float) at.z(), (float) up.x(), (float) up.y(), (float) up.z()});
            return corners.size() - 1;
        }));
        int[] index = triangles.computeIfAbsent(sheet.outline(), Triangulator::triangulate);
        for (int i = 0; i < index.length; i += 3) {
            split(surface, sheet.outline().get(index[i]), sheet.outline().get(index[i + 1]), sheet.outline().get(index[i + 2]), 0, put);
        }
        float[] packed = new float[corners.size() * CORNER];
        for (int i = 0; i < corners.size(); i++) System.arraycopy(corners.get(i), 0, packed, i * CORNER, CORNER);
        return new Curve(sheet.form(), sheet.rotation(), sheet.outline(), packed, order.build().toArray());
    }

    private static void split(Form.Surface s, Vec2 a, Vec2 b, Vec2 c, int depth, Consumer<Vec2> put) {
        Vec2 ab = middle(s, a, b, depth), bc = middle(s, b, c, depth), ca = middle(s, c, a, depth);
        if (ab == null && bc == null && ca == null) {
            put.accept(a);
            put.accept(b);
            put.accept(c);
        } else if (ab != null && bc != null && ca != null) {
            split(s, a, ab, ca, depth + 1, put);
            split(s, ab, b, bc, depth + 1, put);
            split(s, ca, bc, c, depth + 1, put);
            split(s, ab, bc, ca, depth + 1, put);
        } else if (ab == null) {
            split(s, b, c, a, depth, put); // xoay cho cạnh cần chia đứng đầu
        } else if (bc != null) {
            split(s, ab, b, bc, depth + 1, put);
            split(s, a, ab, bc, depth + 1, put);
            split(s, a, bc, c, depth + 1, put);
        } else {
            split(s, a, ab, c, depth + 1, put);
            split(s, ab, b, c, depth + 1, put);
        }
    }

    /** Điểm giữa của cạnh nếu cạnh còn quá dài; chỉ phụ thuộc hai đầu cạnh. */
    private static Vec2 middle(Form.Surface s, Vec2 a, Vec2 b, int depth) {
        if (depth > 14) return null;
        Vec2 m = new Vec2((a.x() + b.x()) / 2, (a.y() + b.y()) / 2), limit = s.detail(m.x(), m.y());
        return Math.hypot((b.x() - a.x()) / limit.x(), (b.y() - a.y()) / limit.y()) > 1 ? m : null;
    }

    private static void emit(MeshBuffer out, PaintDocument paint, AtlasRegion region, Affine frame,
                             Vec2 p, double depth, Vec3 normal, int slot) {
        emit(out, paint, region, p, frame.point(p.x(), p.y(), depth), normal, slot);
    }

    private static void emit(MeshBuffer out, PaintDocument paint, AtlasRegion region, Vec2 p, Vec3 w, Vec3 normal, int slot) {
        double u = (region.x() + Math.clamp(paint.pixelX(p.x()), 0.0, region.width())) / TextureAtlas.PAGE_SIZE;
        double v = (region.y() + Math.clamp(paint.pixelY(p.y()), 0.0, region.height())) / TextureAtlas.PAGE_SIZE;
        out.vertex(w.x(), w.y(), w.z(), normal.x(), normal.y(), normal.z(), u, v, region.page(), slot);
    }
}

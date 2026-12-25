package dev.paperstage.animation;

import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.model.PaperModel;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.model.Rotation;

import java.util.HashMap;
import java.util.Map;

/** Độ lệch tạm thời của các tờ giấy so với dáng gốc, và phép ghép theo quan hệ cha–con. */
public final class Pose {
    private static final int CHANNELS = Channel.values().length;

    private final Map<String, double[]> offsets = new HashMap<>();

    void add(String sheet, Channel channel, double value) {
        offsets.computeIfAbsent(sheet, k -> new double[CHANNELS])[channel.ordinal()] += value;
    }

    /** Tính hệ trục của mọi tờ trong mô hình, theo thứ tự các tờ, đã nhân với gốc root. */
    public Affine[] solve(PaperModel model, Affine root) {
        Map<String, Affine> solved = new HashMap<>();
        return model.sheets().stream().map(s -> root.compose(resolve(model, s, solved, 0))).toArray(Affine[]::new);
    }

    private Affine resolve(PaperModel model, PaperSheet sheet, Map<String, Affine> solved, int depth) {
        Affine known = solved.get(sheet.name());
        if (known != null) return known;
        Affine local = localFrame(sheet);
        PaperSheet parent = model.findSheet(sheet.parent());
        // Giới hạn độ sâu để dữ liệu cha–con vòng tròn không làm treo engine.
        if (parent != null && parent != sheet && depth < 32) {
            Affine parentMove = resolve(model, parent, solved, depth + 1).compose(parent.frame().inverse());
            local = parentMove.compose(local);
        }
        solved.put(sheet.name(), local);
        return local;
    }

    private Affine localFrame(PaperSheet sheet) {
        double[] d = offsets.get(sheet.name());
        if (d == null) return sheet.frame();
        return sheet.rotation().add(new Rotation(d[3], d[4], d[5])).at(sheet.position().add(new Vec3(d[0], d[1], d[2])));
    }
}

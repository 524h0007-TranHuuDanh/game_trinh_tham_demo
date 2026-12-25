package dev.paperstage.actor.wardrobe;

import dev.paperstage.math.Smooth;
import dev.paperstage.storage.JsonView;

/**
 * Số đo tay áo sơ mi. wear.sleeve: dài từ vai (cm); sleeveUneven: tay trái dài hơn tay phải bao nhiêu;
 * sleeveRoll { bunch: vải dồn phồng thêm (cm), length: đoạn bị dồn, band: nửa bề rộng nếp xắn }: tay áo kéo lên.
 */
record Sleeves(double length, double uneven, double bunch, double gathered, double band) {
    static Sleeves of(JsonView wear) {
        JsonView roll = wear.has("sleeveRoll") ? wear.child("sleeveRoll") : null;
        return new Sleeves(wear.number("sleeve", 13.5), wear.number("sleeveUneven", 0), roll == null ? 0 : roll.number("bunch", 0.8),
                roll == null ? 1 : roll.number("length", 11), roll == null ? 0 : roll.number("band", 1.7));
    }

    boolean rolled() { return band > 0; }

    /** Dài của tay áo phía x. */
    double end(double x) { return length + Math.signum(x) * uneven / 2; }

    /** Lớp vải trong dừng ở giữa nếp xắn, để nếp xắn là vành hở ôm quanh tay và vải trong không lòi ra. */
    double inner(double x) { return end(x) - band; }

    /** Vải dồn lại trên nếp xắn: phồng dần về gấu và gợn thành vòng xéo quanh tay; dưới nếp xắn thì phẳng lại. */
    double bulge(double along, double x, double z) {
        if (bunch == 0) return 0;
        double from = end(x) - gathered, full = Smooth.ease((along - from) / (gathered * 0.6));
        double wavy = 0.5 * Smooth.ease((end(x) - 2 * band - 0.8 - along) / 2);
        return bunch * full * (1 + wavy * Math.sin(along * 1.7 + z * 0.35 * Math.signum(x) + 0.6 * Math.sin(z * 0.8)));
    }
}

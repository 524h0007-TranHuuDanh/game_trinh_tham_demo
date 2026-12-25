package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.mesh.Field;
import dev.paperstage.actor.mesh.Mesh;
import dev.paperstage.actor.mesh.SliceTable;
import dev.paperstage.math.Smooth;
import dev.paperstage.storage.JsonView;

/**
 * Quần jean ống rộng (wear.jeans): ống suông từ đùi, chùng thành nấc trên mu chân, gấu hở nhìn thấy cổ chân bên trong.
 * Mọi độ cao tính từ mặt sàn (cm).
 *   leg   [cao, nửa bề ngang, dày trước, dày sau] từ gấu lên đùi
 *   out   ống đẩy ra ngoài so với chân; gap nửa khe giữa hai ống
 *   hem   gấu sau cách sàn, lift gấu trước cao hơn chừng này để nằm trên mu chân
 *   folds, stack: nếp rủ dọc ống và nấc vải dồn trên gấu
 */
final class Jeans {
    /** Cỡ ô lưới dựng vải. Khe giữa hai ống luôn rộng hơn một ô, kẻo có mặt lưới nối ống này sang ống kia. */
    static final double CELL = 0.95;
    /** Bên trong gấu nhìn thấy chân tới độ cao này. */
    private static final double OPEN = 16;
    /** Mặt đáy ống lún sâu hơn chừng này thì bỏ, để lại mép gấu. */
    private static final double RIM = 0.9;

    private final SliceTable leg;
    private final double floor, out, gap, hem, lift, folds, stack;

    Jeans(JsonView sheet, double floor) {
        this.floor = floor;
        leg = new SliceTable(sheet.list("leg"));
        out = sheet.number("out", 0.9);
        gap = Math.max(sheet.number("gap", 0.35), CELL * 0.55);
        hem = sheet.number("hem", 1.2);
        lift = sheet.number("lift", 5);
        folds = sheet.number("folds", 0.35);
        stack = sheet.number("stack", 0.45);
    }

    double lowest() { return floor + hem; }

    /** Từ đây trở lên da nằm kín trong ống, khỏi dựng. */
    double hidesAbove() { return lowest() + OPEN; }

    private double hemAt(double z) { return lowest() + lift * Smooth.ease((z + 5) / 13); }

    /** Một ống quần quanh chân có tâm center; chưa cắt gấu. */
    private double tube(double x, double y, double z, double center) {
        double h = y - floor, side = Math.abs(x) - center - out, angle = Math.atan2(z, side), low = Math.clamp((60 - h) / 45, 0.0, 1.0);
        double drape = folds * low * Math.sin(angle * 5 + h * 0.035 + Math.signum(x));
        double pile = stack * Math.clamp((26 - h) / 12, 0.0, 1.0) * Math.sin(h * 0.85 + 1.4 * Math.sin(angle + Math.signum(x) * 0.6));
        return leg.column(Math.abs(x), y - floor, z + 0.4, center + out, 2) - drape - pile;
    }

    /** Hai ống tách nhau tới đũng (cao crotch) rồi mới nhập vào hông. */
    double at(double x, double y, double z, double center, double crotch) {
        return Math.max(tube(x, y, z, center), gap - Math.abs(x) - Math.max(0, y - crotch));
    }

    double cut(double y, double z) { return hemAt(z) - y; }

    /** Bỏ mặt đáy bịt ống để gấu hở. */
    Mesh open(Mesh mesh, Field legs) {
        boolean[] hidden = new boolean[mesh.vertices()];
        for (int i = 0; i < hidden.length; i++) {
            double x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], z = mesh.positions[i * 3 + 2];
            hidden[i] = y < hemAt(z) + 0.8 && legs.at(x, y, z) < -RIM;
        }
        return mesh.without(hidden).compact();
    }
}

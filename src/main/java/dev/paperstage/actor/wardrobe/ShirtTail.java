package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.mesh.Field;
import dev.paperstage.math.Smooth;
import dev.paperstage.storage.JsonView;

/**
 * Vạt áo sơ mi bỏ ngoài quần: thân áo rủ thẳng từ ngực xuống, liền một khối với áo và theo hông, đùi khi ngồi.
 * Hồ sơ: wear.shirtTail { top, hem: từ độ cao nào tới gấu, width, depth, back: dáng vạt từ trên xuống, side: hai bên sườn khoét cao lên,
 * drop: vạt sau dài hơn, slant: gấu lệch bên thấp bên cao, notch: khe hở dưới cúc cuối, folds, foldDepth: số nếp rủ và độ sâu (cm) }.
 * Đường gấu phải khớp với hàm gauAo trong shaders.js.
 */
final class ShirtTail {
    private final double top, hem, side, drop, slant, notch, folds, foldDepth, ease;
    private final double[] width, depth, back;

    ShirtTail(JsonView spec, double ease) {
        this.ease = ease;
        top = spec.number("top", 122);
        hem = spec.number("hem", 84);
        side = spec.number("side", 5);
        drop = spec.number("drop", 1.5);
        slant = spec.number("slant", 0);
        notch = spec.number("notch", 3);
        folds = spec.number("folds", 7);
        foldDepth = spec.number("foldDepth", 0.5);
        width = spec.numbers("width");
        depth = spec.numbers("depth");
        back = spec.numbers("back");
    }

    /** Độ cao của gấu áo tại (x, z). */
    double hem(double x, double z) {
        double open = (x - 1.1) / 1.6;
        return hem + side * Smooth.ease((Math.abs(x) - 8) / 8) + slant * x / 16
                - drop * Smooth.ease(-z / 6) + (z > 0 ? notch * Math.exp(-open * open) : 0);
    }

    /** Chỗ thấp nhất của gấu. */
    double lowest() { return hem - drop - Math.abs(slant); }

    /** Khối vải rủ quanh thân, âm là bên trong; chưa cắt gấu. */
    double at(double x, double y, double z) {
        double t = Math.clamp((top - y) / (top - hem), 0.0, 1.0);
        double w = Smooth.curve(width, t), d = Smooth.curve(depth, t), cz = z + Smooth.curve(back, t);
        double reach = Math.hypot(x, cz), round = Math.max(1e-3, Math.hypot(x / w, cz / d)), around = Math.atan2(x, cz);
        // hai nhịp nếp lệch nhau để vải rủ tự nhiên, không đều như váy xếp ly
        double wave = Math.sin(around * folds + 0.7 + y * 0.035) + 0.6 * Math.sin(around * (folds + 4) - 1.9 - y * 0.05);
        return reach * (1 - 1 / round) + ease - foldDepth * t * wave + Math.max(0, y - top) * 0.8;
    }

    /** Thân áo có vạt: hợp phần thân sẵn có với khối vải rủ. */
    double over(double trunk, double x, double y, double z) { return Field.blend(trunk, at(x, y, z), 4); }
}

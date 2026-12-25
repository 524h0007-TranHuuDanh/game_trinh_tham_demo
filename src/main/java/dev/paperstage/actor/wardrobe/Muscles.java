package dev.paperstage.actor.wardrobe;

import dev.paperstage.actor.body.Bones;
import dev.paperstage.actor.mesh.SliceTable;
import dev.paperstage.math.Vec3;
import dev.paperstage.storage.JsonView;

/**
 * Cánh tay có khối cơ: ống tròn theo bảng body.arm, đắp thêm từng bắp khai ở body.muscles, mỗi hàng là
 * [cách vai, góc, dài, rộng, dày]: góc 0 là mặt trước tay, 90 phía ngoài, 180 mặt sau, -90 phía trong; rộng tính bằng độ, còn lại cm.
 * body.muscle là hệ số chung: 0 là tay trơn, 1 là đúng số đo khai.
 */
final class Muscles {
    private static final double LENGTH = 54, NEAR = 14;

    private final SliceTable arm;
    private final double[][] bellies;
    private final double sin, cos;
    private final Vec3 shoulder;
    /** Tay có cơ thì tay áo phải may theo tay, không dùng ống áo cỡ chung nữa. */
    final boolean strong;

    Muscles(JsonView body, SliceTable arm, Vec3 shoulder) {
        this.arm = arm;
        this.shoulder = shoulder;
        double amount = body.number("muscle", 0);
        strong = amount > 0 && body.has("muscles");
        bellies = !strong ? new double[0][] : body.list("muscles").stream().map(r -> {
            double[] row = ((java.util.List<?>) r).stream().mapToDouble(v -> ((Number) v).doubleValue()).toArray();
            row[4] *= amount;
            return row;
        }).toArray(double[][]::new);
        Vec3 down = Bones.armDirection(1);
        sin = down.x();
        cos = -down.y();
    }

    /** Khoảng cách tới mặt da cánh tay (âm là bên trong). */
    double at(double x, double y, double z) {
        double px = Math.abs(x) - shoulder.x(), py = y - shoulder.y(), pz = z - shoulder.z();
        double u = Math.clamp(px * sin - py * cos, 0.0, LENGTH);
        double dx = px - sin * u, dy = py + cos * u, far = Math.sqrt(dx * dx + dy * dy + pz * pz);
        double skin = far - arm.at(u, 0);
        if (!strong || far > NEAR || far < 1e-6) return skin;
        double angle = Math.toDegrees(Math.atan2(dx * cos + dy * sin, pz));
        for (double[] b : bellies) {
            double along = (u - b[0]) / b[2], around = (((angle - b[1]) % 360 + 540) % 360 - 180) / b[3];
            skin -= b[4] * Math.exp(-along * along - around * around);
        }
        return skin;
    }
}

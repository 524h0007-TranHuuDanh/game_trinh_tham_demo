package dev.paperstage.actor.body;

import dev.paperstage.storage.JsonView;

/**
 * Chất sống của chuyển động, đọc từ data/style/motion.json nên chỉnh được lúc đang chạy.
 *
 * @param hipShift   hông lệch sang chân trụ khi đứng (cm)
 * @param hipTilt    hông nghiêng theo chân trụ (độ), vai nghiêng ngược lại
 * @param restSeconds trung bình bao lâu đổi chân trụ một lần
 * @param breath     độ rõ của hơi thở (1 là như cũ)
 * @param drift      đầu, ngực, tay trôi nhẹ không lặp lại (0 là đứng im)
 * @param glance     thỉnh thoảng liếc đầu sang bên (độ)
 * @param follow     khớp vượt đà rồi mới dừng (0..1)
 * @param arc        bàn tay đi theo đường cong thay vì đường thẳng
 * @param wrist      cổ tay và ngón trễ sau cẳng tay
 * @param stepInward bước chân thu vào giữa thêm bấy nhiêu cm
 * @param walkHips   hông lắc khi đi (1 là như cũ)
 * @param armSwing   tay đánh khi đi (1 là như cũ)
 */
public record Motion(double hipShift, double hipTilt, double restSeconds, double breath, double drift, double glance,
                     double follow, double arc, double wrist, double stepInward, double walkHips, double armSwing) {
    /** Không thêm gì: đúng như bộ khung trước khi có lớp này. */
    public static final Motion STILL = new Motion(0, 0, 6, 1, 0, 0, 0, 0, 0, 0, 1, 1);

    public static Motion read(JsonView json) {
        return new Motion(clamp(json, "hipShift", 0, 0, 7), clamp(json, "hipTilt", 0, 0, 9),
                clamp(json, "restSeconds", 6, 2, 60), clamp(json, "breath", 1, 0, 3),
                clamp(json, "drift", 0, 0, 3), clamp(json, "glance", 0, 0, 30),
                clamp(json, "follow", 0, 0, 1), clamp(json, "arc", 0, 0, 1), clamp(json, "wrist", 0, 0, 1),
                clamp(json, "stepInward", 0, 0, 3.5), clamp(json, "walkHips", 1, 0, 2.5),
                clamp(json, "armSwing", 1, 0, 2));
    }

    /** Character profiles scale shared traits so a global zero still cleanly disables them. */
    public static Motion variant(JsonView json, Motion base) {
        return new Motion(Math.clamp(base.hipShift * scale(json, "hipShiftScale"), 0, 7),
                Math.clamp(base.hipTilt * scale(json, "hipTiltScale"), 0, 9),
                Math.clamp(base.restSeconds * scale(json, "restSecondsScale"), 2, 60),
                Math.clamp(base.breath * scale(json, "breathScale"), 0, 3),
                Math.clamp(base.drift * scale(json, "driftScale"), 0, 3),
                Math.clamp(base.glance * scale(json, "glanceScale"), 0, 30),
                Math.clamp(base.follow * scale(json, "followScale"), 0, 1),
                Math.clamp(base.arc * scale(json, "arcScale"), 0, 1),
                Math.clamp(base.wrist * scale(json, "wristScale"), 0, 1),
                Math.clamp(base.stepInward * scale(json, "stepInwardScale"), 0, 3.5),
                Math.clamp(base.walkHips * scale(json, "walkHipsScale"), 0, 2.5),
                Math.clamp(base.armSwing * scale(json, "armSwingScale"), 0, 2));
    }

    private static double scale(JsonView json, String key) { return Math.clamp(json.number(key, 1), 0, 2.5); }

    private static double clamp(JsonView json, String key, double fallback, double low, double high) {
        return Math.clamp(json.number(key, fallback), low, high);
    }
}

package dev.paperstage.actor.face;

import java.util.Arrays;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Mọi thứ điều khiển được trên mặt: cơ kéo da, rồi tới hàm, mí, mắt, máu và nước mắt.
 * key là tên trong dữ liệu và trong phần vẽ; speed là độ nhạy, mí mắt nhanh nhất nên các phần không bật cùng lúc như máy.
 */
public enum FaceChannel {
    INNER_BROW("tranTrong", "Nâng đầu mày", 13), OUTER_BROW("tranNgoai", "Nâng đuôi mày", 12), FROWN("cauMay", "Cau mày", 15), LOWER_BROW("haMay", "Hạ mày", 15),
    DROOP_BROW("truMay", "Trĩu đuôi mày", 15), EYE_RING("vongMat", "Nheo quanh mắt", 15), CHEEK("goMa", "Cười (kéo khoé lên)", 15), UPPER_LIP("nangMoi", "Nâng môi trên", 15),
    CORNER_DOWN("haKhoe", "Trễ khoé miệng", 15), LOWER_LIP("haMoi", "Trề môi dưới", 15), STRETCH("cangMoi", "Căng ngang miệng", 20), PUCKER("chumMoi", "Chúm môi", 22),
    CHIN("damCam", "Đẩy cằm", 15), PUFF("phongMa", "Phồng má", 15),
    JAW("ham", "Há hàm", 19), EYELID("mo", "Mở mắt", 34), GAZE_X("nhinX", "Nhìn ngang", 48), GAZE_Y("nhinY", "Nhìn dọc", 48), PUPIL("dongTu", "Con ngươi", 8), TEETH("rang", "Nghiến răng", 26),
    NOSTRIL("canhMui", "Nở cánh mũi", 15), SKEW("lech", "Lệch hàm", 15), FLUSH("ma", "Đỏ má", 3), TEARS("le", "Nước mắt", 2.5), SWEAT("mohoi", "Mồ hôi", 3), TREMBLE("run", "Run", 15),
    /** Bóng tóc mái phủ xuống che mắt, khi cúi đầu giấu cảm xúc. */
    GLOOM("toi", "Bóng che mắt", 3);

    /** Phần của gương mặt, để mỗi phần đổi nét vào một lúc: mắt trước, mày rồi miệng, má và nước mắt sau cùng. */
    public enum Region {
        EYES, BROWS, MOUTH, SKIN;

        public String key() { return name().toLowerCase(Locale.ROOT); }
    }

    /** Các kênh đứng trước mốc này là cơ kéo da. */
    public static final int MUSCLES = JAW.ordinal();
    private static final Map<String, FaceChannel> BY_KEY =
            Arrays.stream(values()).collect(Collectors.toMap(c -> c.key, Function.identity()));

    public final String key;
    /** Tên cho người chỉnh đọc. */
    public final String title;
    final double speed;

    FaceChannel(String key, String title, double speed) {
        this.key = key;
        this.title = title;
        this.speed = speed;
    }

    public static FaceChannel of(String key) {
        FaceChannel c = BY_KEY.get(key);
        if (c == null) throw new IllegalArgumentException("Không có cơ mặt '" + key + "'");
        return c;
    }

    public Region region() {
        return switch (this) {
            case EYE_RING, EYELID, GAZE_X, GAZE_Y, PUPIL -> Region.EYES;
            case INNER_BROW, OUTER_BROW, FROWN, LOWER_BROW, DROOP_BROW -> Region.BROWS;
            case FLUSH, TEARS, SWEAT, TREMBLE, GLOOM -> Region.SKIN;
            default -> Region.MOUTH;
        };
    }

    public boolean muscle() { return ordinal() < MUSCLES; }
    /** Mức thấp nhất chỉnh được; các kênh hai chiều thì âm là chiều ngược lại. */
    public double low() { return this == PUPIL ? 0.4 : this == GAZE_X || this == GAZE_Y || this == SKEW || this == LOWER_LIP ? -1 : 0; }
    public double high() { return this == EYELID || this == PUPIL ? 1.4 : this == JAW ? 1.25 : 1; }
    /** Mức lúc nghỉ: mí mở sẵn, con ngươi cỡ thường. */
    public double rest() { return this == EYELID || this == PUPIL ? 1 : 0; }
}

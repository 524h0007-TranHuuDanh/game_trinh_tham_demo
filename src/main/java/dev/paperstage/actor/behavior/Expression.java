package dev.paperstage.actor.behavior;

import java.util.List;

/**
 * Biểu cảm: công thức FACS và mức riêng từng cơ đã dịch thành vẻ mặt. pleasure, arousal (từ -1 tới 1) quyết định chuyển cảm xúc
 * nhanh hay chậm. base: biểu cảm gốc nếu có kế thừa. track: các khung hình nếu biểu cảm tự chuyển động, không thì null.
 */
public record Expression(String id, String code, String name, Rules rules, List<Way> ways, double seconds, String facs, String base,
                         double pleasure, double arousal, Look still, FaceTrack track) implements Behavior {
    /** Vẻ mặt sau t giây kể từ lúc bắt đầu. */
    public Look look(double t) { return track == null ? still : track.at(Math.max(t, track.start())); }
}

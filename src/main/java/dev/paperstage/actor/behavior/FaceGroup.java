package dev.paperstage.actor.behavior;

import java.util.List;
import java.util.Set;

/**
 * Nhóm biểu cảm cho một hoàn cảnh: khi mặt đang rảnh, diễn viên tự đổi qua lại giữa các vẻ mặt này.
 * when: đủ các bối cảnh này thì nhóm tự bật; rỗng thì chỉ bật khi được gọi tên.
 */
public record FaceGroup(String id, String name, Set<Situation> when, List<Pick> picks) {
    /** Một vẻ mặt của nhóm. weight: hay gặp cỡ nào; talk: chỉ lúc đang nói (true), chỉ lúc im (false), lúc nào cũng được (null); giữ từ low tới high giây. */
    public record Pick(Expression face, double weight, Boolean talk, double low, double high) {
        boolean fits(boolean speaking, Set<Situation> now) {
            return (talk == null || talk == speaking) && now.containsAll(face.rules().needs())
                    && face.rules().forbidden().stream().noneMatch(now::contains);
        }
    }

    /** Chọn theo trọng số; chance từ 0 tới 1. Không lặp lại vẻ mặt before nếu còn cái khác. */
    Pick pick(Expression before, boolean speaking, Set<Situation> now, double chance) {
        List<Pick> fit = picks.stream().filter(p -> p.fits(speaking, now)).toList();
        List<Pick> fresh = fit.stream().filter(p -> p.face() != before).toList();
        List<Pick> from = fresh.isEmpty() ? fit : fresh;
        double left = chance * from.stream().mapToDouble(Pick::weight).sum();
        for (Pick p : from) if ((left -= p.weight()) <= 0) return p;
        return from.isEmpty() ? null : from.getLast();
    }
}

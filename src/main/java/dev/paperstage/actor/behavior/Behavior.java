package dev.paperstage.actor.behavior;

import java.util.List;
import java.util.Set;

/**
 * Một thứ nhân vật làm được: hành động hoặc biểu cảm.
 * means: hành động nói lên điều gì; never: không thể đi với điều gì; needs, forbidden: bối cảnh bắt buộc có, không được có.
 */
public sealed interface Behavior permits Action, Expression {
    record Rules(Set<Meaning> means, Set<Meaning> never, Set<Situation> needs, Set<Situation> forbidden) {
        public static final Rules NONE = new Rules(Set.of(), Set.of(), Set.of(), Set.of());
    }

    String id();
    String code();
    String name();
    Rules rules();
    /** Các cách làm, xếp theo mức ưa thích. */
    List<Way> ways();
    /** Số giây nếu là việc làm một lần, 0 nếu làm tới khi bảo thôi. */
    double seconds();
}

package dev.paperstage.command;

import java.util.List;

/** Nhóm lệnh cùng chủ đề. */
public interface CommandGroup {
    List<Command> commands();

    /** Tên nhóm trong phần trợ giúp và bảng lệnh trên web. */
    String title();

    /** Nhóm lệnh lúc chơi (đi lại, nói chuyện, điều tra): không sửa dự án nên không ghi bước hoàn tác, bấm là chạy ngay. */
    default boolean playing() { return false; }
}

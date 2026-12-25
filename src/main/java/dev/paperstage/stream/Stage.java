package dev.paperstage.stream;

/** Những gì buổi phát sóng tác động lên đời thật của nhân vật. Tách ra để luật stream không dính vào engine. */
public interface Stage {
    /** Nhân vật nói một câu, miệng mấp máy; câu rỗng thì ngậm miệng. */
    void say(String text);

    /** Đổi nét mặt một lúc. */
    void mood(String mood, double seconds);

    /** Cộng trừ một nhu cầu (tinh thần...). */
    void need(String id, double delta);

    /** Còn ngồi ở ghế không. */
    boolean seated(String seat);

    /** Đồ nâng cấp kéo thêm bao nhiêu người xem. */
    default double boost() { return 1; }

    /** false: mạng bị cắt, không lên sóng được. */
    default boolean online() { return true; }
}

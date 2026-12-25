package dev.paperstage.room;

/** Những gì ở ngoài căn phòng mà đồ đạc trong phòng chạm tới: đơn giao đến cửa và nhu cầu của nhân vật. */
public interface Household {
    /** Nhận đồ shipper đưa: trả mã món cầm lên tay; rỗng là không có gì để nhận. */
    String receive();

    /** Một nhu cầu được bù thêm (ăn no, tắm sạch). */
    void restore(String need, double amount);

    /** Đi sang một nơi khác (map), có thể mở đầu bằng một cắt cảnh; cutscene rỗng là không có. */
    void travel(String map, String cutscene, double[] to);

    /** Đã qua mốc này chưa (một cảnh đã xem xong). */
    default void talk(String id) { }

    default boolean seen(String mark) { return false; }
}

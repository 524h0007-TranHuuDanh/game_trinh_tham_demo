package dev.paperstage.server;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Giữ nhịp gửi khung cho một trình duyệt ở xa. Các trạm trung chuyển đệm hàng trăm KB, nên ghi không bị chặn mà khung cũ
 * vẫn xếp hàng; vì vậy chỉ cho vài khung chưa được báo nhận nằm trên đường, mạng chậm thì ít hình hơn chứ không trễ.
 */
final class Pace {
    /** Số khung được phép đang trên đường. */
    private static final int ON_THE_WAY = 12;
    /** Quá chừng này (ms) không có báo nhận thì vẫn gửi một khung, phòng khi lời báo bị rớt. */
    private static final long PATIENCE_MS = 2000;
    private static final Map<String, Pace> OPEN = new ConcurrentHashMap<>();

    private long sent, heard;

    static Pace open(String id) {
        Pace pace = new Pace();
        if (!id.isEmpty()) OPEN.put(id, pace);
        return pace;
    }

    void close(String id) { OPEN.remove(id, this); }

    /** Trình duyệt báo đã nhận tới khung thứ mấy. */
    static void heard(String id, long number) {
        Pace pace = OPEN.get(id);
        if (pace != null) pace.heard(number);
    }

    private synchronized void heard(long number) {
        heard = Math.max(heard, Math.min(number, sent));
        notifyAll();
    }

    /** Chờ tới lượt gửi, trả về số thứ tự của khung sắp gửi. */
    synchronized long next() throws InterruptedException {
        long until = System.currentTimeMillis() + PATIENCE_MS;
        while (sent - heard >= ON_THE_WAY) {
            long left = until - System.currentTimeMillis();
            if (left <= 0) break;
            wait(left);
        }
        return ++sent;
    }
}

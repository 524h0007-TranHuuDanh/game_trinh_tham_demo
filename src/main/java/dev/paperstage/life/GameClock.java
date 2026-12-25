package dev.paperstage.life;

/** Đồng hồ trong game: nguồn giờ duy nhất cho trời sáng tối, lịch sinh hoạt và đồng hồ trên bàn. */
public final class GameClock {
    private static final double DAY = 24 * 60;
    private double minutes;
    private double speed = 1; // phút trong game cho mỗi giây thật
    private int day = 1;

    public void advance(double seconds) { move(seconds * speed); }

    private void move(double by) {
        minutes += by;
        while (minutes >= DAY) {
            minutes -= DAY;
            day++;
        }
    }

    /** Giờ dạng số thực 0..24. */
    public double hour() { return minutes / 60; }
    public int day() { return day; }
    public double speed() { return speed; }

    public void speed(double value) {
        if (value < 0 || value > 600) throw new IllegalArgumentException("Tốc độ từ 0 tới 600 phút game mỗi giây");
        speed = value;
    }

    /** Đặt giờ "HH:MM". */
    public void set(String text) { minutes = parse(text) * 60; }

    public void restart(String at, double pace) {
        set(at);
        speed = pace;
        day = 1;
    }

    /** Mở lại game đang lưu. */
    public void restore(int savedDay, String at) {
        day = Math.max(1, savedDay);
        set(at);
    }

    /** "06:30" thành 6.5. */
    public static double parse(String text) {
        String[] parts = text.trim().split(":");
        try {
            int h = Integer.parseInt(parts[0]), m = parts.length > 1 ? Integer.parseInt(parts[1]) : 0;
            if (h >= 0 && h < 24 && m >= 0 && m < 60) return h + m / 60.0;
        } catch (NumberFormatException e) {
            // báo chung ở dưới
        }
        throw new IllegalArgumentException("Giờ viết dạng HH:MM, ví dụ 16:30");
    }

    public String text() { return String.format("%02d:%02d", (int) minutes / 60, (int) minutes % 60); }
}

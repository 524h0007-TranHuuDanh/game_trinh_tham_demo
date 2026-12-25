package dev.paperstage.actor.pose;

/** Một băng đang chạy. Các phần cơ thể chung một băng thì chạy cùng nhịp. */
public final class Playing {
    private Clip clip;
    private double time;
    private long stamp = -1;
    private boolean led;
    private Clip.Sample sample;

    public Playing(Clip clip) { this.clip = clip; }

    /** Khung đầu của băng, để biết trước sắp làm gì mà lấy đà. */
    public Clip.Sample preview() { return clip.sample(0); }

    /** Có người dẫn nhịp: băng đứng đúng ở giây này, không tự chạy nữa. */
    public void lead(double seconds) {
        led = true;
        time = seconds;
    }

    /** Băng đang được nắn dở: thay ruột mà vẫn là băng này, nên người không lấy đà lại từ đầu mỗi lần kéo. */
    public void swap(Clip next) { clip = next; }

    /** Chỉ tiến một lần trong mỗi nhịp, dù nhiều phần cùng hỏi. */
    public Clip.Sample advance(long tick, double dt) {
        if (stamp != tick) {
            stamp = tick;
            if (!led) time += dt;
            sample = clip.sample(time);
        }
        return sample;
    }
}

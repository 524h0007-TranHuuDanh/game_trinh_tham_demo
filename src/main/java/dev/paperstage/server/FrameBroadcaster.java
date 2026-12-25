package dev.paperstage.server;

import dev.paperstage.engine.Engine;

import java.util.concurrent.atomic.AtomicInteger;

/** Giữ khung hình mới nhất; trình duyệt chậm sẽ bỏ qua khung cũ thay vì dồn hàng. */
final class FrameBroadcaster {
    private final AtomicInteger listeners = new AtomicInteger();
    private final HumanWriter human, partner, third;
    private final CrowdWriter crowd;
    private String frame = "";
    private long number;

    FrameBroadcaster(HumanWriter human, HumanWriter partner, HumanWriter third, CrowdWriter crowd) {
        this.crowd = crowd;
        this.human = human;
        this.partner = partner;
        this.third = third;
    }

    /** Một khung hình kèm số thứ tự. */
    record Frame(String json, long number) { }

    void publish(Engine engine) {
        engine.setViewers(listeners.get());
        if (listeners.get() == 0) return;
        String json = FrameWriter.write(engine, human, partner, third, crowd);
        synchronized (this) {
            frame = json;
            number++;
            notifyAll();
        }
    }

    synchronized Frame after(long previous) throws InterruptedException {
        while (number == previous) wait();
        return new Frame(frame, number);
    }

    void join() { listeners.incrementAndGet(); }
    void leave() { listeners.decrementAndGet(); }
}

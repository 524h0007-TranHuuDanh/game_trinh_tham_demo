package dev.paperstage.engine;

import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/**
 * Vòng lặp của engine trên một luồng duy nhất, nhịp cố định 60 lần mỗi giây.
 * Mọi yêu cầu từ web và CLI đều xếp hàng vào đây, nên dữ liệu không bao giờ bị sửa đồng thời.
 */
public final class EngineLoop {
    private static final long PERIOD_NANOS = Math.round(Engine.TICK_SECONDS * 1e9);
    private static final double MAX_CATCH_UP = 0.1;
    private static final long INPUT_TIMEOUT_NANOS = TimeUnit.MILLISECONDS.toNanos(600);

    private final Engine engine;
    private final ScheduledExecutorService thread = Executors.newSingleThreadScheduledExecutor(
            task -> new Thread(task, "engine-loop"));
    private final Consumer<Engine> afterTick;
    private long lastTime = System.nanoTime();
    private long lastInput = lastTime;
    private double pending;

    public EngineLoop(Engine engine, Consumer<Engine> afterTick) {
        this.engine = engine;
        this.afterTick = afterTick;
    }

    public void start() { thread.scheduleAtFixedRate(this::runTick, 0, PERIOD_NANOS, TimeUnit.NANOSECONDS); }

    /** Chạy việc trên luồng engine và đợi kết quả. */
    public <T> T call(Callable<T> task) throws Exception {
        try {
            return CompletableFuture.supplyAsync(() -> {
                try {
                    return task.call();
                } catch (Exception e) {
                    throw new CompletionException(e);
                }
            }, thread).get();
        } catch (ExecutionException e) {
            throw e.getCause() instanceof Exception cause ? cause : e;
        }
    }

    /** Gọi khi nhận được phím, để tự dừng nhân vật nếu trình duyệt mất kết nối. */
    public void inputReceived() { lastInput = System.nanoTime(); }

    private void runTick() {
        try {
            long now = System.nanoTime();
            pending = Math.min(MAX_CATCH_UP, pending + (now - lastTime) / 1e9);
            lastTime = now;
            // Làm tròn: đồng hồ gọi sớm hay trễ một chút vẫn là đúng một nhịp, không lúc thiếu lúc dồn.
            long due = Math.round(pending / Engine.TICK_SECONDS);
            if (due <= 0) return;
            if (now - lastInput > INPUT_TIMEOUT_NANOS) engine.stopInput();
            for (long i = 0; i < due; i++) engine.update();
            pending -= due * Engine.TICK_SECONDS;
            afterTick.accept(engine);
        } catch (RuntimeException e) {
            // Một nhịp lỗi không được làm chết cả vòng lặp.
            e.printStackTrace();
        }
    }
}

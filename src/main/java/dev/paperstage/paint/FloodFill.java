package dev.paperstage.paint;

import java.util.ArrayDeque;
import java.util.Deque;

/** Đổ màu theo dòng quét: mỗi đoạn ngang chỉ vào hàng đợi một lần nên nhanh hơn loang từng pixel. */
public final class FloodFill {
    private FloodFill() { }

    public static CoverageMask region(Bitmap image, int startX, int startY, int tolerance) {
        PixelRect all = image.bounds();
        float[] mask = new float[image.pixels.length];
        if (startX < 0 || startY < 0 || startX >= image.width || startY >= image.height) {
            throw new IllegalArgumentException("Điểm đổ màu nằm ngoài tờ giấy");
        }
        int target = image.get(startX, startY);
        Deque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[]{startX, startY});
        while (!queue.isEmpty()) {
            int[] seed = queue.poll();
            int row = seed[1] * image.width;
            int left = seed[0];
            if (mask[row + left] > 0) continue;
            while (left > 0 && matches(image, mask, row + left - 1, target, tolerance)) left--;
            int right = seed[0];
            while (right < image.width - 1 && matches(image, mask, row + right + 1, target, tolerance)) right++;
            for (int x = left; x <= right; x++) mask[row + x] = 1;
            if (seed[1] > 0) enqueueRuns(image, mask, queue, left, right, seed[1] - 1, target, tolerance);
            if (seed[1] < image.height - 1) enqueueRuns(image, mask, queue, left, right, seed[1] + 1, target, tolerance);
        }
        return new CoverageMask(all, mask);
    }

    private static void enqueueRuns(Bitmap image, float[] mask, Deque<int[]> queue,
                                    int left, int right, int y, int target, int tolerance) {
        boolean inRun = false;
        for (int x = left; x <= right; x++) {
            boolean match = matches(image, mask, y * image.width + x, target, tolerance);
            if (match && !inRun) queue.add(new int[]{x, y});
            inRun = match;
        }
    }

    private static boolean matches(Bitmap image, float[] mask, int index, int target, int tolerance) {
        if (mask[index] > 0) return false;
        int c = image.pixels[index];
        if (Colors.alpha(c) == 0 && Colors.alpha(target) == 0) return true;
        return Math.abs(Colors.alpha(c) - Colors.alpha(target)) <= tolerance
                && Math.abs(Colors.red(c) - Colors.red(target)) <= tolerance
                && Math.abs(Colors.green(c) - Colors.green(target)) <= tolerance
                && Math.abs(Colors.blue(c) - Colors.blue(target)) <= tolerance;
    }
}

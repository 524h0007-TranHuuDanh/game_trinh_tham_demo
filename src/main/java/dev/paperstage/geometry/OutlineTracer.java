package dev.paperstage.geometry;

import dev.paperstage.math.Vec2;

import java.util.ArrayList;
import java.util.List;

/**
 * Tìm đường viền của vùng đã vẽ để "cắt" tờ giấy.
 * Đi dọc cạnh pixel, luôn giữ vùng có màu ở bên phải; giữ lại đường viền có diện tích lớn nhất.
 */
public final class OutlineTracer {
    private static final int[] DX = {1, 0, -1, 0};
    private static final int[] DY = {0, 1, 0, -1};

    private final boolean[] filled;
    private final boolean[] visited;
    private final int width;
    private final int height;

    private OutlineTracer(boolean[] filled, int width, int height) {
        this.filled = filled;
        this.visited = new boolean[filled.length];
        this.width = width;
        this.height = height;
    }

    /** @return viền tính theo tọa độ góc pixel, hoặc null nếu vùng trống. */
    public static List<Vec2> trace(boolean[] filled, int width, int height) {
        return new OutlineTracer(filled, width, height).largestLoop();
    }

    private List<Vec2> largestLoop() {
        List<Vec2> best = null;
        double bestArea = 0;
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                if (!isFilled(x, y) || isFilled(x, y - 1) || visited[y * width + x]) continue;
                List<Vec2> loop = follow(x, y);
                double area = Math.abs(Polygon2.signedArea(loop));
                if (area > bestArea) {
                    bestArea = area;
                    best = loop;
                }
            }
        }
        return best;
    }

    private List<Vec2> follow(int startX, int startY) {
        List<Vec2> loop = new ArrayList<>();
        int x = startX;
        int y = startY;
        int dir = 0;
        do {
            if (dir == 0) visited[y * width + x] = true;
            x += DX[dir];
            y += DY[dir];
            int previous = dir;
            if (isAheadFilled(x, y, dir, true)) dir = (dir + 3) % 4;
            else if (!isAheadFilled(x, y, dir, false)) dir = (dir + 1) % 4;
            if (dir != previous) loop.add(new Vec2(x, y));
        } while (x != startX || y != startY || dir != 0);
        return loop;
    }

    /** Pixel phía trước, bên trái hoặc bên phải hướng đi, tính từ góc (x, y). */
    private boolean isAheadFilled(int x, int y, int dir, boolean left) {
        return switch (dir) {
            case 0 -> isFilled(x, left ? y - 1 : y);
            case 1 -> isFilled(left ? x : x - 1, y);
            case 2 -> isFilled(x - 1, left ? y : y - 1);
            default -> isFilled(left ? x - 1 : x, y - 1);
        };
    }

    private boolean isFilled(int x, int y) {
        return x >= 0 && y >= 0 && x < width && y < height && filled[y * width + x];
    }
}

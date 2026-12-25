package dev.paperstage.render;

import java.util.ArrayList;
import java.util.List;

/**
 * Xếp hình chữ nhật theo đường chân trời (skyline bottom-left).
 * Chỉ lưu các bậc của đường chân trời nên mỗi lần xếp tốn O(số bậc²) ở trường hợp xấu nhất.
 */
public final class SkylinePacker {
    private record Step(int x, int y, int width) { }

    private final int size;
    private final List<Step> skyline = new ArrayList<>();

    public SkylinePacker(int size) {
        this.size = size;
        skyline.add(new Step(0, 0, size));
    }

    /** @return {x, y} hoặc null nếu không còn chỗ. */
    public int[] insert(int width, int height) {
        int bestIndex = -1;
        int bestY = Integer.MAX_VALUE;
        for (int i = 0; i < skyline.size(); i++) {
            int y = fitAt(i, width, height);
            if (y >= 0 && y < bestY) {
                bestY = y;
                bestIndex = i;
            }
        }
        if (bestIndex < 0) return null;
        int x = skyline.get(bestIndex).x;
        raise(bestIndex, new Step(x, bestY + height, width));
        return new int[]{x, bestY};
    }

    private int fitAt(int index, int width, int height) {
        int x = skyline.get(index).x;
        if (x + width > size) return -1;
        int y = 0;
        for (int i = index, left = width; left > 0; i++) {
            y = Math.max(y, skyline.get(i).y);
            if (y + height > size) return -1;
            left -= skyline.get(i).width;
        }
        return y;
    }

    private void raise(int index, Step added) {
        skyline.add(index, added);
        int end = added.x + added.width;
        int next = index + 1;
        while (next < skyline.size() && skyline.get(next).x < end) {
            Step s = skyline.remove(next);
            int remaining = s.x + s.width - end;
            if (remaining > 0) {
                skyline.add(next, new Step(end, s.y, remaining));
                break;
            }
        }
        for (int i = skyline.size() - 2; i >= 0; i--) {
            Step a = skyline.get(i);
            Step b = skyline.get(i + 1);
            if (a.y == b.y) {
                skyline.set(i, new Step(a.x, a.y, a.width + b.width));
                skyline.remove(i + 1);
            }
        }
    }
}

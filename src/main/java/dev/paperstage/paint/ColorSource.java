package dev.paperstage.paint;

/** Nguồn màu theo vị trí pixel: màu phẳng, chuyển sắc hay vân vật liệu đều dùng chung kiểu này. */
@FunctionalInterface
public interface ColorSource {
    int colorAt(int x, int y);

    static ColorSource flat(int color) { return (x, y) -> color; }
}

package dev.paperstage.paint;

/** Vùng chữ nhật tính theo pixel. */
public record PixelRect(int x, int y, int width, int height) {
    public boolean isEmpty() { return width <= 0 || height <= 0; }

    public PixelRect intersect(PixelRect o) {
        int left = Math.max(x, o.x);
        int top = Math.max(y, o.y);
        return new PixelRect(left, top, Math.min(x + width, o.x + o.width) - left,
                Math.min(y + height, o.y + o.height) - top);
    }

    public PixelRect union(PixelRect o) {
        if (isEmpty()) return o;
        if (o.isEmpty()) return this;
        int left = Math.min(x, o.x);
        int top = Math.min(y, o.y);
        return new PixelRect(left, top, Math.max(x + width, o.x + o.width) - left,
                Math.max(y + height, o.y + o.height) - top);
    }
}

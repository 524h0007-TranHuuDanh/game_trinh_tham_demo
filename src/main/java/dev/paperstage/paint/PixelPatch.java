package dev.paperstage.paint;

/**
 * Một vùng pixel trước khi bị sửa, dùng để hoàn tác mà không phải lưu cả bức vẽ.
 * Mỗi lần swap đổi chỗ pixel đang giữ với pixel trên lớp, nên cùng một bản ghi dùng được cho làm lại.
 */
public final class PixelPatch {
    private final PaintDocument document;
    private final PaintLayer layer;
    private final PixelRect area;
    private int[] pixels;

    PixelPatch(PaintDocument document, PaintLayer layer, PixelRect area, int[] pixels) {
        this.document = document;
        this.layer = layer;
        this.area = area;
        this.pixels = pixels;
    }

    public PaintDocument document() { return document; }

    public void swap() {
        int[] current = layer.bitmap().copy(area);
        layer.bitmap().paste(area, pixels);
        pixels = current;
    }
}

package dev.paperstage.render;

/** Vị trí một tờ giấy trong trang texture, tính bằng pixel (không gồm lề). */
public record AtlasRegion(int page, int x, int y, int width, int height) { }

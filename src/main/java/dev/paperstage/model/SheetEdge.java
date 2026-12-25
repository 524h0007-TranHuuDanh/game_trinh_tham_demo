package dev.paperstage.model;

import java.util.Locale;

/** Bốn cạnh hộp bao của tờ giấy, dùng khi dán tờ khác vào. */
public enum SheetEdge {
    TOP, BOTTOM, LEFT, RIGHT;

    public static SheetEdge parse(String name) {
        try {
            return valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Cạnh phải là top, bottom, left hoặc right");
        }
    }
}

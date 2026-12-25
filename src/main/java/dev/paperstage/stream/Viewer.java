package dev.paperstage.stream;

/** Một người trong phòng chat, nhớ chuyện đã xảy ra với mình trong buổi này. */
final class Viewer {
    final String name, kind;
    boolean warned, banned;
    /** Giây còn lại phải im. */
    double quiet;

    Viewer(String name, String kind) {
        this.name = name;
        this.kind = kind;
    }
}

package dev.paperstage.paint;

/** Cách trộn màu của một lớp vẽ với phần bên dưới. */
public enum BlendMode {
    NORMAL, MULTIPLY, SCREEN;

    int apply(int below, int above) {
        return switch (this) {
            case NORMAL -> above;
            case MULTIPLY -> Colors.argb(255, Colors.red(below) * Colors.red(above) / 255.0,
                    Colors.green(below) * Colors.green(above) / 255.0, Colors.blue(below) * Colors.blue(above) / 255.0);
            case SCREEN -> Colors.argb(255, screen(Colors.red(below), Colors.red(above)),
                    screen(Colors.green(below), Colors.green(above)), screen(Colors.blue(below), Colors.blue(above)));
        };
    }

    private static double screen(int a, int b) { return 255 - (255 - a) * (255 - b) / 255.0; }
}

package dev.paperstage.engine;

/** Thứ đang được chọn để sửa; giao diện web và CLI dùng chung. */
public final class Selection {
    private String model = "";
    private String sheet = "";
    private String layer = "base";
    private String clip = "";

    public String model() { return model; }
    public String sheet() { return sheet; }
    public String layer() { return layer; }
    /** Chuyển động đang xem thử trong xưởng, rỗng là đứng yên. */
    public String clip() { return clip; }

    public void selectModel(String id) {
        if (id.equals(model)) return;
        model = id;
        clip = "";
        selectSheet("");
    }

    public void selectSheet(String name) {
        sheet = name;
        layer = "base";
    }

    public void selectLayer(String name) { layer = name; }
    public void previewClip(String name) { clip = name; }
}

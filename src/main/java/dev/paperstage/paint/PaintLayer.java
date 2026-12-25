package dev.paperstage.paint;

/** Một lớp màu trong bức vẽ của tờ giấy. */
public final class PaintLayer {
    private final String name;
    private final Bitmap bitmap;
    private double opacity = 1;
    private boolean visible = true;
    private double glow;
    private BlendMode blend = BlendMode.NORMAL;

    public PaintLayer(String name, Bitmap bitmap) {
        this.name = name;
        this.bitmap = bitmap;
    }

    public String name() { return name; }
    public Bitmap bitmap() { return bitmap; }
    public double opacity() { return opacity; }
    public void setOpacity(double value) { opacity = Math.clamp(value, 0.0, 1.0); }
    public boolean visible() { return visible; }
    public void setVisible(boolean value) { visible = value; }
    /** Mức tự phát sáng 0..1, dùng cho cửa sổ và đèn. */
    public double glow() { return glow; }
    public void setGlow(double value) { glow = Math.clamp(value, 0.0, 1.0); }
    public BlendMode blend() { return blend; }
    public void setBlend(BlendMode value) { blend = value; }
}

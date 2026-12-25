package dev.paperstage.model;

import dev.paperstage.geometry.OutlineSimplifier;
import dev.paperstage.geometry.Polygon2;
import dev.paperstage.math.Affine;
import dev.paperstage.math.Vec3;
import dev.paperstage.paint.PaintDocument;

/** Một tờ giấy cắt: đường viền, bức vẽ và vị trí trong mô hình. */
public final class PaperSheet {
    public static final int DEFAULT_RIM = 0xffb08d7c;
    private static final double COLLISION_TOLERANCE = 0.04;

    private final String name;
    private Vec3 position = Vec3.ZERO;
    private Rotation rotation = Rotation.NONE;
    private Polygon2 outline;
    private Polygon2 collisionOutline;
    private PaintDocument paint;
    private int rimColor = DEFAULT_RIM;
    private double grain = 1;
    private Form form = Form.FLAT;
    private boolean solid;
    private boolean visible = true;
    private String parent = "";

    public PaperSheet(String name, Polygon2 outline, PaintDocument paint) {
        this.name = name;
        this.paint = paint;
        setOutline(outline);
    }

    /** Bản sao độc lập về vị trí; dùng chung bức vẽ để tiết kiệm bộ nhớ texture. */
    public PaperSheet copyAs(String newName) {
        PaperSheet copy = new PaperSheet(newName, outline, paint);
        copy.position = position;
        copy.rotation = rotation;
        copy.rimColor = rimColor;
        copy.grain = grain;
        copy.form = form;
        copy.solid = solid;
        copy.visible = visible;
        copy.parent = parent;
        return copy;
    }

    public String name() { return name; }
    public Vec3 position() { return position; }
    public void setPosition(Vec3 value) { position = value; }
    public Rotation rotation() { return rotation; }
    public void setRotation(Rotation value) { rotation = value; }
    public Affine frame() { return rotation.at(position); }
    public Polygon2 outline() { return outline; }
    /** Viền rút gọn cho vật lý. */
    public Polygon2 collisionOutline() { return collisionOutline; }
    public PaintDocument paint() { return paint; }
    public void setPaint(PaintDocument value) { paint = value; }
    public int rimColor() { return rimColor; }
    public void setRimColor(int value) { rimColor = value; }
    /** Độ "giấy" khi hiện: vân nhàu, mép sáng, bóng sát mép. 1 là giấy cắt rõ, 0 là phẳng mịn. */
    public double grain() { return grain; }
    public void setGrain(double value) { grain = Math.clamp(value, 0.0, 1.0); }
    /** Hình khối khi tờ giấy phồng, cuộn, nhăn hay chạy theo đường cong. */
    public Form form() { return form; }
    public void setForm(Form value) { form = value; }
    /** Tờ cứng thì nhân vật đứng lên được và bị chặn lại. */
    public boolean solid() { return solid; }
    public void setSolid(boolean value) { solid = value; }
    public boolean visible() { return visible; }
    public void setVisible(boolean value) { visible = value; }
    /** Tên tờ cha: khi cha chuyển động, tờ này đi theo. */
    public String parent() { return parent; }
    public void setParent(String value) { parent = value; }

    public void setOutline(Polygon2 value) {
        outline = value;
        collisionOutline = OutlineSimplifier.simplify(value, COLLISION_TOLERANCE);
    }
}

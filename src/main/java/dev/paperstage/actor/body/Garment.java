package dev.paperstage.actor.body;

import dev.paperstage.actor.mesh.Mesh;

/**
 * Một mảnh của nhân vật. material cho bộ đổ màu; cloth khác null thì lưới đổi mỗi khung theo mô phỏng.
 * fine: da vẽ kỹ (bàn tay, bàn chân), uv của lưới là khoảng cách tới mép móng và tới nếp gấp (cm).
 */
public record Garment(Material material, Mesh mesh, Cloth cloth, boolean fine) {
    public Garment(Material material, Mesh mesh, Cloth cloth) { this(material, mesh, cloth, false); }

    /** code là số chất liệu mà bộ đổ màu nhận. */
    public enum Material {
        SKIN(1), SHIRT(2), SKIRT(3), COLLAR(4), BELT(5), TROUSERS(6), AO_DAI(7), COAT(10), LAPEL(11), COAT_TAIL(12), STRAP(13), BUTTON(14), TIE(15), SHIRT_COLLAR(16), COAT_COLLAR(17);

        private final int code;

        Material(int code) { this.code = code; }

        public int code() { return code; }
    }

    public static Garment of(Material material, Mesh mesh) { return new Garment(material, mesh, null); }

    /** Da bàn tay, bàn chân có móng và nếp gấp ghi trong uv. */
    public static Garment fineSkin(Mesh mesh) { return new Garment(Material.SKIN, mesh, null, true); }
}

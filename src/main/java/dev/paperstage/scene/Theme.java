package dev.paperstage.scene;

import dev.paperstage.math.Vec3;

import java.util.Locale;

/** Tông màu và ánh sáng của cảnh. Màu dạng 0xRRGGBB. */
public enum Theme {
    /** Đỏ nâu hoàng hôn. */
    DUSK(0x1b1012, 0x8a5a4c, 0x7d5a55, 0xffc9a0, 0x6f4640, 0x3a2927, 0.016, new Vec3(0.55, 0.5, -0.8)),
    /** Xanh đêm trăng. */
    MOON(0x0a1222, 0x3f6694, 0x48658f, 0xa9cdf5, 0x2f527c, 0x3f3c40, 0.018, new Vec3(0.55, -0.5, -0.8)),
    /** Ánh sáng trắng, dùng trong xưởng để thấy đúng màu đã vẽ. */
    STUDIO(0xcfd8e0, 0xe8edf0, 0xa8a8a8, 0xffffff, 0xd5dde2, 0x24b14d, 0.004, new Vec3(0.6, 0.45, -0.9)),
    /** Phim anime: bóng xanh tím, vùng sáng hổ phách và sương nền ấm. */
    CINEMA(0x271b26, 0xc88459, 0x79646b, 0xffc18a, 0x59444a, 0x51413d, 0.012, new Vec3(0.48, 0.32, -0.82)),
    /** Đêm khuya: tối xanh tím, ánh trăng lạnh, đèn vàng nổi bật. */
    NIGHT(0x07080e, 0x10121e, 0x55516e, 0x5d6894, 0x14131f, 0x1d1b25, 0.002, new Vec3(-0.45, -0.25, -0.86));

    private final int skyTop;
    private final int skyBottom;
    private final int ambient;
    private final int keyLight;
    private final int fog;
    private final int ground;
    private final double fogDensity;
    private final Vec3 lightDirection;

    Theme(int skyTop, int skyBottom, int ambient, int keyLight, int fog, int ground,
          double fogDensity, Vec3 lightDirection) {
        this.skyTop = skyTop;
        this.skyBottom = skyBottom;
        this.ambient = ambient;
        this.keyLight = keyLight;
        this.fog = fog;
        this.ground = ground;
        this.fogDensity = fogDensity;
        this.lightDirection = lightDirection.normalized();
    }

    public int skyTop() { return skyTop; }
    public int skyBottom() { return skyBottom; }
    public int ambient() { return ambient; }
    public int keyLight() { return keyLight; }
    public int fog() { return fog; }
    public int ground() { return ground; }
    public double fogDensity() { return fogDensity; }
    public Vec3 lightDirection() { return lightDirection; }

    public static Theme parse(String name) {
        try {
            return valueOf(name.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Tông màu phải là dusk, moon, studio, cinema hoặc night");
        }
    }
}

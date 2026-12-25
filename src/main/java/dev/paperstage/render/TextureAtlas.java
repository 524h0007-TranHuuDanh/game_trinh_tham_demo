package dev.paperstage.render;

import dev.paperstage.geometry.Polygon2;
import dev.paperstage.model.PaperSheet;
import dev.paperstage.paint.Bitmap;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PaperFinish;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Gộp mọi bức vẽ vào vài trang texture lớn để cả ô map chỉ cần một lệnh vẽ.
 * Ghi nhật ký vùng thay đổi nên trình duyệt chỉ tải lại phần vừa vẽ.
 */
public final class TextureAtlas {
    public static final int PAGE_SIZE = 2048;
    private static final int GUTTER = 8;

    /** Hai tờ dùng chung bức vẽ, đường viền và màu mép thì dùng chung texture. */
    private record Key(PaintDocument paint, Polygon2 outline, int rim, double grain) {
        static Key of(PaperSheet s) { return new Key(s.paint(), s.outline(), s.rimColor(), s.grain()); }
        Bitmap render() { return PaperFinish.render(paint, outline, rim, grain); }
    }

    private record Change(int revision, AtlasRegion area) { }

    private final Map<Key, AtlasRegion> regions = new HashMap<>();
    private final List<SkylinePacker> packers = new ArrayList<>();
    private final List<int[]> pages = new ArrayList<>();
    private final List<Change> changes = new ArrayList<>();
    private int revision;

    public int revision() { return revision; }
    public int pageCount() { return pages.size(); }

    /** Vùng texture của tờ giấy; chưa có thì tạo và nướng ngay. */
    public AtlasRegion region(PaperSheet sheet) {
        Key key = Key.of(sheet);
        AtlasRegion known = regions.get(key);
        return known != null ? known : store(key, key.render());
    }

    /** Nướng trước nhiều tờ: phần tính vân giấy chạy song song, phần xếp chỗ chạy tuần tự. */
    public void prepare(Collection<PaperSheet> sheets) {
        List<Key> missing = sheets.stream().map(Key::of).filter(k -> !regions.containsKey(k)).distinct().toList();
        List<Bitmap> images = missing.parallelStream().map(Key::render).toList();
        for (int i = 0; i < missing.size(); i++) store(missing.get(i), images.get(i));
    }

    /** Nướng lại các vùng dùng bức vẽ này sau khi nó bị sửa. */
    public void refresh(PaintDocument paint) {
        for (Map.Entry<Key, AtlasRegion> e : regions.entrySet()) {
            if (e.getKey().paint == paint) write(e.getValue(), e.getKey().render());
        }
    }

    public void clear() {
        regions.clear();
        packers.clear();
        pages.clear();
        changes.clear();
        revision++;
    }

    public List<AtlasRegion> changesSince(int since) {
        return changes.stream().filter(c -> c.revision > since).map(Change::area).toList();
    }

    public int[] page(int index) { return pages.get(index); }

    /** Xuất vùng pixel theo thứ tự byte R, G, B, A (A là mức phát sáng). */
    public static byte[] rgba(int[] page, int left, int top, int width, int height) {
        byte[] out = new byte[width * height * 4];
        int i = 0;
        for (int y = top; y < top + height; y++) {
            for (int x = left; x < left + width; x++) {
                int c = page[y * PAGE_SIZE + x];
                out[i++] = (byte) (c >> 16);
                out[i++] = (byte) (c >> 8);
                out[i++] = (byte) c;
                out[i++] = (byte) (c >>> 24);
            }
        }
        return out;
    }

    private AtlasRegion store(Key key, Bitmap image) {
        AtlasRegion region = allocate(image.width, image.height);
        regions.put(key, region);
        write(region, image);
        return region;
    }

    private AtlasRegion allocate(int width, int height) {
        int w = width + GUTTER * 2;
        int h = height + GUTTER * 2;
        for (int page = 0; ; page++) {
            if (page == packers.size()) {
                packers.add(new SkylinePacker(PAGE_SIZE));
                pages.add(new int[PAGE_SIZE * PAGE_SIZE]);
            }
            int[] at = packers.get(page).insert(w, h);
            if (at != null) return new AtlasRegion(page, at[0] + GUTTER, at[1] + GUTTER, width, height);
        }
    }

    /** Chép ảnh và kéo giãn pixel mép ra lề để không bị lem màu khi thu nhỏ. */
    private void write(AtlasRegion r, Bitmap image) {
        int[] page = pages.get(r.page());
        for (int y = -GUTTER; y < r.height() + GUTTER; y++) {
            int sy = Math.clamp(y, 0, r.height() - 1);
            for (int x = -GUTTER; x < r.width() + GUTTER; x++) {
                int sx = Math.clamp(x, 0, r.width() - 1);
                page[(r.y() + y) * PAGE_SIZE + r.x() + x] = image.get(sx, sy);
            }
        }
        AtlasRegion padded = new AtlasRegion(r.page(), r.x() - GUTTER, r.y() - GUTTER,
                r.width() + GUTTER * 2, r.height() + GUTTER * 2);
        changes.removeIf(c -> c.area.equals(padded));
        changes.add(new Change(++revision, padded));
    }
}

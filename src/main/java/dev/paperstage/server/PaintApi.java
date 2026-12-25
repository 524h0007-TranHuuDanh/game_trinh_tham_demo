package dev.paperstage.server;

import com.sun.net.httpserver.HttpExchange;
import dev.paperstage.engine.Engine;
import dev.paperstage.engine.EngineLoop;
import dev.paperstage.paint.Brush;
import dev.paperstage.paint.ColorSource;
import dev.paperstage.paint.Colors;
import dev.paperstage.paint.CoverageMask;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PixelRect;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.util.Arrays;

/** Vẽ trực tiếp bằng chuột: trình duyệt gửi điểm, engine tô và trả về đúng vùng vừa đổi. */
final class PaintApi {
    private record Patch(PixelRect area, byte[] rgba) { }

    private final Engine engine;
    private final EngineLoop loop;

    PaintApi(Engine engine, EngineLoop loop) {
        this.engine = engine;
        this.loop = loop;
    }

    void stroke(HttpExchange x) throws Exception {
        JsonView json = JsonView.of(Json.parse(Http.text(x)));
        Patch patch = loop.call(() -> {
            PaintDocument doc = engine.workspace().selectedSheet().paint();
            if (json.has("brush")) engine.beginStroke(brush(json.child("brush")));
            PixelRect changed = new PixelRect(0, 0, 0, 0);
            double[] points = json.numbers("points");
            for (int i = 0; i + 1 < points.length; i += 2) changed = changed.union(engine.extendStroke(points[i], points[i + 1]));
            if (json.flag("end", false)) engine.endStroke();
            return patch(doc, changed);
        });
        send(x, patch);
    }

    void image(HttpExchange x) throws Exception {
        send(x, loop.call(() -> {
            PaintDocument doc = engine.workspace().selectedSheet().paint();
            return patch(doc, doc.bounds());
        }));
    }

    /** Nhập ảnh có sẵn vào lớp đang chọn, co giãn vừa tờ giấy. */
    void importImage(HttpExchange x) throws Exception {
        BufferedImage source = ImageIO.read(new ByteArrayInputStream(Http.body(x)));
        if (source == null) throw new IllegalArgumentException("Chỉ đọc được ảnh PNG, JPG, GIF hoặc BMP");
        loop.call(() -> {
            engine.endStroke();
            PaintDocument doc = engine.workspace().selectedSheet().paint();
            BufferedImage scaled = new BufferedImage(doc.width(), doc.height(), BufferedImage.TYPE_INT_ARGB);
            Graphics2D g = scaled.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.drawImage(source, 0, 0, doc.width(), doc.height(), null);
            g.dispose();
            float[] everywhere = new float[doc.width() * doc.height()];
            Arrays.fill(everywhere, 1);
            ColorSource colors = scaled::getRGB;
            engine.history().begin();
            doc.paint(engine.workspace().selectedLayer(), new CoverageMask(doc.bounds(), everywhere), colors, 1);
            engine.markPainted(engine.workspace().selectedModel(), doc);
            engine.history().commit("nhập ảnh", "");
            return null;
        });
        Http.json(x, 200, "{\"ok\":true}");
    }

    private static Brush brush(JsonView json) {
        return new Brush(Brush.Tip.parse(json.text("tip", "round")), json.number("radius", 4), json.number("hardness", 0.8),
                json.number("opacity", 1), Colors.parse(json.text("color", "#000000")), json.flag("eraser", false));
    }

    private static Patch patch(PaintDocument doc, PixelRect area) {
        if (area.isEmpty()) return new Patch(new PixelRect(0, 0, 0, 0), new byte[0]);
        int[] pixels = doc.composite(area);
        byte[] out = new byte[pixels.length * 4];
        for (int i = 0; i < pixels.length; i++) {
            out[i * 4] = (byte) (pixels[i] >> 16);
            out[i * 4 + 1] = (byte) (pixels[i] >> 8);
            out[i * 4 + 2] = (byte) pixels[i];
            out[i * 4 + 3] = (byte) (pixels[i] >>> 24);
        }
        return new Patch(area, out);
    }

    private static void send(HttpExchange x, Patch patch) throws Exception {
        PixelRect a = patch.area();
        x.getResponseHeaders().set("X-Area", a.x() + "," + a.y() + "," + a.width() + "," + a.height());
        Http.send(x, 200, "application/octet-stream", patch.rgba());
    }
}

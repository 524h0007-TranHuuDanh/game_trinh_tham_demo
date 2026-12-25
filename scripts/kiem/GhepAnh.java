// Ghép ảnh trong một thư mục thành các tấm 4x4 có ghi tên khung: java scripts/kiem/GhepAnh.java shots/soi shots/tam
import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.Arrays;

public class GhepAnh {
    public static void main(String[] args) throws Exception {
        File[] files = new File(args[0]).listFiles((d, n) -> n.endsWith(".png"));
        Arrays.sort(files);
        new File(args[1]).mkdirs();
        int cw = 400, ch = 300;
        for (int sheet = 0; sheet * 16 < files.length; sheet++) {
            BufferedImage out = new BufferedImage(cw * 4, ch * 4, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = out.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            for (int i = 0; i < 16 && sheet * 16 + i < files.length; i++) {
                File f = files[sheet * 16 + i];
                BufferedImage in = ImageIO.read(f);
                int x = i % 4 * cw, y = i / 4 * ch;
                double k = Math.min((double) cw / in.getWidth(), (double) ch / in.getHeight());
                g.drawImage(in, x, y, (int) (in.getWidth() * k), (int) (in.getHeight() * k), null);
                g.setColor(Color.BLACK);
                g.fillRect(x, y, cw, 16);
                g.setColor(Color.YELLOW);
                g.drawString(f.getName().replace(".png", ""), x + 4, y + 12);
            }
            g.dispose();
            ImageIO.write(out, "jpg", new File(args[1], String.format("tam_%02d.jpg", sheet)));
        }
        System.out.println(files.length + " ảnh");
    }
}

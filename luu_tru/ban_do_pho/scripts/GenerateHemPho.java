import java.awt.*;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.Random;
import javax.imageio.ImageIO;

/** Reproducible hand-painted style layers for the Hem Pho anime scene. */
public final class GenerateHemPho {
    static final int W=2048,H=1152;
    static final Random R=new Random(72341);
    static Color c(String s){return Color.decode(s);}
    static BufferedImage image(){return new BufferedImage(W,H,BufferedImage.TYPE_INT_ARGB);}
    static Graphics2D g(BufferedImage i){Graphics2D g=i.createGraphics();g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);g.setRenderingHint(RenderingHints.KEY_RENDERING,RenderingHints.VALUE_RENDER_QUALITY);return g;}
    static void save(BufferedImage i,String name)throws Exception{ImageIO.write(i,"png",new File("data/sprites/maps/hem_pho/"+name+".png"));}
    static void fill(Graphics2D g,Color c,int x,int y,int w,int h){g.setColor(c);g.fillRect(x,y,w,h);}
    static void stroke(Graphics2D g,Color c,float w){g.setColor(c);g.setStroke(new BasicStroke(w,BasicStroke.CAP_ROUND,BasicStroke.JOIN_ROUND));}
    static void line(Graphics2D g,int x,int y,int a,int b,Color c,float w){stroke(g,c,w);g.drawLine(x,y,a,b);}
    static void oval(Graphics2D g,int x,int y,int w,int h,Color c){g.setColor(c);g.fillOval(x,y,w,h);}
    static void poly(Graphics2D g,Color c,int...p){Path2D q=new Path2D.Double();q.moveTo(p[0],p[1]);for(int k=2;k<p.length;k+=2)q.lineTo(p[k],p[k+1]);q.closePath();g.setColor(c);g.fill(q);}
    static void archWindow(Graphics2D g,int x,int y,int w,int h){
        g.setColor(c("#382b31"));g.fill(new RoundRectangle2D.Double(x,y,w,h,w,w));
        g.setColor(c("#d5a375"));g.fill(new RoundRectangle2D.Double(x+12,y+12,w-24,h-18,w-24,w-24));
        g.setColor(c("#34404a"));g.fill(new RoundRectangle2D.Double(x+22,y+22,w-44,h-38,w-44,w-44));
        line(g,x+w/2,y+20,x+w/2,y+h-8,c("#785444"),9);line(g,x+18,y+h/2,x+w-18,y+h/2,c("#785444"),8);
        line(g,x+5,y+h-4,x+w-5,y+h-4,c("#eab783"),7);
    }
    static void stoneWall(Graphics2D g,int x,int y,int w,int h,int seed){
        Random r=new Random(seed);int row=0;
        for(int yy=y;yy<y+h;yy+=62){int xx=x-(row%2)*44;while(xx<x+w){int bw=88+r.nextInt(83),bh=48+r.nextInt(9);Color[] cs={c("#675054"),c("#745852"),c("#806158"),c("#5e4a50"),c("#8a685b")};Color base=cs[r.nextInt(cs.length)];
            g.setColor(c("#3e333b"));g.fillRoundRect(xx+2,yy+4,bw,bh,12,12);g.setColor(base);g.fillRoundRect(xx,yy,bw,bh,12,12);
            line(g,xx+8,yy+7,xx+bw-10,yy+5,base.brighter(),2);line(g,xx+4,yy+10,xx+2,yy+bh-12,base.darker(),2);
            if(r.nextDouble()<.42){line(g,xx+(int)(bw*.55),yy+12,xx+(int)(bw*.48),yy+31,c("#b2836c"),2);line(g,xx+(int)(bw*.48),yy+31,xx+(int)(bw*.59),yy+40,c("#493a40"),2);}
            xx+=bw+6;}row++;}
    }
    static void timber(Graphics2D g,int x,int y,int w,int h){
        g.setColor(c("#33282c"));g.fill(new Rectangle2D.Double(x-4,y,w+8,h));g.setPaint(new GradientPaint(x,y,c("#8f5e40"),x+w,y,c("#543b34")));g.fillRect(x,y,w,h);
        line(g,x+8,y+8,x+w-8,y+8,c("#c28a5b"),5);line(g,x+w-9,y+3,x+w-9,y+h-3,c("#382d31"),4);
        for(int i=0;i<3;i++){int xx=x+22+i*(w-44)/3;line(g,xx,y+18,xx+9,y+h-18,c("#593b34"),2);}
    }
    static void barrel(Graphics2D g,int x,int y,int w,int h){
        g.setColor(c("#30272c"));g.fill(new RoundRectangle2D.Double(x+3,y+5,w,h,w*.28,w*.28));
        g.setPaint(new GradientPaint(x,y,c("#704733"),x+w,y,c("#ad7446")));g.fill(new RoundRectangle2D.Double(x,y,w,h,w*.28,w*.28));
        g.setColor(c("#c28a52"));g.fillOval(x,y-9,w,27);g.setColor(c("#48373a"));g.fillOval(x+12,y-3,w-24,14);
        for(int b:new int[]{y+34,y+h-44}){g.setColor(c("#544149"));g.fillRoundRect(x-6,b,w+12,26,10,10);line(g,x+2,b+4,x+w-2,b+4,c("#d39a5c"),4);}
        for(int xx=x+22;xx<x+w-10;xx+=26)line(g,xx,y+22,xx+4,y+h-22,c("#4f3732"),3);
    }
    static void lantern(Graphics2D g,int x,int y,int size){
        line(g,x,y-65,x,y-12,c("#362b31"),7);poly(g,c("#443039"),x-size/2,y-12,x+size/2,y-12,x+size/2-7,y+size,x-size/2+7,y+size);
        poly(g,c("#eaa15b"),x-size/2+12,y,x+size/2-12,y,x+size/2-16,y+size-16,x-size/2+16,y+size-16);
        g.setColor(new Color(255,185,95,95));g.fillOval(x-size,y-12,size*2,size*2);line(g,x-size/2,y-14,x+size/2,y-14,c("#201a23"),6);line(g,x-size/2+7,y+size-5,x+size/2-7,y+size-5,c("#201a23"),6);
    }
    static BufferedImage sky(){BufferedImage i=image();Graphics2D g=g(i);g.setPaint(new GradientPaint(0,0,c("#55465d"),0,H,c("#dd986b")));g.fillRect(0,0,W,H);g.setPaint(new RadialGradientPaint(new Point2D.Float(1500,330),650,new float[]{0,.5f,1},new Color[]{new Color(255,203,145,180),new Color(226,148,111,65),new Color(65,53,73,0)}));g.fillRect(0,0,W,H);
        Random r=new Random(81);for(int n=0;n<140;n++){int x=r.nextInt(W),y=r.nextInt(410),w=30+r.nextInt(180);g.setColor(new Color(255,220,177,12+r.nextInt(15)));g.fillOval(x,y,w,2+r.nextInt(5));}g.dispose();return i;}
    static BufferedImage houses(){BufferedImage i=image();Graphics2D g=g(i);
        // Old stone facades, a narrow alley opening, timber braces and inset windows.
        g.setPaint(new GradientPaint(0,170,c("#8e665d"),0,H,c("#493a43")));g.fillRect(0,160,W,H-160);
        stoneWall(g,0,260,780,870,77);stoneWall(g,1270,230,778,900,142);
        poly(g,c("#55424a"),0,260,0,140,140,60,770,180,790,285);poly(g,c("#44353f"),1260,280,1280,160,1870,58,2048,145,2048,274);
        archWindow(g,190,340,190,265);archWindow(g,1440,350,195,272);archWindow(g,1740,300,190,245);
        // central arch and receding alley
        g.setColor(c("#302a35"));g.fill(new RoundRectangle2D.Double(765,340,510,700,245,250));g.setColor(c("#bd8966"));g.fill(new RoundRectangle2D.Double(795,370,450,670,220,220));g.setColor(c("#39404b"));g.fill(new RoundRectangle2D.Double(832,405,376,635,185,185));
        poly(g,c("#77544e"),850,1040,890,535,1150,535,1190,1040);poly(g,c("#ae7659"),925,1040,952,650,1088,650,1116,1040);
        for(int k=0;k<9;k++){int y=580+k*53;line(g,895-k*3,y,1160+k*3,y,c(k%2==0?"#ca9568":"#654650"),5);}
        for(int side:new int[]{0,2048}){timber(g,side==0?70:1950,180,28,920);}for(int y=235;y<1080;y+=215){timber(g,0,y,760,20);timber(g,1280,y,768,20);}
        // diagonal timber braces
        line(g,90,260,700,710,c("#a5744f"),19);line(g,1950,265,1360,690,c("#a5744f"),19);
        for(int n=0;n<55;n++){int x=R.nextInt(W),y=270+R.nextInt(780);g.setColor(new Color(239,175,117,8+R.nextInt(14)));g.fillOval(x,y,10+R.nextInt(90),3+R.nextInt(12));}
        lantern(g,480,430,85);lantern(g,1565,510,72);g.dispose();return i;}
    static void cloth(Graphics2D g){
        int[] x={0,80,190,315,450,590,735,875,1015}, top={0,18,0,14,0,16,0,17,0}, bottom={335,360,340,380,350,372,338,360,332};
        for(int k=0;k<x.length-1;k++){poly(g,k%2==0?c("#d3a06f"):c("#bd865f"),x[k],top[k],x[k+1],top[k+1],x[k+1]-8,bottom[k+1],x[k]+10,bottom[k]);line(g,x[k]+8,top[k]+8,x[k]+5,bottom[k]-12,c("#e4ba86"),4);}
        for(int k=0;k<x.length-1;k++){int xx=x[k]+12;poly(g,c("#94705d"),xx,bottom[k]-13,xx+94,bottom[k]-4,xx+45,bottom[k]+55);}
        for(int k=0;k<10;k++){int xx=20+k*94;line(g,xx,15,xx+5,337,c("#72503f"),4);}
    }
    static BufferedImage stalls(){BufferedImage i=image();Graphics2D g=g(i);g.translate(410,220);g.scale(.60,.60);
        // Left hand stall: canopy, shelf, counter, boards and wares.
        timber(g,44,180,26,750);timber(g,1000,180,25,750);line(g,46,190,1010,190,c("#3c2b31"),20);cloth(g);
        g.setPaint(new GradientPaint(0,530,c("#9a6547"),0,990,c("#654239")));g.fillRoundRect(0,530,1080,440,15,15);fill(g,c("#392e34"),0,530,1080,32);
        for(int x=28;x<1060;x+=115){line(g,x,575,x-8,942,c("#513733"),8);line(g,x+12,590,x+5,910,c("#c38a56"),3);}
        g.setPaint(new GradientPaint(0,504,c("#c28958"),0,568,c("#583d37")));g.fillRoundRect(-30,495,1120,85,15,15);line(g,5,505,1057,505,c("#e2aa68"),8);
        // jars, baskets, folded cloth and bread on shelves
        for(int n=0;n<5;n++){int x=75+n*190;g.setColor(c("#49343a"));g.fillRoundRect(x,408,142,88,12,12);g.setColor(c(n%2==0?"#b9784b":"#806047"));g.fillRoundRect(x+5,414,132,75,10,10);for(int k=0;k<7;k++)line(g,x+12+k*18,425,x+9+k*18,482,c("#48353a"),3);}
        for(int n=0;n<7;n++){int x=74+n*133;int y=464+(n%2)*8;g.setColor(c("#51363a"));g.fillOval(x,y,58,48);g.setPaint(new GradientPaint(x,y,c("#d79b5d"),x+35,y+45,c("#99553d")));g.fillOval(x+3,y+2,52,42);g.setColor(c("#f1bc72"));g.fillOval(x+14,y+7,20,11);}
        // Right side barrel store, several sizes and a pulley wheel.
        barrel(g,1285,525,250,405);barrel(g,1550,445,305,510);barrel(g,1800,625,170,310);
        g.setColor(c("#44363b"));g.setStroke(new BasicStroke(27));g.drawOval(1840,230,300,320);g.setStroke(new BasicStroke(13));g.drawOval(1880,270,220,240);line(g,1990,245,1990,530,c("#403238"),18);line(g,1850,385,2130,385,c("#403238"),18);
        // Crates and stacked sacks at the foot of the stall
        for(int k=0;k<4;k++){int x=1080+k*158,y=930-(k%2)*43;g.setColor(c("#3d3034"));g.fillRect(x,y,145,152);g.setPaint(new GradientPaint(x,y,c("#bd8150"),x+145,y+145,c("#6e4939")));g.fillRect(x+7,y+6,131,137);for(int j=0;j<5;j++)line(g,x+10+j*28,y+8,x+10+j*26,y+137,c("#523932"),4);line(g,x+7,y+62,x+137,y+62,c("#d29a5c"),5);}
        g.dispose();return i;}
    static BufferedImage ground(){BufferedImage i=image();Graphics2D g=g(i);g.setPaint(new GradientPaint(0,0,c("#6a5351"),0,H,c("#362f3a")));g.fillRect(0,0,W,H);
        // Perspective cobbles fan out from the alley mouth.
        int[] rows={0,75,145,220,305,402,515,650,820,1030,1280};Random r=new Random(238);for(int j=0;j<rows.length-1;j++){int ya=rows[j],yb=rows[j+1],step=90+j*11;int offset=(j%2)*step/2;for(int x=-step;x<W+step;x+=step){int xx=x+offset+(r.nextInt(17)-8);int v=r.nextInt(35)-17;Color base=new Color(clamp(111+v-j,30,190),clamp(83+v-j,30,170),clamp(80+v-j/2,30,165));poly(g,c("#352e37"),xx,ya+4,xx+step-8,ya+4,xx+step+7,yb-5,xx-8,yb-5);poly(g,base,xx+3,ya+3,xx+step-12,ya+8,xx+step-3,yb-8,xx+5,yb-8);line(g,xx+10,ya+12,xx+step-20,ya+15,base.brighter(),3);line(g,xx+step-7,ya+20,xx+step,yb-12,c("#4a3b40"),3);}}
        // Warm reflected light toward the upper end; a few dry leaves in front.
        g.setPaint(new RadialGradientPaint(new Point2D.Float(1150,260),900,new float[]{0,1},new Color[]{new Color(247,177,105,90),new Color(247,177,105,0)}));g.fillRect(0,0,W,H);
        for(int k=0;k<35;k++){int x=r.nextInt(W),y=560+r.nextInt(590);g.setColor(c(k%2==0?"#c47a45":"#d29b54"));g.fill(new Ellipse2D.Double(x,y,12+r.nextInt(20),5+r.nextInt(10)));}
        g.dispose();return i;}
    static BufferedImage front(){BufferedImage i=image();Graphics2D g=g(i);for(int k=0;k<4;k++){int x=1220+k*235;poly(g,c("#322a31"),x,H-160,x+185,H-185,x+285,H,x-10,H);poly(g,c("#604337"),x+9,H-148,x+180,H-171,x+266,H,x+1,H);line(g,x+35,H-130,x+194,H-151,c("#ba8050"),7);}
        // silhouettes of leaves and a low iron lantern at the lower corners
        Random r=new Random(190);for(int side:new int[]{0,1})for(int n=0;n<65;n++){int x=side==0?r.nextInt(400):W-400+r.nextInt(400),y=H-310+r.nextInt(340),dx=(r.nextInt(90)-45);g.setColor(c(n%3==0?"#56604b":n%3==1?"#7b704b":"#3e5548"));g.fill(new Ellipse2D.Double(x,y,45+r.nextInt(42),18+r.nextInt(15)));line(g,x+14,y+11,x+dx,y+42,c("#514339"),4);}
        lantern(g,95,H-270,100);lantern(g,W-90,H-300,90);g.dispose();return i;}
    static int clamp(int v,int a,int b){return Math.max(a,Math.min(b,v));}
    static BufferedImage preview()throws Exception{BufferedImage out=new BufferedImage(1600,900,BufferedImage.TYPE_INT_ARGB);Graphics2D g=g(out);BufferedImage s=ImageIO.read(new File("data/sprites/maps/hem_pho/sky.png")),h=ImageIO.read(new File("data/sprites/maps/hem_pho/houses.png")),f=ImageIO.read(new File("data/sprites/maps/hem_pho/ground.png")),m=ImageIO.read(new File("data/sprites/maps/hem_pho/stalls.png")),z=ImageIO.read(new File("data/sprites/maps/hem_pho/front.png"));g.drawImage(s,0,0,1600,900,null);g.drawImage(h,0,0,1600,900,null);g.setClip(0,520,1600,380);g.drawImage(f,0,520,1600,900,0,340,2048,1152,null);g.setClip(null);g.drawImage(m,0,0,1600,900,null);g.drawImage(z,0,0,1600,900,null);g.dispose();return out;}
    public static void main(String[]args)throws Exception{new File("data/sprites/maps/hem_pho").mkdirs();save(sky(),"sky");save(houses(),"houses");save(stalls(),"stalls");save(ground(),"ground");save(front(),"front");save(preview(),"preview");}
}

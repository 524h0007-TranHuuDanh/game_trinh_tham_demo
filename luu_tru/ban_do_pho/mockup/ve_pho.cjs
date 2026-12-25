// Vẽ phông hẻm phố chợ chiều (map hem_pho) kiểu nền phim: trời hoàng hôn, nhà ống, đèn lồng, nền ướt.
// Hậu cảnh và tiền cảnh làm mờ nhẹ để hai nhân vật nổi lên như có độ sâu ống kính.
// Chạy: node mockup/ve_pho.cjs
const fs = require('fs'), path = require('path'), cp = require('child_process');

const page = `<pre id=o></pre><script>onerror=(m,s,l)=>{o.textContent='ERR '+m+' @'+l};
let seed=41;const R=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(seed/2147483647)*(a-b)};
const pick=a=>a[Math.floor(R(a.length))%a.length];
let c,g,W,H;const out={};
function start(w,h){c=document.createElement('canvas');c.width=W=w;c.height=H=h;g=c.getContext('2d');g.lineJoin=g.lineCap='round'}
function poly(p,fill,line,lw=2.5){g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}}
const box=(x,y,w,h,f,l,lw)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,l,lw);
const oval=(x,y,rx,ry,f)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=f;g.fill()};
const line=(p,col,w)=>{g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.strokeStyle=col;g.lineWidth=w;g.stroke()};
const grad=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach((v,i)=>q.addColorStop(i/(s.length-1),v));return q};
function glow(x,y,r,rgb,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba('+rgb+','+a+')');q.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function leaves(x,y,r,n,cols){for(let i=0;i<n;i++){const a=R(7),d=Math.sqrt(R())*r;g.save();g.translate(x+Math.cos(a)*d,y+Math.sin(a)*d*.75);g.rotate(R(7));oval(0,0,r*.2,r*.09,pick(cols));g.restore()}}
// đèn lồng: thân bầu, nan dọc, tua, quầng sáng
function lantern(x,y,r,col='#d8462f'){glow(x,y,r*4.2,'255,176,96',.34);line([[x,y-r*2.2],[x,y-r]],'#2a1d25',3);
  oval(x,y,r,r*1.15,col);glow(x,y,r*1.1,'255,214,150',.75);
  for(const k of [-.55,0,.55]){g.beginPath();g.ellipse(x,y,Math.abs(k)*r+1,r*1.12,0,0,7);g.strokeStyle='rgba(110,25,25,.45)';g.lineWidth=1.5;g.stroke()}
  box(x-r*.55,y-r*1.3,r*1.1,r*.28,'#3a2426');box(x-r*.55,y+r*1.05,r*1.1,r*.28,'#3a2426');line([[x,y+r*1.3],[x,y+r*2.1]],'#e0a24a',3)}
// vẽ lớp đang có qua bộ lọc mờ
function soften(px){const copy=document.createElement('canvas');copy.width=W;copy.height=H;copy.getContext('2d').drawImage(c,0,0);g.clearRect(0,0,W,H);g.filter='blur('+px+'px)';g.drawImage(copy,0,0);g.filter='none'}

// ---- trời hoàng hôn và phố xa (nằm rất xa)
start(2048,760);g.fillStyle=grad(0,0,0,H,'#2c3566','#6c5a8c','#d98a7e','#ffc98a');g.fillRect(0,0,W,H);
glow(1330,520,620,'255,205,140',.75);oval(1330,540,58,58,'#ffe2ae');
for(let i=0;i<34;i++){const x=R(W),y=R(440,40),w=R(300,90);oval(x,y,w,R(16,5),'rgba(255,183,150,'+R(.34,.12)+')');oval(x+w*.2,y+7,w*.7,R(9,3),'rgba(84,62,112,'+R(.3,.1)+')')}
for(const [base,h,col,a] of [[690,150,'#8d6786',.5],[740,120,'#5f4768',.75]]){for(let x=-40;x<W;){const w=R(130,60),t=base-R(h,30);box(x,t,w+2,H-t,col);if(R()<.5)poly([[x-8,t+3],[x+w/2,t-R(36,14)],[x+w+8,t+3]],col);if(R()<.3)line([[x+w/2,t],[x+w/2,t-R(60,20)]],col,3);
  for(let i=x+12;i<x+w-16;i+=26)for(let j=t+18;j<base+20;j+=32)if(R()<.22){g.fillStyle='rgba(255,208,134,'+a+')';g.fillRect(i,j,9,12)}x+=w}}
soften(1.6);out.sky=c.toDataURL();

// ---- dãy nhà ống (cao 9 m, khoảng 122 điểm ảnh một mét)
start(4096,1100);
const walls=['#c98f6a','#a9707a','#7f8a8c','#c7a873','#8a6a86','#b5685a'],doors=['#2f5f63','#3d5277','#6b3f38','#4c6148'];
for(let x=-40;x<W;){const w=R(470,330),top=R(330,110),wall=pick(walls),door=pick(doors),ground=H-330;
  box(x,top,w,H-top,wall);g.fillStyle=grad(x,0,x+w,0,'rgba(255,190,130,.20)','rgba(40,20,60,.34)');g.fillRect(x,top,w,H-top);
  // mái ngói và gờ
  poly([[x-18,top+8],[x+14,top-64],[x+w-14,top-64],[x+w+18,top+8]],'#7e3f3b');for(let i=x+4;i<x+w;i+=22)line([[i+12,top-60],[i,top+4]],'rgba(40,15,25,.42)',3);
  box(x-18,top+4,w+36,14,'#4f2d33');box(x,top+18,w,22,'rgba(30,14,40,.3)');
  // cửa sổ, ban công
  for(let row=top+76;row<ground-190;row+=232){const n=w>400?3:2,step=w/n;
    for(let i=0;i<n;i++){const wx=x+i*step+step/2-44,lit=R()<.5;box(wx-9,row-9,106,160,'#e2c6a0');box(wx,row,88,142,lit?'#ffcf7e':'#3b2b45');
      if(lit){glow(wx+44,row+70,150,'255,190,110',.3);line([[wx+44,row],[wx+44,row+142]],'#8a5a44',5);line([[wx,row+58],[wx+88,row+58]],'#8a5a44',5)}
      else{box(wx,row,28,142,door);box(wx+60,row,28,142,door);for(let k=row+16;k<row+136;k+=18){line([[wx+4,k],[wx+24,k]],'rgba(0,0,0,.3)',3);line([[wx+64,k],[wx+84,k]],'rgba(0,0,0,.3)',3)}}}
    if(R()<.7){const by=row+150;box(x+16,by,w-32,13,'#4b333d');for(let k=x+28;k<x+w-20;k+=26)line([[k,by-52],[k,by]],'#3c2a37',4);line([[x+18,by-54],[x+w-18,by-54]],'#3c2a37',7);
      for(let k=0;k<3;k++)if(R()<.6){const px=x+R(w-60,30);box(px,by-30,30,28,'#9a5340');leaves(px+15,by-42,30,30,['#46694a','#5f8456','#37553f'])}}}
  // tầng trệt: mái hiên, cửa, biển hiệu
  box(x+22,ground+52,w-44,278,'#3d2a38');
  if(R()<.55){glow(x+w/2,ground+190,w*.6,'255,180,100',.55);box(x+40,ground+70,w-80,260,'rgba(255,196,118,.55)');for(let i=0;i<14;i++)box(x+R(w-130,55),ground+pick([150,215,280]),R(34,16),R(46,24),pick(['#8a4a3c','#4f6a70','#a8763f']))}
  else for(let i=x+46;i<x+w-40;i+=34)line([[i,ground+62],[i,H]],'rgba(255,220,180,.14)',5);
  const awn=pick(['#8f3f3a','#3d6468','#9a6a35']);poly([[x+4,ground+18],[x+w-4,ground+18],[x+w+16,ground+72],[x-16,ground+72]],awn,'#2c1a26');for(let i=x+30;i<x+w;i+=52)line([[i,ground+20],[i-12,ground+70]],'rgba(255,225,190,.3)',7);
  if(R()<.75){const bx=x+w/2-105;box(bx,ground-50,210,58,pick(['#27524e','#7d2f31','#2e4568']),'#e9c988',3);g.fillStyle='#ffe3ad';g.font='bold 34px Segoe UI';g.textAlign='center';g.textBaseline='middle';g.fillText(pick(['TẠP HÓA','PHỞ GIA TRUYỀN','CHÈ THẬP CẨM','CÀ PHÊ','THUỐC BẮC','MAY ĐO']),bx+105,ground-20,196)}
  if(R()<.5)lantern(x+R(w-60,30),ground+116,19);
  line([[x+w-3,top],[x+w-3,H]],'rgba(30,14,36,.55)',6);x+=w}
// dây điện và đèn lồng giăng
for(let i=0;i<9;i++){const x=i*520+R(120,-120),y=R(330,120);g.beginPath();g.moveTo(x-440,y);g.quadraticCurveTo(x,y+R(130,60),x+440,y+R(30,-30));g.strokeStyle='rgba(35,20,38,.75)';g.lineWidth=3;g.stroke()}
for(let x=90;x<W;x+=R(250,170))lantern(x,H-470+Math.sin(x/170)*34,R(20,15),pick(['#d8462f','#e8823a','#c9364a']));
g.globalCompositeOperation='source-atop';g.fillStyle=grad(0,0,0,H,'rgba(120,90,150,.28)','rgba(255,170,120,.20)');g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
soften(2.4);out.houses=c.toDataURL();

// ---- hàng quán (cao 3,4 m, khoảng 188 điểm ảnh một mét); thưa để nhân vật có khoảng thở
start(4096,640);
function crate(x,y,w,col){box(x,y,w,44,'#8d5a3c','#33202a');for(let i=x+14;i<x+w;i+=30)line([[i,y+4],[i,y+40]],'rgba(45,22,28,.5)',3);for(let r=0;r<3;r++)for(let i=x+17+r*13;i<x+w-12-r*13;i+=26){oval(i,y-6-r*18,13,12,col);oval(i-4,y-10-r*18,4,3,'rgba(255,236,200,.6)')}}
for(let x=150;x<W-500;x+=R(1150,900)){const w=R(430,360),stripe=pick([['#a8463f','#e8d3b4'],['#376b6e','#e3cfae'],['#b9763a','#ecd7b2']]);
  glow(x+w/2,330,w*.62,'255,190,104',.5);
  box(x+16,190,15,H-190,'#5a372f','#2c1a26');box(x+w-31,190,15,H-190,'#5a372f','#2c1a26');
  const n=8,step=(w+56)/n;for(let i=0;i<n;i++){const l=x-28+i*step;poly([[l+20,150],[l+step+20,150],[l+step,236],[l,236]],stripe[i%2],'#3a2029');poly([[l,236],[l+step,236],[l+step/2,262]],stripe[i%2],'#3a2029')}
  box(x-28,232,w+56,9,'rgba(40,18,38,.35)');
  box(x,478,w,162,grad(0,478,0,640,'#96603f','#4e3036'),'#2c1a26');for(let k=x+48;k<x+w;k+=48)line([[k,486],[k,636]],'rgba(40,18,30,.5)',3);
  box(x-12,462,w+24,24,'#b57b4e','#2c1a26');crate(x+22,418,w*.42,pick(['#e8853a','#c9463f','#d9b23f']));crate(x+w*.53,418,w*.42,pick(['#8aa04a','#a85a86','#e8a23a']));
  line([[x+w/2,262],[x+w/2,292]],'#2c1a26',3);oval(x+w/2,304,15,15,'#fff0c4');glow(x+w/2,304,130,'255,220,150',.8);
  lantern(x+4,292,21);lantern(x+w-4,292,21)}
for(let x=60;x<W;x+=R(980,620)){box(x-26,H-58,52,56,'#8a4a3c','#2c1a26');leaves(x,H-96,62,70,['#3c6247','#587e4e','#2f4e3b'])}
g.globalCompositeOperation='source-atop';g.fillStyle='rgba(86,54,104,.16)';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
soften(.8);out.stalls=c.toDataURL();

// ---- nền đá lát ướt (mép trên của ảnh là phía xa)
start(4096,1626);g.fillStyle=grad(0,0,0,H,'#4d3a52','#7a5560','#5d4252');g.fillRect(0,0,W,H);
for(let y=0,r=0;y<H;r++){const h=R(66,52);for(let x=-(r%2)*55;x<W;){const w=R(140,90);poly([[x+5,y+4],[x+w-5,y+4+R(4,-4)],[x+w-3,y+h-5],[x+3,y+h-4]],pick(['#8a6468','#7d5a64','#96706c','#745262','#8f6a66']),'rgba(48,28,46,.7)',3);
  line([[x+12,y+9],[x+w-14,y+9]],'rgba(255,200,160,.24)',3);x+=w}y+=h}
// vệt phản chiếu đèn trên mặt đường ướt
for(let x=60;x<W;x+=R(330,190)){const y=R(520,200),len=R(620,260);for(let i=0;i<22;i++){const t=i/22;oval(x+R(16,-16),y+t*len,R(40,14)*(1-t*.5),R(7,3),'rgba(255,'+Math.round(R(200,150))+',104,'+(.3*(1-t)).toFixed(3)+')')}}
for(let i=0;i<7;i++){const x=R(W),y=R(1300,500);oval(x,y,R(260,120),R(46,20),'rgba(150,140,200,.20)')}
for(let i=0;i<240;i++){g.save();g.translate(R(W),R(H));g.rotate(R(7));oval(0,0,10,4,pick(['#c98a3e','#a85c38','#8a7a44']));g.restore()}
g.fillStyle=grad(0,0,0,240,'rgba(36,20,44,.55)','rgba(36,20,44,0)');g.fillRect(0,0,W,240);
g.fillStyle=grad(0,H-420,0,H,'rgba(30,16,36,0)','rgba(30,16,36,.5)');g.fillRect(0,H-420,W,420);
out.ground=c.toDataURL();

// ---- tiền cảnh: lá và giỏ sát máy quay, tối và mờ
start(4096,190);
for(let x=200;x<W;x+=R(1500,1100)){leaves(x,170,80,110,['#22342f','#2f4636','#1b2a2a']);box(x+70,150,110,40,'#2a1c28');for(let i=x+86;i<x+176;i+=20)line([[i,152],[i,188]],'rgba(150,100,80,.35)',4)}
soften(5);out.front=c.toDataURL();

// ---- người gánh hàng đi ngang phía sau (cắt cảnh điều khiển)
start(420,640);
g.beginPath();g.moveTo(14,262);g.quadraticCurveTo(210,196,406,262);g.strokeStyle='#4a2f2c';g.lineWidth=9;g.stroke();
for(const x of [52,368]){for(const d of [-34,0,34])line([[x,258],[x+d,398]],'#3a2530',2.5);poly([[x-52,398],[x+52,398],[x+38,458],[x-38,458]],'#7a5240','#2c1a26');leaves(x,394,48,34,['#4f6f44','#b0683a','#c99a42'])}
poly([[186,430],[212,430],[206,618],[184,618]],'#33283a');poly([[216,430],[244,430],[250,612],[228,616]],'#2b2233');oval(200,624,26,11,'#3d2428');oval(246,620,26,11,'#3d2428');
poly([[176,228],[248,228],[272,450],[160,450]],'#5d4a70','#2c1a26');poly([[180,240],[150,330],[168,340],[202,272]],'#5d4a70','#2c1a26');poly([[244,240],[282,322],[262,336],[226,272]],'#5d4a70','#2c1a26');oval(152,338,11,13,'#c98f74');oval(276,334,11,13,'#c98f74');
oval(214,192,34,38,'#c98f74');oval(197,180,30,34,'#2a1c24');poly([[122,178],[214,104],[306,178]],'#c9a86c','#4a3030');for(let i=150;i<290;i+=34)line([[214,108],[i,176]],'rgba(90,60,30,.5)',2);
g.globalCompositeOperation='source-atop';g.fillStyle='rgba(70,40,84,.25)';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
soften(1.4);out.passer=c.toDataURL();
o.textContent='@@'+JSON.stringify(out)+'@@';
</script>`;

const tmp = path.join(__dirname, '_pho.html');
fs.writeFileSync(tmp, page);
const dom = cp.execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--virtual-time-budget=120000', '--dump-dom', 'file:///' + tmp.replace(/\\/g, '/')], { maxBuffer: 3e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const parts = dom.split('@@');
if (!parts[1]?.startsWith('{')) throw new Error((dom.match(/ERR[^<]*/) || ['chưa vẽ xong'])[0]);
const dir = path.join(__dirname, '../data/sprites/maps/hem_pho');
fs.mkdirSync(dir, { recursive: true });
for (const [n, u] of Object.entries(JSON.parse(parts[1]))) fs.writeFileSync(path.join(dir, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
fs.unlinkSync(tmp);
console.log(fs.readdirSync(dir).join(' '));

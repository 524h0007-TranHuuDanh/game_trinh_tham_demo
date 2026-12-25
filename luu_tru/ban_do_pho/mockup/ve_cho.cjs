// Vẽ phông chợ chiều kiểu nền phim hoạt hình, xuất thành từng lớp để engine dựng theo chiều sâu.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const page = `<pre id=o></pre><script>onerror=(m,s,l)=>{o.textContent='ERR '+m+' @'+l};
let seed=7;const R=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(seed/2147483647)*(a-b)};
const pick=a=>a[Math.floor(R(a.length))%a.length];
let g,W,H;const out={};
function start(w,h){const c=document.createElement('canvas');c.width=W=w;c.height=H=h;g=c.getContext('2d');g.lineJoin=g.lineCap='round';return c}
function poly(p,fill,line='#4a2e2a',lw=3){g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x+R(1.4,-1.4),y+R(1.4,-1.4)));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}}
const box=(x,y,w,h,f,l,lw)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,l,lw);
const shade=(x,y,w,h,a=.22)=>{g.fillStyle='rgba(74,38,70,'+a+')';g.fillRect(x,y,w,h)};
const blob=(x,y,rx,ry,f,line='#4a2e2a',lw=2.5)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=f;g.fill();if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}};
function leaves(x,y,r,n,cols){for(let i=0;i<n;i++){const a=R(7),d=Math.sqrt(R())*r;g.save();g.translate(x+Math.cos(a)*d,y+Math.sin(a)*d*.7);g.rotate(R(7));blob(0,0,r*.19,r*.09,pick(cols),'rgba(40,50,30,.55)',1.5);g.restore()}}
function cloud(x,y,s){for(let i=0;i<9;i++)blob(x+(i-4)*s*.5+R(20,-20),y+R(s*.2,-s*.2)-Math.sin(i/8*3.1)*s*.35,s*(.45+R(.3)),s*.3,'rgba(255,236,214,.8)',null)}

// ---- trời và phố xa
let c=start(2048,760);let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#7fa9d4');gr.addColorStop(.45,'#c9c3d6');gr.addColorStop(.75,'#f7cfa4');gr.addColorStop(1,'#f4b98a');g.fillStyle=gr;g.fillRect(0,0,W,H);
for(let i=0;i<11;i++)cloud(R(W),R(330,60),R(95,45));
for(const [base,h,col,win] of [[640,150,'#c59aa2','#f5d9a8'],[700,130,'#a87b86','#ffe0a0']]){for(let x=-40;x<W;){const w=R(150,70),t=base-R(h,30);g.fillStyle=col;g.fillRect(x,t,w+2,H-t);if(R()<.7){g.beginPath();g.moveTo(x-10,t+4);g.lineTo(x+w/2,t-R(46,20));g.lineTo(x+w+10,t+4);g.fill()}g.fillStyle=win;for(let i=x+14;i<x+w-20;i+=30)for(let j=t+20;j<base+20;j+=38)if(R()<.3)g.fillRect(i,j,11,15);x+=w}}
for(let i=0;i<26;i++)leaves(R(W),R(720,650),R(60,30),46,['#8f9a72','#7d8a68','#a5a878']);
out.sky=c.toDataURL();

// ---- dãy nhà phố
c=start(4096,1100);
const walls=['#e8b868','#dfa56a','#c9d3b0','#e7c9a0','#d98f70','#b7c7c4','#ecd58f'];
const shutter=['#3f7f86','#4a6d8c','#5b8a5e','#8a5a44'];
for(let x=-30;x<W;){const w=R(520,330),top=R(360,120),wall=pick(walls),s=pick(shutter);
  box(x,top,w,H-top,wall);shade(x+w-34,top,34,H-top,.16);
  // mái ngói
  poly([[x-22,top+6],[x+18,top-74],[x+w-18,top-74],[x+w+22,top+6]],'#b0563f');
  for(let i=x+8;i<x+w;i+=26){g.strokeStyle='rgba(74,30,30,.45)';g.lineWidth=3;g.beginPath();g.moveTo(i+8,top-70);g.lineTo(i-4,top+2);g.stroke()}
  box(x-24,top,w+48,16,'#8c4334');shade(x,top+16,w,26,.25);
  for(let row=top+90;row<H-430;row+=230)for(let i=x+52;i<x+w-130;i+=165){
    box(i-10,row-12,112,156,'#f3e3c3');box(i,row,92,132,'#5a4350');
    if(R()<.4){g.fillStyle='#ffd98a';g.fillRect(i+4,row+4,84,124)}
    box(i,row,30,132,s);box(i+62,row,30,132,s);for(let k=row+14;k<row+126;k+=16){shade(i+5,k,20,5,.3);shade(i+67,k,20,5,.3)}
    box(i-16,row+142,124,14,'#d8bd96');shade(i-6,row+156,110,14,.2);
    if(R()<.55){box(i+18,row+116,58,28,'#a9573e');leaves(i+47,row+108,46,34,['#5f8a4c','#7aa35a','#4d7743'])}
  }
  if(R()<.6){const bx=x+R(w-240,30);box(bx,H-452,210,62,pick(['#2f6b63','#9c3b34','#31537e']));g.fillStyle='#fbe7b5';g.font='bold 38px Segoe UI';g.textAlign='center';g.fillText(pick(['TẠP HÓA','PHỞ BÒ','CHÈ NGỌT','BÚN CHẢ','NƯỚC MÍA']),bx+105,H-408)}
  box(x+40,H-340,w-90,340,'#6d4b45');for(let i=x+56;i<x+w-70;i+=44){shade(i,H-330,6,330,.3)}
  x+=w+R(6,0)}
for(let i=0;i<7;i++){const x=R(W),y=R(420,180);g.strokeStyle='#4a3a36';g.lineWidth=3;g.beginPath();g.moveTo(x-420,y);g.quadraticCurveTo(x,y+90,x+420,y-10);g.stroke()}
// hơi ngả sương để lùi ra xa
g.globalCompositeOperation='source-atop';g.fillStyle='rgba(247,205,170,.24)';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
out.houses=c.toDataURL();

// ---- hàng quán
c=start(4096,640);
function fruit(x,y,w,col){box(x,y,w,52,'#b98251');for(let i=x+10;i<x+w;i+=34){g.strokeStyle='rgba(74,40,30,.5)';g.lineWidth=2;g.beginPath();g.moveTo(i,y+4);g.lineTo(i,y+48);g.stroke()}
  for(let r=0;r<3;r++)for(let i=x+18+r*14;i<x+w-12-r*14;i+=27){const cx=i+R(3,-3),cy=y-6-r*19;blob(cx,cy,14,13,col);blob(cx-4,cy-5,4,3,'rgba(255,255,255,.55)',null)}}
function basket(x,y,r,col){poly([[x-r,y-r*.7],[x+r,y-r*.7],[x+r*.7,y],[x-r*.7,y]],'#c8955a');for(let i=1;i<4;i++){g.strokeStyle='rgba(90,55,30,.55)';g.lineWidth=2;g.beginPath();g.moveTo(x-r+i*3,y-r*.7+i*r*.17);g.lineTo(x+r-i*3,y-r*.7+i*r*.17);g.stroke()}leaves(x,y-r*.82,r*.9,26,col)}
const goods=['#f08a3c','#d8473f','#8fb04a','#f3c545','#b9588e'];
for(let x=60;x<W-300;x+=R(820,640)){const w=R(520,440),a=pick([['#d9534a','#f6ead2'],['#3f8f88','#f3e6c6'],['#e79a3f','#fbeccd'],['#5478a8','#f1e7d0']]);
  box(x+18,150,18,H-150,'#7a5138');box(x+w-36,150,18,H-150,'#7a5138');
  shade(x+36,190,w-72,200,.3);
  for(let k=x+52;k<x+w-60;k+=62){g.strokeStyle='#5a3c2c';g.lineWidth=2;g.beginPath();g.moveTo(k,205);g.lineTo(k,250);g.stroke();blob(k,268,17,22,pick(goods))}
  // mái bạt sọc
  const n=9,step=(w+60)/n;for(let i=0;i<n;i++){const l=x-30+i*step;poly([[l+26,86],[l+step+26-6,86],[l+step,196],[l,196]],a[i%2],'#5a302c',2.5);poly([[l,196],[l+step,196],[l+step/2,232]],a[i%2],'#5a302c',2.5)}
  shade(x-30,184,w+60,12,.25);
  box(x,430,w,210,'#a9704a');for(let k=x+54;k<x+w;k+=54){g.strokeStyle='rgba(74,40,30,.55)';g.lineWidth=3;g.beginPath();g.moveTo(k,438);g.lineTo(k,H);g.stroke()}
  box(x-14,412,w+28,30,'#c98d5c');shade(x,442,w,30,.3);
  fruit(x+24,366,w*.44,pick(goods));fruit(x+w*.52,366,w*.42,pick(goods));
  blob(x+w-10,282,30,38,'#e2483d');box(x+w-28,240,36,9,'#c9a44a');box(x+w-28,315,36,9,'#c9a44a');
}
for(let x=30;x<W;x+=R(520,260)){const k=R();if(k<.35)basket(x,H-4,R(70,48),['#6d9a45','#8db553','#557f3d']);
  else if(k<.6)basket(x,H-4,R(62,44),['#e8743a','#d84e3c','#f0a53f']);
  else if(k<.8){box(x-44,H-118,88,116,'#8d5f41');for(const y of [H-100,H-28])box(x-48,y,96,11,'#5d5563');blob(x,H-118,44,12,'#6d4a35')}
  else{box(x-30,H-64,60,62,'#b5634a');leaves(x,H-106,70,70,['#4f8146','#6f9f52','#3f6d3c'])}}
out.stalls=c.toDataURL();

// ---- nền gạch lát
c=start(4096,1626);gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#9d7466');gr.addColorStop(.5,'#c79a7c');gr.addColorStop(1,'#a77d69');g.fillStyle=gr;g.fillRect(0,0,W,H);
for(let y=0,r=0;y<H;r++){const h=R(70,56);for(let x=-(r%2)*60;x<W;){const w=R(150,90);poly([[x+4,y+4],[x+w-4,y+4+R(5,-5)],[x+w-5,y+h-4],[x+5,y+h-5]],pick(['#cfa184','#c4947a','#d5ab8c','#bd8f78','#c99d86']),'rgba(92,56,52,.55)',3);if(R()<.3){g.strokeStyle='rgba(92,56,52,.4)';g.lineWidth=2;g.beginPath();g.moveTo(x+R(w),y+10);g.lineTo(x+R(w),y+h*.6);g.stroke()}x+=w}y+=h}
// bóng đổ dài buổi chiều
for(let x=-200;x<W;x+=R(700,380)){g.fillStyle='rgba(84,44,82,.20)';g.beginPath();g.moveTo(x,0);g.lineTo(x+R(260,150),0);g.lineTo(x+R(640,420),H*.62);g.lineTo(x+300,H*.55);g.fill()}
for(let i=0;i<260;i++){g.save();g.translate(R(W),R(H));g.rotate(R(7));blob(0,0,9,4,pick(['#d99a45','#b96b3c','#8f9a50']),null);g.restore()}
shade(0,0,W,90,.25);
out.ground=c.toDataURL();

// ---- tiền cảnh: vài bụi cây, giỏ ở sát máy quay
c=start(4096,190);
for(let x=60;x<W;x+=R(1100,800)){leaves(x,178,66,80,['#3f6b3a','#567f43','#2f5533','#769a4c']);basket(x+120,188,40,['#e8a13a','#d8603c','#f3c545'])}
out.front=c.toDataURL();
// ---- người gánh hàng đi ngang (dùng cho cắt cảnh)
c=start(420,640);
g.strokeStyle='#8a5a34';g.lineWidth=9;g.beginPath();g.moveTo(14,262);g.quadraticCurveTo(210,196,406,262);g.stroke();
for(const x of [50,370]){g.strokeStyle='#5a3c2c';g.lineWidth=2.5;for(const d of [-34,0,34]){g.beginPath();g.moveTo(x,258);g.lineTo(x+d,398);g.stroke()}basket(x,452,52,['#6d9a45','#8db553','#f0a53f'])}
poly([[186,430],[212,430],[206,618],[184,618]],'#4a3b4a');poly([[216,430],[244,430],[250,612],[228,616]],'#3f3240');blob(200,624,26,11,'#6b3f30');blob(246,620,26,11,'#6b3f30');
poly([[176,228],[248,228],[272,450],[160,450]],'#8d6aa0');shade(230,240,26,205,.22);poly([[180,240],[150,330],[168,340],[202,272]],'#8d6aa0');poly([[244,240],[282,322],[262,336],[226,272]],'#8d6aa0');blob(152,338,11,13,'#eab98f');blob(276,334,11,13,'#eab98f');
blob(214,192,34,38,'#eab98f');blob(197,180,30,34,'#3a2a2a',null);poly([[122,178],[214,104],[306,178]],'#e6cd8c');for(let i=150;i<290;i+=34){g.strokeStyle='rgba(120,90,40,.5)';g.lineWidth=2;g.beginPath();g.moveTo(214,108);g.lineTo(i,176);g.stroke()}
blob(228,192,4,5,'#3a2a2a',null);
out.passer=c.toDataURL();
o.textContent='@@'+JSON.stringify(out)+'@@';
</script>`;
const tmp = path.join(__dirname, '_cho.html');
fs.writeFileSync(tmp, page);
const dom = cp.execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--virtual-time-budget=120000', '--dump-dom', 'file:///' + tmp.replace(/\\/g, '/')], { maxBuffer: 3e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
const parts = dom.split('@@');
if (!parts[1].startsWith('{')) throw new Error((dom.match(/ERR[^<]*/) || ['chưa chạy xong'])[0]);
const dir = path.join(__dirname, '../data/sprites/maps/cho_chieu');
fs.mkdirSync(dir, { recursive: true });
for (const [n, u] of Object.entries(JSON.parse(parts[1]))) fs.writeFileSync(path.join(dir, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
fs.unlinkSync(tmp);
console.log(fs.readdirSync(dir).join(' '));

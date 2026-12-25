/* Sinh từ bản mẫu: bộ đổ màu vẽ diễn viên ra một tấm ảnh trong suốt. */
/** w, h: điểm ảnh; k: điểm ảnh mỗi cm; foot: khoảng chừa dưới chân (cm). */
/** Số xương máy chủ gửi, khớp Bones.COUNT. */
export const BONES = 53;
export const PAPER = { w: 2048, h: 2432, k: 11.2, foot: 16 }; /* k = điểm ảnh trên một cm; tranh đầu vẽ ~12,8 điểm/cm nên k thấp hơn thì mặt mất chi tiết */
/* uXa: chỗ đứng so với trục máy quay (ngang, dọc, sâu; cm) và mức áp dụng: phần cơ thể xa máy hơn chỗ đứng thì co về trục như máy thật nhìn, nên đầu nằm đúng trên gối. */
/* uKhung: tấm vẽ chỉ ôm phần này của người {tâm x, tâm y, độ phóng}, xem HumanPainter.setWindow; độ phóng 0 là cả người. */
const VIEW_GLSL = `uniform vec2 uTilt; uniform vec4 uXa; uniform vec3 uKhung; const vec2 HALF=vec2(${(PAPER.w / PAPER.k / 2).toFixed(3)},${(PAPER.h / PAPER.k / 2).toFixed(3)});
vec3 eye(vec3 p){ return vec3(p.x, p.y*uTilt.x-p.z*uTilt.y, p.z*uTilt.x+p.y*uTilt.y); } vec4 clip(vec3 e){ if(uXa.w>0.) e.xy=mix(e.xy,(uXa.xy+e.xy)*uXa.z/max(uXa.z-e.z,1.)-uXa.xy,uXa.w); vec2 q=vec2(e.x/HALF.x,(e.y+${PAPER.foot}.)/HALF.y-1.); if(uKhung.z>0.) q=(q-uKhung.xy)*uKhung.z; return vec4(q,-e.z/260.,1); }`;
export const BODY_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec4 aI; layout(location=4) in vec4 aW; layout(location=5) in vec3 aC;
uniform vec4 uDQ[${BONES * 2}]; uniform vec4 uBend, uTurn; uniform bool uSkin, uBare, uCoMat; /* mảnh này là đầu ma-nơ-canh: aUV là chỗ của đỉnh trên lưới gốc */
uniform int uKeoSo; uniform vec4 uKeoO[64], uKeoDi[64]; /* cơ mặt đang co: tâm và tầm; quãng đi và mép khe (xem face_muscles.js) */ uniform int uMat; uniform float uSan; uniform vec3 uVai; out vec3 vN, vB; out vec2 vUV; out float vZ; ${VIEW_GLSL}
vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
/* tổng sức kéo tại điểm q của lưới gốc; own: độ cao của chính đỉnh, để biết nó ở trên hay dưới khe môi, khe mi */
vec3 keo(vec2 q, float own){ vec3 s=vec3(0); for(int i=0;i<uKeoSo;i++){ vec4 o=uKeoO[i], d=uKeoDi[i]; if((d.w>900.)!=(own>900.)||d.w>0.&&own<d.w||d.w<0.&&own>-d.w) continue;
    vec2 e=(q-o.xy)/o.zw, k=max(vec2(0),1.-e*e); s+=d.xyz*k.x*k.y*k.y; } return s; }
void main(){
  vec3 p=aP, n=aN; vB=aP; vUV=aUV;
  if(uCoMat&&uKeoSo>0&&aP.z>1.){ float loai=floor((aUV.y+50.)/100.); vec2 q=vec2(aUV.x,aUV.y-loai*100.);
    { float own=loai>1.5?999.:q.y; vec3 d=keo(q,own); const float h=.15; float mo=smoothstep(1.,3.,aP.z); p+=d*mo; n=normalize(n-mo*vec3(dot(keo(q+vec2(h,0),own)-d,n),dot(keo(q+vec2(0,h),own)-d,n),0.)/h); } }
  if(uSkin){
    if(uMat==1&&!uBare&&aP.y<110.&&abs(aP.x)<17.&&length(vec2(abs(aP.x)-uVai.x,aP.y-uVai.y))>30.) p-=n*1.1*smoothstep(56.,66.,aP.y); /* đùi dưới váy thu vào chút cho váy luôn nằm ngoài */
    /* xương bánh chè nhô khi gối gập */
    if(abs(aP.y-50.)<12.&&abs(aP.x)<17.){ float k=min(aP.x<0.?uBend.z:uBend.w,1.2), y=aP.y-50.; p.z+=k*smoothstep(0.,4.,aP.z)*1.1*exp(-y*y/9.); }
    vec3 c=vec3(0); vec4 r=vec4(0), q0=uDQ[int(aI.x)*2];
    for(int i=0;i<4;i++){ if(aW[i]<=0.) continue; int b=int(aI[i])*2; vec4 q=uDQ[b], d=uDQ[b+1]; r+=dot(q,q0)<0.?-aW[i]*q:aW[i]*q; c+=aW[i]*(rot(q,aC)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz))); }
    r/=length(r); p=rot(r,p-aC)+c; n=rot(r,n);
  }
  vN=eye(rot(uTurn,n)); vec3 w=rot(uTurn,p), e=eye(w); vZ=e.z;
  e.y-=w.z*uSan*(1.-smoothstep(4.,60.,w.y)); /* bàn chân nằm trên sàn đúng như máy thật nhìn, dù thân vẽ ít nghiêng hơn */
  gl_Position=clip(e);
}`;
export const BODY_FS = `in vec3 vN, vB; in vec2 vUV; in float vZ; uniform bool uChiTiet; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform float uPencil, uModel, uHat; uniform int uMat; uniform vec3 uDo; uniform vec4 uDoSang; uniform bool uCoAnh; uniform sampler2D uAnh; /* đồ cầm trên tay, xem held.js */ uniform float uWaist; uniform vec3 uVai; uniform vec3 uDa, uDaToi, uHong, uAo, uAoToi, uVien, uGiay; uniform vec4 uBend; uniform vec2 uSleeve; float tayDai; /* dài tay áo phía đang tô; uSleeve: dài, chênh trái phải */ uniform vec4 uGau, uGau2; /* gấu áo bỏ ngoài quần: x 0 là không có */ uniform vec4 uJean; /* jean: bật, sàn, gấu sau, gấu trước cao hơn */ uniform vec3 uPhai, uChi; /* chỗ bạc màu, chỉ may */ uniform vec3 uQuan, uQuanToi, uSoMi, uCaVat; uniform vec3 uTrimOn; /* cúc, túi ngực, bảng tên */ uniform vec3 uKhoac, uKhoacToi, uCuc; uniform int uNepSo; uniform vec4 uNep[64]; /* gốc và ngọn nêm */ uniform vec3 uNepRong[64]; /* bề rộng gốc, nhóm */ uniform float uNepDam; uniform vec2 uKhoiAo; /* mảng khuất sáng của áo đậm nhạt; độ cao chỗ tà áo dài nối vào thân */ uniform vec4 uThun; /* áo thun lót trong cổ mở: màu, độ cao cổ (0 là không mặc) */ uniform float uSock; uniform bool uSeam; /* đường may dọc ôm thân */ uniform float uAnkle; /* độ cao cổ chân ở tư thế gốc */ uniform bool uBare, uCoMat, uChanTran; uniform vec4 uMi; uniform vec2 uMiX; /* viền mi trên: y = a·x² + b·x + c, độ dày; x hai khoé mắt */ uniform vec4 uMong, uNhin; /* tròng đen của mặt trơn: tâm x, y, bán kính, cỡ con ngươi; ánh nhìn của mắt trái và mắt phải màn hình */ uniform vec4 uMay; /* nét mày của mặt trơn: x trong, x ngoài, y, độ cong (cm trên lưới gốc) */ /* ma-nơ-canh: da trơn một màu, có vạch khớp */ uniform vec3 uKhop; /* khuỷu, cổ tay (dọc cánh tay), độ cao gối */
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float line(float d, float w){ float a=fwidth(d); return 1.-smoothstep(w-a,w+a,abs(d)); }
/* mảng nếp kiểu tranh: hình nêm đặt tay, rộng ở gốc a rồi vuốt nhọn về b */
float nem(vec2 p, vec2 a, vec2 b, float w){ vec2 v=b-a; float t=clamp(dot(p-a,v)/dot(v,v),0.,1.); float d=length(p-a-v*t)-w*(1.-t*.92), e=fwidth(d)+.02; return 1.-smoothstep(-e,e,d); }
/* nét bút: đoạn thẳng a-b, đậm ở giữa, nhọn hai đầu */
float stroke(vec2 p, vec2 a, vec2 b, float w){ vec2 v=b-a; float t=clamp(dot(p-a,v)/dot(v,v),0.,1.); return line(length(p-a-v*t), w*sin(3.14159*(t*.86+.07))); }
/* sắc độ chuyển dần theo hướng mặt để đọc được khối giải phẫu */
uniform bool uWhole; float khoi(float l, vec3 n){ return smoothstep(-.15,1.02,l)*mix(.55,1.,smoothstep(.05,.75,n.z)); }
float box(vec2 p, vec2 h){ vec2 q=abs(p)-h; return max(q.x,q.y); }
uniform vec2 uNhan; /* độ mạnh của nếp vải, điểm ảnh mỗi cm */
float song(vec2 p){ float v=noise(p); return 1.-abs(2.*v-1.); }
/* độ cao gấu áo, khớp với ShirtTail.hem */
float gauAo(vec3 b){ float o=(b.x-1.1)/1.6; return uGau.x+uGau.y*smoothstep(8.,16.,abs(b.x))+uGau.w*b.x/16.-uGau.z*smoothstep(0.,6.,-b.z)+(b.z>0.?uGau2.x*exp(-o*o):0.); }
float nepTay(float at, vec3 r){ float khuyu=exp(-(at-27.)*(at-27.)/50.), gau=smoothstep(tayDai-15.,tayDai-3.,at); return song(vec2(at*.3+r.z*.22,r.z*.16+r.x*.12+3.))*(.5+1.*khuyu+.9*gau)+.35*song(vec2(at*.12+r.z*.3,r.x*.3)); }
float nepThan(vec3 b){ float eo=smoothstep(121.,105.,b.y); return song(vec2(b.x*.24+b.z*.12+.8*noise(b.xy*.13),b.y*.05))*(.35+1.3*eo)+.8*song(vec2((abs(b.x)*.8+b.y)*.15,(abs(b.x)-b.y)*.04+sign(b.x)*7.))*smoothstep(136.,126.,b.y); }
float nepChan(vec3 b){ float goi=exp(-(b.y-49.)*(b.y-49.)/90.), gau=smoothstep(28.,10.,b.y); return song(vec2(b.y*.2+b.z*.13+sign(b.x)*5.,b.x*.12+b.z*.1))*(1.*goi+1.2*gau)+.9*song(vec2(b.x*.16+b.z*.12+.9*noise(b.xy*.05),b.y*.018)); }
/* Quần jean: bạc ở đùi, gối, mông; vải chéo sợi; chỉ đôi dọc sườn, gấu, túi sau. p.x ngang, d là nét chỉ */
vec3 vaiJean(vec3 b, bool front, inout float crease){
  float ax=abs(b.x), h=b.y-uJean.y, gau=h-uJean.z-uJean.w*smoothstep(-5.,8.,b.z), k=0.; vec2 p=vec2(ax-9.,h);
  float bac=front?exp(-p.x*p.x/22.)*(.75*smoothstep(48.,70.,h)+.55*exp(-(h-46.)*(h-46.)/60.)):.55*exp(-p.x*p.x/20.)*(smoothstep(66.,84.,h)+.4*exp(-(h-26.)*(h-26.)/160.));
  bac=clamp(bac*(.75+.5*noise(vec2(b.x*.5,b.y*.13)))+.16*noise(vec2(b.x*1.3,b.y*.22))-.05,0.,1.); vec3 a=mix(uQuan,uPhai,bac);
  a*=.965+.07*step(.5,fract((b.x*.8+b.z*.6+b.y)*1.6)); a*=mix(.8,1.,smoothstep(.2,2.6,gau)); if(gau<1.1) a=mix(a,uPhai,.35*noise(vec2(atan(b.z,ax-9.)*9.,1.)));
  crease=max(crease,line(b.z+.4,.07)*step(ax,20.)*smoothstep(8.,10.,abs(p.x)+2.)*.7); k=max(k,line(b.z+1.1,.045)*step(9.,ax)); k=max(k,line(gau-2.1,.05)); k=max(k,line(gau-2.5,.05)); crease=max(crease,line(gau-1.75,.05)*.4);
  if(!front){ vec2 q=vec2(ax-8.2,h-85.); float t=max(abs(q.x)-4.6-.05*q.y,max(q.y-5.2,-q.y-5.+.32*abs(q.x))); crease=max(crease,line(t,.07)*.8); k=max(k,line(t+.45,.05)); k=max(k,line(q.y-4.3,.05)*step(t,0.)); }
  return mix(a,uChi,k*(.55+.35*step(.35,fract((b.y+b.x+b.z)*1.4)))*.8); }
/* đồ cầm trên tay: vUV.x từ 0 là mặt có ảnh hoặc màn hình, -1 thân, -2 đầu lửa, -3 ngọn lửa, -4 nước trong ly, -5 vạch màu trên thân ly */
vec3 doCam(float l){
  vec3 c=uDo*mix(.58,1.,smoothstep(-.05,.12,l)); if(vUV.x<-4.5) return c*.52; if(vUV.x<-3.5) return uDoSang.rgb; if(vUV.x<-1.5) return vUV.x<-2.5?uDoSang.rgb*1.2:mix(uDoSang.rgb,uDo*.4,.25);
  if(vUV.x<0.) return c; vec2 q=uCoAnh?vUV:(vUV-vec2(.08,.07))/vec2(.84,.86); bool trong=all(greaterThan(q,vec2(0)))&&all(lessThan(q,vec2(1)));
  if(!trong) return c; if(uCoAnh) return texture(uAnh,q).rgb*.8; return uDoSang.w>.5?uDoSang.rgb*(1.05-.35*q.y):c; }
void main(){
  if(uMat==18){ vec3 m=normalize(vN); if(!gl_FrontFacing) m=-m; oC=vec4(doCam(dot(m,vec3(-.42,.5,.757))),43./255.); oN=vec4(m*.5+.5,vZ+300.); return; }
  tayDai=uSleeve.x+sign(vB.x)*uSleeve.y*.5; bool vat=uGau.x>0.;
  vec3 n=normalize(vN); if(!gl_FrontFacing&&uMat>2) n=-n; const vec3 L=vec3(-.42,.5,.757); float l=dot(n,L), ax=abs(vB.x), id=uMat==7?40./* tà áo dài liền thân áo, không kẻ nét ngăn */:uMat<10?float(uMat)*20.:196.+float(uMat-10)*7.; bool front=vB.z>0.;
  vec3 ad=vec3(sign(vB.x)*.66913,-.74314,0.), sh=vec3(sign(vB.x)*uVai.x,uVai.yz); float at=dot(vB-sh,ad); vec3 c;
  bool arm=ax>uVai.x-1.&&at>0.&&length(vB-sh-ad*at)<6.5;
  /* đường tra tay áo: chạy từ mỏm vai thẳng xuống nách, như áo may thật */
  float tra=.954*(ax-uVai.x)-.3*(vB.y-uVai.y)+.3, sau=-.743*(ax-uVai.x)-.669*(vB.y-uVai.y); bool gan=length(vB-sh-ad*max(at,0.))<8.; if(uMat==2) arm=tra>0.&&gan&&sau<4.9; if(uChiTiet&&vB.y>40.) arm=true; /* đầu ngón cái nằm xa trục tay, không nhận thì bị tô màu vải của hông */
  /* nếp vải có khối: độ cao nếp h (cm) làm lệch pháp tuyến, nên mảng bóng và ánh đèn trong cảnh đều uốn theo nếp */
  if(uNhan.x>0.&&(uMat==2||uMat==6||uMat==10||uMat==12)){ vec3 rel=vB-sh-ad*at;
    vec2 ha=vec2(nepTay(at,rel),0.), hb=vec2(uMat==6?nepChan(vB):nepThan(vB),0.); vec2 g=arm?vec2(dFdx(ha.x),dFdy(ha.x)):vec2(dFdx(hb.x),dFdy(hb.x));
    g*=uNhan.y; g/=1.+length(g); n=normalize(n-vec3(g*uNhan.x,0.)); l=dot(n,L); }
  if(uMat==1&&uBare){
    float t=khoi(l,n), k=0.; bool tay=ax>uVai.x-1.&&at>0.&&length(vB-sh-ad*at)<7.5;
    if(tay){ k=max(k,line(at-uKhop.x,.1)); k=max(k,line(at-uKhop.y,.1)); }
    else { k=max(k,line(vB.y-106.,.1)); k=max(k,line(vB.y-uKhop.z,.1)); k=max(k,line(vB.y-uAnkle-1.5,.1)); k=max(k,line(vB.y-79.-ax*.75,.1)*step(ax,20.)*step(vB.y,95.)); }
    c=mix(mix(uDaToi,uDa,t),uDaToi*.62,k*.6);
  } else if(uMat==1){
    vec3 a=uDa, b=uDaToi; float giay=0., net=0., bongGiay=0.; float cao=vB.y-uAnkle; /* so với cổ chân */
    if(uChanTran&&cao<4.&&ax<20.){ /* chân trần: gót và đầu ngón ửng hồng */
      a=mix(a,uHong,.3*smoothstep(10.,14.,vB.z)+.22*smoothstep(-2.5,-5.,vB.z)); id+=1.; }
    else if(cao<-1.6-vB.z*.16+(uSeam?0.:2.4)&&ax<20.){ giay=1.; id+=2.; a=uGiay; b=uGiay*.68; float de=cao+7.4; float x=ax-8.6;
      if(de<0.){ a=uGiay*.62; b=uGiay*.45; } net=line(de,.16);
      if(uSeam){ /* giày búp bê quai ngang: hở mu chân, quai cài cúc, gót nhỏ */
        float mieng=box(vec2(x,(vB.z-3.2)*.62),vec2(1.7,1.7))-.5; if(mieng<0.&&cao>-6.&&abs(vB.z-3.6)>.75){ giay=0.; id-=2.; a=uDa; b=uDaToi; }
        net=max(net,line(mieng,.13)*step(-6.,cao)); net=max(net,line(abs(vB.z-3.6)-.75,.1)*step(-5.6,cao)*step(abs(x),2.9));
        if(length(vec2(abs(x)-2.3,vB.z-3.6))<.42&&cao>-5.) a=uGiay*.55; net=max(net,line(vB.z+.6,.14)*step(cao,-7.4)); }
      else { /* giày da thắt dây: đường mũi, ba nút dây, vệt bóng trên mũi */
        net=max(net,line(vB.z-6.6+.12*x*x,.13)*step(-7.2,cao)); for(int i=0;i<3;i++) net=max(net,line(cao+2.9+float(i)*.7+.1*float(i),.11)*step(abs(x),1.5-.2*float(i))*step(1.5+float(i)*1.2,vB.z)*step(vB.z,2.6+float(i)*1.2));
        bongGiay=smoothstep(1.,.2,length(vec2((x+.7)*.9,vB.z-8.6)))*step(-6.6,cao); net=max(net,line(vB.z+.8,.14)*step(cao,-6.8)); } }
    else if(vB.y>74.&&vB.y<101.&&!arm){ id+=3.; a=uAoToi*.8; b=uAoToi*.6; }
    else { if(arm||vB.y<70.) id+=1.; float s=vB.y-50., e=at-27.; a=mix(a,uHong,(arm?.11*exp(-e*e/14.)+.25*smoothstep(52.,58.,at):.24*exp(-s*s/26.))); b=mix(b,uHong,.15); }
    if(giay<.5&&cao<uSock&&ax<20.){ a=uAo*.99; b=uAoToi; net=max(net,line(cao-uSock,.14)); giay=.4; bongGiay=0.; for(int i=0;i<2;i++) net=max(net,line(cao-uSock+1.6+float(i)*1.5+.25*sin(vB.x*1.7+vB.z),.08)*.45); }
    float t=smoothstep(.03,.12,l); t*=1.-.62*smoothstep(140.,150.,vB.y+vB.z*.2); if(!arm) t*=1.-.8*smoothstep(47.,58.,vB.y)*step(vB.y,80.); if(arm) t*=mix(.35,1.,smoothstep(tayDai>45.?13.:tayDai-.5,tayDai>45.?17.5:tayDai+4.,at));
    if(uWhole&&!arm) t=mix(t,khoi(l,n),smoothstep(132.,140.,vB.y)); /* mặt không có tranh: sắc độ theo khối */
    c=mix(b,a,t);
    if(giay>0.){ c=mix(c,c+vec3(.3,.28,.3),bongGiay*.7); c=mix(c,b*.45,net*.85); float x=ax-8.6, de=cao+7.4;
      if(uSeam){ if(de<.9) c=uVien*.5*(.8+.3*t); }
      else { /* đế dày, đường chỉ viền và dây giày buộc chéo */
        if(de<1.5) c=uGiay*.42*(.8+.4*t); c=mix(c,uGiay*1.9,line(de-1.9,.14)*.6);
        float day=0.; for(int i=0;i<3;i++){ float z=1.6+float(i)*1.25; day=max(day,line(vB.z-z-abs(x)*.35,.17)*step(abs(x),1.7)); } c=mix(c,uGiay*2.3,day*step(-5.6,cao)*.85); } }
    if(uChiTiet){ /* uv: khoảng cách tới mép móng, tới nếp gấp và chỉ tay */
      c=mix(c,uHong,.22*smoothstep(1.5,.1,vUV.x)*step(0.,vUV.x)); if(vUV.x<0.) c=mix(c,mix(uHong,vec3(1.,.95,.92),.72),.75);
      c=mix(c,b*.62,max(line(vUV.x,.035)*.75,line(vUV.y,.035)*.5)); }
    if(front&&!arm&&uThun.w>0.){ /* cổ tròn: hai bên cao hơn giữa */ float y=vB.y-uThun.w-ax*ax*.08; c=mix(c,uThun.rgb*mix(1.,.72,1.-t),step(y,0.)); c=mix(c,uVien*.6,line(y,.16)*.8); }
    if(front&&vB.y>max(133.,uThun.w+1.)&&!arm){ /* xương quai xanh */ float k=line(vB.y-138.1-ax*.09+.012*ax*ax,.16)*smoothstep(1.4,2.6,ax)*smoothstep(9.5,6.,ax); c=mix(c,uDaToi*.85,k*.55); }
    } else {
    vec3 a=uAo, b=uAoToi; float crease=0., t;
    if(uMat==6){ a=uQuan; b=uQuanToi; /* quần tây: ly là thẳng giữa ống, khe giữa hai chân, cạp và khóa */
      if(uJean.x>.5){ a=vaiJean(vB,front,crease); b=mix(b,a*.52,.8); /* bóng vẫn là màu vải jean, không thành mảng đen */ if(!gl_FrontFacing){ a*=.5; b*=.55; } }
      else if(front&&vB.y<84.) crease=max(crease,line(ax-8.+(vB.y-50.)*.006,.08)*.55);
      crease=max(crease,line(vB.x,.12)*step(78.,vB.y)*.6); { vec2 p=vec2(ax,vB.y); crease=max(crease,stroke(p,vec2(12.,52.),vec2(5.,47.),.14)); crease=max(crease,stroke(p,vec2(4.5,54.),vec2(10.,50.5),.11)); crease=max(crease,stroke(p,vec2(5.,17.),vec2(11.5,13.),.14)); crease=max(crease,stroke(p,vec2(11.,11.),vec2(6.,9.5),.11)); crease=max(crease,stroke(p,vec2(2.,88.),vec2(9.5,80.),.13)); }
      if(vB.y>uWaist-3.6&&vB.y<uWaist){ a=uGiay*1.1; b=uGiay*.8; crease=max(crease,line(vB.y-uWaist+3.6,.12)); if(front&&box(vec2(vB.x,vB.y-uWaist+1.8),vec2(1.7,1.3))<0.) a=vec3(.72,.66,.5); } }
    else if(uMat==2){
      if(gan&&sau<4.9) crease=max(crease,line(tra,.07)*.42);
      if(arm){ a=mix(a,uVien,smoothstep(.35,.0,abs(at-(tayDai-1.4))-.28)*.9); if(at>tayDai-.25&&dot(normalize(vB-sh-ad*at),vN)<2.&&abs(l)<2.){ a=b*.92; } }
      else if(front){ /* vạt áo, cúc, túi ngực có bút */
        float seam=vB.x-1.1; crease=max(crease,line(seam,.1)*step(vB.y,130.5)); for(int i=0;i<(vat?6:3)&&uTrimOn.x>.5;i++){ float r=length(vec2(vB.x,vB.y-(126.2-float(i)*6.6))); if(r<.8){ a=mix(a,uVien*.82,smoothstep(.78,.6,r)); } }
        vec2 q=vec2(vB.x-6.6,vB.y-119.2+(1.-uTrimOn.y)*900.); float k=box(q,vec2(2.7,2.9)); crease=max(crease,line(k,.1)*.9); if(k<0.&&q.y>1.9) a=mix(a,uVien,.55);
        if(abs(q.x+1.)<.34&&q.y>1.4&&q.y<4.5) a=vec3(.24,.36,.55); if(abs(q.x-.3)<.3&&q.y>1.4&&q.y<4.1) a=vec3(.72,.3,.3);
        vec2 w=vec2(vB.x+6.3,vB.y-121.+(1.-uTrimOn.z)*900.); k=box(w,vec2(2.5,.95)); if(k<0.) a=mix(vec3(.97),uVien*.75,step(w.x,-1.5)+step(abs(w.y),.22)*step(-1.,w.x)*.6); crease=max(crease,line(k,.08)*.7);
        crease=max(crease,line(ax-6.4+(vB.y-118.)*.04,.07)*step(vB.y,116.)*.5);
      } else crease=max(crease,line(vB.x,.08)*.5);
      /* nếp ở nách và eo */
      /* nếp vải vẽ tay: vài nét ngắn đúng chỗ vải bị kéo, không kẻ đều như sọc */
      float giu=crease;
      if(arm){ vec2 q=vec2(at,vB.z); if(tayDai>30.){ crease=max(crease,stroke(q,vec2(26.5,4.),vec2(31.,-2.5),.14)); crease=max(crease,stroke(q,vec2(31.5,3.5),vec2(34.5,-.5),.11)); crease=max(crease,stroke(q,vec2(41.,3.),vec2(44.,-1.),.09)*.8); }
        crease=max(crease,stroke(q,vec2(4.,3.5),vec2(10.,.5),.11)*.8); }
      else { vec2 p=vec2(ax,vB.y); bool nu=uSeam; if(vat) p+=vB.x<0.?vec2(1.4,3.6):vec2(-.8,-1.2); /* áo lôi thôi thì nếp hai bên không đối xứng */
        crease=max(crease,stroke(p,vec2(11.5,129.),vec2(6.5,123.5),.14)); crease=max(crease,stroke(p,nu?vec2(8.5,118.6):vec2(11.5,121.),nu?vec2(2.5,116.6):vec2(5.,116.),.13));
        crease=max(crease,stroke(p,vec2(9.5,111.),vec2(3.5,108.),.13)); if(!vat) crease=max(crease,stroke(vec2(vB.x,vB.y),vec2(-10.,106.5),vec2(-2.,104.6),.11));
        else { /* đường may gấu và nếp rủ của vạt áo bỏ ngoài */ float g=vB.y-gauAo(vB); crease=max(crease,line(g-1.3,.06)*.55); a=mix(a,b,smoothstep(.5,0.,g)*.5);
          crease=max(crease,stroke(vB.xy,vec2(-9.5,88.),vec2(-7.,101.),.13)); crease=max(crease,stroke(vB.xy,vec2(7.,87.),vec2(8.8,98.),.13)); crease=max(crease,stroke(vB.xy,vec2(-4.,90.),vec2(-4.8,97.),.1)); crease=max(crease,stroke(vB.xy,vec2(12.,104.),vec2(5.,99.),.12)); crease=max(crease,stroke(vB.xy,vec2(-12.,107.),vec2(-4.5,103.),.12)); }
        crease=mix(giu,crease,uNepDam); /* wear.creases: các nét nhăn vẽ tay đậm nhạt ra sao */
        if(uSeam&&!front) crease=max(crease,line(vB.y-131.5+.012*ax*ax,.1)*step(ax,11.)*.8);
        if(uSeam){ float may=abs(ax-(5.2+1.3*smoothstep(104.,122.,vB.y)-2.*smoothstep(122.,134.,vB.y))); crease=max(crease,line(may,.07)*step(vB.y,133.)*.75*smoothstep(uKhoiAo.y+1.,uKhoiAo.y+10.,vB.y)); }
        /* mảng bóng bên sườn và dưới ngực cho khối rõ */
        float bong=uSeam?smoothstep(7.2,8.2,ax+.12*(vB.y-118.)*(vB.x<0.?1.:.4)):0.; if(uSeam) bong=max(bong,smoothstep(.9,0.,abs(vB.y-117.4+.03*(ax-5.)*(ax-5.))-.7)*step(ax,9.)*step(1.4,ax)); t=1.; a=mix(a,b,bong*.32*step(0.,vB.z)*smoothstep(uKhoiAo.y,uKhoiAo.y+9.,vB.y)); }
    } else if(uMat==16){ a=mix(uAo,uAoToi,.35*smoothstep(.75,.9,vUV.y)); b=uAoToi;
    } else if(uMat==17){ a=mix(uKhoac,uKhoacToi,.4*smoothstep(.75,.9,vUV.y)); b=uKhoacToi;
    } else if(uMat>=10){ a=uKhoac; b=uKhoacToi; /* măng tô: ve, cúc, cầu vai, nẹp tay, nắp túi */
      if(uMat==10){ if(arm){ crease=max(crease,line(at-(tayDai-6.),.14)*.8); crease=max(crease,line(at-(tayDai-3.6),.1)*.6); if(length(vec2(at-(tayDai-4.8),vB.z-2.6))<.75) a=uKhoacToi*.6; vec2 q=vec2(at,vB.z); crease=max(crease,stroke(q,vec2(26.,4.5),vec2(31.,-2.5),.15)); crease=max(crease,stroke(q,vec2(32.,3.5),vec2(35.,-.5),.11)); }
          else { vec2 p=vec2(ax,vB.y); crease=max(crease,stroke(p,vec2(12.5,126.),vec2(7.5,112.),.13)); if(!front){ crease=max(crease,line(vB.y-124.,.12)*.6); crease=max(crease,line(abs(vB.y-105.)-1.6,.12)); } } }
      else if(uMat==11){ float e=min(min(vUV.x,1.-vUV.x)*9.,min(vUV.y,1.-vUV.y)*26.); crease=max(crease,line(e-.55,.08)*.35); }
      else if(uMat==13){ float e=min(vUV.y,1.-vUV.y), f=min(vUV.x,1.-vUV.x); a=uKhoac*1.06; crease=max(crease,line(e-.1,.014)*.5); crease=max(crease,step(f,.012)); }
      else if(uMat==14){ a=uCuc; b=uCuc*.66; crease=max(crease,line(vUV.y-.38,.07)*.8); crease=max(crease,line(vUV.y-.02,.06)); }
      else if(uMat==15){ a=uCaVat; b=uCaVat*.62; float x=abs(vUV.x-.5); crease=max(crease,line(x-.4,.035)*.7); a=mix(a,a*1.25,smoothstep(.2,0.,abs(vUV.x-.36))*.6); }
      else { float x=vUV.x, d=min(x,1.-x)*96.; vec2 q=vec2(d,vUV.y*50.); crease=max(crease,line(d-1.2,.14)); crease=max(crease,line(vUV.y-.05,.004)*.8);
        /* túi ốp có nắp xiên, hai hàng cúc dọc mép */
        vec2 t=q-vec2(14.,30.); float tui=box(t,vec2(6.,6.5))-.6; crease=max(crease,line(tui,.14)); if(tui<0.) a=uKhoac*.95;
        float nap=box(vec2(t.x,t.y-6.8+t.x*.22),vec2(6.8,1.5)); if(nap<0.) a=uKhoac*1.06; crease=max(crease,line(nap,.14));
        for(int i=0;i<2;i++){ float r=length((q-vec2(4.6,44.-float(i)*9.))*vec2(1.,1.1)); if(r<1.15) a=uCuc*(r<.55?.8:1.); crease=max(crease,line(r-1.15,.13)); }
        { float ngoi=smoothstep(.0,1.,(q.x-30.)*.6+1.)*smoothstep(38.,32.,q.x)*smoothstep(34.,6.,q.y); a=mix(a,b,ngoi*.55); }
        crease=max(crease,line(abs(x-.5)*96.,.13)*step(vUV.y,.55)); crease=max(crease,stroke(q,vec2(9.,44.),vec2(6.,6.),.16)); crease=max(crease,stroke(q,vec2(28.,40.),vec2(31.,4.),.14));
        if(!gl_FrontFacing){ a=uKhoacToi*.9; b=uKhoacToi*.7; } }
    } else if(uMat==3){ float x=vUV.x, u=min(x,1.-x); a=mix(a,uVien,step(abs(vUV.y-.045),.012)*.9);
      /* nếp rũ từ hông xuống gấu */
      { vec2 p=vec2(u*62.,vUV.y*50.); crease=max(crease,stroke(p,vec2(5.,34.),vec2(3.2,4.),.16)); crease=max(crease,stroke(p,vec2(11.,26.),vec2(12.4,1.),.18)); crease=max(crease,stroke(p,vec2(19.,30.),vec2(22.,3.),.15));
        float fold=smoothstep(.0,1.,(p.x-12.4)*.7+1.)*smoothstep(17.,13.,p.x)*smoothstep(28.,6.,p.y); a=mix(a,b,fold*.5); } float px=fwidth(x); if(x>px&&u>px){ crease=max(crease,step(abs(x-.008),.0016)*step(x,.5)); }
      for(int i=0;i<3;i++){ float r=length(vec2((x<.5?x:x-1.)*62.,(vUV.y-(.86-float(i)*.19))*50.)); if(r<.8) a=mix(a,uVien*.82,smoothstep(.8,.6,r)); }
      float p=abs(u-.115)-.03; if(uTrimOn.y>.5&&vUV.y<.82&&vUV.y>.6){ float e=max(p,abs(vUV.y-.71)-.1); crease=max(crease,line(e,.002)*.8); } if(uTrimOn.y>.5&&p<0.&&vUV.y>.785&&vUV.y<.81) a=mix(a,uVien,.5);
      if(!gl_FrontFacing&&vUV.y<.52){ id+=5.; a=b*.78; b*=.62; } /* mặt trong chỉ lộ ở nửa dưới; trên hông vải gập lại thì vẫn là màu áo */
      if(uSeam){ float nep=sin(x*62.83+1.2)+.35*sin(x*138.+vUV.y*4.); float sau=smoothstep(.35,1.,nep)*smoothstep(.92,.45,vUV.y); a=mix(a,b,sau*.75); crease=max(crease,line(nep-.35,.05)*smoothstep(.7,.3,vUV.y)*.5); }
    } else if(uMat==7){ float e=min(min(vUV.x,1.-vUV.x)*22.,vUV.y*60.); crease=max(crease,line(e-.55,.09)*.4); /* tà áo dài: đường lai */ }
    else if(uMat==4){ float e=min(min(vUV.x,1.-vUV.x)*40.,vUV.y); a=mix(a,b,smoothstep(1.3,.3,e)*.45); crease=max(crease,line(e-.12,.1)); a=mix(a,uVien,smoothstep(.2,.14,abs(e-.16)*2.)*.85*step(.02,e)); if(!gl_FrontFacing){ a=b*.85; } }
    else if(uMat==5){ a=mix(uVien,uAo,.72); b=uVien*.9; float x=min(vUV.x,1.-vUV.x); if(x<.028) a=mix(uAo,uVien,step(.02,x)); }
    t=smoothstep(-.02,.12,l+.03*(noise(vB.xy*.22+vB.z*.1)-.5)); if(uMat!=6) t=mix(1.,t,uKhoiAo.x); float ta=uMat==7?1.-smoothstep(.8,1.,vUV.y):arm?1.:smoothstep(uKhoiAo.y,uKhoiAo.y+9.,vB.y); if(uMat==2||uMat==7) t=mix(1.,t,ta); /* sát chỗ tà áo dài nối vào thân: hai bên cùng một màu, không thành vạch ngang */     /* nếp bóng: hình nêm khai trong hồ sơ (wear.folds); nhóm 0 thân, 1 lưng, 2 tay, 3 chân, 4 tà */
    if(uMat==6&&uJean.x>.5) t=smoothstep(-.2,.2,l); /* vải dày: bóng chuyển mềm, đáy quần gập lại không ra mép răng cưa */
    float nep=0.; { int nhom=uMat==12||uMat==7?4:uMat==6?3:(uMat==2||uMat==10)?(arm?2:0):-1; vec2 p=nhom==4?vec2(min(vUV.x,1.-vUV.x)*92.,vUV.y*55.):nhom==2?vec2(at,vB.z):vec2(ax,vB.y);
      for(int i=0;i<uNepSo;i++){ int g=int(uNepRong[i].y), loai=g/10; g-=loai*10; if(uNepRong[i].z*vB.x<0.) continue; if(g!=nhom&&!(nhom==0&&g==1&&!front)) continue; vec2 a=uNep[i].xy, b=uNep[i].zw; float w=uNepRong[i].x;
        if(loai==0) nep=max(nep,nem(p,a,b,w)); else if(loai==1) crease=max(crease,stroke(p,a,b,w)); else crease=max(crease,line(length(p-a-(b-a)*clamp(dot(p-a,b-a)/dot(b-a,b-a),0.,1.)),w)*step(.42,fract(dot(p-a,normalize(b-a))*1.25))*.6); } } /* loai 1: nét nhăn (wear.lines), 2: chỉ may đứt quãng (wear.stitches) */
    if(uMat==2||uMat==7) nep*=ta; t*=1.-.92*nep; float deep=smoothstep(-.35,-.6,l); if(uMat==6&&vat){ float g=gauAo(vB)-vB.y; t*=1.-.9*smoothstep(4.5,1.5,g); /* bóng vạt áo đổ xuống quần */ } if(uMat==2&&!arm&&!vat) t*=1.-.55*smoothstep(1.2,0.,vB.y-103.-3.4)*step(vB.y,108.); if(uMat==3) t*=mix(.45,1.,smoothstep(1.,.93,vUV.y));
    c=mix(b,a,t); c*=1.-.1*deep; c=mix(c,mix(b*.42,vec3(.2,.14,.14),.45),crease*.8);
  }
  if(uCoMat&&vB.z>1.){ vec2 q=vec2(abs(vUV.x),vUV.y); if(q.y>50.&&q.y<150.) c=uDaToi*.42; /* trong miệng */
    else if(q.y>150.&&uMong.z>0.){ vec2 nhin=vUV.x<0.?uNhin.xy:uNhin.zw; vec2 e=vec2(vUV.x-uMong.x*sign(vUV.x)-nhin.x*uMong.z*.85,vUV.y-200.-uMong.y-nhin.y*uMong.z*.6); float r=length(e)/uMong.z, m=fwidth(r)+.02; c=mix(c,vec3(.93,.9,.87),.6); c=mix(c,uDaToi*.42,1.-smoothstep(1.-m,1.+m,r)); float d=.48*uMong.w; c=mix(c,vec3(.12,.08,.09),1.-smoothstep(d-m,d+m,r)); c=mix(c,vec3(1.),1.-smoothstep(.2-m,.2+m,length(e/uMong.z-vec2(-.35,.38)))); }
    else if(uMay.y>uMay.x&&q.y<50.){ float t=(q.x-uMay.x)/(uMay.y-uMay.x), cong=q.y-uMay.z-uMay.w*(1.-pow(2.*t-1.1,2.)); if(t>0.&&t<1.) c=mix(c,uDaToi*.55,line(cong,.2*(1.-t*.75))*.85);
      if(q.x>uMiX.x&&q.x<uMiX.y){ float e=q.y-(uMi.x*q.x*q.x+uMi.y*q.x+uMi.z), day=uMi.w*(.45+.55*sin(3.14159*(q.x-uMiX.x)/(uMiX.y-uMiX.x))); c=mix(c,uDaToi*.3,line(e-day*.6,day)); } } }
  float rim=smoothstep(.62,.8,1.-n.z)*smoothstep(.1,.5,n.x); c+=vec3(.16,.09,.04)*rim*.18; /* viền sáng ấm của đèn phố */
  if(uPencil<=.5){ /* hạt giấy: loang nhẹ và lấm tấm như tranh */ vec2 g=gl_FragCoord.xy; c*=1.+uHat*(-.028+.038*noise(g*.11)+.024*noise(g*.55)); }
  if(uPencil>.5){
    /* Vẽ chì dựng khối bằng sắc độ chuyển dần: phía khuất sáng tối đi, mép mặt cong quay khỏi mắt cũng tối đi. */
    float lit=smoothstep(-.45,.85,l), turned=1.-smoothstep(.05,.8,n.z), shade=clamp((1.-lit)*.75+turned*.7,0.,1.);
    /* Nét đan ôm vòng quanh khối (cross-contour), đứt quãng như nhấc tay, chỉ đi vào mảng bóng. */
    float around=atan(vB.x-sign(vB.x)*(ax>13.?20.:8.),vB.z)*7., run=vB.y*1.25+around*.32+1.6*noise(vB.xy*.09+vB.z*.07);
    float nick=smoothstep(.32,.04,abs(fract(run)-.5))*smoothstep(.28,.62,noise(vec2(around*.3,floor(run)*3.7)));
    c*=1.-uModel*(shade*.55+nick*smoothstep(.18,.6,shade)*.4);
  }
  oC=vec4(c,(id+(uMat==1&&!uChiTiet&&!arm&&vB.y>100.?13.:10.))/255.); oN=vec4(n*.5+.5,vZ+300.);
}`;
export const FULL_VS = `out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; uv=p; gl_Position=vec4(p*2.-1.,0,1); }`;
export const INK_FS = `in vec2 uv; out vec4 o; uniform sampler2D uC,uN; uniform vec2 uPx; uniform bool uLien; /* đầu trơn liền cổ */ uniform vec4 uNet; /* bề rộng, độ run tay, độ đậm, mức ngả màu mực */ uniform vec3 uMuc; uniform vec2 uChiTiet; /* trả lại bao nhiêu chi tiết sau khi gom màu: tóc, vải; da luôn phẳng */ uniform float uPhang; /* bán kính gom màu (điểm ảnh): xoá hạt, để lại từng mảng phẳng như tô màu phim */
/* Gom màu quanh một điểm nhưng chỉ nhận điểm cùng chất liệu và gần cùng màu, nên nét vẽ và mép mảng vẫn sắc. */
vec3 phang(vec4 c){ if(uPhang<.5||c.a<.02) return c.rgb; float id=c.a*255., rong=abs(id-30.)<.4?.13:.075; vec3 sum=c.rgb; float n=1.;
  for(int i=0;i<28;i++){ float k=sqrt((float(i)+.5)/28.)*uPhang, g=float(i)*2.39996; vec4 q=texture(uC,uv+vec2(cos(g),sin(g))*k*uPx); vec3 d=(q.rgb-c.rgb)/rong; float w=step(abs(q.a*255.-id),.4)*exp(-dot(d,d)); sum+=q.rgb*w; n+=w; }
  vec3 phan=sum/n; return max(phan+(c.rgb-phan)*(abs(id-30.)<.4?uChiTiet.x:id<33.4?0.:uChiTiet.y),0.); }
/* Vải măng tô: hai lớp cùng màu nằm sát mép dáng thì chỉ giữ nét ngoài, không dồn mấy nét song song vào một chỗ. */
bool khoac(float a){ return a*255.>205.; }
float satMep(){ float ho=0.; for(int i=0;i<8;i++){ float g=float(i)*.785398; vec2 d=vec2(cos(g),sin(g))*uNet.x*uPx; for(int k=2;k<6;k++) if(texture(uN,uv+d*float(k)).w<.5){ ho=max(ho,1.-float(k-2)*.2); break; } } return ho; }
/* tranh đầu đã có nét hàm vẽ sẵn: gần đó có nét rồi thì thôi, khỏi thành hai nét song song. 1: chưa có, 0: có rồi */
float chuaCoNet(vec2 d){ for(int k=-7;k<=7;k++){ vec4 q=texture(uC,uv+d*float(k)); if(q.a>.02&&dot(q.rgb,vec3(.3,.59,.11))<.42) return 0.; } return 1.; }
/* Đốm da lọt giữa tóc, vụn tóc lấm tấm trên da: xung quanh gần như toàn chất liệu kia thì đổi theo nó. */
vec4 sach(vec4 c, float r){ float id=c.a*255.; if(id<29.6||id>33.4) return c; bool toc=id<30.5; vec4 sum=vec4(0.); float n=0.;
  for(int i=0;i<16;i++){ float g=float(i)*.785398; vec4 q=texture(uC,uv+vec2(cos(g),sin(g))*r*(i<8?1.5:3.)*uPx); float k=q.a*255.; if(k>29.6&&k<33.4&&(k<30.5)!=toc){ sum+=q; n+=1.; } }
  return n>(toc?14.5:9.5)?sum/n:c; }
/* Lỗ thủng nhỏ giữa các lọn tóc: nhìn ra chung quanh hướng nào cũng gặp tóc. Trả về màu tóc quanh đó; a = 0 là không phải lỗ. */
vec4 lap(vec4 c, float r){ if(c.a>.02&&abs(c.a*255.-30.)>.4) return vec4(0.); vec4 sum=vec4(0.); float n=0., tran=0.;
  for(int i=0;i<16;i++){ float g=float(i)*.785398; vec4 q=texture(uC,uv+vec2(cos(g),sin(g))*r*(i<8?4.5:8.)*uPx); if(abs(q.a*255.-30.)<.4){ sum+=q; n+=1.; } else if(q.a<.02) tran+=1.; }
  return n>12.5&&tran<2.5?sum/n:vec4(0.); }
/* Số chất liệu: 30 tóc, 31 bàn tay chân, 32 da mặt, 33 da cổ và thân. */
bool nguoi(vec4 c){ float k=c.a*255.; return k>29.6&&k<33.4; }
bool dau(vec4 c){ return nguoi(c)&&abs(c.a*255.-31.)>.4; }
void main(){
  vec4 goc=texture(uC,uv), c=uPhang>.5?sach(goc,max(uNet.x,1.)):goc, n=texture(uN,uv), va=uPhang>.5?lap(goc,max(uNet.x,1.)):vec4(0.); if(va.a>0.){ o=vec4(goc.a>.02?phang(goc):va.rgb,1.); return; } float e=0., ngoai=0.; bool vai=khoac(c.a); vec4 best=c; float cover=step(.5,n.w), near=0., r=uNet.x+uNet.y*sin((uv.x/uPx.x+uv.y/uPx.y*1.3)*.06)*sin((uv.x/uPx.x*.7-uv.y/uPx.y)*.031);
  for(int i=0;i<4;i++){ vec2 d=(i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7))*r*uPx; vec4 a=texture(uC,uv+d), b=texture(uC,uv-d), na=texture(uN,uv+d), nb=texture(uN,uv-d);
    near+=step(.5,na.w)+step(.5,nb.w); if(na.w>.5) best=best.a>.02?best:a; if(nb.w>.5) best=best.a>.02?best:b;
    vai=vai&&(na.w<.5||khoac(a.a))&&(nb.w<.5||khoac(b.a)); if((na.w>.5)!=(nb.w>.5)) e=ngoai=1.; else if(na.w>.5&&n.w>.5){ if(dau(c)&&dau(a)&&dau(b)){ if(min(a.a,b.a)*255.>31.6&&abs(a.a-b.a)>.003){ e=max(e,.55); continue; } /* mép hàm trước cổ: tranh đã bóc viền nên tự kẻ, nhẹ hơn nét ngoài */ e=max(e,.3*smoothstep(5.,9.,abs(na.w+nb.w-2.*n.w))); continue; } /* trong lòng tóc đã có sợi của tranh, dò thêm chỉ ra đốm mực */ bool da=n.w>.5&&nguoi(c)&&nguoi(a)&&nguoi(b); if(da){ if(abs(c.a+a.a+b.a-93./255.)<.003) e=max(e,.62*smoothstep(.45,1.,na.w+nb.w-2.*n.w)); /* kẽ ngón tay, ngón nọ chồng lên ngón kia */ e=max(e,.8*smoothstep(4.,7.,abs(na.w+nb.w-2.*n.w))*(uLien?1.:chuaCoNet(d))); continue; } if(abs(c.a*255.-55.)<1.&&abs(a.a*255.-55.)<1.&&abs(b.a*255.-55.)<1.){ /* lưới đầu trơn: nét mảnh, khỏi vón mực ở lỗ mũi, khe môi */ e=max(e,.22*smoothstep(.4,.9,1.-dot(normalize(na.xyz-.5),normalize(nb.xyz-.5)))); continue; } if(uLien&&abs(a.a-b.a)<27./255.&&min(a.a,b.a)*255.>29.&&max(a.a,b.a)*255.<56.&&max(a.a,b.a)*255.>54.){ float hut=abs(na.w-nb.w); e=max(e,.8*smoothstep(1.2,2.6,hut)*(1.-smoothstep(5.,6.5,hut))); /* sâu hơn nữa là nhìn lọt khe môi, khoé mắt */ continue; } if(abs(c.a*255.-31.)<.4&&abs(a.a-b.a)<.003){ /* tay chân trần: ngón đè lên ngón chỉ chênh vài milimét vẫn phải thấy nét */ e=max(e,.85*smoothstep(.35,1.1,abs(na.w+nb.w-2.*n.w))); }
    if(abs(a.a-b.a)>.003) e=max(e,.8); e=max(e,smoothstep(1.3,2.8,abs(na.w+nb.w-2.*n.w))); e=max(e,.55*smoothstep(.4,.8,1.-dot(normalize(na.xyz-.5),normalize(nb.xyz-.5)))); } }
  if(uNet.x>2.5) for(int i=0;i<16;i++){ /* quay cận, nét viền to: dò thêm vòng trong và các hướng xen giữa, nét liền chứ không xé sợi */
    float g=float(i)*.785398+(i<8?.392699:0.); vec2 d=vec2(cos(g),sin(g))*r*(i<8?1.:.5)*uPx; vec4 na=texture(uN,uv+d); near+=.5*step(.5,na.w); if((na.w>.5)!=(n.w>.5)){ e=ngoai=1.; if(na.w>.5&&best.a<=.02) best=texture(uC,uv+d); } }
  if(vai&&e>0.&&ngoai<.5) e*=1.-satMep();
  float A=max(cover,step(.02,best.a)*e*smoothstep(0.,.36,near*.125)); /* mép ngoài nét viền tan dần theo số hàng xóm có hình, đỡ răng cưa */ vec3 col=cover>.5?phang(c):best.rgb; vec3 ink=mix(col*vec3(.34,.25,.26),uMuc,uNet.w); col=mix(col,ink,e*uNet.z); o=vec4(col*A,A);
}`;
/* Tranh phủ lên một điểm của đầu theo toạ độ đầu l: chiếu ngang theo góc phi của tranh, rồi đổi sang toạ độ tranh. */
const ART_TAP = `vec4 art(sampler2D t, vec4 box, vec4 rect, float phi, vec3 l){ float x=l.x*cos(phi)+l.z*sin(phi); vec2 pp=vec2(x,-l.y); vec2 uv=rect.xy+(pp-box.xy)/box.zw*rect.zw;
  return (uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?vec4(0):texture(t,uv); }`;
/* view(i, bên, chỗ): màu của tranh góc thứ i tại một điểm trên đầu; dùng chung cho da và tóc giả. */
const VIEW_TAP = `/* Tính toạ độ một lần rồi mới rẽ theo tranh: hàm này được gọi vài chục lần, để mỗi nhánh tự tính thì biên dịch lâu gấp bội. */
vec4 view(int i, float side, vec3 l){
  bool m = uYaw[i]*side>0. && uYaw[i]<3.1; /* tranh góc âm vẽ bên +x của đầu; bên kia dùng ô lật gương */ int q=i*2+(m?1:0); float phi=(m?-1.:1.)*uYaw[i];
  vec4 box=uBox[q], rect=uRect[q]; vec2 uv=rect.xy+(vec2(l.x*cos(phi)+l.z*sin(phi),-l.y)-box.xy)/box.zw*rect.zw; vec4 c=vec4(0.);
  if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.){ /* nhánh rẽ không có đạo hàm nên mức mip đặt theo cỡ tấm vẽ */
    if(i==0) c=textureLod(uT0,uv,uLod); else if(i==1) c=textureLod(uT1,uv,uLod); else if(i==2) c=textureLod(uT2,uv,uLod); else if(i==3) c=textureLod(uT3,uv,uLod); else c=textureLod(uT4,uv,uLod); }
  return c;
}`;
/* Mặt đầu thật: lưới sọ, mỗi điểm lấy tranh theo hướng pháp tuyến của chính nó (không theo máy quay), nên xoay máy thì mặt không đổi. */
export const SKIN_FS = `in vec3 vN, vL, vM; in vec2 vUV; in float vZ, vNear; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform sampler2D uT0, uT1, uT2, uT3, uT4; uniform vec4 uBox[10], uRect[10]; uniform float uYaw[5]; uniform float uNose; /* nới viền quanh mũi khi nhìn chéo */ uniform vec2 uGloom; /* bóng mái tóc: đậm, đã tràn từ trán xuống mắt tới đâu */ uniform float uBlend, uJoin, uJoinTop, uAhead, uHair, uBake; uniform vec4 uFollow; uniform float uFade; /* tranh theo góc nhìn: số thứ tự và bên của tranh cũ, của tranh mới; uFade: phần của tranh mới, âm là chọn theo pháp tuyến (nướng) */ uniform vec2 uTips; /* có lọn dài nối tiếp: số múi quanh đầu, độ dài đuôi nhọn (cm); 0 là tắt */ uniform float uLow; /* đáy vỏ tóc */ uniform float uBorrow; /* 1: góc này thiếu tranh, đang mượn tranh góc khác */ uniform float uBare, uSlack, uNape, uRelief, uTuck; /* uTuck 1: tóc giả đang đội nên da gáy lùi vào trong; */ /* uNape: phần sọ sau gáy thấp hơn chừng này (cm) nhường cổ 3D; uRelief: sáng tối của khối sọ in lên da */ uniform vec3 uSkin; /* uBare 1: đang đội tóc giả, uSkin là da phần đầu ngoài tranh */ uniform float uLod; uniform vec3 uDeep; uniform bool uKeep, uPatched; uniform vec2 uPast; /* x: bỏ bớt vỏ tóc nhìn sượt khi quay quá góc tranh (0: giữ hết), y: từ độ cao này (cm) là mũ, đỉnh đầu, chỉ bỏ vừa phải */ uniform vec2 uNeck; /* cao và nhô tối đa của vùng cổ trong tranh (cm) */ uniform float uOff; /* 0..1: góc nhìn lệch khỏi góc tranh; 1..2: lệch nhiều */ uniform sampler2D uPatch; uniform vec3 uFront; /* giữ tranh thẳng: trong vùng mặt, ngoài vùng mặt, nửa bề rộng vùng mặt (cm) */
${VIEW_TAP}
vec4 pick(int lo, float side, float t, vec3 l){ vec4 c=view(lo,side,l); return t>0.?mix(c,view(lo+1,side,l),t):c; }
/* Tranh theo góc nhìn. Riêng khuôn mặt lúc nhìn gần thẳng vẫn chọn theo pháp tuyến: mắt mũi miệng nằm đúng khối, viền cằm của tranh không hằn lên má. */
float facing(vec2 which, vec3 n){ float a=abs(uYaw[int(which.x)]); return dot(n.xz,vec2(which.y*sin(a),cos(a))); } /* 1: tranh nhìn thẳng vào điểm này, 0: nhìn sượt qua nên màu bị kéo vệt */
float natural(vec2 which, vec3 n){ if(uHair<.5&&uBare>.5&&vL.z>2.&&vL.y>1.6&&vL.y<12.&&abs(vL.x)<5.2&&facing(which,n)>.2) return 0.; /* mắt mũi miệng chỉ lấy từ đúng một tranh: hoà hai tranh thì ra hai con mắt chồng nhau */ float edge=uKeep?.3:.3+(vL.y>uPast.y?min(uPast.x,.45):uPast.x)*max(uOff-1.,0.); /* quay quá góc tranh thì vỏ tóc trước mặt bỏ sớm hơn, nét viền mặt của tranh khỏi hằn lên mắt */ float face=uPast.x>0.?.5+.2*max(uOff-1.,0.):.5; return (which.x<.5||which.x>2.5)&&uHair<.5?min(uOff*4.,1.):min(uOff,1.)*(1.-smoothstep(uHair>.5?edge:face,uHair>.5?edge+.01:face+.14,facing(which,n))); }
vec4 seen(vec2 which, int lo, float side, float t, vec3 l, vec3 under, vec3 n){ float k=natural(which,n); return k>.99?pick(lo,side,t,under):k<.01?view(int(which.x),which.y,l):mix(view(int(which.x),which.y,l),pick(lo,side,t,under),k); }
vec4 tap(int lo, float side, float t, vec3 l, vec3 under, vec3 n){ if(uFade<0.) return pick(lo,side,t,under); if(uFade>=1.) return seen(uFollow.zw,lo,side,t,l,under,n);
  return mix(seen(uFollow.xy,lo,side,t,l,under,n),seen(uFollow.zw,lo,side,t,l,under,n),uFade); }
/* Da mặt ở góc lưng chừng: nét viền hàm và mép của tranh rơi vào giữa má. Chỗ sát mép tranh thì dời vào trong lấy màu da; trả về chỗ nên lấy màu. */
vec3 inward(vec2 which, vec3 l){
  int i=int(which.x); float phi=(uYaw[i]*which.y>0.&&uYaw[i]<3.1?-1.:1.)*uYaw[i], x=l.x*cos(phi)+l.z*sin(phi); vec3 out_=vec3(cos(phi),0.,sin(phi))*sign(x-1.5*sign(phi)), core=vec3(0.,7.5,5.5);
  float near=min(view(i,which.y,l+out_*.8).a,view(i,which.y,l+out_*.4-vec3(0.,.8,0.)).a), far=view(i,which.y,mix(l,core,.13)).a;
  return mix(l,core,near>.5?0.:far>.5?.17:.36); }
/* Mặt của tranh có ở chỗ này không, lấy trung bình quanh đó: quay sát thì mép mũi, môi khỏi gãy bậc theo điểm ảnh của tranh. */
float faceAt(vec3 l){ int i=int(uFollow.z); float a=view(i,uFollow.w,l).a; if(uLod>0.) return a; float c=cos(uYaw[i]), s=sin(uYaw[i])*-uFollow.w;
  for(int k=0;k<12;k++){ float g=float(k)*1.0472+(k<6?0.:.5236), d=k<6?.09:.18; a+=view(i,uFollow.w,l+vec3(cos(g)*c*d,sin(g)*d,cos(g)*s*d)).a; } return a/13.; }
bool skinny(vec4 c){ vec3 q=c.rgb/max(c.a,.01); return c.a>.5 && dot(q,vec3(.3,.59,.11))>.42 && q.r-q.b>.1; }
void main(){
  gl_FragDepth=gl_FragCoord.z;
  if(uBake<-.5){ if(vL.y>12.||vL.z>0.) discard; oC=vec4(uDeep,30./255.); oN=vec4(normalize(vN)*.5+.5,vZ+300.); return; } /* tóc sau gáy, nằm trong bóng */
  if(uHair>.5&&uTips.x>0.){ float m=atan(vL.x,vL.z)/6.2832*uTips.x, k=floor(m), h=fract(sin(k*91.7)*4375.3); if(vL.y<uLow+uTips.y*(.25+.55*h+.9*abs(fract(m)-.5))) discard; } /* đáy vỏ xoè thành đuôi nhọn, lẫn vào lọn dài */
  /* da: hướng tính theo chỗ đứng quanh một khối elip bao đầu, để mũi, mi mắt, tai không làm nhảy tranh; tóc: theo pháp tuyến */
  vec3 n=uHair>.5?normalize(vM):normalize(vec3(vL.x/42.,0.,(vL.z+.8)/56.)); float side=n.x>=0.?1.:-1., a=degrees(atan(abs(n.x),n.z));
  int lo=int(min(floor(a/45.),3.)); float hold=mix(uFront.y,uFront.x,1.-smoothstep(uFront.z-1.,uFront.z,abs(vL.x))); float mid=lo==0?hold:float(lo)*45.+22.5; /* mặt chính diện giữ tranh thẳng tới ~55° vì chiếu ngang vẫn đúng ở má, trộn sớm hơn thì mắt bị ma */
  float k=clamp((a-(mid-uBlend))/(2.*uBlend),0.,1.), t=k*k*(3.-2.*k);
  /* mặt dưới hàm: lấy màu da phía trong, không lấy nét viền cằm của tranh */
  float under=uHair>.5?0.:smoothstep(-.05,-.4,normalize(vM).y)*smoothstep(4.2,3.2,vL.y)*max(step(1.4,abs(vL.x)),smoothstep(1.5,1.1,vL.y));
  vec3 l=vL+vec3(0.,1.4*under,0.); l.x*=1.-.12*under; if(under>.02&&abs(l.x)<2.6) l.xy=vec2(l.x<0.?-2.6:2.6,3.4); /* giữa cằm: lấy da cạnh khoé miệng, kẻo há miệng thì cằm in thêm một cái miệng */
  vec3 at=vL; if(uHair<.5&&uFade>=0.&&uOff>.05&&vL.y<12.) at=mix(vL,inward(uFollow.zw,vL),min(uOff,1.));
  vec4 c=tap(lo,side,t,at,l,n);
  if(uFade>=0.&&uPatched){ vec4 v=texture(uPatch,vUV); c=v+c*(1.-v.a); } /* tấm vẽ bù vẫn đè lên trên */
  if(uBare>.5&&uHair<.5&&uFade>=0.){ /* đội tóc giả: tranh đã bóc tóc, chỗ nào tranh không có thì tô da theo khối */
    if(vL.z<(uBorrow>.5?2.:-.5)&&vL.y<min(uNape,uNape-3.-vL.z*.6)) discard; /* mượn tranh (nhìn từ sau): cắt xuôi tiếp tới quai hàm, khỏi thành bậc thang */ /* đáy sọ sau gáy rộng hơn cổ: nhường cổ 3D */
    float turned=abs(uYaw[int(uFollow.z)]), ahead=-uFollow.w*vL.x*cos(turned)+vL.z*sin(turned); bool cut=uFollow.z<.5?vL.y<6.2:uFollow.z<2.5?vL.y<6.2||(ahead>3.&&vL.y<14.):uFollow.z<3.5&&ahead>2.&&(vL.y<8.||(ahead>6.4&&vL.y<15.));
    /* quai hàm, má, sống mũi dừng đúng nét viền của tranh; quay lệch khỏi góc tranh thì nới dần (uSlack) để khối đầu tự lo dáng; sau tai và trên trán có tóc che nên tô da */
    if(ahead<-1.&&uFollow.z>.5&&(uSlack>.15||(uNape<0.&&uTuck<.5))) cut=false; /* phía sau tai chỉ cắt khi nhìn đúng góc, lệch góc thì khối sọ lấp chỗ sau tai */
    if(cut&&uBorrow<.5&&faceAt(mix(vL,vec3(0.,7.5,5.5),uSlack+(uFollow.z<1.5&&uFollow.z>.5?uNose*smoothstep(2.,5.5,vL.y)*(1.-smoothstep(7.5,10.,vL.y)):0.)))<.5) discard; /* nhìn chéo: nới quanh sống mũi cho khối mũi tự làm viền, tranh cắt sát quá thì đầu mũi khuyết thành nấc */
    /* lệch góc: nét viền hàm và tai của tranh rơi vào giữa má, nên lấy màu lùi vào trong và bỏ chỗ tranh chỉ nhìn sượt */
    float eyes=smoothstep(5.9,6.3,vL.y)*(1.-smoothstep(9.4,9.9,vL.y)), loose=uSlack/.3, soft=loose*(1.-eyes); /* ngang tầm mắt thì không dời, không gọt: con mắt bên xa nằm sát viền má, đụng vào là mất hay thành hai mí */ vec2 graze=mix(vec2(.02,.2),vec2(.3,.55),soft); vec3 near=vL.y<12.&&soft>0.?mix(vL,inward(uFollow.zw,vL),min(soft*2.,1.)*(uFollow.z<.5?smoothstep(2.6,3.4,abs(vL.x)):smoothstep(4.,2.5,ahead))):vL; /* chỉ lùi ở phía quai hàm, mắt mũi miệng giữ nguyên chỗ */
    float ear=uFollow.z<.5?1.-loose*smoothstep(5.2,5.8,abs(vL.x)):1.;
    vec4 s=view(int(uFollow.z),uFollow.w,near)*ear*smoothstep(graze.x,graze.y,facing(uFollow.zw,n));
    if(loose>0.&&uFollow.z>.5&&ahead>2.&&vL.y<12.){ /* nét viền sống mũi, má bên xa: lệch góc thì khối đầu đã có viền riêng, bỏ nét của tranh */
      vec3 o=vec3(-uFollow.w*cos(turned),0.,sin(turned)); float rim=1.; for(int i=1;i<(eyes>.5?2:5);i++) rim=min(rim,min(view(int(uFollow.z),uFollow.w,vL+o*float(i)*.3).a,view(int(uFollow.z),uFollow.w,vL+o*float(i)*.2-vec3(0.,float(i)*.2,0.)).a));
      s*=1.-min(loose*2.,1.)*step(rim,.5);
      if(vL.y>4.&&vL.y<6.1&&min(view(int(uFollow.z),uFollow.w,vL+o*1.5).a,view(int(uFollow.z),uFollow.w,vL+o*2.).a)<.5) s*=1.-min(loose*2.,1.)*(1.-smoothstep(.3,.5,dot(s.rgb/max(s.a,.01),vec3(.3,.59,.11)))); } /* cạnh mũi: nét mực viền nằm sâu hơn, chỉ bỏ nét tối, chừa khoảng miệng */
    if(uFade<1.) s=mix(view(int(uFollow.x),uFollow.y,vL)*smoothstep(.3,.55,facing(uFollow.xy,n)),s,uFade);
    vec3 skin=s.rgb+uSkin*(1.-s.a), m=normalize(vM);
    /* chiều sâu: má dưới gò má, thái dương, hốc mắt, cạnh mũi và mặt dưới hàm tối dần theo hướng mặt khối, gò má và sống mũi sáng lên; nét mực và mắt giữ nguyên */
    float bone=smoothstep(.45,.65,dot(skin,vec3(.3,.59,.11))), away=1.-smoothstep(.1,.72,dot(normalize(vN),vec3(-.36,.42,.83))), below=smoothstep(.05,-.55,m.y), lift=smoothstep(.86,.99,dot(normalize(vN),vec3(-.36,.42,.83)));
    bone*=1.-.85*(1.-smoothstep(2.4,4.,abs(vL.x)))*smoothstep(.8,2.2,vL.y)*(1.-smoothstep(9.,10.5,vL.y)); /* mắt mũi miệng: nét tranh đã đủ, thêm bóng là già mặt */
    skin*=mix(vec3(1.),vec3(.84,.73,.72),uRelief*bone*clamp(away+below*.5,0.,1.)); skin=min(skin*(1.+.05*uRelief*bone*lift),vec3(1.));
    c=vec4(skin,1.); }
  if(c.a<.5) discard;
  vec3 q=c.rgb/c.a;
  if(uHair>.5&&uFade>=0.&&natural(uFollow.zw,n)>.5) discard; /* phần vỏ tranh chỉ nhìn sượt: bỏ, bóng tóc dừng đúng mép tranh */
  if(uKeep && vL.y<15. && skinny(c)){ /* cổ của tranh thì để cổ 3D lo; chỗ tranh nhìn sượt và lúc dùng tranh thẳng thì mặt đã đủ, không cần vá */
    float a=abs(uYaw[int(uFollow.z)]), ahead=-uFollow.w*vL.x*cos(a)+vL.z*sin(a); if((vL.y<uNeck.x&&ahead<uNeck.y)) discard; }
  bool jaw=uFade>=0.&&uFollow.z<.5&&vL.y<5.5&&vL.y>-1.5&&abs(vL.x)<6.5&&vL.z>0.; /* quanh hàm, tranh chính diện: nét viền hàm chỉ in trên da; in cả lên vỏ tóc thì cúi đầu là lệch thành hai nét */
  if(uHair>.5 && (!uKeep||jaw) && vL.y<15.){ /* lớp tóc bỏ da và cả nét vẽ lọt giữa vùng da (tai, viền má), để lớp đầu lo; mũ ở trên thì giữ nguyên */
    if(skinny(c)) discard;
    float near=0.; for(int i=0;i<12;i++){ float g=float(i)*.5236, d=i%2==0?.3:.55; vec2 o=vec2(cos(g),sin(g))*d; vec3 q2=vL+vec3(o.x*n.z,o.y,-o.x*n.x); near+=skinny(tap(lo,side,t,q2,q2,n))?1.:0.; }
    if(near>(jaw?.5:4.5)) discard;
  }
  if(uBake>.5){ oC=vec4(q,1.); oN=vec4(0.); return; } /* nướng ra tấm UV: giữ nguyên màu và độ phủ */
  if(uHair<.5&&uGloom.x>0.&&vL.z>-2.){ float mep=mix(12.5,4.6,uGloom.y); q=mix(q,vec3(.173,.118,.204),uGloom.x*.84*smoothstep(mep,mep+4.6,vL.y+.25*abs(vL.x))); } /* mép bóng tan dài, cong theo gò má: không thành một vạch ngang mặt */
  oC=vec4(q,(uHair<.5?32.:30.)/255.);
  float lean=uHair>.5&&uTips.x>0.?0.:smoothstep(uJoinTop,-.2,vL.y); oN=vec4(normalize(vN)*.5+.5,vZ+300.-lean*uJoin);
  if(uTuck>.5&&uHair<.5) gl_FragDepth+=smoothstep(-1.,-3.,vL.z)*(1.-smoothstep(6.2,6.6,abs(vL.x)))*2.5/520.; /* da gáy lùi sau tóc giả, khỏi ló qua kẽ lọn */
  if(uHair<.5) gl_FragDepth-=lean*uAhead*smoothstep(-2.,0.,vNear); /* gần cổ: mặt tranh đứng trước cổ 3D; cằm ở phía bên kia đầu thì không, kẻo hiện xuyên ra sau gáy */
}`;
/* Nướng: trải lưới ra tấm UV, mỗi texel chạy đúng phần chọn tranh của SKIN_FS với điểm và pháp tuyến của nó. */
export const BAKE_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; out vec3 vN, vL, vM; out vec2 vUV; out float vZ, vNear;
void main(){ vL=aP; vM=aN; vN=aN; vUV=aUV; vZ=0.; vNear=0.; gl_Position=vec4(aUV*2.-1.,0.,1.); }`;
/* Sọ và vỏ tóc đặt vào khung đầu; tóc đung đưa theo mười hai dải. */
export const HEAD_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; uniform vec3 uAt, uR, uU, uF; uniform vec2 uSway[12]; uniform float uInner; /* 0: nguyên cỡ; k: lớp tóc trong, thu về k phần bề ngang */ uniform vec3 uSwayCfg; /* y bắt đầu đung đưa, chiều dài đoạn đung đưa, bật (0/1) */ out vec3 vN, vL, vM; out vec2 vUV; out float vZ, vNear; /* vNear: gần máy hơn tâm đầu bao nhiêu cm */ ${VIEW_GLSL}
/* Mười hai dải tóc quanh đầu, mỗi dải có một độ lệch riêng (uSway); điểm nằm giữa hai dải thì nội suy. Càng thấp so với chân tóc càng lệch nhiều. */
vec3 swayed(vec3 p, vec2 uv){ if(uSwayCfg.z<.5) return p; float f=uv.x*12., a=floor(f); int i=int(mod(a,12.)), j=int(mod(a+1.,12.)); vec2 s=mix(uSway[i],uSway[j],smoothstep(0.,1.,fract(f)));
  float k=clamp((uSwayCfg.x-p.y)/uSwayCfg.y,0.,1.); k*=k; return p+vec3(s.x,0.,s.y)*k; }
void main(){ vL=aP; vM=aN; vUV=aUV; vec3 q=swayed(aP,aUV); if(uInner>0.) q.xz*=uInner; vec3 w=uAt+uR*q.x+uU*q.y+uF*q.z; vec3 ev=eye(w); float zc=eye(uAt).z; vNear=ev.z-zc; vZ=zc+vNear*.1; vN=eye(uR*aN.x+uU*aN.y+uF*aN.z); gl_Position=clip(ev); }`;
/* Chồng tấm vẽ bù lên tấm nướng (ảnh PNG lưu từ trên xuống nên lật v). */
export const OVERLAY_FS = `in vec2 uv; out vec4 o; uniform sampler2D uTex; void main(){ o=texture(uTex,vec2(uv.x,1.-uv.y)); }`;
/* Khung sọ mẫu: cùng hệ trục với đầu, ghi vào G-buffer như mọi mảnh thân. uLine=1 là nét khung dây. */
export const SKULL_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform vec3 uAt, uR, uU, uF; out vec3 vN; out float vZ; ${VIEW_GLSL}
void main(){ vec3 w=uAt+uR*aP.x+uU*aP.y+uF*aP.z; vec3 ev=eye(w); vZ=ev.z; vN=eye(uR*aN.x+uU*aN.y+uF*aN.z); gl_Position=clip(ev); }`;
export const SKULL_FS = `in vec3 vN; in float vZ; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; uniform float uLine; uniform vec3 uSang, uToi; /* màu chỗ sáng, chỗ tối */
void main(){ vec3 n=normalize(vN); float k=smoothstep(-.25,.75,dot(n,vec3(-.42,.5,.757)));
  oC=uLine>.5?vec4(.2,.17,.15,55./255.):vec4(mix(uToi,uSang,k),55./255.);
  oN=vec4(n*.5+.5,vZ+300.-uLine*.05); }`;

/* Lọn tóc dài: lấy sợi tóc từ một mảnh tranh (headMesh.hair.locks.art) nên cùng nét với tóc trên đầu; mảnh ngắn thì soi gương nối tiếp. */
export const LOCK_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aL; uniform vec3 uAt; uniform vec4 uTurn; out vec3 vN; out vec4 vL; out float vZ; ${VIEW_GLSL}
vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ vL=aL; vec3 e=eye(rot(uTurn,aP)); float zc=eye(uAt).z; vZ=zc+(e.z-zc)*.1; vN=eye(rot(uTurn,aN)); gl_Position=clip(e); }`;
export const LOCK_FS = `in vec3 vN; in vec4 vL; in float vZ; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform sampler2D uT; uniform vec4 uBox, uRect, uArt; uniform float uPhi; uniform vec3 uBase; /* uArt: mảnh tranh x0, y0, x1, y1 (cm, hệ đầu) */
${ART_TAP}
float fold(float v, float size){ float m=mod(v,size*2.); return m>size?size*2.-m:m; }
void main(){
  vec3 n=normalize(vN); vec2 size=uArt.zw-uArt.xy; float x=uArt.x+fold(vL.x*1.1+vL.z*37.,size.x), y=uArt.w-fold(vL.y*.55+vL.z*11.,size.y);
  vec4 c=art(uT,uBox,uRect,uPhi,vec3(x*cos(uPhi),y,x*sin(uPhi))); vec3 q=mix(uBase,c.rgb/max(c.a,.01),step(.6,c.a));
  q=mix(q,uBase,smoothstep(.42,.6,dot(q,vec3(.3,.59,.11)))); /* mẩu giấy, áo sót trong tranh */
  float round=max(n.z,0.); q*=vL.w*mix(.62,1.,smoothstep(.1,.62,round)); /* mép lọn tối lại thành nét */
  oC=vec4(q,30./255.); oN=vec4(n*.5+.5,vZ+300.);
}`;

/* Bộ tóc giả: lọn 3D tô kiểu anime (sáng, tối, vệt bóng trên đỉnh, sợi và nét mép). uGrow > 0: vỏ nét mực phồng ra phía sau. */
export const WIG_VS = `layout(location=0) in vec3 aP0; layout(location=1) in vec3 aN0; layout(location=3) in vec3 aP1; layout(location=4) in vec3 aN1; uniform float uTurned; /* giữa hai dáng tóc của hai góc kề nhau */ layout(location=2) in vec2 aUV; uniform vec3 uAt, uR, uU, uF; uniform vec2 uSway[12]; uniform vec3 uSwayCfg; uniform float uGrow, uOver, uGather; /* uGather: tóc thấp hơn cằm thu dần về trục cổ bấy nhiêu phần, để ngọn chìm vào lọn dài thay vì xoè ra thành vụn */ /* uOver: đứng trước tóc chừng này (độ sâu), để tóc không đâm qua mũ */ out vec3 vN, vL, vR; out vec2 vUV; out float vZ, vNear; /* vNear: gần máy hơn tâm đầu bao nhiêu cm */ ${VIEW_GLSL}
void main(){ vec3 aP=uTurned>0.?mix(aP0,aP1,uTurned):aP0, aN=uTurned>0.?mix(aN0,aN1,uTurned):aN0; vec3 p=aP+aN*uGrow; vL=aP; vUV=aUV; p.xz=mix(p.xz,vec2(0.,-1.5),uGather*smoothstep(5.,-2.5,aP.y));
  if(uSwayCfg.z>.5){ float f=fract(atan(aP.x,aP.z)/6.2831853+1.)*12., a=floor(f); int i=int(mod(a,12.)), j=int(mod(a+1.,12.)); vec2 s=mix(uSway[i],uSway[j],fract(f));
    float k=clamp((uSwayCfg.x-aP.y)/uSwayCfg.y,0.,1.)*aUV.y; p+=vec3(s.x,0.,s.y)*k; }
  vec3 ev=eye(uAt+uR*p.x+uU*p.y+uF*p.z); float zc=eye(uAt).z; vZ=zc+(ev.z-zc)*.1; vNear=ev.z-eye(uAt).z; vN=eye(uR*aN.x+uU*aN.y+uF*aN.z); vec3 r=normalize(aP-vec3(0.,10.,-.5)); vR=eye(uR*r.x+uU*r.y+uF*r.z); gl_Position=clip(ev); gl_Position.z-=uOver*2.*gl_Position.w; }`;
export const WIG_FS = `in vec3 vN, vL, vR; in vec2 vUV; in float vZ, vNear; uniform float uClear; /* uClear 1: trước mặt, lọn chỉ được nằm chỗ tranh có tóc, lệch góc cũng không vắt ngang mắt */ uniform float uAhead, uJoinTop, uHem; /* tóc thấp hơn uHem, cùng vành chụp tóc phía trước, góc nào cũng gọt theo ngọn tóc của tranh; dưới -500 là tắt cả hai (mũ) */ layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform vec3 uBase, uShade, uShine, uInk; uniform float uGrow, uBand, uEdge, uArt, uFade, uLod, uExact, uFloor; uniform float uGrain, uStubble; uniform vec2 uJaw; /* lọn thấp hơn cao độ x (dưới dái tai) và ra trước hơn y thì bỏ: thò vào khe giữa hàm với cổ nó thành cái móc đen */ uniform vec4 uTuft; /* tóc mai in trên da: z giữa lọn, cao độ gốc, cao độ ngọn, nửa bề rộng (cm); rộng 0 là để nguyên theo tranh */ uniform vec2 uFringe; /* cao độ cắt mái (cm) và nửa góc trước mặt (rad): sợi in lên da không xuống dưới đường cắt */ uniform int uPrint; /* 1: lên da, 2: lên tấm phẳng sau mặt; */ /* uExact 1: đang nhìn đúng góc tranh, tóc cao hơn uFloor gọt theo đúng mép tranh; uPrint: in sợi tóc mảnh của tranh lên da */ uniform vec4 uFollow; uniform sampler2D uT0, uT1, uT2, uT3, uT4; uniform vec4 uBox[10], uRect[10]; uniform float uYaw[5];
${VIEW_TAP}
/* uEdge: nét mép và sợi của từng lọn đậm bao nhiêu */
/* Độ phủ của tranh tại một chỗ. Quay sát (mip 0) thì lấy trung bình quanh đó, mép tóc khỏi gãy bậc theo điểm ảnh của tranh. */
float held(vec3 l){ int i=int(uFollow.z); float a=view(i,uFollow.w,l).a; if(uLod>0.) return a; float c=cos(uYaw[i]), s=sin(uYaw[i])*-uFollow.w;
  for(int k=0;k<12;k++){ float g=float(k)*1.0472+(k<6?0.:.5236), d=k<6?.07:.13; a+=view(i,uFollow.w,l+vec3(cos(g)*c*d,sin(g)*d,cos(g)*s*d)).a; } return a/13.; }
void main(){ /* SKIN_FS nhích mặt ra trước cổ (uAhead): tóc nằm trước mặt phải nhích theo, không thì chìm vào má; tóc sau đầu thì không */
  gl_FragDepth=gl_FragCoord.z-(uPrint==2?0.:uAhead*smoothstep(uJoinTop,-.2,vL.y)*smoothstep(-4.,-1.,vL.y)*(uPrint==1?smoothstep(-2.,0.,vNear):smoothstep(1.,3.,vNear)));
  vec3 n=normalize(vN), r=normalize(vR); if(n.z<0.) n=-n; if(r.z<0.) r.z=0.; /* r: hướng của cả khối tóc, dùng cho nét mực chung để các lọn không bị viền như vảy */
  float seed=floor((vUV.x+2.)/4.), u=vUV.x-seed*4., t=vUV.y, h=fract(sin(seed*91.7)*4375.3);
  if(uClear>.5&&uPrint==0&&seed<.5&&abs(atan(vL.x,vL.z))<(vNear<-1.?2.6:1.75)&&vL.y<(vNear<-1.?.2:-1.8)+2.4*abs(fract((vL.x+vL.z)*.7)-.5)) discard; /* lọn phía trước và lọn bên má xa hết cùng mức với tóc của tranh, ngọn xẻ nhọn; thò xuống nữa thì bị gọt lỗ chỗ thành đốm */
  if(uClear>.5&&int(uFollow.z)==2&&vNear<0.&&abs(atan(vL.x,vL.z))<1.6&&vL.y<2.4) discard; /* nhìn nghiêng: tóc mai bên khuất dừng sau quai hàm, thò xuống dưới cằm sẽ trông như râu */
  if(uClear>.5&&uPrint==0&&seed<.5&&abs(atan(vL.x,vL.z))>=1.75){ float w=atan(vL.x,-vL.z)*4.3, m=fract(w), g=fract(sin(floor(w)*41.3)*4375.3); if(vL.y<-6.5+3.5*g+7.*abs(m-.35-.3*g)) discard; } /* sau gáy: mép dưới tỉa thành ngọn so le, chìm vào lọn dài chứ không thành đường cắt ngang */
  if(vL.y<uJaw.x&&vL.z>uJaw.y) discard;
  bool lien=uClear>.5&&uPrint==0&&seed>.5&&vL.y<5.&&abs(atan(vL.x,vL.z))>.95; /* đuôi lọn bên má: không gọt theo tranh, gọt là đứt giữa chừng thành mẩu rời */
  if(uPrint==1&&uTuft.w>0.&&vL.y<uTuft.y&&abs(vL.z-uTuft.x)<uTuft.w*1.6&&abs(atan(vL.x,vL.z))>.95){ /* tóc mai: hình thuôn cố định trên má thay cho mảng tóc của tranh, góc nào cũng cùng một ngọn nhọn */
    float k=(vL.y-uTuft.z)/(uTuft.y-uTuft.z); if(k<0.||abs(vL.z-uTuft.x-.25*(1.-k))>uTuft.w*pow(k,.75)) discard; lien=true; }
  if(!lien&&(uPrint>0||uExact>.5||uClear>.5&&vNear>1.&&vL.y<15.&&abs(atan(vL.x,vL.z))<.95||uArt>.5&&(vL.y<uHem||seed<.5&&vNear>2.&&uHem>-500.))&&(vL.y>uFloor||uPrint==0)){ float have=held(vec3(vL.x,max(vL.y,uFloor),vL.z)); /* thấp hơn uFloor: chỉ giữ lọn nối từ chỗ tranh có tóc xuống */ if(have<(uPrint>0?.88:.76)||(uPrint==1&&vL.y<1.2)||(uPrint==2&&vL.y<1.6+2.4*abs(fract((vL.x+vL.z)*.7)-.5))) discard; } /* đáy tấm phẳng xẻ thành ngọn tóc, khỏi lộ đường cắt thẳng */ else if(uPrint>0) discard;
  if(uPrint==1&&vL.y<8.5&&abs(atan(vL.x,vL.z))<.95) discard; /* mũi, miệng, cằm không có sợi tóc: in lên đó chỉ ra nét viền mặt của tranh, lệch góc là thành viền đôi */
  if(uPrint>0&&uFringe.x>0.){ float a=abs(atan(vL.x,vL.z)); /* mép mái răng lược, gần thái dương thì lượn xuống nối vào tóc mai, không thành khung vuông */
    if(a<uFringe.y&&vL.y<uFringe.x+1.3*abs(fract(a*7.+.2)-.5)-.2-2.8*smoothstep(uFringe.y-.45,uFringe.y,a)) discard; }
  if(uGrow>0.){ oC=vec4(uInk,30./255.); oN=vec4(n*.5+.5,vZ+300.); return; }
  float lit=dot(normalize(n+r),normalize(vec3(-.42,.6,.68)));
  vec3 q=mix(uShade,uBase,smoothstep(.2,.34,lit+(h-.5)*.16));
  float jag=abs(fract(u*2.3+h)-.5)*2.2+(h-.5)*1.6; /* vệt bóng răng cưa quanh đỉnh đầu */
  q=mix(q,uShine,(1.-smoothstep(.55,.75,abs(vL.y-uBand-jag)))*smoothstep(.35,.6,lit)*step(.25,h));
  float strand=smoothstep(.86,.96,sin(u*8.+h*40.))*smoothstep(.12,.45,t);
  q=mix(q,uInk,strand*uEdge*.7);
  if(seed>0.) q=mix(q,uInk,smoothstep(.82,.99,abs(u))*uEdge*smoothstep(.15,.4,t));
  if(uArt>.5){ /* nét tóc của tranh, chỉ thêm chút sáng tối theo khối */
    vec4 s=view(int(uFollow.z),uFollow.w,vL); if(uFade<1.) s=mix(view(int(uFollow.x),uFollow.y,vL),s,uFade);
    q=mix(q,s.rgb/max(s.a,.01)*mix(.86,1.,smoothstep(0.,.4,lit)),smoothstep(.3,.6,s.a)
      *(uClear>.5?1.-smoothstep(1.02,1.3,dot(s.rgb/max(s.a,.01),vec3(.3,.59,.11))/max(.1,dot(uShine,vec3(.3,.59,.11)))):1.)); /* sáng hơn hẳn vệt bóng của tóc thì là nơ, mũ còn sót trong tranh: bỏ */
    if(seed>0.){ q=mix(q,uInk,max(strand,smoothstep(.75,.98,abs(u))*smoothstep(.15,.4,t))*uGrain); q=mix(q,uShine,(1.-smoothstep(.05,.4,abs(u+.25)))*smoothstep(.2,.5,t)*(1.-t)*uGrain*step(.4,h)); } } /* uGrain: thớ tóc đè lên tranh, chỗ tranh kéo nhoè không trơ thành mảng trơn */
  if(uStubble>0.){ /* uStubble: tóc húi cua, sợi ngắn lấm tấm bám theo đầu nên xoay không trôi */
    vec3 p=vL*4.2; vec3 c=floor(p); float a=fract(sin(dot(c,vec3(12.9,78.2,37.7)))*43758.5453), m=1.-smoothstep(.2,.55,length(fract(p)-.5));
    q=mix(q,a>.5?uInk:uShine*1.28,m*uStubble*step(.3,abs(a-.5)*2.)); }
  oC=vec4(q,30./255.); oN=vec4(normalize(r*3.+n)*.5+.5,vZ+300.); }`;

/**
 * SKIN_FS gánh bốn việc (da, vỏ tóc, lớp tóc trong, nướng UV). Để công tắc lúc chạy thì trình biên dịch phải triển khai mọi nhánh, mất hơn nửa phút.
 * Nên mỗi việc một bản riêng: công tắc thành hằng số, nhánh thừa bị bỏ. fixed: { uHair, uBake, uBare, ... } là giá trị của các công tắc.
 */
export function skinShader(fixed) {
  let source = SKIN_FS;
  for (const name of Object.keys(fixed)) source = source.replace(new RegExp(`(uniform (?:float|bool) [^;]*?)\\b${name}\\b(, )?`), (_, before) => before).replace(/, ;/, ';').replace(/uniform (float|bool) ;/, '');
  return Object.entries(fixed).map(([name, value]) => `#define ${name} ${value}\n`).join('') + source;
}

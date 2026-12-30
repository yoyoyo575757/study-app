/* 燃える演出 2/3：絵。フィルムの時刻 T を渡すと、その瞬間を描く。前の1コマには頼らないので、逆に進めれば、そのまま巻き戻る */
(() => {
'use strict';
const { cl, mix, ss, rng, vn, G0, pchip, pack } = window.SFBurnPlan;
/* ---------- シェーダー（絵を描く小さなプログラム） ---------- */
const V0 = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
const LIB = `#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform vec2 uR; uniform float uS,uT,uF; uniform sampler2D uN; uniform int uPal;
vec3 ramp(float k){ vec3 a=vec3(.82,.11,.03),b=vec3(1.,.40,.04),c=vec3(1.,.77,.16),d=vec3(1.,.97,.80);
  if(uPal==2){ a=vec3(.42,.08,.86); b=vec3(.78,.22,1.); c=vec3(1.,.62,.96); d=vec3(1.,.95,1.); }
  else if(uPal==1){ a=vec3(.05,.20,.88); b=vec3(.05,.48,1.); c=vec3(.35,.82,1.); d=vec3(.93,.99,1.); }
  k=clamp(k,0.,1.); return k<.38?mix(a,b,k/.38):k<.70?mix(b,c,(k-.38)/.32):mix(c,d,(k-.70)/.30); }
vec3 lin(vec3 c){ return mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,step(c,vec3(.04045))); }
vec3 srgb(vec3 c){ c=max(c,0.); return mix(1.055*pow(c,vec3(.41667))-.055,c*12.92,step(c,vec3(.0031308))); }
#define FG .8
float Q(float x){ return x*x; }
float SS(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
#define smoothstep SS
float bed(float x,float A,float w){ return A*(.70+.16*sin(x/w*6.1+.7)+.09*sin(x/w*14.3+2.1)+.05*sin(x/w*31.+4.)); }
`;
// ゆらぎの模様（最初に1回だけ描いて、使い回す）
const FN = `#version 300 es
precision highp float; uniform vec2 uR; out vec4 o;
float h(vec2 p,float s){ p=fract(p*vec2(.1031,.1030)+s*.137); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*13.7); }
#define H(a) h(mod(i+a,n),s)
float g(vec2 p,float n,float s){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y); }
float fb(vec2 u,float n,float s){ float v=0.,a=.5,t=0.; for(int i=0;i<5;i++){ v+=a*g(u*n,n,s+float(i)); t+=a; a*=.55; n*=2.; } return v/t; }
float rd(vec2 u,float n,float s){ float v=0.,a=.5,t=0.; for(int i=0;i<4;i++){ v+=a*(1.-abs(2.*g(u*n,n,s+float(i))-1.)); t+=a; a*=.5; n*=2.; } return v/t; }
void main(){ vec2 u=gl_FragCoord.xy/uR; float a=fb(u,8.,1.),b=fb(u,8.,9.); vec2 w=u+(vec2(a,b)-.5)*.09; o=vec4(smoothstep(.22,.78,a),smoothstep(.22,.78,b),pow(rd(fract(w),6.,21.),2.2),smoothstep(.2,.8,fb(u,32.,41.))); }`;
// 紙1枚の燃え方。黄ばむ → 茶 → 黒 → 光る縁 → 黒い膜（字は銀色に残る）→ かけらになって落ちる
const PAPER = `
uniform vec3 uBg; uniform float uDk,uGate;
struct Pap{ vec3 c; vec3 e; float a; float ch; };
vec3 cell(sampler2D ce,vec2 g,ivec2 gs,float own){ g-=.5; vec2 f=fract(g); ivec2 i=ivec2(floor(g)),z=ivec2(0),m=gs-1;
  vec4 a=texelFetch(ce,clamp(i,z,m),0),b=texelFetch(ce,clamp(i+ivec2(1,0),z,m),0),c=texelFetch(ce,clamp(i+ivec2(0,1),z,m),0),d=texelFetch(ce,clamp(i+ivec2(1,1),z,m),0);
  vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y),k=vec4(a.r,b.r,c.r,d.r);
  if(own>=0.) return vec3(dot(w,step(abs(k-own),vec4(.5))),0.,0.);
  float A=dot(w,step(abs(k-a.r),vec4(.5))),B=dot(w,step(abs(k-b.r),vec4(.5))),C=dot(w,step(abs(k-c.r),vec4(.5))),D=dot(w,step(abs(k-d.r),vec4(.5)));
  float t=max(max(A,B),max(C,D)); return vec3(t,t==A?a.gb:t==B?b.gb:t==C?c.gb:d.gb); }
const mat2 R1=mat2(.819,.574,-.574,.819),R2=mat2(.306,-.952,.952,.306);
#define NZ(p) texture(uN,R1*(p)/263.),texture(uN,R2*(p)/139.+.31),texture(uN,R1*(p).yx/71.+.63)
Pap paper(sampler2D tx,sampler2D mp,sampler2D ce,vec2 p,vec4 n1,vec4 n2,vec4 n3,vec4 tr,vec4 mr,vec2 gs,float mid,float own,float ex,vec3 Lc,vec2 Ld){
  Pap r; r.c=vec3(0); r.e=vec3(0); r.a=1.; r.ch=0.; float T=uT-mid;
  if(own<0.){ vec4 q=textureLod(mp,p*mr.xy+mr.zw,0.); if(T-min(q.r,q.b)<-2.35-24.*q.g){ r.c=lin(texture(tx,p*tr.xy+tr.zw).rgb)*(ex+Lc); return r; } } // まだ火が遠い所は、そのまま
  vec3 k=cell(ce,((p+(n2.ga-.5)*7.+(n3.rg-.5)*1.8)*mr.xy+mr.zw)*gs,ivec2(gs),own);
  if(own>=0.){ r.a=smoothstep(.40,.60,k.x); if(r.a<.01) return r; } else if(T>k.y){ r.a=0.; return r; }
  vec4 m=texture(mp,(p+(n1.rg-.5)*13.+(n2.rg-.5)*5.)*mr.xy+mr.zw);
  float ph=textureLod(uN,p/170.,5.).r*46.,ag=T-m.r,v=1./max(m.g,.002),d=-ag*v+(n3.r-.5)*2.2+max(0.,uGate-uT)*400.,ae=T-m.b,W=clamp(.60+v*.0085,.78,2.3);
  if(d>62.*W&&ae<-.12){ r.c=lin(texture(tx,p*tr.xy+tr.zw).rgb)*(ex+Lc); return r; }
  float lip=smoothstep(13.*W,1.,d)*step(0.,d); // 熱で反った縁
  vec3 s=texture(tx,(p+vec2(0.,-1.4*lip))*tr.xy+tr.zw).rgb,c=lin(s); float sol=m.a,ink=mix(clamp(length(s-uBg)*1.5-.05,0.,1.),smoothstep(.55,.85,min(s.r,min(s.g,s.b)))*smoothstep(.75,.95,sol),smoothstep(.0,.35,sol)); vec3 em=vec3(0);
  // 細い線や輪は、インクが導火線のように先に燃える
  float fu=smoothstep(.02,.10,m.r-m.b)*smoothstep(-.06,.02,ae);
  if(fu>0.){ float f=exp(-Q(ae/.045))+.5*exp(-max(ae,0.)/.15)*step(0.,ae); c=mix(c,mix(c,mix(lin(uBg),mix(vec3(.07,.06,.055),vec3(.30,.28,.26),uDk),.6),ink),fu); em+=ramp(.60+.35*exp(-abs(ae)*22.))*f*ink*fu*1.5+ramp(.45)*exp(-Q(ae/.07))*fu*.12; }
  float y1=(1.-smoothstep(8.*W,56.*W,d+(n2.b-.5)*16.))*smoothstep(-2.3,-.5,ag)*smoothstep(.25,.8,uT),y2=(1.-smoothstep(3.*W,22.*W,d+(n2.g-.5)*8.))*smoothstep(-1.7,-.5,ag)*smoothstep(.25,.5,uT),y3=1.-smoothstep(-.6,7.*W,d+(n3.g-.5)*5.);
  r.ch=max(max(y1,fu),.0);
  float col=clamp((max(s.r,max(s.g,s.b))-min(s.r,min(s.g,s.b)))*2.2,0.,1.);
  // 色のついた大きいボタンは、火ぶくれしてから焦げる
  float bl=smoothstep(46.*W,8.,d)*step(0.,d)*sol; if(bl>.01){ vec2 u=p/83.; float h0=textureLod(uN,u,1.5).r,hx=textureLod(uN,u+vec2(.014,0.),1.5).r,hy=textureLod(uN,u+vec2(0.,.014),1.5).r,gl=dot(vec2(hx-h0,hy-h0),vec2(-.5,-.86)),hi=smoothstep(.35,.75,h0); c*=1.+bl*clamp(gl*7.*(.4+hi),-.6,1.1); c+=vec3(.35)*bl*hi*pow(clamp(gl*5.,0.,1.),3.); }
  c=mix(c,dot(c,vec3(.33))*vec3(1.45,.95,.42)+vec3(.02,.012,.004),col*y2*.8);
  vec3 sc=mix(vec3(1.),vec3(.90,.72,.42),y1*mix(1.,.55,uDk)); sc=mix(sc,vec3(.36,.135,.036),y2); c*=sc; if(uDk>.5) c+=vec3(.050,.019,.005)*y2*(1.-y3);
  c=mix(c,vec3(.0105,.0072,.0056),y3); c*=1.+lip*(.25-.5*smoothstep(7.*W,1.,d))*(1.-y3); c*=ex+Lc;
  // 燃えたあとの黒い膜。しわが火の明かりを受けて光る
  float fm=smoothstep(.8,-1.4,d);
  if(fm>0.){ float hh=n1.b*.34+n2.b*.30+n3.b*.17; vec2 gr=vec2(dFdx(hh),-dFdy(hh))*uS*17.; gr/=1.+length(gr)*.35; float cool=smoothstep(.1,1.8,ag);
    vec3 al=mix(vec3(.012,.010,.009),vec3(.066,.062,.058),cool*(1.-.45*uDk))*(.55+.9*n2.g); al=mix(al,vec3(.50,.48,.45)*(.55+.45*n3.a)*mix(1.,.62,smoothstep(1.5,9.,ag)),ink*.9*smoothstep(0.,.25,ag));
    vec3 n=normalize(vec3(-gr,1.)); float fx=mix(max(ex,.11),ex*.26,uDk),a0=.62+.75*clamp(dot(n,normalize(vec3(-.45,-.75,.55))),0.,1.),nl=max(dot(n,normalize(vec3(Ld*1.5,.75))),0.),sp=pow(max(dot(n,normalize(vec3(Ld*.7,1.))),0.),26.);
    vec3 fc=al*(fx*a0+Lc*1.5*nl)+Lc*sp*.045*(1.-ink)+fx*.010*pow(max(a0-.62,0.),3.);
    float rim=exp(-abs(d+4.5)/3.)*smoothstep(.38,.75,n2.a)*.30+exp(-abs(d+1.6)/1.5)*.08; fc+=vec3(1.,.97,.92)*rim*(fx*.8+Lc);
    float cr=smoothstep(.96,.62,k.x)*(own>=0.?0.:1.); fc*=1.-.62*cr*smoothstep(1.6,.2,k.y-T); c=mix(c,fc,fm);
    // 膜に残る火。ひびに沿って、だんだん消える
    float hot=exp(-max(ag,0.)/.75),fl=.8+.35*(texture(uN,vec2(p.x/61.,p.y/61.-uF*.3)).r-.5)*2.;
    em+=ramp(.16+.40*hot)*hot*fm*(smoothstep(.62,.97,n2.b)*.50+smoothstep(.60,.95,n3.b)*n1.b*.35)*fl;
    if(own<0.){ float tr=smoothstep(.40,0.,k.y-T); em+=ramp(.42)*tr*cr*1.1*fm*fl; }
    float co=smoothstep(.80,.97,n1.g*.6+n3.g*.4)*exp(-max(ag-1.,0.)/5.)*fm; em+=ramp(.12+.25*co)*co*(.55+.45*sin(uF*2.3+ph))*.55; }
  // 光る縁。ところどころ途切れる
  float pt=smoothstep(.40,.60,n1.b*.50+n2.r*.50+.09*sin(uF*1.7+ph)),fk=.82+.4*(texture(uN,vec2(p.x/57.,p.y/57.-uF*.4)).r-.5)*2.;
  em+=(ramp(.46+.34*exp(-Q(d/.9)))*1.2*exp(-Q((d+.1)/1.25))+ramp(.34)*.30*exp(-Q((d+1.8)/5.)))*pt*fk;
  r.c=c; r.e=em; return r; }
uniform sampler2D uL;
void lights(vec2 p,out vec3 Lc,out vec2 Ld){ vec2 u=p/uR; vec3 l=texture(uL,u).rgb; float e=.03,ax=dot(texture(uL,u+vec2(e,0)).rgb-texture(uL,u-vec2(e,0)).rgb,vec3(.2,.5,.6)),ay=dot(texture(uL,u+vec2(0,e)).rgb-texture(uL,u-vec2(0,e)).rgb,vec3(.2,.5,.6)); l=max(l,0.); float I=(l.r*.55+l.g*1.15+l.b*1.0)*FG; Lc=lin(mix(ramp(.55),vec3(1.),.16))*I*1.15; vec2 g=vec2(ax,ay)/(l.g+l.b+.02); Ld=g/(length(g)+.12); }
vec3 out3(Pap r){ vec3 c=r.c; float m=max(c.r,max(c.g,c.b)); if(m>1.) c=mix(min(c,1.),c/m+(1.-c/m)*(1.-1./m)*.35,uPal==0?.35:.8); vec3 s=srgb(c); return min(s+r.e*(1.-s*.55),vec3(1.)); } // 強い光で白飛びしても、火の色合いを残す
`;
// 重なった紙（上から3枚まで）
const FS = LIB + PAPER + `
uniform sampler2D uT0,uM0,uC0,uT1,uM1,uC1,uT2,uM2,uC2; uniform vec3 uMid,uEx; uniform vec4 uTr,uMr; uniform vec2 uGs; uniform int uNn; uniform vec2 uCov; out vec4 o;
void main(){ vec2 p=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS; vec3 Lc; vec2 Ld; lights(p,Lc,Ld);
  { float ht=clamp(texture(uL,(p+vec2(0.,26.))/uR).g*1.6,0.,1.); if(ht>.01) p+=(texture(uN,vec2(p.x/113.,p.y/83.+uF*.62)).rg+texture(uN,vec2(p.x/47.+.4,p.y/39.+uF*.9)).gr*.5-.75)*ht*3.2; } // 炎の上の空気のゆらめき
  vec4 n1=texture(uN,R1*p/263.),n2=texture(uN,R2*p/139.+.31),n3=texture(uN,R1*p.yx/71.+.63);
  Pap r=paper(uT0,uM0,uC0,p,n1,n2,n3,uTr,uMr,uGs,uMid.x,-1.,uEx.x,Lc,Ld);
  if(r.a<.5&&uNn>1){ r=paper(uT1,uM1,uC1,p,n1,n2,n3,uTr,uMr,uGs,uMid.y,-1.,uEx.y,Lc,Ld); if(r.a<.5&&uNn>2) r=paper(uT2,uM2,uC2,p,n1,n2,n3,uTr,uMr,uGs,uMid.z,-1.,uEx.z,Lc*.5,Ld); }
  if(r.a<.5){ r.c=vec3(.0033,.0027,.0024)*(1.+3.*Lc); r.e=vec3(0); r.ch=1.; }
  float cv=max(uCov.x,r.ch); o=vec4(out3(r)*cv,cv+(1.-cv)*(1.-pow(min(1.,uCov.y+dot(Lc,vec3(.35))),.4545))); }`;
// 落ちるかけら。自分の場所の絵をそのまま持って落ちる
const MOVE = `
uniform float uT,uMidS; uniform vec2 uR; uniform vec2 uBed;
mat2 rot(float a){ float s=sin(a),c=cos(a); return mat2(c,s,-s,c); }
`;
const VP = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3;
${MOVE}
out vec2 vp; flat out vec4 vi; out float vz;
void main(){ float t=uT-i1.x; if(t<=0.){ gl_Position=vec4(9.,9.,9.,1.); return; }
  vec2 p=mix(i0.xy,i0.zw,q),c=(i0.xy+i0.zw)*.5; float kind=i1.y,life=i1.w,z=1.,al=1.; vec2 o=p-c;
  if(kind<.5){ float tr=i3.w,u=min(t,tr),vt=i2.y,ta=vt/1900.,y=vt*(u-ta*(1.-exp(-u/ta))),x=i2.x*u+i3.x*sin(u*i3.y+i3.z)*(1.-exp(-u*2.2))-i3.x*sin(i3.z)*(1.-exp(-u*2.2));
    float th=i2.w*(u-(1.-exp(-2.6*u))/2.6),ax=i1.z*6.283; z=cos(th); vec2 d=vec2(cos(ax),sin(ax)); o+=d*dot(o,d)*(abs(z)*.94+.06-1.); o=rot(i2.z*u)*o; c+=vec2(x,y); al=t>=life?0.:1.; if(t>tr) z=1.; }
  else if(kind<1.5){ float th=i2.x,sd=i2.z,u=min(t,th),fi=-sd*i2.w*(1.-cos(u/th*1.5708)); vec2 pv=vec2(sd<0.?i0.x:i0.z,c.y); c=pv+rot(fi)*(c-pv); o=rot(fi)*o; float w=t-th; if(w>0.){ c.y+=130.*w+${(G0 / 2).toFixed(1)}*w*w; o=rot(-sd*2.1*w)*o; c.x+=-sd*26.*w; } al=t<life?1.:0.; }
  else if(kind<2.5){ float w=min(t,life); c.y+=${(G0 / 2).toFixed(1)}*w*w; c.x+=i2.x*pow(w/life,1.35); o=rot(i2.z*w)*o; al=t<life?1.:0.; }
  else { float w=min(t,life),y=i2.y*pow(w/life,2.),b=max(t-life,0.); c.y+=y-6.*sin(min(b*16.,3.1416))*exp(-b*7.); c.x+=i2.x*w/life; o=rot(i2.z*(w/life)*(1.+.35*exp(-b*9.)*sin(b*30.)))*o; }
  if(al<.5){ gl_Position=vec4(9.,9.,9.,1.); return; }
  c+=o; vp=p; vz=z; vi=vec4(kind<.5||kind>2.5?i3.w:0.,i2.w,t,kind); gl_Position=vec4(c.x/uR.x*2.-1.,1.-c.y/uR.y*2.,0.,1.); }`;
const FP = LIB + PAPER + `
in vec2 vp; flat in vec4 vi; in float vz; uniform sampler2D uT0,uM0,uC0; uniform vec4 uTr,uMr; uniform vec2 uGs; uniform float uMidS,uExS,uAl; flat in float vid; flat in vec4 vb; out vec4 o;
void main(){ vec2 sp=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS; vec3 Lc; vec2 Ld; lights(sp,Lc,Ld); float sh=.45+.75*abs(vz);
  Pap r=paper(uT0,uM0,uC0,vp,NZ(vp),uTr,uMr,uGs,uMidS,vid,uExS*sh,Lc*sh,Ld); float a=r.a; if(uAl>.5){ float t=texture(uT0,vp*uTr.xy+uTr.zw).a; a*=smoothstep(.35,.6,t); } if(a<.02) discard;
  if(vi.w<.5&&vi.x>90.){ float q=length((vp-vb.xy)/vb.zw)*1.5+(texture(uN,vp/83.).r-.5)*.8+(texture(uN,vp/29.).g-.5)*.25,k=1.35-smoothstep(.15,1.35,vi.z)*1.45-q; a*=smoothstep(0.,.05,k); r.e+=ramp(.42+.3*smoothstep(.08,0.,k))*smoothstep(.13,0.,k)*smoothstep(.12,.4,vi.z); if(vz<0.) r.c*=.6; }
  o=vec4(out3(r)*a,a); }`;
// 枠（下のメニューと右上の印）。すき通った所のある絵なので、上に重ねる
const FR = LIB + PAPER + `
uniform sampler2D uT0,uM0,uC0; uniform vec4 uTr,uMr; uniform vec2 uGs; uniform float uMidS,uExS; uniform vec2 uOf; uniform float uCv; out vec4 o;
void main(){ vec2 p=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS-uOf; vec4 t=texture(uT0,p*uTr.xy+uTr.zw); if(t.a<.004) discard; vec3 Lc; vec2 Ld; lights(p,Lc,Ld);
  Pap r=paper(uT0,uM0,uC0,p,NZ(p),uTr,uMr,uGs,uMidS,-1.,uExS,Lc*.8,Ld); if(r.a<.5) discard; float a=t.a; a*=mix(uCv,1.,smoothstep(.9,1.,a)); o=vec4(out3(r)*a,a); }`;
// メニューの選択の印が、すべって動く
const FH = `#version 300 es
precision highp float; uniform sampler2D uA,uB; uniform vec4 uP; uniform vec4 uG; uniform vec2 uR; uniform vec3 uBg; out vec4 o; // uP: 前の中心x, 次の中心x, いまの中心x, 幅
float box(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){ vec2 u=gl_FragCoord.xy/uR; float x=u.x*uG.z+uG.x; vec4 a=texture(uA,u),b=texture(uB,u); float w=uP.w; bool ia=abs(x-uP.x)<abs(x-uP.y); vec4 un=ia?b:a,se=ia?a:b; float c=ia?uP.x:uP.y,k=1.-smoothstep(0.,w,abs(uP.z-c)); o=mix(un,se,abs(x-c)<w*.75?k:0.); float f=smoothstep(.45,.62,o.a); o+=vec4(uBg,1.)*(1.-o.a)*f; }`;
// 灰の山
const FB = LIB + PAPER + `
uniform float uA,uExS,uHot; out vec4 o;
void main(){ vec2 p=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS; vec4 n1=texture(uN,p/97.),n2=texture(uN,p.yx/43.+.2),n3=texture(uN,p/21.+.5); float top=uR.y-bed(p.x,uA,uR.x)+(n2.r-.5)*9.+(n3.r-.5)*4.,d=p.y-top; if(d<-1.) discard; vec3 Lc; vec2 Ld; lights(p,Lc,Ld);
  float h=n1.r*.5+n2.r*.35+n3.r*.2; vec2 g=vec2(dFdx(h),-dFdy(h))*uS*14.; vec3 n=normalize(vec3(-g,1.)); float a0=.35+.9*clamp(dot(n,normalize(vec3(-.4,-.8,.5))),0.,1.),nl=max(dot(n,normalize(vec3(Ld*1.4,.7))),0.);
  vec3 al=mix(vec3(.05,.046,.043),vec3(.30,.285,.265),smoothstep(.35,.8,n2.g*.6+n1.g*.5)); al*=mix(1.,.35,smoothstep(0.,uA*.9,d)); vec3 c=al*(max(uExS,.075)*a0+Lc*nl*1.2); float e=smoothstep(.70,.98,n1.g*.5+n2.a*.5+.12*uHot)*uHot*(.6+.4*sin(uF*1.9+n1.a*30.)); vec3 s=srgb(c)+ramp(.10+.35*e)*e*1.1; float a=smoothstep(-1.,1.5,d); o=vec4(min(s,1.)*a,a); }`;
// 明かり：炎をぼかしたもの。近い・中くらい・遠い、の3段
const FL = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D uA; uniform vec4 uD; uniform vec2 uR; out vec4 o; // uD: 向き, 1回目か, 縦横比
void main(){ vec2 u=gl_FragCoord.xy/uR; if(uD.z>.5) u.y=1.-u.y; vec3 s=vec3(0); float t=0.; for(int i=-6;i<=6;i++){ float x=float(i),w=exp(-x*x/11.); vec2 d=uD.xy*x; if(uD.z>.5) s+=w*vec3(textureLod(uA,u+d*.011,3.).g,textureLod(uA,u+d*.036,5.).g,textureLod(uA,u+d*.095,6.).g); else s+=w*vec3(texture(uA,u+d*.011).r,texture(uA,u+d*.036).g,texture(uA,u+d*.095).b); t+=w; } o=vec4(s/t,1.); }`;
// 炎と煙の色。炎の札（burn-fire.js）を足し合わせたものから作る
const FF = LIB + FireCards.COMPOSITE + `
uniform sampler2D uFl,uNv,uL,uM0; uniform vec4 uMr; uniform float uMidS; uniform vec4 uNr; uniform float uNa,uPg; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/(uR*uS),p=vec2(uv.x,1.-uv.y)*uR; vec4 f=texture(uFl,uv); vec3 l=max(texture(uL,p/uR).rgb,0.),gw=ramp(.44)*(l.r*.10+l.g*.10+l.b*.07); if(f.r+f.b<.003){ if(gw.r+gw.b<.006) discard; o=vec4(gw,0.); return; } vec2 q=p*uNr.xy+uNr.zw;
  float mk=uNa*(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.?smoothstep(.7,1.,texture(uNv,q).a):0.),b=f.r*(1.-.9*mk),k=(b+f.b)/max(f.r+f.b,1e-4); f=vec4(b,f.g*k,f.b,0.);
  float pg=mix(uPg,.05,smoothstep(-.30,.30,uT-uMidS-textureLod(uM0,p*uMr.xy+uMr.zw,1.).r)); o=fire(f,textureLod(uFl,uv,5.),uPal,pg); o.rgb+=gw*(1.-o.a); }`; // uPg: うしろの紙の明るさ。白い紙の前では、薄い炎が桃色に見えないように、橙へ寄せる
// 細い煙。1枚の薄い帯が、昇りながらねじれて折り重なる
const FM = LIB + `
uniform vec4 uM,uM2; out vec4 o; // uM: x,y,長さ,濃さ  uM2: 種,時計,伸びた割合
float sn(float a,float s){ return sin(a+s)+.55*sin(a*1.83+s*2.7+1.3)+.3*sin(a*3.1+s*5.1+.4); }
void main(){ vec2 p=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS; float h=(uM.y-p.y)/uM.z; if(h<0.||h>1.) discard; float s=uM2.x,t=uM2.y,A=pow(h,1.45);
  float c=uM.x+A*17.*sn(h*4.6-t*1.05,s)+A*14.*sin(t*.23+s*3.),R=.9+27.*A,th=2.1*sn(h*2.9-t*.80,s+7.),ph=2.6*sn(h*4.1-t*1.1,s+3.),sg=.62+2.1*A,d=0.,bn=smoothstep(.08,.5,h);
  for(int i=0;i<16;i++){ float q=(float(i)+.5)/8.-1.,x=c+R*(q*.8*cos(th)+.44*sin(2.4*q+ph)*bn),e=(p.x-x)/sg; d+=exp(-e*e); }
  d*=.0625*mix(1.,2.1,bn); float a=uM.w*.62*pow(d,.86)*smoothstep(0.,.035,h)*pow(1.-h,1.25)*(1.-smoothstep(uM2.z-.22,uM2.z,h)); if(a<.003) discard; vec3 l=max(texture(uL2,p/uR).rgb,0.);
  o=vec4((vec3(.56,.575,.60)+ramp(.34)*exp(-h*22.)*.8+ramp(.5)*(l.g*.5+l.b*.4)*.6)*a,a); }`.replace('uniform vec4 uM,', 'uniform sampler2D uL2; uniform vec4 uM,');
// 火の粉と、黒いかけら
const VS = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; uniform vec2 uR; uniform float uT,uS; out vec2 u; flat out vec4 w;
void main(){ float t=uT-i0.z,a=t/i0.w; if(a<0.||a>=1.){ gl_Position=vec4(9.,9.,9.,1.); return; } float k=i1.z,g=i1.w,e=exp(-k*t),f=(1.-e)/k; vec2 v=i1.xy*e; v.y+=g/k*(1.-e); vec2 c=i0.xy+i1.xy*f; c.y+=g/k*(t-f); float am=i2.y*(1.-exp(-t*1.6)),om=2.2+i2.z*3.; c.x+=am*sin(t*om+i2.z*40.)-am*sin(i2.z*40.); v.x+=am*om*cos(t*om+i2.z*40.);
  float sz=i2.x,ch=step(1.5,i2.w); vec2 d=length(v)>1.?normalize(v):vec2(0,-1); float L=ch>.5?sz:sz*.5+length(v)*.011; if(ch>.5){ float r=t*(3.+i2.z*6.)+i2.z*9.; d=vec2(cos(r),sin(r)); } vec2 n=vec2(-d.y,d.x),o=q*2.-1.; float wd=ch>.5?sz*(.25+.75*abs(cos(t*5.*(.5+i2.z)))):sz*.5; c+=d*o.x*(L+(ch>.5?0.:sz*1.2))+n*o.y*(wd+(ch>.5?0.:sz*1.2)); u=o; w=vec4(a,i2.w,i2.z,(sz*.5)/(sz*.5+sz*1.2)); gl_Position=vec4(c.x/uR.x*2.-1.,1.-c.y/uR.y*2.,0.,1.); }`;
const FQ = LIB + `
in vec2 u; flat in vec4 w; uniform float uExS; out vec4 o;
void main(){ if(w.y>1.5){ float n=texture(uN,u*.21+w.z*7.).r,r=length(u)*(.75+.9*n); if(r>1.) discard; float g=smoothstep(.62,1.,r)*(1.-smoothstep(.15,.7,w.x)); vec3 c=mix(vec3(.05,.046,.043),vec3(.20),w.z*.5)*(uExS+.15); float a=smoothstep(1.,.92,r)*(1.-smoothstep(.75,1.,w.x)); o=vec4(min(srgb(c)+ramp(.5)*g*1.2,1.)*a,a); return; }
  float r=length(u),fl=.75+.25*sin(uF*23.+w.z*90.),h=w.y*(1.-.75*w.x)*fl,env=smoothstep(0.,.04,w.x)*(1.-smoothstep(.65,1.,w.x)); float k=smoothstep(w.w*1.25,w.w*.55,r),g=pow(max(0.,1.-r),2.5)*.30; float a=clamp(k+g,0.,1.)*env; if(a<.004) discard; vec3 c=ramp(.30+.68*h*k); o=vec4(c*a,a*mix(.55,1.,k)); }`;
// ひとつだけ大事な光の粒と、さいごの「巻き戻す」の輪
const FE = LIB + `
uniform vec4 uE; uniform vec4 uQ; uniform float uDim; out vec4 o; // uE: x,y,大きさ,強さ  uQ: 輪の中心x,y,半径,描けた割合
void main(){ vec2 p=vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS; vec3 c=vec3(0); float a=0.; vec4 n=texture(uN,p/61.),n2=texture(uN,p/23.+vec2(0.,uF*.05));
  if(uE.w>0.){ float r=length(p-uE.xy)/uE.z; if(r<14.){ float k=smoothstep(1.15,.55,r),g=exp(-r*.85)*.55*max(0.,1.-r/14.); c+=(ramp(.80)*k+ramp(.42)*g)*uE.w; a=max(a,k*uE.w); } }
  if(uQ.w>0.){ vec2 q=p-uQ.xy; float R=uQ.z,r=length(q),an=atan(q.x,-q.y+1e-4)-.62; an=fract(-an/6.2832); float e=uQ.w*.86,on=smoothstep(e+.004,e-.004,an)*smoothstep(-.001,.006,an); float w=1.9+.7*(n.r-.5),d=abs(r-R+(n2.r-.5)*1.1),hd=exp(-pow(max(0.,e-an)*R*6.28/16.,1.));
    float bt=.80+.20*sin(uF*1.1+an*9.)+.25*(n2.g-.5),l=smoothstep(w,w-1.,d)*on; c+=mix(ramp(.40)*.95,ramp(.78),clamp(hd*(1.-smoothstep(.97,1.,uQ.w))+.30*n2.b,0.,1.))*l*bt; c+=ramp(.34)*exp(-d/7.)*.26*on*bt; a=max(a,l);
    float ea=-(.86*6.2832)+.62; vec2 tip=vec2(sin(ea),-cos(ea))*R,tg=-vec2(cos(ea),sin(ea)); vec2 z=q-tip; z=vec2(dot(z,tg),dot(z,vec2(-tg.y,tg.x))); float ar=smoothstep(.90,1.,uQ.w),t1=abs(z.y)+z.x*.95; float h=max(abs(t1-7.5*ar)-1.7,-z.x-7.5); float hh=smoothstep(.7,-.5,h)*ar*step(z.x,9.); c+=ramp(.46)*hh*bt*.95; c+=ramp(.34)*exp(-max(h,0.)/6.)*.18*ar*step(-22.,z.x)*bt; a=max(a,hh); }
  o=vec4(min(c,1.),clamp(a,0.,1.)); }`;

// 粗く描いた絵を、画面の大きさへ引き伸ばす。ぼけたぶんだけ、輪郭を少し立てる（まわりの明るさの範囲は越えないので、ふちが光らない）
const FU = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uA; uniform vec4 uK; uniform vec2 uX; out vec4 o; // uK: 使っている割合x,y と 1/絵の大きさ  uX: 画面の大きさ
void main(){ vec2 p=clamp(gl_FragCoord.xy/uX*uK.xy,uK.zw*.5,uK.xy-uK.zw*.5),d=uK.zw; vec4 c=texture(uA,p),a=texture(uA,p+vec2(d.x,0)),b=texture(uA,p-vec2(d.x,0)),e=texture(uA,p+vec2(0,d.y)),f=texture(uA,p-vec2(0,d.y));
  vec4 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f))); o=clamp(c+(c-(a+b+e+f)*.25)*.9,lo,hi); }`;

/* ---------- 描く ---------- */
// 描く道具の準備。重い準備（プログラムの用意）は1回だけで、何度でも使い回す。用意は裏で進むので、画面は止まらない
async function engine(cv, keep, dir = '') {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!keep }); if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null; const par = gl.getExtension('KHR_parallel_shader_compile');
  let own = null; const mark = (k, x) => { if (own) own.push([k, x]); return x; };
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, all = [];
  const prog = (v, f) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f), P = { p, U: {}, a, b, s: [v, f] }; gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); all.push(P); return P; };
  const check = P => { const { p, a, b, s } = P; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const l = [a, b].map((x, i) => { const g = gl.getShaderInfoLog(x) || ''; return g && g + '\n' + s[i].split('\n').map((q, n) => (n + 1) + ' ' + q.slice(0, 160)).filter((q, n) => new RegExp('0:' + (n + 1) + ':').test(g)).join('\n'); }).join('\n'); throw Error('shader: ' + (l || gl.getProgramInfoLog(p))); } const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); P.U[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); } gl.deleteShader(a); gl.deleteShader(b); };
  const C = gl.CLAMP_TO_EDGE, tex = (w, h, i, f, t, d, fl, wr = C) => { const x = mark('Texture', gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl === gl.NEAREST ? fl : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); return x; };
  const pic = (im, pre) => { const x = mark('Texture', gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, C], [gl.TEXTURE_WRAP_T, C]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return x; };
  const fbo = t => { const f = mark('Framebuffer', gl.createFramebuffer()); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
  const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('burn-fire.js: ' + a); return s.replace(a, () => b); }; // 炎の札に「途中の姿から始める」を足す（3つめの数字の偶数の分が、始まりの割合）
  const VP2 = VP.replace('out vec2 vp;', 'flat out float vid; flat out vec4 vb; out vec2 vp;').replace('c+=o; vp=p;', 'c+=o; vp=p; vid=i0b; vb=vec4((i0.xy+i0.zw)*.5,(i0.zw-i0.xy)*.5);').replace('layout(location=4) in vec4 i3;', 'layout(location=4) in vec4 i3; layout(location=5) in float i0b;');
  const pN = prog(V0, FN), pS = prog(V0, FS), pP = prog(VP2, FP), pR = prog(V0, FR), pH = prog(V0, FH), pB = prog(V0, FB), pC = prog(swap(swap(FireCards.VERT.replace('\n', '\n#define PIECES 12\n'), 'u <= 0. ||', 'u <= floor(aMore.z * .5) * .01 ||'), 'aMore.z > .5', 'mod(aMore.z, 2.) > .5'), FireCards.FRAG), pM = prog(V0, FM), pL = prog(V0, FL), pF = prog(V0, FF), pQ = prog(VS, FQ), pE = prog(V0, FE), pU = prog(V0, FU);
  const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const vaT = gl.createVertexArray(); gl.bindVertexArray(vaT); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const full = () => { gl.bindVertexArray(vaT); gl.drawArrays(gl.TRIANGLES, 0, 3); }, qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  // 四角をたくさん描く。d: 1つぶんの数字の数, L: 各入り口の大きさ
  const inst = (data, d, L) => { const va = mark('VertexArray', gl.createVertexArray()), b = mark('Buffer', gl.createBuffer()); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const at = o => { let c = 0; L.forEach((n, i) => { gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, d * 4, (o * d + c) * 4); c += n; }); }; L.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribDivisor(i + 1, 1); }); at(0); return (a, n) => { if (n <= 0) return; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); at(a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }; };
  const tN = tex(512, 512, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT), fN = fbo(tN); let done = false;
  // 用意ができたか。できていれば、使えるように仕上げる
  const ready = wait => { if (done) return true; if (!wait && par && all.some(P => !gl.getProgramParameter(P.p, par.COMPLETION_STATUS_KHR))) return false; all.forEach(check); gl.bindFramebuffer(gl.FRAMEBUFFER, fN); gl.viewport(0, 0, 512, 512); gl.useProgram(pN.p); gl.uniform2f(pN.U.uR, 512, 512); full(); gl.bindTexture(gl.TEXTURE_2D, tN); gl.generateMipmap(gl.TEXTURE_2D); return done = true; };

/* 1回ぶんの材料をのせる。O: { plan, px, pal, imgs:[画面の絵], menu:[選んだ画面ごとのメニューの絵], icons:右上の印の絵 } */
const load = O => {
  ready(true); own = []; let { plan, px } = O; const { S, maps, K } = plan, { W, H, nav } = S, dark = S.dark, base = px; let rw = Math.round(W * px), rh = Math.round(H * px), tO = null, fO = null; const cw = rw, ch = rh; if (cv.width !== cw) cv.width = cw; if (cv.height !== ch) cv.height = ch; // 表示の大きさは、はじめに1回だけ決める（いちど見せた後に変えると、絵が消えるブラウザがある）
  const fs = O.fs || 1.25, fw = Math.round(W * fs), fh = Math.round(H * fs), tF = tex(fw, fh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR_MIPMAP_LINEAR), fF = fbo(tF), lw = 80, lh = Math.round(80 * H / W), tL = [0, 1].map(() => tex(lw, lh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR)), fL = tL.map(fbo);

  /* 紙1枚ぶんの材料。rect: その絵が画面のどこか */
  const sheet = (m, tx, rect) => {
    const G = m.G, { A, Z } = m.tex || pack(m), ox = G.x || 0, oy = G.y || 0;
    return { tx, mp: tex(G.w, G.h, gl.RGBA16F, gl.RGBA, gl.FLOAT, A, gl.LINEAR), ce: tex(G.w, G.h, gl.RGBA16F, gl.RGBA, gl.FLOAT, Z, gl.NEAREST), mid: m.mid, gs: [G.w, G.h], mr: [1 / (G.g * G.w), 1 / (G.g * G.h), .5 / G.w - ox / (G.g * G.w), .5 / G.h - oy / (G.g * G.h)], tr: [1 / rect[2], 1 / rect[3], -rect[0] / rect[2], -rect[1] / rect[3]], end: Math.max(...m.C.filter(c => c.n).map(c => c.D)), t0: m.t0 };
  };
  const sheets = maps.map((m, k) => sheet(m, pic(O.imgs[k]), [0, 0, W, H]));
  const bedA = pchip([[S.win[1] ? 13.5 : 24, 0], [S.win[1] ? 15 : 25, 7], [18.2, 16], [22.3, 36], [25.7, 60], [28.4, 88], [30, 112]].filter((q, i, a) => !i || q[0] > a[i - 1][0])), bedY = (x, A) => H - A * (.70 + .16 * Math.sin(x / W * 6.1 + .7) + .09 * Math.sin(x / W * 14.3 + 2.1) + .05 * Math.sin(x / W * 31 + 4));
  /* 落ちるかけら。i0: 元の四角 | i1: 時刻,種類,向き,寿命 | i2 | i3 | 番号 */
  const r = rng(S.seed * 5 + 3), shards = maps.map((m, k) => {
    const A = []; m.C.forEach((c, id) => {
      if (!c.n || !c.a) return; const g = m.G.g, a = [c.a[0] - 7, c.a[1] - 7, c.a[2] + g + 7, c.a[3] + g + 7], D = c.D;
      if (c.p) { const p = c.p; A.push(p.kind === 1 ? [...a, D, 1, 0, p.th + p.f + .10, p.th, 0, p.side, p.amax, 0, 0, 0, 0, id] : [...a, D, 2, 0, p.f, p.x1 - p.x - p.w / 2, 0, p.spin, 0, 0, 0, 0, 0, id]); return; }
      const vt = 520 + 520 * r() + (k ? 120 : 0), ta = vt / 1900, rest = r() < (k === K - 1 ? .20 : .30); let tr = 99, vx = (r() - .5) * 70; if (rest) { const x = c.x + vx * .8, y1 = bedY(x, bedA(Math.min(30, D + 1.2))) + 5 + r() * 26; for (let u = 0; u < 4; u += .01) if (c.y + vt * (u - ta * (1 - Math.exp(-u / ta))) >= y1) { tr = u; break; } }
      A.push([...a, D, 0, r(), rest ? 99 : 1.35, vx, vt, (r() - .5) * (rest ? 1.6 : 3.2), (r() < .5 ? -1 : 1) * (rest ? 3.14159 * Math.round(1 + r()) / Math.max(.2, tr - (1 - Math.exp(-2.6 * tr)) / 2.6) : 2.5 + r() * 5.5), 6 + r() * 16, 2 + r() * 3, r() * 6.28, tr, id]);
    }); A.sort((x, y) => x[4] - y[4]); return { draw: inst(new Float32Array(A.flat()), 17, [4, 4, 4, 4, 1]), t: A.map(q => q[4]), n: A.length };
  });
  /* 枠 */
  const last = plan.tiles, end = S.win[K - 1][1], pad = 26, nr = [Math.max(0, nav.x - pad), Math.max(0, nav.y - pad), 0, 0]; nr[2] = Math.min(W, nav.x + nav.w + pad) - nr[0]; nr[3] = Math.min(H, nav.y + nav.h + pad) - nr[1]; if (O.menuAt) { const m = O.menuAt; nr.splice(0, 4, m.x, m.y, m.w, m.h); } // 写した絵の置き場所に、ぴったり合わせる
  const frame = (rect, g, P, D) => { const w = Math.ceil(rect[2] / g) + 1, h = Math.ceil(rect[3] / g) + 1, N = w * h, m = { G: { w, h, g, x: rect[0], y: rect[1] }, P: new Float32Array(N), E: null, S: new Float32Array(N), id: new Int16Array(N), C: [], mid: 25, t0: 0 }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = y * w + x, X = rect[0] + x * g, Y = rect[1] + y * g; m.P[n] = P(X, Y); m.id[n] = D(X, Y); } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m.S[y * w + x] = cl(Math.hypot(m.P[y * w + Math.min(w - 1, x + 1)] - m.P[y * w + Math.max(0, x - 1)], m.P[Math.min(h - 1, y + 1) * w + x] - m.P[Math.max(0, y - 1) * w + x]) / (2 * g), 1 / 520, 1 / 9); m.E = m.P; return m; };
  const spreadT = d => { let a = 0, b = 60; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; 25 * (1 - Math.exp(-c / .8)) + 1.6 * c < d ? a = c : b = c; } return a; }; const inv = []; for (let i = 0; i < 260; i++) inv.push(spreadT(i));
  const lx = nav.slots[K - 1].x, bd = nav.badge, slotOf = X => { let b = 0; nav.slots.forEach((s, i) => { if (Math.abs(s.x + (vn(X / 3, 4) - .5) * 5 - X) < Math.abs(nav.slots[b].x - X)) b = i; }); return b; };
  const mN = frame(nr, 2, (X, Y) => { let t = end + .06 + Math.abs(X - lx) / 330 + fbmT(X, Y) * .3; for (let k = 1; k < K; k++) { const c = S.win[k][0], dx = (X - nav.slots[k].x), dy = Y - nav.y - nav.h * .5; let d = Math.hypot(dx, dy * .95); if (k === 1 && bd) d = Math.min(d + 3, Math.hypot(X - bd.x - bd.w / 2, Y - bd.y - bd.h / 2)); t = Math.min(t, c + inv[Math.min(259, Math.round(d * (.75 + .5 * fbmT(X, Y))))]); } return t; }, X => slotOf(X)); function fbmT(X, Y) { return vn(X / 17, Y / 17) * .7 + vn(X / 7, Y / 7) * .3; }
  mN.C = nav.slots.map((s, i) => { const q = last.find(t => t.i === i), dy = nav.top ? H - 62 - r() * 22 - nav.y : 20 + 10 * r(), f = nav.top ? Math.min(Math.sqrt(2 * dy / G0), q.t - end - .02) : .17; return { dy, D: q.t - f, r: .5, n: 1, a: [i ? (s.x + nav.slots[i - 1].x) / 2 - 6 : nr[0], nr[1], i < K - 1 ? (s.x + nav.slots[i + 1].x) / 2 + 6 : nr[0] + nr[2], nr[1] + nr[3]], f }; });
  const ir = [W, 0, 0, 0]; if (S.icons.length) { ir[0] = Math.min(...S.icons.map(i => i.x)) - 12; ir[1] = Math.max(0, Math.min(...S.icons.map(i => i.y)) - 14); ir[2] = Math.min(W, Math.max(...S.icons.map(i => i.x + i.w)) + 12) - ir[0]; ir[3] = Math.max(...S.icons.map(i => i.y + i.h)) + 12 - ir[1]; }
  const mI = S.icons.length ? frame(ir, 2, (X, Y) => end + .02 + (1 - (X - ir[0]) / ir[2]) * .28 + fbmT(X, Y) * .22, X => { let b = 0; S.icons.forEach((s, i) => { if (Math.abs(s.x + s.w / 2 - X) < Math.abs(S.icons[b].x + S.icons[b].w / 2 - X)) b = i; }); return b; }) : null; if (mI) mI.C = S.icons.map((s, i) => ({ D: end + .52 + (S.icons.length - 1 - i) * .17, r: .5, n: 1, a: [s.x - 9, s.y - 9, s.x + s.w + 9, s.y + s.h + 9] }));
  const nw = Math.round(nr[2] * px), nh = Math.round(nr[3] * px), tNv = tex(nw, nh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR), fNv = fbo(tNv), menu = O.menu.map(i => pic(i, 1)), sN = sheet(mN, tNv, nr), ia = O.iconsAt, sI = mI ? sheet(mI, pic(O.icons, 1), ia ? [ia.x, ia.y, ia.w, ia.h] : [0, 0, W, H]) : null; sN.fr = 1; if (sI) sI.fr = 1;
  const shN = inst(new Float32Array(mN.C.flatMap((c, i) => [c.a[0], c.a[1], c.a[2], c.a[3], c.D, 3, 0, c.f, (i - (K - 1) / 2) * 1.5, c.dy, (r() < .5 ? -1 : 1) * (.09 + .17 * r()), 0, 0, 0, 0, 99, i])), 17, [4, 4, 4, 4, 1]);
  const shI = mI ? inst(new Float32Array(mI.C.flatMap((c, i) => { const y1 = H - 62 - r() * 22; return [c.a[0], c.a[1], c.a[2], c.a[3], c.D, 3, 0, Math.sqrt(2 * (y1 - c.a[1]) / G0), (r() - .5) * 30, y1 - c.a[1], (r() - .5) * 3, 0, 0, 0, 0, 99, i]; })), 17, [4, 4, 4, 4, 1]) : null;
  const F = plan.F, SQ = ['lick', 'lick', 'lick', 'lick', 'burst', 'burst', 'wall', 'wall', 'smoke', 'smoke'].map((n, i) => { const q = fire.seq(n + [1, 2, 3, 4, 1, 2, 1, 2, 1, 2][i]); return q < 0 ? fire.seq(n + 1) : q; }), fd = new Float32Array(F.cards.d); for (let i = 5; i < fd.length; i += 12) fd[i] = SQ[fd[i]]; const fc = fire.cards(fd, 12), dQ = inst(F.sparks.d, 12, [4, 4, 4]), bs = (a, v) => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < v ? l = m + 1 : h = m; } return l; };
  const bind = (u, t, l, i) => { if (!l) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i); };
  let clock = 0; const use = (P, T) => { gl.useProgram(P.p); const U = P.U; gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uS, px); gl.uniform1f(U.uT, T); gl.uniform1f(U.uF, clock); gl.uniform1i(U.uPal, O.pal); if (U.uBg) gl.uniform3f(U.uBg, ...S.bg.map(v => v / 255)); if (U.uDk) gl.uniform1f(U.uDk, dark); bind(0, tN, U.uN, 0); bind(0, tL[1], U.uL, 10); return U; };
  const one = (U, s, ex) => { bind(0, s.tx, U.uT0, 1); bind(0, s.mp, U.uM0, 2); bind(0, s.ce, U.uC0, 3); gl.uniform4f(U.uTr, ...s.tr); gl.uniform4f(U.uMr, ...s.mr); gl.uniform2f(U.uGs, ...s.gs); gl.uniform1f(U.uMidS, s.mid); gl.uniform1f(U.uExS, ex); gl.uniform1f(U.uAl, s.fr ? 1 : 0); gl.uniform1f(U.uGate, s.fr ? S.win[1]?.[0] ?? end : 0); };
  // 明るさ：火が大きくなるほど、カメラの目が慣れて、まわりが暗く写る
  const ex = pchip(dark ? [[.25, 1], [3, .95], [9, .80], [13, .62], [30, .5]] : [[.25, 1], [.46, .46], [.8, .44], [1.5, .72], [2.1, .78], [3, .74], [9, .37], [13, .160], [30, .13]]); // 燃え上がった瞬間は、まぶしさで、まわりがすっと暗く沈む
  // 映像のいちばん上のふちの色（iPhone の時計や電池の帯を、これに合わせて焦がす）
  const coal = pchip(dark ? [[0, 24], [7, 22], [13, 18], [30, 11]] : [[0, 48], [7, 46], [13, 24], [30, 11]]), tint = T => { const e = ex(T), a = T - plan.top, f = Math.pow(ss(-1, .62, a), 1.25), w = Math.exp(-(((a - .1) / .45) ** 2)); return S.bg.map((v, i) => { const l = Math.pow((v / 255 + .055) / 1.055, 2.4) * e, p = (1.055 * Math.pow(l, .41667) - .055) * 255; return Math.round(Math.max(0, mix(p, coal(T) * [1, .97, .95][i], f) * (1 - w * [0, .08, .20][i]))); }); };
  const add = (T, L) => { let o = 0; for (const [t, a] of L) { const u = T - t; if (u > 0 && u < .7) o += a * Math.exp(-u * 8) * Math.sin(u * 38); } return o; };
  const pose = (p, T) => { const t = T - p.t; if (t <= 0) return [0, 0, 0, 1]; if (p.kind === 1) { const u = Math.min(t, p.th), a = -p.side * p.amax * (1 - Math.cos(u / p.th * Math.PI / 2)), pvx = p.side < 0 ? p.x - 4 : p.x + p.w + 10, cx = p.x + p.w / 2, w = Math.max(0, t - p.th), b = a - p.side * 2.1 * w; return [pvx + Math.cos(a) * (cx - pvx) - cx - p.side * 26 * w, Math.sin(a) * (cx - pvx) + 130 * w + G0 / 2 * w * w, Math.sin(b), Math.cos(b)]; } const w = Math.min(t, p.f), b = p.spin * w; return [(p.x1 - p.x - p.w / 2) * Math.pow(w / p.f, 1.35), G0 / 2 * w * w, Math.sin(b), Math.cos(b)]; };
  const hero = S.win[1] ? (() => { const tx = bd ? bd.x + bd.w / 2 : nav.slots[1].x, ty = bd ? bd.y + bd.h / 2 : nav.y + 16, a = W * .62, b = H * .50, tp = b - H * .17, t0 = 12.28, t1 = 13.4; return T => { if (T < t0 || T > t1) return null; const u = (T - t0) / (t1 - t0), up = ss(0, .42, u), q = cl((u - .60) / .40); return [mix(a, a - 22, up) + (tx - a + 22) * q + Math.sin(T * 5) * 5 * (1 - q), mix(b, tp, 1 - (1 - up) * (1 - up)) + (ty - tp) * q * q, 2.3 + .5 * Math.sin(T * 31), Math.min(1, u * 9)]; }; })() : () => null;
  const last1 = T => { if (T < 30) return null; const { x, y, r: R } = S.ring, a = [W * .64, bedY(W * .64, 112) + 3], b = [x + Math.sin(.62) * R, y - Math.cos(.62) * R], u = ss(31.5, 32.05, T), an = .62 - ss(32, 32.85, T) * .86 * 6.2832, out = ss(32.8, 33, T); const w = 1.6 + .25 * Math.sin(clock * 3.1); return T < 32 ? [mix(a[0], b[0], u) + Math.sin(u * 3.1416) * 26, mix(a[1], b[1], u * u * (1.6 - .6 * u)), mix(w, 2.3, u), mix(.55, 1, u) * ss(30, 30.02, T)] : [x + Math.sin(an) * R, y - Math.cos(an) * R, 2.3 * (1 - out * .5), 1 - out]; };
  let shot = -1;
  const mine = own; own = null;
  return {
    gl, plan, F, sheets, base, O, tint, get px() { return px; },
    // 細かさを変える（重い端末では下げる）。別の絵に粗く描いてから、画面の大きさに引き伸ばす
    scale(v) { px = Math.min(base, v); rw = Math.min(cw, Math.round(W * px)); rh = Math.min(ch, Math.round(H * px)); if (px < base && !fO) { own = mine; tO = tex(cw, ch, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); fO = fbo(tO); own = null; } },
    // 1コマにかかる時間（ミリ秒）。画面には出さずに描き、1点だけ読み取って、描き終わるのを待つ
    cost(T, v) { const was = px, b = new Uint8Array(4); this.scale(Math.min(v, base * .98)); let t = 1e9; for (let i = 0; i < 2; i++) { const a = performance.now(); this.draw(T, T, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, fO); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); t = Math.min(t, performance.now() - a); } this.scale(was); return t; },
    free() { gl.deleteVertexArray(fc.vao); gl.deleteBuffer(fc.buffer); mine.splice(0).forEach(([k, x]) => gl['delete' + k](x)); },
    // T: フィルムの時刻、now: ゆらめき用の時計、off: 画面に出さない（はかる時だけ）
    draw(T, now = T, off = 0) {
      clock = now % 1000; const e = ex(T), navE = e, bA = bedA(Math.min(T, 30));
      // 1. 炎をためる
      gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.viewport(0, 0, fw, fh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); let U;
      { const i = bs(F.cards.t, T - F.cards.max), j = bs(F.cards.t, T); if (j > i) { fire.bind(pC.p, { view: [W, H], scale: fs, T }); U = pC.U; const a = new Float32Array(48), v = new Float32Array(48); plan.pcs.forEach(p => { a.set(pose(p, T), p.no * 4); v[p.no * 4] = p.x + p.w / 2; v[p.no * 4 + 1] = p.y + p.h / 2; }); gl.uniform4fv(U.uPiece, a); gl.uniform4fv(U.uPivot, v); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); fire.draw(fc, j - i, i); gl.disable(gl.BLEND); } }
      gl.bindTexture(gl.TEXTURE_2D, tF); gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0, 0, lw, lh); gl.useProgram(pL.p); gl.uniform2f(pL.U.uR, lw, lh); for (const i of [0, 1]) { gl.bindFramebuffer(gl.FRAMEBUFFER, fL[i]); bind(0, i ? tL[0] : tF, pL.U.uA, 11); gl.uniform4f(pL.U.uD, i ? 0 : 1, i ? W / H : 0, i ? 0 : 1, 0); full(); }
      // メニューの選択の印が動く時だけ、メニューの絵を作り直す
      let k = 0; while (k < K - 1 && T >= S.win[k + 1][0]) k++; const q = k ? ss(0, .34, T - S.win[k][0]) : 1, key = k + q; if (key !== shot) { shot = key; gl.bindFramebuffer(gl.FRAMEBUFFER, fNv); gl.viewport(0, 0, nw, nh); gl.useProgram(pH.p); const u = pH.U, A = Math.max(0, k - 1); bind(0, menu[A], u.uA, 11); bind(0, menu[k], u.uB, 12); gl.uniform4f(u.uP, nav.slots[A].x, k ? nav.slots[k].x : nav.slots[0].x + 1, mix(nav.slots[A].x, nav.slots[k].x, q), nav.slots[1] ? Math.abs(nav.slots[1].x - nav.slots[0].x) : 60); gl.uniform4f(u.uG, ...nr); gl.uniform2f(u.uR, nw, nh); gl.uniform3f(u.uBg, ...S.bg.map(v => v / 255)); full(); }
      // 2. 紙
      const low = off || px < base; gl.bindFramebuffer(gl.FRAMEBUFFER, low ? fO : null); gl.viewport(0, 0, rw, rh); gl.clear(gl.COLOR_BUFFER_BIT);
      let j = 0; while (j < K - 1 && T > sheets[j].end) j++; const nn = Math.min(3, K - j), at = i => sheets[Math.min(K - 1, j + i)], near = i => j + i ? mix(.075, 1, ss(at(i).t0 - .1, at(i).t0 + .9, T)) : 1;
      U = use(pS, T); for (let i = 0; i < 3; i++) { const s = at(i); bind(0, s.tx, U['uT' + i], 1 + i * 3); bind(0, s.mp, U['uM' + i], 2 + i * 3); bind(0, s.ce, U['uC' + i], 3 + i * 3); } { const s = at(0); gl.uniform4f(U.uTr, ...s.tr); gl.uniform4f(U.uMr, ...s.mr); gl.uniform2f(U.uGs, ...s.gs); }
      gl.uniform3f(U.uMid, at(0).mid, at(1).mid, at(2).mid); gl.uniform3f(U.uEx, e * near(0), e * near(1), e * near(2)); gl.uniform1i(U.uNn, nn); const cov = O.solid ? 1 : ss(1.0, 2.6, T); gl.uniform2f(U.uCov, cov, e); full();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // 3. 灰の山と、落ちるかけら
      if (bA > .5) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, rw, Math.ceil((bA * 1.05 + 14) * px)); U = use(pB, T); gl.uniform1f(U.uA, bA); gl.uniform1f(U.uExS, e * .8); gl.uniform1f(U.uHot, T < 30 ? 1 : .55); full(); gl.disable(gl.SCISSOR_TEST); }
      for (let i = 0; i < K; i++) { const s = shards[i], n = bs(s.t, T); if (!n || !s.n || T < s.t[0]) continue; U = use(pP, T); one(U, sheets[i], e); s.draw(0, n); }
      // 4. 枠
      const oy = add(T, plan.lands); for (const [s, d, rc, m] of [[sI, shI, ir, mI], [sN, shN, nr, mN]]) { if (!s) continue; if (T < s.end) { U = use(pR, T); one(U, s, navE); gl.uniform2f(U.uOf, 0, m === mN ? oy : 0); gl.uniform1f(U.uCv, cov); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(rc[0] * px), Math.floor((H - rc[1] - rc[3] - 4) * px), Math.ceil(rc[2] * px), Math.ceil((rc[3] + 8) * px)); if (T > 1 || O.solid) full(); gl.disable(gl.SCISSOR_TEST); } if (T > end) { U = use(pP, T); one(U, s, Math.max(navE, .16)); d(0, m.C.length); } }
      // 細い煙
      for (const [x, y, a, b, len, s] of F.smoke) { if (T <= a || T >= b) continue; const w = s * ss(a, a + .9, T) * (1 - ss(b - 1, b, T)); if (w < .01) continue; U = use(pM, T); bind(0, tL[1], U.uL2, 10); gl.uniform4f(U.uM, x, y, len, w); gl.uniform4f(U.uM2, x * .37 % 6.28, b > 1e8 ? clock : T, Math.min(1.25, (T - a) * .55), 0); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor((x - 90) * px)), Math.max(0, Math.floor((H - y) * px)), Math.ceil(180 * px), Math.ceil(len * px)); full(); gl.disable(gl.SCISSOR_TEST); }
      // 5. 炎と火の粉
      if (T > .2) { U = use(pF, T); bind(0, tF, U.uFl, 11); bind(0, tNv, U.uNv, 12); gl.uniform4f(U.uNr, ...sN.tr); gl.uniform1f(U.uNa, T < end ? 1 : 0); { const s = at(0); bind(0, s.mp, U.uM0, 2); gl.uniform4f(U.uMr, ...s.mr); gl.uniform1f(U.uMidS, s.mid); } gl.uniform1f(U.uPg, dark ? .05 : 1.055 * Math.pow(e, .4167) - .055); full(); }
      { const i = bs(F.sparks.t, T - F.sparks.max), n = bs(F.sparks.t, T); if (n > i && T < 30) { U = use(pQ, T); gl.uniform1f(U.uExS, e); dQ(i, n - i); } }
      const h = hero(T) || last1(T), g = T > 32 ? ss(32, 32.85, T) : 0; if (h || g) { U = use(pE, T); gl.uniform4f(U.uE, ...(h || [0, 0, 1, 0])); gl.uniform4f(U.uQ, S.ring.x, S.ring.y, S.ring.r, g); full(); }
      gl.disable(gl.BLEND);
      if (low && !off) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.useProgram(pU.p); bind(0, tO, pU.U.uA, 13); gl.uniform4f(pU.U.uK, rw / cw, rh / ch, 1 / cw, 1 / ch); gl.uniform2f(pU.U.uX, cw, ch); full(); }
    },
    counts(T) { const a = bs(F.cards.t, T - F.cards.max), b = bs(F.cards.t, T); let n = 0, area = 0; for (let i = a; i < b; i++) { const q = i * 12, d = F.cards.d; if (T - d[q + 2] < d[q + 3]) { n++; area += d[q + 4] ** 2 * [.42, .42, .42, .42, .85, .85, .84, .84, .55, .55][d[q + 5]]; } } return { cards: n, mpx: Math.round(area * fs * fs / 1e4) / 100, sparks: bs(F.sparks.t, T) - bs(F.sparks.t, T - F.sparks.max) }; },
  };
};
  const fire = await FireCards.load(gl, dir);
  return { gl, ready, load, lost: () => gl.isContextLost() };
}
window.SFBurnScene = { engine };
})();

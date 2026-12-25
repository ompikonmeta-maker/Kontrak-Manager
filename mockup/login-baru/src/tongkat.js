/* ================= Tongkat sihir HD (WebGL2) =================
   Tongkat = benda 3D sungguhan: ukirannya dipahat dulu ke "kulit" yang dibentangkan (panjang × keliling) satu kali saat dibuka,
   lalu tiap layar disorot ulang oleh cahaya di ujungnya. Jadi bayangan di sela ukiran ikut bergerak bersama cahaya.
   Bagian: pangkal biji ek berukir silang, gagang sulur & daun, dua cincin kuningan mengapit kaca teal, pita huruf S·K·M pahatan, batang beralur spiral.
   Satuan bentuk: per seribu panjang tongkat ("mili"). */
const TongkatHD = (() => {
const DASAR = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
float sq(float x){return x*x;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
/* derau yang menyambung di sekeliling tongkat (per = jumlah sel keliling) */
float vp(vec2 p,float per){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float a=mod(i.y,per),b=mod(i.y+1.,per);return mix(mix(h1(vec2(i.x,a)),h1(vec2(i.x+1.,a)),f.x),mix(h1(vec2(i.x,b)),h1(vec2(i.x+1.,b)),f.x),f.y);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
/* jari-jari dasar di titik x (0 pangkal … 1000 ujung) */
float R0(float x){
 float r=27.*sqrt(max(0.,1.-sq((x-31.)/31.)));r=max(r,16.5*S(38.,54.,x)*step(x,74.));
 if(abs(x-66.)<6.5)r=max(r,22.*sqrt(1.-sq((x-66.)/6.8)));
 if(x>72.)r=21.+6.2*sin(PI*pow(clamp((x-72.)/224.,0.,1.),.85));
 if(x>296.)r=24.8;if(abs(x-300.)<4.2)r=24.6+2.*sqrt(1.-sq((x-300.)/4.4));if(abs(x-326.)<4.2)r=24.6+2.*sqrt(1.-sq((x-326.)/4.4));
 if(x>304.2&&x<321.8)r=23.9+2.3*sqrt(1.-sq((x-313.)/9.));
 if(x>330.)r=mix(21.8,17.6,S(330.,494.,x));if(abs(x-498.)<4.)r=17.4+2.*sqrt(1.-sq((x-498.)/4.2));
 if(x>502.)r=mix(15.6,4.4,pow((x-502.)/498.,.84));
 return r*sqrt(clamp((1000.-x)/6.,0.,1.));}
const float HMIN=-7.,HMAX=9.;`;
const VS = `#version 300 es
layout(location=0) in vec2 a;out vec2 vU;void main(){vU=a*.5+.5;gl_Position=vec4(a,0,1);}`;

/* ---------- 1. pahat: tinggi relief (16 bit), bagian yang menyala, dan terang-gelap kayu ---------- */
const FS_PAHAT = DASAR + `
in vec2 vU;out vec4 o;
float ruas(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float busur(vec2 p,vec2 c,float r,float a0,float a1){vec2 q=p-c;float a=atan(q.y,q.x);float m=(a0+a1)*.5,h=(a1-a0)*.5;float e=mod(a-m+PI,2.*PI)-PI;if(abs(e)<h)return abs(length(q)-r);vec2 e0=c+r*vec2(cos(a0),sin(a0)),e1=c+r*vec2(cos(a1),sin(a1));return min(length(p-e0),length(p-e1));}
/* huruf S, K, M: pahatan huruf V (makin ke tengah makin dalam). kotak ±1; tebal berubah seperti huruf pahat */
float hS(vec2 p){float d=busur(p,vec2(.04,.46),.46,.35,4.55);d=min(d,busur(p,vec2(-.04,-.46),.46,-2.79,1.41));d=min(d,ruas(p,vec2(.47,.62),vec2(.47,.92))+.06);d=min(d,ruas(p,vec2(-.47,-.62),vec2(-.47,-.92))+.06);return d;}
float hK(vec2 p){float d=ruas(p,vec2(-.42,-.92),vec2(-.42,.92))-.05;d=min(d,ruas(p,vec2(-.40,-.06),vec2(.46,.92)));d=min(d,ruas(p,vec2(-.12,.22),vec2(.52,-.92))-.04);d=min(d,ruas(p,vec2(-.62,.92),vec2(-.22,.92))+.05);d=min(d,ruas(p,vec2(-.62,-.92),vec2(-.22,-.92))+.05);return d;}
float hM(vec2 p){float d=ruas(p,vec2(-.62,-.92),vec2(-.54,.92));d=min(d,ruas(p,vec2(.62,-.92),vec2(.54,.92))-.05);d=min(d,ruas(p,vec2(-.54,.92),vec2(0.,-.62))-.04);d=min(d,ruas(p,vec2(0.,-.62),vec2(.54,.92)));d=min(d,ruas(p,vec2(-.82,-.92),vec2(-.42,-.92))+.05);d=min(d,ruas(p,vec2(.42,-.92),vec2(.82,-.92))+.05);return d;}
float bintang(vec2 p){p=abs(p);return max(0.,(p.x+p.y*3.2-.52)*.35)*step(p.y,p.x)+max(0.,(p.y+p.x*3.2-.52)*.35)*step(p.x,p.y);}
void main(){
 float x=vU.x*1000.,f=vU.y*2.*PI,H=0.,M=0.,T=.5;
 float ser=vp(vec2(x*.030,vU.y*34.),34.)*.6+vp(vec2(x*.085+9.,vU.y*92.),92.)*.4;                      // serat kayu memanjang
 float hal=vp(vec2(x*.30,vU.y*150.),150.);
 if(x<58.){                                                                                           // biji ek: tudung berukir silang
  float a=vU.y*13.,k=S(20.,24.,x)*S(58.,55.,x),d=min(abs(fract(a+x/8.4)-.5),abs(fract(a-x/8.4)-.5));float al=S(.16,.03,d);
  H=mix(.8*(ser-.5)-1.2*S(7.,3.,x),-3.2*al+2.*(1.-al)*S(.0,.42,d),k);H+=2.2*S(26.,22.,x)*S(16.,21.,x);T=mix(.42+.3*(ser-.5),mix(.72,.10,al),k);
 }else if(x<76.){H=0.;T=.6;}
 else if(x<294.){                                                                                     // gagang: sulur menjalar, daun kiri-kanan, latar ditotol
  float fv=2.*PI*1.5*(x-72.)/224.+.26*sin(x*.062),w=(mod(f-fv+PI,2.*PI)-PI)*25.,cb=.689,sb=.725,d=w*cb,s=x/cb+w*sb;
  vec2 g=vec2(x,vU.y*157.)/3.4,gi=floor(g);float tt=9.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=gi+vec2(i,j);vec2 cc=vec2(c.x,mod(c.y,46.));vec2 q=c+.5+.55*(vec2(h1(cc),h1(cc+7.7))-.5)-g;tt=min(tt,length(q));}
  float tanah=-3.6-1.5*S(.46,.10,tt)+.7*(hal-.5);H=tanah;T=.13+.10*S(.2,.6,tt);
  float bt=1.-sq(d/4.2);if(bt>0.){float hb=3.6*sqrt(bt)-.6+.55*sin(s*1.05+d*.8)*S(0.,.5,bt);if(hb>H){H=hb;T=.62+.2*hb/3.6;}}
  float kk=floor(s/37.);for(float k=kk-2.;k<=kk+1.;k++){float sd=mod(k,2.)<1.?1.:-1.,ac=.82+.10*(h1(vec2(k,3.))-.5),pj=43.+5.*(h1(vec2(k,5.))-.5);vec2 q=vec2(s-k*37.-2.,d*sd-3.),ar=vec2(cos(ac),sin(ac));float a=dot(q,ar),b=q.y*ar.x-q.x*ar.y;b-=.0045*a*a-.1*a;
   if(a>0.&&a<pj){float u=a/pj,wd=14.*pow(sin(PI*pow(u,.62)),.85)*(1.-.10*abs(sin(a*.52)));float n=1.-abs(b)/max(wd,.01);if(n>0.){float hl=-1.6+4.8*S(0.,.30,n)+1.6*n+1.4*u-1.9*exp(-sq(b/1.25))-1.0*S(.55,1.,sin((a-abs(b)*1.25)*.78))*S(.06,.3,n)*S(1.4,3.,abs(b))+.5*(ser-.5);if(hl>H){H=hl;T=.44+.38*S(0.,.6,n)-.30*exp(-sq(b/1.1));}}}
   vec2 bq=vec2(s-k*37.-27.,d*sd-11.);for(int i=0;i<2;i++){vec2 e=bq-vec2(float(i)*6.6,float(i)*5.2);float br=1.-dot(e,e)/17.;if(br>0.){float hb=4.4*sqrt(br)-1.8-.9*S(1.4,.3,length(e));if(hb>H){H=hb;T=.75;}}}
  }
  float tp=max(S(83.,79.,x),S(287.,291.,x));H=mix(H,1.4*S(0.,2.,abs(abs(x-(x<180.?79.:290.))-4.))-.4,tp);T=mix(T,.6,tp);
 }else if(x<332.){                                                                                    // cincin: kuningan – kaca – kuningan, butir kecil
  bool ks=x>304.2&&x<321.8;if(!ks){float a=fract(vU.y*46.)-.5;float bj=abs(x-300.)<4.2?x-300.:x-326.;H=.75*S(.42,.1,length(vec2(a,bj*.16)))-.3*vn(vec2(x*.6,vU.y*90.));T=.8;}else{H=.35*sin(vU.y*2.*PI*9.+x*.3)*.5;T=.5;}
 }else if(x<494.){                                                                                    // pita huruf S·K·M, dua kali keliling
  float yy=(mod(f+PI*.5,PI)-PI*.5)*19.4;float gr=min(abs(x-341.),abs(x-487.));H=.55*(ser-.5)-2.2*S(1.9,.4,gr)-.25*hal;T=.60+.34*(ser-.5)-.4*S(2.2,.5,gr);
  float d=9.;vec2 q=vec2(x,yy);d=min(d,hS((q-vec2(376.,0.))/vec2(16.5)));d=min(d,hK((q-vec2(415.,0.))/vec2(16.5)));d=min(d,hM((q-vec2(455.,0.))/vec2(16.5)));float hr=S(.185,.0,d);
  float bs=min(min(bintang((q-vec2(395.5,0.))/8.),bintang((q-vec2(434.,0.))/8.)),min(bintang((q-vec2(354.,0.))/9.),bintang((q-vec2(477.,0.))/9.)));float hb=S(.10,.0,bs);
  float pt=max(hr,hb);H-=5.2*pt;H+=.9*S(.30,.19,d)*S(.17,.2,d);T=mix(T,.06,S(.1,.7,pt));M=max(pow(hr,.8),.85*pow(hb,.9));
 }else if(x<503.){H=-.3*vn(vec2(x*.6,vU.y*90.));T=.8;}
 else{                                                                                                // batang: satu alur pahat melilit, serat panjang, mata kayu
  float v=(x-502.)/498.,put=2.*PI*(7.4*pow(v,.80)),pj=1.-S(.66,.90,v),w=(mod(f-put+PI,2.*PI)-PI)*R0(x),kr=.62,d=abs(w)*kr;
  float lb=mix(2.7,1.5,v),al=S(lb,0.,d)*pj;H=1.1*(ser-.5)+.3*(hal-.5)-3.0*al*mix(1.,.55,v);H+=.7*S(lb*1.9,lb*1.15,d)*S(lb*.95,lb*1.2,d)*pj;M=pow(al,.75)*.9;T=.52+.62*(ser-.5)+.12*v;T=mix(T,.08,S(.15,.8,al));
  for(int i=0;i<3;i++){vec3 m=i==0?vec3(604.,1.1,5.5):i==1?vec3(716.,4.1,4.6):vec3(838.,2.5,3.);float dy=(mod(f-m.y+PI,2.*PI)-PI)*R0(x);vec2 e=vec2((x-m.x)*.52,dy*1.05);float r=length(e)/m.z;H+=m.z*.62*exp(-r*r*.55)-1.1*S(.35,.0,abs(r-.62))*S(1.4,.9,r);T-=.34*S(.30,.0,abs(r-.62))+.25*S(.4,0.,r);}
 }
 float n=clamp((H-HMIN)/(HMAX-HMIN),0.,1.)*65535.;float hi=floor(n/256.);o=vec4(hi/255.,(n-hi*256.)/255.,clamp(M,0.,1.),clamp(T,0.,1.));}`;

/* ---------- 2. dari tinggi relief: kemiringan, lekuk gelap (AO), dan warna bahan ---------- */
const FS_OLAH = DASAR + `
in vec2 vU;layout(location=0) out vec4 oR;layout(location=1) out vec4 oA;uniform sampler2D tP;uniform ivec2 uN;
float T(ivec2 i){i.x=clamp(i.x,0,uN.x-1);i.y=(i.y+uN.y*4)%uN.y;vec4 v=texelFetch(tP,i,0);return mix(HMIN,HMAX,(floor(v.r*255.+.5)*256.+floor(v.g*255.+.5))/65535.);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float x=vU.x*1000.,r=max(3.5,R0(x)),h=T(i);vec2 tx=vec2(float(uN.x)/1000.,float(uN.y)/(2.*PI*r));                       // texel per mili
 float gx=(T(i+ivec2(1,0))-T(i-ivec2(1,0)))*.5*tx.x,gy=(T(i+ivec2(0,1))-T(i-ivec2(0,1)))*.5*tx.y;
 float ao=0.,wt=0.;for(int k=0;k<18;k++){float a=float(k)*2.39996,q=1.6+float(k)*.72;ivec2 j=ivec2(round(vec2(cos(a),sin(a))*q*tx));float e=T(i+j)-h;ao+=clamp(e/q-.06,0.,1.4);wt+=1.;}ao=exp(-2.6*ao/wt);
 vec4 v=texelFetch(tP,i,0);oR=vec4((h-HMIN)/(HMAX-HMIN),clamp(gx/6.+.5,0.,1.),clamp(gy/6.+.5,0.,1.),v.b);
 float t=v.a,um=S(330.,1000.,x);vec3 gelap=mix(vec3(.016,.0065,.0035),vec3(.040,.017,.008),um),terang=mix(vec3(.205,.083,.034),vec3(.355,.180,.080),um),k=mix(gelap,terang,pow(t,1.5));
 k*=.80+.42*vp(vec2(x*.012,vU.y*9.),9.);k=mix(k,k*vec3(1.16,.93,.78),S(.4,.9,vn(vec2(x*.05,vU.y*20.)))*.5);
 bool kn=(x>295.6&&x<304.4)||(x>321.6&&x<330.4)||(x>493.8&&x<502.2);if(kn)k=vec3(.86,.49,.17)*(.60+.45*vn(vec2(x*.5,vU.y*60.)));if(x>=304.4&&x<=321.6)k=vec3(.003,.040,.038);
 k*=mix(1.,.42,S(985.,1000.,x));oA=vec4(sqrt(clamp(k,0.,1.)),ao);}`;

/* ---------- 3. dinding batu tua: tinggi, lalu kemiringan ---------- */
const FS_BATU = DASAR + `
in vec2 vU;out vec4 o;uniform vec2 uView;uniform float uBr;
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.26+vn(p*4.1+3.3)*.15+vn(p*8.3+1.7)*.09;}
void main(){vec2 p=vec2(vU.x,1.-vU.y)*uView;vec2 b=p+uBr*.10*(vec2(fb(p/uBr*1.3),fb(p/uBr*1.3+31.))-.5);float y=b.y/uBr+.36,j=floor(y),fy=y-j,geser=h1(vec2(j,17.))*3.,x=b.x/uBr+geser,cx=0.,lb=1.;
 float i=0.;for(int n=0;n<40;n++){lb=1.15+1.25*h1(vec2(i,j*3.1+5.));if(x<cx+lb)break;cx+=lb;i++;}
 vec2 q=vec2(x-cx,fy),e=min(q,vec2(lb,1.)-q);float r=.10+.05*h1(vec2(i,j)),d=e.x<r&&e.y<r?r-length(vec2(r)-e):min(e.x,e.y);d+=.035*(fb(p/uBr*6.)-.5);
 float sel=h1(vec2(i*1.7+3.,j*2.3)),naik=S(.012,.075,d),H=naik*(.55+.12*sel)+naik*.20*(fb(p/uBr*3.1+sel*40.)-.5)+.10*(fb(p/uBr*11.)-.5);
 float rt=abs(fb(p/uBr*1.15+sel*13.)-.5);H-=naik*.10*S(.010,.0,rt)*S(.84,.96,h1(vec2(i,j+9.)));                                        // retak halus di sebagian batu
 float al=mix(.52,.74+.40*sel,naik)*(.80+.40*fb(p/uBr*2.3+sel*9.));float n=clamp(H,0.,1.)*65535.,hi=floor(n/256.);o=vec4(hi/255.,(n-hi*256.)/255.,clamp(al*.7,0.,1.),S(.0,.10,d));}`;
const FS_BATU2 = DASAR + `
out vec4 o;uniform sampler2D tP;uniform float uK;
float T(ivec2 i){ivec2 n=textureSize(tP,0);vec4 v=texelFetch(tP,clamp(i,ivec2(0),n-1),0);return (floor(v.r*255.+.5)*256.+floor(v.g*255.+.5))/65535.;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 v=texelFetch(tP,i,0);float h=T(i);vec2 g=vec2(T(i+ivec2(1,0))-T(i-ivec2(1,0)),T(i-ivec2(0,1))-T(i+ivec2(0,1)))*uK+vec2(T(i+ivec2(3,0))-T(i-ivec2(3,0)),T(i-ivec2(0,3))-T(i+ivec2(0,3)))*uK*.35;
 float ao=0.;for(int k=0;k<10;k++){float a=float(k)*2.39996,q=2.+float(k)*1.3;ao+=clamp(T(i+ivec2(vec2(cos(a),sin(a))*q))-h,0.,.5);}o=vec4(clamp(g*.5+.5,0.,1.),v.b,exp(-ao*1.1));}`;

/* ---------- 4. gambar tiap layar ---------- */
const FS_UTAMA = DASAR + `
out vec4 o;uniform sampler2D tR,tA,tW;uniform vec2 uRes,uView,uTip,uTail;uniform float uT,uI,uL,uReach,uEmber,uSpk,uRoll,uHangat,uLod,uGemuk,uMuncul;
uniform vec4 uAlir;   // posisi muka cahaya di ukiran, terang mukanya, nyala tetap, kaca cincin
uniform vec4 uDenyut,uKuat; // denyut cahaya yang merambat di ukiran: posisi (−1 = tidak ada) dan kuatnya
uniform vec4 uTenang; // daerah form: relief dinding dihaluskan (x mulai, x penuh, y mulai, y penuh)
uniform vec3 uUkir;   // warna cahaya di ukiran
float bend(float u){return .030*u*(1.-u)*sin(u*7.6+.5);}
/* nyala ukiran di sepanjang tongkat */
float nyala(float u){float e=S(uAlir.x+.004,uAlir.x-.030,u)*(uAlir.z*(.80+.20*sin(uT*2.3-u*17.))+uAlir.y*exp(-max(0.,uAlir.x-u)/.13));for(int i=0;i<4;i++){float q=uDenyut[i];if(q>0.)e+=uKuat[i]*exp(-sq((u-q)/.030))*S(1.02,.9,q);}return e;}
vec3 KT,KS,KW,PA;float LW;
vec4 ambil(float u,float f){return textureLod(tR,vec2(u,f/(2.*PI)),uLod);}
float jari(float u,float f){return (R0(clamp(u,0.,1.)*1000.)*uGemuk+mix(HMIN,HMAX,ambil(u,f).r)*uGemuk)*LW*.001;}
void main(){
 vec2 p=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y)*uView;float px=uView.x/uRes.x;
 vec2 dl=uTip-p;float d=length(dl),on=min(uI,1.);vec3 tint=mix(vec3(.90,.97,1.08),vec3(1.14,.95,.74),uHangat);
 // ---- dinding batu
 vec4 w=texture(tW,p/uView);vec2 q=p/uView-.5;float Hl=.30*uL,tn=max(S(uTenang.x,uTenang.y,p.x),S(uTenang.z,uTenang.w,p.y)),rl=S(uReach*3.4,uReach*.5,d)*(1.-.86*tn);vec3 wn=normalize(vec3((w.xy*2.-1.)*1.5,1.)),lw=normalize(vec3(dl,Hl));
 float rata=lw.z,rel=clamp(max(0.,dot(wn,lw))/rata,0.,2.4),att=1.12/pow(1.+sq(d/(uReach*.60)),1.55);
 w.z=mix(w.z,.62,.80*tn);w.w=mix(w.w,1.,.80*tn);vec3 batu=mix(vec3(1.),vec3(1.05,1.,.94)*(w.z/.62),.80)*mix(1.,w.w,.75);
 vec3 dasar=mix(vec3(.0010,.0018,.0032),vec3(.0037,.0069,.0131),on)*(1.-.5*dot(q,q))*mix(1.,w.z/.62,.5);
 vec3 col=dasar+vec3(.060,.101,.170)*tint*att*uI*mix(1.,rel,.72*rl)*mix(vec3(1.),batu,.35+.65*rl);
 // ---- cahaya bulan lewat jendela lengkung (hanya terasa saat gelap)
 {vec2 b=(p-vec2(uView.x<760.?uView.x*.30:uView.x*.150,uView.y*.355))/(uView.y*.19);b.x+=b.y*.42;float ly=b.y+1.05,arc=length(vec2(abs(b.x)+.22,min(0.,b.y+.42)*1.08))-.84;float jd=max(arc,max(abs(b.x)-.62,b.y-1.15));float kc=S(.10,-.10,jd)*S(.015,.075,abs(b.x))*S(.015,.075,abs(fract(b.y*1.25+.25)-.5)*.8);col+=vec3(.0105,.0175,.031)*kc*(.55+.6*max(0.,dot(wn,normalize(vec3(-.5,-.6,.62)))))*w.w*(w.z/.62)*(1.-.80*on)*uMuncul;}
 // ---- pendar di udara: kabut halus + helai cahaya yang berputar pelan + lingkar tipis
 float fog=.8+.4*(vn(p*.006+vec2(uT*.05,-uT*.035))*.65+vn(p*.015-vec2(uT*.06,0.))*.35),ang=atan(dl.y,dl.x),e1=d/uReach;
 float ray=.84+.34*vn(vec2(cos(ang)*4.+9.+uT*.10,sin(ang)*4.+uT*.16))*vn(vec2(cos(ang)*11.-uT*.13,sin(ang)*11.+4.))*2.;ray=mix(1.,ray,S(.03,.3,e1));
 float gl=.60*exp(-d/(uReach*.070))+.21*exp(-d/(uReach*.28))*fog*ray+.012*exp(-d/uReach)*fog;
 float pl=log(d/uL+.012)*2.1,sw=ang+pl*.55-uT*.22;vec2 hv=vec2(cos(sw),sin(sw))*(1.6+.25*pl);float n1=vn(hv*2.1+vec2(pl*1.3-uT*.34,3.)),n2=vn(hv*4.3+vec2(8.,pl*2.4-uT*.52)+n1*1.4);float hel=pow(1.-abs(2.*mix(n1,n2,.62)-1.),7.)*S(.012,.05,d/uL)*exp(-sq(d/(uL*.27)))*exp(-d/(uL*.30));
 vec3 wh=mix(tint*vec3(.58,.80,1.14),tint,exp(-d/(uReach*.1)));vec3 udara=wh*gl*uI+mix(vec3(.55,.80,1.25),vec3(.86,.72,1.25),n1)*hel*.34*uI;
 {float r=(d/uL-.300)/.020;udara+=vec3(exp(-sq(r+.75)),exp(-sq(r)),exp(-sq(r-.75)))*.0085*on*ray;}
 udara+=vec3(.75,.86,1.)*uEmber*(.5*exp(-d/5.)+.045*exp(-d/36.))+vec3(1.,.60,.24)*uSpk*(.75*exp(-d/(uReach*.07))+.13*exp(-d/(uReach*.3)));
 // ---- tongkat 3D
 vec2 ax=normalize(uTip-uTail),pn=vec2(-ax.y,ax.x),rp=p-uTail;float us=dot(rp,ax)/uL,vs=dot(rp,pn)/uL;
 {float hu=clamp(us,.0,1.);col+=uUkir*nyala(hu)*exp(-sq(vs/.034))*S(.30,.40,us)*S(1.02,.9,us)*mix(.034,.013,S(.48,.55,us));}                   // pendar ukiran di sekeliling batang
 col+=udara;
 if(us>-.09&&us<1.03&&abs(vs)<.085*uGemuk){
  vec2 c=(uTip+uTail)*.5;float F=1.9*uL,za=.42*uL,zb=-.38*uL;PA=vec3(c+(uTail-c)*(F-za)/F,za);vec3 PB=vec3(c+(uTip-c)*(F-zb)/F,zb);
  KT=PB-PA;LW=length(KT);KT/=LW;KW=normalize(vec3(0,0,1)-KT*KT.z);KS=cross(KT,KW);
  vec3 O=vec3(c,F),D=normalize(vec3(p-c,-F));
  // titik terdekat sinar ke poros, lalu melangkah ke permukaan
  vec3 oa=O-PA;float b=dot(D,KT),dd=dot(D,oa),ee=dot(KT,oa),dn=1.-b*b,t0=(b*ee-dd)/dn,rm=.040*LW*uGemuk,t=t0-rm*2.6,mn=1e9,tm=t,hw=0.;float u=0.,f=0.;vec3 P;bool kena=false;
  for(int i=0;i<34;i++){P=O+D*t;vec3 k=P-PA;u=dot(k,KT)/LW;float x=dot(k,KS)-bend(clamp(u,0.,1.))*LW,z=dot(k,KW);f=atan(x,z)+uRoll;float ro=length(vec2(x,z)),uc=clamp(u,0.,1.),dl2=ro-jari(uc,f);if(u<0.||u>1.)dl2=max(dl2,length(vec2(ro,(u-uc)*LW))*.9);
   if(dl2<mn){mn=dl2;tm=t;}if(dl2<px*.12){kena=true;break;}t+=max(dl2*.72,px*.18);if(t>t0+rm*2.4)break;}
  float a=kena?1.:S(px*.95,px*.05,mn);
  if(a>.004){
   P=O+D*(kena?t:tm);vec3 k=P-PA;u=clamp(dot(k,KT)/LW,0.,1.);float x0=dot(k,KS)-bend(u)*LW,z0=dot(k,KW),ff=atan(x0,z0);f=ff+uRoll;float X=u*1000.;
   vec3 ro=normalize(KS*x0+KW*z0),fi=cross(KT,ro);fi*=sign(dot(fi,KS*cos(ff)-KW*sin(ff)));vec4 R=ambil(u,f);vec4 A=textureLod(tA,vec2(u,f/(2.*PI)),uLod);float ds=2.,sl=(R0(X+ds)-R0(X-ds))/(2.*ds);sl=clamp(sl,-2.2,2.2);
   float gx=(R.g-.5)*6.+sl,gy=(R.b-.5)*6.;vec3 N=normalize(ro-KT*gx-fi*gy);vec3 al=A.rgb*A.rgb,Vv=-D;if(dot(N,Vv)<.02)N=normalize(N+Vv*(.04-dot(N,Vv)));
   bool kn=(X>295.6&&X<304.4)||(X>321.6&&X<330.4)||(X>493.8&&X<502.2),kc=X>=304.4&&X<=321.6;float ks=kn?.23:kc?.10:mix(.40,.33,S(300.,520.,X))+.30*(1.-A.a);vec3 F0=kn?al:vec3(kc?.07:.05);
   // cahaya ujung: bola terang, bukan titik. Bayangan ukiran dirunut ke arah ujung
   vec3 Lp=PB+KT*.010*LW+vec3(0,0,.085*uL);vec3 l=Lp-P;float dj=length(l);l/=dj;float bg=1.;{float el=max(.16,dot(ro,l)),h0=jari(u,f),oc=0.;for(int i=1;i<=7;i++){float du=.0026*pow(float(i),1.45);if(u+du>.995)break;float e=(jari(u+du,f)-h0-el*du*LW)/(LW*(.0012+du*.16));oc=max(oc,e);}bg=1.-.86*S(.05,1.05,oc);}
   float nl=dot(N,l),df=max(0.,(nl+.10)/1.10)*bg,fa=1./(1.+sq(dj/(uL*.56)));
   vec3 hv2=normalize(l+Vv);float nh=max(0.,dot(N,hv2)),a2=sq(ks*ks),sp=a2/(PI*sq(nh*nh*(a2-1.)+1.));vec3 fr=F0+(1.-F0)*pow(1.-max(0.,dot(hv2,Vv)),5.);
   vec3 dfw=al*(kn?.16:1.),wc=tint*uI*(dfw*df*6.2*fa+min(sp,18.)*fr*max(0.,nl+.06)*bg*fa*1.9);
   {float k2=kc?.07:.17,b2=sq(k2*k2),s2=b2/(PI*sq(nh*nh*(b2-1.)+1.));wc+=tint*uI*min(s2,40.)*.020*max(0.,nl)*bg*fa*A.a*(kn?0.:1.);}            // lapisan pernis: kilap kecil yang tajam
   // pantulan dinding yang terang + cahaya bulan dari kiri atas
   vec3 Lb=normalize(vec3(uTip-p,-.30*uL));wc+=tint*vec3(.50,.72,1.12)*uI*(al*sq(A.a)*(.10+.62*max(0.,dot(N,Lb)*.6+.4))*(.34+.66*fa)+pow(1.-max(0.,dot(N,Vv)),3.2)*max(0.,dot(N,Lb)+.25)*.20*A.a*(.35+.65*fa));
   vec3 Md=normalize(vec3(-.66,-.70,.26)),mh=normalize(Md+Vv);float bl=mix(uMuncul,.22,on),mn2=max(0.,dot(N,Md)),ms=a2/(PI*sq(sq(max(0.,dot(N,mh)))*(a2-1.)+1.));
   wc+=vec3(.46,.66,1.05)*bl*((dfw*1.15+.0015)*(mn2*1.05+.045)*mix(1.,sq(A.a),.9)+min(ms,9.)*F0*mn2*.60*A.a+pow(1.-max(0.,dot(N,Vv)),3.5)*mn2*.17*A.a);
   vec3 rf=reflect(-Vv,N);float lk=S(-.2,.9,-rf.y)*.6+.4*S(.3,.95,dot(rf,normalize(vec3(uTip-p,-.2*uL)))) *uI;if(kn||kc)wc+=(kn?al:vec3(.05,.10,.10))*mix(vec3(.62,.58,.62),vec3(.95,.92,.88),on)*lk*(.16+.42*on)*A.a;
   // ukiran yang dialiri cahaya, kaca cincin, dan ujung kayu yang tembus cahaya
   float ny=nyala(u),mk=R.a;wc+=uUkir*ny*(.34*mk+1.5*pow(mk,2.6))+vec3(.85,1.,.97)*pow(mk,5.)*ny*(.35+max(0.,ny-.5)*1.6)+uUkir*min(ny,1.)*(.010+al*.16)*(1.-mk)*S(330.,345.,X)*S(1.,.86,u);
   if(kc){float nv=max(0.,dot(N,Vv)),bl2=max(0.,dot(N,normalize(-l+Vv*1.1))),bb=vn(vec2(f*7.,X*.55-uT*.8))*.6+vn(vec2(f*15.+3.,X*1.1-uT*1.3))*.4;float inti=exp(-sq((X-313.)/5.2)),pt2=S(.52,.80,bb);wc+=uUkir*((.006+.42*uAlir.w)*(.10+.95*pow(nv,3.)*inti)*(.25+1.5*bb*bb)+uI*fa*.55*pow(bl2,5.)*(.3+bb));wc+=vec3(.75,1.,.97)*uAlir.w*.55*pow(nv,6.)*inti*pt2;wc+=vec3(.55,.72,1.)*pow(1.-nv,3.)*(.05+.16*uI*fa);}
   float uj=(1.-u);wc+=mix(vec3(1.,.50,.20),tint,exp(-uj/.018))*uI*(1.5*exp(-uj/.020)+.16*exp(-uj/.055));wc+=al*vec3(1.,.6,.26)*uSpk*2.2*fa+vec3(1.,.45,.12)*uSpk*.8*exp(-uj/.03);
   wc+=udara*(.30+.35*fa);col=mix(col,wc,a);
  }
 }
 float it=d/(uL*.0115+1.6);col+=tint*uI*(2.8*exp(-it*it)+.55*exp(-it*.62));
 col=pow(1.-exp(-col*1.75),vec3(1./2.2));col+=(h1(gl_FragCoord.xy+floor(fract(uT)*61.))-.5)/110.;o=vec4(col,1);
}`;

/** buka(cv) → null bila tidak ada WebGL2. Shader disusun di latar: panggil cek() tiap layar sampai true, baru gambar(). */
function buka(cv, opt = {}) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !!opt.ketat }); if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const prog = fs => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, VS), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, u: {} }; };
  const beres = P => !par || gl.getProgramParameter(P.p, par.COMPLETION_STATUS_KHR);
  const pakai = P => { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || 'gagal menyusun shader')); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(P.p, i).name.replace(/\[0\]$/, ''); P.u[k] = gl.getUniformLocation(P.p, k); } };
  gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (w, h, halus, putar) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, halus ? 1 + Math.floor(Math.log2(Math.max(w, h))) : 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, halus ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, halus ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, putar ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const ke = (P, w, h, ts, isi) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, w, h); gl.useProgram(P.p); isi(P.u); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); };
  const pasang = (n, t, l) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); if (l) gl.uniform1i(l, n); };
  const semua = { pahat: prog(FS_PAHAT), olah: prog(FS_OLAH), batu: prog(FS_BATU), batu2: prog(FS_BATU2), utama: prog(FS_UTAMA) };
  const NX = opt.kecil ? 1024 : 2048, NY = opt.kecil ? 256 : 512; let tR = null, tA = null, tW = null, uk = '', siap = false;
  /** true = siap menggambar. Ukiran dipahat satu kali di sini. */
  function cek() {
    if (siap) return true; const d = Object.values(semua); if (!d.every(beres)) return false; d.forEach(pakai);
    const tP = tex(NX, NY); tR = tex(NX, NY, true, true); tA = tex(NX, NY, true, true); ke(semua.pahat, NX, NY, [tP], () => {}); ke(semua.olah, NX, NY, [tR, tA], u => { pasang(0, tP, u.tP); gl.uniform2i(u.uN, NX, NY); });
    for (const t of [tR, tA]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } gl.deleteTexture(tP); gl.deleteProgram(semua.pahat.p); gl.deleteProgram(semua.olah.p); return siap = true;
  }
  /** dinding batu dibuat ulang hanya bila ukuran layar berubah */
  function dinding(VW, VH) { const k = VW + 'x' + VH; if (k === uk) return; uk = k; const s = Math.min(1, 1500 / Math.max(VW, VH)), w = Math.max(2, VW * s | 0), h = Math.max(2, VH * s | 0), a = tex(w, h), b = tex(w, h, true), br = Math.max(84, Math.min(150, VH * .165)); ke(semua.batu, w, h, [a], u => { gl.uniform2f(u.uView, VW, VH); gl.uniform1f(u.uBr, br); }); ke(semua.batu2, w, h, [b], u => { pasang(0, a, u.tP); gl.uniform1f(u.uK, 9 * s * br / 100); }); gl.bindTexture(gl.TEXTURE_2D, b); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteTexture(a); if (tW) gl.deleteTexture(tW); tW = b; }
  return {
    gl, cek,
    gambar(s) {
      if (!cek()) return false; dinding(s.VW, s.VH); const P = semua.utama, u = P.u; gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.p); pasang(0, tR, u.tR); pasang(1, tA, u.tA); pasang(2, tW, u.tW);
      gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform2f(u.uView, s.VW, s.VH); gl.uniform2f(u.uTip, ...s.tip); gl.uniform2f(u.uTail, ...s.tail);
      for (const [k, v] of [['uT', s.t % 1000], ['uI', s.I], ['uL', s.L], ['uReach', s.reach], ['uEmber', s.ember], ['uSpk', s.spk], ['uRoll', s.roll], ['uHangat', s.hangat || 0], ['uGemuk', s.gemuk || 1], ['uMuncul', s.muncul == null ? 1 : s.muncul], ['uLod', Math.max(0, Math.log2(NX / (s.L * cv.width / s.VW)) * .85 - .15)]]) gl.uniform1f(u[k], v);
      gl.uniform4f(u.uAlir, ...s.alir); gl.uniform4f(u.uDenyut, ...s.denyut); gl.uniform4f(u.uKuat, ...(s.kuat || [.9, .9, .9, .9])); gl.uniform4f(u.uTenang, ...(s.tenang || [1e5, 2e5, 1e5, 2e5])); gl.uniform3f(u.uUkir, ...s.ukir); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
    buang() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  };
}
return { buka };
})();

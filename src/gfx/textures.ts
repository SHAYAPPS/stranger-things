import * as THREE from 'three';
/* a maple leaf with its stalk down: below 1 inside, 1 at the edge */
export const LEAF = /* glsl */ `float leaf(vec2 p,float s){float a=abs(atan(p.x,p.y)),r=length(p);
 float R=max(1.-1.45*a,max(.76-1.3*abs(a-.30),max(.94-1.41*abs(a-.93),max(.66-abs(a-.66),.68-1.1*abs(a-1.20)))));R=max(R,max(.60-.66*abs(a-1.86),.40-.10*step(2.5,a)));return r/(R*(.95+.05*sin(a*7.+s*6.)));}
`;
/**
 * Every surface in the game is a small recipe that the graphics card paints once, into two pictures: the color, and everything else
 * (red and alpha: which way the relief leans; green: roughness; blue: metal). Two small pictures instead of three, and one look instead of three.
 */
const LIB = /* glsl */ `
precision highp float;
uniform float uMode,uSeed,uRes,uBump; varying vec2 vUv;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+uSeed*.0137);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y);}
float fb(vec2 u,vec2 n,int o){float a=.5,s=0.,t=0.;for(int i=0;i<7;i++){if(i>=o)break;s+=a*vn(u*n,n);t+=a;a*=.5;n*=2.;}return s/t;}
float fb(vec2 u,float n,int o){return fb(u,vec2(n),o);}
vec3 wo(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),o=vec2(h1(c),h1(c+17.));float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(c+31.);}else if(d<b)b=d;}return vec3(a,b,id);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
${LEAF}struct S{vec3 c;float h;float r;float m;};
`;
const MAIN = /* glsl */ `
void main(){vec2 u=vUv;S s=surf(u);
 if(uMode<.5){gl_FragColor=vec4(clamp(s.c,0.,1.),1.);}
 else{float e=1./uRes;float hx=surf(u+vec2(e,0.)).h-surf(u-vec2(e,0.)).h,hy=surf(u+vec2(0.,e)).h-surf(u-vec2(0.,e)).h;
  vec3 n=normalize(vec3(-hx*uBump*uRes*.01,-hy*uBump*uRes*.01,1.));gl_FragColor=vec4(n.x*.5+.5,clamp(s.r,.04,1.),s.m,n.y*.5+.5);}}
`;
/**
 * Memory: a picture at high quality takes 5 MB, and a surface has two. `half`: both at half the size, because it covers little ground or has
 * nothing fine in it. `fine`: the relief keeps its full size (stones in a road, blades of grass); for all others it is half as large as the color.
 */
type Recipe = { tile: number; bump: number; g: string; half?: boolean; fine?: boolean };
// c is linear albedo; "tintable" recipes sit near white so vertex colour does the painting
export const RECIPES: Record<string, Recipe> = {
  asphalt: {
    tile: 4,
    bump: 0.42,
    fine: true,
    g: `vec3 a=wo(u,vec2(330.)),a2=wo(u+.31,vec2(170.));float b=fb(u,4.,5),f=fb(u,90.,3),g=h1(floor(u*1024.));float st=ss(.55,.15,a.x)*step(.35,a.z),s2=ss(.46,.16,a2.x)*step(.74,a2.z);
   vec3 cw=wo(u+.03*vec2(fb(u,11.,4),fb(u+.4,11.,4)),vec2(3.));float cr=ss(.008,.0,cw.y-cw.x)*ss(.50,.66,fb(u+.31,4.,3));
   vec3 c=vec3(.060,.060,.064)*(.70+.60*b)*(.84+.32*f);c+=st*(.006+.060*a.z*a.z)*mix(vec3(1.),vec3(1.12,1.,.84),fract(a.z*37.))+s2*vec3(.090,.085,.076)*a2.z*(.5+.8*fract(a2.z*53.));c*=.86+.28*g;c*=1.-.7*cr;return S(c,.14*st+.16*s2+.14*f-1.3*cr,.92-.14*b,0.);`,
  },
  concrete: {
    tile: 3,
    bump: 1,
    fine: true,
    g: `vec2 q=fract(u*2.);float seam=min(min(q.x,1.-q.x),min(q.y,1.-q.y));float s=ss(.0,.014,seam);float b=fb(u,5.,6),f=fb(u,90.,2);float cr=ss(.0065,0.,abs(fb(u+.018*fb(u,24.,3),2.,4)-.5))*ss(.50,.60,fb(u+.2,2.,3)),st=ss(.56,.74,fb(u+.33,3.,5));
   vec3 c=mix(vec3(.20,.195,.185),vec3(.36,.35,.33),b)*(.88+.2*f)*(1.-.22*st);c*=.45+.55*s;c*=1.-.42*cr;return S(c,s*.8+f*.18-cr*.45,.9-.12*st,0.);`,
  },
  formwork: {
    tile: 5,
    bump: 1.4,
    fine: true,
    g: `float y=u.y*10.,b=fract(y),id=floor(y);float g=ss(0.,.05,b)*ss(1.,.95,b);float n=fb(u+vec2(id*.37,0.),vec2(3.,24.),5),st=fb(vec2(u.x,u.y*.12),vec2(26.,1.),4),f=fb(u,70.,2);vec2 bh=fract(u*vec2(4.,2.5))-.5;float bo=ss(.03,.02,length(bh*vec2(1.25,2.)));
   vec3 c=mix(vec3(.15,.15,.15),vec3(.31,.305,.29),n)*(.85+.25*h1(vec2(id,3.)));c*=1.-.55*ss(.5,.8,st)*ss(.2,.9,u.y);c*=.6+.4*g;c*=1.-.6*bo;return S(c,g*.4+n*.4+f*.15-bo,.88,0.);`,
  },
  siding: {
    tile: 1.6,
    bump: 2.2,
    g: `float n=10.,y=u.y*n,b=fract(y),id=mod(floor(y),n);float gr=fb(u+vec2(0.,id*.13),vec2(4.,90.),4),d=fb(u,6.,5);float jx=fract(u.x*1.+h1(vec2(id,1.)));float j=ss(.0,.004,abs(jx-.5));float sh=ss(0.,.10,b);
   float peel=ss(.735,.76,fb(u+.17,vec2(9.,26.),5)+.10*(b-.5));vec3 c=vec3(.86)*(.86+.2*gr)*(.84+.24*d);c=mix(c,vec3(.40,.35,.30)*(.7+.5*gr),peel*.5);c*=.42+.58*sh;c*=.55+.45*j;return S(c,(1.-b)*.9+gr*.10*(1.-peel*.5),.72+.12*d,0.);`,
  },
  board: {
    tile: 2,
    bump: 2,
    g: `float n=9.,x=u.x*n,b=fract(x),id=mod(floor(x),n);float gr=fb(u+vec2(id*.17,0.),vec2(70.,3.),5),kn=ss(.12,.0,wo(u+vec2(0.,id*.3),vec2(n,3.)).x);float g=ss(0.,.045,b)*ss(1.,.955,b);float w=h1(vec2(id,7.));
   vec3 c=mix(vec3(.30,.27,.23),vec3(.58,.54,.48),gr)*(.72+.5*w);c*=1.-.5*kn;c*=.18+.82*g;return S(c,g*.9+gr*.35,.9,0.);`,
  },
  shingle: {
    tile: 2.4,
    bump: 2.4,
    g: `float y=u.y*18.,ry=mod(floor(y),18.),b=fract(y),cx=u.x*8.+.5*mod(ry,2.)+.10*h1(vec2(ry,2.)),bx=fract(cx);vec2 t=vec2(mod(floor(cx),8.),ry);float id=h1(t),cu=ss(.72,1.,h1(t+31.))*(1.-b)*(bx>.5?bx-.5:0.);
   float gap=ss(.012,.03,min(bx,1.-bx)),un=ss(1.08,.55,b)*(.45+.55*ss(1.,.955,b)),gr=vn(u*512.,vec2(512.)),n=fb(u,150.,2),st=fb(u,vec2(17.,2.),4),mo=ss(.58,.72,fb(u+.3,11.,4))*ss(.45,.0,b);
   vec3 c=vec3(.50)*(.72+.42*id)*(.72+.55*gr)*(.72+.5*st);c=mix(c,vec3(.60,.57,.50)*c*2.2,step(.90,h1(t+7.))*.6);c=mix(c,vec3(.20,.24,.11),mo*.7);c*=(.34+.74*un)*(.42+.58*gap);
   return S(c,(1.-b)*.42*gap+cu*.9+n*.025+mo*.05,.95,0.);`,
  },
  brick: {
    tile: 2,
    bump: 2,
    g: `float r=26.,y=u.y*r,ry=mod(floor(y),r),x=u.x*8.+.5*mod(ry,2.),bx=fract(x),by=fract(y),id=h1(vec2(mod(floor(x),8.),ry));float m=ss(.0,.035,bx)*ss(1.,.965,bx)*ss(.02,.14,by)*ss(1.,.88,by);float n=fb(u,50.,4),d=fb(u,4.,4);
   vec3 c=mix(vec3(.21,.075,.05),vec3(.36,.15,.095),id)*(.65+.6*n);c=mix(c,vec3(.09,.05,.045),ss(.85,.95,id)*.7);c=mix(vec3(.27,.25,.22)*(.6+.5*n),c,m);c*=.75+.4*d;return S(c,m*.8+n*.3,.88,0.);`,
  },
  plank: {
    tile: 2,
    bump: 1.6,
    g: `float n=8.,y=u.y*n,b=fract(y),id=mod(floor(y),n);float ox=h1(vec2(id,5.));float gr=fb(u+vec2(ox,id*.31),vec2(4.,60.),5);float jx=abs(fract(u.x+ox)-.5);float g=ss(0.,.05,b)*ss(1.,.95,b)*ss(0.,.004,jx);float w=h1(vec2(id,jx>.0?floor(u.x+ox):0.));
   vec3 c=mix(vec3(.45,.38,.30),vec3(.78,.70,.58),gr)*(.72+.42*w);c*=.15+.85*g;return S(c,g*.7+gr*.3,.82,0.);`,
  },
  parquet: {
    tile: 2.4,
    bump: 0.55,
    g: `float n=20.,y=u.y*n,b=fract(y),id=mod(floor(y),n);float ox=h1(vec2(id,5.))*3.,xx=u.x*3.+ox;float idx=mod(floor(xx),3.);float gr=fb(u+vec2(ox,id*.31+idx*.17),vec2(5.,120.),4);float g=ss(0.,.06,b)*ss(1.,.94,b)*ss(0.,.012,min(fract(xx),1.-fract(xx)));float w=h1(vec2(id,idx+9.));float sc=fb(u,5.,4);
   vec3 c=mix(vec3(.22,.105,.045),vec3(.46,.26,.12),gr*.6+w*.5);c*=.4+.6*g;return S(c,g*.5+gr*.1,.34+.22*sc,0.);`,
  },
  panel: {
    tile: 2.4,
    bump: 1.1,
    g: `float n=10.,x=u.x*n+.18*sin(floor(u.x*n)*7.),b=fract(x),id=mod(floor(x),n);float gr=fb(u+vec2(id*.27,h1(vec2(id,2.))),vec2(90.,3.),5);float ring=.5+.5*sin((gr*9.+u.y*2.+id*3.)*3.);float g=ss(0.,.05,b)*ss(1.,.95,b);
   vec3 c=mix(vec3(.13,.06,.027),vec3(.29,.155,.075),gr*.75+.2*ring);c*=.75+.4*h1(vec2(id,4.));c*=.2+.8*g;return S(c,g*.8+gr*.12,.42+.15*gr,0.);`,
  },
  bark: {
    tile: 1.2,
    bump: 2.2,
    half: true,
    g: `vec2 q=u+vec2(.050*fb(u,vec2(5.,2.),4)+.014*fb(u+.3,vec2(22.,8.),3),0.);
   /* furrows that run up the trunk, part and meet again, and short breaks across the plates between them */
   float a=abs(fb(q,vec2(11.,2.),3)-.5),b=abs(fb(q+.37,vec2(17.,3.),3)-.5),x=abs(fb(q+.61,vec2(4.,15.),4)-.5),cr=min(ss(.0,.085,a),ss(-.012,.060,b)*.6+.4)*(.55+.45*ss(.0,.030,x));
   float f=fb(q,vec2(70.,11.),4),g=fb(u,vec2(46.,46.),3);vec3 c=mix(vec3(.036,.026,.020),mix(vec3(.150,.110,.082),vec3(.235,.195,.160),f),cr*(.55+.45*f));c=mix(c,vec3(.215,.225,.165)*(.6+.7*g),ss(.60,.74,fb(u+.4,3.,5))*.55*cr);
   return S(c,cr*.85+f*.22+g*.10,.96,0.);`,
  },
  birch: {
    tile: 1,
    bump: 0.7,
    half: true,
    g: `float n=fb(u,vec2(3.,40.),4),d=fb(u,4.,4);float ln=ss(.71,.80,fb(u+.13,vec2(4.,42.),3)),pt=0.;
   /* where a branch was: a dark eyebrow and the scar under it */
   for(int i=0;i<3;i++){float k=float(i);vec2 v=fract(u-vec2(h1(vec2(k,3.)),h1(vec2(k,8.)))+.5)-.5;v+=.012*(fb(u+k*.2,30.,2)-.5);float w=.045+.065*h1(vec2(k,13.)),e=abs(v.x)/w;pt=max(pt,max(ss(1.,.55,e)*ss(.013,.007,abs(v.y+.55*abs(v.x)-.02)*(1.+e)),ss(1.,.72,length(vec2(v.x/.020,(v.y+.020)/.013)))));}
   vec3 c=mix(vec3(.60,.565,.51),vec3(.80,.78,.735),n)*(.80+.28*d);c=mix(c,vec3(.52,.38,.26),ss(.60,.72,fb(u+.71,vec2(5.,24.),4))*.45);c=mix(c,vec3(.045,.04,.038),clamp(ln*.9+pt,0.,1.));return S(c,.5+n*.15-ln*.4-pt*.4,.78,0.);`,
  },
  grass: {
    tile: 5,
    bump: 0.4,
    fine: true,
    g: `float b=fb(u,5.,5),d=fb(u+.4,24.,4),e0=fb(u,vec2(120.),3);vec3 dry=vec3(.25,.205,.095),gre=vec3(.090,.118,.036);float yel=ss(.40,.72,b);vec3 c=mix(gre,dry,yel*.8)*(.30+.42*e0);float h=.1*e0;
   for(int i=0;i<18;i++){float k=float(i),n=36.+mod(k*7.,13.);vec2 q=u*n+vec2(k*3.71,k*7.13),ci=mod(floor(q),n),f=fract(q)-.5;float r=h1(ci+k*9.),e=h1(ci+k*9.+4.),v=h1(ci+k*9.+8.);
    float t=(r-.5)*1.9+(fb(u+.2,vec2(3.),2)-.5)*2.4;f-=(vec2(e,v)-.5)*.35;f=mat2(cos(t),-sin(t),sin(t),cos(t))*f;f.x+=(e-.5)*1.1*(f.y+.4)*(f.y+.4);float w=.085*(.6+.7*v)*clamp((.42-f.y)*2.,0.,1.),m=ss(w,w*.45,abs(f.x))*step(abs(f.y),.42);
    vec3 l=mix(gre,dry,clamp(yel*.9+(v-.5)*.6,0.,1.))*(.52+.030*k)*(.62+.75*(f.y+.42));c=mix(c,l,m);h=mix(h,.2+.02*k+.2*(1.-abs(f.x)/max(w,1e-3)),m);}
   c=mix(c,vec3(.085,.058,.034),ss(.62,.78,d)*.55);
   for(int i=0;i<3;i++){float k=float(i),n=31.+k*7.;vec2 q=(u+.02*vec2(fb(u+k*.2,vec2(6.),2),fb(u+.4+k*.3,vec2(6.),2)))*n+k*3.7,ci=mod(floor(q),n),f=fract(q)-.5;float r=h1(ci+k*9.),e=h1(ci+k*9.+4.);if(r>.12+.10*b)continue;
    float t=e*6.2831;f=mat2(cos(t),-sin(t),sin(t),cos(t))*(f-(vec2(fract(r*77.),e)-.5)*.2)/(.27+.1*e);f.y+=.14;float z=leaf(f,e),m=ss(1.05,.95,z);c=mix(c*(1.-.4*ss(1.4,1.,z)),mix(vec3(.25,.115,.045),vec3(.40,.25,.085),fract(r*137.))*(.62+.3*z),m*.94);h=mix(h,.9+.1*z,m);}
   return S(c,h,.95,0.);`,
  },
  leaves: {
    tile: 3.5,
    bump: 0.62,
    fine: true,
    g: `float d=fb(u,36.,4);vec3 c=vec3(.070,.046,.028)*(.6+.8*d);float h=.08*d,ro=.95;
   for(int i=0;i<11;i++){float k=float(i),n=20.+mod(k*5.,9.);vec2 wp=.045*vec2(fb(u+k*.17,vec2(5.),3),fb(u+.5+k*.29,vec2(5.),3)),q=(u+wp)*n+vec2(k*3.37,k*5.61),ci=mod(floor(q),n),f=fract(q)-.5;float a=h1(ci+k*7.),e=h1(ci+k*7.+5.),o=h1(ci+k*7.+11.),b=.66*h1(ci+k*7.+3.)+.40*vn(ci/n*5.,vec2(5.));if(b<.12)continue;
    f-=(vec2(a,e)-.5)*.24;float t=fract(a*7.3+e)*6.2831,s=.27+.18*e*e;f=mat2(cos(t),-sin(t),sin(t),cos(t))*f/s;f.x*=1.+.5*step(.7,o)*(f.y+.3);float z;
    if(o<.15){vec2 v=vec2(f.x*1.9,f.y)*1.35;z=length(v)/max(.30,.82-.30*v.y*abs(v.y));}else{f.y+=.14;z=leaf(f,e);}if(z>1.5)continue;float m=ss(1.03,.95,z);
    vec3 l=o<.15?mix(vec3(.40,.27,.080),vec3(.25,.155,.060),a):b<.44?vec3(.165,.094,.050):b<.60?vec3(.27,.125,.050):b<.74?vec3(.38,.20,.056):b<.86?vec3(.44,.28,.075):vec3(.33,.085,.038);
    float rib=ss(.045,.0,abs(f.x))+.6*ss(.04,.0,abs(abs(f.x)-(f.y+.28)*.80))*step(-.28,f.y);l*=(.70+.46*fb(u+k*.13,64.,2))*(.80+.26*z)*(1.-.18*min(rib,1.))*(.50+.050*k);
    c=mix(c*(1.-.45*ss(1.45,1.,z)),l,m);h=mix(h,.14+.05*k+.16*z*z*(.4+e)-.04*rib,m);ro=mix(ro,.74,m);}
   return S(c,h,ro,0.);`,
  },
  dirt: {
    tile: 4,
    bump: 1.1,
    fine: true,
    g: `vec2 j=.010*vec2(fb(u,24.,3),fb(u+.5,24.,3));float a=fb(u,30.,5),b=fb(u,4.,5),f=fb(u,170.,2),wet=ss(.46,.66,fb(u+.27,3.,4));
   vec3 c=mix(vec3(.100,.070,.045),vec3(.235,.176,.118),a*.55+b*.55)*(.74+.52*f);float h=a*.34+f*.10;
   /* where a puddle stood the ground is smooth and pale */
   c*=1.+.16*wet;h=mix(h,.17,wet*.7);
   /* stones trodden into it: flat, angular, no two of one size. Most are only a corner that looks out */
   for(int i=0;i<3;i++){float q=float(i),n=i==0?86.:i==1?44.:17.;vec3 w=wo(u+j*(1.+q)+q*.37,vec2(n));float e=fract(w.z*61.),on=step(i==0?.80:i==1?.88:.93,w.z),t=.10+.42*e,m=on*ss(t,t+.07+.05*q,w.y-w.x);
    vec3 l=mix(vec3(.17,.155,.135),vec3(.33,.30,.262),fract(w.z*37.))*(.74+.5*fb(u+q*.2,60.,3));c*=1.-.38*on*ss(t-.14,t,w.y-w.x)*(1.-m);c=mix(c,mix(l,c*1.35,.35),m);h=mix(h,h*.35+.16+.07*q+.09*(w.y-w.x),m);}
   /* pine needles and bits of straw, where the wind left them */
   for(int i=0;i<6;i++){float q=float(i),n=33.+mod(q*7.,13.);vec2 p=u*n+vec2(q*3.71,q*7.13),ci=mod(floor(p),n),d=fract(p)-.5;float e=h1(ci+q*9.),o=h1(ci+q*9.+4.);if(o>.62*ss(.50,.86,vn(ci/n*6.,vec2(6.)))+.03)continue;
    d-=(vec2(e,fract(e*37.))-.5)*.3;d=mat2(cos(e*44.),-sin(e*44.),sin(e*44.),cos(e*44.))*d;d.x+=(fract(e*71.)-.5)*.5*d.y*d.y;float m=ss(.021,.009,abs(d.x))*ss(.36,.33,abs(d.y));
    c=mix(c*(1.-.25*ss(.07,.0,abs(d.x+.02))*step(abs(d.y),.36)),mix(vec3(.115,.062,.030),vec3(.33,.25,.13),step(.62,fract(e*13.))),m*.75);h+=.06*m;}
   return S(c,h,.95,0.);`,
  },
  pebbles: {
    tile: 2.6,
    bump: 2,
    g: `vec2 j=.012*vec2(fb(u,30.,2),fb(u+.5,30.,2));vec3 a=wo(u+j,vec2(44.)),b=wo(u+.37+j,vec2(92.)),g=wo(u+.71+j,vec2(16.));float f=fb(u,120.,2),d=fb(u,5.,4);vec3 c=mix(vec3(.14,.118,.092),vec3(.24,.21,.17),d)*(.6+.6*f);float h=.05*f;
   float m=ss(.05,.30,b.y-b.x)*step(.25,b.z);vec3 k=mix(vec3(.16,.15,.14),vec3(.40,.36,.31),fract(b.z*37.));c=mix(c*(.55+.45*ss(0.,.15,b.y-b.x)),k*(.6+.5*m),m);h=mix(h,.12+.18*m*(1.-b.x),m);
   m=ss(.08,.38,a.y-a.x)*step(.42,a.z);k=mix(vec3(.13,.135,.14),vec3(.44,.39,.33),fract(a.z*23.));k=mix(k,vec3(.27,.19,.155),step(.92,fract(a.z*91.)));c=mix(c*(1.-.4*step(.42,a.z)),k*(.55+.55*m)*(.85+.3*f),m);h=mix(h,.25+.42*m*(1.-a.x),m);
   m=ss(.10,.34,g.y-g.x)*step(.88,g.z);k=mix(vec3(.17,.17,.17),vec3(.36,.33,.30),fract(g.z*57.));c=mix(c,k*(.55+.55*m)*(.85+.3*f),m);h=mix(h,.5+.6*m*(1.-g.x),m);return S(c,h,.74,0.);`,
  },
  silt: {
    tile: 6,
    bump: 1.8,
    half: true,
    g: `float w=fb(u,3.,3);float r=.5+.5*sin((u.y*16.+w*3.4)*6.2831);float f=fb(u,60.,4),b=fb(u+.3,4.,5);vec3 c=mix(vec3(.135,.13,.105),vec3(.27,.255,.205),r*.35+f*.4+b*.3);vec3 q=wo(u,vec2(26.));c=mix(c,vec3(.4,.38,.33),step(.93,q.z)*ss(.2,.12,q.x));c=mix(c,vec3(.055,.085,.05),ss(.55,.8,b)*.55);return S(c,r*.55+f*.35,.92,0.);`,
  },
  plaster: {
    tile: 3,
    bump: 0.18,
    half: true,
    g: `float f=fb(u,46.,4),b=fb(u,3.,5),r=fb(u,170.,2);vec3 c=vec3(.84)*(.93+.07*f)*(.88+.18*b);return S(c,f*.55+r*.35,.92,0.);`,
  },
  damp: {
    tile: 4,
    bump: 0.9,
    g: `float f=fb(u,40.,4),b=fb(u,3.,6),k=ss(.46,.7,b);float p=fb(u+.5,5.,5),pe=ss(.605,.612,p),ed=pe*ss(.640,.612,p);
   /* water came through and left its tide marks; where the paint let go the old green one shows */
   vec3 c=vec3(.74,.74,.68)*(.85+.2*f);c=mix(c,vec3(.45,.50,.41)*(.8+.3*f),pe*.8);c=mix(c,vec3(.23,.25,.18),k*.62);c*=1.-.26*ss(.030,.0,abs(b-.475))-.18*ss(.018,.0,abs(b-.56))-.34*ed;return S(c,f*.35-k*.10-pe*.13,.9-.35*k,0.);`,
  },
  floral: {
    tile: 1.2,
    bump: 0.35,
    half: true,
    g: `float st=ss(.44,.46,abs(fract(u.x*4.)-.5));vec2 q=fract(u*vec2(4.,3.)+vec2(0.,.5*mod(floor(u.x*4.),2.)))-.5;q.x*=.75;float a=atan(q.y,q.x),r=length(q);float pe=ss(.02,.0,r-.115*(.72+.28*cos(a*5.)));float ce=ss(.035,.028,r);float le=ss(.02,.0,abs(r-.19)-.012)*step(.35,sin(a*2.+.6));float f=fb(u,60.,3),b=fb(u,3.,4);
   vec3 c=vec3(.80,.76,.66);c=mix(c,vec3(.62,.60,.50),st*.7);c=mix(c,vec3(.55,.30,.24),pe*.9);c=mix(c,vec3(.72,.55,.24),ce);c=mix(c,vec3(.32,.40,.28),le*.8);c*=(.9+.12*f)*(.85+.2*b);return S(c,f*.3,.93,0.);`,
  },
  stripes: {
    tile: 1.2,
    bump: 0.3,
    half: true,
    g: `float x=fract(u.x*6.);float a=ss(.48,.5,x)*ss(1.,.98,x),b2=ss(.02,.0,abs(x-.25)-.015);float f=fb(u,60.,3),b=fb(u,3.,4);vec3 c=mix(vec3(.85),vec3(.62),a);c=mix(c,vec3(.45),b2*.6);c*=(.9+.12*f)*(.86+.2*b);return S(c,f*.3,.93,0.);`,
  },
  carpet: {
    tile: 1.5,
    bump: 2.4,
    half: true,
    g: `float a=fb(u,vec2(120.),2),b=fb(u,vec2(50.,46.),3),d=fb(u,4.,4);vec3 c=vec3(.72)*(.45+.7*a)*(.75+.4*b)*(.85+.25*d);return S(c,a*.7+b*.6,1.,0.);`,
  },
  lino: {
    tile: 1.2,
    bump: 0.3,
    half: true,
    g: `vec2 q=u*4.,i=floor(q),f=fract(q);float ck=mod(i.x+i.y,2.);float g=ss(0.,.018,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float m=fb(u+i*.13,24.,5),d=fb(u,4.,4);vec3 c=mix(vec3(.63,.60,.51),vec3(.22,.33,.29),ck);c*=.8+.3*m;c*=.55+.45*g;c*=.82+.25*d;return S(c,g*.3,.26+.28*d,0.);`,
  },
  tile: {
    tile: 1.2,
    bump: 0.8,
    half: true,
    g: `vec2 q=u*8.,i=floor(q),f=fract(q);float g=ss(.02,.07,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float id=h1(mod(i,8.)),d=fb(u,5.,5);vec3 c=vec3(.80)*(.84+.18*id);c=mix(vec3(.24,.22,.19),c,g);c*=.80+.28*d;return S(c,g*.8,mix(.85,.20+.2*d,g),0.);`,
  },
  ceiling: {
    tile: 2.4,
    bump: 1.4,
    half: true,
    g: `vec2 q=u*vec2(4.,2.),f=fract(q);float g=ss(0.,.012,min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y)));vec3 w=wo(u,vec2(90.));float p=ss(.22,.12,w.x)*step(.4,w.z);float st=ss(.6,.78,fb(u,3.,5));vec3 c=vec3(.74,.73,.69)*(1.-.45*p);c=mix(c,vec3(.42,.32,.19),st*.45);c*=.5+.5*g;return S(c,g*.4-p*.5,.95,0.);`,
  },
  metal: {
    tile: 2,
    bump: 0.5,
    g: `float f=fb(u,vec2(6.,90.),3),b=fb(u,4.,5),sc=ss(.80,.86,fb(u+.2,vec2(8.,120.),3)),ch=ss(.72,.77,fb(u+.6,14.,5));vec3 c=vec3(.80)*(.88+.14*b);c=mix(c,vec3(.24,.13,.08),ch*.8);c=mix(c,c*.7,sc*.5);return S(c,f*.06-ch*.4,.42+.2*b+.3*ch,.25*(1.-ch));`,
  },
  rust: {
    tile: 2,
    bump: 1.8,
    half: true,
    g: `float a=fb(u,9.,6),b=fb(u+.4,28.,5),d=fb(u+.8,3.,4);vec3 c=mix(vec3(.11,.045,.022),vec3(.38,.16,.06),a);c=mix(c,vec3(.22,.21,.19),ss(.58,.7,d)*.6);c*=.6+.6*b;return S(c,a*.7+b*.5,.88,.2);`,
  },
  fabric: {
    tile: 0.5,
    bump: 1.3,
    half: true,
    g: `vec2 q=u*44.;float a=sin(q.x*6.2831)*.5+.5,b=sin(q.y*6.2831)*.5+.5;float k=mod(floor(q.x)+floor(q.y),2.);float h=mix(a,b,k);float f=fb(u,6.,4);vec3 c=vec3(.80)*(.62+.42*h)*(.85+.25*f);return S(c,h*.7,.95,0.);`,
  },
  curtain: {
    tile: 1.6,
    bump: 2.8,
    half: true,
    g: `float w=fb(u,vec2(4.,1.),2);float f=.5+.5*sin((u.x*9.+w*.5)*6.2831);float t=fb(u,vec2(150.,150.),2);vec3 c=vec3(.80)*(.45+.6*f)*(.85+.2*t);return S(c,f*1.2+t*.05,.95,0.);`,
  },
  stone: {
    tile: 2.5,
    bump: 2.6,
    g: `vec2 q=u+.025*vec2(fb(u,9.,3),fb(u+.5,9.,3));vec3 w=wo(q,vec2(9.,12.));float m=ss(.03,.15,w.y-w.x);float n=fb(u,40.,5);vec3 c=mix(vec3(.17,.16,.15),vec3(.38,.36,.33),w.z)*(.55+.7*n);c=mix(vec3(.12,.115,.105),c,m);return S(c,m*.9+n*.4,.92,0.);`,
  },
  wood: {
    tile: 1.4,
    bump: 0.7,
    g: `float gr=fb(u,vec2(3.,70.),5),ri=.5+.5*sin((fb(u,vec2(1.,7.),4)*11.)*6.28);vec3 c=mix(vec3(.55,.46,.36),vec3(.86,.77,.64),gr*.75+ri*.2);return S(c,gr*.5,.58+.2*gr,0.);`,
  },
  kraft: {
    tile: 1,
    bump: 0.3,
    half: true,
    g: `float a=fb(u,vec2(20.,60.),4),b=fb(u,4.,4);vec3 c=vec3(.50,.36,.215)*(.8+.3*a)*(.85+.2*b);return S(c,a*.3,.9,0.);`,
  },
};
const cache = new Map<string, { map: THREE.Texture; orm: THREE.Texture; tile: number }>();
let R: THREE.WebGLRenderer,
  scene: THREE.Scene,
  cam: THREE.OrthographicCamera,
  quad: THREE.Mesh,
  RES = 1024,
  SHARP = false;
/** `res`: the size of a surface, 512 at low quality. `sharp`: also the relief */
export function initTextures(r: THREE.WebGLRenderer, res: number, sharp = false) {
  R = r;
  RES = res;
  SHARP = sharp;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
}
export function tex(kind: string) {
  let t = cache.get(kind);
  if (t) return t;
  const rc = RECIPES[kind];
  if (!rc) throw new Error('no texture ' + kind);
  const full = rc.half ? RES / 2 : RES;
  const m = new THREE.ShaderMaterial({
    uniforms: { uMode: { value: 0 }, uSeed: { value: kind.length * 1.7 }, uRes: { value: full }, uBump: { value: rc.bump } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: LIB + `S surf(vec2 u){u=fract(u);${rc.g}}` + MAIN,
    depthTest: false,
    depthWrite: false,
  });
  quad.material = m;
  const prev = R.getRenderTarget(),
    out: any = { tile: rc.tile };
  ['map', 'orm'].forEach((k, i) => {
    const res = i && !rc.half && !rc.fine && !SHARP ? full / 2 : full;
    const rt = new THREE.WebGLRenderTarget(res, res, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
      anisotropy: 8,
      colorSpace: i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace,
    });
    m.uniforms.uMode.value = i;
    m.uniforms.uRes.value = res;
    R.setRenderTarget(rt);
    R.render(scene, cam);
    out[k] = rt.texture;
  });
  R.setRenderTarget(prev);
  m.dispose();
  cache.set(kind, out);
  return out;
}
/** how large a drawing may be compared with high quality: signs on their shared sheets are painted at half the size on a small machine */
export const drawingSize = () => (RES < 1024 ? 0.5 : 1);
/** wrap a canvas as a texture */
export function canvasTex(c: HTMLCanvasElement, o: { repeat?: boolean; srgb?: boolean; near?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (o.near) t.magFilter = THREE.NearestFilter;
  return t;
}

/**
 * a drawing with holes in it (leaves, needles, grass) as a texture that keeps its cover: from far away a tree does not go thin,
 * and nothing dark bleeds in at the edges. `cut` is the alphaTest it will be used with
 */
export function cutout(c: HTMLCanvasElement, cut: number) {
  const N = c.width,
    src = c.getContext('2d')!.getImageData(0, 0, N, N).data;
  let w = N,
    a: Float32Array = new Float32Array(N * N * 4),
    r = 0,
    g = 0,
    b = 0,
    n = 0,
    cover = 0;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = ((N - 1 - y) * N + x) * 4,
        j = (y * N + x) * 4,
        k = src[i + 3] / 255;
      a[j] = src[i] * k;
      a[j + 1] = src[i + 1] * k;
      a[j + 2] = src[i + 2] * k;
      a[j + 3] = k;
      r += a[j];
      g += a[j + 1];
      b += a[j + 2];
      n += k;
      if (k > cut) cover++;
    }
  r /= n;
  g /= n;
  b /= n;
  cover /= N * N;
  const mips: any[] = [];
  for (;;) {
    /* how much stronger the holes' edges must be here so that as much is covered as in the drawing */
    let s = 1;
    if (w < N && w > 2) {
      const h = new Uint32Array(256);
      for (let i = 3; i < a.length; i += 4) h[Math.min(255, (a[i] * 255) | 0)]++;
      let sum = 0,
        t = 255;
      while (t > 1 && sum < cover * w * w) sum += h[t--];
      s = Math.max(1, cut / (t / 255));
    }
    const d = new Uint8Array(w * w * 4);
    for (let i = 0; i < d.length; i += 4) {
      const k = a[i + 3],
        q = Math.max(0, 0.02 - k);
      d[i] = (a[i] + r * q) / (k + q);
      d[i + 1] = (a[i + 1] + g * q) / (k + q);
      d[i + 2] = (a[i + 2] + b * q) / (k + q);
      d[i + 3] = Math.min(255, k * s * 255);
    }
    mips.push({ data: d, width: w, height: w });
    if (w === 1) break;
    const v = w >> 1,
      e: Float32Array = new Float32Array(v * v * 4);
    for (let y = 0; y < v; y++)
      for (let x = 0; x < v; x++)
        for (let k = 0; k < 4; k++) {
          const i = (y * 2 * w + x * 2) * 4 + k;
          e[(y * v + x) * 4 + k] = (a[i] + a[i + 4] + a[i + w * 4] + a[i + w * 4 + 4]) / 4;
        }
    a = e;
    w = v;
  }
  const t = new THREE.DataTexture(mips[0].data, N, N);
  t.mipmaps = mips;
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

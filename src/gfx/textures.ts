import * as THREE from 'three';
/** GPU texture synthesis: every surface in the game is a small GLSL recipe rendered once into albedo / normal / ORM maps. */
const LIB = /* glsl */ `
precision highp float;
uniform float uMode,uSeed,uRes,uBump; varying vec2 vUv;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21)+uSeed*.137);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y);}
float fb(vec2 u,vec2 n,int o){float a=.5,s=0.,t=0.;for(int i=0;i<7;i++){if(i>=o)break;s+=a*vn(u*n,n);t+=a;a*=.5;n*=2.;}return s/t;}
float fb(vec2 u,float n,int o){return fb(u,vec2(n),o);}
vec3 wo(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),o=vec2(h1(c),h1(c+17.));float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(c+31.);}else if(d<b)b=d;}return vec3(a,b,id);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
struct S{vec3 c;float h;float r;float m;};
`;
const MAIN = /* glsl */ `
void main(){vec2 u=vUv;S s=surf(u);
 if(uMode<.5){gl_FragColor=vec4(clamp(s.c,0.,1.),1.);}
 else if(uMode<1.5){float e=1./uRes;float hx=surf(u+vec2(e,0.)).h-surf(u-vec2(e,0.)).h,hy=surf(u+vec2(0.,e)).h-surf(u-vec2(0.,e)).h;
  vec3 n=normalize(vec3(-hx*uBump*uRes*.01,-hy*uBump*uRes*.01,1.));gl_FragColor=vec4(n*.5+.5,1.);}
 else gl_FragColor=vec4(1.,clamp(s.r,.04,1.),s.m,1.);}
`;
type Recipe = { tile: number; bump: number; g: string; res?: number };
// c is linear albedo; "tintable" recipes sit near white so vertex colour does the painting
export const RECIPES: Record<string, Recipe> = {
  asphalt: {
    tile: 4,
    bump: 1.2,
    g: `float g=wo(u,vec2(110.)).x,b=fb(u,4.,5),f=fb(u,60.,3);vec3 cw=wo(u+.035*vec2(fb(u,9.,4),fb(u+.4,9.,4)),vec2(3.));float cr=ss(.016,.0,cw.y-cw.x)*ss(.46,.62,fb(u+.31,4.,3));float pt=ss(.63,.65,fb(u+.7,3.,2));
   vec3 c=vec3(.052,.052,.056)+.045*b+.05*ss(.42,.1,g)*f;c=mix(c,c*.62,pt);c*=1.-.75*cr;return S(c,.35*g+.3*f-1.2*cr,.93-.18*b,0.);`,
  },
  concrete: {
    tile: 3,
    bump: 1,
    g: `vec2 q=fract(u*2.);float seam=min(min(q.x,1.-q.x),min(q.y,1.-q.y));float s=ss(.0,.014,seam);float b=fb(u,5.,6),f=fb(u,90.,2);float cr=ss(.012,0.,abs(fb(u,4.,5)-.5))*ss(.5,.6,fb(u+.2,3.,3));
   vec3 c=mix(vec3(.20,.195,.185),vec3(.36,.35,.33),b)*(.88+.2*f);c*=.45+.55*s;c*=1.-.5*cr;return S(c,s*.8+f*.18-cr*.6,.9,0.);`,
  },
  formwork: {
    tile: 5,
    bump: 1.4,
    g: `float y=u.y*10.,b=fract(y),id=floor(y);float g=ss(0.,.05,b)*ss(1.,.95,b);float n=fb(u+vec2(id*.37,0.),vec2(3.,24.),5),st=fb(vec2(u.x,u.y*.12),vec2(26.,1.),4),f=fb(u,70.,2);vec2 bh=fract(u*vec2(4.,2.5))-.5;float bo=ss(.03,.02,length(bh*vec2(1.25,2.)));
   vec3 c=mix(vec3(.15,.15,.15),vec3(.31,.305,.29),n)*(.85+.25*h1(vec2(id,3.)));c*=1.-.55*ss(.5,.8,st)*ss(.2,.9,u.y);c*=.6+.4*g;c*=1.-.6*bo;return S(c,g*.4+n*.4+f*.15-bo,.88,0.);`,
  },
  siding: {
    tile: 1.6,
    bump: 2.2,
    g: `float n=10.,y=u.y*n,b=fract(y),id=mod(floor(y),n);float gr=fb(u+vec2(0.,id*.13),vec2(4.,90.),4),d=fb(u,6.,5);float jx=fract(u.x*1.+h1(vec2(id,1.)));float j=ss(.0,.004,abs(jx-.5));float sh=ss(0.,.10,b);
   float peel=ss(.66,.72,fb(u+.17,vec2(9.,22.),5));vec3 c=vec3(.86)*(.86+.2*gr)*(.84+.24*d);c=mix(c,vec3(.36,.31,.26)*(.7+.5*gr),peel*.55);c*=.42+.58*sh;c*=.55+.45*j;return S(c,(1.-b)*.9+gr*.12-peel*.15,.72+.12*d,0.);`,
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
    g: `float r=12.,y=u.y*r,ry=mod(floor(y),r),b=fract(y);float cx=u.x*8.+.5*mod(ry,2.)+.12*h1(vec2(ry,2.)),ci=mod(floor(cx),8.),bx=fract(cx);float id=h1(vec2(ci,ry));float gp=ss(0.,.05,bx)*ss(1.,.95,bx);float sh=ss(0.,.16,b);float n=fb(u,80.,3),d=fb(u,3.,4);
   vec3 c=vec3(.52)*(.55+.6*id)*(.75+.4*n)*(.8+.35*d);c*=.35+.65*sh;c*=.45+.55*gp;return S(c,(1.-b)*.8*gp+n*.2+id*.15,.95,0.);`,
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
    bump: 3.2,
    g: `vec2 q=u+vec2(.02*fb(u,vec2(6.,3.),3),0.);vec3 w=wo(q,vec2(9.,4.));float cr=ss(.02,.28,w.y-w.x);float f=fb(u,vec2(40.,14.),4);vec3 c=mix(vec3(.045,.03,.022),vec3(.20,.135,.10),cr*(.4+.6*f));c=mix(c,vec3(.15,.17,.10),ss(.62,.8,fb(u+.4,3.,4))*.35);return S(c,cr*.9+f*.35,.96,0.);`,
  },
  birch: {
    tile: 1,
    bump: 0.9,
    g: `float n=fb(u,vec2(3.,40.),4),d=fb(u,4.,4);float ln=ss(.76,.83,fb(u+.13,vec2(4.,42.),3)),pt=ss(.72,.80,fb(u+.61,vec2(3.,5.),4));vec3 c=mix(vec3(.60,.565,.51),vec3(.80,.78,.735),n)*(.82+.25*d);c=mix(c,vec3(.045,.04,.038),clamp(ln*.9+pt,0.,1.));return S(c,.5+n*.15-ln*.4-pt*.5,.78,0.);`,
  },
  grass: {
    tile: 5,
    bump: 1.6,
    g: `float a=fb(u,vec2(130.,70.),3),b=fb(u,5.,5),d=fb(u+.4,24.,4);vec3 c=mix(vec3(.045,.058,.018),vec3(.155,.155,.052),a);c=mix(c,vec3(.23,.175,.075)*(.5+.7*a),ss(.42,.75,b)*.75);c=mix(c,vec3(.08,.05,.03),ss(.62,.75,d)*.5);vec3 w=wo(u,vec2(34.));float lf=step(.80,w.z)*ss(.30,.22,w.x);c=mix(c,mix(vec3(.38,.13,.025),vec3(.50,.30,.05),fract(w.z*37.))*(.55+.6*a),lf*.85);return S(c,a*.6+d*.3+lf*.25,.96,0.);`,
  },
  leaves: {
    tile: 3.5,
    bump: 2.2,
    g: `vec3 c=vec3(.05,.032,.02)*(.6+fb(u,30.,3));float h=.1*fb(u,40.,3);for(int i=0;i<4;i++){float k=float(i);vec2 n=vec2(15.+k*5.);vec2 q=u+vec2(k*.23,k*.41);vec3 w=wo(q,n);float r=.36+.10*sin(w.z*90.);float m=ss(r,r-.05,w.x)*step(.22+.1*k,w.z);float vein=ss(.03,.0,abs(w.x-r*.5))*.0;vec3 lc=mix(vec3(.15,.062,.02),mix(vec3(.42,.155,.03),vec3(.52,.32,.07),fract(w.z*53.)),fract(w.z*17.));c=mix(c,lc*(.45+.75*(1.-w.x/r))*(.8+.4*fb(u,80.,2)),m);h=mix(h,.25+.17*k+.25*(1.-w.x/r),m);}return S(c,h,.86,0.);`,
  },
  dirt: {
    tile: 4,
    bump: 1.6,
    g: `float a=fb(u,30.,5),b=fb(u,4.,5);vec3 w=wo(u,vec2(42.));float st=step(.62,w.z)*ss(.34,.26,w.x);vec3 c=mix(vec3(.10,.068,.042),vec3(.24,.175,.115),a*.6+b*.5);c=mix(c,vec3(.27,.25,.23)*(.5+.6*fract(w.z*31.)),st*.8);return S(c,a*.5+st*.6*(1.-w.x),.95,0.);`,
  },
  pebbles: {
    tile: 2.6,
    bump: 2.6,
    g: `vec3 w=wo(u,vec2(20.)),v=wo(u+.37,vec2(46.));float a=ss(.05,.28,w.y-w.x),b=ss(.05,.25,v.y-v.x);float big=step(.45,w.z);vec3 sc=mix(vec3(.13,.125,.12),vec3(.36,.33,.29),fract(w.z*23.)),sd=mix(vec3(.15,.125,.10),vec3(.30,.26,.21),v.z);vec3 c=mix(sd*(.3+.7*b),sc*(.35+.75*a),big*a);return S(c,mix(b*.4,.4+a*.7*(1.-w.x),big*a),.72,0.);`,
  },
  silt: {
    tile: 6,
    bump: 1.8,
    g: `float w=fb(u,3.,3);float r=.5+.5*sin((u.y*16.+w*3.4)*6.2831);float f=fb(u,60.,4),b=fb(u+.3,4.,5);vec3 c=mix(vec3(.135,.13,.105),vec3(.27,.255,.205),r*.35+f*.4+b*.3);vec3 q=wo(u,vec2(26.));c=mix(c,vec3(.4,.38,.33),step(.93,q.z)*ss(.2,.12,q.x));c=mix(c,vec3(.055,.085,.05),ss(.55,.8,b)*.55);return S(c,r*.55+f*.35,.92,0.);`,
  },
  plaster: { tile: 3, bump: 0.5, g: `float f=fb(u,46.,4),b=fb(u,3.,5);vec3 c=vec3(.84)*(.90+.12*f)*(.88+.18*b);return S(c,f*.6,.92,0.);` },
  damp: {
    tile: 4,
    bump: 0.9,
    g: `float f=fb(u,40.,4),b=fb(u,3.,6),k=ss(.46,.7,b);float cr=ss(.014,0.,abs(fb(u+.5,5.,5)-.5));vec3 c=vec3(.74,.74,.68)*(.85+.2*f);c=mix(c,vec3(.23,.25,.18),k*.75);c*=1.-.5*cr;return S(c,f*.5-k*.25-cr*.5,.9-.35*k,0.);`,
  },
  floral: {
    tile: 1.2,
    bump: 0.35,
    g: `float st=ss(.44,.46,abs(fract(u.x*4.)-.5));vec2 q=fract(u*vec2(4.,3.)+vec2(0.,.5*mod(floor(u.x*4.),2.)))-.5;q.x*=.75;float a=atan(q.y,q.x),r=length(q);float pe=ss(.02,.0,r-.115*(.72+.28*cos(a*5.)));float ce=ss(.035,.028,r);float le=ss(.02,.0,abs(r-.19)-.012)*step(.35,sin(a*2.+.6));float f=fb(u,60.,3),b=fb(u,3.,4);
   vec3 c=vec3(.80,.76,.66);c=mix(c,vec3(.62,.60,.50),st*.7);c=mix(c,vec3(.55,.30,.24),pe*.9);c=mix(c,vec3(.72,.55,.24),ce);c=mix(c,vec3(.32,.40,.28),le*.8);c*=(.9+.12*f)*(.85+.2*b);return S(c,f*.3,.93,0.);`,
  },
  stripes: {
    tile: 1.2,
    bump: 0.3,
    g: `float x=fract(u.x*6.);float a=ss(.48,.5,x)*ss(1.,.98,x),b2=ss(.02,.0,abs(x-.25)-.015);float f=fb(u,60.,3),b=fb(u,3.,4);vec3 c=mix(vec3(.85),vec3(.62),a);c=mix(c,vec3(.45),b2*.6);c*=(.9+.12*f)*(.86+.2*b);return S(c,f*.3,.93,0.);`,
  },
  carpet: {
    tile: 1.5,
    bump: 2.4,
    g: `float a=fb(u,vec2(120.),2),b=fb(u,vec2(50.,46.),3),d=fb(u,4.,4);vec3 c=vec3(.72)*(.45+.7*a)*(.75+.4*b)*(.85+.25*d);return S(c,a*.7+b*.6,1.,0.);`,
  },
  lino: {
    tile: 1.2,
    bump: 0.3,
    g: `vec2 q=u*4.,i=floor(q),f=fract(q);float ck=mod(i.x+i.y,2.);float g=ss(0.,.018,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float m=fb(u+i*.13,24.,5),d=fb(u,4.,4);vec3 c=mix(vec3(.63,.60,.51),vec3(.22,.33,.29),ck);c*=.8+.3*m;c*=.55+.45*g;c*=.82+.25*d;return S(c,g*.3,.26+.28*d,0.);`,
  },
  tile: {
    tile: 1.2,
    bump: 0.8,
    g: `vec2 q=u*8.,i=floor(q),f=fract(q);float g=ss(.02,.07,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float id=h1(mod(i,8.)),d=fb(u,5.,5);vec3 c=vec3(.80)*(.84+.18*id);c=mix(vec3(.24,.22,.19),c,g);c*=.80+.28*d;return S(c,g*.8,mix(.85,.20+.2*d,g),0.);`,
  },
  ceiling: {
    tile: 2.4,
    bump: 1.4,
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
    g: `float a=fb(u,9.,6),b=fb(u+.4,28.,5),d=fb(u+.8,3.,4);vec3 c=mix(vec3(.11,.045,.022),vec3(.38,.16,.06),a);c=mix(c,vec3(.22,.21,.19),ss(.58,.7,d)*.6);c*=.6+.6*b;return S(c,a*.7+b*.5,.88,.2);`,
  },
  fabric: {
    tile: 0.5,
    bump: 1.3,
    g: `vec2 q=u*44.;float a=sin(q.x*6.2831)*.5+.5,b=sin(q.y*6.2831)*.5+.5;float k=mod(floor(q.x)+floor(q.y),2.);float h=mix(a,b,k);float f=fb(u,6.,4);vec3 c=vec3(.80)*(.62+.42*h)*(.85+.25*f);return S(c,h*.7,.95,0.);`,
  },
  curtain: {
    tile: 1.6,
    bump: 2.8,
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
    g: `float a=fb(u,vec2(20.,60.),4),b=fb(u,4.,4);vec3 c=vec3(.50,.36,.215)*(.8+.3*a)*(.85+.2*b);return S(c,a*.3,.9,0.);`,
  },
};
const cache = new Map<string, { map: THREE.Texture; normalMap: THREE.Texture; orm: THREE.Texture; tile: number }>();
let R: THREE.WebGLRenderer,
  scene: THREE.Scene,
  cam: THREE.OrthographicCamera,
  quad: THREE.Mesh,
  RES = 1024;
export function initTextures(r: THREE.WebGLRenderer, res: number) {
  R = r;
  RES = res;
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
  const res = rc.res || RES;
  const m = new THREE.ShaderMaterial({
    uniforms: { uMode: { value: 0 }, uSeed: { value: kind.length * 1.7 }, uRes: { value: res }, uBump: { value: rc.bump } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: LIB + `S surf(vec2 u){u=fract(u);${rc.g}}` + MAIN,
    depthTest: false,
    depthWrite: false,
  });
  quad.material = m;
  const prev = R.getRenderTarget(),
    out: any = { tile: rc.tile };
  ['map', 'normalMap', 'orm'].forEach((k, i) => {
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
    R.setRenderTarget(rt);
    R.render(scene, cam);
    out[k] = rt.texture;
  });
  R.setRenderTarget(prev);
  m.dispose();
  cache.set(kind, out);
  return out;
}
/** wrap a canvas as a texture */
export function canvasTex(c: HTMLCanvasElement, o: { repeat?: boolean; srgb?: boolean; near?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (o.near) t.magFilter = THREE.NearestFilter;
  return t;
}

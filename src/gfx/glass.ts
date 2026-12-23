// Things you can look into: windows with a room behind them, paper lanterns with a flame inside, a pane with rain on it.
import * as THREE from 'three';
import type { Builder } from './builder';
import type { World } from '../core/world';
import { AIR, FOG_PARS, NOISE, U } from './materials';
/**
 * A room that is not there. `roomAt` follows the line of sight through the pane into a box with wallpaper, a floor, a lamp, a picture and a piece
 * of furniture, so everything in it shifts as you walk past. For a shader of your own: `vec3 roomAt(vec2 at, vec2 size, vec3 look, float n, float shop, vec3 lamp)`.
 * `at`: where on the pane, in meters, from its lower left corner; `size` of the pane; `look`: the line of sight as the pane sees it (x right, y up, z into the
 * room); `n`: which room; `shop` 0 a home, 1 a shop with goods on its shelves; `lamp`: color and strength of its light.
 */
export const ROOM = /* glsl */ `
vec3 pal_(float r){return r<.2?vec3(.74,.55,.30):r<.4?vec3(.46,.54,.40):r<.6?vec3(.66,.44,.38):r<.8?vec3(.40,.48,.56):vec3(.76,.68,.52);}
/* the wall of a shop, q in meters from its floor: shelves up to the ceiling, or a low shelf with pictures over it, or things on hangers with boxes below */
vec3 shelf_(vec2 q,float n,vec2 s){vec2 i=floor(q/s),f=fract(q/s);float r=ph_(i+n*7.),h=.35+.55*ph_(i+n*3.+9.),w=.28+.18*ph_(i+n+21.);vec3 c=mix(pal_(ph_(i*1.7+n)),pal_(ph_(vec2(n,3.3))),.45)*(.5+.9*r);if(r>.8)c=vec3(.85,.80,.66);
 float in_=step(abs(f.x-.5),w)*step(f.y,h);c=mix(vec3(.17,.11,.07),c*(.75+.4*step(abs(f.y-h*.55),h*.16)),in_);return mix(c,vec3(.40,.26,.15),step(.93,f.y));}
vec3 goods_(vec2 q,float n){float v=ph_(vec2(n,6.1)),z=ph_(vec2(n,2.9));vec3 wall=pal_(ph_(vec2(n,1.3)))*(.80+.10*step(.5,fract(q.x*3.)));vec2 s=vec2(.12+.16*z,.28+.20*fract(z*7.));
 if(v<.4)return shelf_(q,n,s);
 if(v<.72){if(q.y<1.22)return shelf_(q,n,vec2(s.x*1.3,.40));float w=.62+.3*z,i=floor(q.x/w);vec2 f=vec2(q.x-(i+.5)*w,q.y-1.72);float r=ph_(vec2(i,n));vec2 b=vec2(.14+.10*r,.20-.06*r),a=abs(f)-b;
  if(max(a.x,a.y)<.022)return max(a.x,a.y)<0.?mix(pal_(fract(r*5.3)),vec3(.86,.80,.66),step(.0,sin(f.y*40.+r*9.)*.5+f.x*6.))*.9:vec3(.24,.15,.09);return wall;}
 float w=.17+.09*z,i=floor(q.x/w),f=abs(fract(q.x/w)-.5),r=ph_(vec2(i,n+5.)),y=1.94-q.y,len=.55+.5*r;if(abs(y)<.018)return vec3(.55,.50,.42);
 if(y>0.&&y<len&&f<.14+.30*smoothstep(.02,.20,y)-.10*smoothstep(.2,.45,y)+.08*smoothstep(.45,1.,y))return pal_(ph_(vec2(i*1.7,n)))*(.55+.55*r)*(.75+.35*cos(f*14.));
 if(q.y<.5){vec2 g=vec2(.46,.25),e=floor(q/g),k=fract(q/g);float o=ph_(e+n);return mix(vec3(.12,.09,.07),mix(vec3(.46,.34,.21),pal_(o),.4*step(.6,o)),step(.04,min(min(k.x,1.-k.x)*1.8,min(k.y,1.-k.y))));}return wall;}
vec3 roomAt(vec2 at,vec2 size,vec3 look,float n,float shop,vec3 lamp){
 float a=ph_(vec2(n,1.3)),b=ph_(vec2(n,4.7)),e=ph_(vec2(n,9.1));vec3 d=look;d.z=max(d.z,.05);
 float D=mix(2.6+1.2*a,4.+1.4*a,shop),W=size.x*.5+mix(.5+.9*b,.35,shop),cx=size.x*.5+(b-.5)*.7*(1.-shop),y0=mix(-.82,-.42,shop),y1=max(size.y+.32,y0+2.5);
 vec3 p=vec3(at.x-cx,at.y,0.);float tx=((d.x>0.?W:-W)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?y1:y0)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=D/d.z,t=min(tx,min(ty,tz));vec3 h=p+d*t,N,c;
 vec3 pap=pal_(a),L=vec3((e-.5)*W*.9,mix(1.05,y1-.45,shop),D*mix(.58,.45,shop));
 if(t==tz){N=vec3(0.,0.,-1.);
  if(shop>.5)c=goods_(vec2(h.x+20.,h.y-y0),n);
  else{c=pap*(.9+.12*step(.5,fract(h.x*5.)));if(h.y<y0+.85)c=mix(vec3(.62,.56,.45),pap*.6,step(.5,b));if(abs(h.y-y0-.85)<.025)c=vec3(.5,.42,.32);
   vec2 q=abs(vec2(h.x-(.45-.9*b)*W,h.y-y0-1.55))-vec2(.20+.12*e,.16+.08*a);float fr=max(q.x,q.y);if(fr<.03)c=fr<0.?mix(vec3(.30,.36,.34),vec3(.62,.52,.38),smoothstep(-.2,.15,h.y-y0-1.5+.1*sin(h.x*9.))):vec3(.28,.17,.09);
   vec2 r=abs(vec2(h.x-(e<.5?-.62:.62)*W,h.y-y0-1.))-vec2(.40,1.);if(max(r.x,r.y)<0.)c=mix(vec3(.05,.035,.03),vec3(.36,.24,.15),step(-.06,max(r.x,r.y)));}}
 else if(t==ty){N=vec3(0.,-sign(d.y),0.);c=d.y>0.?vec3(.78,.72,.60):vec3(.42,.27,.16)*(.8+.3*ph_(vec2(floor(h.x*7.),n)))*(1.-.4*step(.93,fract(h.x*7.)));}
 else{N=vec3(-sign(d.x),0.,0.);c=shop>.5?goods_(vec2(h.z+20.,h.y-y0),n+3.):pap*(.9+.12*step(.5,fract(h.z*5.)))*(h.y<y0+.85?.72:1.);}
 vec3 l=L-h;float r2=dot(l,l);c*=lamp*(.16+1.25*max(dot(N,l)/sqrt(r2),0.)/(r2+.55)*1.5+.10/(r2+.2));
 /* the back of a sofa, or a counter with a till on it */
 float zf=D*mix(.72,.5,shop),tf=zf/d.z;if(tf<t){vec2 q=(p+d*tf).xy;float hy=y0+mix(.62+.25*e,.95,shop),w=W*mix(.42+.2*a,.82,shop),x=q.x-(a-.5)*W*.5*(1.-shop),top=hy+.05*(1.-shop)*cos(x/w*3.);
  if(abs(x)<w&&q.y<top)c=pal_(fract(e*3.7))*lamp*(.10+.22*smoothstep(-.12,.0,q.y-top));else if(shop>.5&&abs(q.x-W*.35)<.17&&q.y<hy+.26)c=vec3(.30,.27,.24)*lamp*.3;}
 /* the lamp itself */
 float tl=L.z/d.z;if(tl<t){vec2 q=(p+d*tl).xy-L.xy;if(shop<.5){float w=mix(.19,.10,clamp((q.y+.02)/.24,0.,1.));if(q.y>-.02&&q.y<.24&&abs(q.x)<w)c=lamp*vec3(1.9,1.45,.92)*(1.15-.4*q.y/.24)*(1.-.25*pow(abs(q.x)/w,3.));else if(q.y<=-.02&&abs(q.x)<.014)c=lamp*.05;}
  else for(int i=-1;i<=1;i++){vec2 v=q-vec2(float(i)*W*.55,.0);if(abs(v.x)<.13&&v.y>.0&&v.y<.10-.5*abs(v.x))c=lamp*vec3(.30,.36,.30);if(dot(v,v)<.0025)c=lamp*3.2;}}
 return c;}
`;
const VERT = `varying vec2 vU;varying vec3 vWP,vC;
#ifndef USE_COLOR
 #define NOCOL
#endif
void main(){vU=uv;
#ifdef USE_COLOR
 vC=color;
#else
 vC=vec3(1.);
#endif
 vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
 w=instanceMatrix*w;
#endif
 w=modelMatrix*w;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
/** a shader material that the light pool can dim like any other: it has a color */
const dimmable = (o: THREE.ShaderMaterialParameters, i: number) => {
  const c = new THREE.Color(1, 1, 1).multiplyScalar(i),
    m = new THREE.ShaderMaterial({ ...o, uniforms: { ...U, uC: { value: c }, ...o.uniforms } as any }) as THREE.ShaderMaterial & {
      color: THREE.Color;
    };
  m.color = c;
  return m;
};
const FRAME = `/* the pane's own axes and its size, found from how it lies in the picture */
 void pane(out vec2 at,out vec2 size,out vec3 look){vec3 p1=dFdx(vWP),p2=dFdy(vWP);vec2 u1=dFdx(vU),u2=dFdy(vU);float k=u1.x*u2.y-u2.x*u1.y;k=abs(k)<1e-12?1e-12:k;vec3 T=(p1*u2.y-p2*u1.y)/k,B=(p2*u1.x-p1*u2.x)/k;
  size=clamp(vec2(length(T),length(B)),vec2(.05),vec2(20.));T=normalize(T);B=normalize(B);vec3 rd=normalize(vWP-cameraPosition);at=fract(vU)*size;look=vec3(dot(rd,T),dot(rd,B),abs(dot(rd,cross(T,B))));}`;
const panes = new Map<string, ReturnType<typeof dimmable>>();
/**
 * Glass with a room behind it. Lay the panes with `pane()`, which gives each one its own room. `i` is how bright the lamp in there is;
 * give a material of its own (`own`) to a window whose lamp can be switched, and hand it to the light as `mesh`: it goes dark with it, and then shows the sky
 */
export function roomGlass(o: { shop?: boolean; i?: number; c?: any; curtain?: any; own?: string } = {}) {
  const k = JSON.stringify(o),
    old = panes.get(k);
  if (old) return old;
  const m = dimmable(
    {
      vertexColors: true,
      uniforms: { uL: { value: new THREE.Color(o.c ?? '#ffcf8c') }, uCu: { value: new THREE.Color(o.curtain ?? '#b0793a') } } as any,
      defines: { ...(o.shop ? { SHOP: 1 } : {}), ...(o.curtain ? { CURTAIN: 1 } : {}) },
      vertexShader: VERT,
      fragmentShader: `varying vec2 vU;varying vec3 vWP,vC;uniform vec3 uC,uL,uCu;uniform samplerCube tSky;uniform float uExpo;${FOG_PARS}${NOISE}${ROOM}${FRAME}
       void main(){vec2 at,size;vec3 look;pane(at,size,look);float n=floor(vU.x)+.5;vec3 L=uC*uL*vC,c;
       #ifdef SHOP
        c=roomAt(at,size,look,n,1.,L);
       #else
        c=roomAt(at,size,look,n,0.,L);
       #endif
       #ifdef CURTAIN
        /* cloth to the left and right, a hand's breadth behind the glass, with the lamp shining through */
        {float t=.07/max(look.z,.12),x=(at.x+look.x*t)/size.x,y=(at.y+look.y*t)/size.y,op=.24+.10*ph_(vec2(n,2.))+.05*(1.-y),e=min(x,1.-x),f=.5+.5*sin(e*size.x*62.+sin(y*5.+n)*.8);float in_=max(step(e,op),step(.90+.012*sin(x*size.x*40.),y));c=mix(c,uCu*L*(.30+.34*f)*(.75+.5*y),in_);}
       #endif
        vec3 r=reflect(normalize(vWP-cameraPosition),normalize(cross(dFdx(vWP),dFdy(vWP))));r.y=abs(r.y)+.02;float F=.045+.95*pow(1.-look.z,5.);vec2 q=at/size;float dirt=.012*pv_(vWP.xy*9.+vWP.z*7.)+.02*smoothstep(.12,.0,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
        c=mix(c+dirt*(uC*uL*.3+.15),textureLod(tSky,r,1.).rgb,F);gl_FragColor=vec4(mix(fogApply(c,vWP),c,.16),1.);}`,
    },
    o.i ?? 1.3,
  );
  panes.set(k, m);
  return m;
}
/** a pane, standing at x, y (its middle), z and looking along +z, with room number `n` behind it */
export function pane(b: Builder, x: number, y: number, z: number, w: number, h: number, n: number) {
  const g = b.g,
    a = g.u.length / 2;
  b.pic(x, y, z, w, h);
  for (let i = a; i < g.u.length / 2; i++) g.u[i * 2] = Math.min(0.9995, Math.max(0.0005, g.u[i * 2])) + (Math.abs(Math.round(n)) % 900);
}
/**
 * Paper with a flame in it: brightest where the flame is, darker and redder towards the edge and the ribs, breathing a little. When it is out
 * it is colored paper in whatever light there is. Works on anything whose uv runs round (x) and up (y): a lathe, a sphere, a box. `map` is painted on
 * the paper (names); with `cells` it is a sheet and every instance says which part is its own (`aCell`). Instances may also have a color and `aOn`, 0 to 1
 */
export function paperLantern(
  o: { map?: THREE.Texture; cells?: [number, number]; i?: number; ribs?: number; c?: any; sway?: number; on?: boolean } = {},
) {
  return dimmable(
    {
      side: THREE.DoubleSide,
      uniforms: { uMap: { value: o.map || null }, uPa: { value: new THREE.Color(o.c ?? '#f0b060') } } as any,
      defines: {
        RIBS: (o.ribs ?? 8).toFixed(1),
        SWAY: (o.sway ?? 0.1).toFixed(3),
        ...(o.map ? { MAP: 1 } : {}),
        ...(o.cells ? { CELLS: `vec2(${o.cells[0].toFixed(1)},${o.cells[1].toFixed(1)})` } : {}),
        ...(o.on ? { ONS: 1 } : {}),
      },
      vertexShader: `varying vec2 vU,vM;varying vec3 vWP,vN,vP,vL;varying float vK;uniform float uTime,uWind,uGust;${AIR}
       #ifdef CELLS
        attribute vec2 aCell;
       #endif
       #ifdef ONS
        attribute float aOn;
       #endif
       void main(){vU=uv;vM=uv;
       #ifdef CELLS
        vM=(uv+aCell)/CELLS;
       #endif
        vec3 p=position,n=normal;vec4 at=vec4(0.,0.,0.,1.);vP=vec3(1.);
       #ifdef USE_INSTANCING
        at=instanceMatrix[3];
        #ifdef USE_INSTANCING_COLOR
         vP=instanceColor;
        #endif
       #endif
        float ph=dot(at.xyz,vec3(1.7,2.3,2.9)),t=uTime*1.35+ph,g=SWAY*(uWind*.8+uGust*2.2);p.xz+=(.42-p.y)*g*vec2(sin(t)+.4*sin(t*2.3),.5*sin(t*1.3));
        vK=.90+.07*sin(uTime*7.3+ph*9.)+.05*sin(uTime*13.1+ph*5.);
       #ifdef ONS
        vK*=aOn;
       #endif
        vec4 w=vec4(p,1.);
       #ifdef USE_INSTANCING
        w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
       #endif
        w=modelMatrix*w;vWP=w.xyz;vN=normalize(mat3(modelMatrix)*n);vL=airLight(vWP);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 vU,vM;varying vec3 vWP,vN,vP,vL;varying float vK;uniform vec3 uC,uPa,uSunC;uniform sampler2D uMap;${FOG_PARS}${NOISE}
       void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vWP);if(dot(N,V)<0.)N=-N;float nv=dot(N,V),y=vU.y,rb=abs(fract(y*RIBS)-.5)*2.,rib=smoothstep(.72,1.,rb),fib=pv_(vec2(vU.x*90.,y*22.))*.6+pv_(vU*vec2(260.,190.))*.4;
        vec3 pa=uPa*vP,ink=vec3(1.);
       #ifdef MAP
        ink=texture2D(uMap,vM).rgb;
       #endif
        /* the flame sits low; paper that is looked at straight lets the most of it through */
        float h=exp(-pow((y-.36)/.30,2.))*(.35+.65*pow(nv,1.5))*(.86+.22*fib);vec3 fire=mix(vec3(.80,.17,.03),mix(vec3(1.,.50,.13),vec3(1.,.86,.55),smoothstep(.45,.95,h)),smoothstep(.02,.5,h));
        vec3 c=pa*fire*(.30+1.75*h)*(1.-.45*rib)*vK*uC*ink;
        /* and the light that falls on it from outside */
        c+=mix(pa,vec3(.86,.80,.68),.38)*ink*(vL*.42+uSunC*(.26+.62*max(dot(N,uSunDir),0.))*.32)*(.93+.07*fib)*(1.-.22*rib)*(.86+.14*nv);gl_FragColor=vec4(mix(fogApply(c,vWP),c,.12),1.);}`,
    },
    o.i ?? 1.5,
  );
}
/** a pane with rain running down it, to be laid over a window. When it rains, `wetPanes` does that by itself */
export function wetPane(k = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uK: { value: k } } as any,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: VERT,
    fragmentShader: `varying vec2 vU;varying vec3 vWP,vC;uniform float uTime,uK;uniform vec3 uAmb;uniform samplerCube tSky;${FOG_PARS}${NOISE}${FRAME}
     /* a drop is a small lens: the sky stands at its foot, the ground at its head */
     vec3 drop(vec2 p,vec2 c,float r){vec2 d=(p-c)/r;d.y*=d.y>0.?.72:1.;float l=dot(d,d);return l<1.?vec3(d,sqrt(1.-l)):vec3(0.);}
     void main(){vec2 at,size;vec3 look;pane(at,size,look);vec3 q=vec3(0.);float tr=0.;
      {vec2 g=vec2(.021,.024),i=floor(at/g);float r=ph_(i),t=fract(r*13.+uTime*.03);if(r>.45)q=drop(at,(i+.5+(vec2(ph_(i+3.),ph_(i+7.))-.5)*.5)*g,.0035+.0055*r*(1.-t));}
      for(int k=0;k<2;k++){float w=k==0?.085:.052,i=floor(at.x/w),r=ph_(vec2(i,float(k)*7.+3.)),v=.035+.09*r,s=uTime*v+r*9.,y=fract(-s/ (size.y+.3))*(size.y+.3)-.1;y+=.02*sin(s*21.)*r;float x=(i+.5+.28*sin(at.y*17.+r*30.)*.6+.2*(r-.5))*w;vec3 d=drop(at,vec2(x,y),.0085+.004*r);if(d.z>0.)q=d;float dx=abs(at.x-x);if(at.y>y&&at.y<y+.55)tr=max(tr,smoothstep(.005,.0015,dx)*(1.-(at.y-y)/.55));}
      float a=q.z>0.?.30+.55*(1.-q.z):.10*tr;if(a<.01)discard;vec3 sky=textureLod(tSky,normalize(vec3(q.x*.5,.25-q.y*.6,1.)),2.).rgb;vec3 c=mix(sky*.18,sky*1.25,smoothstep(.35,-.75,q.y));c+=pow(max(dot(q,normalize(vec3(-.4,.55,.7))),0.),40.)*(.6+sky);
      gl_FragColor=vec4(fogApply(c,vWP),a*uK);}`,
  });
}
let wet: THREE.ShaderMaterial | null = null;
/**
 * Drops on every window in the level. The rain calls this itself (`motes` with `kind: 'rain'`), once, and then the function it gets back on every
 * frame: a drop is as large as a pea, so only the panes near the camera are drawn a second time.
 */
export function wetPanes(w: World) {
  const all: { q: THREE.Mesh; s: THREE.Sphere }[] = [],
    found: THREE.Mesh[] = [];
  w.scene.traverse((o: any) => {
    if (o.isMesh && !o.isInstancedMesh && /^(shopglass|glassdark)$/.test(o.material?.name || '')) found.push(o);
  });
  wet ||= wetPane();
  for (const o of found) {
    const q = new THREE.Mesh(o.geometry, wet);
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    q.renderOrder = 3;
    q.visible = false;
    q.userData.noMirror = true;
    o.add(q);
    all.push({ q, s: o.geometry.boundingSphere!.clone().applyMatrix4(o.matrixWorld) });
  }
  return (p: THREE.Vector3) => {
    for (const a of all) a.q.visible = a.s.center.distanceTo(p) < a.s.radius + 8;
  };
}

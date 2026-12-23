// Water that is really a mirror: the lake on a windless evening, the lake at the end of the road, and what the rain left on Main Street.
import * as THREE from 'three';
import { FOG_PARS, U } from '../../gfx/materials';
import { Mirror } from './film';

const RINGS = 5;
export interface Water {
  mesh: THREE.Mesh;
  mirror: Mirror;
  u: Record<string, { value: any }>;
  /** a ring runs outward from x, z. It was born at `t0` (in the time given to `at`) */
  ring(i: number, x: number, z: number, t0: number, amp?: number): void;
  /** the time the rings go by */
  at(t: number): void;
}
const NOISE = /* glsl */ `
float h_(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* value noise with its slope: x is the height, yz the slope */
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);float a=h_(i),b=h_(i+vec2(1,0)),c=h_(i+vec2(0,1)),d=h_(i+vec2(1,1));
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
float n_(vec2 p){return nd(p).x;}
`;
const RING = /* glsl */ `
uniform vec4 uRing[${RINGS}];uniform float uClock,uRV;
/* slope of the rings at p, and how much of a crest there is */
vec3 rings(vec2 p){vec3 s=vec3(0.);for(int i=0;i<${RINGS};i++){vec4 r=uRing[i];float a=uClock-r.z;if(a<=0.||r.w<=0.)continue;vec2 d=p-r.xy;float l=length(d)+1e-4,R=uRV*a*(1.-.055*min(a,6.)),w=.05+.055*a;float x=(l-R)/w;
 if(abs(x)>5.)continue;float e=exp(-x*x*.5*(x>0.?1.6:.55));float k=r.w*e*(1./(1.+.42*a))*smoothstep(0.,.12,a);float c=cos(x*2.4);s.xy+=d/l*k*sin(x*2.4+.4);s.z+=k*max(c,0.);}
 return s;}
`;
/** open water. `y` is the level, `size` how far it goes */
export function still(
  y: number,
  size: [w: number, d: number],
  o: {
    deep: any;
    /** how much the surface moves: 1 is a windless evening */
    calm?: number;
    taps?: number;
    /** how fast rings run, metres a second */
    speed?: number;
    res?: number;
    gain?: number;
    at?: [x: number, z: number];
    /** where the ground goes under (z) and how steeply: there you can see the bottom */
    bed?: [z: number, slope: number];
  },
): Water {
  const mirror = new Mirror(y, o.res ?? 0.5);
  const u: Record<string, { value: any }> = {
    ...(U as any),
    tR: mirror.T,
    uM: mirror.M,
    uF: mirror.F,
    uD: { value: new THREE.Color(o.deep) },
    uCalm: { value: o.calm ?? 1 },
    uGain: { value: o.gain ?? 1 },
    uClock: { value: 0 },
    uRV: { value: o.speed ?? 2.4 },
    uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uBed: { value: new THREE.Vector2(o.bed?.[0] ?? -1e4, o.bed?.[1] ?? 1) },
  };
  const T = o.taps ?? 9;
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: !!o.bed,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;uniform float uTime,uCalm,uGain;uniform sampler2D tR;uniform mat4 uM;uniform vec2 uF,uBed;uniform vec3 uD;${FOG_PARS}${NOISE}${RING}
    void main(){vec2 p=vWP.xz;vec3 V=cameraPosition-vWP;float ds=length(V);V/=ds;vec2 h=normalize(V.xz+1e-5);float t=uTime;
     /* long lazy swells, then the small shiver on top; far away only their average is left */
     float far=1./(1.+ds*.02);
     vec2 g=nd(p*.21+vec2(t*.05,t*.09)).yz*.0075+nd(p*.83+vec2(-t*.12,t*.17)).yz*.011*far;
     float gust=smoothstep(.42,.75,n_(p*.045+vec2(t*.02,-t*.013)));
     g+=(nd(p*3.1+vec2(t*.5,-t*.41)).yz*.009+nd(p*7.3+vec2(-t*.9,t*.77)).yz*.006)*far*(.35+1.5*gust);g*=uCalm;
     vec3 ri=rings(p);g+=ri.xy*.34;
     float al=dot(g,h),ac=dot(g,vec2(-h.y,h.x));vec3 N=normalize(vec3(-g.x,1.,-g.y));
     float fr=.02+.98*pow(1.-clamp(dot(N,V),0.,1.),5.);
     vec4 q=uM*vec4(vWP,1.);vec2 uv=q.xy/q.w+vec2(ac*2.*max(V.y,.05),-al*2.)*uF;
     float sg=(.0045+.0075*gust+.00011*min(ds,140.))*uCalm*2.*uF.y;vec3 r=vec3(0.);float w=0.,j=h_(gl_FragCoord.xy+fract(t)*17.)-.5;
     for(int i=0;i<${T};i++){float x=(float(i)+.5+j)/${T}.*2.-1.;float k=exp(-x*x*2.);vec2 v=uv+vec2(.10*x*sin(float(i)*2.4)*uF.x/uF.y,x*2.2)*sg;r+=min(texture2D(tR,clamp(v,.002,.998)).rgb,vec3(30.))*k;w+=k;}
     r/=w;float dp=max(0.,(p.y-uBed.x)*uBed.y),cl=1.-exp(-dp*1.5),ed=smoothstep(0.,.03,dp);vec3 c=fogApply(uD,vWP)*(1.-fr)*cl+r*fr*uGain;c+=r*ri.z*.10;gl_FragColor=vec4(c*ed,(fr+(1.-fr)*cl)*ed);}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1], 1, 1), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(o.at?.[0] ?? 0, y, o.at?.[1] ?? 0);
  mesh.renderOrder = 1;
  mirror.not.push(mesh);
  return { mesh, mirror, u, ring: (i, x, z, t0, amp = 1) => u.uRing.value[i].set(x, z, t0, amp), at: (t) => (u.uClock.value = t) };
}
/** a wet road: puddles that mirror, and tarmac that only shines. Lies just above the road it is on */
export function wetRoad(
  y: number,
  size: [w: number, d: number],
  o: { res?: number; at?: [x: number, z: number]; hero?: [x: number, z: number, r: number]; taps?: number },
): Water {
  const mirror = new Mirror(y, o.res ?? 0.5),
    hero = o.hero || [0, -999, 1];
  const u: Record<string, { value: any }> = {
    ...(U as any),
    tR: mirror.T,
    uM: mirror.M,
    uF: mirror.F,
    uClock: { value: 0 },
    uRV: { value: 1.5 },
    uHero: { value: new THREE.Vector3(hero[0], hero[1], hero[2]) },
    uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 0)) },
  };
  const T = o.taps ?? 9;
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;uniform float uTime;uniform sampler2D tR;uniform mat4 uM;uniform vec2 uF;uniform vec3 uHero;${FOG_PARS}${NOISE}${RING}
    void main(){vec2 p=vWP.xz;vec3 V=cameraPosition-vWP;float ds=length(V);V/=ds;
     float n=n_(p*.42)*.55+n_(p*1.1+3.)*.3+n_(p*3.7+9.)*.15;vec2 hd=(p-uHero.xy)*vec2(.72,1.);float hr=length(hd)/uHero.z+.22*(n_(p*1.6+5.)-.5)+.08*(n_(p*6.)-.5);
     float pud=max(smoothstep(.60,.66,n),smoothstep(1.,.93,hr));
     vec2 g=nd(p*1.4+vec2(uTime*.2,uTime*.13)).yz*.0022;vec3 ri=rings(p);g+=ri.xy*.30*pud;
     /* rough stones under the wet: a wide, broken shine */
     vec2 gr=(nd(p*38.).yz*.012+nd(p*91.).yz*.008);g+=gr*(1.-pud);
     vec2 h=normalize(V.xz+1e-5);float al=dot(g,h),ac=dot(g,vec2(-h.y,h.x));vec3 N=normalize(vec3(-g.x,1.,-g.y));
     float fr=.03+.97*pow(1.-clamp(dot(N,V),0.,1.),5.);
     vec4 q=uM*vec4(vWP,1.);vec2 uv=q.xy/q.w+vec2(ac*2.*max(V.y,.05),-al*2.)*uF;
     float sg=mix(.05,.0012,pud)*2.*uF.y;vec3 r=vec3(0.);float w=0.,j=h_(gl_FragCoord.xy+fract(uTime)*17.)-.5;
     for(int i=0;i<${T};i++){float x=(float(i)+.5+j)/${T}.*2.-1.;float k=exp(-x*x*2.);vec2 v=uv+vec2(.22*x*sin(float(i)*2.4)*uF.x/uF.y,x*1.6)*sg;r+=min(texture2D(tR,clamp(v,.002,.998)).rgb,vec3(30.))*k;w+=k;}
     r/=w;float a=mix(.34,1.,pud);float k=mix(fr*.8+.03,min(1.,fr*1.5+.14),pud);
     vec3 c=mix(vec3(.004,.005,.006),r,k)*a;c+=r*ri.z*.12;float al2=mix(.18,.94,pud);
     float e=1.-smoothstep(34.,60.,ds);gl_FragColor=vec4(c*e,al2*e);}`,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1], 1, 1), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(o.at?.[0] ?? 0, y, o.at?.[1] ?? 0);
  mesh.renderOrder = 1;
  mirror.not.push(mesh);
  return { mesh, mirror, u, ring: (i, x, z, t0, amp = 1) => u.uRing.value[i].set(x, z, t0, amp), at: (t) => (u.uClock.value = t) };
}

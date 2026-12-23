// The screen, the beam and what drifts in it. Both houses are lit by the same lamp, and that is meant literally: there is one light with one
// shadow in it, and it stands in the Lyric. The Vista asks it too. So whoever walks through the beam down there is seen on the screen up here.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { FOG_PARS, U } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, rng } from '../../core/util';
import type { Show } from './film';
import { HALL, LENS, PICTURE } from './plan';
const NOISE = `float h_(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n_(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h_(i),h_(i+vec3(1,0,0)),f.x),mix(h_(i+vec3(0,1,0)),h_(i+vec3(1,1,0)),f.x),f.y),mix(mix(h_(i+vec3(0,0,1)),h_(i+vec3(1,0,1)),f.x),mix(h_(i+vec3(0,1,1)),h_(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ign_(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
/** is the lamp in sight from here? 1 = yes */
const SEEN = `uniform highp sampler2DShadow tSh;uniform mat4 uSh;uniform float uShOn;uniform vec3 uOff;
float seen(vec3 p,float r,int n,float a){if(uShOn<.5)return 1.;vec4 q=uSh*vec4(p+uOff,1.);if(q.w<=0.)return 1.;q.xyz/=q.w;if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.||q.z>=1.)return 1.;
 float s=0.;for(int i=0;i<n;i++){float t=a*6.2831+float(i)*2.39996;float k=sqrt((float(i)+.5)/float(n))*r;s+=texture(tSh,vec3(q.xy+vec2(cos(t),sin(t))*k,q.z-.0009));}return s/float(n);}`;
/* the cloth: three widths sewn together, and the corner somebody mended before the move. It is the same cloth in both houses */
let _cloth: THREE.Texture | null = null;
const cloth = () => {
  if (_cloth) return _cloth;
  const [c, g] = canvas(512, 384),
    r = rng(1938);
  g.fillStyle = '#f0f0f0';
  g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.02)' : 'rgba(255,255,255,.05)';
    g.fillRect(r() * 512, r() * 384, r.r(1, 4), r.r(10, 70));
  }
  g.strokeStyle = 'rgba(0,0,0,.10)';
  g.lineWidth = 1.4;
  for (const x of [171, 341]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 384);
    g.stroke();
  }
  /* the mended corner: a neat square of a slightly different white, sewn on with small stitches */
  g.save();
  g.translate(434, 62);
  g.rotate(0.05);
  g.fillStyle = 'rgba(0,0,0,.055)';
  g.fillRect(-30, -24, 60, 48);
  g.strokeStyle = 'rgba(0,0,0,.34)';
  g.setLineDash([4, 4]);
  g.lineWidth = 1.6;
  g.strokeRect(-30, -24, 60, 48);
  g.restore();
  return (_cloth = canvasTex(c));
};
/** a machine that wants less to do (`q=low`): people with fewer corners, fewer trees behind the fence */
export const lean = () => (E.q?.dens ?? 1) < 0.6;
/**
 * The beam passes a good metre and a half over the heads of the front row. What can never reach up into it need not be drawn a second time for its
 * shadows: everything that came with the house, and the people in it. Whoever walks over the stage can, and is
 */
export function under<T extends THREE.Mesh>(m: T): T {
  const im = m as unknown as THREE.InstancedMesh,
    inst = im.isInstancedMesh,
    g = m.geometry;
  let n = 0,
    a = 0;
  m.onBeforeShadow = (_r, _o, _c, from) => {
    if (from !== E.pool?.key.shadow.camera) return;
    if (inst) ((n = im.count), (im.count = 0));
    else ((a = g.drawRange.start), (n = g.drawRange.count), g.setDrawRange(0, -1));
  };
  m.onAfterShadow = (_r, _o, _c, from) => {
    if (from !== E.pool?.key.shadow.camera) return;
    if (inst) im.count = n;
    else g.setDrawRange(a, n);
  };
  return m;
}
export interface Lit {
  /** put this into every frame; both houses share it */
  up(): void;
  uniforms: Record<string, { value: any }>;
}
/** what every screen and every beam of one show has in common */
export function lamp(show: Show): Lit {
  const u = {
    tF: { value: show.tex },
    tLo: { value: show.loTex },
    uOn: { value: 1 },
    tSh: { value: null as any },
    uSh: { value: new THREE.Matrix4() },
    uShOn: { value: 0 },
  };
  return {
    uniforms: u,
    up() {
      u.uOn.value = show.on;
      const k = E.pool?.key;
      u.tSh.value = k?.shadow.map?.depthTexture ?? null;
      if (k) u.uSh.value.copy(k.shadow.matrix);
    },
  };
}
const VS =
  'varying vec3 vWP;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
/** a screen: cloth, whatever is on it, and the shadows of whoever is in the way. `off`: how far this house is from the one the lamp stands in */
export function screen(l: Lit, o: { w: number; h: number; off?: THREE.Vector3; gain?: number; shadows?: boolean; amb?: THREE.Color }) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      ...l.uniforms,
      tCl: { value: cloth() },
      uOff: { value: o.off || new THREE.Vector3() },
      uGain: { value: o.gain ?? 1.5 },
      uAmb: { value: o.amb || new THREE.Color(0, 0, 0) },
    } as any,
    vertexShader: VS,
    fragmentShader: `varying vec3 vWP;varying vec2 vU;uniform sampler2D tF,tCl;uniform float uOn,uGain;uniform vec3 uAmb;${FOG_PARS}${NOISE}${o.shadows === false ? 'uniform vec3 uOff;' : SEEN}
     void main(){vec3 c=texture2D(tF,vU).rgb;float w=texture2D(tCl,vU).r;
      float s=${o.shadows === false ? '1.' : 'seen(vWP,.0055,7,ign_(gl_FragCoord.xy))'};
      vec2 e=abs(vU-.5)*2.;float v=1.-.18*dot(e,e);
      gl_FragColor=vec4(fogApply((uAmb+c*uOn*uGain*(.035+.965*s)*v)*w,vWP),1.);}`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), m);
  q.castShadow = q.receiveShadow = false;
  return q;
}
/** the light on its way from the wall to the screen, with the picture in it */
export function beam(
  l: Lit,
  o: { lens: THREE.Vector3; x: number; y: number; w: number; h: number; z: number; off?: THREE.Vector3; k?: number; steps?: number },
) {
  const L = o.lens,
    zs = o.z - 0.04,
    f = (z: number) => (z - L.z) / (o.z - L.z),
    P: number[] = [];
  for (const z of [L.z + 0.05, zs])
    for (const [sx, sy] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ])
      P.push(L.x + (o.x + (sx * o.w) / 2 - L.x) * f(z), L.y + (o.y + sy * o.h - L.y) * f(z), z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(16), 2));
  g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      ...l.uniforms,
      uOff: { value: o.off || new THREE.Vector3() },
      uL: { value: L.clone() },
      uR: { value: new THREE.Vector4(o.x - o.w / 2, o.y, o.w, o.h) },
      uZ: { value: o.z },
      uK: { value: o.k ?? 1 },
    } as any,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    defines: { N: o.steps ?? 12 },
    vertexShader:
      'varying vec3 vWP;varying vec3 vO;void main(){vec4 w=modelMatrix*vec4(position,1.);vO=modelMatrix[3].xyz;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;varying vec3 vO;uniform sampler2D tLo;uniform float uOn,uK,uZ,uTime,uDeep;uniform vec3 uL;uniform vec4 uR;${FOG_PARS}${NOISE}${SEEN}
     void clip_(float a,float b,inout vec2 t){if(abs(b)<1e-6){if(a<0.)t.y=-1.;return;}float q=-a/b;if(b>0.)t.x=max(t.x,q);else t.y=min(t.y,q);}
     void main(){if(uOn<.004)discard;vec3 ro=cameraPosition-vO-uL,wp=vWP-vO-uL,rd=wp-ro;float ln=length(rd);rd/=ln;float Z=uZ-uL.z;
      vec4 k=vec4(uR.x-uL.x,uR.y-uL.y,uR.x+uR.z-uL.x,uR.y+uR.w-uL.y)/Z;vec2 t=vec2(0.,ln);
      clip_(ro.x-k.x*ro.z,rd.x-k.x*rd.z,t);clip_(k.z*ro.z-ro.x,k.z*rd.z-rd.x,t);clip_(ro.y-k.y*ro.z,rd.y-k.y*rd.z,t);clip_(k.w*ro.z-ro.y,k.w*rd.z-rd.y,t);
      clip_(ro.z-.06,rd.z,t);if(t.y<=t.x)discard;
      float dt=(t.y-t.x)/float(N),j=ign_(gl_FragCoord.xy);vec3 s=vec3(0.);
      for(int i=0;i<N;i++){vec3 p=ro+rd*(t.x+(float(i)+j)*dt);vec2 u=(p.xy/max(p.z,.02)*Z+uL.xy-uR.xy)/uR.zw;vec2 e=smoothstep(vec2(0.),vec2(.05),u)*smoothstep(vec2(0.),vec2(.05),1.-u);
       vec3 c=texture2D(tLo,u).rgb;float d=p.z;float a=.32+1.25*pow(n_(p*1.15+vec3(uTime*.07,-uTime*.045,uTime*.03)),2.2)+.35*n_(p*4.1-vec3(0.,uTime*.11,uTime*.06));
       s+=c*a*e.x*e.y*seen(p+uL+vO,.004,1,j)/(.34+.6*d+.055*d*d);}
      s*=dt*uOn*uK*(1.+.55*uDeep);float fo=dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);gl_FragColor=vec4(s*(1.-fo*.45),1.);}`,
  });
  const q = new THREE.Mesh(g, m);
  q.frustumCulled = false;
  q.renderOrder = 5;
  return q;
}
/** small things that hang in the hall and light up when they come into the beam: dust, silt, ticket stubs */
export function drift(
  l: Lit,
  n: number,
  o: {
    lens: THREE.Vector3;
    x: number;
    y: number;
    w: number;
    h: number;
    z: number;
    box: number[];
    size: number;
    c: any;
    kind: 'dust' | 'stub';
    amb?: number;
    fall?: number;
    seed?: number;
  },
) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    r = rng(o.seed ?? n),
    a = new Float32Array(n * 4);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  for (let i = 0; i < n * 4; i++) a[i] = r();
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const [x0, y0, z0, x1, y1, z1] = o.box;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      ...l.uniforms,
      uL: { value: o.lens.clone() },
      uR: { value: new THREE.Vector4(o.x - o.w / 2, o.y, o.w, o.h) },
      uZ: { value: o.z },
      uB0: { value: new THREE.Vector3(x0, y0, z0) },
      uB1: { value: new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0) },
      uC: { value: new THREE.Color(o.c) },
      uSz: { value: o.size },
      uA: { value: o.amb ?? 0.05 },
      uFa: { value: o.fall ?? 0.03 },
    } as any,
    transparent: true,
    depthWrite: o.kind === 'stub',
    side: THREE.DoubleSide,
    blending: o.kind === 'dust' ? THREE.AdditiveBlending : THREE.NormalBlending,
    defines: o.kind === 'dust' ? { DUST: 1 } : {},
    vertexShader: `attribute vec4 aR;uniform vec3 uB0,uB1,uL;uniform vec4 uR;uniform float uZ,uTime,uSz,uFa;varying vec2 vU;varying float vI;varying vec2 vF;varying vec3 vWP;varying float vS;
     void main(){vec3 p=aR.xyz*uB1;p.y-=uTime*uFa*(.5+aR.w);p+=vec3(.22*sin(uTime*(.21+.2*aR.x)+aR.w*40.),.1*sin(uTime*(.3+aR.z*.2)+aR.y*30.),.22*cos(uTime*(.17+.2*aR.y)+aR.x*50.));p=mod(p,uB1)+uB0;
      vec3 d=p-uL;float z=max(d.z,.05);vF=(d.xy/z*(uZ-uL.z)+uL.xy-uR.xy)/uR.zw;vI=(d.z>.06&&vF.x>0.&&vF.x<1.&&vF.y>0.&&vF.y<1.)?1.:0.;vU=uv;
      vec4 w=modelMatrix*vec4(p,1.);
      #ifdef DUST
       float s=uSz*(.4+aR.w);vS=.5+.5*sin(uTime*(1.+aR.x*2.)+aR.y*20.);vec4 v=viewMatrix*w;v.xy+=position.xy*s;vWP=w.xyz;gl_Position=projectionMatrix*v;
      #else
       float a=uTime*(.3+.5*aR.x)+aR.y*20.,b=uTime*(.25+.4*aR.z)+aR.x*20.;vec3 q=vec3(position.x*uSz,position.y*uSz*.55,0.);q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),0.);q=vec3(q.x,q.y*cos(b),q.y*sin(b));vS=abs(sin(b))*.6+.4;w.xyz+=q;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
      #endif
     }`,
    fragmentShader: `varying vec2 vU,vF;varying float vI,vS;varying vec3 vWP;uniform sampler2D tLo;uniform vec3 uC;uniform float uOn,uA;${FOG_PARS}
     void main(){vec3 c=texture2D(tLo,clamp(vF,0.,1.)).rgb*uOn*vI;
     #ifdef DUST
      float a=smoothstep(.5,0.,length(vU-.5));a*=a;vec3 s=uC*(uA+c*1.7)*a*vS;float f=dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);gl_FragColor=vec4(s*(1.-f),1.);
     #else
      vec2 e=abs(vU-.5);if(e.x>.47+.03*sin(vU.y*60.))discard;float ink=step(.3,e.y)*.35+step(abs(e.x-.33),.012)*.4;gl_FragColor=vec4(fogApply(uC*(1.-ink)*(uA+c*1.6)*vS,vWP),1.);
     #endif
     }`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 6;
  return me;
}
export { HALL, LENS, PICTURE };

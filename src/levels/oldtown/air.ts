// Depth, light and air: the water ceiling, the beams, the fish, the boat that goes over like a cloud, silt under your feet.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { E } from '../../core/engine';
import { U, FOG_PARS, mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { motes, mist } from '../../gfx/fx';
import { lake } from '../../gfx/sky';
import { A } from '../../core/audio';
import * as X from '../../kit/ext';
import { clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import type { OldV, Town } from './common';
/** the lake's surface seen from the bottom of the street */
export const CEIL = 26;
const deepEnv = (o: any = {}): Env => ({
  deep: true,
  silt: 0.2,
  bg: '#1f606a',
  fog: { c: '#1f606a', sun: '#5cb8a6', d: 0.0205, k: 0.012, y: 0, max: 0.965 },
  sun: { c: '#c8f2e2', i: 2.1, dir: [0.16, 0.86, 0.42] },
  hemi: { s: '#7cc4be', g: '#33463e', i: 1.15 },
  env: 0.4,
  caus: '#4c9c8c',
  wind: 1.5,
  rim: '#3f9088',
  amb: 'deep',
  surface: 'silt',
  post: { stock: 'lake', exposure: 1.12, bloom: 0.7, sat: 1.04, contrast: 1.06, shadow: '#5c868a', high: '#a09268', vig: 0.5, ca: 0.0014 },
  ...o,
});
export const ENV: Record<OldV, Env> = {
  bell: {
    sky: {
      top: '#33507e',
      mid: '#c58f7c',
      low: '#ffc27a',
      sun: [-0.86, 0.2, 0.46],
      sunCol: '#ffd08a',
      sunSize: 1.1,
      cloud: 0.62,
      cloudCol: '#8d6f82',
      cloudLit: '#ffc890',
      stars: 0,
      ground: '#a87a58',
    },
    fog: { c: '#b98a78', sun: '#ffc583', d: 0.0052, k: 0.022, y: 0, max: 0.9 },
    sun: { c: '#ffb066', i: 3.1, dir: [-0.86, 0.32, 0.46] },
    hemi: { s: '#9aa0c0', g: '#7a5a44', i: 1.25 },
    env: 0.75,
    wind: 0.8,
    wet: 0,
    rim: '#9a6a50',
    amb: 'sundown',
    post: { stock: 'old', exposure: 1.04, bloom: 0.62, sat: 1.02, contrast: 1.04, shadow: '#8a86a0', high: '#ac8c64', vig: 0.42 },
  },
  flood: {
    sky: { top: '#101a34', mid: '#22324c', low: '#3a4a5c', cloud: 1, cloudCol: '#1a2438', cloudLit: '#4a5c74', moon: [0.42, 0.5, 0.4], moonI: 1.1 },
    fog: { c: '#22303f', sun: '#3a4c60', d: 0.015, k: 0.03, y: 0, max: 0.95 },
    sun: { c: '#9ab6e0', i: 2.5, dir: [0.4, 0.7, 0.3] },
    hemi: { s: '#6c84b0', g: '#3a3a40', i: 1.75 },
    env: 0.8,
    wind: 1.8,
    wet: 0.85,
    rim: '#5a74a0',
    amb: 'flood',
    post: { stock: 'old', exposure: 1.5, bloom: 0.65, sat: 0.9, contrast: 1.04, shadow: '#6c7c98', high: '#90846e', vig: 0.5 },
  },
  deep: deepEnv(),
  hour: deepEnv({
    amb: 'hour',
    silt: 0.12,
    bg: '#4f8290',
    fog: { c: '#4f8290', sun: '#e8cf9a', d: 0.0135, k: 0.014, y: 0, max: 0.95 },
    sun: { c: '#fff0cf', i: 3.0, dir: [0.12, 0.62, 0.62] },
    hemi: { s: '#b4d2da', g: '#5c5648', i: 1.5 },
    env: 0.55,
    caus: '#8ab4a0',
    wind: 3.4,
    rim: '#b8b890',
    post: { stock: 'lake', exposure: 1.1, bloom: 0.8, sat: 1.05, contrast: 1.05, shadow: '#6a8698', high: '#b89a68', vig: 0.44, ca: 0.0016 },
  }),
};
const NET = /* glsl */ `
float net(vec2 p,float t){p+=.62*vec2(sin(p.y*.9+t),cos(p.x*1.1-t*.8));p+=.3*vec2(sin(p.y*2.1-t*1.3),cos(p.x*1.9+t*1.1));
 float a=1.-abs(sin(p.x)*cos(p.y*.9)),b=1.-abs(sin(p.x*.62+p.y*.74+1.3)*cos(p.y*.68-p.x*.66+.4));return clamp(a*a*a*(.35+.65*b*b)+.28*b*b*b*b,0.,1.);}
vec2 swell(vec2 p,float t){vec2 a=vec2(.8,.6),b=vec2(-.55,.83),c=vec2(.98,-.2),d=vec2(-.3,-.95),e=vec2(.7,-.71);
 return a*cos(dot(p,a)*.35+t*.55)+b*cos(dot(p,b)*.52+t*.7+1.3)+.6*c*cos(dot(p,c)*.95-t*.95+2.1)+.42*d*cos(dot(p,d)*1.7+t*1.3+.4)+.26*e*cos(dot(p,e)*3.1-t*1.9);}
`;
/** The lake from below. Overhead the whole sky sits in one round window with a shivering rim; beyond it the surface is a mirror for the dark. `glade` is where the light comes in. */
export function ceiling(y: number, size: number, o: { net: string; dark: string; sky: string; glade: [number, number, number]; gc: string }) {
  const u = {
    ...U,
    uNet: { value: new THREE.Color(o.net) },
    uDk: { value: new THREE.Color(o.dark) },
    uSky: { value: new THREE.Color(o.sky) },
    uGl: { value: new THREE.Vector3(...o.glade) },
    uGC: { value: new THREE.Color(o.gc) },
    uTm: { value: 0 },
    uK: { value: 1 },
    uSw: { value: 1 },
    uBoat: { value: new THREE.Vector4(0, 999, 0, 0) },
    uRing: { value: new THREE.Vector4(0, 31.2, -1, 0) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u as any,
    side: THREE.DoubleSide,
    depthWrite: false,
    transparent: true,
    vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP;uniform float uTm,uK,uSw;uniform vec3 uNet,uDk,uSky,uGl,uGC;uniform vec4 uBoat,uRing;${FOG_PARS}${NET}
    void main(){vec2 p=vWP.xz;vec3 d=vWP-cameraPosition;float ds=length(d);vec3 V=d/ds;vec2 g=swell(p,uTm)*uSw;
     float fd=1./(1.+ds*.02);
     /* the boat presses a dent into the ceiling and draws a wake */
     vec2 q=p-uBoat.xy;q=vec2(q.x*cos(uBoat.z)-q.y*sin(uBoat.z),q.x*sin(uBoat.z)+q.y*cos(uBoat.z));float bd=length(q/vec2(1.,2.1));float wk=exp(-bd*.38)*uBoat.w;g+=q/(.6+dot(q,q))*wk*1.5*sin(bd*4.2-uTm*3.4);
     float rr=length(p-uRing.xy)-uRing.z,rg=exp(-rr*rr*.05)*uRing.w;g+=normalize(p-uRing.xy+1e-3)*rg*2.5;
     float s=length(V.xz+g*.05),win=smoothstep(.80,.71,s);
     float a=net(p*.21+g*.22,uTm*.42),b=net(p*.57+g*.16+7.,uTm*.7);float N=mix(.34,a*.72+b*.4,clamp(fd*1.5,0.,1.));
     vec3 c=uDk*(.6+.5*N)+uNet*(N*N*(.5+.8*fd)+.05);
     vec3 sk=uSky*(.6+.55*smoothstep(.72,.1,s))*(.82+.3*b)+uNet*.3*a;
     c=mix(c,sk,win)+smoothstep(.09,.0,abs(s-.755))*vec3(.8,1.,.82)*(.1+.3*b);
     float gq=length((p-uGl.xy+g*4.2)/uGl.z),gl=exp(-gq*gq),g2=exp(-gq*gq*.22);
     c+=uGC*(g2*.16+gl*.62+gl*a*1.3+gl*b*b*b*2.2);
     c*=1.-.86*smoothstep(1.12,.94,bd)*uBoat.w;c+=uSky*smoothstep(.16,.0,abs(bd-1.16))*.5*uBoat.w;
     c+=uGC*rg*.55;
     vec3 o=fogApply(c*uK,mix(cameraPosition,vWP,.52));float e=1.-smoothstep(.5,1.,length(d.xz)/${(size * 0.5).toFixed(1)});gl_FragColor=vec4(o,e);}`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  q.rotation.x = PI / 2;
  q.position.y = y;
  q.renderOrder = -5;
  q.frustumCulled = false;
  return { mesh: q, u };
}
/** Beams of light through the water: every one turns to face you round its own length. One draw for all of them. */
export function beams(
  n: number,
  o: { area: number[]; top: number; len: number; dir: number[]; c: string; op: number; seed?: number; near?: [number, number, number, number] },
) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1, 1, 1),
    r = rng(o.seed ?? 5);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  const a: number[] = [],
    k: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = o.near && i < o.near[3],
      t = r() * TAU,
      R = c ? Math.sqrt(r()) * o.near![2] : 0;
    a.push(
      c ? o.near![0] + Math.cos(t) * R : r.r(o.area[0], o.area[2]),
      c ? o.near![1] + Math.sin(t) * R : r.r(o.area[1], o.area[3]),
      c ? r.r(1.4, 4) : r.r(1.6, 6),
      r() * 40,
    );
    k.push(r.r(0.75, 1.15), (c ? 1.25 : 0.8) * r.r(0.45, 1));
  }
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(k), 2));
  g.instanceCount = n;
  const u = {
    ...U,
    uC: { value: new THREE.Color(o.c) },
    uO: { value: o.op },
    uDir: { value: new THREE.Vector3().fromArray(o.dir).normalize() },
    uTop: { value: o.top },
    uLen: { value: o.len },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u as any,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aB;attribute vec2 aK;uniform vec3 uDir;uniform float uTop,uLen,uTime;varying vec2 vU;varying vec3 vWP;varying float vA,vS;
     void main(){vU=uv;float dn=(1.-uv.y)*uLen*aK.x;vec3 P=vec3(aB.x+sin(uTime*.05+aB.w)*1.6,uTop,aB.y+cos(uTime*.04+aB.w)*1.6)-uDir*dn;vec3 c=cameraPosition-P;vec3 s=cross(uDir,c);float L=length(s);s/=max(L,1e-3);
      P+=s*(uv.x-.5)*aB.z*(1.+.5*(1.-uv.y));vWP=P;vS=aB.w;vA=aK.y*smoothstep(1.2,6.,L)*(.62+.38*sin(uTime*.23+aB.w*3.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `varying vec2 vU;varying vec3 vWP;varying float vA,vS;uniform vec3 uC;uniform float uO,uTime;${FOG_PARS}
     void main(){float x=vU.x-.5;float b=.55+.45*sin(x*19.+vS+uTime*.22)*sin(x*8.-uTime*.17+vS);float a=smoothstep(.5,.04,abs(x))*smoothstep(0.,.72,vU.y)*(.42+.58*vU.y)*b*uO*vA;a*=smoothstep(.8,5.,length(vWP-cameraPosition));
      float f=1.-dot(fogApply(vec3(0.),vWP),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);gl_FragColor=vec4(uC*a*(.3+.7*clamp(f,0.,1.)),1.);}`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 4;
  return { mesh: me, u };
}
/* ---- fish: the birds of this place ---- */
export function fishGeo() {
  // nose at +z, one metre long: a body of rings, a tail, a back fin
  const P: number[] = [],
    I: number[] = [],
    K: number[] = [],
    ring: [number, number, number, number][] = [
      [0.5, 0.004, 0.004, 0],
      [0.42, 0.034, 0.055, 0],
      [0.24, 0.062, 0.115, 0.006],
      [0.02, 0.066, 0.13, 0.006],
      [-0.2, 0.044, 0.085, 0.002],
      [-0.36, 0.016, 0.036, 0],
    ],
    S = 7;
  ring.forEach(([z, a, b, y]) => {
    for (let i = 0; i < S; i++) {
      const t = (i / S) * TAU + PI / S;
      P.push(Math.sin(t) * a, y + Math.cos(t) * b, z);
      K.push(Math.cos(t));
    }
  });
  for (let j = 0; j < ring.length - 1; j++)
    for (let i = 0; i < S; i++) {
      const a = j * S + i,
        b = j * S + ((i + 1) % S);
      I.push(a, b, a + S, b, b + S, a + S);
    }
  const fin = (q: number[][], k: number) => {
    const n = P.length / 3;
    for (const p of q) {
      P.push(...p);
      K.push(k);
    }
    I.push(n, n + 1, n + 2, n, n + 2, n + 1);
  };
  fin(
    [
      [0, 0.0, -0.34],
      [0, 0.13, -0.54],
      [0, 0.0, -0.46],
    ],
    0.5,
  );
  fin(
    [
      [0, 0.0, -0.34],
      [0, -0.13, -0.54],
      [0, 0.0, -0.46],
    ],
    0.2,
  );
  fin(
    [
      [0, 0.12, 0.12],
      [0, 0.2, -0.06],
      [0, 0.1, -0.12],
    ],
    0.9,
  );
  fin(
    [
      [0.05, -0.03, 0.2],
      [0.17, -0.09, 0.06],
      [0.05, -0.05, 0.1],
    ],
    0,
  );
  fin(
    [
      [-0.05, -0.03, 0.2],
      [-0.17, -0.09, 0.06],
      [-0.05, -0.05, 0.1],
    ],
    0,
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aUp', new THREE.Float32BufferAttribute(K, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** they bend by themselves, the small ones faster */
export function fishMat(hour: boolean) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uB: { value: new THREE.Color('#2f5a5c') }, uS: { value: new THREE.Color(hour ? '#e6ead2' : '#bfe6da') } } as any,
    side: THREE.DoubleSide,
    vertexShader: `attribute float aUp;uniform float uTime;varying vec3 vN,vWP;varying float vK;
     void main(){vec3 p=position;vec3 o=instanceMatrix[3].xyz;float sc=length(instanceMatrix[0].xyz);float ph=float(gl_InstanceID)*2.4;float t=uTime*(5.5/(.5+sc))+ph;float k=.5-p.z;p.x+=sin(t+p.z*5.)*.11*k*k;
      vec4 q=modelMatrix*instanceMatrix*vec4(p,1.);vWP=q.xyz;vN=normalize(mat3(instanceMatrix)*normal);vK=aUp;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `varying vec3 vN,vWP;varying float vK;uniform vec3 uB,uS;${FOG_PARS}
     void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vWP);float l=.35+.65*max(dot(N,uSunDir),0.);vec3 c=mix(uS,uB,smoothstep(-.5,.5,vK))*l;vec3 H=normalize(V+uSunDir);c+=uS*pow(max(dot(N,H),0.),22.)*1.5;gl_FragColor=vec4(fogApply(c,vWP),1.);}`,
  });
}
export interface Fish {
  mesh: THREE.InstancedMesh;
  /** frighten the ones on the fence */
  scatter(): void;
}
export function fish(w: World, hour: boolean): Fish {
  const V9 = hour ? 0 : 9,
    SW = hour ? 0 : 34,
    ROW = hour ? 0 : 11,
    RUN = hour ? 90 : 0,
    n = V9 + SW + ROW + RUN;
  const m = fishMat(hour);
  const g = fishGeo(),
    me = new THREE.InstancedMesh(g, m, n),
    r = rng(77);
  me.frustumCulled = false;
  me.castShadow = false;
  w.scene.add(me);
  const o = new THREE.Object3D(),
    sd = Array.from({ length: n }, () => [r(), r(), r(), r()]),
    pos = Array.from({ length: n }, () => new THREE.Vector3(0, -50, 0)),
    q = new THREE.Vector3(),
    put = (i: number, p: THREE.Vector3, to: THREE.Vector3, s: number, roll = 0) => {
      o.position.copy(p);
      o.up.set(0, 1, 0);
      o.lookAt(to);
      if (roll) o.rotateZ(roll);
      o.scale.setScalar(s);
      o.updateMatrix();
      me.setMatrixAt(i, o.matrix);
    };
  let fly = 0,
    side = 1,
    zz = -8,
    wait = 9,
    fear = 0,
    T = 0;
  const row = Array.from(
      { length: ROW },
      (_, i) => new THREE.Vector3(9.4 + i * 0.46 + (r() - 0.5) * 0.16 + (i > 6 ? 1.3 : 0), 1.05 + w.phys.height(12, -7.4) + (r() - 0.5) * 0.05, -7.4),
    ),
    off = row.map(() => new THREE.Vector3((r() - 0.5) * 9, r.r(4, 9), r.r(-9, -2)));
  w.ups.push((dt, t) => {
    T = t;
    let i = 0;
    // nine in a V, high up, now and then
    if (V9) {
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) {
          fly = 0.001;
          side = -side;
          zz = (E.world === w ? E.player.pos.z : 0) + r.r(6, 26);
        }
      } else fly += dt / 34;
      if (fly > 1) {
        fly = 0;
        wait = r.r(26, 44);
      }
      for (let k = 0; k < V9; k++, i++) {
        const row_ = Math.ceil(k / 2),
          lr = k % 2 ? 1 : -1,
          b = fly - row_ * 0.0135,
          x = lerp(-58, 58, b) * side,
          bend = Math.sin(b * PI) * 9;
        if (!fly) q.set(0, -60, 0);
        else q.set(x, 18.6 + 0.5 * Math.sin(b * 9 + k), zz + bend + lr * row_ * 1.25);
        const c = V(q.x + side * 3, q.y, q.z + Math.cos(b * PI) * 0.9);
        put(i, q, c, 0.95 + 0.25 * sd[i][0]);
      }
    }
    // the rest go round the steeple, as swifts do
    for (let k = 0; k < SW; k++, i++) {
      const s = sd[i],
        R = 3.6 + s[0] * 4.6 + 0.9 * Math.sin(t * 0.21 + s[1] * 9),
        a = (t * (0.46 + 0.16 * s[2])) / (0.6 + s[0]) + s[1] * TAU + 0.5 * Math.sin(t * 0.3 + (k % 5)),
        y = 13.5 + s[3] * 7.4 + 1.1 * Math.sin(a * 2 + s[2] * 7);
      q.set(Math.cos(a) * R, y, 31.2 + Math.sin(a) * R);
      const b = a + 0.12;
      put(i, q, V(Math.cos(b) * R, 13.5 + s[3] * 7.4 + 1.1 * Math.sin(b * 2 + s[2] * 7), 31.2 + Math.sin(b) * R), 0.5 + 0.34 * s[2], 0.5);
    }
    // small ones in a row on the school fence, all facing the road
    if (ROW) {
      const p = E.world === w && E.player ? E.player.pos : null;
      if (p && fear <= 0 && Math.hypot(p.x - 11.6, p.z + 7.4) < 4.6) fear = 15;
      if (fear > 0) fear -= dt;
      const up = fear > 0 ? smooth(15, 13.6, fear) * smooth(0, 3.4, fear) : 0;
      for (let k = 0; k < ROW; k++, i++) {
        const s = sd[i],
          v = clamp(up * (1.2 + s[0] * 0.5) - s[1] * 0.2, 0, 1);
        q.copy(row[k]).addScaledVector(off[k], v);
        q.y += Math.sin(t * 1.7 + s[0] * 9) * 0.015;
        if (v > 0.02) q.addScaledVector(V(Math.sin(t * 2 + k), Math.sin(t * 1.3 + k * 2) * 0.4, Math.cos(t * 1.7 + k)), v * 0.8);
        const to =
          v > 0.02
            ? q.clone().multiplyScalar(2).sub(pos[i])
            : V(q.x - 1 - 0.3 * Math.sin(t * 0.3 + k), q.y, q.z + 0.25 * Math.sin(t * 0.7 + k * 1.7));
        if (to.distanceTo(q) < 0.001) to.x -= 1;
        put(i, q, to, 0.27 + 0.05 * s[2]);
        pos[i].copy(q);
      }
    }
    // the last hour: everything that can swim is leaving, up the road
    for (let k = 0; k < RUN; k++, i++) {
      const s = sd[i],
        sp = 2.6 + s[0] * 2.6,
        z = 64 - ((t * sp + s[1] * 170) % 170),
        x = (s[2] * 2 - 1) * (4 + 15 * smooth(-60, 20, z)) + Math.sin(t * 0.6 + s[3] * 20) * 0.8;
      q.set(x, 4.5 + s[3] * 15 + smooth(-30, -100, z) * 7 + 0.6 * Math.sin(t * 0.9 + s[0] * 30), z);
      put(i, q, V(q.x + Math.cos(t * 0.6 + s[3] * 20) * 0.3, q.y + 0.15, q.z - 2), 0.42 + 0.5 * s[0] * s[2]);
    }
    me.instanceMatrix.needsUpdate = true;
  });
  return { mesh: me, scatter: () => void (fear = 15) };
}
/* ---- the rowing boat ---- */
export interface Boat {
  /** 'away' | 'coming' | 'down' | 'wait' | 'up' | 'going' */
  state: string;
  /** where the lure hangs */
  lure: THREE.Vector3;
  /** it comes by itself while this is true */
  auto: boolean;
  /** come over this place next */
  call(x: number, z: number): void;
  /** give the line a tug: the boat rocks, the line goes up at once */
  pull(): void;
  on: boolean;
  group: THREE.Group;
}
export function boat(w: World, uBoat: THREE.Vector4): Boat {
  const g = new THREE.Group(),
    b = new Builder();
  X.boat(b, 0, -0.3, 0, 0, '#8a5a3c', 4.2);
  b.use(mat('wood'), '#5a4632');
  b.box(0, 0.1, 0.15, 1.1, 0.05, 0.26);
  // the two of them, from below: elbows, a hat, a coat hanging over the side
  b.use(mat('fabric'), '#3a4a5a');
  b.sphere(0.02, 0.5, 0.2, 0.26, 0.42, 0.2, 10, 8);
  b.sphere(0, 1.02, 0.2, 0.13, 0.16, 0.13, 10, 8);
  b.build(g);
  const oars: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const o = new THREE.Group(),
      c = new Builder();
    c.use(mat('wood'), '#a8845c');
    c.bar(0, 0, 0, s * 1.7, -0.55, 0, 0.025, 6);
    c.push()
      .t(s * 1.85, -0.61, 0)
      .rz(-s * 0.31);
    c.box(0, -0.02, 0, 0.55, 0.03, 0.17);
    c.pop();
    c.build(o);
    o.position.set(s * 0.6, 0.22, -0.2);
    g.add(o);
    oars.push(o);
  }
  g.traverse((m: any) => {
    m.castShadow = true;
    m.matrixAutoUpdate = true;
  });
  w.scene.add(g);
  // the line and what hangs from it
  const line = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 1, 4, 1, true),
    mat(null, { rough: 0.4, color: '#dfe9dc', key: 'fishline' }),
  );
  line.geometry.translate(0, -0.5, 0);
  const lu = new THREE.Group(),
    lb = new Builder();
  lb.use(mat(null, { rough: 0.2, metal: 0.4, env: 1.4, key: 'lurepaint' }), '#d8331f');
  lb.surf(
    9,
    12,
    (u, v) => {
      const t = u * TAU,
        k = Math.sin(Math.pow(v, 0.8) * PI) * 0.034 + 0.002;
      return [Math.sin(t) * k, 0.02 - v * 0.15, Math.cos(t) * k * 0.45 + 0.012 * Math.sin(v * 6)];
    },
    { closed: true },
  );
  lb.col('#f4ecd8');
  for (const s of [1, -1]) lb.sphere(0, -0.045, s * 0.013, 0.012, 0.012, 0.006, 8, 6);
  lb.col('#c8ccc4');
  lb.tube(
    [
      [0, -0.13, 0],
      [0, -0.19, 0],
      [0.03, -0.215, 0],
      [0.045, -0.18, 0],
    ],
    0.003,
    5,
  );
  lb.tube(
    [
      [0, -0.15, 0],
      [0, -0.2, 0],
      [-0.03, -0.222, 0.01],
      [-0.045, -0.19, 0.01],
    ],
    0.003,
    5,
  );
  lb.build(lu);
  lu.traverse((m: any) => (m.castShadow = true));
  w.scene.add(line, lu);
  const o: Boat = {
    state: 'away',
    lure: new THREE.Vector3(0, CEIL, 0),
    auto: true,
    on: true,
    group: g,
    call(x, z) {
      want = [x, z];
      if (o.state === 'away') wait = 0;
    },
    pull() {
      if (o.state !== 'down' && o.state !== 'wait') return;
      o.state = 'up';
      quick = 3.2;
      rock = 1;
      A.sfx('winch', { p: o.lure.clone(), v: 0.5 });
      A.sfx('splash', { p: V(P.x, CEIL, P.z), v: 0.35 });
    },
  };
  let wait = 16,
    want: [number, number] | null = null,
    quick = 1,
    rock = 0,
    x0 = 0,
    z0 = 0,
    s = 1,
    k = 0,
    len = 0,
    ph = 0;
  const P = new THREE.Vector3(0, CEIL, 0),
    stop = new THREE.Vector3();
  w.ups.push((dt, t) => {
    g.visible = line.visible = lu.visible = o.on && o.state !== 'away';
    uBoat.w = g.visible ? 1 : 0;
    if (!o.on) return;
    const pl = E.world === w ? E.player?.pos : null;
    if (o.state === 'away') {
      wait -= dt;
      if (wait > 0 || (!o.auto && !want)) return;
      s = -s;
      const c: [number, number] = want || [1.9 * s, clamp((pl?.z ?? 0) + (pl && pl.z > 20 ? -11 : 9), -40, 22)];
      want = null;
      stop.set(c[0], CEIL, c[1]);
      x0 = c[0] - s * 44;
      z0 = c[1] - 16;
      k = 0;
      quick = 1;
      len = 0.6;
      o.state = 'coming';
    }
    const row = o.state === 'coming' || o.state === 'going';
    if (o.state === 'coming') {
      k = Math.min(1, k + dt / 21);
      const e = 1 - Math.pow(1 - k, 1.7);
      P.set(lerp(x0, stop.x, e), CEIL, lerp(z0, stop.z, e));
      if (k >= 1) o.state = 'down';
    } else if (o.state === 'down') {
      const full = CEIL - w.phys.ground(stop.x, stop.z, 3) - 1.78;
      len = Math.min(full, len + dt * 2.5);
      if (len >= full) {
        o.state = 'wait';
        wait = 17;
      }
    } else if (o.state === 'wait') {
      wait -= dt;
      if (wait <= 0) o.state = 'up';
    } else if (o.state === 'up') {
      len = Math.max(0.6, len - dt * 2.7 * quick * quick);
      if (len <= 0.6) {
        o.state = 'going';
        k = 0;
      }
    } else if (o.state === 'going') {
      k += dt / 24;
      const e = Math.pow(k, 1.4);
      P.set(lerp(stop.x, stop.x + s * 50, e), CEIL, lerp(stop.z, stop.z + 14, e));
      if (k >= 1) {
        o.state = 'away';
        wait = 34;
      }
    }
    const hd = Math.atan2(s * 44, o.state === 'going' ? 14 : 16);
    rock = damp(rock, 0, 0.7, dt);
    g.position.set(P.x, P.y + 0.05 * Math.sin(t * 0.9), P.z);
    g.rotation.set(0.03 * Math.sin(t * 0.8), hd, 0.05 * Math.sin(t * 1.1) + rock * 0.4 * Math.sin(t * 7));
    ph += dt * (row ? 2.1 : 0.12);
    oars.forEach((q, i) => {
      q.rotation.y = (i ? -1 : 1) * 0.5 * Math.sin(ph);
      q.rotation.z = (i ? -1 : 1) * (0.1 + 0.16 * Math.max(0, Math.cos(ph)));
    });
    uBoat.x = P.x;
    uBoat.y = P.z;
    uBoat.z = -hd;
    const jig = o.state === 'wait' ? 0.16 * Math.pow(Math.max(0, Math.sin(t * 1.1)), 6) : 0,
      dx = 0.16 * Math.sin(t * 0.5) * (len / 24),
      dz = 0.12 * Math.cos(t * 0.37) * (len / 24);
    o.lure.set(P.x + 0.7 * Math.cos(hd) + dx, CEIL - len + jig, P.z - 0.7 * Math.sin(hd) + dz);
    line.position.set(P.x + 0.7 * Math.cos(hd), CEIL + 0.1, P.z - 0.7 * Math.sin(hd));
    const d = o.lure.clone().sub(line.position),
      L = d.length();
    line.scale.set(1, L, 1);
    line.quaternion.setFromUnitVectors(V(0, -1, 0), d.divideScalar(L));
    lu.position.copy(o.lure);
    lu.rotation.y = t * 1.3 + 2 * Math.sin(t * 0.7);
  });
  return o;
}
/* ---- what rises where somebody walks ---- */
export function puffs(w: World, col = '#b4c6b2', op = 0.3) {
  const N = 56,
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4),
    s = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aP', a);
  g.setAttribute('aS', s);
  g.instanceCount = N;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uC: { value: new THREE.Color(col) }, uO: { value: op } } as any,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 aP;attribute vec2 aS;uniform float uTime;varying vec2 vU;varying float vA,vR;varying vec3 vWP;
     void main(){float t=(uTime-aP.w)/(2.6*aS.y+.6);vU=uv-.5;vR=aS.x;vA=t<0.||t>1.?0.:smoothstep(0.,.08,t)*(1.-t)*(1.-t);float s=aS.y*(.22+.95*sqrt(max(t,0.)));vec3 p=aP.xyz+vec3(sin(aS.x*40.)*.16*t,.07+.42*aS.y*sqrt(max(t,0.)),cos(aS.x*40.)*.16*t);vec4 w=viewMatrix*vec4(p,1.);
      float c=cos(aS.x*6.+t),n=sin(aS.x*6.+t);w.xy+=mat2(c,n,-n,c)*position.xy*s;w.z+=.12;vWP=p;gl_Position=projectionMatrix*w;if(vA<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying vec2 vU;varying float vA,vR;varying vec3 vWP;uniform vec3 uC;uniform float uO;${FOG_PARS}
     float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){float d=length(vU)*2.;float a=smoothstep(1.,.15,d)*(.35+.9*n(vU*5.+vR*30.))*vA*uO;if(a<.004)discard;gl_FragColor=vec4(fogApply(uC,vWP),a);}`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 6;
  w.scene.add(me);
  let i = 0;
  const r = rng(3);
  /** a little cloud at a place, 1 is a footstep */
  const puff = (x: number, y: number, z: number, k = 1) => {
    a.setXYZW(i, x, y, z, U.uTime.value);
    s.setXY(i, r(), 0.42 * k * r.r(0.8, 1.2));
    a.needsUpdate = s.needsUpdate = true;
    i = (i + 1) % N;
  };
  const last = new Map<any, THREE.Vector3>();
  let side = 1;
  w.ups.push(() => {
    if (E.world !== w) return;
    const see = (who: any, p: THREE.Vector3 | undefined) => {
      if (!p) return;
      const l = last.get(who);
      if (!l) return void last.set(who, p.clone());
      const d = Math.hypot(p.x - l.x, p.z - l.z);
      if (d < 0.62) return;
      if (d < 3 && Math.abs(p.y - w.phys.height(p.x, p.z)) < 0.16) {
        side = -side;
        const nx = -(p.z - l.z) / d,
          nz = (p.x - l.x) / d;
        puff(p.x + nx * 0.1 * side, p.y, p.z + nz * 0.1 * side, 1);
      }
      l.copy(p);
    };
    see('me', E.player?.pos);
    for (const c of w.actors) if (c.vis !== false) see(c, c.pos || c.root?.position);
  });
  return puff;
}
/* ---- all of it, for each of the four ---- */
export function air(T: Town) {
  const { w, v, deep } = T,
    q = Math.max(0.4, E.q.dens),
    follow = (m: any) => {
      w.scene.add(m);
      w.ups.push(() => m.follow?.(E.cam.position));
      return m;
    };
  if (deep) {
    const hour = v === 'hour',
      c = ceiling(
        CEIL,
        330,
        hour
          ? { net: '#a8d8cc', dark: '#4a8090', sky: '#e8f2dc', glade: [2, 40, 26], gc: '#ffe2a4' }
          : { net: '#58b4a4', dark: '#124650', sky: '#a4e6d8', glade: [3, 37, 15], gc: '#dcffe6' },
      );
    w.scene.add(c.mesh);
    w.obj.ceiling = c;
    const dir = w.env.sun!.dir,
      bm = beams(Math.round((hour ? 34 : 28) * q), {
        area: [-26, -58, 26, 26],
        top: CEIL,
        len: hour ? 34 : 29,
        dir,
        c: hour ? '#ffe9b8' : '#a8f0dc',
        op: hour ? 0.12 : 0.105,
        near: [2, 34, 11, 11],
      });
    w.scene.add(bm.mesh);
    w.obj.beams = bm;
    w.ups.push((dt) => (c.u.uTm.value += dt * (w.obj.tide ?? 1)));
    follow(
      motes(Math.round((hour ? 260 : 210) * q), [16, 7, 16], {
        c: hour ? '#f0e8c8' : '#c4e2d0',
        size: 0.02,
        vel: hour ? [0.05, 0.22, -0.9] : [0.05, -0.012, 0.03],
        swirl: hour ? 0.8 : 0.5,
        kind: 'silt',
        op: 0.5,
      }),
    );
    // the leaves of that October: still on their way down. In the last hour they go back up
    const lf = follow(
      motes(Math.round((hour ? 110 : 54) * q), [24, 13, 24], {
        c: '#c8854a',
        size: 0.1,
        vel: hour ? [0.1, 0.5, -1.5] : [0.05, -0.16, 0.04],
        swirl: hour ? 1.4 : 1.1,
        kind: 'leaf',
        op: 0.95,
      }),
    );
    (lf.material as any).uniforms.uLit.value.set(hour ? '#e0d8c0' : '#a8c4b0');
    w.scene.add(mist(12, [-26, -62, 26, 46], 0.5, 14, hour ? '#8ab0b0' : '#4f9890', 0.085, 3));
    w.obj.puff = puffs(w, hour ? '#dcd8c0' : '#b4ccb8', hour ? 0.34 : 0.3);
    w.obj.fish = fish(w, hour);
    w.obj.boat = boat(w, c.u.uBoat.value);
    if (hour) {
      w.obj.boat.on = false;
      lastHour(T, bm.u.uDir.value);
    }
    return;
  }
  const bell = v === 'bell';
  const lk = lake(
    120,
    190,
    bell
      ? { deep: '#2a2c44', sky: '#9a5a68', low: '#e08a64', glit: '#ffb08a', chop: 0.35 }
      : { deep: '#0a1018', sky: '#1c2838', low: '#26323f', glit: '#a8b8d0', chop: 0.6 },
  );
  lk.position.set(0, -1.2, -10);
  w.scene.add(lk);
  w.obj.flood = lk;
  if (!bell) {
    X.hills(w, 130, 26, '#0e1622', 0, TAU, 4, 4);
    follow(motes(Math.round(700 * q), [13, 9, 13], { c: '#a8bcd8', size: 0.03, vel: [0.6, -9, 0.3], swirl: 0, kind: 'rain', op: 0.5 }));
    w.scene.add(mist(12, [-20, -50, 20, 40], 0.5, 12, '#4a5a70', 0.1, 6));
    return;
  }
  // 1951: dust with the sun in it, and leaves
  const dust = follow(
      motes(Math.round(230 * q), [17, 5.5, 17], { c: '#ffd9a0', size: 0.022, vel: [0.12, 0.02, 0.16], swirl: 0.6, kind: 'dot', op: 0.62, add: true }),
    ),
    lf = follow(motes(Math.round(80 * q), [24, 9, 24], { c: '#d8843c', size: 0.095, vel: [0.7, -0.42, 0.28], swirl: 0.9, kind: 'leaf', op: 1 })),
    m1 = mist(10, [-14, -40, 14, 34], 0.35, 11, '#e2a878', 0.085, 6),
    m2 = mist(12, [-9, -84, 10, -50], 0.5, 10, '#e8b080', 0.2, 9);
  w.scene.add(m1, m2);
  evening(T, [dust, lf, m1, m2]);
}
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);
/** The first minute of the game: gold, then rose, then violet. It goes by itself; `w.obj.evening(k)` takes it over, 0 to 1 */
function evening(T: Town, air_: any[]) {
  const { w } = T,
    e = w.env,
    // gold, rose, violet, night
    key = (c: string[], k: number) => {
      const f = clamp(k, 0, 1) * (c.length - 1),
        i = Math.min(c.length - 2, Math.floor(f));
      return mixC(c[i], c[i + 1], f - i);
    };
  let k = 0,
    own = false,
    last = -1;
  const set = (x: number) => {
    k = clamp(x, 0, 1);
    if (Math.abs(k - last) < 0.0015) return;
    last = k;
    const el = lerp(0.33, 0.035, smooth(0, 0.85, k)),
      p = E.pool,
      s = E.sky.u as any;
    e.sun!.dir = [-0.86, el, 0.46];
    p.sun.color.copy(key(['#ffb872', '#ff9a5c', '#ff7a58', '#6a6a98'], k));
    p.sun.intensity = lerp(3.3, 0.35, smooth(0.35, 0.95, k));
    p.hemi.color.copy(key(['#9aa4c8', '#a08cb4', '#7a74ac', '#4a5488'], k));
    p.hemi.groundColor.copy(key(['#8a6448', '#7a5048', '#54404c', '#34304a'], k));
    p.hemi.intensity = lerp(1.25, 1.0, k);
    U.uSunDir.value.set(-0.86, el, 0.46).normalize();
    U.uFogCol.value.copy(key(['#c0927a', '#b07a7c', '#735c80', '#38406a'], k));
    U.uFogSun.value.copy(key(['#ffd08c', '#ff9f6a', '#e0705c', '#6a5078'], k));
    U.uRim.value.copy(key(['#a8744e', '#a05c4c', '#6a4860', '#38406a'], k));
    s.uTop.value.copy(key(['#3d64a0', '#3a4c88', '#2a3468', '#141c40'], k));
    s.uMid.value.copy(key(['#d9ac8c', '#d0868a', '#80588a', '#333a68'], k));
    s.uLow.value.copy(key(['#ffd592', '#ff9f68', '#e06a58', '#5a4a70'], k));
    s.uSun.value.set(-0.86, el - 0.03, 0.46).normalize();
    s.uSunCol.value.copy(key(['#ffe0a8', '#ffb070', '#ff7a4c', '#3a2438'], k));
    s.uCC.value.copy(key(['#a08a98', '#7c5c7c', '#4c3c64', '#232848'], k));
    s.uCL.value.copy(key(['#ffe0b0', '#ffa878', '#e8706a', '#4a4268'], k));
    s.uStars.value = smooth(0.62, 1, k) * 0.9;
    const lit = key(['#ffffff', '#ffd8c0', '#a890b0', '#5a5a80'], k);
    air_[1].material.uniforms.uLit.value.copy(lit);
    air_[0].material.uniforms.uOp.value = 0.62 * (1 - smooth(0.4, 0.9, k));
    air_[2].material.uniforms.uC.value.copy(key(['#eebc88', '#d8907c', '#80688c', '#3c446c'], k));
    air_[3].material.uniforms.uC.value.copy(key(['#f4c890', '#e09c80', '#88708c', '#3c446c'], k));
    w.obj.dusk = k;
  };
  w.obj.evening = (x: number) => {
    own = true;
    set(x);
  };
  let t = 0;
  w.ups.push((dt) => {
    if (E.world !== w) return;
    t += dt;
    if (!own) set(0.84 * smooth(2, 118, t));
  });
}
/** The last hour has weather of its own: a current up the road, everything loose going north, the lamps giving up one after another. */
function lastHour(T: Town, dir: THREE.Vector3) {
  const { w } = T,
    d0 = dir.clone(),
    r = rng(12);
  let t = 0,
    next = 5,
    gust = 0,
    ring = -1;
  const c = w.obj.ceiling.u;
  w.obj.tide = 1.7;
  /** a stroke of the bell, as you can see it: a ring of light going out over the ceiling */
  w.obj.toll = () => {
    ring = 0.01;
    gust = 1;
  };
  let was = 0;
  w.ups.push((dt) => {
    t += dt;
    // the bell is heard by everybody, so it is seen by everybody
    const bv = w.obj.bellV ?? 0;
    if (Math.abs(bv) > 1.5 && Math.abs(was) <= 1.5 && ring < 0) w.obj.toll();
    was = bv;
    if (ring >= 0) {
      ring += dt * 15;
      c.uRing.value.z = ring;
      c.uRing.value.w = clamp(1.4 - ring / 62, 0, 1);
      if (ring > 90) ring = -1;
    } else c.uRing.value.w = 0;
    gust = damp(gust, 0.24 + 0.24 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1), 0.6, dt);
    U.uWind.value = 2.4 + 5 * gust;
    dir
      .copy(d0)
      .add(V(0.2 * Math.sin(t * 0.21), 0, 0.12 * Math.sin(t * 0.16 + 2)))
      .normalize();
    // the lamps have no moths. nobody will miss them
    next -= dt;
    if (next < 0 && T.panes.n) {
      next = r.r(1.6, 5.5);
      const live = T.panes.want.map((k, i) => (k > 0.2 ? i : -1)).filter((i) => i >= 0);
      if (live.length > 5) T.panes.set(r.pick(live), 0);
      else for (let i = 0; i < 6; i++) T.panes.set(r.i(0, T.panes.n - 1), 0.75);
    }
  });
}

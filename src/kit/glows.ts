import * as THREE from 'three';
import { U, FOG_PARS } from '../gfx/materials';
import { Builder } from '../gfx/builder';
import { Moths } from '../gfx/fx';
import { E } from '../core/engine';
import { sheetTex, sheetCount, WHITE, type Cut } from './signs';
import { clamp, rng, smooth, TAU } from '../core/util';
import { cullOf } from './cull';
import type { World, LightDef } from '../core/world';
/**
 * Everything in a level that shines, in about six draw calls however many lamps there are: lit windows and bulbs, neon,
 * halos, cones of light, pools on the ground, and the moths.
 *
 *     const G = glowsOf(w);
 *     G.panel(l, w.b, '#ffd28a', 1.6, (b) => b.pic(0, 1, 0, 1, 1.4));   // a pane that belongs to light l
 *     G.halo(l, p, 2.1, '#ffae5c', 0.85);  G.cone(l, p, ...);  G.pool(l, p, ...);
 *
 * Each of these belongs to a `LightDef` (or to nothing: always on) and follows it by itself: `l.on = false`,
 * `w.setLights(...)`, a flickering tube, a black-out. Nobody has to touch a material.
 * A light with `l.moths` gets its moths a few seconds after it comes on, and loses them when it goes out. Further than about forty meters away one
 * flickering dot goes round its halo instead, so that an honest lamp never looks like the wrong one, however far off it is.
 */
export const glowsOf = (w: World) => {
  let g = all.get(w);
  if (!g) all.set(w, (g = new Glows(w)));
  return g;
};
const all = new WeakMap<World, Glows>();
/**
 * Moths for any lamp in any level: a porch, a work lamp, a bulb on a wire. `X.streetLamp` does it by itself.
 *
 *     honest(w, l);                                  // they fly round the light
 *     honest(w, l, bulb);                            // or round the bulb, if the light hangs lower than that
 *     honest(w, l, bulb, { size: 0.9, c: '#ffc98a' });  // and a soft halo with the far dot in it, if it has none yet
 */
export const honest = (w: World, l: LightDef, bulb?: THREE.Vector3, halo?: { size?: number; c?: any; o?: number }) =>
  glowsOf(w).honest(l, bulb, halo);
/** can this builder's lights go on the shared meshes? Rooms that are switched off with their shop keep their own */
export const shared = (w: World | null | undefined, b: Builder) => {
  if (!w) return false;
  const g = glowsOf(w);
  return b === g.main && w.b === g.main;
};
const SIDE = 32,
  /** moths at each lamp */ PER = 9,
  /** lamps that can have moths at one time: the nearest ones */ LAMPS = 26,
  FAR = 62;
const tV = { value: null as THREE.DataTexture | null };
const LIGHT = `uniform highp sampler2D tV;float lightV(float l){if(l<-.5)return 1.;int n=int(l+.5);return texelFetch(tV,ivec2(n%${SIDE},n/${SIDE}),0).r;}\n`;
const FADE = 'float fogAt(vec3 p){return dot(fogApply(vec3(0.),p),vec3(1.))/max(dot(uFogCol,vec3(1.)),1e-4);}\n';
const panels = new Map<string, THREE.ShaderMaterial>();
const panelMat = (page: number, add: boolean) => {
  const k = page + (add ? '+' : '');
  let m = panels.get(k);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: { ...U, tV, tS: { value: sheetTex(page) } } as any,
    /* aL: number of the light, what is left when it is off (below zero: nothing, whatever is behind shows) */
    vertexShader: `attribute vec3 aC;attribute vec2 aL;varying vec3 vC,vWP;varying vec2 vU;${LIGHT}
     void main(){float v=lightV(aL.x);vU=uv;vWP=position;if(aL.y<0.&&v<.012){gl_Position=vec4(2.,2.,2.,1.);return;}
      vC=aC*(aL.y<0.?.03+.97*v:aL.y+(1.-aL.y)*v);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vC,vWP;varying vec2 vU;uniform sampler2D tS;${FOG_PARS}${FADE}
     void main(){vec4 t=texture2D(tS,vU);${
       add
         ? 'gl_FragColor=vec4(t.rgb*t.a*vC*(1.-.8*fogAt(vWP)),1.);'
         : /* lit things shine through haze a little better than walls do */
           'if(t.a<.4)discard;vec3 c=t.rgb*vC;gl_FragColor=vec4(mix(fogApply(c,vWP),c,.16),1.);'
     }}`,
    transparent: add,
    depthWrite: !add,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    side: add ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -3,
  });
  m.name = 'panels' + k;
  panels.set(k, m);
  return m;
};
let _quads: THREE.ShaderMaterial, _cones: THREE.ShaderMaterial;
const quadMat = () =>
  (_quads ??= new THREE.ShaderMaterial({
    uniforms: { ...U, tV } as any,
    /* aS: size, 0 halo or 0.25 dome or 1 pool, strength, light. aT: which way the ground leans, or for a halo: does this lamp have moths */
    vertexShader: `attribute vec3 aP,aC;attribute vec4 aS;attribute vec2 aT;varying vec3 vC,vWP;varying vec3 vU,vM;uniform float uTime;${LIGHT}
     void main(){vM=vec3(0.);float v=lightV(aS.w)*aS.z;if(aS.y>.1&&aS.y<.5)v*=smoothstep(12.,18.,cameraPosition.y);if(v<.003){gl_Position=vec4(2.,2.,2.,1.);return;}vC=aC*v;vU=vec3(uv*2.-1.,aS.y);vWP=aP;
      if(aS.y<.5){vec4 q=viewMatrix*vec4(aP,1.);float d=max(-q.z,.01),s=max(aS.x,d*.011);
      if(aT.x>.5&&d>38.){float h=fract(sin(dot(aP.xz,vec2(12.9898,78.233)))*43758.5453),t=uTime*(.8+.5*h)+h*40.,a=t*2.4+1.4*sin(t*1.1),r=.34+.17*sin(t*1.7+h*6.);
       vM=vec3(cos(a)*r,sin(a)*r*.8+.06,smoothstep(38.,54.,d)*(.6+.4*sin(t*15.+3.*sin(t*6.))));}q.xyz*=1.-min(.3/d,.4);q.xy+=position.xy*s;gl_Position=projectionMatrix*q;}
      else{vec2 o=position.xy*aS.x;vec3 p=aP+vec3(o.x,dot(o,aT),o.y);vWP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}}`,
    fragmentShader: `varying vec3 vC,vWP,vU,vM;${FOG_PARS}${FADE}
     void main(){float r=length(vU.xy);if(r>=1.)discard;float f=fogAt(vWP),a;
      if(vU.z>.1&&vU.z<.5){a=1.-r*r;a*=a*a*a*a*(1.-.5*f);}else if(vU.z<.5)a=(1.-r*r)/(1.+pow(r/.09,1.62))*(1.-.5*f)+vM.z*.8*(1.-smoothstep(.02,.085,length(vU.xy-vM.xy)))*(1.-.5*f);else a=.9*(1.-r)*(1.-r)*(1.+.4*r)*(1.-.85*f);
      gl_FragColor=vec4(vC*a,1.);}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }));
const coneMat = () =>
  (_cones ??= new THREE.ShaderMaterial({
    uniforms: { ...U, tV } as any,
    /* aS: upper radius, lower radius, height, strength */
    vertexShader: `attribute vec3 aP,aC;attribute vec4 aS;attribute float aL;varying vec3 vN,vV,vWP,vC;varying float vT;${LIGHT}
     void main(){float v=lightV(aL)*aS.w;if(v<.002){gl_Position=vec4(2.,2.,2.,1.);return;}vT=-position.y;vC=aC*v;vec3 p=aP+vec3(position.xz*mix(aS.x,aS.y,vT),-vT*aS.z).xzy;
      vWP=p;vN=normalize(vec3(position.x,(aS.y-aS.x)/aS.z,position.z));vV=normalize(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vN,vV,vWP,vC;varying float vT;uniform float uTime;${FOG_PARS}${FADE}
     float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
     void main(){float e=abs(dot(normalize(vN),normalize(vV)));float a=pow(e,1.7)*pow(max(1.-vT,0.),1.4)*smoothstep(0.,.02,vT);if(a<.002)discard;a*=.55+.9*n(vWP*1.6+vec3(uTime*.12,-uTime*.05,uTime*.08));gl_FragColor=vec4(vC*a*(1.-.8*fogAt(vWP)),1.);}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  }));
type P3 = THREE.Vector3 | number[];
interface Panel {
  add: boolean;
  page: number;
  b: Builder;
  l: number[];
  /** how far off each corner is drawn at most (kit/cull.ts) */
  far: number[];
}
interface Swarm {
  l: LightDef;
  p: THREE.Vector3;
  /** 0 nobody, 1 everybody here */
  at: number;
  slot: number;
  /** which of the drawn moths are its own */
  n: number;
}
const FLAT = new THREE.MeshBasicMaterial();
const col = new THREE.Color();
export class Glows {
  /** the level's own builder: what is built with another one (a room that is switched off) keeps its own glow */
  main: Builder;
  lights: LightDef[] = [];
  g = new THREE.Group();
  moths: Moths;
  /** how long the first moth takes to find a lamp, in seconds, and how long until all are there */
  arrive = [1.2, 7];
  private no = new Map<LightDef, number>();
  private v = new Float32Array(SIDE * SIDE);
  private tex: THREE.DataTexture;
  private pan = new Map<string, Panel>();
  private q: number[][] = [];
  private c: number[][] = [];
  private dirty = { p: false, q: false, c: false };
  private meshes: Record<string, THREE.Mesh> = {};
  private swarms = new Map<LightDef, Swarm>();
  private slots: (Swarm | null)[] = [];
  private seen = 0;
  private from: number[][] = [];
  private fresh = true;
  constructor(public w: World) {
    this.main = w.b;
    this.tex = new THREE.DataTexture(this.v, SIDE, SIDE, THREE.RedFormat, THREE.FloatType);
    this.g.name = 'glows';
    w.scene.add(this.g);
    w.disposables.push(this.tex);
    const n = Math.max(4, Math.round(PER * Math.max(0.5, E.q?.dens ?? 1)));
    this.per = n;
    this.moths = new Moths(n * LAMPS, { size: 0.055, glow: 0.7, c: '#ffe2b0' });
    this.moths.centres([], n);
    this.moths.mesh.visible = false;
    this.g.add(this.moths.mesh);
    const r = rng(7);
    for (let i = 0; i < n * LAMPS; i++) {
      const a = r() * TAU,
        d = r.r(5, 9);
      this.from.push([Math.cos(a) * d, r.r(0.5, 5), Math.sin(a) * d]);
    }
    for (let i = 0; i < LAMPS; i++) this.slots.push(null);
    w.ups.push((dt) => this.update(dt));
  }
  private per: number;
  /** the number of a light in the shaders */
  id(l: LightDef | null) {
    if (!l) return -1;
    let n = this.no.get(l);
    if (n === undefined) {
      n = this.lights.length;
      if (n >= SIDE * SIDE) return SIDE * SIDE - 1;
      this.lights.push(l);
      this.no.set(l, n);
      this.v[n] = l.on ? 1 : 0;
    }
    return n;
  }
  private pt(p: P3) {
    return Array.isArray(p) ? this.w.b.world(p[0], p[1], p[2]) : p;
  }
  /** soft light round a bulb. Numbers are in the builder's place, a vector is in the world */
  halo(l: LightDef | null, p: P3, size: number, c: any, o = 0.85) {
    const q = this.pt(p);
    col.set(c);
    this.q.push([q.x, q.y, q.z, size, 0, o, this.id(l), col.r, col.g, col.b, 0, 0]);
    this.dirty.q = true;
    return this;
  }
  /** the light of a street on the air above it. Only somebody who looks down on the town can see it */
  dome(l: LightDef | null, p: P3, size: number, c: any, o = 0.14) {
    const q = this.pt(p);
    col.set(c);
    this.q.push([q.x, q.y, q.z, size, 0.25, o, this.id(l), col.r, col.g, col.b, 0, 0]);
    this.dirty.q = true;
    return this;
  }
  /** see `honest` above */
  honest(l: LightDef, bulb?: THREE.Vector3, halo?: { size?: number; c?: any; o?: number }) {
    l.moths = true;
    if (bulb) this.bulbs.set(l, bulb.clone());
    if (halo) this.halo(l, (bulb || l.p).clone(), halo.size ?? 1.2, halo.c ?? l.c, halo.o ?? 0.7);
    this.dirty.q = this.q.length > 0;
    return l;
  }
  /** light on the ground. It leans with the hill it lies on */
  pool(l: LightDef | null, p: P3, size: number, c: any, o = 0.24) {
    const q = this.pt(p),
      h = this.w.phys.height,
      e = 0.8;
    col.set(c);
    this.q.push([
      ...[q.x, q.y, q.z, size, 1, o, this.id(l), col.r, col.g, col.b],
      ...[clamp((h(q.x + e, q.z) - h(q.x - e, q.z)) / (2 * e), -0.6, 0.6), clamp((h(q.x, q.z + e) - h(q.x, q.z - e)) / (2 * e), -0.6, 0.6)],
    ]);
    this.dirty.q = true;
    return this;
  }
  /** dust in the light under a lamp */
  cone(l: LightDef | null, p: P3, r0: number, r1: number, h: number, c: any, i = 0.15) {
    const q = this.pt(p);
    col.set(c);
    this.c.push([q.x, q.y, q.z, r0, r1, h, i, col.r, col.g, col.b, this.id(l)]);
    this.dirty.c = true;
    return this;
  }
  /**
   * Something that shines and has a shape: a pane, a bulb, a sign with a lamp inside, everything in a shop window.
   * `f` draws it with a builder that stands where `b` stands. `off` is how much of it is left when the light is out;
   * leave it away and it vanishes, so that the dark glass behind it shows. `cut` paints it with a picture from a sheet
   * (then draw it with `pic` or `quad`; the corners are found by themselves). `add` is for neon. `bake` shades it as if a lamp hung above
   * and in front of it: for things in a shop window, which are bright together and cost no real light.
   */
  panel(
    l: LightDef | null,
    b: Builder,
    c: any,
    i: number,
    f: (b: Builder) => void,
    o: { off?: number; cut?: Cut | null; add?: boolean; bake?: boolean; far?: number } = {},
  ) {
    if (!sheetCount()) sheetTex(0);
    const page = o.cut ? o.cut.page : 0,
      k = page + (o.add ? '+' : '');
    let P = this.pan.get(k);
    if (!P) this.pan.set(k, (P = { add: !!o.add, page, b: new Builder(), l: [], far: [] }));
    P.b.M.copy(b.M);
    P.b.use(FLAT, c);
    P.b.tint.multiplyScalar(i);
    const n0 = P.b.g.p.length / 3;
    f(P.b);
    const g = P.b.g,
      n1 = g.p.length / 3,
      id = this.id(l),
      off = o.off ?? -1,
      q = o.cut;
    const e = b.M.elements,
      zl = Math.hypot(e[8], e[10]) || 1,
      fx = e[8] / zl,
      fz = e[10] / zl;
    for (let j = n0; j < n1; j++) {
      P.l.push(id, off);
      P.far.push(o.far || 0);
      if (o.bake) {
        const front = g.n[j * 3] * fx + g.n[j * 3 + 2] * fz,
          up = g.n[j * 3 + 1],
          k = 0.34 + 0.34 * Math.max(0, up) + 0.36 * Math.max(0, front * 0.85 + up * 0.35) - 0.12 * Math.max(0, -up);
        for (let q = 0; q < 3; q++) g.c[j * 3 + q] *= k;
      }
      if (q) {
        g.u[j * 2] = q.u0 + (q.u1 - q.u0) * g.u[j * 2];
        g.u[j * 2 + 1] = q.v0 + (q.v1 - q.v0) * g.u[j * 2 + 1];
      } else {
        g.u[j * 2] = WHITE[0];
        g.u[j * 2 + 1] = WHITE[1];
      }
    }
    this.dirty.p = true;
    return this;
  }
  /** a plain round bulb */
  bulb(l: LightDef | null, b: Builder, x: number, y: number, z: number, r: number, c: any, i = 8) {
    return this.panel(l, b, c, i, (q) => q.sphere(x, y, z, r, r * 1.2, r, 8, 6));
  }
  private put(k: string, geo: THREE.BufferGeometry, m: THREE.Material, order: number) {
    const old = this.meshes[k];
    if (old) {
      old.geometry.dispose();
      old.geometry = geo;
      return old;
    }
    const q = (this.meshes[k] = new THREE.Mesh(geo, m));
    q.frustumCulled = false;
    q.matrixAutoUpdate = false;
    q.renderOrder = order;
    /* materials are shared by all levels, the numbers are not */
    q.onBeforeRender = () => {
      if (tV.value !== this.tex) tV.value = this.tex;
      (m as THREE.ShaderMaterial).uniformsNeedUpdate = true;
    };
    this.g.add(q);
    return q;
  }
  /** put everything that has been asked for on the meshes. It happens by itself; a level can do it before the curtain goes up */
  flush() {
    if (this.dirty.p) {
      this.dirty.p = false;
      for (const [k, P] of this.pan) {
        const g = P.b.g,
          q = new THREE.BufferGeometry();
        q.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
        q.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
        q.setAttribute('aC', new THREE.Float32BufferAttribute(g.c, 3));
        q.setAttribute('aL', new THREE.Float32BufferAttribute(P.l, 2));
        q.setIndex(g.i);
        q.userData.far = P.far;
        cullOf(this.w)?.add(this.put('p' + k, q, panelMat(P.page, P.add), P.add ? 5 : 0));
      }
    }
    if (this.dirty.q) {
      this.dirty.q = false;
      for (const r of this.q) if (r[4] === 0) r[10] = this.lights[r[6]]?.moths ? 1 : 0;
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const at = (n: string, i: number, s: number) =>
        g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(this.q.flatMap((r) => r.slice(i, i + s))), s));
      at('aP', 0, 3);
      at('aS', 3, 4);
      at('aC', 7, 3);
      at('aT', 10, 2);
      g.instanceCount = this.q.length;
      this.put('q', g, quadMat(), 5);
    }
    if (this.dirty.c) {
      this.dirty.c = false;
      const g = new THREE.InstancedBufferGeometry(),
        s = 16,
        p: number[] = [],
        ix: number[] = [];
      for (let j = 0; j < 2; j++)
        for (let i = 0; i <= s; i++) {
          p.push(Math.sin((i / s) * TAU), -j, Math.cos((i / s) * TAU));
          if (!j && i < s) ix.push(i, i + s + 1, i + 1, i + 1, i + s + 1, i + s + 2);
        }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      const at = (n: string, i: number, k: number) =>
        g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(this.c.flatMap((r) => r.slice(i, i + k))), k));
      at('aP', 0, 3);
      at('aS', 3, 4);
      at('aC', 7, 3);
      at('aL', 10, 1);
      g.instanceCount = this.c.length;
      this.put('c', g, coneMat(), 4);
    }
    return this;
  }
  /** where a lamp's moths go: its bulb, not the light under it */
  bulbs = new Map<LightDef, THREE.Vector3>();
  private update(dt: number) {
    this.flush();
    let ch = false;
    const L = this.lights,
      v = this.v;
    for (let i = 0; i < L.length; i++) {
      const k = this.fresh && L[i].on ? 1 : L[i].v;
      if (Math.abs(v[i] - k) > 0.002) {
        v[i] = k;
        ch = true;
      }
    }
    if (ch || this.fresh) this.tex.needsUpdate = true;
    this.swarm(dt);
    this.fresh = false;
  }
  private swarm(dt: number) {
    const A = this.moths.mesh.geometry.getAttribute('aC') as THREE.InstancedBufferAttribute,
      cam = E.cam.position,
      n = this.per;
    this.seen -= dt;
    /* which lamps are worth it: looked at four times a second, not every frame */
    if (this.seen <= 0) {
      this.seen = 0.25;
      const near: { l: LightDef; d: number }[] = [];
      for (const l of this.w.lights) if (l.moths && (l.on || this.swarms.has(l))) near.push({ l, d: l.p.distanceToSquared(cam) });
      near.sort((a, b) => a.d - b.d);
      const keep = new Set(near.filter((q, i) => i < LAMPS && q.d < FAR * FAR).map((q) => q.l));
      for (const [l, s] of this.swarms)
        if (!keep.has(l)) {
          this.slots[s.slot] = null;
          for (let j = 0; j < n; j++) A.setXYZ(s.slot * n + j, 0, -999, 0);
          A.needsUpdate = true;
          this.swarms.delete(l);
          /* it was left behind with its moths, so they are there when somebody comes back */
          if (l.on) this.home.set(l, s.at);
          else this.home.delete(l);
        }
      for (const l of keep)
        if (l.on && !this.swarms.has(l)) {
          const slot = this.slots.indexOf(null);
          if (slot < 0) break;
          const was = this.home.get(l),
            s: Swarm = { l, p: this.bulbs.get(l) || l.p, at: this.fresh ? 99 : (was ?? (this.lit.has(l) ? 99 : 0)), slot, n: -1 };
          this.slots[slot] = s;
          this.swarms.set(l, s);
        }
      /* a lamp that was already burning far away has its moths */
      for (const l of this.w.lights) if (l.moths) l.on ? this.lit.add(l) : this.lit.delete(l);
    }
    for (const [l, s] of this.swarms) {
      const [a0, a1] = this.arrive;
      if (l.on) s.at += dt;
      else {
        s.at = Math.min(s.at, a1 + 2.5) - dt * 3.2;
        if (s.at <= 0) {
          this.slots[s.slot] = null;
          for (let j = 0; j < n; j++) A.setXYZ(s.slot * n + j, 0, -999, 0);
          A.needsUpdate = true;
          this.swarms.delete(l);
          this.home.delete(l);
          continue;
        }
      }
      const full = l.on && s.at > a1 + 2.6;
      if (full && s.n === n) continue;
      for (let j = 0; j < n; j++) {
        const t0 = a0 + ((a1 - a0) * j) / n,
          k = smooth(t0, t0 + 2.5, s.at),
          i = s.slot * n + j,
          f = this.from[i];
        if (k <= 0) A.setXYZ(i, 0, -999, 0);
        else A.setXYZ(i, s.p.x + f[0] * (1 - k), s.p.y + f[1] * (1 - k), s.p.z + f[2] * (1 - k));
      }
      s.n = full ? n : -1;
      A.needsUpdate = true;
    }
    const any = this.swarms.size > 0;
    if (any !== this.shown) this.moths.mesh.visible = this.shown = any;
  }
  private shown = false;
  private home = new Map<LightDef, number>();
  private lit = new Set<LightDef>();
}

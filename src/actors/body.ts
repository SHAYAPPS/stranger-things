// What a body is made of on the screen: one material for everything (cloth, skin, eyes, hair, leather, brass), and a way to make the same body again with fewer triangles.
import * as THREE from 'three';
import { patch } from '../gfx/materials';
import { canvas } from '../core/util';

/** how a surface behaves. plain; cloth (a weave, dark on the inside); skin; eye (drawn in the shader); metal (z says how much); light (z says how strongly) */
export const KIND = { plain: 0, cloth: 1, skin: 2, eye: 3, metal: 4, light: 5 } as const;
/** one surface as four bytes for the `mt` attribute: roughness 0-1, rim light 0-2, then fuzz 0-2 / how metallic 0-1 / how bright 0-20 */
export const surf = (rough: number, rim = 1, z = 0, kind: number = KIND.plain): number[] => [
  Math.round(Math.min(1, rough) * 255),
  Math.round(Math.min(1, rim / 2) * 255),
  Math.round(Math.min(1, kind === KIND.light ? z / 20 : kind === KIND.metal ? z : z / 2) * 255),
  kind,
];
const HEAD = `varying vec4 vMt;uniform float uSoak,uPupil,uWeave;
#define KIND(k) (abs(vMt.w*255.-k)<.5)
vec3 eyeLook(vec2 q,vec3 iris){
 float r=length(q),f=fwidth(r)*.8+.004,a=atan(q.y,q.x),pu=uPupil;
 float st=.5+.5*sin(a*21.+sin(a*9.+1.)*2.2);
 vec3 c=iris*mix(1.75,.62,smoothstep(pu,.47,r))*(.82+.34*st*smoothstep(pu,.4,r));
 c*=1.-.8*smoothstep(.385,.475,r);
 c=mix(vec3(.0035),c,smoothstep(pu-f,pu+f,r));
 vec3 w=mix(vec3(.80,.765,.72),vec3(.52,.27,.23),.55*smoothstep(.58,1.02,r));
 return mix(c,w,smoothstep(.475-f,.475+f,r));
}
`;
/** everything about a person in one draw. `map` is their cloth; whatever has no cloth points at a white corner of it. Extra knobs per person: `userData.soak` (0 dry, 1 dripping), `userData.pupil` */
export function bodyMaterial(map: THREE.Texture, weave = 640) {
  const m = patch(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide }), {
      rim: 1,
      fuzz: 1,
    }) as THREE.MeshStandardMaterial,
    first = m.onBeforeCompile,
    u = { uSoak: { value: 0 }, uPupil: { value: 0.2 }, uWeave: { value: weave } };
  /* the side away from the light throws the shadow, so nobody shades their own cheek */
  m.shadowSide = THREE.BackSide;
  m.userData.soak = u.uSoak;
  m.userData.pupil = u.uPupil;
  m.onBeforeCompile = (s, r) => {
    first.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec4 mt;varying vec4 vMt;\n' + s.vertexShader.replace('void main() {', 'void main() {\n vMt=mt;');
    s.fragmentShader =
      HEAD +
      s.fragmentShader
        .replace(/#define RIM [\d.]+/, '#define RIM (vMt.y*2.)')
        .replace(/#define FUZZ [\d.]+/, '#define FUZZ (vMt.w*255.<3.5?vMt.z*2.:0.)')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec3 eyeC=vec3(0.);bool isEye=KIND(3.);
 if(isEye){eyeC=eyeLook(vMapUv*2.-1.,vColor.rgb);diffuseColor.rgb=eyeC;}
 if(KIND(1.)&&!gl_FrontFacing)diffuseColor.rgb*=.3;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 roughnessFactor*=vMt.x;
 if(uSoak>0.&&!isEye){float w=uSoak*(KIND(2.)?.45:1.);diffuseColor.rgb*=1.-(KIND(2.)?.06:.5)*w;roughnessFactor=mix(roughnessFactor,.22,w*.8);}`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
 if(KIND(4.))metalnessFactor=vMt.z;
 if(isEye){diffuseColor.rgb=eyeC;roughnessFactor=.12;}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 if(KIND(1.)&&uWeave>0.){vec2 q=vMapUv*uWeave;vec2 g=vec2(cos(q.x)*step(.5,fract(q.y*.0796)),cos(q.y)*step(.5,fract(q.x*.0796)));normal=normalize(normal+.06*vec3(g,0.));}`,
        )
        .replace(
          '#include <opaque_fragment>',
          ` { vec3 got=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
  if(KIND(2.)){float nv=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*vec3(1.,.32,.18)*.1*nv*got;}
  if(isEye){vec3 V=normalize(vViewPosition);float h=smoothstep(.972,.99,dot(normal,normalize(vec3(-.34,.42,.85))))+.35*smoothstep(.985,.996,dot(normal,normalize(vec3(.3,-.3,.9))));
   float lum=dot(got,vec3(.3,.6,.1));outgoingLight*=1.-.42*smoothstep(.12,.8,normal.y);outgoingLight+=eyeC*.03+h*(.035+1.1*min(lum/max(dot(eyeC,vec3(.3,.6,.1)),.02),1.2));}
  if(KIND(5.))outgoingLight=diffuseColor.rgb*vMt.z*20.; }
#include <opaque_fragment>`,
        );
  };
  m.customProgramCacheKey = () => 'body2';
  return m;
}

// ---------- parts of a body, and what becomes of them further away
/** [how fine the grid is, the last step of detail that still has it] */
const PARTS = {
  body: [1, 9],
  jacket: [1, 9],
  armL: [0.95, 9],
  armR: [0.95, 9],
  handL: [0.62, 9],
  handR: [0.62, 9],
  legL: [1, 9],
  legR: [1, 9],
  shoeL: [0.85, 9],
  shoeR: [0.85, 9],
  skirt: [1, 9],
  neck: [0.8, 9],
  collar: [0.6, 3],
  scarf: [0.7, 9],
  head: [0.52, 9],
  eyes: [0.5, 2],
  lids: [0.5, 1],
  lash: [0.5, 0],
  brow: [0.36, 3],
  mouth: [0.42, 3],
  teeth: [0.5, 0],
  hair: [0.9, 9],
  locks: [0.9, 9],
  hat: [0.8, 9],
  specs: [0.3, 1],
  gear: [0.7, 3],
  pack: [0.9, 9],
  hidden: [1, 0],
} as const;
export type Part = keyof typeof PARTS;
const PN = Object.keys(PARTS) as Part[],
  PV = Object.values(PARTS);
export const partId = (p: Part) => PN.indexOf(p);

/** triangles as plain numbers, before they go to the graphics card */
export interface Soup {
  n: number;
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  col: Float32Array;
  mt: Uint8Array;
  si: Uint8Array;
  sw: Float32Array;
  /** which part of the body */ pt: Uint8Array;
  /** which piece of the cloth: 0 none */ ch: Uint8Array;
  ix: Uint32Array;
  /** the locks of hair with fewer rings, and fewer still: what the first two lighter bodies use for them */ thin?: Uint32Array[];
}
/** the same, packed small. `col` and `uv` are what is multiplied, as for a Soup */
export interface Pack {
  n: number;
  pos: Float32Array;
  nor: Int16Array;
  col: Uint16Array;
  uv: Uint16Array;
  mt: Uint8Array;
  si: Uint8Array;
  sw: Uint8Array;
  ix: Uint16Array | Uint32Array;
  /** cloth is painted into `col`, so no texture is needed */ flat: boolean;
}
const c16 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 65535 : Math.round(v * 65535));
export function pack(s: Soup, flat = false): Pack {
  const n = s.n,
    nor = new Int16Array(n * 4),
    col = new Uint16Array(n * 4),
    uv = new Uint16Array(n * 2),
    sw = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      nor[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, s.nor[i * 3 + k])) * 32767);
      col[i * 4 + k] = c16(s.col[i * 3 + k]);
    }
    col[i * 4 + 3] = 65535;
    uv[i * 2] = c16(s.uv[i * 2]);
    uv[i * 2 + 1] = c16(s.uv[i * 2 + 1]);
    /* the four weights have to add up exactly, or a person far from the middle of the world shrinks towards it */
    let t = 0,
      b = 0;
    for (let k = 0; k < 4; k++) {
      const w = Math.round(s.sw[i * 4 + k] * 255);
      sw[i * 4 + k] = w;
      t += w;
      if (w > sw[i * 4 + b]) b = k;
    }
    sw[i * 4 + b] += 255 - t;
  }
  return { n, pos: s.pos, nor, col, uv, mt: s.mt, si: s.si, sw, ix: n < 65536 ? new Uint16Array(s.ix) : s.ix, flat };
}
/** a geometry of its own from a pack */
export function geometry(p: Pack) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2, true));
  g.setAttribute('color', new THREE.BufferAttribute(p.col, 4, true));
  g.setAttribute('mt', new THREE.BufferAttribute(p.mt, 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(p.si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(p.sw, 4, true));
  g.setIndex(new THREE.BufferAttribute(p.ix, 1));
  return g;
}
/** the same body on a coarser grid: every cell keeps one point, set where the surfaces that ran through it meet. `cloth` (small, read back once) paints the cloth into the points */
export function weld(S: Soup, cell: number, step: number, bones: number, cloth?: { px: Uint8ClampedArray; w: number; h: number } | null): Soup {
  const LOCK = partId('locks'),
    HAIR = partId('hair'),
    n = S.n,
    thin = S.thin?.[0],
    next = S.thin?.slice(1);
  let I = S.ix;
  if (thin) {
    const l: number[] = [];
    for (let t = 0; t < I.length; t += 3) if (S.pt[I[t]] !== LOCK) l.push(I[t], I[t + 1], I[t + 2]);
    I = new Uint32Array(l.length + thin.length);
    I.set(l);
    I.set(thin, l.length);
  }
  /* points nobody uses would only pull the others about */
  const live = new Uint8Array(n);
  for (const i of I) live[i] = 1;
  if (next) for (const l of next) for (const i of l) live[i] = 1;
  const pid = new Int32Array(n).fill(-1),
    vid = new Int32Array(n).fill(-1),
    pm = new Map<number, number>(),
    vm = new Map<number, number>(),
    vp: number[] = [],
    vf: number[] = [];
  let np = 0,
    nv = 0;
  for (let i = 0; i < n; i++) {
    const P = PV[S.pt[i]];
    if (P[1] < step || !live[i]) continue;
    const s = cell * P[0],
      k =
        thin && S.pt[i] === LOCK
          ? -1 - i
          : (((Math.round(S.pos[i * 3] / s) + 512) * 4096 + Math.round(S.pos[i * 3 + 1] / s) + 256) * 1024 + Math.round(S.pos[i * 3 + 2] / s) + 512) *
              32 +
            S.pt[i];
    let p = pm.get(k);
    if (p === undefined) pm.set(k, (p = np++));
    pid[i] = p;
    /* a point may carry two pieces of cloth, or both ends of one: same place, two vertices */
    const kd = S.mt[i * 4 + 3],
      u = S.uv[i * 2],
      /* a point may lie on two kinds of stuff, or on a red shoe and its white sole: those are kept apart as well */
      hue =
        S.ch[i] || kd === KIND.skin || S.pt[i] === LOCK || S.pt[i] === HAIR
          ? 0
          : tone(S.col[i * 3]) + tone(S.col[i * 3 + 1]) * 3 + tone(S.col[i * 3 + 2]) * 9,
      q = (((p * 8 + kd) * 8 + S.ch[i]) * 4 + (S.ch[i] && !cloth ? side(u, S.ch[i]) : 0)) * 32 + hue;
    let v = vm.get(q);
    if (v === undefined) {
      vm.set(q, (v = nv++));
      vp.push(p);
      vf.push(i);
    }
    vid[i] = v;
  }
  const mean = new Float64Array(np * 4),
    Q = new Float64Array(np * 10),
    nor = new Float32Array(nv * 3),
    col = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    cnt = new Float32Array(nv),
    W = new Float32Array(nv * bones),
    P = S.pos;
  for (let i = 0; i < n; i++) {
    const v = vid[i];
    if (v < 0) continue;
    const p = pid[i];
    mean[p * 4] += P[i * 3];
    mean[p * 4 + 1] += P[i * 3 + 1];
    mean[p * 4 + 2] += P[i * 3 + 2];
    mean[p * 4 + 3]++;
    cnt[v]++;
    let r = 1,
      g = 1,
      b = 1;
    if (cloth && S.ch[i]) {
      const o =
        (Math.min(cloth.h - 1, Math.max(0, Math.floor((1 - S.uv[i * 2 + 1]) * cloth.h))) * cloth.w +
          Math.min(cloth.w - 1, Math.max(0, Math.floor(S.uv[i * 2] * cloth.w)))) *
        4;
      r = LIN[cloth.px[o]];
      g = LIN[cloth.px[o + 1]];
      b = LIN[cloth.px[o + 2]];
    }
    nor[v * 3] += S.nor[i * 3];
    nor[v * 3 + 1] += S.nor[i * 3 + 1];
    nor[v * 3 + 2] += S.nor[i * 3 + 2];
    col[v * 3] += S.col[i * 3] * r;
    col[v * 3 + 1] += S.col[i * 3 + 1] * g;
    col[v * 3 + 2] += S.col[i * 3 + 2] * b;
    uv[v * 2] += S.uv[i * 2];
    uv[v * 2 + 1] += S.uv[i * 2 + 1];
    for (let k = 0; k < 4; k++) W[v * bones + S.si[i * 4 + k]] += S.sw[i * 4 + k];
  }
  const ix: number[] = [],
    seen = new Set<number>();
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t],
      b = I[t + 1],
      c = I[t + 2],
      pa = pid[a],
      pb = pid[b],
      pc = pid[c];
    if (pa < 0 || pb < 0 || pc < 0) continue;
    const ux = P[b * 3] - P[a * 3],
      uy = P[b * 3 + 1] - P[a * 3 + 1],
      uz = P[b * 3 + 2] - P[a * 3 + 2],
      vx = P[c * 3] - P[a * 3],
      vy = P[c * 3 + 1] - P[a * 3 + 1],
      vz = P[c * 3 + 2] - P[a * 3 + 2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-12) {
      nx /= l;
      ny /= l;
      nz /= l;
      const d = -(nx * P[a * 3] + ny * P[a * 3 + 1] + nz * P[a * 3 + 2]);
      for (let k = 0; k < 3; k++) {
        const p = k === 0 ? pa : k === 1 ? pb : pc;
        if ((k === 1 && p === pa) || (k === 2 && (p === pa || p === pb))) continue;
        const o = p * 10;
        Q[o] += l * nx * nx;
        Q[o + 1] += l * nx * ny;
        Q[o + 2] += l * nx * nz;
        Q[o + 3] += l * ny * ny;
        Q[o + 4] += l * ny * nz;
        Q[o + 5] += l * nz * nz;
        Q[o + 6] += l * nx * d;
        Q[o + 7] += l * ny * d;
        Q[o + 8] += l * nz * d;
        Q[o + 9] += l;
      }
    }
    if (pa === pb || pb === pc || pa === pc) continue;
    const lo = Math.min(pa, pb, pc),
      hi = Math.max(pa, pb, pc),
      mi = pa + pb + pc - lo - hi,
      key = (lo * 16384 + mi) * 16384 + hi;
    if (seen.has(key)) continue;
    seen.add(key);
    ix.push(vid[a], vid[b], vid[c]);
  }
  const pp = new Float32Array(np * 3);
  for (let p = 0; p < np; p++) {
    const c = mean[p * 4 + 3],
      mx = mean[p * 4] / c,
      my = mean[p * 4 + 1] / c,
      mz = mean[p * 4 + 2] / c,
      o = p * 10,
      w = Q[o + 9];
    let x = mx,
      y = my,
      z = mz;
    if (w > 1e-12) {
      const e = 0.12 * w,
        a = Q[o] + e,
        b = Q[o + 1],
        d = Q[o + 2],
        f = Q[o + 3] + e,
        g = Q[o + 4],
        h = Q[o + 5] + e,
        r = -Q[o + 6] + e * mx,
        s = -Q[o + 7] + e * my,
        t = -Q[o + 8] + e * mz,
        A = f * h - g * g,
        B = d * g - b * h,
        C = b * g - d * f,
        D = a * A + b * B + d * C;
      if (Math.abs(D) > 1e-18) {
        x = (A * r + B * s + C * t) / D;
        y = (B * r + (a * h - d * d) * s + (b * d - a * g) * t) / D;
        z = (C * r + (b * d - a * g) * s + (a * f - b * b) * t) / D;
        const lim = cell * 0.55,
          q = Math.hypot(x - mx, y - my, z - mz);
        if (!(q < lim)) {
          const k = lim / (q || 1);
          x = mx + (x - mx) * k;
          y = my + (y - my) * k;
          z = mz + (z - mz) * k;
        }
      }
    }
    pp[p * 3] = x;
    pp[p * 3 + 1] = y;
    pp[p * 3 + 2] = z;
  }
  if (step > 1) {
    /* locks of hair fall into each other: let their light and shade run together instead of leaving spots */
    const near = new Float32Array(nv * 7);
    for (let r = 0; r < 2; r++) {
      near.fill(0);
      if (!r)
        for (let v = 0; v < nv; v++)
          for (let k = 0; k < 3; k++) {
            col[v * 3 + k] /= cnt[v];
            nor[v * 3 + k] /= cnt[v];
          }
      for (let t = 0; t < ix.length; t += 3) {
        const p = S.pt[vf[ix[t]]];
        if (p !== LOCK && p !== HAIR) continue;
        for (let e = 0; e < 3; e++) {
          const a = ix[t + e],
            b = ix[t + ((e + 1) % 3)];
          for (let k = 0; k < 3; k++) {
            near[a * 7 + k] += col[b * 3 + k];
            near[b * 7 + k] += col[a * 3 + k];
            near[a * 7 + 3 + k] += nor[b * 3 + k];
            near[b * 7 + 3 + k] += nor[a * 3 + k];
          }
          near[a * 7 + 6]++;
          near[b * 7 + 6]++;
        }
      }
      for (let v = 0; v < nv; v++) {
        const c = near[v * 7 + 6];
        if (!c) continue;
        for (let k = 0; k < 3; k++) {
          col[v * 3 + k] = col[v * 3 + k] * 0.45 + (near[v * 7 + k] / c) * 0.55;
          nor[v * 3 + k] = nor[v * 3 + k] * 0.45 + (near[v * 7 + 3 + k] / c) * 0.55;
        }
      }
    }
  } else for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) col[v * 3 + k] /= cnt[v];
  const pos = new Float32Array(nv * 3),
    si = new Uint8Array(nv * 4),
    sw = new Float32Array(nv * 4),
    mt = new Uint8Array(nv * 4),
    pt = new Uint8Array(nv),
    ch = new Uint8Array(nv);
  for (let v = 0; v < nv; v++) {
    const p = vp[v],
      f = vf[v],
      c = cnt[v];
    for (let k = 0; k < 3; k++) pos[v * 3 + k] = pp[p * 3 + k];
    uv[v * 2] /= c;
    uv[v * 2 + 1] /= c;
    const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]);
    if (l > 1e-6) for (let k = 0; k < 3; k++) nor[v * 3 + k] /= l;
    else for (let k = 0; k < 3; k++) nor[v * 3 + k] = S.nor[f * 3 + k];
    for (let k = 0; k < 4; k++) mt[v * 4 + k] = S.mt[f * 4 + k];
    /* an open jacket this far away must not show as a black hole */
    if (cloth && mt[v * 4 + 3] === KIND.cloth) mt[v * 4 + 3] = KIND.plain;
    pt[v] = S.pt[f];
    ch[v] = cloth ? 0 : S.ch[f];
    /* the four bones that matter most to everything that fell into this cell */
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      let b = 0,
        bw = 0;
      for (let j = 0; j < bones; j++) {
        const w = W[v * bones + j];
        if (w > bw) {
          bw = w;
          b = j;
        }
      }
      if (bw <= 0) break;
      W[v * bones + b] = 0;
      si[v * 4 + k] = b;
      sw[v * 4 + k] = bw;
      sum += bw;
    }
    for (let k = 0; k < 4; k++) sw[v * 4 + k] /= sum || 1;
  }
  return {
    n: nv,
    pos,
    nor,
    uv,
    col,
    mt,
    si,
    sw,
    pt,
    ch,
    ix: new Uint32Array(ix),
    thin: next?.length ? next.map((l) => l.map((i) => vid[i])) : undefined,
  };
}
const tone = (v: number) => (v < 0.09 ? 0 : v < 0.42 ? 1 : 2);
const LIN = new Float32Array(256).map((_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

// ---------- the sheet of cloth: x, y, w, h in 1024 x 2048. Number 1 is the first; 0 means "no cloth" and points at the white corner
export const SHEET = {
  torso: [0, 0, 1024, 512],
  jack: [0, 512, 1024, 512],
  slL: [0, 1024, 512, 256],
  slR: [512, 1024, 512, 256],
  /* both legs wear the same piece */
  leg: [0, 1280, 512, 512],
  face: [512, 1280, 512, 512],
  misc: [0, 1792, 992, 256],
} as const;
export type SK = keyof typeof SHEET;
const SV = Object.values(SHEET);
export const sheetId = (k?: SK) => (k ? Object.keys(SHEET).indexOf(k) + 1 : 0);
export const WHITE: [number, number] = [1014 / 1024, 1 - 1920 / 2048];
/** which end of its piece of cloth a point is on: the seam runs down the back, where 0 meets 1 */
const side = (u: number, ch: number) => {
  const r = SV[ch - 1],
    q = (u * 1024 - r[0]) / r[2];
  return q < 0.2 ? 1 : q > 0.8 ? 2 : 0;
};
/** the sheet, painted small for people further away: every piece on its own, so that a hem does not bleed into the next piece */
export function small(cv: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const [c, g] = canvas(w, h),
    a = cv.width / 1024,
    kx = w / 1024,
    ky = h / 2048;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  for (const r of SV) g.drawImage(cv, r[0] * a + 1, r[1] * a + 1, r[2] * a - 2, r[3] * a - 2, r[0] * kx, r[1] * ky, r[2] * kx, r[3] * ky);
  return c;
}
/** read a small sheet back once, to paint its colours into points */
export function pixels(cv: HTMLCanvasElement, w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(cv, 0, 0, w, h);
  return { px: g.getImageData(0, 0, w, h).data, w, h };
}
let one: THREE.DataTexture | null = null;
/** for bodies that have all their colour in the points */
export const whiteTex = () => {
  if (!one) {
    one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    one.colorSpace = THREE.SRGBColorSpace;
    one.needsUpdate = true;
  }
  return one;
};

/** anything built from ordinary meshes (a mug, a bicycle wheel, a dog's head), as one lump: its colours, roughness and glow go into the points. Every mesh must hang still in `o` */
export function lump(o: THREE.Object3D, bone = 0): Soup {
  o.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(),
    M = new THREE.Matrix4(),
    N = new THREE.Matrix3(),
    v = new THREE.Vector3(),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    mt: number[] = [],
    ix: number[] = [];
  o.traverse((m: any) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    const g = m.geometry as THREE.BufferGeometry,
      A = g.attributes,
      mm = m.material,
      c = mm.color || new THREE.Color(1, 1, 1),
      base = pos.length / 3,
      lit = mm.isMeshBasicMaterial ? Math.max(1, c.r, c.g, c.b) : 0,
      met = mm.metalnessMap ? 0 : (mm.metalness ?? 0),
      s = lit
        ? surf(1, 0, lit, KIND.light)
        : met > 0.08
          ? surf(mm.roughness, 0.6, met, KIND.metal)
          : surf(mm.roughnessMap ? 0.75 : mm.roughness, 0.9, 0.15);
    M.multiplyMatrices(inv, m.matrixWorld);
    N.getNormalMatrix(M);
    for (let i = 0; i < A.position.count; i++) {
      v.fromBufferAttribute(A.position as any, i).applyMatrix4(M);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(A.normal as any, i)
        .applyMatrix3(N)
        .normalize();
      nor.push(v.x, v.y, v.z);
      const k = lit ? 1 / lit : 1,
        a = A.color && mm.vertexColors ? A.color : null;
      col.push(c.r * k * (a ? a.getX(i) : 1), c.g * k * (a ? a.getY(i) : 1), c.b * k * (a ? a.getZ(i) : 1));
      mt.push(...s);
    }
    const I = g.index;
    if (I) for (let i = 0; i < I.count; i++) ix.push(I.getX(i) + base);
    else for (let i = 0; i < A.position.count; i++) ix.push(i + base);
  });
  const n = pos.length / 3,
    uv = new Float32Array(n * 2),
    sw = new Float32Array(n * 4),
    si = new Uint8Array(n * 4).fill(bone);
  for (let i = 0; i < n; i++) {
    uv[i * 2] = WHITE[0];
    uv[i * 2 + 1] = WHITE[1];
    sw[i * 4] = 1;
  }
  return {
    n,
    pos: new Float32Array(pos),
    nor: new Float32Array(nor),
    uv,
    col: new Float32Array(col),
    mt: new Uint8Array(mt),
    si,
    sw,
    pt: new Uint8Array(n).fill(partId('body')),
    ch: new Uint8Array(n),
    ix: new Uint32Array(ix),
  };
}
/** several lumps that hang on different bones, as one */
export function together(l: Soup[]): Soup {
  const n = l.reduce((a, s) => a + s.n, 0),
    ni = l.reduce((a, s) => a + s.ix.length, 0),
    o: Soup = {
      n,
      pos: new Float32Array(n * 3),
      nor: new Float32Array(n * 3),
      uv: new Float32Array(n * 2),
      col: new Float32Array(n * 3),
      mt: new Uint8Array(n * 4),
      si: new Uint8Array(n * 4),
      sw: new Float32Array(n * 4),
      pt: new Uint8Array(n),
      ch: new Uint8Array(n),
      ix: new Uint32Array(ni),
    };
  let b = 0,
    j = 0;
  for (const s of l) {
    o.pos.set(s.pos, b * 3);
    o.nor.set(s.nor, b * 3);
    o.uv.set(s.uv, b * 2);
    o.col.set(s.col, b * 3);
    o.mt.set(s.mt, b * 4);
    o.si.set(s.si, b * 4);
    o.sw.set(s.sw, b * 4);
    o.pt.set(s.pt, b);
    o.ch.set(s.ch, b);
    for (let i = 0; i < s.ix.length; i++) o.ix[j++] = s.ix[i] + b;
    b += s.n;
  }
  return o;
}

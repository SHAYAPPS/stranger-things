// What the lake leaves behind when it goes down nine feet: a wide pale ring of stones, with a line for every week.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { mat, U } from '../../gfx/materials';
import { tex } from '../../gfx/textures';
import { E } from '../../core/engine';
import { fbm, lerp, rng, smooth, TAU } from '../../core/util';
import type { ShoreV } from './index';
/** where the water ends, for each x */
export const shoreZ = (x: number) => 2.5 + 3.2 * (fbm(x * 0.05 + 4, 2, 3) - 0.5) * 2 * smooth(3.5, 14, Math.abs(x)) + 0.0006 * x * x;
/** the road's own height. It keeps its grade straight into the water. In the fog it simply keeps going */
export const roadY = (z: number, fog: boolean) =>
  fog ? lerp(1.0, -0.5, smooth(-30, 40, z)) : z < -4 ? lerp(0.62, 2.5, smooth(-4, -62, z)) : 0.62 - 0.105 * (z + 4);
export const height = (fog: boolean) => (x: number, z: number) => {
  const a = Math.abs(x),
    rd = smooth(9, 4.2, a),
    s = shoreZ(x);
  const land = 0.55 + smooth(s + 9, s - 26, z) * 2.2 + (fbm(x * 0.045, z * 0.045, 4) - 0.5) * 2.4 * smooth(5, 16, a) * smooth(s + 2, s - 12, z);
  // a shelf as wide as a wading child would like it, and then the old valley
  const q = z - s,
    bed = q < 0 ? -0.28 * q - 0.05 : -0.05 - 0.09 * q - 0.2 * Math.max(0, q - 6);
  let h = z < s - 3 ? land : lerp(land, bed, smooth(s - 3.4, s + 3, z));
  if (z > s + 3) h = Math.max(bed, -7);
  const rh = roadY(z, fog);
  if (fog)
    h =
      rh -
      0.12 +
      (fbm(x * 0.06, z * 0.06, 4) - 0.42) * 2.2 * smooth(5, 18, a) * (Math.hypot(x + 12.5, z - 38) < 9 || Math.hypot(x - 14, z - 50) < 8 ? 0.1 : 1);
  return lerp(h, Math.max(rh, -7), rd);
};
const NOISE = `float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
/* the lines the water left, one below the other: x how pale, y how dark the line itself is */
vec2 lines(vec3 q){float y=q.y+.035*(gn(q.xz*.9)-.5)+.012*(gn(q.xz*6.)-.5);float s=y/.23;float f=fract(s);float id=floor(s);
 return vec2(.9+.22*gh(vec2(id,3.7)),smoothstep(.1,.02,f)*(.35+.65*gn(q.xz*2.3+id*7.)));}
`;
const wrap = (m: THREE.MeshStandardMaterial, key: string, u: Record<string, any>, f: (s: string) => string) => {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s: any, r: any) => {
    before.call(m, s, r);
    for (const k in u) s.uniforms[k] = u[k];
    s.fragmentShader = f(s.fragmentShader);
  };
  m.customProgramCacheKey = () => key;
  return m;
};
let gm: THREE.MeshStandardMaterial | null = null;
const gu = { uBare: { value: 0 }, uLap: U.uTime };
/** one material for the whole ground: leaves and grass above, then dirt, then the bare stones with their lines, then mud and wet */
export function groundMat(fog: boolean) {
  gu.uBare.value = fog ? 1 : 0;
  if (gm) return gm;
  const T = (k: string) => tex(k),
    s = (t: THREE.Texture) => ({ value: t });
  gm = wrap(
    mat('pebbles', { key: 'shoreground' }),
    'shoreground',
    {
      ...gu,
      tL: s(T('leaves').map),
      tG: s(T('grass').map),
      tD: s(T('dirt').map),
      tS: s(T('silt').map),
      tLN: s(T('leaves').normalMap),
      tSN: s(T('silt').normalMap),
    },
    (f) =>
      `uniform sampler2D tL,tG,tD,tS,tLN,tSN;uniform float uBare;float gVeg,gMud,gWet;\n` +
      f
        .replace('void main() {', NOISE + 'void main() {')
        .replace(
          '#include <map_fragment>',
          `{ vec2 p=vWP.xz;float ax=abs(p.x);float road=smoothstep(8.,4.6,ax);
   float n1=gn(p*.33),n2=gn(p*1.7),n3=gn(p*6.5);float ed=(n1-.5)*.7+(n2-.5)*.32+(n3-.5)*.2;
   float up=uBare>.5?smoothstep(-12.,-24.,p.y+ed*12.):smoothstep(-.12,.2,vWP.y-mix(1.72,.98,road)+ed*.75);
   vec2 L=lines(vWP);
   vec3 peb=texture2D(map,vMapUv).rgb;float pl=dot(peb,vec3(.33));
   peb=mix(vec3(pl),peb,.62)*vec3(1.72,1.68,1.56);
   vec3 silt=texture2D(tS,p/6.).rgb*vec3(1.42,1.34,1.2);
   float mud=smoothstep(.5,.66,gn(p*.14+3.)*.6+n1*.25+n2*.15);
   if(uBare>.5)mud=max(mud,smoothstep(-8.,16.,p.y+ed*10.));
   vec3 bare=mix(peb,silt,mud*.86);
   bare*=L.x;bare=mix(bare,bare*vec3(.42,.4,.36),L.y*(uBare>.5?.35:.8));
   vec3 lv=texture2D(tL,p/3.5).rgb,gr=texture2D(tG,p/5.).rgb,di=texture2D(tD,p/4.).rgb;
   float wood=smoothstep(.42,.62,gn(p*.11+9.)*.7+n2*.3);
   vec3 veg=mix(gr*1.12,lv*1.12,wood);veg=mix(veg,di*1.15,road*.72*smoothstep(.75,.3,n2));
   /* a hand's width of bleached grass where it begins */
   float lip=smoothstep(0.,.35,up)*smoothstep(1.,.5,up);
   vec3 c=mix(bare,veg,up);c=mix(c,vec3(.34,.27,.16)*(.6+.8*n3),lip*.55);
   float lap=.022*sin(uTime*.75+p.x*.55)+.01*sin(uTime*1.31-p.x*1.3);
   gWet=uBare>.5?.35*(1.-up):smoothstep(.17,.05,vWP.y+(n2-.5)*.08-lap*.8);
   c*=mix(vec3(1.),vec3(.5,.5,.52),gWet);
   if(uBare<.5){float dp=max(0.,-vWP.y);c=mix(c,c*vec3(.62,.72,.6),smoothstep(0.,.5,dp));}
   gVeg=up;gMud=mud*(1.-up);
   diffuseColor.rgb*=c; }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{ vec2 p=vWP.xz;vec3 mN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;vec3 sN=texture2D(tSN,p/6.).xyz*2.-1.;vec3 lN=texture2D(tLN,p/3.5).xyz*2.-1.;
   mN=mix(mN,sN,gMud*.85);mN=mix(mN,lN,gVeg);mN.xy*=mix(1.,.55,gWet);normal=normalize(tbn*mN); }`,
        )
        .replace('float upF=0.;', 'roughnessFactor=mix(mix(roughnessFactor,.93,max(gVeg,gMud*.7)),.24,gWet);\n float upF=0.;'),
  );
  return gm;
}
/** tide lines and a wet foot on anything that stands or lies on the bare ring */
export const lined = (kind: string | null, o: any = {}) => {
  const key = 'lined:' + kind + (o.key || '');
  const m = mat(kind, { ...o, key });
  if (!m.userData.lined) {
    m.userData.lined = 1;
    wrap(m, key, {}, (f) =>
      f.replace('void main() {', NOISE + 'void main() {').replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 if(vWP.y<2.9){vec2 L=lines(vWP+vec3(0.,.02,0.));diffuseColor.rgb*=mix(1.,L.x,.7);diffuseColor.rgb*=1.-.6*L.y;float w=smoothstep(.2,.02,vWP.y);diffuseColor.rgb*=1.-.55*w;}`,
      ),
    );
  }
  return m;
};
/** the ground itself on a grid that is fine where you stand at the water and coarse in the woods */
export function land(w: World, v: ShoreV) {
  const fog = v === 'fog',
    b = w.b,
    h = w.phys.height,
    xs: number[] = [],
    zs: number[] = [];
  const steps = (a: number[], p: [number, number, number][]) => {
    for (const [from, to, st] of p) for (let q = from; q < to - 1e-6; q += st) a.push(q);
    a.push(p[p.length - 1][1]);
  };
  steps(xs, [
    [-60, -28, 2.5],
    [-28, 28, 1],
    [28, 61, 2.5],
  ]);
  steps(
    zs,
    fog
      ? [
          [-84, -20, 2],
          [-20, 56, 1.25],
          [56, 76, 2],
        ]
      : [
          [-84, -16, 2],
          [-16, 12, 0.8],
          [12, 48, 3],
        ],
  );
  b.use(groundMat(fog), '#ffffff');
  const g = b.g,
    t = 1 / g.tile,
    cast = b.cast,
    ch = b.chunk;
  b.cast = false;
  b.chunk = 0;
  b.use(groundMat(fog), '#ffffff');
  const id: number[] = [];
  for (const z of zs)
    for (const x of xs) {
      const e = 0.4;
      id.push(b.v(x, h(x, z), z, h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e), x * t, z * t));
    }
  const n = xs.length;
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      // far out nobody sees the bottom
      if (!fog && zs[j] > shoreZ(xs[i]) + 22) continue;
      const a = id[j * n + i],
        c = id[(j + 1) * n + i];
      b.tri(a, c, c + 1);
      b.tri(a, c + 1, a + 1);
    }
  b.cast = cast;
  b.chunk = ch;
}
/** one stone, not round and not square */
const stone = (seed: number, flat: number) => {
  const g = new THREE.IcosahedronGeometry(1, 2),
    p = g.attributes.position,
    q = new THREE.Vector3(),
    uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const k = 0.78 + 0.44 * fbm(q.x * 1.3 + seed * 3.1 + 9, q.y * 1.3 + q.z * 1.7 + seed, 3);
    // a few flat faces, as if it had been broken once and then rolled for a thousand years
    const c = Math.max(Math.abs(q.x * 0.8 + q.z * 0.6), Math.abs(q.z * 0.8 - q.x * 0.6), Math.abs(q.y));
    const s = k * lerp(1, 0.84 / Math.max(c, 0.6), 0.42);
    p.setXYZ(i, q.x * s, q.y * s * flat, q.z * s * (0.8 + 0.1 * seed));
    uv.push(q.x * 0.5 + q.y * 0.3, q.z * 0.5 + q.y * 0.4);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // smooth across the shared corners
  const m = new Map<string, THREE.Vector3>(),
    key = (i: number) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`,
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    b.sub(a);
    c.sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) {
      const y = key(i + k);
      if (!m.has(y)) m.set(y, new THREE.Vector3());
      m.get(y)!.add(b);
    }
  }
  for (let i = 0; i < p.count; i++) {
    const n = m.get(key(i))!.clone().normalize();
    n.toArray(N, i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
};
/** stones as the water sorts them: a row at the edge, a row at every old edge, big ones where they always lay */
export function stones(w: World, v: ShoreV) {
  const fog = v === 'fog',
    r = rng(8),
    h = w.phys.height,
    m = lined('stone', { bump: 0.7 }),
    dens = lerp(0.55, 1, Math.min(1, E.q.dens)),
    L: [number, number, number, number][][] = [[], [], []],
    put = (x: number, z: number, s: number) => L[Math.floor(r() * 3)].push([x, h(x, z) + s * 0.1, z, s]),
    // things people stand on, walk through or sit in stay clear of stones you would trip over
    keep = (x: number, z: number, s: number) =>
      Math.abs(x) < 4.4 + s * 0.6 ||
      (!fog && x > -26 && x < -4 && z < -8.4) ||
      (s > 0.16 &&
        ((Math.abs(x + 9.6) < 3 && z > -10 && z < 3.4) || (Math.abs(x + 14) < 1.8 && z < 15) || (Math.abs(x + 12) < 1.4 && Math.abs(z + 9) < 1.4))) ||
      (s > 0.16 && x > 4 && x < 21 && Math.abs(z - lerp(-8, 1.6, smooth(6, 20, x))) < 1.3) ||
      (fog &&
        (Math.hypot(x + 12.5, z - 38) < 8.5 ||
          Math.hypot(x - 14, z - 50) < 7 ||
          Math.hypot(x - 5.2, z - 22) < 1.6 ||
          Math.hypot(x + 5, z - 31.8) < 1.3));
  const zone = (n: number, f: () => [number, number], s: () => number) => {
    for (let i = 0; i < n * dens; i++) {
      const [x, z] = f(),
        q = s();
      if (!keep(x, z, q)) put(x, z, q);
    }
  };
  if (!fog) {
    // at the edge
    zone(
      210,
      () => {
        const x = r.s() * r.r(4, 36);
        return [x, shoreZ(x) + r.r(-1.6, 1.1)];
      },
      () => 0.05 + 0.13 * r() * r(),
    );
    // along the old lines, in rows that follow the ground
    zone(
      330,
      () => {
        const x = r.s() * r.r(4.6, 32),
          want = 0.46 + 0.46 * Math.floor(r() * 4);
        let z = shoreZ(x);
        for (let k = 0; k < 26 && h(x, z) < want; k++) z -= 0.5;
        return [x, z + r.r(-0.35, 0.35)];
      },
      () => 0.05 + 0.17 * r() * r(),
    );
    // the big ones, half in and half out
    zone(
      46,
      () => {
        const x = r.s() * r.r(5.5, 34);
        return [x, shoreZ(x) + r.r(-7, 5)];
      },
      () => r.r(0.22, 0.62),
    );
    for (const [x, z, s] of [
      [7.4, 1.4, 0.7],
      [16.8, 3.4, 0.95],
      [-19.2, 2.6, 0.8],
      [-24.5, 0.4, 1.1],
      [22.6, -1.2, 0.8],
      [6.3, -1.9, 0.42],
    ])
      put(x, z, s);
  } else
    zone(
      300,
      () => [r.s() * r.r(4.4, 24), r.r(-22, 62)],
      () => 0.05 + 0.3 * r() * r() * r(),
    );
  const o = new THREE.Object3D(),
    c = new THREE.Color();
  L.forEach((l, k) => {
    const im = new THREE.InstancedMesh(stone(k + 1, [0.62, 0.74, 0.5][k]), m, l.length);
    l.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z);
      o.rotation.set(r.r(-0.25, 0.25), r() * TAU, r.r(-0.25, 0.25));
      o.scale.set(s * r.r(0.85, 1.2), s * r.r(0.8, 1.15), s);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, c.set(r.pick(['#d8d2c4', '#b8b4a8', '#c8bca4', '#a8a8a4', '#e4ddcc', '#b09a88'])).multiplyScalar(fog ? 0.7 : 1));
      if (s > 0.36 && !fog) w.phys.cyl(x, z, s * 0.8, y - 0.5, y + s * 0.6, { nocam: true });
    });
    im.castShadow = im.receiveShadow = true;
    w.scene.add(im);
  });
}

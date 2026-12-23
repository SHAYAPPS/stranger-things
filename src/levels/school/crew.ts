// A room full of people for the price of one. Everybody is an ordinary Actor (walk, look, sit, expr, say: all of it works), but their
// clothes, faces and hair are drawn together: about ten draw calls for twenty children instead of about two hundred.
import * as THREE from 'three';
import type { World } from '../../core/world';
import type { Look } from '../../actors/character';
import { Actor } from '../../actors/actor';
import { patch } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas } from '../../core/util';
const v = new THREE.Vector3();
/** what a material looks like, so that equal ones can be drawn together */
const sign = (m: THREE.MeshStandardMaterial) =>
  [
    (m as any).customProgramCacheKey(),
    m.side,
    m.roughness.toFixed(2),
    m.metalness.toFixed(2),
    m.transparent,
    m.opacity.toFixed(2),
    m.color.getHexString(),
    m.emissiveIntensity,
    !!m.map,
  ].join('|');
/**
 * Fewer triangles where nobody will miss them: corners that lie within `size` of each other become one, unless they face different ways.
 * Lips and eyelids keep their detail. About a third of the triangles are left, and from a metre away nobody can tell.
 */
export function thin(ge: THREE.BufferGeometry, size: (bone: number) => number, hidden?: (p: number[], n: number[]) => boolean) {
  const A = ge.attributes as Record<string, THREE.BufferAttribute>,
    p = A.position.array,
    n = A.normal.array,
    u = A.uv.array,
    c = A.color.array,
    si = A.skinIndex.array,
    sw = A.skinWeight.array,
    N = A.position.count,
    cells = new Map<number, number[]>(),
    to = new Int32Array(N),
    sum: number[] = [],
    first: number[] = [];
  let k = 0;
  for (let i = 0; i < N; i++) {
    const b = si[i * 4],
      q = 1 / size(b),
      x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2],
      key = ((Math.round(x * q) + 1024) * 4096 + Math.round(y * q) + 1024) * 65536 + (Math.round(z * q) + 1024) * 32 + b;
    let l = cells.get(key),
      m = -1;
    if (!l) cells.set(key, (l = []));
    for (const j of l) {
      const o = j * 12,
        f = first[j];
      if (
        sum[o + 3] * n[i * 3] + sum[o + 4] * n[i * 3 + 1] + sum[o + 5] * n[i * 3 + 2] > 0.35 * sum[o + 11] &&
        Math.abs(u[f * 2] - u[i * 2]) + Math.abs(u[f * 2 + 1] - u[i * 2 + 1]) < 0.6
      ) {
        m = j;
        break;
      }
    }
    if (m < 0) {
      m = k++;
      l.push(m);
      first.push(i);
      for (let j = 0; j < 12; j++) sum.push(0);
    }
    to[i] = m;
    const o = m * 12;
    sum[o] += x;
    sum[o + 1] += y;
    sum[o + 2] += z;
    sum[o + 3] += n[i * 3];
    sum[o + 4] += n[i * 3 + 1];
    sum[o + 5] += n[i * 3 + 2];
    sum[o + 6] += c[i * 3];
    sum[o + 7] += c[i * 3 + 1];
    sum[o + 8] += c[i * 3 + 2];
    sum[o + 9] += u[i * 2];
    sum[o + 10] += u[i * 2 + 1];
    sum[o + 11] += 1;
  }
  const P = new Float32Array(k * 3),
    Q = new Float32Array(k * 3),
    C = new Float32Array(k * 3),
    T = new Float32Array(k * 2),
    I = new Uint16Array(k * 4),
    W = new Float32Array(k * 4);
  for (let j = 0; j < k; j++) {
    const o = j * 12,
      m = 1 / sum[o + 11],
      l = 1 / (Math.hypot(sum[o + 3], sum[o + 4], sum[o + 5]) || 1);
    for (let d = 0; d < 3; d++) {
      P[j * 3 + d] = sum[o + d] * m;
      Q[j * 3 + d] = sum[o + 3 + d] * l;
      C[j * 3 + d] = sum[o + 6 + d] * m;
    }
    T[j * 2] = sum[o + 9] * m;
    T[j * 2 + 1] = sum[o + 10] * m;
    for (let d = 0; d < 4; d++) {
      I[j * 4 + d] = si[first[j] * 4 + d];
      W[j * 4 + d] = sw[first[j] * 4 + d];
    }
  }
  const ix: number[] = [],
    s = ge.index!.array;
  for (let i = 0; i < s.length; i += 3) {
    const a = to[s[i]],
      b = to[s[i + 1]],
      d = to[s[i + 2]];
    if (a === b || b === d || a === d) continue;
    if (hidden) {
      const m = (F: Float32Array, k: number) => F[a * 3 + k] + F[b * 3 + k] + F[d * 3 + k];
      if (hidden([m(P, 0) / 3, m(P, 1) / 3, m(P, 2) / 3], [m(Q, 0), m(Q, 1), m(Q, 2)])) continue;
    }
    ix.push(a, b, d);
  }
  ge.setAttribute('position', new THREE.BufferAttribute(P, 3));
  ge.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  ge.setAttribute('color', new THREE.BufferAttribute(C, 3));
  ge.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  ge.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
  ge.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  ge.setIndex(ix);
}
/** the side of the hair that faces the head, which only the head ever sees. Braids and tails stand off and stay whole */
const inside = (ge: THREE.BufferGeometry) => {
  ge.computeBoundingBox();
  const b = ge.boundingBox!,
    x = (b.min.x + b.max.x) / 2,
    y = b.max.y - 0.13,
    z = (b.min.z + b.max.z) / 2;
  return (p: number[], n: number[]) => {
    const dx = p[0] - x,
      dy = Math.max(-0.02, p[1] - y),
      dz = p[2] - z,
      l = Math.hypot(dx, dy, dz);
    return l < 0.2 && (dx * n[0] + dy * n[1] + dz * n[2]) / l < -0.35;
  };
};
/** bones whose skin has to stay fine: lids, brows, mouth */
const FINE = new Set([7, 8, 9, 10, 11, 12, 13, 14]);
/** how close two corners may lie, in metres: cloth, lining, skin, eyes, hair, fuzz, trim, shoes. Buttons and glasses stay as they are */
const SIZE = [0.017, 0.022, 0.0125, 0.006, 0.0135, 0.006, 0.009, 0.016];
/** width and height of one person's clothes on the shared sheet */
const CW = 256,
  CH = 512;
export class Crew {
  meshes: THREE.SkinnedMesh[] = [];
  /** when false they hold still and are not drawn */
  on = true;
  private ball = new THREE.Sphere(new THREE.Vector3(), 5);
  private n = 0;
  constructor(
    public w: World,
    public all: Actor[],
    o: {
      /** parts that throw no shadow */ noShadow?: RegExp;
      /** 0: every triangle, 1: about a third of them, 2: for the far side of a room */ thin?: number;
    } = {},
  ) {
    const Th = o.thin ?? 1;
    if (Th)
      for (const a of all)
        for (const q of a.B.meshes) {
          const k = SIZE[a.B.mats.indexOf(q.material as any)];
          if (k) thin(q.geometry, (b) => (FINE.has(b) ? Math.min(k, 0.0045) : k) * Th, k === SIZE[4] ? inside(q.geometry) : undefined);
        }
    const groups = new Map<string, { m: THREE.MeshStandardMaterial; p: [THREE.SkinnedMesh, number][] }>(),
      bones: THREE.Bone[] = [],
      inv: THREE.Matrix4[] = [],
      first: number[] = [];
    for (const [i, a] of all.entries()) {
      const sk = a.B.meshes[0].skeleton;
      first[i] = bones.length;
      bones.push(...sk.bones);
      inv.push(...sk.boneInverses);
      for (const q of a.B.meshes) {
        const m = q.material as THREE.MeshStandardMaterial,
          k = sign(m) + (q.castShadow ? 's' : '');
        if (!groups.has(k)) groups.set(k, { m, p: [] });
        groups.get(k)!.p.push([q, i]);
      }
    }
    /* everybody's clothes on one sheet; eyes are smaller and go in the last places */
    const pics = new Map<any, [number, number, number, number]>();
    for (const g of groups.values())
      for (const [q] of g.p) {
        const im = (q.material as any).map?.image;
        if (im) pics.set(im, [0, 0, 0, 0]);
      }
    const big = [...pics.keys()].filter((c) => c.width !== c.height),
      small = [...pics.keys()].filter((c) => c.width === c.height),
      n = Math.max(1, Math.ceil(Math.sqrt(big.length + Math.ceil(small.length / 8)))),
      W = n * CW,
      H = n * CH,
      [c, g] = canvas(W, H);
    big.forEach((im, i) => {
      const r: [number, number, number, number] = [(i % n) * CW, Math.floor(i / n) * CH, CW, CH];
      pics.set(im, r);
      g.drawImage(im, r[0], r[1], r[2], r[3]);
    });
    small.forEach((im, i) => {
      const k = big.length + Math.floor(i / 8),
        r: [number, number, number, number] = [
          (k % n) * CW + (i % 2) * (CW / 2),
          Math.floor(k / n) * CH + Math.floor((i % 8) / 2) * (CH / 4),
          CW / 2,
          CH / 4,
        ];
      pics.set(im, r);
      g.drawImage(im, r[0], r[1], r[2], r[3]);
    });
    const tex = canvasTex(c),
      sk = new THREE.Skeleton(bones, inv);
    w.disposables.push(tex, sk);
    for (const { m, p } of groups.values()) {
      const at = (k: string, size: number, F: any) => {
          let len = 0;
          for (const [q] of p) len += q.geometry.attributes[k].array.length;
          const out = new F(len);
          let o = 0;
          for (const [q, i] of p) {
            const s = q.geometry.attributes[k].array;
            if (k === 'skinIndex') for (let j = 0; j < s.length; j++) out[o + j] = s[j] + first[i];
            else if (k === 'uv' && m.map) {
              const r = pics.get((q.material as any).map.image)!;
              for (let j = 0; j < s.length; j += 2) {
                out[o + j] = (r[0] + s[j] * r[2]) / W;
                out[o + j + 1] = 1 - (r[1] + (1 - s[j + 1]) * r[3]) / H;
              }
            } else out.set(s, o);
            o += s.length;
          }
          return new THREE.BufferAttribute(out, size);
        },
        ge = new THREE.BufferGeometry();
      ge.setAttribute('position', at('position', 3, Float32Array));
      ge.setAttribute('normal', at('normal', 3, Float32Array));
      ge.setAttribute('uv', at('uv', 2, Float32Array));
      ge.setAttribute('color', at('color', 3, Float32Array));
      ge.setAttribute('skinIndex', at('skinIndex', 4, Uint16Array));
      ge.setAttribute('skinWeight', at('skinWeight', 4, Float32Array));
      const ix: number[] = [];
      let base = 0;
      for (const [q] of p) {
        const s = q.geometry.index!.array;
        for (let j = 0; j < s.length; j++) ix.push(s[j] + base);
        base += q.geometry.attributes.position.count;
      }
      ge.setIndex(ix);
      const mm = m.clone(),
        D: string = (m as any).customProgramCacheKey(),
        num = (k: string) => +(new RegExp(`#define ${k} ([0-9.]+)`).exec(D)?.[1] || 0);
      if (m.map) mm.map = tex;
      if (m.emissiveMap) mm.emissiveMap = tex;
      patch(mm, {
        rim: num('RIM') || undefined,
        fuzz: num('FUZZ') || undefined,
        weave: num('WEAVE') * n || undefined,
        skin: D.includes('#define SKIN') || undefined,
        nodeep: !D.includes('DEEPABLE'),
      });
      w.disposables.push(mm);
      const me = new THREE.SkinnedMesh(ge, mm);
      me.castShadow = p[0][0].castShadow && !o.noShadow?.test(D);
      me.receiveShadow = true;
      me.boundingSphere = this.ball;
      me.bind(sk, new THREE.Matrix4());
      w.scene.add(me);
      this.meshes.push(me);
    }
    for (const a of all) {
      for (const q of a.B.meshes) {
        q.removeFromParent();
        q.geometry.dispose();
        (q.material as any).dispose();
      }
      a.B.meshes = [];
      const up = a.update.bind(a);
      a.update = (dt: number, d?: boolean) => {
        if (this.on || a.path.length) up(dt, d);
      };
    }
    w.ups.push(() => this.tick());
    this.tick();
  }
  /** nobody can see them: stop moving and drawing them */
  show(on: boolean) {
    if (this.on === on) return;
    this.on = on;
    this.n = 0;
    for (const m of this.meshes) m.visible = on;
    if (!on) return;
    /* a cut of the camera may show them in this very frame */
    for (const a of this.all) a.update(0.02);
    this.tick();
  }
  private tick() {
    if (!this.on) return;
    /* somebody who has been hidden or sent home is folded up to nothing, because the shared drawing does not know about them */
    for (const a of this.all) {
      const s = a.root.visible && a.root.parent ? 1 : 1e-5;
      if (a.root.scale.x !== s) {
        a.root.scale.setScalar(s);
        a.root.updateMatrixWorld(true);
      }
    }
    if (this.n-- > 0) return;
    this.n = 12;
    const q = this.all.filter((a) => a.root.scale.x === 1);
    this.ball.center.set(0, -50, 0);
    this.ball.radius = 0.1;
    if (!q.length) return;
    v.set(0, 0, 0);
    for (const a of q) v.add(a.root.position);
    this.ball.center.copy(v.multiplyScalar(1 / q.length)).y += 0.7;
    for (const a of q) this.ball.radius = Math.max(this.ball.radius, a.root.position.distanceTo(this.ball.center) + 1.6);
  }
  get(id: string) {
    return this.all.find((a) => a.id === id);
  }
}
/** somebody who can join a crew: an Actor made for this level only, never the shared one with the same name */
export const member = (w: World, id: string, look: Look) => new Actor(id, { ...look }).add(w);

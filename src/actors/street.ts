// Everybody who is out, drawn together. Whoever is close has a body of their own (one draw); all the others share one mesh, each with as many triangles as their size on the screen deserves,
// and everybody's shadow is one more draw. It also keeps people out of each other's way.
import * as THREE from 'three';
import { bodyMaterial, KIND, pack, pixels, small, weld, WHITE, type Pack } from './body';
import { BN, type Shape } from './character';
import type { Actor } from './actor';
import type { World } from '../core/world';
import { E } from '../core/engine';
import { clamp } from '../core/util';

/** anything the street can draw: a person, what they carry, a bicycle */
export interface Walkon {
  /** where it is. Nothing is drawn while this, or anything it hangs on, is invisible */ root: THREE.Object3D;
  bones: THREE.Object3D[];
  inv: THREE.Matrix4[];
  /** from fine to coarse. A person's own body comes before the first */ lods: Pack[];
  /** its cloth, small */ tile?: HTMLCanvasElement;
  /** how tall it is, in metres */ h: number;
  /** meshes of its own, for close up */ own?: THREE.Mesh[];
  /** carried by somebody: seen as well as they are */ by?: Walkon;
  /** 1 or more: somebody you know, stays sharp for longer */ star?: number;
  /** higher while they talk */ talk?: number;
  /** told how often it is worth moving: every so many frames */ pace?: (n: number) => void;
}
interface Slot {
  o: Walkon;
  /** first vertex of each step of detail in the big mesh */ at: number[];
  bone: number;
  tile: number;
  /** what is drawn now: -1 nothing, 0 its own mesh, then the steps of detail counted from 1 */ lod: number;
  /** which step throws the shadow, 0 none */ sh: number;
  /** what they will be in this picture */ want: number;
  shade: number;
  size: number;
  gone: number;
}
/** size of the grid for each step, for somebody 1.7 m tall */
const CELLS = [0.034, 0.052, 0.085, 0.125],
  /** a person fills this much of the height of the picture, or more, to be drawn with this step (own body, then 1, 2, 3; smaller: 4) */
  SIZES = [0.25, 0.135, 0.066, 0.032],
  TW = 128,
  TH = 256,
  TX = 16,
  TY = 4;
/** the lighter bodies, made once per look */
export function lighter(S: Shape): Pack[] {
  if (S.lods) return S.lods;
  const k = clamp(S.L.h / 1.7, 0.62, 1.1),
    px = pixels(S.cv, 64, 128),
    out: Pack[] = [];
  let s = S.soup!;
  CELLS.forEach((c, i) => {
    /* from the third step on the cloth is painted into the points, and no texture is needed */
    s = weld(s, c * k, i + 1, BN.length, i === 2 ? px : null);
    out.push(pack(s, i >= 2));
  });
  S.soup = null;
  S.tile = small(S.cv, TW, TH);
  return (S.lods = out);
}
const all = new WeakMap<World, Street>(),
  fr = new THREE.Frustum(),
  pm = new THREE.Matrix4(),
  sp = new THREE.Sphere(),
  m4 = new THREE.Matrix4(),
  cp = new THREE.Vector3();
export class Street {
  slots: Slot[] = [];
  mesh: THREE.SkinnedMesh | null = null;
  private pend: Slot[] = [];
  private cap = 0;
  private top = 0;
  private used = 0;
  private nb = 0;
  private bcap = 0;
  private sheet: HTMLCanvasElement | null = null;
  private tex: THREE.CanvasTexture | null = null;
  private tiles = new Array<boolean>(TX * TY).fill(false);
  private main = 0;
  private shade = 0;
  private dirty = true;
  /** for looking at them: everybody with this step of detail */ force: number | null = null;
  /** the street of a level; made when somebody first steps into it */
  static of(w: World) {
    let s = all.get(w);
    if (!s) {
      all.set(w, (s = new Street(w)));
      w.disposables.push(s);
    }
    return s;
  }
  constructor(public w: World) {
    const sc = w.scene,
      was = sc.onBeforeRender;
    sc.onBeforeRender = (...a: any[]) => {
      (was as any)?.apply(sc, a);
      this.look(a[2]);
    };
    w.ups.push((dt) => this.room(dt));
  }
  join(o: Walkon) {
    let s = this.slots.find((x) => x.o === o);
    if (s) return s;
    s = { o, at: [], bone: -1, tile: -1, lod: -1, sh: 0, want: -1, shade: 0, size: 0, gone: 99 };
    this.slots.push(s);
    this.pend.push(s);
    if (o.own) for (const m of o.own) m.castShadow = false;
    this.dirty = true;
    return s;
  }
  leave(o: Walkon) {
    const s = this.slots.find((x) => x.o === o);
    if (!s) return;
    this.slots = this.slots.filter((x) => x !== s);
    this.pend = this.pend.filter((x) => x !== s);
    if (s.tile >= 0 && !this.slots.some((x) => x.tile === s.tile)) this.tiles[s.tile] = false;
    this.used -= s.at.length ? o.lods.reduce((a, l) => a + l.n, 0) : 0;
    this.dirty = true;
  }
  // ---------- the big mesh
  private grow() {
    let need = 0,
      bones = 0;
    for (const s of this.pend) {
      for (const l of s.o.lods) need += l.n;
      bones += s.o.bones.length;
    }
    if (this.mesh && this.top + need <= this.cap && this.nb + bones <= this.bcap) {
      const from = this.top;
      for (const s of this.pend) this.fill(s);
      const A = this.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
      for (const k in A) {
        A[k].addUpdateRange(from * A[k].itemSize, (this.top - from) * A[k].itemSize);
        A[k].needsUpdate = true;
      }
    } else {
      /* start again with room to spare; this also closes the gaps left by people who went home */
      for (const s of this.slots) s.at = [];
      need = 0;
      bones = 0;
      for (const s of this.slots) {
        for (const l of s.o.lods) need += l.n;
        bones += s.o.bones.length;
      }
      /* room for about two more people and what they carry: starting again in the middle of a scene can be felt */
      this.cap = Math.ceil(need * 1.4) + 14000;
      this.bcap = Math.ceil(bones * 1.4) + 160;
      this.top = this.nb = this.used = 0;
      this.make();
      for (const s of this.slots) this.fill(s);
    }
    this.pend = [];
  }
  private make() {
    const n = this.cap,
      g = new THREE.BufferGeometry(),
      a = (k: string, arr: any, size: number, norm = false) => g.setAttribute(k, new THREE.BufferAttribute(arr, size, norm));
    a('position', new Float32Array(n * 3), 3);
    a('normal', new Int16Array(n * 4), 4, true);
    a('uv', new Uint16Array(n * 2), 2, true);
    a('color', new Uint16Array(n * 4), 4, true);
    a('mt', new Uint8Array(n * 4), 4, true);
    a('skinIndex', new Uint16Array(n * 4), 4);
    a('skinWeight', new Uint8Array(n * 4), 4, true);
    const ix = new THREE.BufferAttribute(new Uint32Array(1200), 1);
    ix.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(ix);
    if (!this.tex) {
      this.sheet = document.createElement('canvas');
      this.sheet.width = TX * TW;
      this.sheet.height = TY * TH;
      this.tex = new THREE.CanvasTexture(this.sheet);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.tex.anisotropy = 4;
    }
    if (this.mesh) {
      this.mesh.geometry.dispose();
      (this.mesh.skeleton as any).boneTexture?.dispose();
      this.mesh.geometry = g;
    } else {
      const m = (this.mesh = new THREE.SkinnedMesh(g, bodyMaterial(this.tex, 0)));
      m.name = 'street';
      m.frustumCulled = false;
      /* three.js asks for it to sort things by distance, and cannot work it out itself without bones */
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      m.onBeforeShadow = () => m.geometry.setDrawRange(this.main, this.shade);
      m.onAfterShadow = () => m.geometry.setDrawRange(0, this.main);
      this.w.scene.add(m);
    }
    this.mesh.bind(this.bones(), new THREE.Matrix4());
  }
  /** one skeleton for all of them, filled in by hand: only the bones of those who are drawn */
  private bones() {
    const k = new THREE.Skeleton([], []) as any,
      size = Math.max(4, Math.ceil(Math.sqrt(this.bcap * 4) / 4) * 4),
      M = new Float32Array(size * size * 4),
      t = new THREE.DataTexture(M, size, size, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    k.boneMatrices = M;
    k.boneTexture = t;
    k.update = () => {
      for (const s of this.slots) {
        if ((s.lod < 1 && !s.sh) || s.bone < 0) continue;
        const { bones, inv } = s.o;
        for (let i = 0, o = s.bone * 16; i < bones.length; i++, o += 16) m4.multiplyMatrices(bones[i].matrixWorld, inv[i]).toArray(M, o);
      }
      t.needsUpdate = true;
    };
    return k as THREE.Skeleton;
  }
  private fill(s: Slot) {
    const A = this.mesh!.geometry.attributes as Record<string, THREE.BufferAttribute>,
      o = s.o;
    s.bone = this.nb;
    this.nb += o.bones.length;
    if (o.tile && s.tile < 0) {
      const same = this.slots.find((x) => x.o.tile === o.tile && x.tile >= 0);
      s.tile = same ? same.tile : this.tiles.indexOf(false);
      if (!same && s.tile >= 0) {
        this.tiles[s.tile] = true;
        const x = (s.tile % TX) * TW,
          y = Math.floor(s.tile / TX) * TH,
          chip = (E.r as any)?.properties,
          tex = this.tex!;
        this.sheet!.getContext('2d')!.drawImage(o.tile, x, y);
        /* only this piece goes to the graphics chip, not the sheet with everybody on it */
        if (chip?.has(tex) && chip.get(tex).__version === tex.version)
          E.r.copyTextureToTexture(new THREE.CanvasTexture(o.tile), tex, null, new THREE.Vector2(x, TY * TH - TH - y));
        else tex.needsUpdate = true;
      }
    }
    const t = Math.max(0, s.tile),
      u0 = (t % TX) / TX,
      v0 = 1 - (Math.floor(t / TX) + 1) / TY,
      q = (x: number) => Math.round(clamp(x) * 65535),
      wu = q(u0 + WHITE[0] / TX),
      wv = q(v0 + WHITE[1] / TY);
    if (!o.tile || s.tile < 0) this.white();
    s.at = [];
    for (const l of o.lods) {
      const b = this.top,
        n = l.n;
      s.at.push(b);
      (A.position.array as Float32Array).set(l.pos, b * 3);
      (A.normal.array as Int16Array).set(l.nor, b * 4);
      (A.color.array as Uint16Array).set(l.col, b * 4);
      (A.mt.array as Uint8Array).set(l.mt, b * 4);
      (A.skinWeight.array as Uint8Array).set(l.sw, b * 4);
      const si = A.skinIndex.array as Uint16Array,
        uv = A.uv.array as Uint16Array;
      for (let i = 0; i < n * 4; i++) si[b * 4 + i] = l.si[i] + s.bone;
      for (let i = 0; i < n; i++) {
        const j = (b + i) * 2;
        if (l.mt[i * 4 + 3] === KIND.eye) {
          uv[j] = l.uv[i * 2];
          uv[j + 1] = l.uv[i * 2 + 1];
        } else if (l.flat || s.tile < 0) {
          uv[j] = wu;
          uv[j + 1] = wv;
        } else {
          uv[j] = q(u0 + l.uv[i * 2] / 65535 / TX);
          uv[j + 1] = q(v0 + l.uv[i * 2 + 1] / 65535 / TY);
        }
      }
      this.top += n;
      this.used += n;
    }
    this.dirty = true;
  }
  /** things without cloth use the white corner of the first tile, so there has to be one */
  private white() {
    if (this.tiles[0]) return;
    const g = this.sheet!.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(Math.floor((1000 / 1024) * TW), Math.floor((1792 / 2048) * TH), TW - Math.floor((1000 / 1024) * TW), TH / 8);
    this.tex!.needsUpdate = true;
  }
  /** put the triangles of whoever is drawn, and then of whoever throws a shadow, into the index */
  private compose() {
    let n = 0,
      m = 0;
    for (const s of this.slots) {
      if (s.lod > 0) n += s.o.lods[s.lod - 1].ix.length;
      if (s.sh) m += s.o.lods[s.sh - 1].ix.length;
    }
    const g = this.mesh!.geometry;
    let ix = g.index!;
    if (ix.count < n + m) {
      const b = new THREE.BufferAttribute(new Uint32Array(Math.ceil((n + m) * 1.4)), 1);
      b.setUsage(THREE.DynamicDrawUsage);
      /* the old one has to be let go by hand */
      (E.r as any)?.attributes?.remove?.(ix);
      g.setIndex((ix = b));
    }
    const o = ix.array as Uint32Array;
    let j = 0;
    for (const pass of [0, 1])
      for (const s of this.slots) {
        const l = pass ? s.sh : s.lod;
        if (l < 1) continue;
        const src = s.o.lods[l - 1].ix,
          b = s.at[l - 1];
        for (let i = 0; i < src.length; i++) o[j++] = src[i] + b;
      }
    ix.clearUpdateRanges();
    ix.addUpdateRange(0, j);
    ix.needsUpdate = true;
    this.main = n;
    this.shade = m;
    this.mesh!.visible = n + m > 0;
    g.setDrawRange(0, n);
    this.dirty = false;
  }
  // ---------- who is drawn, and how well
  private look(cam: THREE.PerspectiveCamera) {
    if (!this.slots.length || !cam?.isPerspectiveCamera) return;
    const q = E.q?.dens ?? 1,
      k = Math.pow(q, -0.95),
      near = q >= 1 ? 6 : q > 0.6 ? 4 : 2,
      lim = q >= 1 ? 24 : q > 0.6 ? 16 : 9,
      tan = Math.tan((cam.fov * Math.PI) / 360) * 2,
      P: any = E.pool,
      sunny = !P || (this.w.env?.sun ? 1 : 0) + P.torch.intensity + P.key.intensity > 0;
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(pm);
    cp.setFromMatrixPosition(cam.matrixWorld);
    const close: Slot[] = [];
    let ch = this.dirty;
    const set = (s: Slot, lod: number, sh: number) => {
      if (lod === s.lod && sh === s.sh) return;
      s.lod = lod;
      s.sh = sh;
      ch = true;
    };
    for (const s of this.slots) {
      const o = s.o;
      if (o.by) continue;
      s.want = -1;
      s.shade = 0;
      if (!this.there(o.root)) {
        s.gone = 99;
        continue;
      }
      const e = o.root.matrixWorld.elements,
        h = o.h,
        n = o.lods.length;
      sp.center.set(e[12], e[13] + h * 0.5, e[14]);
      sp.radius = h * 0.85;
      const d = Math.max(0.05, cp.distanceTo(sp.center)),
        seen = fr.intersectsSphere(sp);
      s.gone = seen ? 0 : s.gone + 1;
      s.size = h / (d * tan);
      /* whoever has just left the picture stays for a moment: they often come straight back */
      if (s.gone < 24) {
        const z = s.size / k,
          first = o.own && seen ? 0 : 1;
        let i = first;
        /* it takes a little more to become sharper than to stay as sharp */
        while (i < n && z <= SIZES[i] * (s.lod >= 0 && s.lod <= i ? 0.92 : 1.04)) i++;
        /* people you know, and whoever is talking, keep their own body for longer */
        if (!first && i > 0 && (o.star || o.talk) && z * 1.7 > SIZES[0] * (s.lod === 0 ? 0.92 : 1.04)) i = 0;
        if (!i) close.push(s);
        s.want = Math.max(1, i);
        /* no room left on the shared sheet of cloth: colours in the points only */
        if (s.want < 3 && o.tile && s.tile < 0 && s.at.length) s.want = Math.min(3, n);
        if (this.force) s.want = Math.min(this.force, n);
      }
      if (sunny && d < lim && (seen || d < 10)) s.shade = Math.min(n, s.size > 0.3 ? 2 : 3);
      o.pace?.(!seen ? (s.shade ? 3 : 8) : s.size > 0.11 || o.star ? 1 : s.size > 0.05 ? 2 : 4);
    }
    const first = (s: Slot) => s.size * (s.o.star || s.o.talk ? 4 : 1);
    close.sort((a, b) => first(b) - first(a));
    let left = near;
    if (!this.force) for (const s of close) if (s.o.star || s.o.talk || left-- > 0) s.want = 0;
    for (const s of this.slots) {
      const o = s.o;
      if (o.by) continue;
      /* a face that fills the picture is shaded by the hair it really has */
      const real = !s.want && s.size > 0.62;
      if (o.own) {
        for (const m of o.own) m.visible = !s.want;
        if (o.own[0].castShadow !== real) {
          o.own[0].castShadow = real;
          ch = true;
        }
      }
      set(s, s.want, real ? 0 : s.shade);
    }
    /* what somebody carries is seen as well as they are */
    for (const s of this.slots) {
      const b = s.o.by;
      if (!b) continue;
      const c = this.slots.find((x) => x.o === b),
        on = c && c.lod >= 0 && c.lod < 4 && this.there(s.o.root),
        n = s.o.lods.length;
      set(s, on ? clamp(c.lod, 1, n) : -1, on && (c.sh || !c.lod) ? n : 0);
    }
    if (this.pend.length) this.grow();
    if (ch && this.mesh) this.compose();
  }
  private there(o: THREE.Object3D | null) {
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o === this.w.scene) return true;
    }
    return false;
  }
  // ---------- nobody walks through anybody
  private room(dt: number) {
    const P = E.player,
      me = P?.a,
      w = this.w;
    if (!P || E.world !== w) return;
    const busy = E.cine || P.frozen || P.hidden,
      ride = P.mode === 'bike' ? P.bike!.v : P.mode === 'truck' ? P.truck!.v : 0;
    const L = w.actors as Actor[];
    for (const a of L) {
      if (a === me || !(a as any).isActor) continue;
      a.easeBack(dt, P.mode === 'none' ? null : P.pos);
      if (!a.solid || a.parentAct || !a.root.visible || !a.root.parent) continue;
      const p = a.root.position;
      if (!busy && P.mode !== 'none' && P.mode !== 'dog' && Math.abs(p.y - P.pos.y) < 1.3) {
        let dx = P.pos.x - p.x,
          dz = P.pos.z - p.z,
          d = Math.hypot(dx, dz);
        const R = a.r * 0.62 + a.look.h * 0.05 + (P.mode === 'foot' ? 0.24 : P.mode === 'bike' ? 0.5 : 1.5);
        if (ride > 1.4 && d < R + 1 + ride * 0.35) {
          /* out of the way of anything on wheels, in good time */
          const s = Math.sin(P.yaw),
            c = Math.cos(P.yaw),
            f = -dx * s - dz * c,
            l = -dx * c + dz * s;
          if (f > 0 && Math.abs(l) < R + 0.15) a.stepAside(c * (l < 0 ? -1 : 1), -s * (l < 0 ? -1 : 1), R + 0.45 - Math.abs(l), 2.6);
        }
        if (d < R) {
          if (P.mode !== 'foot') {
            const k = (R - d) / (d || 1);
            p.x -= dx * k;
            p.z -= dz * k;
            w.phys.resolve(p, a.r, 1.2);
          } else if (!a.ghost) {
            a.bump += dt;
            if (d < 1e-3) {
              dx = Math.sin(P.yaw);
              dz = Math.cos(P.yaw);
              d = 1;
            }
            dx /= d;
            dz /= d;
            /* slide round them on the side you are already on */
            const vx = P.vel.x,
              vz = P.vel.z,
              t = vx * -dz + vz * dx < 0 ? -1 : 1,
              sp = Math.hypot(vx, vz) * dt * 0.75;
            P.pos.x = p.x + dx * R - dz * t * sp;
            P.pos.z = p.z + dz * R + dx * t * sp;
            w.phys.resolve(P.pos, me?.r ?? 0.28, 1.4);
            if (Math.hypot(vx, vz) > 0.5) {
              if (a.bump > 0.3) a.stepAside(-dz * -t, dx * -t, 0.5, 1.3);
              /* never let anybody be walled in: after a moment they give way whatever they are doing */
              if (a.bump > 1.1 || Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < R - 0.12) a.ghost = 1.2;
            }
          }
        } else a.bump = Math.max(0, a.bump - dt);
      }
      if (a.ghost > 0) a.ghost -= dt;
      /* two people who walk, or one who walks past one who stands */
      if (a.speed > 0.25 && !E.cine)
        for (const b of L) {
          if (b === a || !(b as any).isActor || !b.solid || b.parentAct || !b.root.visible) continue;
          if (b === me && busy) continue;
          const o = b.root.position,
            dx = p.x - o.x,
            dz = p.z - o.z,
            R = (a.r + b.r) * 0.8,
            d2 = dx * dx + dz * dz;
          if (d2 > R * R || d2 < 1e-6 || Math.abs(p.y - o.y) > 1.2) continue;
          const d = Math.sqrt(d2),
            k = Math.min(1, dt * 9) * (R - d),
            s = Math.sin(a.yaw),
            c = Math.cos(a.yaw),
            t = dx * c - dz * s < 0 ? -1 : 1;
          p.x += (dx / d) * k * 0.6 + c * t * k;
          p.z += (dz / d) * k * 0.6 - s * t * k;
        }
    }
  }
  /** for tests: what is being drawn */
  count() {
    const c = [0, 0, 0, 0, 0, 0];
    for (const s of this.slots) c[s.lod + 1]++;
    return {
      people: this.slots.filter((s) => s.o.own).length,
      off: c[0],
      own: c[1],
      steps: c.slice(2),
      triangles: this.main / 3,
      shadow: this.shade / 3,
      vertices: this.cap,
      bones: this.nb,
    };
  }
  dispose() {
    for (const s of this.slots)
      if (s.o.own)
        for (const m of s.o.own) {
          m.visible = true;
          m.castShadow = true;
        }
    this.slots = [];
    this.pend = [];
    if (this.mesh) {
      this.mesh.removeFromParent();
      this.mesh.geometry.dispose();
      (this.mesh.skeleton as any).boneTexture?.dispose();
      (this.mesh.material as THREE.Material).dispose();
      this.mesh = null;
    }
    this.tex?.dispose();
    this.tex = null;
    if (this.sheet) this.sheet.width = 0;
    this.sheet = null;
    all.delete(this.w);
  }
}

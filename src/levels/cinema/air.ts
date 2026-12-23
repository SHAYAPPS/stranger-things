// Every part of this place has its own air. A scene cuts between a drowned house and a dry one within one frame, so haze, sky light, colour and
// sound are looked up by where the camera is, not by where anybody stands. A cut changes them at once, a walk through a door changes them slowly.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { applyEnv, type Env, type World } from '../../core/world';
import { U } from '../../gfx/materials';
import { Sky } from '../../gfx/sky';
import { clamp, smooth } from '../../core/util';
export interface Air {
  n: string;
  /** x0, y0, z0, x1, y1, z1 in the level's own metres. The first box with the camera in it wins */
  box: number[];
  env: Env;
  /** every frame while this is the air, after everything else: k goes from 0 to 1 while it comes in */
  each?: (k: number, dt: number) => void;
}
interface Snap {
  u: Record<string, THREE.Color | THREE.Vector4 | number>;
  hs: THREE.Color;
  hg: THREE.Color;
  hi: number;
  sc: THREE.Color;
  si: number;
  ei: number;
  bg: THREE.Color;
  fc: THREE.Color;
  fk: number;
  p: Record<string, THREE.Color | number>;
}
const POST = ['exposure', 'bloom', 'thresh', 'sat', 'contrast', 'lift', 'gain', 'shadow', 'high', 'vig', 'ca', 'ao'] as const,
  UNI = ['uFogA', 'uFogCol', 'uFogSun', 'uCaus', 'uWet', 'uWind', 'uRim'] as const;
const copy = (v: any) => (typeof v === 'number' ? v : v.clone());
export class Airs {
  at: Air;
  private snaps = new Map<Air, Snap>();
  private from: Snap | null = null;
  private k = 1;
  private last = new THREE.Vector3(1e6, 0, 0);
  private skies = new Map<string, THREE.Texture>();
  /** how long a change takes when somebody walks */
  secs = 0.9;
  /** what throws a shadow, by the name of the air it stands in. The other rooms are not asked */
  cast = new Map<string, THREE.Mesh[]>();
  constructor(
    public w: World,
    public list: Air[],
  ) {
    this.at = list[0];
    w.env = this.at.env;
    w.scene.background = new THREE.Color(0);
    let on = false;
    const late = (dt: number) => {
      if (E.world !== w) {
        const i = E.late.indexOf(late);
        if (i >= 0) E.late.splice(i, 1);
        on = false;
        return;
      }
      this.up(dt);
    };
    w.ups.push(() => {
      if (!on && E.world === w) {
        on = true;
        E.late.push(late);
      }
    });
  }
  /** everything that throws a shadow does it in its own room. Call it once, when the furniture is in */
  sort(also: (m: THREE.Mesh) => void) {
    const box = new THREE.Box3(),
      mid = new THREE.Vector3();
    this.w.scene.updateMatrixWorld(true);
    this.w.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.castShadow) return;
      const bs = (m as unknown as THREE.SkinnedMesh).isSkinnedMesh ? (m as unknown as THREE.SkinnedMesh).boundingSphere : null;
      if (bs) mid.copy(bs.center);
      else box.setFromObject(m).getCenter(mid);
      const n = this.of(mid).n,
        l = this.cast.get(n);
      if (l) l.push(m);
      else this.cast.set(n, [m]);
      also(m);
    });
    this.shade();
  }
  private shade() {
    const at = this.at.n,
      up = at.endsWith('.stairs') ? at.replace('stairs', 'foyer') : at,
      near = at.endsWith('.foyer') ? at.replace('foyer', 'stairs') : at;
    for (const [n, l] of this.cast) {
      const on = n === at || n === up || n === near;
      for (const m of l) m.castShadow = on;
    }
  }
  /** which air is it here? */
  of(p: THREE.Vector3) {
    for (const a of this.list) {
      const b = a.box;
      if (p.x >= b[0] && p.y >= b[1] && p.z >= b[2] && p.x <= b[3] && p.y <= b[4] && p.z <= b[5]) return a;
    }
    return this.at;
  }
  private sky(e: Env) {
    const d = e.sky || { top: e.hemi.s, mid: e.hemi.s, low: e.hemi.g },
      k = JSON.stringify(d);
    let t = this.skies.get(k);
    if (!t) {
      const s = new Sky(E.r);
      this.skies.set(k, (t = s.set(d)));
      this.w.disposables.push({ dispose: () => (s.envRT?.dispose(), s.mesh.geometry.dispose(), (s.mesh.material as THREE.Material).dispose()) });
    }
    return t;
  }
  private read(): Snap {
    const P = E.pool,
      u: any = {},
      p: any = {};
    for (const n of UNI) u[n] = copy(U[n].value);
    for (const n of POST) p[n] = copy((E.post.p as any)[n]);
    return {
      u,
      p,
      hs: P.hemi.color.clone(),
      hg: P.hemi.groundColor.clone(),
      hi: P.hemi.intensity,
      sc: P.sun.color.clone(),
      si: P.sun.intensity,
      ei: this.w.scene.environmentIntensity,
      bg: (this.w.scene.background as THREE.Color).clone(),
      fc: P.face.c.clone(),
      fk: P.faceK,
    };
  }
  private write(a: Snap, b: Snap, k: number) {
    const P = E.pool,
      mix = (t: any, x: any, y: any) => {
        if (t.isVector4) t.lerpVectors(x, y, k);
        else t.lerpColors(x, y, k);
      },
      n = (x: number, y: number) => x + (y - x) * k;
    for (const q of UNI) {
      const t: any = U[q];
      if (typeof t.value === 'number') t.value = n(a.u[q] as number, b.u[q] as number);
      else mix(t.value, a.u[q], b.u[q]);
    }
    const pp: any = E.post.p;
    for (const q of POST) {
      if (typeof pp[q] === 'number') pp[q] = n(a.p[q] as number, b.p[q] as number);
      else mix(pp[q], a.p[q], b.p[q]);
    }
    mix(P.hemi.color, a.hs, b.hs);
    mix(P.hemi.groundColor, a.hg, b.hg);
    P.hemi.intensity = n(a.hi, b.hi);
    mix(P.sun.color, a.sc, b.sc);
    P.sun.intensity = n(a.si, b.si);
    this.w.scene.environmentIntensity = n(a.ei, b.ei);
    mix(this.w.scene.background, a.bg, b.bg);
    mix(P.face.c, a.fc, b.fc);
    P.faceK = n(a.fk, b.fk);
  }
  /** put one air up completely, the way a new level does it */
  private hang(a: Air) {
    const w = this.w,
      e = a.env,
      f = E.pool.face.i;
    w.env = e;
    applyEnv(w);
    w.scene.environment = this.sky(e);
    w.scene.environmentIntensity = e.env ?? 0.5;
    (w.scene.background as THREE.Color).set(e.bg ?? e.fog.c);
    E.pool.apply(w);
    E.pool.face.i = f;
    E.grade(e.post || {});
    let s = this.snaps.get(a);
    if (!s) this.snaps.set(a, (s = this.read()));
    return s;
  }
  private up(dt: number) {
    const c = E.cam.position,
      a = this.of(c),
      cut = this.last.distanceToSquared(c) > 42;
    if (this.last.x > 1e5) for (const x of this.list) this.hang(x);
    if (a !== this.at || cut) {
      if (cut) {
        /* a cut: the lamps in the new place have to be burning already in its first picture */
        this.hang(a);
        this.k = 1;
        this.from = null;
        E.pool.update(this.w, c, E.shot && E.cine ? E.aim : E.player.focus(), 4, E.t);
      } else {
        this.from = this.read();
        this.k = 0;
        this.w.env = a.env;
        U.uDeep.value = a.env.deep ? 1 : 0;
        this.w.scene.environment = this.sky(a.env);
      }
      if (a !== this.at || cut) A.amb(a.env.amb || 'dead');
      this.at = a;
      this.shade();
    }
    this.last.copy(c);
    if (this.k < 1 && this.from) {
      this.k = clamp(this.k + dt / this.secs);
      this.write(this.from, this.snaps.get(a) || this.hang(a), smooth(0, 1, this.k));
    }
    a.each?.(this.k, dt);
  }
}

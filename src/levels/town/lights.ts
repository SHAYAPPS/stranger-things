// Every lamp in town by name. `w.obj.lights` in every version of the town; the last night is played on it.
import type { Vector3 } from 'three';
import type { LightDef, World } from '../../core/world';
import { FAMILY, number } from './plan';
/** a lamp or a whole house. What belongs together comes on one after the other */
interface Lamp {
  l: LightDef[];
  /** where to look when it comes on */
  p: Vector3;
  kind: Kind;
  /** seconds between its own lights */
  gap: number;
}
export type Kind = 'house' | 'porch' | 'shop' | 'main' | 'shore' | 'third' | 'place';
/**
 *     const L = w.obj.lights as Lights;
 *     L.on('maki', 2);                    // in two seconds: the porch, then the windows one by one
 *     L.on('126');                        // the same house by its number
 *     L.off('drugs');
 *     L.wave('main', { from: june.pos }); // every lamp on Main Street, the nearest first. Returns the seconds it takes
 *     L.where('lamp.3');                  // a point to look at
 */
export class Lights {
  private m = new Map<string, Lamp>();
  private also = new Map<string, string>();
  private q: { t: number; l: LightDef; on: boolean }[] = [];
  constructor(w: World) {
    w.ups.push((dt: number) => {
      if (!this.q.length) return;
      for (const e of this.q) if ((e.t -= dt) <= 0) e.l.on = e.on;
      this.q = this.q.filter((e) => e.t > 0);
    });
  }
  add(id: string, kind: Kind, l: (LightDef | null | undefined)[], p?: Vector3, o: { gap?: number; also?: string[] } = {}) {
    const a = l.filter((x): x is LightDef => !!x);
    if (!a.length) return;
    const was = this.m.get(id);
    if (was) was.l.push(...a);
    else this.m.set(id, { l: a, p: (p || a[0].p).clone(), kind, gap: o.gap ?? 0.45 });
    for (const n of o.also || []) this.also.set(n, id);
  }
  private get(id: string | number) {
    const k = String(id),
      l = this.m.get(k) || this.m.get(this.also.get(k) || '');
    if (!l) console.warn(`town: no lamp called "${k}"`);
    return l;
  }
  /** every name there is, or those of one kind */
  ids(kind?: Kind) {
    return [...this.m].filter(([, l]) => !kind || l.kind === kind).map(([k]) => k);
  }
  /** the lights themselves */
  all(id: string | number) {
    return this.get(id)?.l || [];
  }
  where(id: string | number) {
    return this.get(id)?.p;
  }
  is(id: string | number) {
    return !!this.get(id)?.l[0].on;
  }
  private set(id: string | number, on: boolean, delay: number, gap?: number) {
    const a = this.get(id);
    if (!a) return 0;
    this.q = this.q.filter((e) => !a.l.includes(e.l));
    a.l.forEach((l, i) => {
      const t = delay + i * (gap ?? (on ? a.gap : 0));
      if (t <= 0) l.on = on;
      else this.q.push({ t, l, on });
    });
    return delay + (a.l.length - 1) * (gap ?? (on ? a.gap : 0));
  }
  /** in `delay` seconds. Returns when the last of its lights is on */
  on(id: string | number, delay = 0, gap?: number) {
    return this.set(id, true, delay, gap);
  }
  off(id: string | number, delay = 0) {
    return this.set(id, false, delay);
  }
  /** a kind or a list, one after the other, the nearest to `from` first. Returns the seconds it takes */
  wave(k: Kind | string[], o: { on?: boolean; from?: { x: number; z: number }; gap?: number; delay?: number } = {}) {
    const a = Array.isArray(k) ? [...k] : this.ids(k),
      f = o.from,
      d = (id: string) => {
        const p = this.where(id)!;
        return Math.hypot(p.x - f!.x, p.z - f!.z);
      };
    if (f) a.sort((p, q) => d(p) - d(q));
    let t = o.delay ?? 0,
      end = 0;
    for (const id of a) {
      end = this.set(id, o.on ?? true, t);
      t += o.gap ?? 0.35;
    }
    return end;
  }
  /** a whole house: its porch, and then whoever is in puts the lights on inside */
  house(i: number, porch: LightDef, wins: LightDef[], gap = 0.5) {
    const f = FAMILY[i],
      also = ['house' + i, f];
    /* two families share a name with their shop, and the shop was there first */
    if (this.m.has(f)) also.pop();
    this.add(number(i), 'house', [porch, ...wins], porch.p, { gap, also });
    this.add('porch.' + f, 'porch', [porch], porch.p, { also: ['porch' + i] });
  }
}

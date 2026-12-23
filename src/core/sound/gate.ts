// Nothing that is asked of the sound system can ever stop the game. Whatever goes wrong in here is said in the console, once, and the picture goes on.
import type { Loop } from './going';

/** a loop that nobody hears */
export const SILENT: Loop = { vol: () => SILENT, rate: () => SILENT, at: () => SILENT, dull: () => SILENT, stop: () => {}, dead: true };
/** stands in for whatever a call would have given back: every question is answered with itself, every sum with 0 */
const nothing: any = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'done' || k === 'dead' ? true : nothing),
  apply: () => nothing,
});
const INSTEAD: Record<string, (a: any[]) => unknown> = {
  loop: () => SILENT,
  mouth: () => 0,
  lips: () => [0, 0],
  say: (a) => (Number.isFinite(a[2]) ? a[2] : 1),
  ...Object.fromEntries(['body', 'beat', 'finish', 'hit', 'five', 'previously', 'reach'].map((k) => [k, () => 0])),
  ...Object.fromEntries(
    ['song', 'opening', 'eight', 'radio', 'porches', 'counting', 'phone', 'glass', 'playback', 'headphones'].map((k) => [k, () => nothing]),
  ),
};
/** these are asked hundreds of times a second, from inside, with numbers that have been looked at already */
const INSIDE = new Set(['constructor', 'node', 'now', 'glide', 'place', 'voiceOut']);
const bad = (x: any) => typeof x === 'number' && !Number.isFinite(x);
const point = (x: any) => !!x && typeof x === 'object' && typeof x.x === 'number' && typeof x.z === 'number';
const lost = (x: any) => point(x) && !Number.isFinite(x.x + x.z + (x.y ?? 0));
/** numbers that are none are left out, as if nobody had said them. A place that is none cannot be left out: a sound from nowhere is no sound */
export function clean(a: any): any {
  if (bad(a)) return undefined;
  if (lost(a)) throw new Error('a place that is not a number');
  if (!a || typeof a !== 'object' || Object.getPrototypeOf(a) !== Object.prototype) return a;
  let o = a;
  for (const k in a) {
    if (lost(a[k])) throw new Error(`"${k}" is a place that is not a number`);
    if (bad(a[k])) {
      if (o === a) o = { ...a };
      delete o[k];
    }
  }
  return o;
}
const told = new Set<string>();
/** once is enough */
export function report(what: string, e: any) {
  const k = what + (e?.message ?? e);
  if (told.has(k)) return;
  told.add(k);
  console.warn(`[sound] ${what}: ${e?.message ?? e}`);
}
/** everything that can be called from outside goes through here */
export function gate<T extends object>(x: T, stop?: object): T {
  const o = x as any;
  for (let p = Object.getPrototypeOf(x); p && p !== Object.prototype && p !== stop; p = Object.getPrototypeOf(p))
    for (const k of Object.getOwnPropertyNames(p)) {
      const f = Object.getOwnPropertyDescriptor(p, k)?.value;
      if (typeof f !== 'function' || INSIDE.has(k) || Object.prototype.hasOwnProperty.call(x, k)) continue;
      const wrong = (e: any, a: any[]) => {
        report(k + (typeof a[0] === 'string' ? ` "${a[0]}"` : ''), e);
        return INSTEAD[k]?.(a);
      };
      o[k] = (...a: any[]) => {
        try {
          for (let i = 0; i < a.length; i++) a[i] = clean(a[i]);
          const r = f.apply(x, a);
          return r instanceof Promise ? r.catch((e) => wrong(e, a)) : r;
        } catch (e) {
          return wrong(e, a);
        }
      };
    }
  /* and the one number that is set from outside: danger that is not a number would never go away again */
  if ('tension' in o) {
    let v = o.tension;
    Object.defineProperty(x, 'tension', { get: () => v, set: (n) => void (Number.isFinite(n) && (v = n)), enumerable: true });
  }
  return x;
}

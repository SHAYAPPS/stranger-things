// One key, one sound: whatever somebody carries makes a noise, and everybody who can hear it does something about it. docs/handbook/danger.md
import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { clamp, V, PI } from '../core/util';
import type { World } from '../core/world';
import type { Dir } from '../story/director';
import type { Actor } from '../actors/actor';
import { Dog } from '../actors/creatures';
/**
 * 'voice': somebody speaking, also from a tape. 'bell': any bell. 'thing': a bark, a stone on a lid, a horn.
 * 'count': somebody who counts out loud.
 * People go to look at all of them. The Lamplighter comes to a voice, staggers from a bell close by, comes to one further off, stops and
 * waits for the end of a sum, and does not care what else falls over
 */
export type Kind = 'voice' | 'bell' | 'thing' | 'count';
export interface NoiseO {
  /** colour of the ring on the ground. '' for no ring */
  col?: string;
  /** how close the Lamplighter has to be for a bell to stagger it (default: the reach, at most 10 m) */
  stun?: number;
  /** for how long. After a number: how long it waits for the next one */
  sec?: number;
  /** who made it: they do not turn to their own noise */
  by?: object;
}
/** who listens: a hook of a scene that carries ears (`Watcher` and `listen` make them) */
export type Ears = ((dt: number) => void) & {
  hear?: (p: THREE.Vector3, reach: number, kind: Kind, by?: object) => void;
  eyes?: object;
  lookout?: boolean;
};
export const COL: Record<Kind, string> = { voice: '#bfe0ff', bell: '#ffd890', thing: '#f4ead2', count: '#cfe6c8' };
/** somebody makes a noise at p that carries `reach` metres. Gives back whether it staggered the Lamplighter */
export function noise(s: Dir, p: THREE.Vector3, reach: number, kind: Kind = 'thing', o: NoiseO = {}) {
  const stun = kind === 'bell' ? (o.stun ?? Math.min(10, reach)) : 0;
  if (o.col !== '') ring(s.w, p, kind === 'bell' ? stun || reach : reach, o.col || COL[kind]);
  for (const h of [...s.hooks] as Ears[]) h.hear?.(p, reach, kind, o.by);
  turn(s, p, reach, o.by);
  const L = s.lamp;
  if (!L || L.w !== s.w || !L.vis) return false;
  if (kind === 'bell') {
    if (stun && L.ring(p, stun, o.sec ?? 3.6)) return true;
    L.hear(p, Math.max(reach, 28) / 16);
  } else if (kind === 'voice') L.hear(p, reach / 16);
  else if (kind === 'count') return L.pos.distanceTo(p) < reach && L.heed(p, o.sec);
  return false;
}
/** somebody or something else that listens: `f` is told about every noise that reaches the place `at` */
export function listen(s: Dir, at: () => THREE.Vector3, f: (p: THREE.Vector3, kind: Kind, dist: number) => void) {
  const h: Ears = () => {};
  h.hear = (p, reach, kind) => {
    const q = at(),
      d = Math.hypot(p.x - q.x, p.z - q.z);
    if (d < reach) f(p, kind, d);
  };
  return s.hook(h);
}
/** people look up, dogs say something back. Nobody who is in the middle of a scene does either */
const busy = new WeakSet<object>();
function turn(s: Dir, p: THREE.Vector3, reach: number, by?: object) {
  if (E.cine) return;
  for (const a of s.w.actors as (Actor | Dog)[]) {
    if (a === by || a === E.player.a || busy.has(a)) continue;
    const d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z);
    if (d > reach || d < 0.4) continue;
    let t = -0.15 - Math.random() * 0.35,
      done = false;
    const dog = a instanceof Dog;
    if (!dog && ((a as Actor).lookTgt || (a as Actor).follow)) continue;
    busy.add(a);
    const at = V(p.x, p.y + 1, p.z);
    const off = s.hook((dt) => {
      t += dt;
      if (t > 0 && !done) {
        done = true;
        if (dog) {
          (a as Dog).bark = 1;
          A.sfx('bark', { p: a.pos, v: 0.5 });
        } else (a as Actor).lookAt(at);
      }
      if (t > 2.4) {
        off();
        busy.delete(a);
        if (!dog && (a as Actor).lookTgt === at) (a as Actor).lookAt(null);
      }
    });
  }
}
/** a thin ring that runs out along the ground, stands for a moment where the sound ends, and is gone: how far it carried, for people who play without sound */
export function ring(w: World, p: THREE.Vector3, R: number, col = '#f4ead2', o: { d?: number; back?: boolean; op?: number } = {}) {
  const N = 72,
    g = new THREE.BufferGeometry(),
    at = new THREE.BufferAttribute(new Float32Array(N * 6), 3),
    ix: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2,
      b = ((i + 1) % N) * 2;
    ix.push(a, a + 1, b + 1, a, b + 1, b);
  }
  g.setAttribute('position', at);
  g.setIndex(ix);
  const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(col).multiplyScalar(1.7),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    ),
    c = p.clone(),
    run = o.d ?? 0.25 + R * 0.045;
  m.frustumCulled = false;
  m.renderOrder = 2;
  w.scene.add(m);
  let t = 0;
  const lay = (r: number, wd: number) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2,
        x = Math.sin(a),
        z = Math.cos(a),
        y = w.phys.ground(c.x + x * r, c.z + z * r, c.y + 0.3) + 0.06;
      at.setXYZ(i * 2, c.x + x * r, y, c.z + z * r);
      at.setXYZ(i * 2 + 1, c.x + x * (r + wd), y, c.z + z * (r + wd));
    }
    at.needsUpdate = true;
  };
  const f = (dt: number) => {
    t += dt;
    const k = clamp(t / run),
      out = 1 - (1 - k) * (1 - k),
      end = clamp((t - run - 0.25) / 0.6);
    /* `back`: it comes home again, and that is the beat to ring on */
    const r = o.back && t > run ? R * (1 - clamp((t - run) / run)) : 0.25 + (R - 0.25) * out;
    if (k < 1 || (o.back && t < run * 2 + 0.05)) lay(Math.max(0.2, r), 0.07);
    m.material.opacity =
      (o.op ?? 0.85) *
      (o.back ? 0.35 + 0.65 * (1 - Math.abs(r / R - 0.5)) : 0.55 + 0.45 * (1 - k)) *
      (1 - (o.back ? clamp((t - run * 2) / 0.15) : end));
    if (o.back ? t > run * 2 + 0.2 : end >= 1) {
      m.removeFromParent();
      g.dispose();
      m.material.dispose();
      w.ups = w.ups.filter((u) => u !== f);
    }
  };
  w.ups.push(f);
  return () => (t = 99);
}

// ---- the tool key: R, the right mouse button, X on a pad, one button on a phone
export interface ToolO {
  /** on the button of a phone: "Bell" */
  label: string;
  /** what the hint says: "Ring the bell". Leave it out and nothing is explained */
  hint?: string;
  /** pressed. With `hold` it waits until the key comes up again */
  tap: () => void;
  /** held for 0.4 s */
  hold?: () => void;
  /** seconds until it can be used again */
  cd?: number;
  /** works from a hiding place too */
  hidden?: boolean;
  /** works on a bike or in the truck */
  ride?: boolean;
}
const TOOL = new WeakMap<Dir, () => void>();
/** what the tool key does until the end of the scene. There is one thing in the hand at a time: the last one given wins */
export function tool(s: Dir, o: ToolO) {
  TOOL.get(s)?.();
  const b = (ui as any).touchEls?.act as HTMLElement | undefined;
  ui.hasBell = true;
  if (b) b.textContent = o.label;
  if (o.hint) ui.hint([['act', o.hint]], 9);
  let cd = 0,
    h = -1;
  const unhook = s.hook((dt) => {
    const P = E.player,
      i = E.input;
    ui.hasBell = true;
    cd = Math.max(0, cd - dt);
    if (E.cine || s.modal || s.failT || (P.frozen && !P.hidden) || (P.hidden && !o.hidden) || (P.mode !== 'foot' && P.mode !== 'dog' && !o.ride)) {
      h = -1;
      return;
    }
    if (i.hit.has('act') && cd <= 0) {
      if (o.hold) h = 0;
      else {
        cd = o.cd ?? 0.3;
        o.tap();
      }
    }
    if (h < 0) return;
    h += dt;
    if (!i.down.has('act')) {
      h = -1;
      cd = o.cd ?? 0.3;
      o.tap();
    } else if (h > 0.4) {
      h = -1;
      cd = o.cd ?? 0.3;
      o.hold!();
    }
  });
  const off = () => {
    unhook();
    if (TOOL.get(s) === off) {
      TOOL.delete(s);
      ui.hasBell = false;
      if (b) b.textContent = 'Bell';
    }
  };
  TOOL.set(s, off);
  return off;
}
export interface Sound {
  label: string;
  hint: string;
  sfx: string;
  reach: number;
  kind: Kind;
  stun?: number;
  sec?: number;
  cd?: number;
  ride?: boolean;
}
/** the sounds people carry about with them */
export const SOUNDS: Record<string, Sound> = {
  bikebell: { label: 'Bell', hint: 'Ring', sfx: 'bikebell', reach: 14, kind: 'bell', stun: 5, sec: 1.4, cd: 0.35, ride: true },
  bark: { label: 'Bark', hint: 'Bark', sfx: 'bark', reach: 12, kind: 'thing', cd: 0.3 },
  horn: { label: 'Horn', hint: 'Horn', sfx: 'horn', reach: 45, kind: 'thing', cd: 1.2, ride: true },
};
/** the tool key makes this sound for the rest of the scene: `carry(s, 'bikebell')`. `f` is called every time as well */
export function carry(s: Dir, what: string | Sound, o: { hint?: boolean; f?: () => void } = {}) {
  const q = typeof what === 'string' ? SOUNDS[what] : what;
  return tool(s, {
    label: q.label,
    hint: o.hint === false ? undefined : q.hint,
    cd: q.cd,
    ride: q.ride,
    tap: () => {
      const p = E.player.focus?.() || E.player.pos;
      A.sfx(q.sfx, { p, v: 0.9 });
      noise(s, E.player.pos, q.reach, q.kind, { stun: q.stun, sec: q.sec, by: E.player.a || undefined });
      o.f?.();
    },
  });
}

// ---- the hand bell
export interface SwingO {
  /** how far each stroke in a row carries, in metres */
  reach?: number[];
  /** seconds between two strokes of a good swing */
  beat?: number;
  hint?: boolean;
}
/**
 * A hand bell has a swing. One stroke staggers the Lamplighter when it is very close; a second and a third on the beat carry further.
 * The ring on the ground runs out and comes home: when it is back at your feet, ring again. A stroke that does not reach it calls it
 */
export function handbell(s: Dir, a: Actor, o: SwingO = {}) {
  a.hold('bell', 'R', 'bell');
  const R = o.reach || [6, 9, 13],
    beat = o.beat ?? 0.8;
  let n = 0,
    t = 9,
    rest = 0,
    wipe: (() => void) | null = null;
  const st = { n: 0, last: 0, good: 0, off: () => {} };
  const unhook = s.hook((dt) => {
    t += dt;
    rest = Math.max(0, rest - dt);
    if (n && t > beat * 1.45) n = 0;
  });
  const off = tool(s, {
    label: 'Bell',
    hint: o.hint === false ? undefined : 'Ring. Again when the ring comes home',
    cd: 0.12,
    tap: () => {
      const on = n > 0 && Math.abs(t - beat) < 0.2;
      wipe?.();
      if (n && !on) {
        /* off the beat: the clapper hits the side, and the swing is gone */
        n = 0;
        rest = 0.55;
        A.sfx('clank', { p: a.headPos(), v: 0.35 });
        a.do('flinch');
        t = 9;
        return;
      }
      if (!n && rest > 0) return;
      const k = Math.min(n, R.length - 1),
        r = R[k];
      n++;
      t = 0;
      st.n++;
      st.last = r;
      if (on) st.good++;
      a.do('ring');
      A.sfx('handbell', { p: a.headPos(), v: 0.7 + 0.15 * k, r: 1 + 0.02 * k, rev: 0.6 });
      E.shake = Math.max(E.shake, 0.08 + 0.06 * k);
      noise(s, a.pos, 28, 'bell', { stun: r, sec: 3 + k * 0.8, by: a });
      if (n < R.length) wipe = ring(s.w, a.pos, Math.min(2.4, r * 0.35), '#fff3d6', { d: beat / 2, back: true, op: 1 });
      else {
        n = 0;
        rest = 2.2;
      }
    },
  });
  st.off = () => {
    unhook();
    off();
    if (s.cue === cue) s.cue = null;
  };
  /* what a test player does with it: ring when it is close, and again when the ring comes home */
  let far = 0,
    next = 9;
  const cue = {
    busy: false,
    play(how: string, rnd: () => number) {
      const L = s.lamp;
      if (how === 'runs' || !L || !L.vis || L.state !== 'hunt') return;
      const d = Math.hypot(L.pos.x - a.pos.x, L.pos.z - a.pos.z);
      if (!far) far = how === 'cares' ? 6.5 : 3 + 6 * rnd();
      if (!n) {
        if (d < far && rest <= 0) {
          E.input.hit.add('act');
          next = beat + (rnd() - 0.5) * (how === 'cares' ? 0.2 : 0.55);
          far = 0;
        }
      } else if (t > next) {
        E.input.hit.add('act');
        next = beat + (rnd() - 0.5) * (how === 'cares' ? 0.2 : 0.55);
      }
    },
  };
  s.cue = cue;
  return st;
}

// ---- counting
const NUMBER = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export interface AloudO {
  /** it hears him this far away */
  reach?: number;
  /** seconds between two numbers */
  beat?: number;
  /** false: the key does nothing until `start` has been called once by the scene */
  key?: boolean;
  hint?: boolean;
}
/**
 * Toby counts out loud, and the tall one stops and waits for the end of the sum. One press: from one to ten, about seven seconds. He can
 * walk while he counts, not run: whoever presses Run again gives up the count. When the sum is done it knows where he is.
 * `start()` lets the scene do it for him, by accident, the first time
 */
export function aloud(s: Dir, a: Actor, o: AloudO = {}) {
  const P = E.player,
    beat = o.beat ?? 0.72,
    reach = o.reach ?? 13;
  let t = 0,
    max = 99,
    own = false;
  const st = {
    /** 0: he is not counting. 1 to 10 */
    n: 0,
    /** how many times it has stopped for him, and the sums he has finished */
    held: 0,
    sums: 0,
    rest: 0,
    start: () => {},
    stop: () => {},
    off: () => {},
  };
  const next = () => {
    st.n++;
    t = 0;
    s.bark(a.id, NUMBER[st.n - 1] + (st.n === 10 ? '.' : '...'), { e: 'scared', whisper: true, after: 0 });
    if (noise(s, a.pos, reach, 'count', { sec: beat + (st.n === 10 ? 1.7 : 1), by: a, col: st.n === 1 ? undefined : '' })) st.held++;
  };
  st.start = () => {
    if (st.n || a !== P.a) return;
    max = P.maxV;
    own = !!E.input.down.has('run');
    st.held = 0;
    next();
  };
  st.stop = () => {
    if (!st.n) return;
    if (st.n >= 10) st.sums++;
    st.n = 0;
    st.rest = 2.2;
    P.maxV = max;
  };
  const step = s.hook((dt) => {
    st.rest = Math.max(0, st.rest - dt);
    if (!st.n) return;
    if (E.cine || s.failT || P.hidden) return st.stop();
    P.maxV = Math.min(max, 1.9);
    t += dt;
    if (own && !E.input.down.has('run')) own = false;
    if (!own && t > 0.1 && E.input.hit.has('run')) return st.stop();
    if (t > beat) {
      if (st.n >= 10) st.stop();
      else next();
    }
  });
  let off = () => {};
  const key = () => {
    off = tool(s, {
      label: 'Count',
      hint: o.hint === false ? undefined : 'Count out loud',
      cd: 0.2,
      tap: () => {
        if (st.n) st.stop();
        else if (!st.rest) st.start();
      },
    });
  };
  if (o.key !== false) key();
  st.off = () => {
    st.stop();
    step();
    off();
  };
  return Object.assign(st, { key });
}

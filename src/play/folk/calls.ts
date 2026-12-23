// Every name is called but one. While June and Dez ride home on Monday, somebody stands on every porch of Shoreline Road and calls somebody in: the words
// hang over the porch for a moment, twenty metres ahead of the bicycles, and nobody says a word about it. At the Makis' nobody calls.
// From Tuesday on nobody is called any more: every child is held by a hand. On the Friday after, the calls are back, all of them, and the last one is
// Ray's. Both evenings are one function, `everyName(s)`; what is on which porch is data, below.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { CAST, LOCALS } from '../../actors/cast';
import { E } from '../../core/engine';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { HOUSES } from '../../levels/town/plan';
import { PI, V } from '../../core/util';
import { aloud, voice } from './overheard';
import { balance } from './children';
import { seat } from '../folk';
export interface Calls {
  /** whoever has been put on a porch, by id */
  all: Map<string, Actor>;
  /** how many porches have had their moment */
  n: number;
  /** until the last of them has called */
  done(): Promise<void>;
  off(): void;
}
export interface CallsO {
  /** the Friday after: everybody is called in, and the last of them are Toby and Wren */
  again?: boolean;
  /** seconds from one call to the next, for somebody who stands there and listens. Without it each one comes when you get near that house */
  pace?: number;
  /** whoever the scene uses itself. The call comes all the same, from inside the house */
  not?: string[];
}
/** a house, seen from its own front door: `u` metres to the east, `v` metres out from the wall. The porch is two metres deep, the steps end at 3.2 */
class Porch {
  readonly x: number;
  readonly z: number;
  readonly things: THREE.Object3D[] = [];
  constructor(
    readonly s: Dir,
    readonly i: number,
    readonly C: Calls,
    readonly not: string[],
  ) {
    const h = s.w.obj.houses[i];
    this.x = h.step.x;
    this.z = h.step.z - 3.6;
  }
  get w(): World {
    return this.s.w;
  }
  at(u: number, v: number) {
    const x = this.x + u,
      z = this.z + v;
    return V(x, this.w.phys.ground(x, z, 1.4), z);
  }
  /** somebody comes out. Not if the scene has them already */
  come(id: string, u: number, v: number, yaw = 0, job: string | null = 'stand') {
    if (this.not.includes(id) || this.s.get(id) || !(CAST[id] || LOCALS[id])) return null;
    const a = this.s.actor(id, this.at(u, v), yaw);
    a.busy(job);
    this.C.all.set(id, a);
    return a;
  }
  who(id: string) {
    return this.C.all.get(id);
  }
  /** from the porch if they stand there, otherwise from behind the door */
  call(id: string, text: string, v = 1) {
    const mine = this.C.all.get(id) || (this.s.get(id) as Actor | undefined),
      a = mine?.root?.parent && Math.hypot(mine.pos.x - this.x, mine.pos.z - this.z) < 14 ? mine : null;
    if (a) return void aloud(a, text, { shout: true, v, hang: 0.45, up: 0.05 });
    voice(this.at(0, 0.6).add(V(0, 2.0, 0)), text, { shout: true, v: v * 0.8, hang: 0.45, p: PITCH[id] ?? 1, who: id });
  }
  /** a small thing that belongs to this evening */
  put(b: Builder) {
    const g = b.build(this.w.scene);
    this.things.push(g);
    return g;
  }
  /** somebody behind a lit window. `side`: -1 the west one, 1 the east one. More than one picture: they move */
  pane(side: number, floor: number, ...pics: THREE.Texture[]) {
    const wide = this.i % 4 === 1 ? 10 : 9,
      x = HOUSES[this.i] + side * (wide / 2 - 1.35),
      l = pics.map((map, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.4), glow('#ffffff', 1.25, { map }));
        m.position.set(x, 2.1 + floor * 2.75, this.z + 0.021);
        m.visible = !k;
        this.w.scene.add(m);
        this.w.disposables.push(m.geometry);
        this.things.push(m);
        return m;
      });
    if (l.length > 1) this.w.ups.push((_dt, t) => l.forEach((m, k) => (m.visible = Math.floor(t / 0.62) % l.length === k)));
    return l[0];
  }
}
/** voices from behind a door, for whoever is not on the porch */
const PITCH: Record<string, number> = {
  mrshale: 1.05,
  helmi: 0.9,
  lempi: 1,
  lorraine: 0.98,
  dunn: 1.08,
  nora: 1,
  marisol: 1.18,
  ray: 0.7,
  peltier: 0.68,
  koski: 0.62,
};
/** people in windows: dark against the light, and only what one can tell from the road */
const PICS = new Map<string, THREE.Texture>();
function pic(key: string, draw: (g: CanvasRenderingContext2D) => void) {
  let t = PICS.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = 100;
  c.height = 140;
  const g = c.getContext('2d')!,
    q = g.createLinearGradient(0, 0, 0, 140);
  q.addColorStop(0, '#8a5a2c');
  q.addColorStop(0.45, '#d8a058');
  q.addColorStop(1, '#a8703a');
  g.fillStyle = q;
  g.fillRect(0, 0, 100, 140);
  /* curtains */
  g.fillStyle = '#7a4a26';
  for (const x of [0, 84]) g.fillRect(x, 0, 16, 140);
  g.fillStyle = 'rgba(40,20,8,.25)';
  for (let i = 0; i < 3; i++) for (const x of [2, 86]) g.fillRect(x + i * 5, 0, 2, 140);
  g.fillStyle = g.strokeStyle = '#26160d';
  g.lineCap = 'round';
  draw(g);
  t = canvasTex(c);
  t.userData.keep = true;
  PICS.set(key, t);
  return t;
}
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k = 1) => (g.beginPath(), g.ellipse(x, y, r, r * k, 0, 0, 7), g.fill());
/** shoulders and a head, with a bun or without one */
function bust(g: CanvasRenderingContext2D, x: number, y: number, bun: number) {
  g.beginPath();
  g.moveTo(x - 24, 140);
  g.quadraticCurveTo(x - 25, y + 26, x - 8, y + 20);
  g.lineTo(x + 8, y + 20);
  g.quadraticCurveTo(x + 25, y + 26, x + 24, 140);
  g.fill();
  g.fillRect(x - 5, y + 6, 10, 18);
  dot(g, x, y, 12, 1.2);
  if (bun) dot(g, x + bun * 10, y - 9, 7);
}
const clock = (k: number) =>
  pic('clock' + k, (g) => {
    bust(g, 58, 56, 0);
    /* the lamp on the bench, a clock on his arm, and a key that goes round */
    g.fillStyle = '#ffe0a0';
    dot(g, 24, 42, 9);
    g.fillStyle = '#26160d';
    g.fillRect(24, 86, 30, 34);
    g.fillStyle = '#e8d8b0';
    dot(g, 39, 100, 10);
    g.strokeStyle = '#26160d';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(78, 84);
    g.lineTo(70, 112 - k * 7);
    g.lineTo(46, 101 + (k ? -4 : 4));
    g.stroke();
  });
/** a sister who has seen that somebody rides by, and has not seen her sister */
const sister = (k: 1 | -1) =>
  pic('sister' + k, (g) => {
    bust(g, 50 + k * 3, 52, -k);
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(32, 88);
    g.lineTo(50, 104);
    g.lineTo(68, 90);
    g.stroke();
  });
const both = () =>
  pic('sisters', (g) => {
    bust(g, 33, 56, -1);
    bust(g, 67, 58, 1);
  });

// ---------- the ten porches
interface Moment {
  /** which house (HOUSES) */
  i: number;
  set?(P: Porch): void;
  /** you are `ahead` metres from the house */
  now?(P: Porch): void;
  /** something begins before that */
  soon?(P: Porch): void;
  ahead?: number;
}
const box = () => {
  /* one letter looks out: they are always short of an E */
  const b = new Builder().use(mat('kraft'), '#c8a878').box(0, 0, 0, 0.42, 0.26, 0.3);
  b.use(mat(null, { rough: 0.6, key: 'letter' }), '#8c1f1a').box(0.06, 0.18, 0, 0.03, 0.2, 0.012);
  for (const y of [0.18, 0.27, 0.36]) b.box(0.11, y, 0, 0.09, 0.025, 0.012);
  return b;
};
/** the mayor has a speech, and somebody to listen to it. He looks up the road over the top of the bush, so whoever rides by sees his face */
const speech = (P: Porch) => {
  const a = P.come('mayor', HOUSES[9] - 5.0 - P.x, 4.5, PI / 2, 'talk');
  if (!a) return;
  let t = 0.4;
  P.w.ups.push((dt) => {
    if (!a.root.parent || P.s.get('mayor') !== a || a.path.length) return;
    if ((t -= dt) > 0) return;
    t = 2.6;
    a.do(['point', 'shrug', 'offer'][Math.floor(P.s.t) % 3]);
  });
};
/** he sits on his step in the dark, and lifts one finger from his knee */
const otto = (P: Porch) => {
  const a = P.come('brandt', 0.5, 2.55, 0, 'sit');
  if (!a) return;
  a.root.position.y = 0;
  seat(a, 0.42);
};
const runIn = (P: Porch, a: Actor | undefined, v = 2.6) => {
  if (!a) return;
  a.busy(null);
  P.s.bg(
    (async () => {
      await a.walk([P.at(0, 3.6), P.at(0, 1.1)], v, false);
      if (a.root.parent) a.face(PI);
    })(),
  );
};
/** a bag that hangs down to his knees, and nothing in it */
const arlo = (P: Porch) => {
  const a = P.come('arlo', -5, 24.4, 0, null);
  a?.face(PI * 0.9);
};
const crossing = (P: Porch) => {
  const a = P.who('arlo');
  if (!a) return;
  P.s.bg(a.walk([P.at(-2.4, 13.6), P.at(0, 8), P.at(0, 1.2)], 3.5, false));
};
const lorraine = (P: Porch, up: boolean) => {
  /* on a stool, with something round that wants to hang straight */
  const x = P.x - 1.7,
    z = P.z + 1.62;
  const b = new Builder().use(mat('wood'), '#8a5a34').cyl(x, 0.95, z, 0.17, 0.17, 0.04, 14);
  for (let k = 0; k < 4; k++) {
    const e = [k & 1 ? 1 : -1, k & 2 ? 1 : -1];
    b.bar(x + e[0] * 0.09, 0.96, z + e[1] * 0.09, x + e[0] * 0.15, 0.55, z + e[1] * 0.15, 0.014, 5);
  }
  b.use(glow('#ffb060', 1.1)).lathe(x + 0.36, 2.42, z + 0.12, [[0.05, 0], [0.13, 0.05], [0.16, 0.15], [0.13, 0.25], [0.05, 0.3]], 14); // prettier-ignore
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712').bar(x + 0.36, 2.72, z + 0.12, x + 0.36, 2.95, z + 0.12, 0.006, 4);
  P.put(b);
  const a = up ? P.come('lorraine', -1.7, 1.62, 0.2, null) : P.come('lorraine', 0.3, 1.5, 0, 'stand');
  if (!a || !up) return;
  a.ground = false;
  a.root.position.y = 0.99;
  a.an.reach = { R: V(x + 0.3, 2.44, z + 0.16), L: V(x + 0.42, 2.72, z + 0.14) };
};
/** Mr. Koski is out. His blanket is waiting for him */
const blanket = (P: Porch) => {
  const s = Math.sign(P.x - HOUSES[5]) || 1,
    x = P.x - s * 2.4 + 0.25,
    b = new Builder();
  b.use(mat('fabric', { rough: 1 }), '#7a2a24').box(x, 1.225, P.z + 1.0, 0.13, 0.03, 0.34);
  for (const [q, h] of [
    [0.062, 0.36],
    [-0.062, 0.24],
  ]) {
    b.col('#7a2a24').box(x + q, 1.24 - h, P.z + 1.0, 0.016, h, 0.34);
    b.col('#23211f');
    for (const y of [0.06, 0.16]) b.box(x + q * 1.05, 1.24 - h + y, P.z + 1.0, 0.018, 0.035, 0.342);
  }
  P.put(b);
};
const letters = (P: Porch) => {
  const a = P.come('tomas', HOUSES[8] + 6.4 - P.x, 6.4, -PI / 2, 'carry:box');
  if (a && !a.an.busy?.includes(':')) a.root.add(box().build());
};
const spin = (P: Porch) => {
  const a = P.come('posy', -2.6, 5.4, 0.4, null);
  if (!a) return;
  const y = P.at(-2.6, 5.4).y;
  balance(P.s, a, [P.x - 4.2, P.z + 5.2], [P.x + 1.4, P.z + 5.4], y);
};
/** the mailman goes home, too. There is nothing left in the bag */
const reino = (P: Porch) => {
  const a = P.come('reino', 9, 9.4, -PI / 2, 'carry:bag');
  if (a) P.s.bg(a.walk([V(P.x - 26, 0, P.z + 9.4)], 1.25, false));
};
const MONDAY: Moment[] = [
  { i: 9, set: speech, now: (P) => P.call('mrshale', "Dwight! That's a bush!") },
  {
    i: 8,
    set(P) {
      P.come('marisol', 0.35, 1.0, 0.3, 'lean');
      letters(P);
    },
    soon: (P) => {
      const a = P.who('tomas');
      if (a) P.s.bg(a.walk([P.at(2.4, 4.6), P.at(0.2, 3.9), P.at(0.2, 1.6)], 1.0, false));
    },
    now: (P) => P.call('marisol', 'Abuelo! Lamps!'),
  },
  {
    i: 7,
    set(P) {
      P.come('nora', 0.2, 1.3, 0.2);
      arlo(P);
      reino(P);
    },
    soon: crossing,
    now: (P) => P.call('nora', 'Arlo! Lamps!'),
    ahead: 27,
  },
  {
    i: 6,
    set: otto,
    /* nobody calls him, and he calls nobody */
    now(P) {
      const a = P.who('brandt');
      if (!a) return;
      a.lookAt(E.player.a);
      const p = a.headPos().add(V(-0.2, -0.42, 0.34));
      a.an.reach = { R: p };
      P.s.bg(P.s.wait(0.9).then(() => void (a.an.reach = {})));
    },
    ahead: 13,
  },
  { i: 5, set: blanket },
  { i: 4, set: (P) => void P.pane(-1, 0, clock(0), clock(1)) },
  {
    i: 3,
    set: (P) => lorraine(P, true),
    now(P) {
      P.call('lorraine', 'Dez! Shoes!');
      const dez = P.s.get('dez') as Actor | undefined;
      if (dez?.root?.parent && dez !== E.player.a && !E.cine)
        P.s.bg(P.s.wait(1.25).then(() => void (P.s.line?.id !== 'dez' && !E.cine && aloud(dez, "I'm *wearing* them!", { shout: true }))));
    },
  },
  /* 2 is the Makis'. The light is on, because it is always on. Nobody calls */
  {
    i: 1,
    set(P) {
      P.come('dunn', 0.2, 1.4, 0.4);
      spin(P);
    },
    now(P) {
      P.call('dunn', 'Posy! Inside!');
      P.s.bg(P.s.wait(1.1).then(() => runIn(P, P.who('posy'))));
    },
    ahead: 33,
  },
  {
    i: 0,
    set(P) {
      P.pane(-1, 1, sister(-1));
      P.pane(1, 1, sister(1));
    },
  },
];
const AGAIN: Moment[] = [
  { i: 9, set: speech, now: (P) => P.call('mrshale', "Dwight! It's still a bush!") },
  {
    i: 8,
    set(P) {
      P.come('marisol', 0.35, 1.0, 0.3, 'lean');
      letters(P);
    },
    now(P) {
      P.call('marisol', 'Abuelo! Lamps!');
      const a = P.who('tomas');
      if (a) P.s.bg(a.walk([P.at(2.4, 4.6), P.at(0.2, 3.9), P.at(0.2, 1.6)], 1.1, false));
    },
  },
  {
    i: 7,
    set(P) {
      P.come('nora', 0.2, 1.3, 0.2);
      arlo(P);
    },
    now(P) {
      P.call('nora', 'Arlo! Lamps!');
      crossing(P);
    },
  },
  {
    i: 6,
    set(P) {
      otto(P);
      P.w.obj.lights?.on?.('porch.brandt');
    },
    /* she has been his neighbor for twelve years, and it has never been true before */
    now(P) {
      const n = P.who('nora'),
        t = 'Otto! You left your light on!';
      n ? aloud(n, t, { shout: true, up: 0.05 }) : voice(V(HOUSES[7] - 5, 2, P.z + 2), t, { shout: true, p: 1 });
      const a = P.who('brandt');
      if (a) P.s.bg(P.s.wait(2).then(() => void aloud(a, 'I know I did.')));
    },
  },
  {
    i: 5,
    set(P) {
      P.come('koski', -0.7, 1.5, 0.1);
      P.come('toivo', 1.2, 8.4, PI * 0.95, null);
    },
    now(P) {
      P.call('koski', 'Toivo! Mind the step!');
      const a = P.who('toivo');
      if (a) P.s.bg(a.walk([P.at(0.1, 4), P.at(0.1, 1.5)], 1.05, false));
    },
  },
  {
    i: 4,
    set(P) {
      P.come('peltier', 0.2, 1.3, 0.3);
      P.come('luc', 6.4, 5.6, PI / 2, 'tinker');
    },
    now(P) {
      P.call('peltier', 'Luc! Soup!');
      const a = P.who('luc');
      if (a) P.s.bg(a.walk([P.at(2, 4.6), P.at(0.1, 3.8), P.at(-0.5, 1.6)], 1.5, false));
    },
  },
  { i: 3, set: (P) => lorraine(P, false), now: (P) => P.call('lorraine', 'Dez! Shoes!') },
  {
    i: 1,
    set(P) {
      P.come('dunn', 0.2, 1.4, 0.4);
      spin(P);
    },
    now(P) {
      P.call('dunn', 'Posy! Inside!');
      P.s.bg(P.s.wait(1).then(() => runIn(P, P.who('posy'))));
    },
  },
  {
    i: 0,
    /* one window is enough for both of them */
    set: (P) => void P.pane(1, 0, both()),
    now(P) {
      const p = V(HOUSES[0] + 3.1, 3.1, P.z + 0.3);
      voice(p, 'Lempi! Supper!', { shout: true, p: 0.9 });
      P.s.bg(P.s.wait(1.5).then(() => void voice(p, "I'm right *here!*", { shout: true, p: 1 })));
    },
  },
  { i: 2, set: (P) => void P.come('ray', 0.3, 1.5, 0.1), now: (P) => P.call('ray', 'Toby! Wren! Lamps!') },
];
/**
 * Shoreline Road at dusk with somebody on every porch, for `town('dusk')`. Call it behind the fade, before the ride begins, and forget about it:
 *
 *     everyName(s);                                    // Monday, on the way home: each call comes about twenty metres before that house
 *     const home = everyName(s, { again: true, pace: 2.8 });
 *     await home.done();                               // the Friday after, for somebody who stands and listens. The last one is Ray's
 *
 * The words are in the air, not in the subtitles, so nobody has to stop talking for them. Nobody mentions that one name was missing.
 */
export function everyName(s: Dir, o: CallsO = {}): Calls {
  const w = s.w,
    all = new Map<string, Actor>(),
    offs: (() => void)[] = [],
    C: Calls = {
      all,
      n: 0,
      done: () => s.until(() => !left.length && last > (s.fast ? 0 : 2)),
      off() {
        for (const f of offs) f();
        for (const a of all.values()) a.remove();
        for (const P of ps) for (const t of P.things) t.removeFromParent();
        all.clear();
      },
    },
    list = o.again ? AGAIN : MONDAY,
    ps = list.map((m) => new Porch(s, m.i, C, o.not || []));
  list.forEach((m, k) => m.set?.(ps[k]));
  let left = list.map((m, k) => ({ m, P: ps[k], soon: false })),
    t = 0,
    last = 0;
  const now = (q: (typeof left)[0]) => {
    left = left.filter((y) => y !== q);
    q.m.now?.(q.P);
    C.n++;
    last = 0;
  };
  offs.push(
    s.hook((dt) => {
      if (s.w !== w) return;
      last += dt;
      t -= dt;
      if (!left.length) return;
      if (o.pace) {
        /* one after the other, from the far end of the road, and the Makis' at the end */
        if (t > 0) return;
        const q = left[0];
        q.m.soon?.(q.P);
        now(q);
        if (q.m.now) t = s.fast ? 0.05 : o.pace;
        return;
      }
      const x = E.player.pos.x,
        v = Math.abs(E.player.vel.x) || Math.abs(E.player.bike?.v || 0);
      /* not into the first words of the scene, and not two at once */
      if (E.cine) t = Math.max(t, 0.35);
      for (const q of left) {
        const d = Math.abs(x - q.P.x),
          a = q.m.ahead ?? 20;
        if (!q.soon && d < a + 9 + v * 0.5) {
          q.soon = true;
          q.m.soon?.(q.P);
        }
        /* whoever is quick hears it no later */
        if (d > a + v * 0.35 || (t > 0 && q.m.now)) continue;
        now(q);
        if (q.m.now) t = 1.9;
      }
    }),
  );
  return C;
}

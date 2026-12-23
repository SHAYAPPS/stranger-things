// Small things to do that belong to no scene: pick up a bottle, kick a can, throw a stone, sit down, swing, stroke a dog, ring a bell and run.
// Each one is a line in a scene or a level, looks after itself, knows who you are, and is over when you walk away. Nothing waits for any of them:
// no goal, no hint, no moth, and the automated player leaves them alone. Every function gives back how to take the thing away again.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import type { World } from '../core/world';
import type { Actor } from '../actors/actor';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { halo } from '../gfx/fx';
import { known, prop } from '../actors/props';
import { WORK } from '../actors/work';
import { thing } from '../story/kit';
import { bottles } from '../kit/street';
import { flag, setFlag } from './state';
import { call } from './bike';
import { clamp, damp, dampA, lerp, smooth, wrapA, PI, V } from '../core/util';
type At = string | number[] | THREE.Vector3;
type Off = () => void;
const who = () => E.player.a?.id || '';
/** a word from whoever you are, now and then: each of them only once in a scene, and not every time */
const said = new WeakMap<Dir, Set<string>>();
function mutter(s: Dir, l: Record<string, string | string[]>, o: { always?: boolean } = {}) {
  const id = who(),
    q = l[id],
    list = !q ? [] : Array.isArray(q) ? q : [q],
    S = said.get(s) || said.set(s, new Set()).get(s)!,
    t = list.find((x) => !S.has(id + x));
  if (!t || s.fast || s.stealth || (!o.always && ui.speaking)) return false;
  S.add(id + t);
  s.bark(id, t, { pri: 1 });
  return true;
}
/** something loud: whatever listens in this scene hears it (src/play/noise.ts, when it is there) */
const ears = Object.values(import.meta.glob('./noise.ts', { eager: true }))[0] as any;
const loud = (s: Dir, p: THREE.Vector3, reach: number) => (ears?.noise ? ears.noise(s, p, reach, 'thing') : s.lamp?.hear(p, reach / 7));
/** a front door, as the sound people make it; until theirs is there, any door */
const door = (what: 'open' | 'shut', p: THREE.Vector3) =>
  (A as any).door ? (A as any).door('wood', what, p, 0.6) : A.sfx(what === 'open' ? 'door' : 'shut', { p, v: 0.6 });
/** does the lake cover this place? Then how high it stands, otherwise null */
export function lake(w: World, x: number, z: number): number | null {
  const y = (w.obj.lake as THREE.Object3D | undefined)?.position.y;
  return y !== undefined && w.phys.height(x, z) < y - 0.02 && w.phys.ground(x, z, y + 0.5) < y ? y : null;
}
/** rings running out over still water, `k` times as wide as a stone makes them, for `sec` seconds */
export function rings(w: World, p: THREE.Vector3, k = 1, sec = 1.9) {
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(k > 8 ? 0.95 : 0.86, 1, k > 8 ? 96 : 40).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: '#f2f7f6', transparent: true, opacity: 0, depthWrite: false }),
    );
    m.position.set(p.x, p.y + 0.012 + i * 0.002, p.z);
    m.renderOrder = 3;
    let t = -i * 0.116 * sec;
    const f = (dt: number) => {
      t += dt;
      const q = clamp(t / sec);
      m.scale.setScalar(0.05 + 1.5 * k * (1 - (1 - q) * (1 - q)));
      (m.material as THREE.MeshBasicMaterial).opacity = t < 0 ? 0 : 0.6 * (1 - q) * (1 - i * 0.25);
      if (q < 1) return;
      m.removeFromParent();
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      w.ups = w.ups.filter((u) => u !== f);
    };
    w.scene.add(m);
    w.ups.push(f);
  }
}
/** a handful of drops where something has hit the water */
export function spray(w: World, p: THREE.Vector3, k = 1) {
  const n = 18,
    g = new THREE.BufferGeometry(),
    a = new Float32Array(n * 3),
    v: number[] = [];
  for (let i = 0; i < n; i++) {
    a.set([p.x, p.y, p.z], i * 3);
    const q = Math.random() * PI * 2,
      r = (0.15 + Math.random() * 0.7) * k;
    v.push(Math.sin(q) * r, (1 + Math.random() * 1.9) * (0.45 + 0.55 * k), Math.cos(q) * r);
  }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(
    g,
    new THREE.PointsMaterial({ color: '#f7fbfa', size: 0.05 + 0.03 * k, transparent: true, opacity: 0.9, depthWrite: false }),
  );
  m.frustumCulled = false;
  let t = 0;
  const f = (dt: number) => {
    t += dt;
    for (let i = 0; i < n; i++) {
      v[i * 3 + 1] -= 9.8 * dt;
      for (let c = 0; c < 3; c++) a[i * 3 + c] += v[i * 3 + c] * dt;
      if (a[i * 3 + 1] < p.y) a[i * 3 + 1] = p.y - 1;
    }
    g.attributes.position.needsUpdate = true;
    m.material.opacity = 0.9 * (1 - clamp(t / 0.8));
    if (t < 0.8) return;
    m.removeFromParent();
    g.dispose();
    m.material.dispose();
    w.ups = w.ups.filter((u) => u !== f);
  };
  w.scene.add(m);
  w.ups.push(f);
}
export function glint(s: Dir, at: At | (() => THREE.Vector3), o: { r?: number; every?: number } = {}): Off {
  const w = s.w,
    p =
      typeof at === 'function'
        ? at
        : (
            (q) => () =>
              q
          )(s.pt(at).clone()),
    m = halo('#fff1cf', 0.12, 1),
    every = o.every ?? 4;
  let t = Math.random() * every,
    ok = false;
  w.scene.add(m);
  const f = (dt: number) => {
    const q = p(),
      near = smooth(o.r ?? 6, (o.r ?? 6) * 0.55, q.distanceTo(E.player.pos));
    t += dt;
    if (t > every) {
      t = 0;
      ok = near > 0 && !w.phys.wall(E.player.focus(), q);
    }
    const k = ok ? near * Math.pow(Math.max(0, Math.sin(clamp(t / 0.7) * PI)), 3) : 0;
    m.visible = k > 0.01;
    m.position.copy(q);
    m.scale.setScalar(0.05 + 0.2 * k);
    (m.material as THREE.SpriteMaterial).opacity = k * 0.85;
  };
  w.ups.push(f);
  return () => {
    w.ups = w.ups.filter((u) => u !== f);
    m.removeFromParent();
  };
}

// ---------------------------------------------------------------- things that fly, bounce and roll
/** a small loose thing. Give it a push with `v`; `step` it every frame */
export class Loose {
  v = V();
  /** it lies still */
  still = true;
  /** times it has skipped over the water, and whether that is where it went */
  skips = 0;
  wet = false;
  private spin = V();
  private was = V();
  constructor(
    private w: World,
    readonly g: THREE.Object3D,
    /** `skip`: how good a stone it is for the water, 0.86 to 1 */
    private o: { r: number; bounce: number; roll: number; skip?: number; hit?: (what: 'ground' | 'wall' | 'water' | 'sunk', k: number) => void },
  ) {}
  push(v: THREE.Vector3) {
    this.v.copy(v);
    this.still = this.wet = false;
    this.skips = 0;
    this.spin.set(v.z, 0, -v.x).multiplyScalar(1 / Math.max(0.04, this.o.r));
  }
  step(dt: number) {
    if (this.still) return;
    const { r, bounce, roll } = this.o,
      ph = this.w.phys,
      p = this.g.position,
      v = this.v,
      n = Math.ceil((v.length() * dt) / 0.12) || 1,
      h = dt / n;
    for (let i = 0; i < n && !this.still; i++) {
      v.y -= 9.8 * h;
      this.was.copy(p);
      p.addScaledVector(v, h);
      const y = lake(this.w, p.x, p.z);
      if (y !== null && p.y - r < y && this.was.y - r >= y - 0.3 && v.y < 0) {
        const f = Math.hypot(v.x, v.z),
          steep = -v.y / f;
        if (this.o.skip && f > 4.2 && steep < 0.6 && this.skips < 10) {
          /* flat and fast: the water gives it back, a little lower every time, and the steeper it came the more it keeps */
          this.skips++;
          v.y = Math.min(1.15 - 0.12 * v.y, 2) * (1 - 0.03 * this.skips);
          v.x *= (0.93 - 0.4 * steep) * this.o.skip;
          v.z *= (0.93 - 0.4 * steep) * this.o.skip;
          p.y = y + r;
          this.o.hit?.('water', clamp(f / 12));
          rings(this.w, V(p.x, y, p.z), 0.55);
          spray(this.w, V(p.x, y, p.z), 0.45);
        } else {
          this.wet = this.still = true;
          p.y = y;
          this.o.hit?.('sunk', clamp(v.length() / 10));
          rings(this.w, V(p.x, y, p.z), 1);
          spray(this.w, V(p.x, y, p.z), clamp(this.o.r * 12, 0.5, 1));
          this.g.visible = false;
        }
        continue;
      }
      /* a wall pushes it out again: the way it was pushed is where the wall faces */
      const x0 = p.x,
        z0 = p.z,
        /* where people have to turn round, a stone flies on */
        edge = ph.bounds;
      ph.bounds = null;
      const hit = ph.resolve(p, r, r * 1.4, r * 0.5);
      ph.bounds = edge;
      if (hit) {
        const nx = p.x - x0,
          nz = p.z - z0,
          l = Math.hypot(nx, nz);
        if (l > 1e-5) {
          const a = (v.x * nx + v.z * nz) / l;
          if (a < 0) {
            v.x -= ((1 + bounce) * a * nx) / l;
            v.z -= ((1 + bounce) * a * nz) / l;
            if (a < -0.7) this.o.hit?.('wall', clamp(-a / 8));
          }
        }
      }
      const gy = ph.ground(p.x, p.z, p.y + 0.12) + r;
      if (p.y < gy) {
        p.y = gy;
        if (v.y < -1) {
          this.o.hit?.('ground', clamp(-v.y / 6));
          v.y *= -bounce;
        } else v.y = 0;
        const k = Math.exp(-roll * h * (/grass|leaves|gravel|sand/.test(this.w.surf(p.x, p.z)) ? 3.2 : 1));
        v.x *= k;
        v.z *= k;
        if (Math.hypot(v.x, v.z) < 0.12 && Math.abs(v.y) < 0.3) this.still = true;
      }
    }
    if (v.lengthSq() > 0.05) this.spin.set(v.z, 0, -v.x).multiplyScalar(1 / Math.max(0.05, r));
    const a = this.spin.length() * dt;
    if (a > 1e-4) this.g.rotateOnWorldAxis(this.spin.clone().normalize(), Math.min(a, 0.9));
  }
}
const every = (s: Dir, f: (dt: number) => void): Off => {
  const w = s.w;
  w.ups.push(f);
  return () => {
    w.ups = w.ups.filter((u) => u !== f);
  };
};

// ---------------------------------------------------------------- a can
/** a can that has been waiting for a foot. Walk into it. Grown-ups who know better pick it up */
export function can(s: Dir, at: At, o: { col?: string } = {}): Off {
  const w = s.w,
    p = s.pt(at).clone(),
    g = thing(
      w,
      p,
      (b) => {
        b.use(mat(null, { rough: 0.32, metal: 0.75 }), o.col || ['#b8463a', '#3f6a8a', '#c9a24a'][Math.floor(Math.abs(p.x * 7 + p.z)) % 3]);
        b.cyl(0, -0.052, 0, 0.033, 0.033, 0.104, 14);
        b.col('#c8ccca');
        b.cyl(0, 0.052, 0, 0.033, 0.026, 0.008, 14);
        b.cyl(0, -0.06, 0, 0.026, 0.033, 0.008, 14);
      },
      0,
    ),
    body = new Loose(w, g, {
      r: 0.034,
      bounce: 0.34,
      roll: 0.75,
      hit: (what, k) => A.sfx(what === 'sunk' ? 'plop' : 'clank', { p: g.position, v: 0.12 + 0.35 * k, r: 2.1 + Math.random() * 0.4 }),
    });
  g.rotation.set(PI / 2, 0.6, 0, 'YXZ');
  g.position.y += 0.034;
  let rest = 0,
    n = 0,
    gone: Off = () => {};
  const off = every(s, (dt) => {
    body.step(dt);
    if ((rest -= dt) > 0 || E.cine) return;
    for (const a of w.actors as Actor[]) {
      const d = Math.hypot(a.pos.x - g.position.x, a.pos.z - g.position.z),
        me = a === E.player.a,
        v = me ? Math.hypot(E.player.vel.x, E.player.vel.z) : a.speed;
      if (d > 0.42 || v < 0.6 || Math.abs(a.pos.y - g.position.y) > 0.4 || (me && NEAT[a.id])) continue;
      const y = me ? Math.atan2(E.player.vel.x, E.player.vel.z) : a.yaw,
        q = y + (Math.random() - 0.5) * 0.5,
        f = 1.4 + v * 1.15;
      body.push(V(Math.sin(q) * f, 0.7 + v * 0.32, Math.cos(q) * f));
      A.sfx('clank', { p: g.position, v: 0.45, r: 1.9 });
      rest = 0.35;
      if (me) {
        E.input.buzz(18, 0.4);
        if (++n === 3) mutter(s, KICK);
      }
      break;
    }
  });
  const id = NEAT[who()];
  if (id) gone = s.side(g.position, id[0], () => {
      A.sfx('pickup', { p: g.position, v: 0.5 });
      g.removeFromParent();
      off();
      mutter(s, { [who()]: id[1] });
    }, { r: 1.2, hands: true }); // prettier-ignore
  return () => {
    off();
    gone();
    g.removeFromParent();
  };
}
/** those who do not kick cans: what they do instead, and what they say to themselves */
const NEAT: Record<string, [string, string]> = {
  ada: ['Pick it up', 'Somebody will go over on that.'],
  ray: ['Pick it up', 'There is a bin right *there*.'],
};
const KICK: Record<string, string | string[]> = {
  june: 'That had a good ring to it.',
  toby: 'Three! It has to go all the way *home*, or it does not count.',
  dez: 'Goal. Obviously a goal.',
  wren: 'Ours were tin. They went *further*.',
  vic: 'She shoots. The crowd is one pigeon.',
  adakid: 'If it hits the hydrant, I may stay up late.',
};

// ---------------------------------------------------------------- bottles
/** how many returnable bottles are in your pockets */
export const pockets = () => (flag('bottles') as number) || 0;
/** cents that you have come by honestly */
export const purse = () => (flag('cents') as number) || 0;
export const earn = (n: number) => setFlag('cents', Math.max(0, purse() + n));
const FOUND: Record<string, string[]> = {
  june: ['Clink.', 'Two more, and Lou will think I have started *drinking*.'],
  toby: ['Ten cents!', 'Two is twenty. Three is thirty. A pie is *ninety-five*.'],
  dez: ['Ten cents. At this rate, a synthesizer by 1994.'],
  wren: ['They *pay* you for tidying up?'],
  vic: ['Breakfast.'],
  ray: ['Ten cents, lying in the road.'],
  ada: ['A dime is a dime.'],
};
/** a returnable bottle that somebody has left behind. A number is one of the places the town keeps for that (`w.obj.bottles`) */
export function bottle(s: Dir, at: At | number, o: { lie?: boolean; then?: (n: number) => void } = {}): Off {
  const w = s.w,
    q = typeof at === 'number' ? (w.obj.bottles as { p: number[]; yaw: number; lie: boolean }[])[at] : null,
    p = q ? V(q.p[0], q.p[1], q.p[2]) : s.pt(at as At).clone(),
    lie = o.lie ?? q?.lie,
    g = thing(w, p, (b) => bottles(b, 0, 0, 0, 1, Math.floor(p.x * 13 + p.z * 5)), q?.yaw ?? p.x * 3);
  if (lie) {
    g.rotation.set(PI / 2, q?.yaw ?? p.x * 3, 0, 'YXZ');
    g.position.y += 0.034;
  }
  const shine = glint(s, p.clone().setY(p.y + (lie ? 0.06 : 0.2)), { r: 7 }),
    gone = s.side(
      p.clone().setY(p.y + 0.12),
      'Pick it up',
      () => {
        shine();
        g.removeFromParent();
        const n = pockets() + 1;
        setFlag('bottles', n);
        A.sfx('bottle', { p, v: 0.6, r: 0.95 + 0.05 * (n % 4) });
        E.player.a?.do('low');
        ui.heard(n * 10 + '¢', p.clone().setY(p.y + 0.55), { hand: true });
        mutter(s, FOUND);
        o.then?.(n);
      },
      { r: 1.5, hands: true },
    );
  return () => {
    shine();
    gone();
    g.removeFromParent();
  };
}
/** where the bottles go: ten cents each */
export function bank(s: Dir, at: At = 'bottlebank'): Off {
  const p = s
    .pt(at)
    .clone()
    .setY(s.pt(at).y + 1);
  let gone: Off = () => {};
  const off = s.hook(() => {
    const it = s.w.inter.find((i) => i.id === 'bank');
    if (it) it.on = pockets() > 0;
  });
  gone = s.side(
    p,
    'Put the bottles in',
    async () => {
      const n = pockets();
      for (let i = 0; i < Math.min(n, 6); i++) {
        A.sfx('bottle', { p, v: 0.7, r: 0.9 + Math.random() * 0.25 });
        await s.wait(0.22);
      }
      setFlag('bottles', 0);
      earn(n * 10);
      A.sfx('coins', { p, v: 0.8 });
      ui.heard(n * 10 + '¢', p.clone(), { hand: true });
    },
    { id: 'bank', again: true, hands: true },
  );
  return () => {
    off();
    gone();
  };
}

// ---------------------------------------------------------------- stones
interface Mark {
  p: THREE.Vector3;
  r: number;
  f: (v: THREE.Vector3) => void;
  w: World;
}
const marks = new WeakMap<Dir, Set<Mark>>();
/** something that a stone can hit: `f` is called with the way it was going */
export function target(s: Dir, at: At, r: number, f: (v: THREE.Vector3) => void): Off {
  const S = marks.get(s) || marks.set(s, new Set()).get(s)!,
    m: Mark = { p: s.pt(at).clone(), r, f, w: s.w };
  S.add(m);
  return () => S.delete(m);
}
/** a bin lid. Heard ten meters away, by whoever is listening */
export const lid = (s: Dir, at: At): Off =>
  target(s, at, 0.42, () => {
    const p = s.pt(at);
    A.sfx('lid', { p, v: 1 });
    loud(s, p, 10);
    E.input.buzz(30, 0.6);
  });
/** a window that should have been left alone. It breaks once, ever: `flag` remembers it */
export function pane(s: Dir, at: At, o: { flag?: string; r?: number; shout?: [who: string, text: string]; then?: () => void } = {}): Off {
  const k = o.flag || 'pane';
  const off = target(s, at, o.r ?? 0.5, () => {
    if (flag(k)) return;
    off();
    setFlag(k);
    const p = s.pt(at).clone();
    A.sfx('glass', { p, v: 1 });
    loud(s, p, 18);
    s.bg(
      (async () => {
        await s.wait(1.3);
        call(s, p.clone().setY(p.y + 0.5), o.shout?.[1] || 'WHO was that?', o.shout?.[0] || '');
        await s.wait(1.6);
        mutter(s, OOPS, { always: true });
        o.then?.();
      })(),
    );
  });
  return () => off();
}
const OOPS: Record<string, string> = {
  june: 'I was aiming at the *tree*.',
  toby: 'That was the wind. It was a very *small* wind.',
  dez: 'We were never here. Statistically, nobody was.',
  wren: 'I shall have to tell them. ...Tomorrow.',
  vic: 'We interrupt this program to *leave*.',
  ray: 'Oh, for...',
  ada: 'I will leave an envelope.',
  adakid: 'Everybody saw that. *Nobody* saw that.',
};
const COUNT: Record<string, (n: number) => string> = {
  /* he can count perfectly well */
  toby: (n) => ['One!', 'Two!', 'Four!', 'Seven!', 'A *hundred!*', 'A hundred and *one!*', 'A *thousand!*', 'A thousand and *one!*', 'A *million!*', 'A million and *one!*'][n - 1], // prettier-ignore
};
const SKIPS: Record<string, [none: string, some: string, many: string]> = {
  june: ['That one went straight down.', 'It says its name every time it lands.', 'Did anybody *hear* that?'],
  toby: ['It wanted to swim.', 'I am the best in the whole fourth grade.', 'It is still *going*. It is just going *down*.'],
  dez: ['Wind.', 'Twenty degrees. It is all in the angle.', 'Write that down. Somebody write that down.'],
  wren: ['Plop.', 'You need a flat one, and a flat *mood*.', 'Da could do nine.'],
  vic: ['And that was Stone, with *Plop*.', 'Better.', 'And the crowd goes *home*.'],
  ray: ['Nobody saw that.', 'Still got it.', '...Huh.'],
  ada: ['Four seconds to the bottom.', 'It remembers being a mountain.', 'Well. Look at *you*.'],
  adakid: ['It gave up.', 'That is a new record for a Tuesday.', 'I will have to draw that.'],
};
/**
 * Flat stones at the edge of the water (or loose ones anywhere). Pick some up, look where it should go, hold R and let go.
 * Look along the water and it skips. Five small lights show the way it will take. `n`: how many you get
 */
export function stones(s: Dir, at: At, o: { n?: number; label?: string } = {}): Off {
  const p = s.pt(at).clone(),
    w = s.w,
    pile = thing(
      w,
      p,
      (b) => {
        b.use(mat('stone', { bump: 0.5 }));
        for (let i = 0; i < 7; i++) {
          const a = i * 2.4,
            r = 0.05 + 0.04 * i;
          b.col(['#9aa09c', '#7c8482', '#b0a898'][i % 3]);
          b.sphere(Math.sin(a) * r, 0.012, Math.cos(a) * r, 0.035 + 0.006 * (i % 3), 0.011, 0.028, 8, 5);
        }
      },
      0,
    ),
    shine = glint(s, p.clone().setY(p.y + 0.06));
  let drop: Off = () => {};
  const gone = s.side(
    p.clone().setY(p.y + 0.08),
    o.label || 'Pick up a few stones',
    async () => {
      E.player.a?.do('low');
      A.sfx('pickup', { p, v: 0.4, r: 0.8 });
      await s.wait(0.5);
      await new Promise<void>((res) => {
        drop = throwing(s, o.n ?? 4, () => res());
      });
    },
    { r: 1.6, again: true, hands: true },
  );
  return () => {
    drop();
    shine();
    gone();
    pile.removeFromParent();
  };
}
/** a light dot with a dark rim */
let dotMap: THREE.Texture | null = null;
function dotTex() {
  if (dotMap) return dotMap;
  const c = document.createElement('canvas'),
    g = ((c.width = c.height = 64), c.getContext('2d')!);
  g.fillStyle = 'rgba(28,20,14,.72)';
  g.beginPath();
  g.arc(32, 32, 29, 0, 7);
  g.fill();
  g.fillStyle = '#fff3d6';
  g.beginPath();
  g.arc(32, 32, 20, 0, 7);
  g.fill();
  dotMap = new THREE.CanvasTexture(c);
  dotMap.colorSpace = THREE.SRGBColorSpace;
  return dotMap;
}
/** stones in the hand, until they are gone or you want your hands back */
export function throwing(s: Dir, n: number, done: () => void): Off {
  const w = s.w,
    P = E.player,
    i = E.input,
    flying = new Set<Loose>(),
    /* with a dark rim, so that they can be seen in front of bright water and in front of a dark hedge */
    dots = Array.from({ length: 5 }, (_, k) => {
      const h = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: dotTex(),
          transparent: true,
          opacity: 0.95 - k * 0.09,
          depthTest: false,
          depthWrite: false,
          sizeAttenuation: false,
        }),
      );
      h.scale.setScalar(0.026 - k * 0.0025);
      h.renderOrder = 6;
      h.visible = false;
      w.scene.add(h);
      return h;
    }),
    from = V(),
    v = V();
  let power = 0,
    was = false,
    over = false;
  const bell = ui.hasBell;
  ui.hasBell = true;
  ui.hint([['act', `Hold and let go: throw a stone`]], 7);
  const aim = () => {
    const a = P.a!,
      f = 6.5 + 8.5 * smooth(0, 1, power),
      el = clamp(0.24 - P.cp * 0.95, 0.03, 0.95),
      y = P.cy;
    from.copy(a.pos).add(V(Math.sin(y) * 0.35 - Math.cos(y) * 0.24, a.look.h * 0.78, Math.cos(y) * 0.35 + Math.sin(y) * 0.24));
    v.set(Math.sin(y) * Math.cos(el), Math.sin(el), Math.cos(y) * Math.cos(el)).multiplyScalar(f);
  };
  const end = () => {
    if (over) return;
    over = true;
    off();
    s.offs.delete(end);
    ui.hasBell = bell;
    P.aiming = 0;
    for (const h of dots) h.removeFromParent();
    done();
  };
  s.offs.add(end);
  const off = s.hook((dt) => {
    for (const b of flying) {
      b.step(dt);
      for (const m of marks.get(s) || [])
        if (m.w === w && b.g.position.distanceTo(m.p) < m.r) {
          const u = b.v.clone();
          b.push(b.v.multiplyScalar(-0.25));
          m.f(u);
        }
      if (b.still) {
        flying.delete(b);
        if (b.wet || b.skips) told(b.skips);
      }
    }
    const a = P.a;
    if (!a || P.mode !== 'foot' || E.cine || (n <= 0 && !flying.size)) return end();
    const down = i.down.has('act') && n > 0 && !P.hidden && !P.frozen;
    P.aiming = damp(P.aiming, down ? 0.55 : 0, 9, dt);
    if (down) {
      power = Math.min(1, power + dt / 0.85);
      P.yaw += clamp(wrapA(P.cy - P.yaw), -7 * dt, 7 * dt);
      aim();
      dots.forEach((h, k) => {
        const t = 0.13 * (k + 1);
        h.visible = true;
        h.position.copy(from).addScaledVector(v, t);
        h.position.y -= 4.9 * t * t;
      });
    } else if (was) {
      dots.forEach((h) => (h.visible = false));
      aim();
      n--;
      a.do('reach');
      A.sfx('throw', { p: from, v: 0.5 });
      const g = thing(
          w,
          from,
          (b) => {
            b.use(mat('stone', { bump: 0.5 }), '#9aa09c');
            b.sphere(0, 0, 0, 0.05, 0.017, 0.042, 8, 5);
          },
          P.cy,
        ),
        b = new Loose(w, g, {
          r: 0.02,
          bounce: 0.35,
          roll: 2.2,
          /* no two stones are the same */
          skip: 0.86 + 0.14 * Math.random(),
          hit: (what, k) => {
            if (what === 'sunk') A.sfx('plop', { p: g.position, v: 0.5 + 0.3 * k });
            else if (what === 'water') {
              A.sfx('plop', { p: g.position, v: 0.3, r: 1.5 + 0.12 * b.skips });
              const c = COUNT[who()];
              if (c) count(c(b.skips), g.position);
              else if (b.skips > 1) count('' + b.skips, g.position, true);
            } else A.sfx('clunk', { p: g.position, v: 0.08 + 0.2 * k, r: 2.2 });
          },
        });
      b.push(v);
      flying.add(b);
      power = 0;
    }
    was = down;
  });
  /* each number goes up and makes room for the next one */
  let gone: Off | null = null;
  const count = (text: string, at: THREE.Vector3, hand = false) => {
    const p = at.clone().setY(at.y + 0.45),
      q = V(),
      t0 = E.t;
    gone?.();
    gone = ui.heard(text, () => q.set(p.x, p.y + 1.6 * (E.t - t0), p.z), { dur: 0.9, hand });
  };
  const told = (k: number) => {
    const l = SKIPS[who()],
      best = (flag('skips') as number) || 0;
    if (k > best) setFlag('skips', k);
    if (l) mutter(s, { [who()]: k < 1 ? l[0] : k < 4 ? l[1] : l[2] });
  };
  return end;
}

// ---------------------------------------------------------------- sitting down
const SIT: Record<string, string[]> = {
  june: ['If you sit still long enough, everything turns out to have a *sound*.'],
  toby: ['I can sit still for *nine* seconds. Eight. Seven.'],
  dez: ['So this is what people do.'],
  wren: ['Nobody minds if you just sit. I like that about them.'],
  vic: ['Dead air. It is not so bad out here.'],
  ray: ['Five minutes.'],
  ada: ['Sixty-three inches. I measured it once, for no reason at all.'],
  adakid: ['My feet nearly reach.'],
};
export interface BenchO {
  /** the way somebody looks who sits on it. Not needed for the benches of the town, whose marks stand in front of them */
  yaw?: number;
  label?: string;
  /** what there is to look at from here */
  look?: At;
  /** who comes and sits down beside you, after a while */
  guest?: { id: string; from: At; lines?: [string, string, any?][]; look?: any };
  /** something that happens after six seconds, instead of a thought */
  then?: () => Promise<void> | void;
}
/** sit down and look. The picture gets wide and quiet, after a while one thing happens, and any key gets you up again */
export function bench(s: Dir, at: At, o: BenchO = {}): Off {
  const m = s.pt(at),
    front = typeof at === 'string' && o.yaw === undefined,
    /* a mark stands in front of the bench and looks at it */
    y = o.yaw ?? (front ? s.yawOf(at) + PI : s.yawOf(at)),
    seat = front ? V(m.x - Math.sin(y) * 0.62, m.y, m.z - Math.cos(y) * 0.62) : m.clone(),
    p = seat.clone().setY(seat.y + 0.55);
  let up: Off = () => {};
  const gone = s.side(p, o.label || 'Sit down', () => new Promise<void>((res) => (up = sitDown(s, seat, y, o, res))), { r: 1.5, again: true });
  return () => {
    up();
    gone();
  };
}
const WIDE = 46;
/** somewhere the camera can stand and see somebody who sits, and what they see: the one in one third of the picture, the other in the rest of it */
function quiet(w: World, head: THREE.Vector3, y: number, look?: THREE.Vector3) {
  const f = V(Math.sin(y), 0, Math.cos(y)),
    l = V(Math.cos(y), 0, -Math.sin(y)),
    d = V(),
    asp = E.cam.aspect,
    half = Math.atan(Math.tan((WIDE * (asp < 1 ? 1.3 : 1) * PI) / 360) * asp);
  let best: { p: THREE.Vector3; look: THREE.Vector3 } | null = null,
    off = 9;
  const spots: [number, number, number][] = [
    [-3.1, 1.7, 0.75],
    [-3.1, -1.7, 0.75],
    [-2.2, 1.5, 0.6],
    [-2.2, -1.5, 0.6],
    [-0.4, 2.6, 0.25],
    [-0.4, -2.6, 0.25],
    [2.6, 1.7, 0.15],
    [2.6, -1.7, 0.15],
  ];
  for (const [i, [a, b, h]] of spots.entries()) {
    /* left or right of them, whichever sees more of what they look at; further in only when neither of the two will do */
    if (best && i % 2 === 0) break;
    const c = head.clone().addScaledVector(f, a).addScaledVector(l, b);
    c.y += h;
    d.copy(c).sub(head);
    const L = d.length();
    if (w.phys.ray(head, d.divideScalar(L), L + 0.3) < L + 0.25) continue;
    if (w.phys.ground(c.x, c.z, c.y) > c.y - 0.3) continue;
    if (a > 1) {
      best = {
        p: c,
        look: head
          .clone()
          .addScaledVector(l, b * -0.32)
          .setY(head.y - 0.12),
      };
      break;
    }
    const you = Math.atan2(head.x - c.x, head.z - c.z),
      it = look ?? d.copy(head).addScaledVector(f, 12),
      q = wrapA(Math.atan2(it.x - c.x, it.z - c.z) - you),
      far = Math.abs(Math.abs(q) - half * 0.8);
    if (far > off) continue;
    off = far;
    const yaw = you + (q < 0 ? -1 : 1) * half * 0.52,
      up = look ? clamp(Math.atan2(look.y - c.y, Math.hypot(look.x - c.x, look.z - c.z)), -0.06, 0.06) : -0.03;
    best = { p: c, look: V(c.x + Math.sin(yaw) * 8, c.y + Math.tan(up) * 8, c.z + Math.cos(yaw) * 8) };
  }
  return best;
}
function sitDown(s: Dir, seat: THREE.Vector3, y: number, o: BenchO, done: () => void): Off {
  const P = E.player,
    a = P.a!,
    w = s.w,
    back = V(seat.x + Math.sin(y) * 0.62, 0, seat.z + Math.cos(y) * 0.62),
    was = a.an.mode;
  let t = 0,
    over = false,
    happened = false,
    guest: Actor | null = null;
  back.y = w.phys.ground(back.x, back.z, seat.y + 0.4);
  P.vel.set(0, 0, 0);
  P.frozen = true;
  a.put(seat.x, seat.y, seat.z, y);
  P.yaw = y;
  a.an.mode = 'sit';
  a.an.seat = 0.47;
  A.sfx('sit', { p: seat, v: 0.35 });
  const q = quiet(w, seat.clone().setY(seat.y + 0.47 + a.look.h * 0.42), y, o.look && s.pt(o.look));
  if (q) P.rest = { ...q, fov: WIDE };
  s.help.pause(30);
  const up = () => {
    if (over) return;
    over = true;
    off();
    s.offs.delete(up);
    P.rest = null;
    if (P.a === a) {
      P.frozen = false;
      a.an.mode = was === 'sit' ? 'loco' : was;
      a.put(back.x, back.y, back.z, y);
      P.yaw = y;
      P.cy = q ? P.cy : y;
    }
    if (guest) {
      const g = guest;
      s.bg(s.wait(2.5).then(() => ((g.an.mode = 'loco'), s.walk(g, o.guest!.from, 1.1)).then(() => g.remove())));
    }
    done();
  };
  s.offs.add(up);
  const off = s.hook((dt) => {
    const i = E.input;
    t += dt;
    if (P.a !== a || E.cine || (t > 0.7 && (Math.hypot(i.mx, i.my) > 0.4 || ['use', 'act', 'crouch', 'run'].some((k) => i.hit.has(k as any)))))
      return up();
    if (t < 6 || happened) return;
    happened = true;
    if (o.then) return void s.bg(Promise.resolve(o.then()));
    if (!o.guest) return void mutter(s, SIT, { always: true });
    const G = o.guest,
      b = V(seat.x + Math.cos(y) * 0.62, seat.y, seat.z - Math.sin(y) * 0.62);
    guest = s.actor(G.id, G.from, undefined, G.look);
    const g = guest;
    s.bg(
      (async () => {
        await s.walk(g, V(b.x + Math.sin(y) * 0.6, b.y, b.z + Math.cos(y) * 0.6), 1.2);
        if (over) return;
        g.put(b.x, b.y, b.z, y);
        g.an.mode = 'sit';
        g.an.seat = 0.47;
        A.sfx('sit', { p: b, v: 0.3 });
        await s.wait(1.6);
        for (const [id, x, k] of G.lines || []) {
          if (over) return;
          await s.say(id, x, { pri: 1, ...k });
          await s.wait(0.9);
        }
      })(),
    );
  });
  return up;
}

// ---------------------------------------------------------------- a swing
const HIGH: Record<string, string> = {
  june: 'It only creaks on the way *back*.',
  toby: 'I can see our *house!*',
  dez: 'I want it noted that this is physics.',
  wren: 'We had one like this. The ropes were longer.',
  vic: 'Nobody I know had better see this.',
  ray: 'It will hold.',
  ada: 'Oh, no. No, no. ...A little higher.',
  adakid: 'If I let go *now*, I land in Canada.',
};
/**
 * A swing. `at` is the place under the bar, `yaw` the way you look, `h` how high the bar is. Hold W and it goes by itself; W on the way out and S on the
 * way back takes you higher. E jumps off, and the farther you fly the longer it takes to come up with a face for it.
 * `seat`: a swing that hangs there already (its origin at the bar); without it one is built
 */
export function swing(s: Dir, at: At, yaw = 0, o: { h?: number; seat?: THREE.Object3D; label?: string } = {}): Off {
  const w = s.w,
    H = o.h ?? 2.7,
    p = s.pt(at).clone(),
    L = H - 0.47,
    g =
      o.seat ||
      thing(
        w,
        [p.x, p.y + H, p.z],
        (b) => {
          b.use(mat(null, { rough: 0.5, metal: 0.8 }), '#8a908e');
          for (const k of [1, -1]) b.bar(k * 0.24, 0, 0, k * 0.24, -L, 0, 0.008, 4);
          b.use(mat('plank'), '#a8402c').box(0, -L - 0.02, 0, 0.56, 0.035, 0.2);
        },
        yaw,
      );
  g.rotation.order = 'YXZ';
  let a = 0.05,
    v = 0,
    rider: Actor | null = null,
    top = 0,
    creak: ReturnType<typeof A.loop> | null = null,
    res: () => void = () => {};
  const P = E.player,
    fwd = V(Math.sin(yaw), 0, Math.cos(yaw)),
    pos = V(),
    down = (jump: boolean) => {
      const q = rider;
      if (!q) return;
      rider = null;
      creak?.stop(0.4);
      creak = null;
      P.rest = null;
      if (P.a !== q) return res();
      q.an.mode = 'loco';
      q.root.rotation.set(0, yaw, 0);
      const sp = v * L * Math.cos(a),
        f = V(pos.x, p.y, pos.z);
      if (jump && (sp > 1.2 || pos.y > p.y + 0.25)) {
        /* out into the air, and down where there is room */
        const up = Math.max(0.5, v * L * Math.sin(a) + 1.4),
          fly = new Loose(w, new THREE.Object3D(), { r: 0.05, bounce: 0, roll: 40 });
        fly.g.position.copy(pos);
        fly.push(V(fwd.x * sp * 0.75, up, fwd.z * sp * 0.75));
        A.sfx('whoosh', { v: 0.25, r: 1.4 });
        const off = s.hook((dt) => {
          fly.step(dt);
          q.put(fly.g.position.x, fly.g.position.y - 0.05, fly.g.position.z, yaw);
          if (!fly.still && fly.g.position.y > w.phys.ground(fly.g.position.x, fly.g.position.z, fly.g.position.y + 0.2) + 0.07) return;
          off();
          const e = q.pos.clone();
          w.phys.resolve(e, 0.3, 1.2);
          q.put(e.x, w.phys.ground(e.x, e.z, e.y + 0.5), e.z, yaw);
          P.frozen = false;
          q.do('low');
          A.sfx('thud', { p: q.pos, v: 0.3 });
          const far = Math.hypot(e.x - p.x, e.z - p.z);
          if (far > 1.6) {
            const ft = Math.round(far * 3.28),
              best = (flag('swing') as number) || 0;
            ui.heard(ft + ' feet', q.pos.clone().setY(q.pos.y + 1.7), { hand: true });
            if (ft > best) setFlag('swing', ft);
          }
          res();
        });
        return;
      }
      f.addScaledVector(fwd, 0.55);
      w.phys.resolve(f, 0.3, 1.2);
      q.put(f.x, w.phys.ground(f.x, f.z, p.y + 0.4), f.z, yaw);
      P.frozen = false;
      res();
    };
  const off = every(s, (dt) => {
      const i = E.input,
        me = rider,
        push = me ? (i.my > 0.3 ? (v >= 0 ? 0.85 : 0) : i.my < -0.3 ? (v < 0 ? -0.85 : 0) : 0) : 0;
      /* it looks after itself: the higher it is, the less a push adds */
      v += (-(9.8 / L) * Math.sin(a) + push * (1 - smooth(0.7, 1.05, Math.abs(a))) - v * (me ? 0.1 : 0.55)) * dt;
      a = clamp(a + v * dt, -1.15, 1.15);
      g.rotation.set(-a, yaw, 0, 'YXZ');
      if (!me) return;
      pos.set(p.x + fwd.x * Math.sin(a) * L, p.y + H - Math.cos(a) * L - 0.47, p.z + fwd.z * Math.sin(a) * L);
      me.root.position.copy(pos);
      me.root.rotation.set(-a, yaw, 0, 'YXZ');
      creak?.vol(0.1 + 0.5 * clamp(Math.abs(v) / 2.4));
      creak?.rate(0.85 + 0.3 * clamp(Math.abs(a)));
      if (Math.abs(a) > top) top = Math.abs(a);
      if (top > 0.75 && !E.cine) {
        top = -9;
        mutter(s, HIGH, { always: true });
      }
      if (P.a !== me || E.cine) down(false);
    }),
    gone = s.side(
      p.clone().setY(p.y + 0.6),
      o.label || 'Swing',
      () =>
        new Promise<void>((r) => {
          res = r;
          const q = P.a!;
          rider = q;
          top = 0;
          P.frozen = true;
          P.vel.set(0, 0, 0);
          q.an.mode = 'sit';
          q.an.seat = 0.47;
          creak = A.loop('swingchain', { v: 0.1, p });
          const c = quiet(w, p.clone().setY(p.y + 1.3), yaw + PI / 2);
          if (c) P.rest = { p: c.p, look: p.clone().setY(p.y + 1.25), fov: 48 };
          ui.hint(
            [
              ['W', 'Swing'],
              ['use', 'Jump off'],
            ],
            7,
          );
          s.help.pause(60);
          let t = 0;
          const h = s.hook((dt) => {
            t += dt;
            if (!rider) return h();
            if (t > 0.6 && (E.input.hit.has('use') || E.input.hit.has('crouch'))) {
              h();
              down(E.input.hit.has('use'));
            }
          });
        }),
      { r: 1.5, again: true, hands: true },
    );
  return () => {
    down(false);
    off();
    gone();
    if (!o.seat) g.removeFromParent();
  };
}

// ---------------------------------------------------------------- somebody with a tail
/** what an animal has to be able to do to be stroked */
export interface Beast {
  pos: THREE.Vector3;
  headPos?: (o?: THREE.Vector3) => THREE.Vector3;
  /** it likes that */
  pet?: () => void;
}
const GOOD: Record<string, string[]> = {
  june: ['Hello, you. You sound *clean*.'],
  toby: ['He likes me best. He told me.'],
  dez: ['I have washed my hands *once* today. Fine. Twice.'],
  wren: ['Good evening. Do you know a cat called Bishop?'],
  vic: ['You are the best listener in this county.'],
  ray: ['Hey, fella.'],
  ada: ['You are standing on my foot. Stay there.'],
  adakid: ['I had a list of questions, but your ears are too soft.'],
};
/** how far away somebody kneels, for the hand to get there */
const NEAR = 0.5;
/** stroke it: down on one knee, close, a hand on its head or on its back, whichever is nearer. As often as you like. `h` is how high its back is */
export function pet(s: Dir, b: Beast, o: { label?: string; h?: number; snd?: string; then?: (n: number) => void } = {}): Off {
  const p = b.pos.clone(),
    id = 'pet ' + Math.round(b.pos.x * 100) + b.pos.z.toFixed(2);
  let n = 0;
  const h = o.h ?? 0.3,
    fur = V(),
    top = V(),
    /* where the hand goes */
    spot = () => {
      const u = E.player.pos;
      fur.copy(b.pos).setY(b.pos.y + h + 0.02);
      if (!b.headPos) return fur;
      b.headPos(top).y += 0.09;
      return Math.hypot(top.x - u.x, top.z - u.z) < Math.hypot(fur.x - u.x, fur.z - u.z) + 0.05 ? top : fur;
    };
  const off = s.hook(() => p.copy(b.pos).setY(b.pos.y + h + 0.15)),
    gone = s.side(
      p,
      o.label || 'Say hello',
      async () => {
        const P = E.player,
          a = P.a;
        if (!a) return;
        P.frozen = true;
        a.an.mode = 'kneel';
        const hand = spot().clone(),
          to = hand.clone(),
          from = P.pos.clone(),
          k0 = 1 - Math.min(1, NEAR / Math.max(0.01, Math.hypot(hand.x - from.x, hand.z - from.z))),
          w = E.world!;
        let t = 0;
        a.an.reach.R = hand;
        /* as close as an arm is long, and then the hand goes back and forth */
        const go = s.hook((dt) => {
          t += dt;
          const k = smooth(0, 0.35, t) * k0,
            q = spot(),
            u = P.pos;
          if (t < 0.4) {
            u.set(lerp(from.x, to.x, k), u.y, lerp(from.z, to.z, k));
            w.phys.resolve(u, 0.24, 1);
            u.y = w.phys.ground(u.x, u.z, u.y + 0.3);
          }
          P.yaw = Math.atan2(q.x - u.x, q.z - u.z);
          const m = 0.05 * Math.sin(Math.max(0, t - 0.35) * 7);
          hand.set(q.x + Math.sin(P.yaw) * m, q.y, q.z + Math.cos(P.yaw) * m);
        });
        try {
          for (let k = 0; k < 3; k++) {
            await s.wait(0.45);
            A.sfx('pat', { p, v: 0.35 });
            if (!k) b.pet?.();
          }
          if (o.snd) A.sfx(o.snd, { p, v: 0.5 });
          await s.wait(0.6);
        } finally {
          go();
          delete a.an.reach.R;
          a.an.mode = 'loco';
          P.frozen = s.modal > 0;
        }
        n++;
        if (o.then) o.then(n);
        else mutter(s, GOOD);
      },
      { r: 1.3, again: true, id, hands: true },
    );
  return () => {
    off();
    gone();
  };
}

// ---------------------------------------------------------------- ring and run
/**
 * Somebody's doorbell. Whoever stands there when the door is answered has to have a reason; whoever has run hears about it.
 * `lines`: what they say to somebody who is there (first), and to nobody (then, one after the other)
 */
export function doorbell(s: Dir, at: At, o: { who?: string; there?: string; nobody?: string[]; light?: (on: boolean) => void } = {}): Off {
  const p = s.pt(at).clone();
  if (typeof at === 'string' || (Array.isArray(at) && at.length < 3)) p.y += 1.25;
  let n = 0;
  const L = o.nobody || ['Hello? ...Hello?', 'Very funny.', 'I know your *mother*, whoever you are!'];
  return s.side(
    p,
    'Ring the bell',
    async () => {
      A.sfx('chime', { p, v: 0.8 });
      E.player.a?.do('reach');
      await s.wait(3.4);
      o.light?.(true);
      const P = E.player,
        here = P.pos.distanceTo(p) < 4.5 && !P.hidden;
      door('open', p);
      await s.wait(0.5);
      if (here) {
        call(s, p, o.there || 'Yes? ...Oh. No, thank you.', o.who || 'door');
        await s.wait(3);
      } else {
        call(s, p, L[Math.min(n++, L.length - 1)], o.who || 'door');
        await s.wait(2.6);
        if (n === 1) mutter(s, RAN);
      }
      door('shut', p);
      o.light?.(false);
      await s.wait(6);
    },
    { r: 1.4, again: true, id: 'bell ' + p.x.toFixed(1) + p.z.toFixed(1) },
  );
}
const RAN: Record<string, string> = {
  june: 'I do not know why that is still funny.',
  toby: 'She said *hello* to *nobody*.',
  dez: 'We are twelve. We are too old for this. Again?',
  wren: 'That was very bad of me. It was a lovely bell.',
  vic: 'And *that* is live radio.',
  adakid: 'Twelve years old, and wanted by the police.',
};

// ---------------------------------------------------------------- a chair at the table, and hands that give
/**
 * Sit down with people who are talking. The feet stay where they are, the eyes are free, and whatever lies within reach can be used: `s.use`, `s.side` and
 * `s.all` work from the chair (say `r: 2.2`, an arm and a lean). So a talk at a table is something you take part in, not something you are shown.
 * `look`: whom or what you see first. `h`: how high the chair is. Gives back how to get up again
 */
export function seat(s: Dir, at: At, o: { yaw?: number; look?: At | Actor; h?: number } = {}): Off {
  const P = E.player,
    a = P.a!,
    w = s.w,
    p = s.pt(at).clone(),
    y = o.yaw ?? s.yawOf(at),
    t = !o.look ? null : typeof o.look === 'object' && 'root' in o.look ? o.look.pos : s.pt(o.look as At);
  let over = false;
  P.vel.set(0, 0, 0);
  a.put(p.x, p.y, p.z, y);
  a.an.mode = 'sit';
  a.an.seat = o.h ?? 0.52;
  P.crouch = false;
  P.yaw = y;
  P.over(t ?? V(p.x + Math.sin(y) * 1.6, 0, p.z + Math.cos(y) * 1.6));
  P.cp = 0.28;
  /* a cut, a paper or a panel gives the legs back when it is over. Not here */
  const off = s.hook(() => {
    if (P.a !== a || a.an.mode !== 'sit') return up();
    if (!E.cine && !s.modal) P.frozen = P.lookOnly = true;
  });
  const up = () => {
    if (over) return;
    over = true;
    off();
    s.offs.delete(up);
    if (a.an.mode === 'sit') a.an.mode = 'loco';
    if (P.a !== a) return;
    P.frozen = P.lookOnly = false;
    /* beside the chair, behind it, or in front of it: where there is room */
    const q = V(),
      c = V(),
      head = V(p.x, p.y + 1.1, p.z);
    for (const [f, l] of [
      [0, 0.62],
      [0, -0.62],
      [-0.75, 0],
      [0.7, 0],
      [0, 0],
    ]) {
      q.set(p.x + Math.sin(y) * f + Math.cos(y) * l, p.y, p.z + Math.cos(y) * f - Math.sin(y) * l);
      c.copy(q);
      w.phys.resolve(c, 0.22, 1.2);
      if (c.distanceTo(q) < 0.05 && !w.phys.wall(head, c.clone().setY(p.y + 1.1))) break;
    }
    a.put(c.x, w.phys.ground(c.x, c.z, p.y + 0.4), c.z, y);
    P.yaw = y;
  };
  s.offs.add(up);
  return up;
}
/** what passes between two people is hidden behind the one you are: for a second the view goes round to the side of them */
async function beside(s: Dir, to: Actor) {
  const P = E.player,
    d = Math.atan2(to.pos.x - P.pos.x, to.pos.z - P.pos.z),
    from = V(P.pos.x, P.pos.y + 1.25, P.pos.z),
    room = (y: number) => s.w.phys.ray(from, V(-Math.sin(y), 0.1, -Math.cos(y)), 2.4, true),
    k = wrapA(P.cy - d) < 0 ? -1 : 1,
    y = d + 0.8 * (room(d + 0.8 * k) > 1.7 || room(d + 0.8 * k) >= room(d - 0.8 * k) ? k : -k);
  let t = 0;
  const zoom = P.zoom,
    from0 = P.pos.clone(),
    step = clamp(Math.hypot(to.pos.x - from0.x, to.pos.z - from0.z) - 1.05, 0, 0.6);
  const off = s.hook((dt) => {
    if (P.mode !== 'foot') return;
    /* a step nearer, if there is room: two arms are no longer than that */
    if (step && t < 0.4) {
      const k = (step * (smooth(0, 0.4, t + dt) - smooth(0, 0.4, t))) as number;
      P.pos.x += Math.sin(d) * k;
      P.pos.z += Math.cos(d) * k;
      s.w.phys.resolve(P.pos, 0.24, 1.2);
    }
    t += dt;
    if (!P.frozen) P.yaw = dampA(P.yaw, d, 9, dt);
    /* whoever is looking round keeps the view */
    if (E.input.lookIdle > 0.25) P.cy = dampA(P.cy, y, 4.2, dt);
    P.zoom = zoom * lerp(1, 0.7, smooth(0, 0.6, t) * smooth(1.7, 1.2, t));
  });
  try {
    await s.until(() => t > 1.7 || E.cine);
  } finally {
    off();
    P.zoom = zoom;
  }
}
/** a thing goes from one hand into the other: the two meet in the middle. It comes back when it has changed hands */
async function hands(s: Dir, a: Actor, to: Actor, what: string, keep = false) {
  const m = V(),
    y = (q: Actor) => q.pos.y + q.look.h * (q.an.mode === 'sit' ? 0.6 : 0.64),
    /* behind their back nobody takes anything */
    sees = Math.abs(wrapA(Math.atan2(a.pos.x - to.pos.x, a.pos.z - to.pos.z) - to.yaw)) < 1.9,
    meet = () => m.set((a.pos.x + to.pos.x) / 2, (y(a) + y(to)) / 2, (a.pos.z + to.pos.z) / 2);
  const off = s.hook(meet),
    end = () => {
      off();
      if (a.an.reach.R === m) delete a.an.reach.R;
      if (to.an.reach.R === m) delete to.an.reach.R;
    };
  try {
    a.an.reach.R = meet();
    await s.wait(0.35);
    if (sees) to.an.reach.R = m;
    else to.do('reach');
    await s.wait(0.45);
    a.drop('R');
    if (known(what)) to.hold(what, 'R');
    A.sfx('pickup', { p: m, v: 0.35 });
  } catch (e) {
    end();
    throw e;
  }
  s.bg(s.wait(0.3).then(end, end));
  if (!keep) s.bg(s.wait(2.4).then(() => void to.drop('R')));
}
/**
 * Hand something over: one key, and it goes out of your hand into theirs. `what` is a thing from src/actors/props.ts, in your hand already or out of a pocket.
 * `keep`: they go on holding it. `wait`: it is only a chance, this many seconds long, with no goal and no moth; the answer says whether it was taken
 */
export async function give(
  s: Dir,
  to: Actor,
  what: string,
  label: string,
  o: { goal?: string; r?: number; hold?: number; hints?: [string, ...string[]]; keep?: boolean; wait?: number } = {},
): Promise<boolean> {
  const a = E.player.a!,
    w = s.w,
    id = 'give ' + to.id,
    p = V(),
    at = () => p.set(to.pos.x, to.pos.y + to.look.h * (to.an.mode === 'sit' ? 0.55 : 0.66), to.pos.z);
  if (o.goal) s.goal(o.goal);
  if (o.hints) s.hints(...o.hints);
  const want = { k: 'use' as const, p: at, r: 1.2, id };
  let t = o.wait ?? 1e9;
  const yes = await s.p<boolean>((res) => {
    w.use(id, at(), label, () => res(true), { r: o.r ?? 1.8, must: !o.wait, hold: o.hold });
    if (!o.wait) s.want = want;
    const off = s.hook((dt) => {
      at();
      if ((t -= dt) < 0) res(false);
    });
    return () => {
      off();
      w.unuse(id);
      s.had(want);
    };
  });
  if (!yes) return false;
  if (!a.held.R && known(what)) a.hold(what, 'R');
  to.lookAt(a);
  s.bg(beside(s, to));
  await hands(s, a, to, what, o.keep);
  return true;
}

// ---------------------------------------------------------------- both hands full
export type Kind = 'pie' | 'box' | 'bag' | 'crate' | 'shoebox' | 'tray' | 'bucket';
/** a thing of this kind, to stand on a table or on the ground */
export function load(w: World, kind: Kind, p: THREE.Vector3 | number[], yaw = 0): THREE.Object3D {
  const g = known(kind) ? prop(kind) : null;
  if (g) {
    const q = Array.isArray(p) ? V(p[0], p[1], p[2]) : p,
      b = new THREE.Box3().setFromObject(g);
    g.position.set(q.x, q.y - b.min.y, q.z);
    g.rotation.y = yaw;
    w.scene.add(g);
    return g;
  }
  return thing(
    w,
    p,
    (b: Builder) => {
      if (kind === 'pie') {
        b.use(mat(null, { rough: 0.4, metal: 0.6 }), '#c8ccca').cyl(0, 0, 0, 0.13, 0.11, 0.035, 18);
        b.use(mat(null, { rough: 0.8 }), '#c88a48').cyl(0, 0.035, 0, 0.128, 0.1, 0.02, 18);
      } else
        b.use(mat('cardboard'), kind === 'crate' ? '#a88a5a' : '#b8946a').box(0, 0, 0, 0.38, kind === 'shoebox' ? 0.13 : 0.26, 0.27, { r: 0.006 });
    },
    yaw,
  );
}
export interface CarryO {
  /** where it goes, and what that is called: ['table', 'Put it down'] */
  to: At;
  label?: string;
  goal?: string;
  /** how near you have to be */
  r?: number;
  /** the place it stands afterwards. Nothing: it is gone when you have put it down */
  put?: At;
  /** it minds how you walk: three quick turns or stops, and the crust has moved */
  care?: boolean;
  /** what somebody says about that, one after the other */
  minds?: [string, string, any?][];
  hints?: [string, ...string[]];
  hold?: number;
}
/**
 * Walk somewhere with both hands full: `const { slips } = await carry(s, 'pie', { to: 'table', label: 'Put it down', goal: 'Take the pie home', care: true })`.
 * No running, no flashlight, no crouching. It can not be dropped and it can not go wrong, but it can arrive with its crust on one side: `slips` says how often
 */
export async function carry(s: Dir, kind: Kind, o: CarryO): Promise<{ slips: number; g: THREE.Object3D | null }> {
  const P = E.player,
    a = P.a!,
    was = { run: P.canRun, duck: P.canCrouch, light: P.canLight, slow: P.slow };
  let slips = 0,
    turn = 0,
    yaw = P.yaw,
    sp = 0,
    calm = 1,
    own: THREE.Object3D | null = null;
  P.canRun = P.canCrouch = P.canLight = false;
  s.full = kind;
  P.slow = was.slow * (kind === 'crate' || kind === 'box' ? 0.8 : 0.92);
  /* the job for the arms comes from src/actors/work.ts. Until it is there the thing floats in front of the chest, which is at least where it belongs */
  if ((WORK as any).carry) a.busy('carry:' + kind);
  else {
    own = load(s.w, kind, a.pos);
    own.removeFromParent();
    own.position.set(0, a.look.h * 0.56, 0.3);
    a.root.add(own);
    a.do('hold');
  }
  A.sfx('pickup', { p: a.pos, v: 0.4 });
  const off = s.hook((dt) => {
    if (!o.care || E.cine) return;
    const v = Math.hypot(P.vel.x, P.vel.z),
      d = Math.abs(wrapA(P.yaw - yaw)) / Math.max(dt, 1e-3);
    yaw = P.yaw;
    calm -= dt;
    turn = damp(turn, d * clamp(v / 2) + Math.max(0, (sp - v) / Math.max(dt, 1e-3) - 5) * 0.4, 5, dt);
    sp = v;
    if (turn > 3.4 && calm < 0) {
      calm = 1.6;
      turn = 0;
      A.sfx('crust', { p: a.pos, v: 0.6 });
      E.input.buzz(25, 0.5);
      const l = o.minds?.[Math.min(slips, o.minds.length - 1)];
      if (l && slips < o.minds!.length) s.bark(l[0], l[1], { pri: 1, ...l[2] });
      slips++;
    }
  });
  try {
    await s.use(o.to, o.label || 'Put it down', { goal: o.goal, r: o.r, hold: o.hold, hints: o.hints as any, g: 'low' });
  } finally {
    off();
    Object.assign(P, { canRun: was.run, canCrouch: was.duck, canLight: was.light, slow: was.slow });
    s.full = '';
    a.busy(null);
    own?.removeFromParent();
    if (a.an.gesture === 'hold') a.do('');
  }
  A.sfx('bagdown', { p: a.pos, v: 0.45 });
  return { slips, g: o.put ? load(s.w, kind, s.pt(o.put), P.yaw) : null };
}
/** something that stands somewhere and wants to be taken along. Give the answer to `carry` */
export async function take(
  s: Dir,
  kind: Kind,
  at: At,
  label: string,
  o: { goal?: string; r?: number; yaw?: number; hints?: [string, ...string[]] } = {},
) {
  const g = load(s.w, kind, s.pt(at), o.yaw);
  await s.use(at, label, { goal: o.goal, r: o.r, h: 0.15, hints: o.hints as any, g: 'reach' });
  g.removeFromParent();
}

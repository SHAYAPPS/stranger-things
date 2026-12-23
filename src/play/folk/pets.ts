// Where the animals of Marrow are on which day, and what they think of you. The animals themselves are in src/actors/animals.ts.
//   Herring   sleeps wherever the sun is, or the fire, and allows one stroke. Monday (Kivela's scales) and Wednesday (among Peltier's clocks) belong to the shops
//   Admiral   lies at Swede's feet, walks ten metres with you, sits down, and goes home. On Saturday he smells Toby, very thoroughly
//   gulls     on the lake sidewalk and the railing. They mind their own business until somebody runs
//   the porcupine under the back step of the Heron, after dark. He does not care who is hiding there
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Room, World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { Cat, Gulls, Hound, Porcupine, type Animal } from '../../actors/animals';
import { A, type Loop } from '../../core/audio';
import { E } from '../../core/engine';
import { FRONT } from '../../levels/shops/shell';
import { clamp, PI, V } from '../../core/util';
import { flag, setFlag } from '../state';
import type { Day } from './who';
import type { Part } from './children';
type V3 = THREE.Vector3;
export interface Pets {
  herring: Cat | null;
  admiral: Hound | null;
  porcupine: Porcupine | null;
  gulls: Gulls[];
  off(): void;
}
/** is it after dark in this level? */
export const dark = (w: World) => (w.env.amb ?? '') !== 'town' && (w.env.sun?.i ?? 0) < 2.4;
/** nobody can see a cat from the other end of the street */
const seen = (a: Animal, far: number) => (a.root.visible = Math.hypot(E.cam.position.x - a.pos.x, E.cam.position.z - a.pos.z) < far);
/** an animal that belongs to the inside of a shop: not drawn and not moved while the inside is switched off */
function within(a: Animal, room?: Room) {
  if (!room) return a;
  room.g.add(a.root);
  const move = a.update;
  a.update = (dt, driven) => {
    if (room.on || E.cine) move.call(a, dt, driven);
  };
  return a;
}
const away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** a free place on the same level, about `d` metres from `p` in this direction or near it. null: he stays */
function free(w: World, p: V3, yaw: number, d: number) {
  for (const t of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) {
    const q = V(p.x + Math.sin(yaw + t) * d, p.y, p.z + Math.cos(yaw + t) * d),
      r = q.clone();
    w.phys.resolve(r, 0.16, 0.4);
    if (r.distanceTo(q) < 0.02 && Math.abs(w.phys.ground(q.x, q.z, p.y + 0.4) - p.y) < 0.12) return q;
  }
  return null;
}

// ---------- Herring
export interface HerringO {
  yaw?: number;
  /** the shop he is in, so that he is switched off with it */
  room?: Room;
  /** he lies on something that is no place for a walk: a chair, a scale, a box */
  high?: boolean;
  day?: Day | string;
}
/** Herring asleep, at a place. He can be petted once. Anywhere: a scene may put him where it likes */
export function herring(s: Dir, at: V3 | number[], o: HerringO = {}) {
  const w = s.w,
    p = Array.isArray(at) ? V(at[0], at[1], at[2]) : at.clone(),
    cat = new Cat();
  cat.add(w);
  cat.put(p.x, p.y, p.z, o.yaw ?? 0);
  cat.ground = !o.high;
  within(cat, o.room);
  cat.be('curl', true);
  const hand = V(),
    you = E.player,
    /* whoever he knows from before, he comes to by himself. Once */
    friend = o.day === 'week' && flag('herring') && !o.high;
  let had = 0,
    ear = 1,
    t = 0,
    stood = 0,
    came = false,
    now: 'asleep' | 'petted' | 'stretch' | 'off' | 'gone' | 'here' = 'asleep',
    purr: Loop | null = null;
  const it = w.use(
    'herring',
    hand,
    'Pet Herring',
    () => {
      had++;
      setFlag('herring', (flag('herring') || 0) + 1);
      you.a?.do('low');
      now = 'petted';
      t = 0;
      cat.lookAt = null;
      if (cat.now === 'curl') cat.be('loaf');
      cat.open = 0.25;
      purr = A.loop('purr', { p: cat.pos, v: 0, ref: 1.1 });
      purr?.vol(0.5, 0.5);
    },
    { r: 1.25 },
  );
  const hush = () => {
    purr?.stop(0.4);
    purr = null;
  };
  w.disposables.push({ dispose: () => purr?.stop(0.1) });
  const off = s.hook((dt) => {
    if (s.w !== w || !cat.root.parent) return void (off(), hush(), w.unuse('herring'));
    seen(cat, 40);
    hand.set(cat.pos.x, cat.pos.y + 0.2, cat.pos.z);
    const d = you.a ? away(you.pos, cat.pos) : 99;
    it.on = !E.cine && had < (came ? 2 : 1) && (now === 'asleep' || now === 'here');
    t += dt;
    if (now === 'asleep') {
      /* one ear knows where you are */
      if (d < 2.6 && (ear -= dt * (1 + 2 * clamp(Math.hypot(you.vel.x, you.vel.z)))) < 0) {
        cat.ear();
        ear = 1.4 + 2 * Math.random();
      }
      stood = friend && !came && d < 3.4 && Math.hypot(you.vel.x, you.vel.z) < 0.1 ? stood + dt : 0;
      if (stood > 1.6) {
        came = true;
        cat.be('stretch');
        now = 'stretch';
        t = 0;
      }
    } else if (now === 'petted') {
      if (t > 1.1) cat.be('loaf').open = 0.5;
      if (t > 4.6) {
        hush();
        if (o.high) {
          /* he turns round, which is an answer */
          cat.be('sit');
          now = 'off';
        } else {
          cat.be('stretch');
          now = 'stretch';
        }
        t = 0;
      }
    } else if (now === 'stretch') {
      if (t < 1.7) return;
      now = 'off';
      t = 0;
      if (came && !had) {
        /* to your feet, and he looks up */
        const q = free(w, you.pos, Math.atan2(cat.pos.x - you.pos.x, cat.pos.z - you.pos.z), 0.55);
        if (q)
          cat.walk(q, 0.7).then(() => {
            cat.be('sit');
            cat.lookAt = you.a ? you.a.headPos(V()) : null;
            now = 'here';
            A.sfx('cat', { p: cat.pos, v: 0.35 });
          });
        return;
      }
      const q = free(w, cat.pos, Math.atan2(cat.pos.x - you.pos.x, cat.pos.z - you.pos.z), 2.2);
      if (q) cat.walk(q, 0.6, false).then(() => (t = 0));
    } else if (now === 'off') {
      if (cat.path.length) return;
      if (o.high && t < 1.2) cat.yaw += dt * 2.4;
      if (t > 2) {
        /* with his back to you */
        cat.lookAt = null;
        cat.be('loaf');
        now = 'gone';
      }
    } else if (now === 'gone' && t > 14) {
      cat.be('curl');
      if (t > 40 && d > 12 && !o.high && away(cat.pos, p) > 0.4) {
        cat.put(p.x, p.y, p.z, o.yaw ?? 0);
        cat.be('curl', true);
      }
    }
  });
  return cat;
}
/** the top of whatever stands here, if a cat would lie on it */
const top = (w: World, x: number, z: number) => {
  const g = w.phys.ground(x, z, w.phys.height(x, z) + 0.3),
    y = w.phys.ground(x, z, g + 1.5);
  return y - g > 0.25 ? y : null;
};
/** roughly where he will be */
const herringAt = (day: Day, night: boolean) =>
  night
    ? { x: -20, z: -12 }
    : { mon: { x: -47, z: -19 }, wed: { x: -26, z: -19 }, sat: { x: -5, z: -4 }, week: { x: 15, z: -19 } }[day as string] || { x: 0, z: 0 };
function herringDay(s: Dir, day: Day): Cat | null {
  const w = s.w;
  /* the shops have a cat of their own on the days he spends indoors. He is not in two places */
  if ((day === 'mon' && w.obj.hardware?.cat) || (day === 'wed' && w.obj.peltier?.cat)) return null;
  const out = (x: number, z: number, yaw: number) => herring(s, V(x, w.phys.ground(x, z, w.phys.height(x, z) + 0.3), z), { yaw, day });
  if (dark(w)) {
    /* after dark he is where it is warm */
    const f = w.marks['fire1'];
    if ((day === 'fri' || day === 'week') && f) {
      const q = free(w, V(f[0], f[1], f[2]), f[3] + 1.2, 0.95);
      if (q) return herring(s, q, { yaw: 1.1, day });
    }
    return null;
  }
  if (day === 'sat') {
    const c: V3 | undefined = w.obj.barber?.cat?.chair?.(),
      m = w.marks['barber.seat2'];
    if (c || m) return herring(s, c || V(m[0], m[1] + (m[1] < 0.4 ? 0.5 : 0), m[2]), { yaw: 0.6, room: w.obj.barber?.room, high: true, day });
    return out(-4.1, -4.75, 2.4);
  }
  if (day === 'mon') return out(-46.8, -19.5, 0.9);
  if (day === 'wed') return out(-25.6, -19.6, -0.7);
  if (day === 'week') {
    /* on top of the newspapers, because they are warm, and because somebody wanted one */
    const m = w.marks.newsbox;
    for (const [x, z] of m ? [0.62, 0.8, 1].map((k) => [m[0] + Math.sin(m[3]) * k, m[2] + Math.cos(m[3]) * k]) : []) {
      const y = top(w, x, z);
      if (y !== null) return herring(s, V(x, y, z), { yaw: 1.9, high: true, day });
    }
    return out(13.2, -19.5, 0.8);
  }
  return null;
}

// ---------- Admiral
export interface AdmiralO {
  yaw?: number;
  /** he stays where he is, asleep: next to an accordion one learns that */
  asleep?: boolean;
  /** somebody he has to smell, by id. He goes and does it the first time they come near */
  smell?: string;
}
/** Admiral, lying at a place. He walks with whoever passes, as far as he feels like. `home` can be moved */
export function admiral(s: Dir, at: V3 | number[], o: AdmiralO = {}) {
  const w = s.w,
    home = Array.isArray(at) ? V(at[0], at[1], at[2]) : at.clone(),
    dog = new Hound();
  dog.add(w);
  dog.put(home.x, home.y, home.z, o.yaw ?? 0);
  dog.be('lie', true);
  dog.up = 0;
  dog.wag = 0;
  const you = E.player,
    hand = V(),
    eyes = V();
  let now: 'home' | 'with' | 'sit' | 'back' | 'smell' | 'done' = 'home',
    t = 0,
    gone = 0,
    trips = 0,
    rub = 0,
    near = 99,
    smelled = !o.smell;
  const it = w.use(
    'admiral',
    hand,
    'Scratch Admiral',
    () => {
      you.a?.do('low');
      rub = 2.6;
      dog.up = 1;
      setFlag('admiral');
      A.sfx('sniff', { p: dog.pos, v: 0.4, r: 0.7 });
    },
    { r: 1.35 },
  );
  const lie = () => {
    dog.walk(home, 1.1).then(() => {
      dog.be('lie');
      now = 'home';
      t = 0;
      gone = 0;
    });
    now = 'back';
  };
  const off = s.hook((dt) => {
    if (s.w !== w || !dog.root.parent) return void (off(), w.unuse('admiral'));
    seen(dog, 60);
    hand.set(dog.pos.x, dog.pos.y + 0.5, dog.pos.z);
    it.on = !E.cine && rub <= 0;
    if (E.cine) return;
    t += dt;
    const v = Math.hypot(you.vel.x, you.vel.z),
      d = you.a && you.mode !== 'none' ? away(you.pos, dog.pos) : 99;
    /* a dog who is being scratched has no other plans */
    if (rub > 0) {
      rub -= dt;
      dog.wag = 1;
      if (now === 'with') {
        dog.path = [];
        dog.be('sit');
      }
      dog.lookAt = you.a ? you.a.headPos(eyes) : null;
      return;
    }
    dog.lookAt = d < 7 && you.a ? you.a.headPos(eyes) : null;
    if (now === 'home') {
      dog.up = d < 6 && !o.asleep ? 1 : d > 8 ? 0 : dog.up;
      dog.wag = d < 6 ? (o.asleep ? 0.15 : 0.6) : 0;
      const w0 = !smelled && (s.get(o.smell) as Actor | undefined);
      if (w0 && w0.root.parent && away(w0.pos, dog.pos) < 4.5 && w0.speed < 1.2) {
        smelled = true;
        now = 'smell';
        t = 0;
        const q = free(w, w0.pos, Math.atan2(dog.pos.x - w0.pos.x, dog.pos.z - w0.pos.z), 0.62) || w0.pos;
        dog.walk(q, 1.2).then(() => ((t = 0), (dog.sniff = true)));
        return;
      }
      /* you have come by, and now you are leaving again */
      if (o.asleep || trips >= 2) return;
      if (d < near) near = d;
      if (near < 3.4 && d > near + 1.4 && v > 0.6 && t > 1.5) {
        now = 'with';
        trips++;
        t = 0;
        gone = 0;
        near = 99;
      } else if (d > 9) near = 99;
    } else if (now === 'with') {
      dog.wag = 0.8;
      gone += dog.speed * dt;
      const k = d < 1.7 ? 0 : Math.min(2.4, Math.max(1, v));
      if (k) {
        /* on your left, one step behind */
        const y = you.yaw,
          q = V(you.pos.x - Math.sin(y) * 1.0 + Math.cos(y) * 0.7, you.pos.y, you.pos.z - Math.cos(y) * 1.0 - Math.sin(y) * 0.7);
        w.phys.resolve(q, 0.2, 0.6);
        dog.path = [q];
        dog.pspeed = k;
      } else dog.path = [];
      /* ten metres are what he owes you */
      if (gone > 10 || t > 14 || d > 7) {
        dog.path = [];
        dog.be('sit');
        now = 'sit';
        t = 0;
      }
    } else if (now === 'sit') {
      dog.wag = d < 4 ? 0.7 : 0.2;
      if (t > 4.5 && d > 3) lie();
      else if (t > 16) lie();
    } else if (now === 'smell') {
      const w0 = s.get(o.smell) as Actor | undefined;
      if (dog.path.length || !dog.sniff) {
        if (t > 9) lie();
        return;
      }
      dog.wag = 0.3;
      dog.yaw = Math.atan2(w0.pos.x - dog.pos.x, w0.pos.z - dog.pos.z);
      dog.lookAt = V(w0.pos.x, w0.pos.y + 0.25 + 0.3 * clamp(t / 3), w0.pos.z);
      if (t % 0.8 < dt) A.sfx('sniff', { p: dog.pos, v: 0.35, r: 0.75 });
      if (t > 3.4) {
        /* yes. That is him */
        dog.sniff = false;
        dog.be('sit');
        dog.wag = 1;
        setFlag('admiral.toby');
        w0.expr('happy');
        now = 'done';
        t = 0;
      }
    } else if (now === 'done' && t > 6) lie();
  });
  return Object.assign(dog, { home });
}

// ---------- the porcupine
/** he lives under a step. `at`: beside it */
export function porcupine(s: Dir, at: V3 | number[], yaw = 0) {
  const w = s.w,
    p = Array.isArray(at) ? V(at[0], at[1], at[2]) : at.clone(),
    q = new Porcupine(),
    you = E.player;
  q.add(w);
  q.put(p.x, p.y, p.z, yaw);
  q.eat = 1;
  let t = 5,
    k = 0;
  const off = s.hook((dt) => {
    if (s.w !== w || !q.root.parent) return off();
    if (!seen(q, 34)) return;
    const d = you.a ? away(you.pos, q.pos) : 99,
      v = Math.hypot(you.vel.x, you.vel.z);
    /* somebody who sits still behind the crates is no business of his */
    const close = !you.hidden && d < (v > 2 ? 3.4 : v > 0.3 ? 2.2 : 1.1);
    if (close && !q.up) A.sfx('claws', { p: q.pos, v: 0.3, r: 1.5 });
    q.up = close ? 1 : 0;
    if (close) {
      q.eat = 0;
      q.path = [];
      /* the end with the arguments */
      q.yaw = Math.atan2(q.pos.x - you.pos.x, q.pos.z - you.pos.z);
      t = 4;
      return;
    }
    if ((t -= dt) > 0) return;
    k++;
    if (k % 3 === 0) {
      q.eat = 0;
      const to = free(w, p, yaw + (k % 2 ? 1.2 : -1.2), 0.9);
      if (to) q.walk(to, 0.22, false);
      t = 6;
    } else if (k % 3 === 1) {
      q.walk(p, 0.22, false).then(() => (q.eat = 1));
      t = 9;
    } else t = 8;
  });
  return q;
}
/** beside the back door of the Heron */
const backStep = (w: World): [V3, number] => {
  const m = w.marks['heron.back'];
  if (m) return [V(m[0], m[1], m[2]), m[3]];
  const f = (w.obj.fronts as { id: string; x: number; W: number; D: number }[] | undefined)?.find((q) => q.id === 'heron'),
    x = (f ? f.x - (f.W / 2 - 1.5) : -37.6) + 1.05,
    z = (f ? FRONT[1] - f.D : -29.2) - 0.75;
  return [V(x, w.phys.ground(x, z, w.phys.height(x, z) + 0.3), z), 2.2];
};

// ---------- a day
/** the animals of a day in town, in parts: whatever is near can come first. Admiral needs Swede, so he comes after everybody */
export function petsOf(s: Dir, day: Day, o: { not?: string[] } = {}): { parts: Part[]; out: Pets } {
  const w = s.w,
    no = (id: string) => !!o.not?.includes(id),
    night = dark(w),
    parts: Part[] = [],
    out: Pets = {
      herring: null,
      admiral: null,
      porcupine: null,
      gulls: [],
      off() {
        for (const a of [out.herring, out.admiral, out.porcupine]) a?.remove();
        for (const g of out.gulls) g.mesh.removeFromParent();
      },
    };
  if (!no('herring')) parts.push({ ...herringAt(day, night), make: () => (out.herring = herringDay(s, day)) });
  if (!no('admiral'))
    parts.push({
      x: Infinity,
      z: 0,
      make() {
        /* wherever Swede is, on the side where nobody walks */
        const sw = s.get('swede') as Actor | undefined;
        if (!sw?.root.parent || sw.an.mode === 'sit') return;
        const c = Math.cos(sw.yaw),
          n = Math.sin(sw.yaw);
        const q = [
          [0.85, 0.1],
          [-0.85, 0.1],
          [0.7, -0.5],
          [-0.7, -0.5],
        ]
          .map(([x, z]) => V(sw.pos.x + c * x + n * z, sw.pos.y, sw.pos.z - n * x + c * z))
          .find((p) => {
            const r = p.clone();
            w.phys.resolve(r, 0.34, 0.5);
            return r.distanceTo(p) < 0.02 && Math.abs(w.phys.ground(p.x, p.z, sw.pos.y + 0.3) - sw.pos.y) < 0.05;
          });
        if (q) out.admiral = admiral(s, q, { yaw: sw.yaw + 0.5, asleep: day === 'fri' || day === 'week', smell: day === 'sat' ? 'toby' : undefined });
      },
    });
  if (night && !no('porcupine')) {
    const [p, yaw] = backStep(w);
    parts.push({ x: p.x, z: p.z, make: () => (out.porcupine = porcupine(s, p, yaw)) });
  }
  if (!night && !no('gulls')) {
    const you = {
        get pos() {
          return E.player.pos;
        },
        get speed() {
          return E.player.a || E.player.bike ? Math.hypot(E.player.vel.x, E.player.vel.z) || Math.abs(E.player.bike?.v || 0) : 0;
        },
      },
      on = (x: number, z: number, walk = 0.5) => ({ p: V(x, w.phys.ground(x, z, w.phys.height(x, z) + 0.3), z), walk }),
      rail = (x: number) => ({ p: V(x, 1.07, 49.8) });
    /* where the bakery sweeps out its crumbs */
    const crumbs = [
      [19.4, -7.7],
      [20.6, -8.3],
      [23.4, -7.9],
      [24.6, -8.4],
      [25.8, -7.8],
      [18.2, -8.4],
      [9.6, -8.1],
      [3.4, -7.8],
    ];
    parts.push({
      x: 21,
      z: -8,
      make: () =>
        out.gulls.push(
          new Gulls(
            w,
            crumbs.map(([x, z]) => on(x, z)),
            day === 'sat' ? 6 : 5,
            { over: V(21, 12, 4), seed: 5 },
          ).watch(you),
        ),
    });
    /* and the railing, which is theirs */
    parts.push({
      x: 8,
      z: 49,
      make: () =>
        out.gulls.push(
          new Gulls(
            w,
            [-20, -10.4, -5.6, 3.2, 5.4, 6.1, 18.8, 21, 27.2, 33].map(rail).concat([on(1, 46.6), on(17.6, 47.2), on(-14, 46.9), on(24, 46.8)]),
            8,
            { over: V(10, 11, 66), seed: 9 },
          ).watch(you),
        ),
    });
  }
  return { parts, out };
}
/** all of them, at once */
export function pets(s: Dir, day: Day, o: { not?: string[] } = {}): Pets {
  const { parts, out } = petsOf(s, day, o);
  for (const p of parts) p.make();
  return out;
}

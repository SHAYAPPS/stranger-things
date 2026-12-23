// Two prompts that are the wrong thing to press. docs/handbook/danger.md
//   chairs(s, list)   a chair under the lake says "Sit down". Whoever does has to get up again
//   refuse(s, o)      "Let go" stands on the screen the whole time, large and friendly. Nobody ever has to press it
// Neither can lose the scene.
import * as THREE from 'three';
import './danger.css';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import type { Act } from '../core/input';
import { ui } from '../ui/ui';
import { fmt, h } from '../ui/dom';
import { clamp, damp, dampA, lerp, PI, smooth, V } from '../core/util';
import type { Dir, Said } from '../story/director';
import type { Actor } from '../actors/actor';

// ---- the chair
export interface Chair {
  /** the floor under the seat, where somebody sits */
  p: THREE.Vector3 | number[];
  yaw: number;
  /** what it is, for the scene */
  what?: string;
}
export interface SitO {
  /** how many chairs came before this one: each is harder to leave than the last */
  n?: number;
  /** what the room says to somebody who sits, one after the other. Kind, always */
  room?: string[];
  /** a voice from home, or the sitter's own good sense. Heard after twelve seconds, and it helps */
  home?: Said;
}
/** what a room says when it has not had a visitor for a long time: a list for the first chair, the second and the third */
const ROOM = [
  ['There you are.', 'You have walked so *far*.', "Nobody's mad at you.", "It's only for a minute."],
  ['Back again. Good.', "It was warm, wasn't it?", "You don't have to hold your head up.", "We'll keep your shoes for you."],
  ['We kept it for you.', 'You only have to stop.', "That's all it is. *Stopping*.", 'Somebody else can look for the door.'],
];
/** children count when they are scared, and it gets them up */
const COUNT = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** how many presses it takes to get out of the first chair, the second and the third */
export const PRESSES = [10, 14, 18];
/** seconds until the key is there: first it is comfortable */
const WAIT = 1.7;
/** everything sounds as if it were in the next house. 0: not at all, 1: as far away as it can be */
function away(k: number) {
  const a = A as any;
  if (a.mix?.water) a.mix.water(Math.max(a.dv || 0, 0.96 * k));
  else if (a.lp) a.lp.frequency.value = Math.min(a.lp.frequency.value, 20000 * Math.pow(0.017, k));
}
const at3 = (p: THREE.Vector3 | number[]) => (Array.isArray(p) ? V(p[0], p[1], p[2]) : p.clone());
/** words in the air: the room's, or somebody's own numbers */
const air = (text: string, p: THREE.Vector3, n: number, dur?: number) => {
  const a = n * 2.4;
  ui.heard(text, V(p.x + 0.6 * Math.sin(a), p.y + 1.3 + 0.2 * Math.cos(a * 1.7), p.z + 0.6 * Math.cos(a)), { dur });
};
/**
 * Somebody sits down who should not have. In two seconds the world goes quiet, slow and dark at the edges, and the room is kind to them. The key
 * that is for everything stands large in the middle: press it again and again, or hold it. Comes back when they are on their feet.
 * Nobody is ever lost here: whoever only sits is helped after twelve seconds, and whoever does nothing at all gets up in the end
 */
export async function sitDown(s: Dir, a: Actor, c: Chair, o: SitO = {}) {
  const P = E.player,
    i = E.input,
    n = o.n ?? 0,
    need = PRESSES[Math.min(n, PRESSES.length - 1)],
    room = o.room || ROOM[n % ROOM.length],
    from = a.pos.clone(),
    p = at3(c.p),
    post = E.post.p as any,
    was = { vig: post.vig, sat: post.sat, dist: P.dist, yaw: a.yaw, want: s.want },
    kid = a.id === 'toby' || a.id === 'wren' || a.id === 'posy',
    key = h('div', { class: 'getup' });
  let deep = 0,
    k = 0,
    best = 0,
    up = 0,
    shown = '',
    said = 0,
    next = 1.6,
    beat = 1,
    told = false,
    thumb = false,
    t = 0;
  P.frozen = true;
  P.crouch = false;
  P.vel.set(0, 0, 0);
  s.modal++;
  a.path = [];
  a.lookAt(null);
  a.an.mode = 'sit';
  a.expr('neutral');
  A.sfx('chair', { p, v: 0.45 });
  const press = () => {
      if (up || t < WAIT) return;
      k += 1 / need;
      a.an.hunch = 0.4;
      A.sfx('cloth', { v: 0.35, r: 0.9 + 0.3 * k });
    },
    /* a thumb may press the large key itself, not only the button in the corner */
    down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      thumb = true;
      press();
    },
    lift = () => (thumb = false),
    /* after the ears have been set for this frame */
    late = () => away(0.94 * deep);
  key.addEventListener('pointerdown', down);
  addEventListener('pointerup', lift);
  E.late.push(late);
  ui.root.append(key);
  s.want = { k: 'mini', auto: press };
  try {
    await s.p<void>((res) =>
      s.hook((step) => {
        if (E.cine) return;
        /* the world is slow, the hand on the key is not */
        const dt = E.ff > 1 ? step : step / E.scale,
          hold = i.down.has('use') || thumb || (settings.press && k > 0);
        t += dt;
        deep = damp(deep, up ? 0 : clamp(1.08 - 0.7 * k), up ? 4.5 : 1.6, dt);
        E.scale = lerp(1, 0.55, deep);
        post.vig = lerp(was.vig, 1.5, deep);
        post.sat = lerp(was.sat, 0.3, deep);
        const seat = up ? 1 - smooth(0, 0.45, up) : smooth(0, 0.4, t);
        a.pos.lerpVectors(from, p, seat);
        a.face(c.yaw);
        P.cy = dampA(P.cy, c.yaw + PI * 0.84, up ? 0 : 1.5, dt);
        P.cp = damp(P.cp, 0.12, 1.5, dt);
        P.dist = damp(P.dist, up ? was.dist : 1.5, 1.7, dt);
        a.an.hunch = damp(a.an.hunch || 0, up ? 0 : 0.14 * deep, 5, dt);
        if (up) {
          up += dt;
          if (up > 0.7) res();
          return;
        }
        if ((beat -= dt) < 0) {
          beat = lerp(0.8, 1.9, deep);
          A.sfx('heart', { v: 0.25 + 0.3 * deep, r: lerp(1, 0.8, deep) });
        }
        if (i.hit.has('use')) press();
        k += (hold ? 1.9 / need : -0.06) * dt;
        if (t > 12) {
          k += (t < 13 ? 0.2 : 0.05) * dt;
          if (!told) {
            told = true;
            const [who, text, q] = o.home || [a.id, '*Up*. Get up.', { whisper: true }];
            s.bark(who, text, { pri: 2, ...q });
          }
        }
        if (t > 40) k += 0.1 * dt;
        k = clamp(k);
        if ((next -= dt) < 0 && k < 0.8) {
          next = 3.4;
          air(room[said % room.length], p, ++said);
        }
        if (kid && Math.ceil(k * 10) > best) {
          best = Math.ceil(k * 10);
          air(COUNT[best - 1] + (best === 10 ? '.' : '...'), V(p.x, p.y + 0.2, p.z), best + 9, 0.8);
        }
        const face = t < WAIT ? '' : ui.keycap('use') + `<span>${fmt('Get up')}</span>`;
        if (face !== shown) key.innerHTML = shown = face;
        key.classList.toggle('v', t > WAIT);
        key.style.setProperty('--k', k.toFixed(3));
        if (k >= 1) {
          up = 0.001;
          key.classList.remove('v');
          a.an.mode = 'loco';
          a.expr('scared');
          A.sfx('breath', { v: 0.8 });
          A.sfx('chair', { p, v: 0.7 });
          E.shake = 0.25;
        }
      }),
    );
    a.put(from.x, from.y, from.z, a.yaw);
  } finally {
    E.late = E.late.filter((f) => f !== late);
    E.scale = 1;
    removeEventListener('pointerup', lift);
    key.remove();
    post.vig = was.vig;
    post.sat = was.sat;
    a.an.hunch = 0;
    if (a.an.mode === 'sit') a.an.mode = 'loco';
    s.modal--;
    P.dist = was.dist;
    P.frozen = s.modal > 0;
    s.want = was.want;
  }
  return t;
}
export interface ChairsO extends Omit<SitO, 'n'> {
  /** what each chair in turn has to say for itself, instead of `room` */
  rooms?: string[][];
  /** when somebody has got up again. n: how many times it has happened */
  after?: (n: number, c: Chair) => void;
}
/**
 * Every one of these chairs says "Sit down", and nothing else does. The house in `oldtown` has the ones that want you: `w.obj.chairs`.
 * They keep quiet while something is after you. Gives back how often somebody has sat, and `off()`
 */
export function chairs(s: Dir, list: Chair[], o: ChairsO = {}) {
  const st = { n: 0, off: () => {} },
    P = E.player,
    all = list.map((c, k) => {
      const p = at3(c.p);
      return s.w.use('chair' + k, p.setY(p.y + 0.8), 'Sit down', () => void s.bg(go(c)), { r: 1.2 });
    });
  let busy = false,
    /* the key is still being hammered when they are on their feet: a few steps first */
    last: THREE.Vector3 | null = null;
  const go = async (c: Chair) => {
    const a = P.a;
    if (!a || busy || s.failT) return;
    busy = true;
    await sitDown(s, a, c, { ...o, n: st.n, room: o.rooms?.[st.n % o.rooms.length] || o.room });
    busy = false;
    last = a.pos.clone();
    o.after?.(++st.n, c);
  };
  const off = s.hook(() => {
    if (last && P.pos.distanceTo(last) > 1.2) last = null;
    for (const q of all) q.on = !busy && !last && !s.stealth;
  });
  st.off = () => {
    off();
    list.forEach((_, k) => s.w.unuse('chair' + k));
  };
  return st;
}

// ---- "Let go"
export interface RefuseO {
  /** what it says. Each time it comes back it has thought of something else */
  words?: string[];
  /** seconds until it is back after somebody has pressed it (9) */
  every?: number;
  /** the key: the one for everything, unless that one is needed for something better */
  act?: Act;
  /** the rope runs out: how much of it, 0 to 1. It is caught again by itself, and how it comes back is up to the scene */
  slip?: (k: number) => void;
  /** what they say when they have caught it, in turn */
  no?: Said[];
  /** pressed for the nth time */
  on?: (n: number) => void;
}
/**
 * A prompt that has to be refused: it stands there for as long as something goes on, large and friendly, on the key that is for everything.
 * Whoever presses it loses a little and has it again a second later. It never loses the scene, and it is never the way on.
 * Gives back how often it has been pressed, and `off()`
 */
export function refuse(s: Dir, o: RefuseO = {}) {
  const words = o.words || ['Let go', 'Let go, honey', 'You can rest now', "It's only a rope", 'Nobody would mind'],
    no: Said[] = o.no || [
      ['ray', 'No.'],
      ['ray', '*No*.'],
      ['ray', 'Not this time.', { sad: true }],
    ],
    act = o.act || 'use',
    st = { n: 0, off: () => {} },
    own = h('div', { class: 'letgo' }),
    /* the glass has a place for a second key that stays there, from `interface` on */
    stay = (ui as any).stay as ((t: string | null, a?: Act) => void) | undefined;
  if (!stay) ui.root.append(own);
  let rest = 0,
    run = -1,
    face = '';
  const draw = (t: string | null) => {
    if (stay) return stay.call(ui, t, act);
    const f = t === null ? '' : ui.keycap(act) + `<span>${fmt(t)}</span>`;
    if (f && f !== face) own.innerHTML = face = f;
    own.classList.toggle('v', !!f);
  };
  const off = s.hook((dt) => {
    if (E.cine || s.failT) return draw(null);
    if (run >= 0) {
      /* the hand is open: it runs out fast, and he has it again */
      run += dt;
      o.slip?.(Math.sin((clamp(run / 0.7) * PI) / 2));
      if (run > 0.95) {
        run = -1;
        rest = o.every ?? 9;
        A.sfx('strain', { v: 0.9 });
        E.shake = 0.35;
        const w = no[(st.n - 1) % no.length];
        s.bark(w[0], w[1], { pri: 2, ...w[2] });
      }
      return;
    }
    if ((rest -= dt) > 0) return draw(null);
    draw(words[st.n % words.length]);
    if (E.input.hit.has(act) && !s.fast) {
      st.n++;
      run = 0;
      draw(null);
      A.sfx('rope', { v: 1 });
      o.on?.(st.n);
    }
  });
  st.off = () => {
    off();
    draw(null);
    own.remove();
  };
  return st;
}

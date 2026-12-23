// Other people's games. Somebody gets up, takes a ball, says goodbye to it, and sits down again knowing exactly whose fault it was.
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { clamp, lerp, PI, rng, smooth, V } from '../../core/util';
import { Arm, Z0 } from './arm';
import type { Alley } from './bowl';
import { LX, PX } from './oil';
/** the seat somebody sits on, or stands in front of: 1 to 24 */
export function seatOf(s: Dir, a: Actor) {
  let best = 1,
    d = 1e9;
  for (let n = 1; n <= 24; n++) {
    const q = s.w.at('seat' + n),
      e = Math.hypot(q.x - a.pos.x, q.z - a.pos.z) + Math.abs(q.y - a.pos.y);
    if (e < d) ((d = e), (best = n));
  }
  return best;
}
const slide = async (s: Dir, a: Actor, from: string, to: string, secs: number, half: () => void) => {
  const A = s.w.at(from),
    B = s.w.at(to),
    q = V();
  let done = false;
  const put = (k: number) => {
    q.lerpVectors(A, B, smooth(0, 1, k));
    a.put(q.x, q.y, q.z, a.yaw);
    if (!done && k > 0.3) {
      done = true;
      half();
    }
  };
  a.speed = 0;
  if (s.fast || s.skipping) return put(1);
  await run(s, secs, put);
};
/** get up from a seat: on one's feet in front of it, facing the wall. Everybody who gets up during the speech does it with this */
export async function rise(s: Dir, a: Actor, secs = 1.1) {
  const n = seatOf(s, a);
  a.face(s.yawOf('seat' + n));
  a.an.mode = 'loco';
  await slide(s, a, 'seat' + n, 'stand' + n, secs, () => {});
}
/** and down again */
export async function sits(s: Dir, a: Actor, secs = 0.9) {
  const n = seatOf(s, a);
  a.face(s.yawOf('seat' + n));
  await slide(s, a, 'stand' + n, 'seat' + n, secs, () => (a.an.mode = 'sit'));
}
export interface Throw {
  /** where on the lane it leaves the hand (metres right of the middle), which way (radians, right is more), how hard (0..1) */
  x?: number;
  aim?: number;
  k?: number;
}
/** stand up and roll one ball. `a` has to be somewhere near the lanes; they walk to the rack by themselves. Resolves with what fell */
export async function rolls(s: Dir, L: Alley, a: Actor, o: Throw = {}): Promise<number> {
  const x0 = LX[L.l],
    at = x0 + (o.x ?? 0.1) - 0.2;
  if (a.an.mode === 'sit') await rise(s, a);
  await s.until(() => L.phase === 'ready');
  /* past the rack, where it is waiting */
  await s.walk(a, V(PX[L.l >> 1] + (x0 > PX[L.l >> 1] ? 0.5 : -0.5), 0, 1.35), 1.25);
  const arm = new Arm(a, L),
    from = L.at.clone();
  if (s.fast) {
    L.roll(o.x ?? 0.1, o.aim ?? 0, o.k ?? 0.7);
    L.hurry();
    return L.hit;
  }
  await run(s, 0.6, (k) => arm.lift(from, k));
  const hold = s.hook((dt) => arm.carry(dt));
  try {
    await s.walk(a, V(at, 0, Z0), 1.1);
    a.face(PI);
    await s.wait(0.75);
  } finally {
    hold();
  }
  await run(s, 0.72, (k) => arm.swing(smooth(0, 1, k), smooth(0, 0.42, k)));
  await run(s, 0.44, (k) => {
    if (k < 0.86) a.speed = lerp(1.9, 3.1, k);
    a.an.crouch = clamp(k * 1.6);
    arm.swing(1 - 1.16 * smooth(0, 1, k));
  });
  const b = L.b.p.clone();
  L.roll(b.x - x0, o.aim ?? 0, o.k ?? 0.7, 0, b);
  await run(s, 1.2, (_, t) => {
    arm.after(t);
    a.an.crouch = clamp(1.4 - t * 1.6);
  });
  a.an.reach = {};
  a.an.crouch = 0;
  await s.until(() => L.phase === 'down');
  return L.hit;
}
const run = (s: Dir, secs: number, f: (k: number, t: number) => void) =>
  s.p<void>((res) => {
    let t = 0;
    return s.hook((dt) => {
      t += dt;
      f(clamp(t / secs), t);
      if (t >= secs) res();
    });
  });
/**
 * A game going on in the background, for people from the front row (seats 1 to 12: nobody finds a way out of the second one while others sit): they take turns, look at what they have done, and go back to their seats.
 * Gives back a function that ends it. Whoever is on their feet at that moment sits down first
 */
export function game(s: Dir, L: Alley, who: { a: Actor; seat: string }[], o: { seed?: number; pause?: number } = {}) {
  const r = rng(o.seed ?? 5);
  let on = true;
  s.bg(
    (async () => {
      await s.wait(r.r(0.5, 4));
      for (let i = 0; on; i++) {
        const { a, seat } = who[i % who.length],
          back = seat.replace('seat', 'stand');
        for (let ball = 0; ball < 2 && on; ball++) {
          const hit = await rolls(s, L, a, { x: r.r(0.02, 0.18), aim: r.r(-0.012, 0.016), k: r.r(0.4, 0.95) }),
            all = L.up === 0;
          if (!on) break;
          a.do(all ? 'cross' : hit > 6 ? 'nod' : hit < 3 ? 'shrug' : 'hips');
          a.expr(all ? 'happy' : hit < 3 ? 'sad' : 'neutral');
          await s.wait(1);
          L.clear(all || ball === 1);
          if (all) break;
        }
        await s.walk(a, back, 1.2);
        await sits(s, a);
        a.expr('neutral');
        await s.wait((o.pause ?? 2.5) * r.r(0.5, 1.6));
      }
    })(),
  );
  return () => {
    on = false;
  };
}

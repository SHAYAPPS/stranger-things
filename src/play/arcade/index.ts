// The cabinets in the Quarter Moon that really play. Each game is a `Mini` in its own file and gives back the score.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { V } from '../../core/util';
import { attractOf } from './attract';
import { start } from './champions';
import { sign } from './front';
import type { Cart } from './game';
import { COPPERCAGE } from './games/coppercage';
import { LOONLAKE } from './games/loonlake';
import { MOTHRUN } from './games/mothrun';
import { MUSKIEPATROL } from './games/muskiepatrol';
import { NIGHTMAIL } from './games/nightmail';
import { RUSTBELT } from './games/rustbelt';
import { SAWMILL } from './games/sawmill';
import { Deep, STARPIKE, type Below } from './games/starpike';
import { Machine, type Visit } from './machine';
import { copyDown } from './pages';
import { leaning } from './toby';
import { flag, setFlag } from '../state';
export { Machine } from './machine';
export interface Coin extends Visit {
  /** Star Pike: who is down there. Without it: whoever is down there at this point of the story */
  below?: Below;
}
export interface Cabinet {
  /** as it says on the marquee */
  name: string;
  /** a fresh game, waiting for the first press */
  start: (o?: Coin) => Mini<number>;
  /** the table it comes with: [initials, points], highest first */
  table: [string, number][];
}
export const CABINETS: Record<string, Cabinet> = {};
export const cabinet = (id: string, c: Cabinet) => (CABINETS[id] = c);
export const CARTS: Record<string, Cart> = {};
/* the last two run and show themselves off, but nobody can play them at the moment */
for (const c of [MOTHRUN, LOONLAKE, NIGHTMAIL, SAWMILL, RUSTBELT, MUSKIEPATROL, COPPERCAGE]) {
  CARTS[c.id] = c;
  cabinet(c.id, { name: c.name, start: (o) => new Machine(c, o), table: start(c.id) });
}
CARTS.starpike = STARPIKE;
cabinet('starpike', {
  name: STARPIKE.name,
  /* it has nothing in it that could be played. `starpike` remembers whether it has done what it does once in a season */
  start: (o = {}) => new Machine(STARPIKE, o, (h) => new Deep(h, o.below ?? 'wren', !flag('starpike'), () => setFlag('starpike', o.below ?? 'wren'))),
  table: [],
});
/** Toby is under the lake from Monday night until Saturday at dawn, Wren before and after that. When it is all over there is nobody left down there */
function below(s: Dir): Below {
  const ep = +(s.label ?? '').split('.')[0] || 1;
  if (s.id === 'lantern-night-again') return 'nobody';
  return ep > 1 && ep < 7 ? 'toby' : 'wren';
}
/** what whoever stands there has to say about Star Pike */
function about(s: Dir, what: Below | 'ate' | 'quarter' | 'stick'): [string, string][] {
  const me = E.player.a?.id ?? 'june',
    here = (id: string) => me !== id && !!s.get(id)?.root.visible;
  if (what === 'quarter')
    return here('toby') || me === 'toby'
      ? [
          [me, "That's Deputy Gil's quarter. That means he's next."],
          ['toby', "He's *always* next."],
        ]
      : [[me, "That's Deputy Gil's quarter. That means he's next."]];
  if (what === 'stick')
    return here('toby') || me === 'toby'
      ? [
          [me, 'The stick came off.'],
          ['toby', "Curtis has it in a drawer. He says it's evidence."],
        ]
      : [[me, 'The stick came off. Curtis has it in a drawer.']];
  if (what === 'ate')
    return here('toby')
      ? [['toby', "It ate it. It didn't even *chew.*"]]
      : me === 'toby'
        ? [['toby', "It's still hungry."]]
        : me === 'moose'
          ? []
          : [[me, 'It ate it.']];
  if (me === 'toby')
    return what === 'wren'
      ? [
          ['toby', "That's Wren's mitten."],
          ['toby', "She gave it back. There's nothing to buy down there."],
        ]
      : [['toby', "There's nobody there. *Good.*"]];
  if (what === 'nobody')
    return here('toby')
      ? [
          [me, "There's nobody there."],
          ['toby', '*Good.*'],
        ]
      : [[me, "There's nobody there. Good."]];
  if (what === 'toby')
    return here('dez')
      ? [
          [me, "That's his sleeve."],
          ['dez', 'He never catches *anything.*'],
          [me, 'He caught that.'],
          ['dez', '...That makes two he owes me.'],
        ]
      : [[me, "That's Toby's sleeve. That was *Toby.*"]];
  return here('toby')
    ? [
        ['toby', "It gave it back. Why's it *wet?*"],
        [me, "Don't lick it."],
      ]
    : [[me, "It gave it back. It's *wet.*"]];
}
/** the picture on the glass of a machine that nobody stands at (see attract.ts) */
export const attract = (id: string) => attractOf(CARTS[id]);
/** the lit sign of a machine: paints any canvas, about five times as wide as it is high */
export { sign };
/** the glass of a cabinet in the room: its middle, and the way it looks */
interface Glass {
  p: THREE.Vector3;
  n: THREE.Vector3;
}
/** other things a cabinet has been called on its sign */
const ALSO: Record<string, string> = { loonlake: 'loonlake', nightmail: 'nightmail', loondive: 'loonlake', ruralroute: 'nightmail' };
const plain = (n: string) => n.toLowerCase().replace(/[^a-z]/g, '');
/** where the machine stands in this level, if it does */
function find(s: Dir, id: string): { stand: THREE.Vector3; glass: Glass } | null {
  const w = s.w,
    cabs: any[] = w?.obj?.arc?.cabs ?? [],
    i = cabs.findIndex((c) => c.id === id || (ALSO[plain(c.n ?? '')] ?? plain(c.n ?? '')) === id),
    c = cabs[i];
  if (!c) return null;
  const m = 'arcade.cab' + (i + 1),
    stand = w.marks[m] ? w.at(m) : new THREE.Vector3(c.p.x, w.phys.ground(c.p.x, c.p.z, c.p.y + 0.3), c.p.z);
  if (c.glass) return { stand, glass: c.glass };
  /* nobody has said where the glass is: right in front of whoever stands there, at the height of a child's eyes */
  const yaw = w.marks[m]?.[3] ?? (w.marks.arcmid && c.p.x < w.at('arcmid').x ? -Math.PI / 2 : Math.PI / 2),
    n = V(-Math.sin(yaw), 0.2, -Math.cos(yaw)).normalize();
  return { stand, glass: { p: V(stand.x + Math.sin(yaw) * 0.7, stand.y + 1.49, stand.z + Math.cos(yaw) * 0.7), n } };
}
/**
 * Play one, then enter initials if it was good enough. Resolves with the points (the best game of this visit).
 * If the machine stands in this level, the player walks up to it and the camera goes to the glass; otherwise it just appears.
 */
export async function insertCoin(s: Dir, id: string, o: Coin = {}): Promise<number> {
  const c = CABINETS[id];
  if (!c) throw new Error('no cabinet ' + id);
  const pike = id === 'starpike',
    was = flag('starpike'),
    elbow = o.short && !pike && E.player.a?.id !== 'toby' ? leaning(s, id) : null,
    q: Coin = { ...o, below: o.below ?? below(s) };
  let saw = false;
  q.on = (n, k, m) => {
    saw ||= m.works.saw;
    elbow?.on?.(n, k, m);
    o.on?.(n, k, m);
  };
  const shut = CARTS[id]?.shut;
  if (shut) s.bg(s.lines(...about(s, shut)));
  let n = 0;
  try {
    n = await stand(s, id, c, q);
  } finally {
    elbow?.stop();
  }
  if (pike) {
    /* said while you walk on: it holds nobody up */
    const now = flag('starpike') !== was ? (q.below as Below) : 'ate',
      l = now === 'ate' && flag('starpike.ate') ? [] : about(s, now);
    if (now === 'ate') setFlag('starpike.ate');
    s.bg(s.lines(...l));
  } else if (saw) await copyDown(s, id);
  return n;
}
async function stand(s: Dir, id: string, c: Cabinet, o: Coin): Promise<number> {
  const at = s.fast || s.skipping ? null : find(s, id),
    P = E.player,
    a = P.mode === 'foot' ? P.a : null;
  if (!at) return s.mini(c.start(o));
  const { p, n } = at.glass,
    eye = p.clone().addScaledVector(n, 0.72),
    from = E.cam.position.clone(),
    look = from.clone().addScaledVector(E.cam.getWorldDirection(V()), 2.4),
    fov = E.cam.fov;
  await s.cut(
    async () => {
      const go = a ? s.walk(a, at.stand, 1.7) : null;
      if (go) await Promise.race([go, s.wait(2.6)]);
      if (a) a.finish();
      const now = a ? E.cam.position.clone() : from;
      await s.shot({ from: now, to: eye, look, lookTo: p, fov, fovTo: 52, dur: 0.8, hand: 0.2, dof: 0.2 });
    },
    { bars: false, skip: false },
  );
  /* the camera stays at the glass while it is played. This is no cut: people can go on talking */
  E.cine = true;
  s.bg(E.move({ from: eye, look: p, fov: 52, dur: 1e6, hand: 0.15, dof: 0.6, range: 0.8 }));
  try {
    return await s.mini(c.start(o));
  } finally {
    if (!s.cine) {
      E.cine = false;
      E.shot = null;
      P.cy = Math.atan2(-n.x, -n.z);
      P.curD = 0.8;
    }
  }
}

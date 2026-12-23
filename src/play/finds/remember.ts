// Everybody in town remembers one of the thirty-six, and says so once, to whoever brings the thing that person left. The words are in `thirtysix.ts`
// (`recall`). Nobody has to ask for it: whoever carries the thing holds it out by himself the next time he talks to the right person.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { VOICE } from '../../actors/cast';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import type { Talk } from '../talk';
import { TOWN, type Ctx } from '../folk/who';
import { flag, has, setFlag } from '../state';
import { FINDS, gain, object } from './finds';
import { calm, everywhere, hidden, soon } from './hide';
import { lost, thirtySix, type Lost } from './thirtysix';

/** has this been told? 'recall.1955' is the flag, whoever sets it */
export const recalled = (l: Lost) => !!flag('recall.' + l.year);
/** something small in somebody's hand, held out so that the other one can see it. Gives back how to put it away */
export function inHand(a: Actor, id: string, hand: 'L' | 'R' = 'R') {
  const f = FINDS.get(id);
  if (!f) return () => {};
  const g = new THREE.Group(),
    o = object(f),
    b = new THREE.Box3().setFromObject(o),
    z = b.getSize(new THREE.Vector3()),
    /* a folding rule sticks out at both ends, a stamp would not be seen at all */
    k = THREE.MathUtils.clamp(0.13 / Math.max(z.x, z.y, z.z), 0.45, 2.2);
  o.position.copy(b.getCenter(new THREE.Vector3())).multiplyScalar(-k);
  o.scale.setScalar(k);
  g.add(o);
  a.drop(hand);
  const H = a.look.h;
  g.position.set(0, -0.055 * H, 0.012 * H + 0.03);
  g.rotation.set(1.15, 0, 0);
  a.B.bones[hand === 'R' ? 'haR' : 'haL'].add(g);
  a.held[hand] = g;
  a.do('offer');
  return () => a.held[hand] === g && a.drop(hand);
}
/** say something, however long it has to wait for its turn: none of this may be lost because somebody else is speaking */
export async function surely(s: Dir, id: string, text: string, o: Parameters<Dir['say']>[2] = {}) {
  for (let said = false; !said;) await s.say(id, text, { pri: 1, ...o, start: () => (said = true) } as any);
}
/** the talk itself: the thing, the face, a line or two, the face once more */
function telling(c: Ctx, l: Lost): Talk {
  const f = async () => {
    const { s, a } = c,
      m = E.player.a!,
      away = inHand(m, l.id);
    s.close(a, { ang: 0.4, d: 1.1, dur: 12, push: 0.16 });
    a.lookAt(m);
    await s.wait(1.5);
    let last: Actor | null = a;
    for (const [i, [who, text]] of l.recall.entries()) {
      /* the family can answer for each other; whoever else is not here leaves his line out */
      const x = who === 'windrow' ? a : who === a.id ? a : (s.get(who) as Actor | undefined),
        w = x?.root.visible ? x : who === 'june' && ['toby', 'ray'].includes(m.id) ? m : null;
      if (!w) continue;
      if (w !== last) s.close(w, { ang: w === m ? -0.4 : 0.4, d: 1.05, dur: 12, push: 0.1 });
      last = w;
      await surely(s, w.id, text, { to: w === m ? a : m, after: i < l.recall.length - 1 ? 0.7 : 0.3 });
    }
    if (last !== a) s.close(a, { ang: 0.4, d: 1.05, dur: 6, push: 0.1 });
    await s.wait(1);
    away();
    setFlag('recall.' + l.year);
  };
  /* functions look alike from outside, and the talking system has to tell them apart */
  f.toString = () => 'talk recall.' + l.year;
  return f;
}
/** these three have a longer story about it, in their own files */
const OWN = import.meta.glob('../folk/{koski,aalto,gil}.ts'),
  own = (id: string) => Object.keys(OWN).some((k) => k.endsWith('/' + id + '.ts'));
/** who in town is asked: everybody but the family, the dog and the two who are on the telephone */
export const askers = thirtySix.filter((l) => l.recall.length && !['wren', 'ray', 'year'].includes(l.who));
let done = false;
/* only once everybody has a file, and that is certain when the first level opens */
everywhere(() => {
  if (done) return;
  done = true;
  for (const l of askers) {
    const n = TOWN[l.who];
    if (!n || own(l.who)) continue;
    const was = n.talk;
    n.talk = (c) => {
      const q = was?.(c) ?? null;
      if (!has(l.id) || recalled(l) || ['wren', 'vic', 'moose'].includes(c.me)) return q;
      return { ...q, talks: [...(q?.talks || []), telling(c, l)] };
    };
  }
});
// ---------- Ray had Miss Wojcik for two days, and is nobody's neighbor: he is asked at home, or wherever the family stands together
hidden(['normal-amount-of-nice', 'hour-nobody-counts', 'by-the-door', 'lantern-night-again'], (s) => {
  const l = lost(1957)!;
  if (!has(l.id) || recalled(l)) return;
  const w = s.w,
    ID = 'recall ray';
  let on = false;
  s.hook(() => {
    if (s.w !== w) return;
    const ray = s.get('ray') as Actor | undefined,
      m = E.player.a,
      want = !!ray?.root.visible && !!m && m !== ray && calm(s) && !recalled(l) && !s.want?.id?.includes('ray');
    if (want === on) return;
    on = want;
    if (!on) return w.unuse(ID);
    w.use(
      ID,
      ray!.pos,
      'Show him the slip',
      () => {
        w.unuse(ID);
        s.bg(s.cut(async () => void (await (telling({ s, day: 'sat', me: m!.id, a: ray! }, l) as () => Promise<void>)()), { bars: false }));
      },
      { r: 1.7 },
    );
  });
});
// ---------- the badge at the bottom of the paper bag. The list is on top, and one sees that first
everywhere((s) => {
  if (has('keep-1984') || !['have-you-seen-him', 'twenty-two-cents', 'normal-amount-of-nice', 'lantern-night-again', 'three-bearings'].includes(s.id))
    return;
  const f = FINDS.get('keep-1984')!;
  soon(
    s,
    () => {
      if (has(f.id)) return;
      s.bg(
        (async () => {
          s.bark(E.player.a!.id, "There's something else. At the bottom.", { whisper: true });
          await s.wait(2.2);
          await gain(s, f.id);
        })(),
      );
    },
    { still: 2.5, when: () => has('dunn-list') && ['june', 'toby'].includes(E.player.a!.id) },
  );
});
/** what everybody is called who has something to say about one of the thirty-six: for the handbook and the sandbox */
export const nameOf = (id: string) => TOWN[id]?.name || VOICE[id]?.n || id;

// Talking to people: a conversation that frames itself, somebody you can walk up to, and small choices.
import type { Dir } from '../story/director';
import { Actor } from '../actors/actor';
import { VOICE } from '../actors/cast';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V } from '../core/util';
import { meet } from './state';
type SayO = Parameters<Dir['say']>[2];
/** who, what, how. 'me' is whoever the player is right now */
export type Line = [who: string, text: string, how?: SayO];
export type Talk = Line[] | (() => Promise<void>);
const me = () => E.player.a!;
const who = (id: string) => (id === 'me' ? me().id : id);
/** a sensible shot for whoever is speaking; changes with the speaker, and now and then on a long speech */
function frame(s: Dir, a: Actor, b: Actor, k: number, n: number) {
  if (k === 0 && n > 2) return s.two(a, b, { side: 1, d: 1.9, dur: 14, fov: 36 });
  return k % 3 === 2 ? s.close(a, { ang: a === me() ? -0.4 : 0.4, d: 1.05, dur: 16, push: 0.12 }) : s.over(b, a, { dur: 16, d: 0.75 });
}
/** play some lines with somebody, face to face. Everybody named in them should be in the level already */
export async function converse(s: Dir, npc: Actor, talk: Talk, o: { bars?: boolean; stay?: boolean } = {}) {
  const P = E.player,
    m = me();
  if (!m) return;
  const back = npc.lookTgt,
    turned = npc.faceT;
  await s.cut(
    async () => {
      const dx = m.pos.x - npc.pos.x,
        dz = m.pos.z - npc.pos.z,
        d = Math.hypot(dx, dz) || 1;
      /* nobody talks nose to nose */
      if (d < 1.05) {
        const q = V(npc.pos.x + (dx / d) * 1.15, m.pos.y, npc.pos.z + (dz / d) * 1.15);
        s.w.phys.resolve(q, m.r, 1.2);
        m.put(q.x, s.w.phys.ground(q.x, q.z, q.y + 0.4), q.z);
        P.pos = m.root.position;
      }
      if (npc.an.mode === 'loco') npc.face(m);
      m.face(npc);
      npc.lookAt(m);
      m.lookAt(npc);
      if (typeof talk === 'function') await talk();
      else {
        let last = '',
          k = 0,
          since = 0;
        for (const [id, text, how] of talk) {
          const w = who(id),
            a = s.get(w),
            b = a === m || !a ? npc : a;
          if (w !== last || since >= 2) {
            if (a) frame(s, a, a === m ? npc : m, k, talk.length);
            else if (!k) frame(s, b, m, 1, 1);
            k++;
            since = 0;
          }
          last = w;
          since++;
          await s.say(w, text, { to: a === m ? npc : m, ...how });
        }
      }
    },
    { bars: o.bars ?? false },
  );
  m.lookAt(null);
  m.face(null);
  P.yaw = P.cy = m.yaw;
  if (!o.stay) {
    npc.lookAt(back);
    npc.faceT = turned;
  }
}
/**
 * Somebody you can walk up to. Each time you talk to them you get the next talk; after the last one they only say `after`
 * (a line without a change of camera), or repeat the last talk when there is none. Never blocks the scene.
 */
export function talker(
  s: Dir,
  a: Actor,
  talks: Talk[],
  o: { label?: string; r?: number; after?: string | string[]; on?: (n: number) => void; id?: string } = {},
) {
  let n = 0,
    b = 0,
    busy = false;
  const id = o.id || 'talk ' + a.id,
    name = VOICE[a.id]?.n || a.look.name || 'them';
  const it = s.w.use(
    id,
    a.pos,
    o.label || (name ? `Talk to ${name}` : 'Talk'),
    () => {
      if (busy || s.dead) return;
      busy = true;
      it.on = false;
      const after = o.after === undefined ? null : [o.after].flat();
      s.bg(
        (async () => {
          try {
            if (n >= talks.length && after) await s.say(a.id, after[b++ % after.length], { to: me() });
            else if (talks.length) {
              await converse(s, a, talks[Math.min(n, talks.length - 1)]);
              n++;
              meet(a.id);
              o.on?.(n);
            }
            await s.wait(0.5);
          } finally {
            busy = false;
            it.on = true;
          }
        })(),
      );
    },
    { obj: a.B.bones.chest as any, r: o.r ?? 2 },
  );
  return {
    /** say something else from now on */
    set(t: Talk[], after?: string | string[]) {
      talks = t;
      n = 0;
      if (after !== undefined) o.after = after;
    },
    get done() {
      return n;
    },
    off() {
      s.w.unuse(id);
    },
  };
}
/** a small choice. Resolves with the number of the answer. It colours a scene; it never closes a door behind you without saying so */
export async function pick(s: Dir, opts: string[], o: { ask?: string; bot?: number } = {}): Promise<number> {
  if (s.fast || s.skipping) {
    await s.wait(0.05);
    return o.bot ?? 0;
  }
  const P = E.player,
    fz = P.frozen;
  P.frozen = true;
  s.modal++;
  const want = { k: 'mini' as const, auto: () => ui.chosen?.(o.bot ?? 0) };
  s.want = want;
  try {
    return await s.p<number>((res) => {
      ui.choose(opts, o.ask).then((i) => {
        A.sfx('uiok');
        res(i);
      });
      return () => ui.choose(null);
    });
  } finally {
    s.modal--;
    P.frozen = fz;
    if (s.want === want) s.want = null;
  }
}
/** the end of a free afternoon: go somewhere, and only leave when you mean it */
export async function leaveBy(s: Dir, at: any, label: string, o: { goal?: string; ask?: string; yes?: string; no?: string; r?: number } = {}) {
  for (;;) {
    await s.use(at, label, { goal: o.goal, r: o.r, g: '' });
    if ((await pick(s, [o.yes || "Let's go", o.no || 'Not yet'], { ask: o.ask })) === 0) return;
  }
}

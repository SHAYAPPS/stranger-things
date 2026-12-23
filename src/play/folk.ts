// The people of Marrow: who they are, where they are on any day of the story, and what they say when you walk up to them.
// Each neighbour is one entry in TOWN (src/play/folk/*.ts add to it). `populate` puts the right ones in the level that is open.
import type { Dir } from '../story/director';
import type { Actor } from '../actors/actor';
import type { Look } from '../actors/character';
import { LOCALS, VOICE } from '../actors/cast';
import { E } from '../core/engine';
import { talker, type Talk } from './talk';
/** the days somebody can be about: Monday after school, Tuesday noon, Wednesday dusk, Lantern Night, Saturday noon, Saturday dusk, the Friday after */
export type Day = 'mon' | 'tue' | 'wed' | 'fri' | 'sat' | 'satdusk' | 'week';
/** what somebody is busy with while nobody talks to them (see `Actor.busy`) */
export type Doing =
  | 'stand'
  | 'sit'
  | 'lean'
  | 'sweep'
  | 'wipe'
  | 'read'
  | 'write'
  | 'eat'
  | 'drink'
  | 'type'
  | 'knit'
  | 'tinker'
  | 'phone'
  | 'carry'
  | 'fold'
  | 'pour'
  | 'talk'
  | 'watch'
  | 'warm';
export interface Spot {
  /** a mark ("heron.counter"), or [x, z] */
  at: string | number[];
  yaw?: number;
  do?: Doing;
  /** walks up and down between these instead of standing: [[x, z], ...] */
  path?: number[][];
}
export interface Ctx {
  s: Dir;
  day: Day;
  /** who is walking up: 'june', 'ada', 'toby'... */
  me: string;
  a: Actor;
}
export interface Local {
  id: string;
  /** for the subtitles and the shoebox */
  name: string;
  /** one line about them, for the shoebox */
  job: string;
  look: Look;
  /** subtitle colour and pitch (0.6 low, 1.7 a small child) */
  c: string;
  p: number;
  /** whose light this is when the porch lights come on: a number into HOUSES, or a shop id */
  light?: number | string;
  days: Partial<Record<Day, Spot>>;
  /** asked every time the town fills, so it can depend on who is playing and on what has happened. null: a nod, nothing more */
  talk?: (c: Ctx) => { talks: Talk[]; after?: string | string[] } | null;
}
export const TOWN: Record<string, Local> = {};
/** add neighbours. Their looks and voices become known to the rest of the game too, so any scene can use s.actor('peltier', ...) */
export function neighbours(...l: Local[]) {
  for (const n of l) {
    TOWN[n.id] = n;
    LOCALS[n.id] = n.look;
    VOICE[n.id] = { n: n.name, c: n.c, p: n.p };
  }
}
export interface Folk {
  /** everybody who was put in the level */
  all: Map<string, Actor>;
  get(id: string): Actor | undefined;
  /** send somebody away, and stop them from being talked to */
  off(id: string): void;
}
/** fill the level that is open with everybody who is about on this day. `not`: ids to leave out because the scene uses them itself */
export function populate(s: Dir, day: Day, o: { only?: string[]; not?: string[] } = {}): Folk {
  const all = new Map<string, Actor>(),
    talks = new Map<string, { off(): void }>();
  for (const n of Object.values(TOWN)) {
    const d = n.days[day];
    if (!d || o.not?.includes(n.id) || (o.only && !o.only.includes(n.id))) continue;
    if (typeof d.at === 'string' && !s.w.marks[d.at]) continue;
    const a = s.actor(n.id, d.at, d.yaw);
    a.busy(d.do || 'stand');
    all.set(n.id, a);
    if (d.path)
      s.bg(
        (async () => {
          for (let i = 0; !s.dead && a.root.parent; i = (i + 1) % d.path!.length) {
            await s.walk(a, d.path![i], 1.05);
            await s.wait(2 + (i % 3));
          }
        })(),
      );
    const t = n.talk?.({ s, day, me: E.player.a?.id || '', a });
    if (t) talks.set(n.id, talker(s, a, t.talks, { after: t.after }));
  }
  return {
    all,
    get: (id) => all.get(id),
    off(id) {
      talks.get(id)?.off();
      all.get(id)?.remove();
      all.delete(id);
    },
  };
}

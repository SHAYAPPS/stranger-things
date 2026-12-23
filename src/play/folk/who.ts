// The list of everybody in Marrow, and what an entry in it looks like. It imports nothing that imports a person, so that
// every file in this folder can call `neighbours` the moment it is read. Use it through src/play/folk.ts.
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import type { Look } from '../../actors/character';
import type { Line, Says } from '../talk';
import { LOCALS, VOICE } from '../../actors/cast';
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
  | 'warm'
  | 'chalk'
  | 'paddle'
  | 'pole'
  | 'ladder'
  | 'doze'
  | 'wave'
  | 'accordion';
export interface Spot {
  /** a mark ("heron.counter"), or [x, z], or [x, y, z] for somebody who sits on something solid, or [x, y, z, yaw] */
  at: string | number[];
  /** where they stand instead as long as the open level has no such mark */
  or?: number[];
  yaw?: number;
  do?: Doing;
  /** walks up and down between these instead of standing (marks, or [x, z]). While they stop they do what `do` says, and look towards `yaw` if there is one */
  path?: (string | number[])[];
  /** seconds they stop at each of them (3), and how fast they walk (1.05 metres a second) */
  stop?: number;
  speed?: number;
  /** they do it sitting down. A number is the height of the seat above their feet: 0.45 is a chair, 0.3 a doorstep. `do: 'sit'` sits by itself */
  sits?: boolean | number;
  /** how near you have to be to talk to them (2 metres; 2.6 across a counter) */
  r?: number;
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
  /** who that is again, in three words at most: the subtitles say it with the name on their first two lines ("Fern, from the diner") */
  who?: string;
  /** how fast they talk: 0.8 slow, 1.25 quick */
  pace?: number;
  /** which light is theirs on the last night: a number into HOUSES, a shop id, or a place of its own (see src/play/folk/porch.ts) */
  light?: number | string;
  /** what they do instead of nodding: 'wave', 'point', ... '' for somebody who does not greet people */
  nod?: string;
  days: Partial<Record<Day, Spot>>;
  /** called once, as soon as they are in the level: what is in their hands, what stands beside them. A scene that places somebody itself can call it too */
  dress?: (c: Ctx) => void;
  /** the same, for whatever else can be done with them */
  here?: (c: Ctx) => void;
  /** what they have to say. Asked when somebody walks up, and again when anything has changed. null: a nod, nothing more */
  talk?: (c: Ctx) => Says | null;
}
/** a porch light on the last night: which lamp it is, and what is said on the radio when it comes on */
export interface PorchLight {
  /** which lamp: a house number, a shop, or a place of its own (src/play/folk/porch.ts). Otherwise `light` of that neighbor */
  light?: number | string;
  /** who says it, if that is not the person whose entry this is */
  who?: string;
  by?: string;
  /** small is early. Otto Brandt is 99, always last */
  order?: number;
  /** what they say. `state` is how far their story has got, or how often you have talked: 0 is a stranger. '' or null: the lamp comes on and nobody says a word */
  line: (state?: any) => string | null;
  /** has the player done something for them? Without it: the step `full` (3) of the side story `story` */
  known?: () => boolean;
  story?: string;
  full?: number;
  /** the whole exchange, when there is more than one voice in it (it begins with `line`), or what follows after `line` */
  call?: () => Line[];
  then?: (state?: any) => Line[];
}
export const TOWN: Record<string, Local> = {};
export const LIGHTS: Record<string, PorchLight> = {};
/** add neighbours. Their looks and voices become known to the rest of the game too, so any scene can use s.actor('peltier', ...) */
export function neighbours(...l: Local[]) {
  for (const n of l) {
    TOWN[n.id] = n;
    LOCALS[n.id] = n.look;
    VOICE[n.id] = { n: n.name, c: n.c, p: n.p, who: n.who ?? VOICE[n.id]?.who, ...(n.pace ? { pace: n.pace } : 0) };
  }
}

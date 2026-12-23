// "People I know": everybody June has a page for, and what stands on it. Neighbors come from TOWN as soon as you have talked to them;
// the people the story is about come when it has got to them.
import { CAST, LOCALS, VOICE } from '../actors/cast';
import type { Look } from '../actors/character';
import type { Expr } from '../actors/anim';
import { FINDS } from '../play/finds';
import { TOWN } from '../play/folk';
import { homeOf } from '../play/places';
import { fav, has, met } from '../play/state';
import { progress } from '../story/director';
/** a page: from which scene on, what is written on it, and what is added after a later one */
interface Page {
  id: string;
  name: string;
  after: string;
  say: string;
  more?: [after: string, say: string];
  face?: Expr;
}
const PAGES: Page[] = [
  { id: 'toby', name: 'Toby', after: 'beat-the-lamps', say: 'My brother. Nine. Never stops talking until he has to.', face: 'happy' },
  { id: 'ray', name: 'Dad', after: 'three-plates', say: 'Drives the tow truck. Has left the porch light on for two years.' },
  { id: 'dez', name: 'Dez', after: 'toast', say: 'Moved up from Detroit. Maps everything. Trusts circuits over people.', face: 'smirk' },
  {
    id: 'wren',
    name: 'Wren',
    after: 'toast',
    say: 'Eats like somebody who has not eaten since Sunday. Will not sit down.',
    more: ['thirty-five-octobers', "The bell ringer's daughter. Has been twelve since 1951."],
  },
  {
    id: 'ada',
    name: 'Chief Virtanen',
    after: 'fourteen-hours',
    say: 'The police, most of it.',
    more: ['you-got-old', 'Told one lie, once, about her best friend.'],
  },
  { id: 'vic', name: 'Vic', after: 'midnight-to-six', say: 'Seventeen. The entire night staff of WMRW.', face: 'happy' },
  { id: 'linnea', name: 'Mom', after: 'third-plate', say: 'A nurse. Paid for four, and said she would be five minutes.', face: 'happy' },
  { id: 'vale', name: 'Dr. Vale', after: 'man-with-the-clipboard', say: 'The last scientist at the dam. Counts.' },
];
export interface Known {
  id: string;
  name: string;
  say: string;
  /** things in the box that are about them */
  ties: string[];
  look?: Look;
  face: Expr;
  /** where they are to be found */
  where?: string;
  /** you have finished something for them */
  friend: boolean;
}
const seen = (id: string) => progress.done || (progress.seen as string[]).includes(id);
const look = (id: string): Look | undefined => TOWN[id]?.look || (CAST as any)[id] || (LOCALS as any)[id];
const ties = (id: string) => [...FINDS.values()].filter((f) => f.tie?.[0] === id && has(f.id)).map((f) => f.tie![1]);
export const knows = (id: string) => met(id) > 0 || fav(id) > 0 || PAGES.some((p) => p.id === id && seen(p.after));
/** everybody, in the order of the town: the story first, then the neighbors */
export function people(): Known[] {
  const o: Known[] = PAGES.filter((p) => seen(p.after)).map((p) => ({
    id: p.id,
    name: p.name,
    say: p.more && seen(p.more[0]) ? p.more[1] : p.say,
    ties: ties(p.id),
    look: look(p.id),
    face: p.face ?? 'neutral',
    where: homeOf(p.id)?.name,
    friend: false,
  }));
  for (const n of Object.values(TOWN)) {
    if (o.some((x) => x.id === n.id) || !(met(n.id) || fav(n.id))) continue;
    o.push({
      id: n.id,
      name: n.name || VOICE[n.id]?.n || n.id,
      say: n.job,
      ties: ties(n.id),
      look: n.look,
      face: fav(n.id) > 2 ? 'happy' : 'neutral',
      where: homeOf(n.id)?.name,
      friend: fav(n.id) > 2,
    });
  }
  return o;
}

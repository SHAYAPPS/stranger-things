// Where the belongings of the thirty-six lie. One line for each: a mark of the level, or a place reckoned from what stands there. `thirtysix.ts` says it in
// words (`where`), and the handbook has the table. A level that has none of these marks (an old one, or one that somebody is still building) hides nothing.
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { has } from '../state';
import { drop, FINDS, LIE_IN } from './finds';
import { everywhere, homesOf, place, under, type Place } from './hide';
type How = Omit<NonNullable<Parameters<typeof drop>[3]>, 'then'> & {
  /** it lies on whatever is there: `y` only says from how high to look down, and how deep at most (metres) */
  rest?: boolean | number;
  /** pressed flat between two things: how thick it still is, of what it was */
  flat?: number;
  then?: (s: Dir) => void;
};
type Where = string | ((s: Dir) => Place | null | undefined);
/** every place, for whoever wants to walk from one to the next (src/tries/secrets.ts) */
export const LIES: { id: string; scene: string; at: Where; how: How }[] = [];
export const lies = (id: string, at: Where, how: How = {}, scene: string | string[] = FINDS_SCENE[id]) =>
  [scene].flat().forEach((x) => (LIES.push({ id, scene: x, at, how }), LIE_IN.set(id, [...(LIE_IN.get(id) ?? []), x])));
import { thirtySix } from './thirtysix';
const FINDS_SCENE: Record<string, string> = Object.fromEntries(thirtySix.map((l) => [l.id, l.scene]));
/** on the ground */
const low = (s: Dir, x: number, z: number, up = 0): Place => [x, s.w.phys.height(x, z) + up, z];
/** only where the level is the new one: it has this mark */
export const if_ = (mark: string, f: (s: Dir) => Place | null | undefined) => (s: Dir) => (s.w.marks[mark] ? f(s) : null);
/** in front of a house of the drowned street (`w.obj.homes`): x along its front from the door, up from its floor, and out from the wall */
const home = (i: number, x: number, up: number, out: number) => (s: Dir) => {
  const h = s.w.obj.homes?.[i];
  if (!h?.door || !h?.step) return null;
  const f = V(h.step.x - h.door.x, 0, h.step.z - h.door.z).normalize(),
    y = h.base + (h.y ?? 0);
  return [h.door.x + f.x * (out - 0.7) + f.z * x, y + up, h.door.z + f.z * (out - 0.7) - f.x * x, Math.atan2(f.x, f.z)] as Place;
};

// ---------------------------------------------------------------- Monday
/* the book hangs on its chain with the pages down, and something sticks out at the T's */
lies('keep-1967', (s) => (s.w.obj.phonebook ? [s.w.obj.phonebook.x + 0.03, s.w.obj.phonebook.y - 0.165, s.w.obj.phonebook.z + 0.004] : null), {
  tilt: 0.05,
  label: 'Pull it out',
});
/* on the spike with the receipts, on the desk down in the garage */
lies(
  'keep-1972',
  if_('desk', () => [3.72, 1.1, -3.76, 0.5]),
  { rest: true, tilt: -1.5, label: 'Look through the receipts' },
);
lies(
  'keep-1955',
  if_('ramp', (s) => low(s, 7.05, -19.62)),
  { yaw: 0.6 },
);
lies(
  'keep-1956',
  if_('oldsign', (s) => place(s, 'keep3')),
  { yaw: 1.2 },
);
lies(
  'keep-1976',
  if_('oldsign', (s) => place(s, 'keep2')),
  { yaw: 0.9, tilt: -1.35 },
);
lies(
  'keep-1983',
  if_('oldsign', (s) => low(s, 2.6, 8.4)),
  { yaw: 2.4 },
);
// ---------------------------------------------------------------- Tuesday
lies(
  'keep-1958',
  if_('vol4', (s) => low(s, -25.42, 3.28)),
  { yaw: 0.4 },
);
lies(
  'keep-1957',
  if_('tray-4', (s) => [s.w.marks['tray-4'][0] + 0.02, 1.04, -5.47, 0.2]),
  { tilt: -1.5, label: 'Look in the wrong tray' },
);
lies(
  'keep-1969',
  if_('tv', () => [-1.08, 0.46, 3.386, 2.448]),
  { tilt: 0.02, r: 1.6, label: 'Look behind the television' },
);
// ---------------------------------------------------------------- Wednesday
lies('keep-1982', (s) => place(s, 'spot1'), { yaw: 0.6 });
lies('keep-1974', (s) => place(s, ['wagon.ditch'], if_('spot32', (q) => low(q, 21.4, 33.1))(s)), { yaw: 0.7 });
lies('keep-1971', (s) => place(s, 'bar.case'), {});
lies(
  'keep-1959',
  if_('dock', (s) => place(s, 'keep8')),
  { yaw: -0.5 },
);
// ---------------------------------------------------------------- Thursday, below
lies(
  'keep-1954',
  if_('keep4', () => [-17.02, 1.26, -23.86, 1.9]),
  { tilt: -1.5 },
);
lies(
  'keep-1963',
  if_('keep8', (s) => place(s, 'keep8')),
  { yaw: 0.3, tilt: -1.5 },
);
lies(
  'keep-wren',
  if_('keep28', () => [11.89, 1.52, 1.8, Math.PI]),
  { r: 1.6 },
);
lies(
  'keep-1953',
  if_('keep28', (s) => (s.w.obj.koski ? [s.w.obj.koski.x, s.w.obj.koski.y, s.w.obj.koski.z] : null)),
  { r: 1.9 },
);
lies(
  'keep-1965',
  if_('keep28', (s) => place(s, 'churchwall', place(s, 'keep33'))),
  { yaw: 0.5, tilt: -1.45 },
);
lies(
  'keep-1977',
  if_('keep28', (s) => place(s, 'keep23')),
  { tilt: -0.12 },
);
lies(
  'keep-1978',
  if_('keep28', (s) => place(s, 'keep20')),
  { yaw: 1.2, tilt: -1.45 },
);
lies(
  'keep-1985',
  if_('keep28', (s) => place(s, 'keep28')),
  { yaw: -1.3 },
);
/* 14 and 15, counted from the left of the front row: the two of them had one pie and two forks */
const seat = (n: number, x: number, up: number, z: number) => (s: Dir) => {
  const p = s.w.obj.aud?.of?.(n)?.p;
  return p ? ([p.x + x, p.y + up, p.z + z] as Place) : null;
};
lies('keep-1962', seat(1962, 0.02, 0.5, 0.34), { yaw: 0.2, tilt: -1.2, r: 1.8 });
lies('keep-1964', seat(1964, -0.02, 0.5, 0.36), { yaw: 0.7, tilt: -1.5, r: 1.8 });
lies('keep-1966', (s) => place(s, 'lyric.screen'), { yaw: 0.4, tilt: -1.5 });
/* the photograph hangs from one nail, and the end of a ribbon looks out from under it */
lies(
  'keep-1968',
  (s) => (s.w.obj.pumpkin?.behind ? [s.w.obj.pumpkin.behind.x + 0.03, 1.462, s.w.obj.pumpkin.behind.z + 0.0055, Math.PI] : place(s, 'ribbon')),
  {
    label: 'Look behind the pumpkin',
    flat: 0.35,
    async first(s) {
      const p = s.w.obj.pumpkin;
      if (!p?.lift) return;
      E.player.a?.do('reach');
      A.sfx('creak', { v: 0.3 });
      p.want = 1;
      await s.wait(0.9);
    },
    then: (s) => void (s.w.obj.pumpkin && (s.w.obj.pumpkin.want = 0)),
  },
);
// ---------------------------------------------------------------- Friday
lies('keep-1952', (s) => (s.w.marks.gildesk && s.w.obj.table ? [s.w.obj.table.x + 0.16, s.w.obj.table.y, s.w.obj.table.z + 0.24, 0.4] : null), {});
lies(
  'keep-1979',
  if_('ramp', (s) => low(s, 9.6, -3.4)),
  { yaw: 0.8, label: 'Dig' },
);
// ---------------------------------------------------------------- Saturday
lies(
  'keep-1970',
  if_('spot5', (s) => place(s, 'path.post', low(s, 23.86, -21.7))),
  { yaw: 0.2, r: 1.7 },
);
// ---------------------------------------------------------------- the last hour
lies('keep-1960', (s) => place(s, 'keep18'), {});
lies(
  'keep-1961',
  if_('keep18', (s) => (s.w.obj.toldYou ? low(s, s.w.obj.toldYou.x, s.w.obj.toldYou.z) : place(s, 'keep36'))),
  { yaw: 1.1 },
);
lies('keep-1973', if_('keep18', home(3, 0, 1.02, 0.09)), { tilt: -1.4, label: 'Pull it out' });
lies('keep-1975', (s) => place(s, 'keep21'), {});
lies('keep-1980', (s) => place(s, 'keep19'), { tilt: -1.5 });
lies(
  'keep-1981',
  if_('keep12', (s) => (s.w.obj.signP ? [s.w.obj.signP.x - 0.92, s.w.obj.signP.y - 0.78, s.w.obj.signP.z - 0.222, Math.PI - 0.25] : null)),
  { tilt: 0 },
);
lies(
  'keep-1951',
  if_('rope', (s) => place(s, 'ringers', [1.74, 0.36, 30.2])),
  { yaw: 0.8 },
);

/** put down what lies in this scene. Called when it opens, by everything that is listed above and in the other files of this folder */
export function lay(s: Dir) {
  const homes = homesOf(s),
    done = new Set<string>();
  for (const l of LIES) {
    if (!homes.includes(l.scene) || done.has(l.id) || !FINDS.has(l.id) || has(l.id) || s.fast) continue;
    const p = place(s, typeof l.at === 'string' ? l.at : [], typeof l.at === 'string' ? null : l.at(s)),
      { rest, flat, then, ...how } = l.how;
    if (!p) continue;
    done.add(l.id);
    let y = p[1];
    if (rest) {
      /* not down the gap between two boards */
      const top = (x: number, z: number) => under(s.w, p[0] + x, p[2] + z, p[1], rest === true ? 0.6 : rest);
      y = top(0, 0) ?? top(0, 0.04) ?? top(0.04, 0) ?? top(0, -0.04) ?? top(-0.04, 0) ?? y;
    }
    const g = drop(s, l.id, [p[0], y, p[2]], { yaw: p[3] ?? 0, ...how, then: then && (() => then(s)) });
    if (g && flat) g.scale.z = flat;
  }
}
everywhere(lay);

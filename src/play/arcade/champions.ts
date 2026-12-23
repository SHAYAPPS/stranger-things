// The tables of champions. Everybody on them can be met in town, and read side by side they tell a few things nobody says out loud:
// - LIN (Linnea Maki) has not been here since October 1984. RAY always comes right after her, a few points short, always later. He could go past her. He does not.
// - Rust Belt was delivered in the spring of 1985. It is the only machine she never saw, so neither of them is on it, and nobody says so.
//   On the Friday after everything there is one new line at the very bottom of that table, and of no other: RAY. "I had a quarter."
// - TOB and BOT are the same boy. Toby signs backwards when it does not count, and thinks nobody can tell. On the one that counts he is ten points behind DEZ. He was not ready.
// - KYL (Kyle, who sets the pins at the lanes) and CON (Connie Lund) are not talking. They are never more than one row apart.
// - CUR (Curtis, from the change booth) got all of his in one January, when the road was closed and nobody came.
// - POS (Posy Dunn) is six. She is last, and proud of it.
// - At the top it is mostly somebody who does the same thing for a living. REI (Reino Aho) carries the mail and plays Rural Route in his lunch hour, ONN (Onni Salmela) runs the train
//   in the window of the Hobby Horse, GIL (Gil Arsenault) is the police, DOT (Dot Beaudry) has the lanes, VIC talks on the radio all night and needs something to do with his hands.
// - ADA times herself. OTT (Otto Brandt) read everybody's electricity meter for forty years and has time now. KOS (Mr. Koski) has one good evening behind him.
import { addScore, scores } from '../state';
import type { Row } from './board';
type Line = [name: string, points: number, date: string];
export const CHAMPIONS: Record<string, Line[]> = {
  mothrun: [
    ['DEZ', 88450, '9/86'],
    ['TOB', 88440, '9/86'],
    ['OTT', 71300, '3/86'],
    ['CUR', 58900, '1/86'],
    ['KYL', 40120, '8/86'],
    ['CON', 39980, '8/86'],
    ['BOT', 9400, '9/86'],
    ['POS', 350, '7/86'],
  ],
  loonlake: [
    ['LIN', 18200, '10/84'],
    ['RAY', 18190, '2/85'],
    ['ADA', 14600, '6/86'],
    ['JUN', 9650, '7/86'],
    ['VIC', 6240, '5/86'],
    ['CUR', 4100, '1/86'],
    ['DEZ', 860, '8/86'],
    ['POS', 10, '7/86'],
  ],
  nightmail: [
    ['REI', 66225, '10/86'],
    ['LIN', 51300, '6/84'],
    ['RAY', 51275, '12/84'],
    ['CUR', 42500, '1/86'],
    ['CON', 24100, '8/86'],
    ['KYL', 24025, '8/86'],
    ['TOB', 9100, '9/86'],
    ['POS', 225, '7/86'],
  ],
  sawmill: [
    ['VIC', 96340, '5/86'],
    ['DOT', 61115, '11/85'],
    ['CUR', 31005, '1/86'],
    ['LIN', 17930, '9/84'],
    ['RAY', 17920, '1/85'],
    ['JUN', 6480, '7/86'],
    ['BOT', 2240, '9/86'],
    ['TOB', 1115, '9/86'],
  ],
  rustbelt: [
    ['ONN', 47310, '2/86'],
    ['VIC', 35900, '4/85'],
    ['DEZ', 30870, '8/86'],
    ['CUR', 28480, '1/86'],
    ['KYL', 19950, '8/86'],
    ['CON', 19940, '8/86'],
    ['JUN', 8200, '7/86'],
    ['POS', 140, '7/86'],
  ],
  muskiepatrol: [
    ['GIL', 41200, '4/86'],
    ['CUR', 33700, '1/86'],
    ['KOS', 31950, '6/83'],
    ['LIN', 29500, '7/84'],
    ['RAY', 29400, '8/85'],
    ['JUN', 12300, '7/86'],
    ['TOB', 4700, '9/86'],
    ['POS', 100, '7/86'],
  ],
  coppercage: [
    ['DOT', 77750, '11/85'],
    ['CUR', 61250, '1/86'],
    ['CON', 38500, '8/86'],
    ['KYL', 38250, '8/86'],
    ['DEZ', 22000, '8/86'],
    ['LIN', 15750, '3/84'],
    ['RAY', 15500, '4/85'],
    ['BOT', 750, '9/86'],
  ],
};
/** what comes with the machine, the way state.ts wants it */
export const start = (id: string) => (CHAMPIONS[id] ?? []).map(([n, s]) => [n, s] as [string, number]);
/** the table as it stands now. Whoever is new on it has played this week. `late`: it is the Friday after everything, and somebody had a quarter */
export function rows(id: string, late = false): Row[] {
  const old = CHAMPIONS[id] ?? [],
    now = scores(id),
    l = (now.length ? now : start(id)).map(([n, s]) => ({ n, s, d: old.find((x) => x[0] === n && x[1] === s)?.[2] ?? '10/86' }));
  if (late && id === 'rustbelt') l.push({ n: 'RAY', s: 130, d: '10/86' });
  return l;
}
/** which place so many points would take (0 is the top), or -1 */
export function place(id: string, points: number) {
  const l = rows(id),
    i = l.findIndex((r) => points > r.s);
  return i < 0 ? (l.length < 8 ? l.length : -1) : i;
}
export const sign = (id: string, name: string, points: number) => addScore(id, name, points, start(id));

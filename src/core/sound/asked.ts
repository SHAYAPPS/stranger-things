// Every effect and loop that our own tables ask for by name: [who asks, 'fx' or 'loop', the name]. For tests/sound.mjs names
import { airOf, nowOf, PLACES } from './air';
import { asks as doors } from './doors';
import { THINGS } from './things';
import { WORDS } from './words';

export function asked(): [string, 'fx' | 'loop', string][] {
  const l: [string, 'fx' | 'loop', string][] = [];
  for (const [n, p] of Object.entries(PLACES)) {
    for (const x of airOf(p)) l.push(['the place ' + n, 'loop', x.n]);
    for (const x of nowOf(p)) if (x.n[0] !== '@') l.push(['the place ' + n, 'fx', x.n]);
  }
  for (const [n, t] of Object.entries(THINGS))
    for (const [id, , , o] of t) l.push([`the things of ${n}`, o.loop ? 'loop' : 'fx', o.loop ?? o.name ?? id]);
  for (const n of doors()) l.push(['a door', 'fx', n]);
  for (const n of Object.keys(WORDS)) l.push(['a word', 'fx', n]);
  return l;
}

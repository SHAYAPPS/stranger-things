// The Sound Barn: records, tapes, blank cassettes
import type { World } from '../../core/world';
import { lit, plain, type Lot, type When } from './shell';
export const soundbarn = (w: World, l: Lot, v: When) =>
  plain(w, l, {
    lit: lit(v),
    ...{ name: 'Sound Barn', sub: 'records. tapes. hi-fi', w: 9, bg: '#d9782a', fg: '#1c1712', neon: ['Tapes', '#58c8ff'], brick: '#c8a890' },
  });

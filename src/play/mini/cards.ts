// The Iron & Timber Hockey League, 1986-87: thirty cards that came with a slab of gum. Nobody and nothing in it ever existed.
// `cardArt(g, w, h, n)` and `cardBack(g, w, h, n)` draw card number n (1 to 30) at any size, ratio 5 to 7.
import * as THREE from 'three';
import { paint } from '../../kit/signs';
import { canvas, rng, PI, TAU } from '../../core/util';
import { box, dot, FONT, halftone, line, oval, paper, para, spline, tape, word, type G, type P2 } from './h1-kit';

// ---- the league
interface Crest {
  /** [colour: a, b or w, path, line width (0 = filled)] in a square from -50 to 50 */
  d: [string, string, number?][];
}
export interface Club extends Crest {
  town: string;
  name: string;
  short: string;
  /** main colour, second colour, third */
  a: string;
  b: string;
  w: string;
}
export const CLUBS = {
  cold: {
    town: 'Cold Supper',
    name: 'Kettles',
    short: 'Cold S.',
    a: '#26313f',
    b: '#d8632f',
    w: '#f2e8d2',
    d: [
      ['b', 'M-25,2C-28,34 -14,38 2,38C18,38 32,34 29,2C22,-8 -18,-8 -25,2Z'],
      ['b', 'M-24,8C-34,6 -34,-8 -44,-10L-40,-2C-36,4 -36,18 -22,22Z'],
      ['w', 'M-18,-4C-18,-30 22,-30 22,-4', 5],
      ['w', 'M-20,4C-10,-4 14,-4 24,4C14,9 -10,9 -20,4Z'],
      ['a', 'M2,-3m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0'],
      ['w', 'M-8,-34C-14,-40 -2,-42 -7,-48M8,-34C2,-40 14,-42 9,-48', 4],
    ],
  },
  upper: {
    town: 'Upper Hand',
    name: 'Bluffs',
    short: 'Upper H.',
    a: '#25418a',
    b: '#e3b23c',
    w: '#f4ecd8',
    d: [
      ['b', 'M24,-22m-15,0a15,15 0 1 0 30,0a15,15 0 1 0 -30,0'],
      ['w', 'M-46,34L-46,-22L-30,-30L-6,-24L2,-14L-2,-2L6,12L2,20L12,34Z'],
      ['a', 'M-30,-30L-28,-8L-34,10M-6,-24L-14,2L-8,20', 3],
      ['b', 'M-46,40C-34,34 -26,46 -14,40C-2,34 6,46 18,40C30,34 36,46 46,40', 5],
    ],
  },
  lower: {
    town: 'Lower Hand',
    name: 'Ferrymen',
    short: 'Lower H.',
    a: '#73262e',
    b: '#c9ccc4',
    w: '#f3ead6',
    d: [
      ['b', 'M-46,-28L46,-34', 4],
      ['w', 'M-38,14L38,14L30,30L-30,30Z'],
      ['b', 'M-4,-10a8,8 0 1 0 16,0a8,8 0 1 0 -16,0M-6,14L-4,0L14,0L16,14Z'],
      ['w', 'M12,2L28,-32M-30,14L-30,2M-20,14L-20,2M-34,2L-16,2', 4],
      ['b', 'M-46,40C-34,34 -26,46 -14,40C-2,34 6,46 18,40C30,34 36,46 46,40', 4],
    ],
  },
  nearly: {
    town: 'Nearly',
    name: 'Champions',
    short: 'Nearly',
    a: '#c99a2b',
    b: '#1f3f7a',
    w: '#fbf3df',
    d: [
      ['b', 'M-22,-36L22,-36C22,-6 14,8 4,10L4,24L18,28L18,38L-18,38L-18,28L-4,24L-4,10C-14,8 -22,-6 -22,-36Z'],
      ['b', 'M-22,-28C-44,-32 -40,2 -14,0M22,-28C44,-32 40,2 14,0', 6],
      ['w', 'M-8,-20C-8,-32 9,-32 8,-20C7,-12 -8,-8 -9,0L10,0', 5],
    ],
  },
  iron: {
    town: 'Ironbed',
    name: 'Springs',
    short: 'Ironbed',
    a: '#8d3f22',
    b: '#b9c0c2',
    w: '#f3e8d3',
    d: [
      [
        'b',
        'M-20,40C-34,34 34,30 20,24C4,18 -34,28 -20,16C-6,8 34,16 20,6C4,0 -34,10 -20,-2C-6,-10 34,-2 20,-12C4,-18 -34,-8 -20,-20C-8,-28 24,-20 18,-30',
        6,
      ],
      ['w', 'M-30,44L30,44M-26,-38L26,-38', 6],
    ],
  },
  stoves: {
    town: 'Three Stoves',
    name: 'Stokers',
    short: '3 Stoves',
    a: '#d9672a',
    b: '#2a2625',
    w: '#f6e7c4',
    d: [
      ['b', 'M-38,-32L38,-32L38,30L-38,30ZM-32,30L-26,30L-26,44L-34,44ZM26,30L32,30L34,44L26,44Z'],
      ['w', 'M-24,20C-32,2 -10,-4 -10,-24C4,-16 6,-6 6,-2C10,-6 12,-10 12,-16C26,-4 28,12 20,20Z'],
      ['a', 'M-10,20C-14,10 -2,6 0,-4C8,4 12,12 8,20Z'],
    ],
  },
  point: {
    town: 'Point Taken',
    name: 'Pike',
    short: 'Pt. Taken',
    a: '#1f6f6b',
    b: '#efe0b8',
    w: '#fbf5e4',
    d: [
      ['b', 'M-48,2C-36,-6 -26,-6 -18,-14C4,-22 20,-12 30,-2L46,-18L42,2L46,20L30,6C16,16 -8,18 -22,10C-30,12 -40,10 -48,6L-34,3Z'],
      ['a', 'M-24,-5m-3,0a3,3 0 1 0 6,0a3,3 0 1 0 -6,0'],
      ['a', 'M-10,-12C-6,-4 -6,4 -10,12M4,-6L8,-2M12,-4L16,0M2,4L6,8M12,6L16,8', 3],
    ],
  },
  little: {
    town: 'Little Enough',
    name: 'Sawyers',
    short: 'Little E.',
    a: '#2c5a34',
    b: '#e6c25a',
    w: '#f5ecd2',
    d: [
      [
        'b',
        Array.from({ length: 14 }, (_, i) => {
          const a = (i * TAU) / 14,
            p = (r: number, q: number) => `${(Math.cos(a + q) * r).toFixed(1)},${(Math.sin(a + q) * r).toFixed(1)}`;
          return `${i ? 'L' : 'M'}${p(44, 0)}L${p(32, 0.1)}L${p(34, 0.32)}`;
        }).join('') + 'Z',
      ],
      ['a', 'M0,0m-20,0a20,20 0 1 0 40,0a20,20 0 1 0 -40,0', 3],
      ['a', 'M0,0m-6,0a6,6 0 1 0 12,0a6,6 0 1 0 -12,0'],
    ],
  },
  modest: {
    town: 'Mount Modest',
    name: 'Goats',
    short: 'Modest',
    a: '#5b4380',
    b: '#cfcbd2',
    w: '#f5eee2',
    d: [
      ['b', 'M-10,-16C-20,-44 -44,-40 -42,-12C-36,-26 -26,-24 -20,-6ZM10,-16C20,-44 44,-40 42,-12C36,-26 26,-24 20,-6Z'],
      ['w', 'M-18,-16C-8,-24 8,-24 18,-16L34,-8L18,-2C16,14 10,26 4,30L0,46L-4,30C-10,26 -16,14 -18,-2L-34,-8Z'],
      ['a', 'M-9,-4m-3,0a3,3 0 1 0 6,0a3,3 0 1 0 -6,0M9,-4m-3,0a3,3 0 1 0 6,0a3,3 0 1 0 -6,0M-6,20L0,25L6,20L0,18Z'],
    ],
  },
  maybe: {
    town: 'Port Maybe',
    name: 'Buoys',
    short: 'Pt. Maybe',
    a: '#4c93b8',
    b: '#c9382c',
    w: '#fbf4e2',
    d: [
      ['b', 'M-24,22L-12,-20L12,-20L24,22Z'],
      ['w', 'M-19,6L-15,-8L15,-8L19,6Z'],
      ['b', 'M-7,-22L-7,-34L7,-34L7,-22Z'],
      ['w', 'M0,-41m-5,0a5,5 0 1 0 10,0a5,5 0 1 0 -10,0'],
      ['w', 'M-46,30C-34,22 -26,36 -14,30C-2,22 6,36 18,30C30,22 36,36 46,30M-32,42C-22,36 -14,46 -2,42C10,36 16,46 30,42', 5],
    ],
  },
  boude: {
    town: 'Lac-qui-Boude',
    name: 'Canoes',
    short: 'Boude',
    a: '#b5322f',
    b: '#24533c',
    w: '#faf2de',
    d: [
      ['w', 'M-46,-4C-30,8 30,8 46,-4C44,22 28,24 0,24C-28,24 -44,22 -46,-4Z'],
      ['b', 'M-38,12C-20,18 20,18 38,12', 4],
      ['w', 'M-26,40L16,-34M26,40L-16,-34', 4],
      ['w', 'M12,-30L24,-44L28,-40L20,-24ZM-12,-30L-24,-44L-28,-40L-20,-24Z'],
    ],
  },
  otto: {
    town: 'Saint Otto',
    name: 'Ringers',
    short: 'St. Otto',
    a: '#4a2f22',
    b: '#dba23a',
    w: '#f6ead0',
    d: [
      ['b', 'M-34,24C-22,12 -26,-32 0,-34C26,-32 22,12 34,24Z'],
      ['b', 'M0,-40m-6,0a6,6 0 1 0 12,0a6,6 0 1 0 -12,0'],
      ['w', 'M0,32m-8,0a8,8 0 1 0 16,0a8,8 0 1 0 -16,0'],
      ['a', 'M-20,10C-14,0 -16,-20 -6,-26', 4],
      ['w', 'M-46,-6L-40,-4M-42,-24L-36,-18M46,-6L40,-4M42,-24L36,-18', 4],
    ],
  },
} satisfies Record<string, Club>;
export type ClubId = keyof typeof CLUBS;

// ---- the players
interface Mug {
  skin?: 0 | 1 | 2 | 3 | 4;
  head?: 'round' | 'long' | 'square' | 'egg' | 'jaw' | 'pear';
  hair?: ['mullet' | 'crew' | 'curl' | 'side' | 'feather' | 'bowl' | 'thin' | 'bald', string];
  eyes?: 'open' | 'half' | 'wide' | 'shut' | 'squint';
  look?: P2;
  /** worried is above 0, cross below */
  brow?: number;
  nose?: 'round' | 'long' | 'bent' | 'button' | 'wide';
  mouth?: 'grin' | 'flat' | 'smirk' | 'o' | 'sad' | 'proud';
  teeth?: string;
  beard?: 'handlebar' | 'walrus' | 'pencil' | 'brush' | 'full' | 'chops' | 'goatee' | 'stubble';
  hat?: 'helmet' | 'mask' | 'toque' | 'cap' | 'band';
  ears?: number;
  size?: number;
  old?: number;
  tilt?: number;
  also?: ('shiner' | 'plaster' | 'freckles' | 'scar' | 'sweat' | 'red nose' | 'tears')[];
}
export interface Card {
  n: number;
  name: string;
  club: ClubId;
  no: number;
  /** as it is printed: C, LW, RW, D, G */
  pos: string;
  build: string;
  born: string;
  /** last season: games, goals, assists, minutes in the box. A goalie: games, won, lost, goals against */
  last: [number, number, number, number];
  cols?: string[];
  fact: string;
  /** what Toby says when he sees it */
  toby: string;
  mug: Mug;
  bg: 'rink' | 'studio' | 'pines' | 'bus' | 'room' | 'lot';
  shot?: 'plow' | 'back' | 'driver';
}
const c = (n: number, name: string, club: ClubId, no: number, pos: string, o: Omit<Card, 'n' | 'name' | 'club' | 'no' | 'pos'>): Card => ({
  n,
  name,
  club,
  no,
  pos,
  ...o,
});
export const CARDS: Card[] = [
  c(1, 'Ansel Broadwater', 'cold', 1, 'G', {
    build: '6 ft, 190 lb',
    born: 'Cold Supper, 1955',
    last: [38, 19, 17, 3.4],
    fact: 'In 1983 he stopped a slap shot with his car. It was parked at the time.',
    toby: "There's a *dent*. People drive over to see it.",
    mug: { skin: 0, head: 'long', hair: ['thin', '#8b7a60'], eyes: 'half', nose: 'long', mouth: 'flat', beard: 'walrus', hat: 'mask', old: 0.7 },
    bg: 'rink',
  }),
  c(2, 'Rauno Kivipelto', 'stoves', 5, 'D', {
    build: '6 ft 2, 215 lb',
    born: 'Little Enough, 1956',
    last: [44, 3, 14, 96],
    fact: 'Traded for a snowplow in 1984. The plow is still running.',
    toby: "The plow's got its own card.",
    mug: {
      skin: 1,
      head: 'square',
      hair: ['crew', '#c9a566'],
      eyes: 'squint',
      brow: -0.5,
      nose: 'bent',
      mouth: 'flat',
      beard: 'stubble',
      hat: 'helmet',
    },
    bg: 'studio',
  }),
  c(3, 'The Plow', 'little', 0, 'LOT', {
    build: '9,400 lb, shoots left',
    born: 'Three Stoves, 1961',
    last: [44, 0, 2, 61],
    cols: ['GP', 'G', 'A', 'TONS'],
    fact: 'Came over in a trade. Has not missed a game. Nobody has said thank you.',
    toby: 'Dad keeps one of these in the truck. He says hello to it.',
    mug: {},
    bg: 'lot',
    shot: 'plow',
  }),
  c(4, 'Onésime Petitpas', 'boude', 9, 'C', {
    build: '5 ft 6, 158 lb',
    born: 'Lac-qui-Boude, 1960',
    last: [43, 27, 31, 12],
    fact: 'That is a 6. His wife sewed it on upside down, and he will not tell her.',
    toby: 'But she could read the *card*.',
    mug: { skin: 2, head: 'round', hair: ['side', '#231a18'], eyes: 'open', brow: 0.35, nose: 'button', mouth: 'proud', beard: 'pencil' },
    bg: 'pines',
  }),
  c(5, 'Dewey Stannard', 'maybe', 17, 'RW', {
    build: '6 ft, 185 lb',
    born: 'Port Maybe, 1959',
    last: [44, 9, 8, 6120],
    cols: ['GP', 'G', 'A', 'MILES'],
    fact: 'Does not care for hockey. He likes the bus.',
    toby: 'You get a whole seat. You can put your *feet* up.',
    mug: { skin: 0, head: 'pear', hair: ['feather', '#b98d55'], eyes: 'half', look: [0.9, -0.3], nose: 'round', mouth: 'smirk', also: ['freckles'] },
    bg: 'bus',
  }),
  c(6, 'Walt Sippola', 'iron', 44, 'D', {
    build: '6 ft 3, 221 lb',
    born: 'Ironbed, 1954',
    last: [41, 2, 9, 71],
    fact: 'Has broken his nose four times, always on the same door.',
    toby: "Why doesn't he *open* it?",
    mug: {
      skin: 1,
      head: 'jaw',
      hair: ['crew', '#5a4028'],
      eyes: 'squint',
      brow: 0.2,
      nose: 'bent',
      mouth: 'flat',
      beard: 'chops',
      also: ['plaster', 'shiner'],
    },
    bg: 'room',
  }),
  c(7, 'Hector Soucis', 'boude', 31, 'G', {
    build: '5 ft 9, 151 lb',
    born: 'Lac-qui-Boude, 1957',
    last: [40, 26, 12, 2.9],
    fact: 'He worries. In 1985 he worried nine games in a row and won them all.',
    toby: "You'd be good in goal, June.",
    mug: { skin: 0, head: 'egg', hair: ['curl', '#3b2a20'], eyes: 'wide', brow: 1, nose: 'long', mouth: 'sad', hat: 'mask', also: ['sweat'] },
    bg: 'rink',
  }),
  c(8, 'Linwood Tate', 'upper', 10, 'C', {
    build: '6 ft 1, 192 lb',
    born: 'Upper Hand, 1958',
    last: [44, 31, 40, 18],
    fact: 'Sells insurance in the summer. Both his wingers have bought the one for teeth.',
    toby: "He's got all of *his*. I counted.",
    mug: {
      skin: 4,
      head: 'long',
      hair: ['crew', '#1a1413'],
      eyes: 'open',
      nose: 'wide',
      mouth: 'grin',
      teeth: '11111111',
      beard: 'pencil',
      tilt: 0.05,
    },
    bg: 'studio',
  }),
  c(9, 'Arvo Suolampi', 'stoves', 15, 'LW', {
    build: '5 ft 10, 178 lb',
    born: 'Three Stoves, 1961',
    last: [42, 14, 19, 22],
    fact: 'Has a twin brother in Lower Hand. To tell them apart, look at the ears.',
    toby: 'Now I need the other one. Or it only half works.',
    mug: { skin: 0, head: 'round', hair: ['bowl', '#d9bd7c'], eyes: 'open', nose: 'button', mouth: 'grin', teeth: '11110111', ears: 1.7 },
    bg: 'studio',
  }),
  c(10, 'Arvi Suolampi', 'lower', 15, 'LW', {
    build: '5 ft 10, 178 lb',
    born: 'Three Stoves, 1961',
    last: [42, 19, 14, 22],
    fact: 'He is the other one.',
    toby: 'See? *Ears.*',
    mug: { skin: 0, head: 'round', hair: ['bowl', '#d9bd7c'], eyes: 'open', nose: 'button', mouth: 'grin', teeth: '11110111', ears: 0.72 },
    bg: 'studio',
  }),
  c(31, 'Eddie Mulvehill', 'otto', 7, 'LW', {
    build: '5 ft 8, 170 lb',
    born: 'Saint Otto, 1962',
    last: [44, 38, 12, 40],
    fact: 'When he scores, he rings the team bell himself. He has asked for a louder bell.',
    toby: "That's what I'd do. That's *all* I'd do.",
    mug: {
      skin: 1,
      head: 'square',
      hair: ['curl', '#2b2422'],
      eyes: 'wide',
      brow: 0.3,
      nose: 'round',
      mouth: 'grin',
      teeth: '11001111',
      also: ['sweat'],
      tilt: -0.07,
    },
    bg: 'rink',
  }),
  c(12, 'Cas Dombeck', 'point', 3, 'D', {
    build: '6 ft, 208 lb',
    born: 'Point Taken, 1950',
    last: [39, 4, 17, 55],
    fact: 'Can name every lake he has fallen into. Allow an hour.',
    toby: "I haven't fallen in any yet.",
    mug: { skin: 1, head: 'jaw', hair: ['side', '#7b6a55'], eyes: 'open', nose: 'long', mouth: 'smirk', beard: 'handlebar', hat: 'toque', old: 0.6 },
    bg: 'pines',
  }),
  c(13, 'Gunnar Wickstad', 'modest', 21, 'RW', {
    build: '6 ft 1, 196 lb',
    born: 'Mount Modest, 1955',
    last: [44, 22, 20, 31],
    fact: 'Won a cow at the 1981 all-star game. She has her own season ticket.',
    toby: 'Does she get a seat, or does she *stand?*',
    mug: { skin: 0, head: 'long', hair: ['side', '#d1a860'], eyes: 'half', nose: 'bent', mouth: 'proud', beard: 'full' },
    bg: 'pines',
  }),
  c(14, 'Leroy Haverkamp', 'modest', 2, 'D', {
    build: '6 ft 7, 268 lb',
    born: 'Mount Modest, 1957',
    last: [44, 1, 6, 140],
    fact: 'The smallest of five brothers. The other four have to stay outdoors.',
    toby: "He wouldn't fit up our ladder.",
    mug: { skin: 1, head: 'pear', hair: ['crew', '#4b3524'], eyes: 'squint', nose: 'round', mouth: 'flat', beard: 'chops', hat: 'helmet', size: 1.3 },
    bg: 'rink',
  }),
  c(15, 'Vern Applequist', 'nearly', 8, 'C', {
    build: '5 ft 10, 174 lb',
    born: 'Nearly, 1954',
    last: [44, 21, 34, 14],
    fact: 'Has finished second in four leagues, two canoe races and a pie contest.',
    toby: "Somebody has to be. That's just counting.",
    mug: { skin: 0, head: 'egg', hair: ['thin', '#6a5338'], eyes: 'open', look: [-1, -0.1], brow: 0.4, nose: 'long', mouth: 'flat', beard: 'brush' },
    bg: 'studio',
  }),
  c(16, 'Cyrus Pettibone', 'nearly', 30, 'G', {
    build: '6 ft 2, 180 lb',
    born: 'Point Taken, 1958',
    last: [44, 13, 29, 5.9],
    fact: 'Keeps a photograph of every goal he has let in. He had to buy the house next door.',
    toby: "I bet he's got *doubles*.",
    mug: {
      skin: 2,
      head: 'long',
      hair: ['mullet', '#2b1d18'],
      eyes: 'wide',
      look: [0.6, -0.9],
      brow: 0.7,
      nose: 'long',
      mouth: 'o',
      beard: 'goatee',
      hat: 'mask',
    },
    bg: 'rink',
  }),
  c(17, 'Paavo Tuomikorpi', 'iron', 12, 'C', {
    build: '5 ft 9, 165 lb',
    born: 'Ironbed, 1963',
    last: [43, 18, 29, 10],
    fact: 'Talks to his skates before every game. This year they have started to listen.',
    toby: 'It works on Moose. Sometimes.',
    mug: { skin: 0, head: 'egg', hair: ['bowl', '#8a6a44'], eyes: 'half', look: [0.2, 1], nose: 'button', mouth: 'smirk', tilt: 0.12 },
    bg: 'room',
  }),
  c(18, 'Dale Hornbostel', 'maybe', 19, 'LW', {
    build: '6 ft, 188 lb',
    born: 'Port Maybe, 1960',
    last: [44, 16, 22, 2],
    fact: 'Held a door open for the referees in 1980. Two minutes, delay of game.',
    toby: "That's not fair. That's *manners*.",
    mug: { skin: 2, head: 'square', hair: ['mullet', '#6b4526'], eyes: 'open', brow: 0.8, nose: 'round', mouth: 'sad' },
    bg: 'rink',
  }),
  c(19, 'Bruno Fazzolini', 'cold', 27, 'RW', {
    build: '5 ft 8, 201 lb',
    born: 'Upper Hand, 1953',
    last: [40, 24, 9, 37],
    fact: 'Plays the rink organ between periods. He does not take off his gloves.',
    toby: 'You can tell. You can *really* tell.',
    mug: { skin: 2, head: 'round', hair: ['curl', '#1e1715'], eyes: 'shut', nose: 'wide', mouth: 'proud', beard: 'brush', tilt: -0.1 },
    bg: 'rink',
  }),
  c(20, 'Everett Loomis', 'little', 4, 'D', {
    build: '6 ft, 195 lb',
    born: 'Little Enough, 1948',
    last: [44, 5, 21, 8],
    fact: 'Always the last one out. He turns off every light in the rink but one.',
    toby: 'So people can find the door.',
    mug: { skin: 3, head: 'long', hair: ['crew', '#5d564f'], eyes: 'half', nose: 'wide', mouth: 'smirk', beard: 'full', old: 0.8 },
    bg: 'room',
  }),
  c(21, 'Pekka Pulkkila', 'point', 35, 'G', {
    build: '5 ft 10, 172 lb',
    born: 'Point Taken, 1962',
    last: [36, 18, 16, 3.3],
    fact: 'His mother knits the socks for the whole team. His are always done last.',
    toby: 'He only ever has *one*.',
    mug: {
      skin: 0,
      head: 'round',
      hair: ['feather', '#dcc490'],
      eyes: 'wide',
      brow: 0.3,
      nose: 'button',
      mouth: 'grin',
      teeth: '11111011',
      hat: 'toque',
      also: ['freckles'],
    },
    bg: 'studio',
  }),
  c(22, 'Desmond Larkspur', 'upper', 6, 'D', {
    build: '6 ft 2, 203 lb',
    born: 'Mount Modest, 1959',
    last: [37, 6, 18, 64],
    fact: 'In 1984 he skated off the ice, down the road and home. It had been that sort of night.',
    toby: "You'd need a *lot* of ice.",
    mug: { skin: 3, head: 'jaw', hair: ['mullet', '#1c1413'], eyes: 'half', look: [-0.9, 0], brow: -0.2, nose: 'wide', mouth: 'flat', hat: 'band' },
    bg: 'pines',
  }),
  c(23, 'Lucien Vadeboncoeur-Latulippe', 'boude', 20, 'LW', {
    build: '6 ft, 183 lb',
    born: 'Lac-qui-Boude, 1956',
    last: [44, 20, 26, 28],
    fact: 'His name does not fit on a sweater. He wears the rest of it on the sleeve.',
    toby: 'I can say it. I can say it *fast*.',
    mug: {
      skin: 1,
      head: 'pear',
      hair: ['side', '#4c3222'],
      eyes: 'open',
      nose: 'long',
      mouth: 'grin',
      teeth: '11111111',
      beard: 'handlebar',
      tilt: 0.06,
    },
    bg: 'studio',
  }),
  c(24, 'Chester Blandy', 'otto', 22, 'D', {
    build: '6 ft 1, 190 lb',
    born: 'Cold Supper, 1957',
    last: [44, 4, 23, 16],
    fact: 'Four goalies have asked him to stop humming. They were all on his team.',
    toby: "What's he *hum?*",
    mug: { skin: 1, head: 'egg', hair: ['thin', '#9a7c50'], eyes: 'half', look: [0.4, -1], brow: 0.5, nose: 'round', mouth: 'o' },
    bg: 'rink',
  }),
  c(25, 'Olaf Brattlund', 'stoves', 29, 'RW', {
    build: '5 ft 9, 176 lb',
    born: 'February 29, 1952',
    last: [44, 29, 17, 20],
    fact: 'Born on the 29th of February, 1952. He is eight.',
    toby: "I'm *older* than him. I'm older than a hockey player.",
    mug: {
      skin: 0,
      head: 'round',
      hair: ['curl', '#c79a55'],
      eyes: 'wide',
      brow: 0.2,
      nose: 'button',
      mouth: 'grin',
      teeth: '11100111',
      beard: 'stubble',
    },
    bg: 'studio',
  }),
  c(26, 'Emmett Finch', 'cold', 16, 'LW', {
    build: '6 ft, 187 lb',
    born: 'Saint Otto, 1960',
    last: [44, 33, 15, 26],
    fact: 'Eats a raw onion before every game. Nobody has checked him since 1981.',
    toby: 'I could do that. I could do a *whole* one.',
    mug: {
      skin: 1,
      head: 'jaw',
      hair: ['feather', '#6e3d22'],
      eyes: 'squint',
      brow: 0.6,
      nose: 'round',
      mouth: 'grin',
      teeth: '11011111',
      also: ['tears', 'red nose'],
    },
    bg: 'pines',
  }),
  c(27, 'Norm Applegarth', 'lower', 18, 'D', {
    build: '6 ft 1, 212 lb',
    born: 'Lower Hand, 1955',
    last: [44, 2, 7, 180],
    fact: 'Has spent nine hours in the penalty box since 1983. He has put up a shelf.',
    toby: "That's longer than *school*.",
    mug: {
      skin: 2,
      head: 'square',
      hair: ['crew', '#33251c'],
      eyes: 'half',
      brow: -0.3,
      nose: 'bent',
      mouth: 'smirk',
      beard: 'chops',
      also: ['scar', 'shiner'],
    },
    bg: 'rink',
  }),
  c(28, 'Carl Marchbanks', 'lower', 14, 'C', {
    build: '5 ft 10, 171 lb',
    born: 'Marrow, Mich., 1942',
    last: [40, 8, 30, 4],
    fact: 'Learned to skate in Marrow, Michigan. The rink is still there, sixty feet down.',
    toby: "That's *us*. He's fourteen and everything!",
    mug: { skin: 1, head: 'long', hair: ['thin', '#b9b0a0'], eyes: 'half', brow: 0.4, nose: 'long', mouth: 'proud', old: 1 },
    bg: 'pines',
  }),
  c(29, 'Phil Dorrance', 'maybe', 26, 'D', {
    build: '6 ft, 194 lb',
    born: 'Lower Hand, 1958',
    last: [43, 5, 12, 33],
    fact: 'This is Al. He drives the bus. Phil had gone for coffee.',
    toby: 'I like Al. He looks like he knows the way.',
    mug: { skin: 3, head: 'round', eyes: 'open', nose: 'round', mouth: 'grin', teeth: '11111111', beard: 'brush', hat: 'cap', old: 0.5 },
    bg: 'bus',
    shot: 'driver',
  }),
  c(30, 'Merle Dinsdale', 'modest', 24, 'RW', {
    build: '5 ft 10, 180 lb',
    born: 'Ironbed, 1959',
    last: [44, 13, 13, 13],
    fact: 'He has asked us to use his good side.',
    toby: "That's the *good* one?",
    mug: { skin: 1, hair: ['mullet', '#7d5a35'], ears: 1.15 },
    bg: 'studio',
    shot: 'back',
  }),
];
/** by its number: 1 to 10 and 12 to 31, there are thirty. Any other number is folded into the set */
export const cardOf = (n: number) => CARDS.find((k) => k.n === n) || CARDS[(((n - 1) % CARDS.length) + CARDS.length) % CARDS.length];
export const clubOf = (k: Card): Club => CLUBS[k.club];
export const LEAGUE = 'Iron & Timber Hockey League';

// ---- drawing
const paths = new Map<string, Path2D>(),
  path = (d: string) => {
    let p = paths.get(d);
    if (!p) paths.set(d, (p = new Path2D(d)));
    return p;
  };
const INKC = '#2b1a14';
/** a club's badge, r = half its size */
export function crest(g: G, x: number, y: number, r: number, id: ClubId, ring = true) {
  const k: Club = CLUBS[id],
    col = (s: string) => (s === 'a' ? k.a : s === 'b' ? k.b : k.w);
  g.save();
  g.translate(x, y);
  g.scale(r / 50, r / 50);
  if (ring) {
    dot(g, 0, 0, 64, k.w);
    dot(g, 0, 0, 60, k.b);
    dot(g, 0, 0, 55, k.a);
  }
  g.lineCap = g.lineJoin = 'round';
  for (const [s, d, w] of k.d) {
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = col(s);
      g.stroke(path(d));
    } else {
      g.fillStyle = col(s);
      g.fill(path(d));
    }
  }
  g.restore();
}
// prettier-ignore
const HEAD: Record<string, P2[]> = {
  round: [[0,-112],[58,-101],[89,-52],[92,4],[80,56],[48,94],[0,106]],
  long: [[0,-118],[50,-108],[75,-60],[77,6],[69,68],[42,114],[0,128]],
  square: [[0,-108],[62,-100],[84,-54],[86,8],[85,64],[56,101],[0,106]],
  egg: [[0,-118],[60,-106],[88,-48],[82,14],[62,68],[36,100],[0,111]],
  jaw: [[0,-106],[48,-98],[71,-54],[76,4],[87,60],[66,108],[0,121]],
  pear: [[0,-104],[46,-95],[69,-52],[80,4],[97,56],[68,101],[0,109]],
};
const TONE: [string, string, string, string][] = [
  ['#f1cba9', '#cf9470', '#df8f72', '#fbe3cc'],
  ['#e8ab84', '#bd7650', '#cf6b4d', '#f6cba9'],
  ['#d79d70', '#a76d45', '#b96a47', '#ecc195'],
  ['#94603f', '#653f29', '#87462f', '#b9835d'],
  ['#6a412b', '#452818', '#5d3020', '#8f6044'],
];
/** the photograph: 448 by 496, the head around (224, 214) */
function photo(g: G, k: Card) {
  const W = 448,
    H = 496,
    C = clubOf(k),
    r = rng(k.n * 97 + 3);
  g.save();
  box(g, 0, 0, W, H);
  g.clip();
  back(g, k, r);
  if (k.shot === 'plow') plow(g, C);
  else {
    const m = k.mug,
      z = m.size ?? 1;
    g.save();
    g.translate(224, 214 + (z > 1 ? 26 : 0));
    g.scale(z, z);
    if (k.shot === 'back') nape(g, k, C);
    else mug(g, k, C, r);
    g.restore();
  }
  /* light from the left, darker towards the edges */
  const v = g.createRadialGradient(180, 190, 120, 224, 260, 380);
  v.addColorStop(0, 'rgba(255,240,205,.1)');
  v.addColorStop(1, 'rgba(24,14,34,.34)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  g.restore();
}
function back(g: G, k: Card, r: ReturnType<typeof rng>) {
  const W = 448,
    H = 496,
    fill = (a: string, b: string, y0 = 0, y1 = H) => {
      const q = g.createLinearGradient(0, y0, 0, y1);
      q.addColorStop(0, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.fillRect(0, y0, W, y1 - y0);
    };
  if (k.bg === 'studio') {
    // prettier-ignore
    const [a, b] = [['#7fa5a6', '#3f6468'], ['#c7a26a', '#7d5c33'], ['#9a8fb0', '#54496e'], ['#b98a78', '#6f4439']][k.n % 4];
    fill(a, b);
    for (let i = 0; i < 46; i++) {
      const x = r() * W,
        y = r() * H,
        R = r.r(30, 120),
        q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, r() < 0.5 ? 'rgba(255,245,220,.13)' : 'rgba(20,20,40,.12)');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(x - R, y - R, R * 2, R * 2);
    }
  } else if (k.bg === 'rink') {
    fill('#22303c', '#3a4d59', 0, 230);
    for (let i = 0; i < 260; i++) {
      const y = r.r(10, 220),
        s = 5 + y * 0.03;
      oval(g, r() * W, y, s, s * 1.2, ['#8c5d46', '#b98f6b', '#6b4a3f', '#7f8f97', '#a9483a', '#c9a24c'][r.i(0, 5)] + '88');
    }
    g.fillStyle = '#dfe6e3';
    g.fillRect(0, 226, W, 78);
    g.fillStyle = '#c9402f';
    g.fillRect(0, 226, W, 9);
    g.fillStyle = '#d9b23c';
    g.fillRect(0, 288, W, 16);
    g.fillStyle = clubOf(k).a;
    g.globalAlpha = 0.6;
    for (const x of [-30, 330]) word(g, clubOf(k).town.toUpperCase(), x + 74, 262, 190, 30, FONT.ov, 800);
    g.globalAlpha = 1;
    fill('#e3eef0', '#b7ccd3', 304, H);
    // prettier-ignore
    line(g, [[-10, 420], [460, 380]], 12, 'rgba(190,60,50,.5)', false);
    // prettier-ignore
    for (let i = 0; i < 16; i++) line(g, [[r() * W, r.r(320, H)], [r() * W, r.r(320, H)]], 1.6, 'rgba(255,255,255,.6)');
  } else if (k.bg === 'pines') {
    fill('#e9c79a', '#c7d3cf', 0, 300);
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < 11; i++) {
        const x = (i / 10) * W + r.r(-22, 22),
          h = r.r(120, 210) * (l ? 1.1 : 0.8),
          y = l ? 330 : 296;
        g.fillStyle = l ? '#2c4a3e' : '#6d8a7c';
        g.beginPath();
        g.moveTo(x, y - h);
        for (let j = 1; j <= 5; j++) {
          g.lineTo(x + 8 + j * 9, y - h + (h * j) / 5);
          g.lineTo(x + 3 + j * 5, y - h + (h * j) / 5 - 4);
        }
        for (let j = 5; j >= 1; j--) {
          g.lineTo(x - 3 - j * 5, y - h + (h * j) / 5 - 4);
          g.lineTo(x - 8 - j * 9, y - h + (h * j) / 5);
        }
        g.fill();
      }
    fill('#f3f1ea', '#c5d4da', 318, H);
    // prettier-ignore
    for (let i = 0; i < 9; i++) line(g, [[r() * W, r.r(350, H)], [r() * W, r.r(350, H)]], 2, 'rgba(120,150,170,.4)');
  } else if (k.bg === 'bus') {
    fill('#b9c7c4', '#8f9c98');
    g.fillStyle = '#d8b04a';
    g.fillRect(0, 60, W, 330);
    g.fillStyle = '#8c3b2a';
    g.fillRect(0, 262, W, 26);
    for (let i = -1; i < 4; i++) {
      box(g, 14 + i * 138, 92, 118, 116, 16);
      g.fillStyle = '#34444a';
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = '#efe6cf';
      g.stroke();
      // prettier-ignore
      line(g, [[34 + i * 138, 190], [76 + i * 138, 104]], 10, 'rgba(255,255,255,.18)', false);
    }
    fill('#e8e6df', '#b9b9b4', 390, H);
  } else if (k.bg === 'room') {
    fill('#8e7458', '#5c4634');
    // prettier-ignore
    for (let i = 0; i < 9; i++) line(g, [[i * 56, 0], [i * 56, H]], 4, 'rgba(40,24,12,.35)', false);
    g.fillStyle = '#4a3626';
    g.fillRect(0, 96, W, 16);
    for (let i = 0; i < 5; i++) {
      // prettier-ignore
      line(g, [[50 + i * 92, 104], [50 + i * 92, 124], [62 + i * 92, 124]], 5, '#b9a88a');
      if (i % 2 === 0) {
        g.fillStyle = [C2(k, 0), C2(k, 1)][(i / 2) % 2];
        g.beginPath();
        // prettier-ignore
        spline(g, [[34 + i * 92, 122], [82 + i * 92, 122], [94 + i * 92, 250], [22 + i * 92, 254]], true);
        g.fill();
      }
    }
    const q = g.createRadialGradient(400, 20, 0, 400, 20, 330);
    q.addColorStop(0, 'rgba(255,214,130,.75)');
    q.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    dot(g, 400, 30, 15, '#fff3cf');
    // prettier-ignore
    line(g, [[400, 0], [400, 16]], 5, '#2c2018', false);
  } else {
    fill('#9fb4bf', '#dfe3df', 0, 270);
    fill('#f2f0e8', '#c3ccd2', 270, H);
    // prettier-ignore
    for (let i = 0; i < 4; i++) line(g, [[60 + i * 120, 300], [20 + i * 140, 420]], 5, 'rgba(230,190,70,.45)', false);
  }
}
const C2 = (k: Card, i: number) => (i ? clubOf(k).b : clubOf(k).a);
/** sweater and shoulders, seen from the front or the back */
function sweater(g: G, k: Card, C: Club, behind = false) {
  // prettier-ignore
  const p: P2[] = [[-52, 122], [-120, 146], [-186, 178], [-214, 260], [-236, 420], [236, 420], [214, 260], [186, 178], [120, 146], [52, 122]];
  g.beginPath();
  spline(g, p, true);
  g.fillStyle = C.a;
  g.fill();
  g.save();
  g.clip();
  /* yoke */
  g.beginPath();
  // prettier-ignore
  spline(g, [[-60, 110], [-130, 140], [-206, 178], [-230, 236], [-150, 196], [-66, 176], [0, 186], [66, 176], [150, 196], [230, 236], [206, 178], [130, 140], [60, 110]], true);
  g.fillStyle = C.b;
  g.fill();
  // prettier-ignore
  line(g, [[-232, 238], [-150, 198], [-66, 178], [0, 188], [66, 178], [150, 198], [232, 238]], 7, C.w);
  /* the arms begin here */
  for (const s of [-1, 1]) {
    // prettier-ignore
    line(g, [[s * 150, 200], [s * 138, 260], [s * 142, 420]], 4, 'rgba(10,6,14,.4)');
    // prettier-ignore
    line(g, [[s * 100, 230], [s * 116, 262], [s * 108, 300]], 4, 'rgba(10,6,14,.18)');
  }
  g.fillStyle = 'rgba(10,6,20,.2)';
  g.beginPath();
  // prettier-ignore
  spline(g, [[60, 130], [190, 180], [240, 260], [240, 430], [120, 430], [96, 260]], true);
  g.fill();
  if (behind) {
    g.fillStyle = C.w;
    word(g, k.name.split(' ').pop()!.toUpperCase(), 0, 200, 176, 34, FONT.ov, 800);
    g.lineWidth = 10;
    g.strokeStyle = C.b;
    g.font = `800 92px ${FONT.ov}`;
    g.strokeText(String(k.no), 0, 262);
    g.fillText(String(k.no), 0, 262);
  } else crest(g, 0, 262, 50, k.club, false);
  g.restore();
  g.beginPath();
  spline(g, p.slice(0, 5));
  spline(g, p.slice(5), false, true);
  g.lineWidth = 5;
  g.strokeStyle = INKC;
  g.stroke();
  if (!behind) {
    /* collar and laces */
    g.beginPath();
    // prettier-ignore
    spline(g, [[-54, 116], [-44, 150], [0, 192], [44, 150], [54, 116], [34, 126], [0, 160], [-34, 126]], true);
    g.fillStyle = C.w;
    g.fill();
    g.lineWidth = 4;
    g.stroke();
    // prettier-ignore
    for (let i = 0; i < 3; i++) line(g, [[-12 + i * 2, 158 + i * 9], [12 - i * 2, 166 + i * 9]], 3.4, INKC, false);
  } else {
    g.beginPath();
    // prettier-ignore
    spline(g, [[-56, 112], [-40, 136], [0, 144], [40, 136], [56, 112], [40, 120], [0, 126], [-40, 120]], true);
    g.fillStyle = C.w;
    g.fill();
    g.lineWidth = 4;
    g.stroke();
  }
}
// prettier-ignore
const mirror = (p: P2[]): P2[] => [...p, ...p.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])];
function mug(g: G, k: Card, C: Club, r: ReturnType<typeof rng>) {
  const m = k.mug,
    [skin, sh, blush, hi] = TONE[m.skin ?? 1],
    H = HEAD[m.head || 'round'],
    out = mirror(H),
    [hs, hc] = m.hair || ['bald', '#5a4028'],
    chin = H[6][1],
    wide = H[4][0],
    top = H[0][1];
  const shadeH = 'rgba(20,8,10,.28)';
  /* long hair hangs behind everything */
  if (hs === 'mullet' || (hs === 'feather' && !m.hat)) {
    g.beginPath();
    const y = hs === 'mullet' ? 158 : 84;
    // prettier-ignore
    spline(g, [[-70, -60], [-104, 0], [-108, y * 0.7], [-86, y], [-40, y - 14], [40, y - 14], [86, y], [108, y * 0.7], [104, 0], [70, -60]], true);
    g.fillStyle = hc;
    g.fill();
    g.fillStyle = shadeH;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = INKC;
    g.stroke();
  }
  if (hs === 'curl' && !m.hat)
    for (let i = 0; i < 15; i++) {
      const a = PI + (i / 14) * PI;
      dot(g, Math.cos(a) * 96, -34 + Math.sin(a) * 90 + Math.abs(i - 7) * 4, 24, INKC);
      dot(g, Math.cos(a) * 96, -34 + Math.sin(a) * 90 + Math.abs(i - 7) * 4, 20.5, hc);
    }
  /* neck */
  g.beginPath();
  g.moveTo(-46, 60);
  g.quadraticCurveTo(-44, 120, -62, 146);
  g.lineTo(0, 190);
  g.lineTo(62, 146);
  g.quadraticCurveTo(44, 120, 46, 60);
  g.closePath();
  g.fillStyle = sh;
  g.fill();
  g.lineWidth = 4.5;
  g.strokeStyle = INKC;
  g.stroke();
  if (k.shot === 'driver') parka(g);
  else sweater(g, k, C);
  g.save();
  g.translate(0, 90);
  g.rotate(m.tilt || 0);
  g.translate(0, -90);
  /* ears */
  const e = m.ears ?? 1;
  if (!(m.hat === 'helmet' || m.hat === 'toque') || e > 1.2)
    for (const s of [-1, 1]) {
      const x = s * (H[3][0] + 6 * e);
      g.beginPath();
      // prettier-ignore
      spline(g, [[x - s * 14, -20], [x + s * 10 * e, -30 * e], [x + s * 20 * e, -8 * e], [x + s * 8 * e, 22 * e], [x - s * 12, 22]], true);
      g.fillStyle = s < 0 ? skin : sh;
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = INKC;
      g.stroke();
      // prettier-ignore
      line(g, [[x + s * 2, 8 * e], [x + s * 10 * e, -4], [x + s * 6 * e, -16 * e]], 2.6, sh === skin ? INKC : s < 0 ? sh : INKC);
    }
  /* the head */
  g.beginPath();
  spline(g, out, true);
  g.fillStyle = skin;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = sh;
  g.beginPath();
  // prettier-ignore
  spline(g, [[wide - 26, -110], [wide - 34, -30], [wide - 26, 30], [wide - 46, 80], [10, chin - 6], [0, chin + 30], [130, chin + 20], [130, -110]], true);
  g.globalAlpha = 0.62;
  g.fill();
  g.globalAlpha = 0.5;
  oval(g, -40, -66, 34, 18, hi, -0.5);
  g.globalAlpha = 0.42;
  for (const s of [-1, 1]) oval(g, s * 48, 30, 24, 17, blush);
  g.globalAlpha = 1;
  if (m.beard === 'stubble') {
    for (let i = 0; i < 210; i++) {
      const x = r.r(-1, 1) * wide,
        y = r.r(34, chin);
      if (Math.hypot(x / wide, (y - 40) / (chin - 36)) > 0.52) dot(g, x, y, r.r(0.8, 1.8), 'rgba(50,34,26,.5)');
    }
  }
  if (m.also?.includes('freckles'))
    for (let i = 0; i < 34; i++) dot(g, (r() < 0.5 ? -1 : 1) * r.r(18, 68), r.r(2, 36), r.r(1.4, 2.8), 'rgba(150,80,40,.5)');
  if (m.also?.includes('shiner')) {
    g.globalAlpha = 0.5;
    oval(g, 36, -2, 25, 19, '#5a3a6a');
    g.globalAlpha = 1;
  }
  g.restore();
  if (m.beard === 'full') {
    // prettier-ignore
    const p: P2[] = [[-wide - 2, -6], [-wide - 7, 48], [-wide * 0.72, chin * 0.86], [-20, chin + 24], [20, chin + 24], [wide * 0.72, chin * 0.86], [wide + 7, 48], [wide + 2, -6], [wide - 22, 26], [38, 40], [0, 34], [-38, 40], [-wide + 22, 26]];
    g.beginPath();
    spline(g, p, true);
    g.fillStyle = hc;
    g.fill();
    for (let i = 0; i < 46; i++) {
      const x = r.r(-1, 1) * wide * 0.86,
        y = r.r(54, chin + 6);
      // prettier-ignore
      line(g, [[x, y], [x * 1.05 + r.r(-3, 3), y + r.r(10, 18)]], 2.2, i % 2 ? 'rgba(20,8,6,.35)' : 'rgba(255,235,200,.3)');
    }
    g.beginPath();
    spline(g, p, true);
    g.lineWidth = 4;
    g.strokeStyle = INKC;
    g.stroke();
  }
  g.beginPath();
  spline(g, out, true);
  g.lineWidth = 5;
  g.strokeStyle = INKC;
  g.stroke();
  if (m.beard === 'full') {
    g.beginPath();
    // prettier-ignore
    spline(g, [[-wide - 2, -6], [-wide - 7, 48], [-wide * 0.72, chin * 0.86], [-20, chin + 24], [20, chin + 24], [wide * 0.72, chin * 0.86], [wide + 7, 48], [wide + 2, -6]]);
    g.stroke();
    oval(g, 0, chin * 0.9, wide * 0.7, 15, hc);
  }
  if (m.beard === 'chops')
    for (const s of [-1, 1]) {
      g.beginPath();
      // prettier-ignore
      spline(g, [[s * (H[2][0] + 2), -44], [s * (H[3][0] - 13), -26], [s * (wide - 21), 24], [s * (wide - 40), 52], [s * (wide - 36), 72], [s * (wide - 9), 68], [s * (wide + 3), 34], [s * (H[3][0] + 3), -8]], true);
      g.fillStyle = hc;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = INKC;
      g.stroke();
    }
  /* age */
  if (m.old) {
    g.globalAlpha = 0.25 + 0.35 * m.old;
    // prettier-ignore
    for (const y of [-62, -50]) line(g, [[-34, y + 3], [0, y - 1], [34, y + 3]], 2.4, INKC);
    for (const s of [-1, 1]) {
      // prettier-ignore
      line(g, [[s * 54, -12], [s * 64, -18]], 2, INKC);
      // prettier-ignore
      line(g, [[s * 54, -6], [s * 66, -5]], 2, INKC);
      // prettier-ignore
      line(g, [[s * 22, 34], [s * 38, 48], [s * 40, 62]], 2.4, INKC);
    }
    g.globalAlpha = 1;
  }
  face(g, m, hc, sh, chin);
  /* hair in front, or something on it */
  if (m.hat !== 'helmet' && m.hat !== 'toque' && m.hat !== 'cap') hairOn(g, hs, hc, H, r);
  if (m.hat) hat(g, m.hat, C, H, k);
  void top;
  g.restore();
}
function face(g: G, m: Mug, hc: string, sh: string, chin: number) {
  const ex = 33,
    ey = -16,
    [lx, ly] = m.look || [0, 0],
    kind = m.eyes || 'open';
  for (const s of [-1, 1]) {
    const x = s * ex;
    if (kind === 'shut') {
      // prettier-ignore
      line(g, [[x - 15, ey - 2], [x, ey + 7], [x + 15, ey - 2]], 4.4, INKC);
    } else {
      const h = { open: 10.5, half: 9, wide: 14, squint: 5.2 }[kind],
        w = kind === 'wide' ? 16 : 17;
      g.save();
      g.beginPath();
      g.ellipse(x, ey, w, h, 0, 0, TAU);
      g.fillStyle = '#fbf3e4';
      g.fill();
      g.clip();
      dot(g, x + lx * 8, ey + ly * h * 0.6 + (kind === 'squint' ? 1 : 0), kind === 'wide' ? 6 : 7, '#38251c');
      dot(g, x + lx * 8 - 2.4, ey + ly * h * 0.6 - 2.6, 2.1, '#fff');
      if (kind === 'half') {
        g.fillStyle = sh;
        g.fillRect(x - 20, ey - 14, 40, 12.5);
        // prettier-ignore
        line(g, [[x - 20, ey - 1.6], [x + 20, ey - 1.6]], 3, INKC, false);
      }
      g.restore();
      g.beginPath();
      g.ellipse(x, ey, w, h, 0, PI * 1.04, PI * 1.96);
      g.lineWidth = 4.4;
      g.strokeStyle = INKC;
      g.stroke();
      g.beginPath();
      g.ellipse(x, ey, w, h, 0, PI * 0.12, PI * 0.88);
      g.lineWidth = 1.8;
      g.stroke();
      // prettier-ignore
      if (kind === 'half' || m.old) line(g, [[x - 12, ey + 15], [x, ey + 18], [x + 12, ey + 15]], 2, 'rgba(43,26,20,.5)');
    }
    const b = m.brow ?? 0,
      up = { open: 0, half: 1, wide: -7, shut: -1, squint: 5 }[kind];
    // prettier-ignore
    line(g, [[x - s * 19, ey - 23 + up - b * 11], [x - s * 2, ey - 27 + up], [x + s * 21, ey - 20 + up + b * 6]], 8.5, hc === '#d9bd7c' || hc === '#dcc490' ? '#a98a52' : hc);
    // prettier-ignore
    line(g, [[x - s * 19, ey - 19 + up - b * 11], [x - s * 2, ey - 23 + up], [x + s * 21, ey - 17 + up + b * 6]], 2, 'rgba(43,26,20,.55)');
  }
  if (m.also?.includes('tears')) for (const s of [-1, 1]) (oval(g, s * 45, 4, 4.5, 7, '#bfe0ea'), oval(g, s * 47, 17, 3.4, 5.4, '#bfe0ea'));
  /* mouth before moustache, nose on top of it */
  const my = chin * 0.55 + 4;
  mouth(g, m, my, sh);
  const n = m.nose || 'round',
    red = m.also?.includes('red nose');
  const tip = { round: 30, long: 37, bent: 31, button: 22, wide: 28 }[n],
    w = { round: 19, long: 15, bent: 17, button: 12, wide: 25 }[n];
  // prettier-ignore
  if (n === 'bent') line(g, [[8, -18], [2, -4], [15, 8], [11, 20]], 4, INKC);
  else if (n === 'long') line(g, [[7, -16], [12, 6], [16, 24]], 3.6, INKC);
  g.globalAlpha = 0.95;
  oval(g, 1, tip - 5, w, w * 0.72, red ? '#d9694c' : sh);
  g.globalAlpha = 0.85;
  oval(g, -2.5, tip - 8, w * 0.74, w * 0.5, red ? '#e88a6a' : TONE[m.skin ?? 1][0]);
  g.globalAlpha = 1;
  // prettier-ignore
  line(g, [[-w * 1.02, tip - 6], [-w * 0.9, tip + 3], [-w * 0.45, tip + 2], [0, tip + 7], [w * 0.45, tip + 2], [w * 0.9, tip + 3], [w * 1.02, tip - 6]], 3.8, INKC);
  if (m.also?.includes('plaster')) {
    g.save();
    g.translate(2, 6);
    g.rotate(-0.18);
    box(g, -23, -8, 46, 16, 7);
    g.fillStyle = '#e9c69c';
    g.fill();
    g.lineWidth = 2.4;
    g.strokeStyle = INKC;
    g.stroke();
    g.restore();
  }
  if (m.also?.includes('scar')) {
    // prettier-ignore
    line(g, [[-62, 14], [-44, 40]], 3, '#a8513c', false);
    // prettier-ignore
    for (let i = 0; i < 4; i++) line(g, [[-64 + i * 5 + 1, 24 + i * 6 - 4], [-55 + i * 5, 18 + i * 6]], 2, INKC, false);
  }
  // prettier-ignore
  if (m.also?.includes('sweat')) for (const [x, y] of [[-66, -58], [62, -66], [70, -38]]) oval(g, x, y, 4.6, 8, '#cfe8ee');
  tache(g, m, my, hc, tip);
}
function mouth(g: G, m: Mug, y: number, sh: string) {
  const k = m.mouth || 'flat';
  if (k === 'grin') {
    const t = m.teeth || '11111111',
      W = 42;
    g.beginPath();
    g.moveTo(-W, y - 11);
    g.quadraticCurveTo(0, y + 1, W, y - 11);
    g.quadraticCurveTo(34, y + 27, 0, y + 29);
    g.quadraticCurveTo(-34, y + 27, -W, y - 11);
    g.closePath();
    g.fillStyle = '#4b1c1b';
    g.fill();
    g.save();
    g.clip();
    oval(g, 0, y + 28, 22, 10, '#b55a50');
    for (let i = 0; i < 8; i++) {
      if (t[i] === '0') continue;
      const x = -W + (i * W) / 4,
        d = Math.abs(i - 3.5) / 3.5;
      box(g, x + 0.8, y - 14, W / 4 - 1.2, 20 - d * 7, 2.5);
      g.fillStyle = '#fbf4e0';
      g.fill();
    }
    g.restore();
    g.lineWidth = 4;
    g.strokeStyle = INKC;
    g.stroke();
    // prettier-ignore
    for (const s of [-1, 1]) line(g, [[s * (W - 1), y - 18], [s * (W + 6), y - 10], [s * (W + 1), y - 3]], 3, INKC);
  } else if (k === 'o') {
    oval(g, 4, y + 4, 13, 15, INKC);
    oval(g, 4, y + 7, 8.5, 9.5, '#7a2f2a');
  } else {
    // prettier-ignore
    const p: P2[] =
      k === 'flat' ? [[-28, y + 2], [-4, y], [28, y + 3]]
      : k === 'smirk' ? [[-26, y + 5], [2, y + 7], [24, y - 2], [32, y - 10]]
      : k === 'sad' ? [[-25, y + 12], [0, y + 1], [25, y + 12]]
      : [[-36, y - 9], [-18, y + 6], [18, y + 6], [36, y - 9]];
    line(g, p, 4.6, INKC);
    // prettier-ignore
    line(g, [[-11, y + 17], [0, y + 19], [11, y + 17]], 3, sh);
    // prettier-ignore
    if (k === 'proud') for (const s of [-1, 1]) line(g, [[s * 34, y - 16], [s * 41, y - 9], [s * 37, y - 2]], 3, INKC);
  }
}
function tache(g: G, m: Mug, y: number, c: string, tip: number) {
  const top = tip + 8;
  const shape = (p: P2[], w = 3.4) => {
    g.beginPath();
    spline(g, p, true);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = w;
    g.strokeStyle = INKC;
    g.stroke();
  };
  const hairs = (n: number, W: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const x = -W + (2 * W * (i + 0.5)) / n;
      // prettier-ignore
      line(g, [[x * 0.9, top + 3], [x, top + h]], 1.8, i % 2 ? 'rgba(15,6,4,.35)' : 'rgba(255,240,210,.28)');
    }
  };
  // prettier-ignore
  if (m.beard === 'pencil') for (const s of [-1, 1]) line(g, [[s * 4, top + 2], [s * 18, top + 3], [s * 33, top + 9]], 4.6, c);
  else if (m.beard === 'brush' || m.beard === 'full') {
    // prettier-ignore
    shape([[-38, y - 2], [-24, top], [0, top - 2], [24, top], [38, y - 2], [18, y + 2], [0, y - 1], [-18, y + 2]]);
    hairs(13, 32, 13);
  } else if (m.beard === 'walrus') {
    // prettier-ignore
    shape([[-50, y + 30], [-46, y - 2], [-22, top - 2], [0, top + 1], [22, top - 2], [46, y - 2], [50, y + 30], [30, y + 20], [12, y + 13], [0, y + 9], [-12, y + 13], [-30, y + 20]]);
    hairs(17, 40, 26);
  } else if (m.beard === 'handlebar') {
    for (const s of [-1, 1]) {
      // prettier-ignore
      shape([[0, top + 1], [s * 22, top - 1], [s * 44, top + 12], [s * 62, top + 3], [s * 66, top - 14], [s * 58, top - 13], [s * 55, top - 2], [s * 44, top - 1], [s * 58, top + 14], [s * 44, top + 23], [s * 20, top + 17], [0, top + 11]]);
    }
  } else if (m.beard === 'goatee') {
    // prettier-ignore
    shape([[-19, y + 22], [0, y + 17], [19, y + 22], [13, y + 48], [0, y + 58], [-13, y + 48]]);
  }
}
function hairOn(g: G, s: string, c: string, H: P2[], r: ReturnType<typeof rng>) {
  const T = H[0][1],
    w1 = H[1][0],
    w2 = H[2][0],
    y2 = H[2][1];
  const shape = (p: P2[]) => {
    g.beginPath();
    spline(g, p, true);
    g.fillStyle = c;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = 'rgba(20,8,10,.22)';
    g.fillRect(w1 * 0.5, T - 40, 90, 140);
    for (let i = 0; i < 26; i++) {
      const x = r.r(-w2 - 6, w2 + 6);
      // prettier-ignore
      line(g, [[x * 0.7, T - 14], [x, T + 26], [x * 1.12, y2 + 40]], 2, i % 3 ? 'rgba(15,6,4,.22)' : 'rgba(255,235,195,.3)');
    }
    g.restore();
    g.beginPath();
    spline(g, p, true);
    g.lineWidth = 4.4;
    g.strokeStyle = INKC;
    g.stroke();
  };
  // prettier-ignore
  if (s === 'crew') shape([[-w2 - 1, y2 + 26], [-w2 - 6, y2 - 14], [-w1 - 4, T - 6], [-w1 * 0.4, T - 17], [w1 * 0.4, T - 17], [w1 + 4, T - 6], [w2 + 6, y2 - 14], [w2 + 1, y2 + 26], [w2 - 8, y2 - 2], [w1 - 4, T + 32], [0, T + 25], [-w1 + 4, T + 32], [-w2 + 8, y2 - 2]]);
  else if (s === 'side') shape([[-w2 - 3, y2 + 34], [-w2 - 10, y2 - 16], [-w1 - 4, T - 12], [-10, T - 28], [w1, T - 18], [w2 + 9, y2 - 14], [w2 + 3, y2 + 34], [w2 - 7, y2 + 4], [w1 - 2, T + 38], [8, T + 42], [-w1 + 8, T + 14], [-w2 + 12, T + 46], [-w2 + 6, y2 + 6]]);
  else if (s === 'bowl') shape([[-w2 - 10, y2 + 58], [-w2 - 14, y2 - 10], [-w1 - 8, T - 14], [0, T - 24], [w1 + 8, T - 14], [w2 + 14, y2 - 10], [w2 + 10, y2 + 58], [w2 - 8, y2 + 40], [w2 - 12, y2 + 8], [w1 - 12, T + 60], [0, T + 62], [-w1 + 12, T + 60], [-w2 + 12, y2 + 8], [-w2 + 8, y2 + 40]]);
  else if (s === 'feather') shape([[-w2 - 14, y2 + 62], [-w2 - 22, y2 + 10], [-w2 - 12, y2 - 26], [-w1, T - 16], [-6, T - 16], [0, T - 6], [6, T - 16], [w1, T - 16], [w2 + 12, y2 - 26], [w2 + 22, y2 + 10], [w2 + 14, y2 + 62], [w2 - 2, y2 + 30], [w2 - 14, y2 - 4], [w1 - 14, T + 36], [0, T + 14], [-w1 + 14, T + 36], [-w2 + 14, y2 - 4], [-w2 + 2, y2 + 30]]);
  else if (s === 'mullet') shape([[-w2 - 8, y2 + 60], [-w2 - 14, y2], [-w1 - 8, T - 12], [-24, T - 26], [-8, T - 16], [10, T - 28], [30, T - 18], [w1 + 8, T - 12], [w2 + 14, y2], [w2 + 8, y2 + 60], [w2 - 7, y2 + 12], [w1 - 4, T + 46], [22, T + 36], [6, T + 52], [-14, T + 36], [-w1 + 4, T + 48], [-w2 + 8, y2 + 12]]);
  else if (s === 'curl')
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 12; i++) {
        const a = PI * 1.08 + (i / 11) * PI * 0.84,
          R = j ? 0.84 : 1.05,
          x = Math.cos(a) * w2 * R,
          y = -34 + Math.sin(a) * (-T - 34) * R + (j ? 6 : 0);
        dot(g, x, y, 17, INKC);
        dot(g, x, y, 14, c);
        g.beginPath();
        g.arc(x - 1, y - 1, 7, 2.4, 5.6);
        g.lineWidth = 2.4;
        g.strokeStyle = 'rgba(255,230,190,.3)';
        g.stroke();
      }
  else if (s === 'thin') {
    // prettier-ignore
    for (const q of [-1, 1]) shape([[q * (w2 + 2), y2 + 34], [q * (w2 + 9), y2 - 2], [q * (w2 - 2), y2 - 26], [q * (w2 - 9), y2 - 8]]);
    // prettier-ignore
    for (let i = 0; i < 6; i++) line(g, [[-w2 + 4, y2 - 14 + i * 2], [-30, T - 10 + i * 5], [20, T - 8 + i * 6], [w2 - 8, y2 - 20 + i * 4]], 3.2, c);
    // prettier-ignore
    for (let i = 0; i < 3; i++) line(g, [[-w2 + 4, y2 - 14 + i * 4], [-30, T - 9 + i * 10], [20, T - 7 + i * 12], [w2 - 8, y2 - 18 + i * 8]], 1.3, INKC);
  }
}
function hat(g: G, s: string, C: Club, H: P2[], k: Card) {
  const T = H[0][1],
    w = H[2][0],
    y = H[2][1];
  const solid = (p: P2[], c: string, lw = 4.6) => {
    g.beginPath();
    spline(g, p, true);
    g.fillStyle = c;
    g.fill();
    g.lineWidth = lw;
    g.strokeStyle = INKC;
    g.stroke();
  };
  if (s === 'helmet') {
    // prettier-ignore
    for (const q of [-1, 1]) line(g, [[q * (w + 6), y + 30], [q * (w - 4), 60], [q * 34, H[6][1] + 3]], 6, INKC);
    // prettier-ignore
    for (const q of [-1, 1]) line(g, [[q * (w + 6), y + 30], [q * (w - 4), 60], [q * 34, H[6][1] + 3]], 3, '#e8e0cc');
    // prettier-ignore
    solid([[-w - 14, y + 62], [-w - 18, y - 4], [-w * 0.72, T - 22], [0, T - 34], [w * 0.72, T - 22], [w + 18, y - 4], [w + 14, y + 62], [w - 2, y + 56], [w - 4, y + 16], [w * 0.62, y + 4], [0, y - 2], [-w * 0.62, y + 4], [-w + 4, y + 16], [-w + 2, y + 56]], C.w);
    g.fillStyle = 'rgba(30,20,40,.16)';
    g.beginPath();
    // prettier-ignore
    spline(g, [[w * 0.3, T - 28], [w * 0.8, T - 14], [w + 14, y], [w + 10, y + 50], [w + 2, y + 10], [w * 0.5, y - 4]], true);
    g.fill();
    // prettier-ignore
    line(g, [[-w * 0.4, y - 6], [-w * 0.36, T - 6], [-w * 0.1, T - 26]], 3.4, 'rgba(40,24,20,.55)');
    // prettier-ignore
    line(g, [[w * 0.4, y - 6], [w * 0.36, T - 6], [w * 0.1, T - 26]], 3.4, 'rgba(40,24,20,.55)');
    for (const q of [-0.68, 0.68]) for (const d of [0, 14]) oval(g, q * w, T + 22 + d, 7, 3, 'rgba(40,24,20,.6)', q * 0.7);
    g.fillStyle = C.a;
    word(g, String(k.no), 0, T - 8, 40, 32, FONT.ov, 800);
  } else if (s === 'mask') {
    /* the face it wears at work, pushed up on top */
    g.save();
    g.translate(0, T - 12);
    // prettier-ignore
    solid([[0, -50], [50, -38], [66, 2], [48, 40], [0, 54], [-48, 40], [-66, 2], [-50, -38]], '#efe5cd');
    g.fillStyle = C.a;
    g.beginPath();
    // prettier-ignore
    spline(g, [[-58, -18], [-20, -14], [-8, 50], [-30, 48], [-62, 14]], true);
    g.fill();
    g.beginPath();
    // prettier-ignore
    spline(g, [[58, -18], [20, -14], [8, 50], [30, 48], [62, 14]], true);
    g.fillStyle = C.b;
    g.fill();
    for (const q of [-1, 1]) oval(g, q * 23, -4, 13, 8.5, '#241812', q * 0.18);
    for (let i = -1; i < 2; i++) oval(g, i * 13, 33, 3.4, 5, '#241812');
    oval(g, 0, 16, 4, 7, '#241812');
    g.beginPath();
    // prettier-ignore
    spline(g, [[0, -50], [50, -38], [66, 2], [48, 40], [0, 54], [-48, 40], [-66, 2], [-50, -38]], true);
    g.lineWidth = 4.4;
    g.strokeStyle = INKC;
    g.stroke();
    g.restore();
    // prettier-ignore
    line(g, [[-w - 2, y + 26], [-w + 2, T + 40], [-54, T - 6]], 5, '#3a2a20');
    // prettier-ignore
    line(g, [[w + 2, y + 26], [w - 2, T + 40], [54, T - 6]], 5, '#3a2a20');
  } else if (s === 'toque') {
    // prettier-ignore
    solid([[-w - 8, y + 18], [-w - 2, T + 4], [-w * 0.5, T - 44], [0, T - 56], [w * 0.5, T - 44], [w + 2, T + 4], [w + 8, y + 18]], C.a);
    g.save();
    g.clip();
    g.fillStyle = C.b;
    g.fillRect(-120, T - 20, 240, 15);
    g.fillStyle = C.w;
    g.fillRect(-120, T - 3, 240, 9);
    // prettier-ignore
    for (let i = -10; i < 11; i++) line(g, [[i * 7, T - 56], [i * 11, y + 20]], 2, 'rgba(10,5,20,.22)', false);
    g.restore();
    // prettier-ignore
    line(g, [[-w - 8, y + 18], [-w - 2, T + 4], [-w * 0.5, T - 44], [0, T - 56], [w * 0.5, T - 44], [w + 2, T + 4], [w + 8, y + 18]], 4.6, INKC);
    // prettier-ignore
    solid([[-w - 13, y + 24], [-w - 11, y - 8], [0, y - 20], [w + 11, y - 8], [w + 13, y + 24], [0, y + 12]], C.w);
    // prettier-ignore
    for (let i = -9; i < 10; i++) line(g, [[i * 9.4, y - 12 + Math.abs(i) * 0.9], [i * 9.9, y + 12 + Math.abs(i) * 1]], 2.4, 'rgba(60,40,30,.35)', false);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      // prettier-ignore
      line(g, [[0, T - 62], [Math.cos(a) * 21, T - 62 + Math.sin(a) * 21]], 8, i % 3 ? C.b : C.w);
    }
  } else if (s === 'band') {
    // prettier-ignore
    solid([[-w - 9, y + 12], [-w - 6, y - 12], [0, y - 26], [w + 6, y - 12], [w + 9, y + 12], [0, y]], C.w);
    // prettier-ignore
    line(g, [[-w - 4, y + 1], [0, y - 13], [w + 4, y + 1]], 5, C.b);
  } else if (s === 'cap') {
    // prettier-ignore
    solid([[-w - 10, y + 6], [-w - 20, T + 10], [-60, T - 34], [0, T - 40], [60, T - 34], [w + 20, T + 10], [w + 10, y + 6]], '#2f3f52');
    // prettier-ignore
    solid([[-w - 7, y + 14], [-w - 6, y - 14], [0, y - 24], [w + 6, y - 14], [w + 7, y + 14], [0, y + 2]], '#1b2530');
    // prettier-ignore
    solid([[-w + 2, y + 10], [0, y - 2], [w - 2, y + 10], [w * 0.7, y + 27], [0, y + 32], [-w * 0.7, y + 27]], '#141a22');
    // prettier-ignore
    solid([[-14, T + 2], [0, T - 14], [14, T + 2], [9, T + 22], [-9, T + 22]], '#d9b04a', 3);
  }
}
/** Al does not play. He has a parka and a coffee of his own */
function parka(g: G) {
  g.beginPath();
  // prettier-ignore
  spline(g, [[-52, 122], [-120, 146], [-190, 180], [-220, 262], [-236, 420], [236, 420], [220, 262], [190, 180], [120, 146], [52, 122]], true);
  g.fillStyle = '#5a6a45';
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = INKC;
  g.stroke();
  // prettier-ignore
  line(g, [[0, 180], [2, 420]], 6, INKC, false);
  // prettier-ignore
  for (const y of [220, 262]) line(g, [[-22, y], [18, y]], 7, '#c9a24c', false);
  /* a collar of something that was once an animal */
  const r = rng(6),
    tuft = (o: number, c: () => string) => {
      for (let i = 0; i < 60; i++) {
        const a = PI * 0.01 + (i / 59) * PI * 0.98,
          x = Math.cos(a) * 82,
          y = 112 + Math.sin(a) * 56,
          t = a + r.r(-0.7, 0.7);
        // prettier-ignore
        line(g, [[x - Math.cos(t) * 13, y - Math.sin(t) * 13], [x + Math.cos(t) * (15 + r() * 7), y + Math.sin(t) * (15 + r() * 7)]], 9 + o, c());
      }
    };
  tuft(8, () => INKC);
  tuft(0, () => ['#cbb185', '#e3cda4', '#bfa272', '#efdfbf'][r.i(0, 3)]);
}
/** number 30, as he wished */
function nape(g: G, k: Card, C: Club) {
  const [, hc] = k.mug.hair!,
    [skin, sh] = TONE[k.mug.skin ?? 1],
    r = rng(5);
  sweater(g, k, C, true);
  g.beginPath();
  // prettier-ignore
  spline(g, [[-50, 40], [-52, 116], [-40, 132], [0, 138], [40, 132], [52, 116], [50, 40]], true);
  g.fillStyle = skin;
  g.fill();
  g.lineWidth = 4.6;
  g.strokeStyle = INKC;
  g.stroke();
  for (const s of [-1, 1]) {
    g.beginPath();
    // prettier-ignore
    spline(g, [[s * 80, -24], [s * 104, -32], [s * 108, -6], [s * 94, 26], [s * 78, 20]], true);
    g.fillStyle = s < 0 ? skin : sh;
    g.fill();
    g.stroke();
  }
  // prettier-ignore
  const hair: P2[] = [[0, -124], [60, -108], [94, -50], [92, 20], [84, 84], [62, 122], [24, 112], [0, 124], [-24, 112], [-62, 122], [-84, 84], [-92, 20], [-94, -50], [-60, -108]];
  g.beginPath();
  spline(g, hair, true);
  g.fillStyle = hc;
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 90; i++) {
    const a = r.r(-1, 1);
    // prettier-ignore
    line(g, [[a * 12 + 8, -84], [a * 78, -34 - Math.abs(a) * 20], [a * 92, 40], [a * 74, 128]], r.r(1.4, 3), i % 3 ? 'rgba(20,8,4,.26)' : 'rgba(255,225,170,.35)');
  }
  g.restore();
  g.beginPath();
  spline(g, hair, true);
  g.lineWidth = 5;
  g.stroke();
  /* where it swirls */
  g.beginPath();
  g.arc(8, -84, 9, 0.4, 5);
  g.lineWidth = 3;
  g.stroke();
}
/** it won its place */
function plow(g: G, C: Club) {
  g.save();
  g.translate(0, 26);
  const f = (p: P2[], c: string, lw = 5) => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.lineWidth = lw;
    g.lineJoin = 'round';
    g.strokeStyle = INKC;
    g.stroke();
  };
  oval(g, 250, 408, 220, 20, 'rgba(40,50,70,.3)');
  // prettier-ignore
  f([[250, 210], [420, 206], [436, 330], [240, 334]], '#8a5a2a');
  // prettier-ignore
  f([[262, 224], [408, 220], [416, 280], [262, 284]], '#6e4520', 3);
  // prettier-ignore
  f([[146, 128], [262, 118], [276, 338], [120, 342]], C.a);
  // prettier-ignore
  f([[92, 226], [150, 220], [150, 340], [86, 338]], C.a);
  // prettier-ignore
  f([[162, 146], [246, 139], [250, 212], [156, 216]], '#bcd6d8');
  // prettier-ignore
  line(g, [[176, 206], [206, 150]], 9, 'rgba(255,255,255,.6)', false);
  g.fillStyle = C.b;
  g.fillRect(150, 240, 118, 12);
  /* a scarf, because somebody cared */
  // prettier-ignore
  f([[142, 214], [270, 206], [272, 226], [144, 234]], C.w, 3.6);
  // prettier-ignore
  f([[232, 222], [258, 220], [266, 276], [238, 280]], C.w, 3.6);
  // prettier-ignore
  for (let i = 0; i < 4; i++) line(g, [[238 + i * 8, 278], [240 + i * 8, 290]], 3, C.b, false);
  crest(g, 340, 252, 24, 'little');
  dot(g, 204, 106, 15, INKC);
  dot(g, 204, 106, 11, '#ff9d3a');
  for (const [x, R] of [
    [176, 44],
    [366, 44],
  ] as P2[]) {
    dot(g, x, 356, R, INKC);
    dot(g, x, 356, R - 6, '#3a3432');
    dot(g, x, 356, 20, C.b);
    dot(g, x, 356, 7, INKC);
  }
  oval(g, 102, 262, 15, 17, INKC);
  oval(g, 102, 262, 11, 13, '#fff2c4');
  // prettier-ignore
  line(g, [[96, 306], [60, 312]], 12, INKC, false);
  g.beginPath();
  // prettier-ignore
  spline(g, [[70, 196], [24, 214], [8, 300], [26, 384], [74, 396], [52, 300]], true);
  g.fillStyle = C.b;
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = INKC;
  g.stroke();
  // prettier-ignore
  line(g, [[60, 210], [30, 236], [20, 300], [34, 370], [62, 386]], 6, 'rgba(255,255,255,.4)');
  // prettier-ignore
  for (const [x, y, R] of [[20, 402, 34], [62, 410, 26], [-6, 380, 30], [104, 414, 16], [2, 414, 40]] as [number, number, number][]) dot(g, x, y, R, '#fbfaf4');
  // prettier-ignore
  for (const [x, y] of [[96, 372], [70, 352], [120, 384], [46, 338]]) dot(g, x, y, 6, '#ffffff');
  g.restore();
}
/** knitted stripes like the socks */
function sock(g: G, x: number, y: number, w: number, h: number, C: Club) {
  g.save();
  box(g, x, y, w, h);
  g.clip();
  g.fillStyle = C.a;
  g.fillRect(x, y, w, h);
  // prettier-ignore
  const s: [number, number, string][] = [[0, 0.09, C.b], [0.09, 0.05, C.w], [0.86, 0.05, C.w], [0.91, 0.09, C.b]];
  for (const [a, b, q] of s) {
    g.fillStyle = q;
    g.fillRect(x, y + h * a, w, h * b);
  }
  g.lineWidth = 1.5;
  for (let j = 0; j < h; j += 7)
    for (let i = 0; i < w; i += 9) {
      g.strokeStyle = (i / 9) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.13)';
      g.beginPath();
      g.moveTo(x + i, y + j);
      g.lineTo(x + i + 4.5, y + j + 6);
      g.lineTo(x + i + 9, y + j);
      g.stroke();
    }
  g.restore();
}
/** what a pocket does to a card */
function wear(g: G, n: number, k: number) {
  const r = rng(n * 53 + 11);
  for (let i = 0; i < 70 * k; i++) {
    const s = r.i(0, 3),
      t = r(),
      a = r.r(0, 5),
      x = s === 0 ? a : s === 1 ? 500 - a : t * 500,
      y = s === 2 ? a : s === 3 ? 700 - a : t * 700;
    g.fillStyle = r() < 0.7 ? 'rgba(255,250,236,.55)' : 'rgba(90,60,30,.2)';
    g.fillRect(x - 2, y - 2, s < 2 ? r.r(2, 5) : r.r(4, 18), s < 2 ? r.r(4, 18) : r.r(2, 5));
  }
  // prettier-ignore
  for (const [x, y] of [[0, 0], [500, 0], [0, 700], [500, 700]]) {
    const q = g.createRadialGradient(x, y, 0, x, y, 30);
    q.addColorStop(0, 'rgba(240,228,200,.95)');
    q.addColorStop(1, 'rgba(240,228,200,0)');
    g.fillStyle = q;
    g.fillRect(x - 30, y - 30, 60, 60);
  }
  if (n % 3 === 0) {
    const y = r.r(120, 560),
      // prettier-ignore
      p: P2[] = [[500, y], [430, y - 26], [372, y - 70]];
    line(g, p, 5, 'rgba(255,250,235,.4)');
    line(g, p, 1.6, 'rgba(70,46,24,.45)');
  }
}
/** how long it lay in the lake: 0 dry, 1 all night */
function soak(g: G, n: number, k: number) {
  const r = rng(n * 17 + 5);
  g.fillStyle = `rgba(176,186,164,${0.32 * k})`;
  g.fillRect(0, 0, 500, 700);
  for (let i = 0; i < 5; i++) {
    const x = r() * 500,
      y = r() * 700,
      R = r.r(80, 240),
      q = g.createRadialGradient(x, y, R * 0.7, x, y, R);
    q.addColorStop(0, `rgba(210,214,190,${0.18 * k})`);
    q.addColorStop(0.93, `rgba(96,76,40,${0.24 * k})`);
    q.addColorStop(1, 'rgba(96,76,40,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 500, 700);
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * 500,
      y = r() * 700,
      a = r() * TAU,
      L = r.r(40, 170);
    // prettier-ignore
    const p: P2[] = [[x, y], [x + Math.cos(a) * L * 0.5 + r.r(-9, 9), y + Math.sin(a) * L * 0.5 + r.r(-9, 9)], [x + Math.cos(a) * L, y + Math.sin(a) * L]];
    line(g, p, 3.4, `rgba(255,255,248,${0.3 * k})`);
    // prettier-ignore
    line(g, p.map(([u, v]): P2 => [u + 2, v + 2]), 1.8, `rgba(50,50,40,${0.3 * k})`);
  }
  /* the dent of a spoke, and rust */
  // prettier-ignore
  line(g, [[70, 700], [250, 0]], 7, `rgba(60,46,30,${0.34 * k})`, false);
  // prettier-ignore
  line(g, [[76, 700], [256, 0]], 3, `rgba(255,250,235,${0.4 * k})`, false);
}
export interface CardLook {
  /** 0 to 1: a night in the lake */
  wet?: number;
}
/** the front of card number n, filling w by h */
export function cardArt(g: G, w: number, h: number, n: number, o: CardLook = {}) {
  const k = cardOf(n),
    C = clubOf(k);
  g.save();
  g.scale(w / 500, h / 700);
  box(g, 0, 0, 500, 700);
  g.clip();
  g.fillStyle = '#f0e6cd';
  g.fillRect(0, 0, 500, 700);
  /* the photograph in its frame */
  g.fillStyle = C.a;
  g.fillRect(18, 18, 464, 512);
  g.fillStyle = C.w;
  g.fillRect(23, 23, 454, 502);
  g.save();
  g.translate(26, 26);
  photo(g, k);
  g.restore();
  halftone(g, 26, 26, 448, 496, 5.2, 0.13, '30,14,50', 0.4);
  sock(g, 18, 526, 464, 156, C);
  crest(g, 432, 74, 40, k.club);
  /* where he plays, on a puck */
  oval(g, 78, 524, 56, 31, '#0f0c0b');
  g.fillStyle = '#0f0c0b';
  g.fillRect(22, 510, 112, 14);
  oval(g, 78, 510, 56, 31, '#322c2a');
  g.beginPath();
  g.ellipse(78, 510, 49, 25.5, 0, 0, TAU);
  g.lineWidth = 2;
  g.strokeStyle = 'rgba(255,240,210,.25)';
  g.stroke();
  g.fillStyle = '#f6edd8';
  word(g, k.pos, 78, 512, 76, 38, FONT.ov, 800);
  /* the name, on hockey tape */
  tape(g, 264, 588, 420, 66, -0.022, n, { cloth: true });
  g.save();
  g.translate(264, 588);
  g.rotate(-0.022);
  g.fillStyle = '#1d1a22';
  word(g, k.name, 0, 2, 384, 46, FONT.pen);
  g.restore();
  g.fillStyle = C.w;
  g.font = `800 27px ${FONT.ov}`;
  (g as any).letterSpacing = '2px';
  word(g, `${C.town} ${C.name}`.toUpperCase(), 250, 645, 420, 27, FONT.ov, 800);
  (g as any).letterSpacing = '0px';
  wear(g, n, 1);
  if (o.wet) soak(g, n, o.wet);
  g.restore();
}
const LONG: Record<string, string> = { C: 'Center', LW: 'Left wing', RW: 'Right wing', D: 'Defense', G: 'Goalie', LOT: 'Parking lot' };
/** three seasons: made up once from the last one, and always the same */
function seasons(k: Card) {
  const r = rng(k.n * 31 + 9),
    goalie = k.pos === 'G',
    fixed = !!k.cols || k.n === 27;
  return [2, 1, 0].map((back) => {
    const f = back && !fixed ? r.r(0.55, 1.15) : 1,
      v = k.last.map((x, i) =>
        !back || (fixed && (k.n === 27 || i !== 2))
          ? x
          : fixed
            ? Math.max(0, x - back)
            : i === 0
              ? Math.min(44, Math.round(44 * r.r(0.75, 1)))
              : goalie && i === 3
                ? x * r.r(0.9, 1.2)
                : Math.round(x * f),
      );
    if (goalie && back) v[2] = Math.max(0, v[0] - v[1] - r.i(0, 3));
    return [`${85 - back}-${86 - back}`, ...v.map((x, i) => (goalie && i === 3 ? x.toFixed(1) : String(x === 11 ? 12 : x)))];
  });
}
/** the back of card number n, printed in one colour and black */
export function cardBack(g: G, w: number, h: number, n: number, o: CardLook = {}) {
  const k = cardOf(n),
    C = clubOf(k),
    ink = '#2c241c',
    col = C.a === '#c99a2b' ? C.b : C.a,
    pale = '#dccfae';
  g.save();
  g.scale(w / 500, h / 700);
  box(g, 0, 0, 500, 700);
  g.clip();
  paper(g, 0, 0, 500, 700, n * 7 + 1, pale, 1.1);
  g.lineWidth = 5;
  g.strokeStyle = col;
  g.strokeRect(17, 17, 466, 666);
  /* number, name, place */
  g.fillStyle = col;
  g.fillRect(17, 17, 466, 106);
  oval(g, 74, 76, 44, 28, '#17120f');
  oval(g, 74, 68, 44, 28, '#2f2826');
  g.fillStyle = pale;
  word(g, String(k.n), 74, 70, 60, 40, FONT.ov, 800);
  word(g, k.name, 130, 53, 338, 40, FONT.cap, 400, 'left');
  word(g, `${LONG[k.pos]}, ${C.town} ${C.name}`, 131, 95, 338, 27, FONT.ov, 600, 'left');
  g.fillStyle = ink;
  g.font = `600 27px ${FONT.ov}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillText(k.build + '.', 34, 160);
  word(g, `Born ${k.born.startsWith('Feb') ? 'on' : 'in'} ${k.born}.`, 34, 184, 432, 27, FONT.ov, 600, 'left');
  /* what he did */
  const cols = ['SEASON', ...(k.cols || (k.pos === 'G' ? ['GP', 'W', 'L', 'AVG'] : ['GP', 'G', 'A', 'PIM']))],
    X = [34, 226, 296, 366, 464],
    y0 = 214;
  g.fillStyle = col;
  g.fillRect(28, y0, 444, 36);
  g.fillStyle = pale;
  cols.forEach((t, i) => word(g, t, X[i], y0 + 20, i ? 96 : 130, 26, FONT.ov, 800, i ? 'right' : 'left'));
  seasons(k).forEach((q, j) => {
    const y = y0 + 58 + j * 36;
    if (j % 2) {
      g.globalAlpha = 0.13;
      g.fillStyle = col;
      g.fillRect(28, y - 20, 444, 36);
      g.globalAlpha = 1;
    }
    g.fillStyle = ink;
    q.forEach((t, i) => word(g, t, X[i], y, i ? 100 : 130, 28, FONT.type, 700, i ? 'right' : 'left'));
  });
  /* one thing about him that is true */
  const fy = 382;
  box(g, 28, fy, 444, 290, 14);
  g.save();
  g.globalAlpha = 0.14;
  g.fillStyle = col;
  g.fill();
  g.restore();
  g.lineWidth = 3;
  g.strokeStyle = col;
  g.stroke();
  g.fillStyle = col;
  box(g, 44, fy - 16, 158, 34, 17);
  g.fill();
  g.fillStyle = pale;
  word(g, 'TRUE FACT', 123, fy + 2.5, 130, 25, FONT.ov, 800);
  g.save();
  g.translate(392, fy + 196);
  doodle(g, n, col, ink);
  g.restore();
  g.fillStyle = ink;
  g.font = `600 28px ${FONT.ov}`;
  fact(g, k.fact, 46, fy + 54);
  halftone(g, 0, 0, 500, 700, 4.6, 0.05, '40,20,10', 0.3);
  wear(g, n + 40, 0.7);
  if (o.wet) soak(g, n + 40, o.wet);
  g.restore();
}
/** the fact runs the full width above the little drawing and beside it */
function fact(g: G, t: string, x: number, y: number) {
  const words = t.split(' ');
  let l = '',
    j = 0;
  const wide = () => (j < 3 ? 412 : 250);
  for (const q of words) {
    const m = l ? l + ' ' + q : q;
    if (l && g.measureText(m).width > wide()) {
      para(g, l, x, y + j * 35, 999, 35);
      j++;
      l = q;
    } else l = m;
  }
  para(g, l, x, y + j * 35, 999, 35);
}
/** little drawings for the backs, in a square from -70 to 70: [filled or not, path] */
const DOODLES: Record<number, [number, string][]> = {
  1: [
    [1, 'M-62,24L-58,2L-34,-2L-20,-24L22,-24L36,-2L60,4L62,24Z'],
    [
      0,
      'M-62,24L-58,2L-34,-2L-20,-24L22,-24L36,-2L60,4L62,24ZM-26,-4L-15,-18L0,-18L0,-4ZM6,-18L18,-18L28,-4L6,-4ZM-52,26a13,13 0 1 0 26,0M26,26a13,13 0 1 0 26,0M-6,4C-2,16 12,16 16,4',
    ],
    [2, 'M4,6m-8,0a8,5 0 1 0 16,0a8,5 0 1 0 -16,0'],
    [0, 'M-8,-34L-14,-44M4,-34L4,-48M16,-34L22,-44'],
  ],
  2: [
    [1, 'M-60,30L-46,-20L-34,-14L-34,24L-46,34Z'],
    [
      0,
      'M-60,30L-46,-20L-34,-14L-34,24L-46,34ZM-34,10L-20,10M-20,22L-20,-12L-4,-12L6,-34L40,-34L44,22ZM10,-28L10,-12L34,-12L34,-28ZM-14,24a11,11 0 1 0 22,0M22,24a11,11 0 1 0 22,0',
    ],
    [0, 'M50,14C60,10 56,0 64,-2M52,22C62,22 62,12 70,12'],
  ],
  3: [
    [1, 'M-44,-34L44,-34L44,30L-44,30Z'],
    [0, 'M-44,-34L44,-34L44,30L-44,30ZM-34,-20L6,-20M-34,-8L20,-8M-34,4L-4,4M18,6L34,6L34,20L18,20ZM-20,30L-12,46L0,30'],
  ],
  4: [
    [1, 'M-24,30C-46,30 -46,-14 -14,-46L-2,-38C-14,-24 -18,-14 -18,-10C4,-20 18,30 -24,30Z'],
    [0, 'M-24,30C-46,30 -46,-14 -14,-46L-2,-38C-14,-24 -18,-14 -18,-10C4,-20 18,30 -24,30ZM-24,16C-34,12 -30,-2 -20,0C-10,2 -12,18 -24,16'],
    [0, 'M18,42L56,-30M50,-28C52,-38 62,-36 58,-24M52,-24C30,-60 10,-20 2,-34M30,44C40,52 52,40 46,30'],
  ],
  5: [
    [1, 'M-62,-20L54,-20C62,-20 64,-8 64,24L-62,24Z'],
    [
      0,
      'M-62,-20L54,-20C62,-20 64,-8 64,24L-62,24ZM-54,-12L-34,-12L-34,2L-54,2ZM-28,-12L-8,-12L-8,2L-28,2ZM-2,-12L18,-12L18,2L-2,2ZM26,-12L42,-12L42,22L26,22ZM-50,26a11,11 0 1 0 22,0M4,26a11,11 0 1 0 22,0',
    ],
    [2, 'M-18,-4m-5,0a5,5 0 1 0 10,0a5,5 0 1 0 -10,0'],
    [0, 'M-72,-8L-90,-8M-70,6L-84,6M-23,-22C-18,-14 -14,-16 -12,-20'],
  ],
  6: [
    [1, 'M-30,-52L26,-52L26,50L-30,50Z'],
    [0, 'M-30,-52L26,-52L26,50L-30,50ZM-20,-42L16,-42L16,-8L-20,-8ZM-20,4L16,4L16,40L-20,40ZM18,-2m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0'],
    [0, 'M34,-30L46,-38M36,-20L52,-20M34,-10L46,-2'],
  ],
  7: [
    [1, 'M-44,0C-62,0 -60,-26 -40,-24C-38,-46 -4,-46 0,-28C20,-42 44,-22 34,-8C48,0 38,14 26,10L-40,10C-50,10 -52,4 -44,0Z'],
    [
      0,
      'M-44,0C-62,0 -60,-26 -40,-24C-38,-46 -4,-46 0,-28C20,-42 44,-22 34,-8C48,0 38,14 26,10L-40,10C-50,10 -52,4 -44,0ZM-30,20L-36,36M-12,20L-18,36M6,20L0,36M24,20L18,36',
    ],
  ],
  8: [
    [
      1,
      'M-26,-30C-10,-42 -4,-28 2,-30C10,-32 20,-40 30,-28C40,-12 28,6 24,20C20,40 12,40 8,20C6,8 -2,8 -4,20C-8,40 -16,40 -20,20C-24,4 -40,-14 -26,-30Z',
    ],
    [
      0,
      'M-26,-30C-10,-42 -4,-28 2,-30C10,-32 20,-40 30,-28C40,-12 28,6 24,20C20,40 12,40 8,20C6,8 -2,8 -4,20C-8,40 -16,40 -20,20C-24,4 -40,-14 -26,-30Z',
    ],
    [0, 'M40,-40L52,-52M46,-26L62,-28M-40,-36L-52,-46'],
  ],
  9: [
    [1, 'M-62,-6C-76,-34 -48,-36 -46,-14C-46,-44 2,-44 2,-14C6,-36 32,-32 18,-6L2,2C2,40 -46,40 -46,2Z'],
    [
      0,
      'M-46,-10C-46,-44 2,-44 2,-10C2,40 -46,40 -46,-10ZM-46,-16C-52,-38 -76,-26 -60,-2L-46,4M2,-16C8,-38 32,-26 16,-2L2,4M-32,-4L-32,2M-12,-4L-12,2M-32,18C-26,24 -18,24 -12,18',
    ],
    [0, 'M40,-10L58,-10M52,-18L60,-10L52,-2'],
  ],
  10: [
    [1, 'M-22,-10C-22,-44 26,-44 26,-10C26,40 -22,40 -22,-10Z'],
    [
      0,
      'M-22,-10C-22,-44 26,-44 26,-10C26,40 -22,40 -22,-10ZM-22,-10C-30,-14 -30,2 -21,2M26,-10C34,-14 34,2 25,2M-8,-4L-8,2M12,-4L12,2M-8,18C-2,24 6,24 12,18',
    ],
    [0, 'M-44,-10L-62,-10M-54,-18L-62,-10L-54,-2'],
  ],
  31: [
    [1, 'M-34,22C-22,10 -28,-34 0,-36C28,-34 22,10 34,22Z'],
    [
      0,
      'M-34,22C-22,10 -28,-34 0,-36C28,-34 22,10 34,22ZM-7,24a7,7 0 1 0 14,0M0,-36L0,-46M-46,-6C-54,-14 -54,-28 -48,-36M46,-6C54,-14 54,-28 48,-36M-56,2C-70,-12 -68,-34 -60,-46M56,2C70,-12 68,-34 60,-46',
    ],
  ],
  12: [
    [1, 'M-58,20C-40,4 40,4 58,20C40,38 -40,38 -58,20Z'],
    [0, 'M-58,20C-40,4 40,4 58,20C40,38 -40,38 -58,20ZM-22,18C-24,-10 22,-10 20,18M-28,18C-14,24 12,24 26,18M0,-6L0,-14M-44,-2L-54,-10M44,-2L54,-10'],
    [2, 'M0,-20m-6,0a6,6 0 1 0 12,0a6,6 0 1 0 -12,0'],
  ],
  13: [
    [1, 'M-40,-14L30,-16C44,-16 46,4 40,18L-36,18C-44,10 -44,-4 -40,-14Z'],
    [
      0,
      'M-40,-14L30,-16C44,-16 46,4 40,18L-36,18C-44,10 -44,-4 -40,-14ZM-32,18L-32,42M-20,18L-20,42M24,18L24,42M36,18L36,42M-40,-12C-56,-18 -66,-12 -66,0C-66,12 -50,14 -42,4M-58,-14L-62,-26M-48,-14L-46,-26M-58,-2L-58,0M42,-10C54,-2 50,16 54,24',
    ],
    [2, 'M-10,-8C2,-14 10,-4 2,2C-6,8 -18,0 -10,-8ZM18,2C26,-2 32,6 24,10C16,14 12,6 18,2Z'],
  ],
  14: [
    [1, 'M-40,-4L-40,44L40,44L40,-4Z'],
    [0, 'M-54,2L-14,-28M54,2L16,-28M-40,-6L-40,44L40,44L40,-6M-10,44L-10,18L10,18L10,44M-30,8L-20,8L-20,20L-30,20ZM20,8L30,8L30,20L20,20Z'],
    [0, 'M-18,-26C-18,-56 18,-56 18,-26M-6,-40L-6,-38M6,-40L6,-38M-6,-30L6,-30'],
  ],
  15: [
    [1, 'M-22,-40L22,-40C22,-10 14,2 4,4L4,20L18,26L18,38L-18,38L-18,26L-4,20L-4,4C-14,2 -22,-10 -22,-40Z'],
    [
      0,
      'M-22,-40L22,-40C22,-10 14,2 4,4L4,20L18,26L18,38L-18,38L-18,26L-4,20L-4,4C-14,2 -22,-10 -22,-40ZM-22,-32C-46,-36 -40,0 -14,-6M22,-32C46,-36 40,0 14,-6M-8,-26C-6,-36 10,-34 7,-24C5,-18 -7,-16 -8,-9L9,-9',
    ],
  ],
  16: [
    [1, 'M-46,-26L6,-34L12,14L-40,22ZM-10,-6L44,-14L50,34L-4,42Z'],
    [0, 'M-46,-26L6,-34L12,14L-40,22ZM-10,-6L44,-14L50,34L-4,42ZM0,4L36,-2L40,24L4,30ZM8,20L20,8L32,22'],
    [2, 'M28,4m-4,0a4,4 0 1 0 8,0a4,4 0 1 0 -8,0'],
  ],
  17: [
    [1, 'M-40,-40L-16,-40L-14,-6L18,2C30,6 32,16 28,22L-40,22Z'],
    [
      0,
      'M-40,-40L-16,-40L-14,-6L18,2C30,6 32,16 28,22L-40,22ZM-14,-30L-22,-28M-14,-20L-22,-18M-13,-10L-22,-8M-46,34L34,34C42,34 42,28 38,26M-32,22L-32,34M14,22L14,34',
    ],
    [0, 'M36,-14C30,-20 32,-46 52,-46C74,-46 74,-18 52,-18L40,-8L42,-18M44,-36L60,-36M44,-28L56,-28'],
  ],
  18: [
    [1, 'M-34,-14C-20,-36 12,-30 14,-8L52,-14L50,4L14,8C10,30 -24,34 -34,12Z'],
    [
      0,
      'M-34,-14C-20,-36 12,-30 14,-8L52,-14L50,4L14,8C10,30 -24,34 -34,12C-38,4 -38,-6 -34,-14ZM-10,0m-10,0a10,10 0 1 0 20,0a10,10 0 1 0 -20,0M-34,-6C-54,-20 -60,10 -44,28M60,-22L72,-30M62,-8L76,-8',
    ],
  ],
  19: [
    [1, 'M-54,-2L54,-2L54,30L-54,30Z'],
    [
      0,
      'M-54,-2L54,-2L54,30L-54,30ZM-36,8L-36,30M-18,8L-18,30M0,8L0,30M18,8L18,30M36,8L36,30M-54,-2L-54,-40M-42,-2L-42,-50M-30,-2L-30,-36M30,-2L30,-36M42,-2L42,-50M54,-2L54,-40',
    ],
    [2, 'M-41,-1L-31,-1L-31,14L-41,14ZM-23,-1L-13,-1L-13,14L-23,14ZM13,-1L23,-1L23,14L13,14ZM31,-1L41,-1L41,14L31,14Z'],
  ],
  20: [
    [1, 'M-18,-20C-18,-46 18,-46 18,-20C18,-8 10,-6 9,6L-9,6C-10,-6 -18,-8 -18,-20Z'],
    [
      0,
      'M-18,-20C-18,-46 18,-46 18,-20C18,-8 10,-6 9,6L-9,6C-10,-6 -18,-8 -18,-20ZM-9,6L-9,18L9,18L9,6M-8,12L8,12M-5,18L5,24M-6,0L-4,-16L0,-10L4,-16L6,0',
    ],
    [0, 'M-34,-22L-46,-22M34,-22L46,-22M-28,-42L-36,-52M28,-42L36,-52M40,2C34,-6 28,2 38,6C30,14 42,16 42,8M40,2C48,-6 54,4 44,6C54,12 44,18 42,8'],
  ],
  21: [
    [1, 'M-20,-46L14,-46L12,4C12,14 40,16 42,30C42,44 0,44 -14,30C-22,22 -20,0 -20,-46Z'],
    [
      0,
      'M-20,-46L14,-46L12,4C12,14 40,16 42,30C42,44 0,44 -14,30C-22,22 -20,0 -20,-46ZM-20,-34L13,-34M-20,-26L13,-26M-20,-6L12,-6M-18,20C-6,18 2,28 0,38',
    ],
    [0, 'M-60,-20L-30,20M-60,20L-34,-16M-62,-24a5,5 0 1 0 4,2M-62,24a5,5 0 1 0 4,-2'],
  ],
  22: [
    [1, 'M6,-30L34,-50L62,-30L62,0L6,0Z'],
    [0, 'M0,-26L34,-50L68,-26M8,-30L8,0L60,0L60,-30M28,0L28,-18L42,-18L42,0'],
    [0, 'M-56,46C-40,30 -50,20 -30,16M-44,50C-30,36 -38,26 -20,22M-22,12C-6,8 -14,0 4,4M-12,20C2,16 -2,10 16,10'],
  ],
  23: [
    [1, 'M-24,-34L24,-34L58,20L42,32L26,10L26,44L-26,44L-26,10L-42,32L-58,20Z'],
    [
      0,
      'M-24,-34L24,-34L58,20L42,32L26,10L26,44L-26,44L-26,10L-42,32L-58,20ZM-10,-34C-8,-24 8,-24 10,-34M-20,-10L20,-10M-20,-2L20,-2M32,-6L48,20M40,-10L54,14',
    ],
  ],
  24: [
    [2, 'M-36,24m-9,0a9,7 0 1 0 18,0a9,7 0 1 0 -18,0M6,14m-9,0a9,7 0 1 0 18,0a9,7 0 1 0 -18,0M40,34m-8,0a8,6 0 1 0 16,0a8,6 0 1 0 -16,0'],
    [0, 'M-27,24L-27,-26L15,-36L15,14M-27,-14L15,-24M48,34L48,0C54,6 60,8 58,18'],
  ],
  25: [
    [1, 'M-46,6L46,6L46,40L-46,40Z'],
    [0, 'M-46,6L46,6L46,40L-46,40ZM-46,16C-36,26 -28,14 -20,20C-10,28 -4,14 4,20C14,28 20,14 28,20C36,26 40,18 46,18'],
    [0, 'M-38,6L-38,-10M-27,6L-27,-10M-16,6L-16,-10M-5,6L-5,-10M6,6L6,-10M17,6L17,-10M28,6L28,-10M39,6L39,-10'],
    [
      2,
      'M-38,-22C-32,-14 -44,-14 -38,-22M-27,-22C-21,-14 -33,-14 -27,-22M-16,-22C-10,-14 -22,-14 -16,-22M-5,-22C1,-14 -11,-14 -5,-22M6,-22C12,-14 0,-14 6,-22M17,-22C23,-14 11,-14 17,-22M28,-22C34,-14 22,-14 28,-22M39,-22C45,-14 33,-14 39,-22',
    ],
  ],
  26: [
    [1, 'M0,-24C-10,-14 -40,-10 -38,16C-36,38 36,38 38,16C40,-10 10,-14 0,-24Z'],
    [
      0,
      'M0,-24C-10,-14 -40,-10 -38,16C-36,38 36,38 38,16C40,-10 10,-14 0,-24ZM0,-24C-4,-34 -10,-40 -12,-46M0,-24C0,-34 2,-42 6,-48M0,-20C-16,0 -16,20 -8,32M0,-20C16,0 16,20 8,32M-6,36L-8,42M2,36L2,43M9,35L12,41',
    ],
    [0, 'M52,-20C60,-28 50,-34 58,-42M-52,-20C-60,-28 -50,-34 -58,-42'],
  ],
  27: [
    [1, 'M-56,10L56,10L56,18L-56,18Z'],
    [
      0,
      'M-56,10L56,10L56,18L-56,18ZM-44,18L-34,34M44,18L34,34M-46,10L-46,-18L-36,-18L-36,10M-34,10L-34,-26L-26,-26L-26,10M-24,10L-14,-16L-6,-13L-16,10',
    ],
    [0, 'M12,10L16,-8L38,-8L42,10M26,-8C26,-26 14,-26 12,-34M26,-14C32,-24 40,-22 42,-32M27,-8C28,-30 24,-38 28,-46'],
  ],
  28: [
    [1, 'M-48,20C-48,6 48,6 48,20C48,38 -48,38 -48,20Z'],
    [
      0,
      'M-48,20C-48,6 48,6 48,20C48,38 -48,38 -48,20ZM0,10L0,32M-30,12L-30,30M30,12L30,30M-66,-34C-54,-42 -46,-28 -34,-34C-22,-42 -14,-28 -2,-34C10,-42 18,-28 30,-34C42,-42 50,-28 64,-34',
    ],
    [
      0,
      'M-20,-4C-10,-12 2,-12 8,-4C2,4 -10,4 -20,-4ZM8,-4L16,-10L16,2ZM-12,-5L-12,-4M30,-14m-3,0a3,3 0 1 0 6,0a3,3 0 1 0 -6,0M36,-24m-2,0a2,2 0 1 0 4,0a2,2 0 1 0 -4,0',
    ],
  ],
  29: [
    [1, 'M-28,-10L24,-10L18,40L-22,40Z'],
    [
      0,
      'M-28,-10L24,-10L18,40L-22,40ZM-32,-18L28,-18L28,-10L-32,-10ZM-26,8L22,8M-24,24L20,24M-16,-28C-22,-36 -8,-40 -14,-50M2,-28C-4,-36 10,-40 4,-50',
    ],
  ],
  30: [
    [1, 'M-46,-18L-22,-18L-14,-32L14,-32L22,-18L46,-18L46,32L-46,32Z'],
    [
      0,
      'M-46,-18L-22,-18L-14,-32L14,-32L22,-18L46,-18L46,32L-46,32ZM0,6m-18,0a18,18 0 1 0 36,0a18,18 0 1 0 -36,0M0,6m-9,0a9,9 0 1 0 18,0a9,9 0 1 0 -18,0M30,-8L38,-8M-40,-24L-28,-24',
    ],
    [0, 'M-20,-46L-26,-56M0,-46L0,-60M20,-46L26,-56'],
  ],
};
function doodle(g: G, n: number, col: string, ink: string) {
  g.lineCap = g.lineJoin = 'round';
  g.save();
  g.scale(1.02, 1.02);
  for (const [k, d] of DOODLES[cardOf(n).n] || []) {
    if (k === 1) {
      g.save();
      g.translate(3, 3);
      g.globalAlpha = 0.5;
      g.fillStyle = col;
      g.fill(path(d));
      g.restore();
    } else if (k === 2) {
      g.fillStyle = ink;
      g.fill(path(d));
    } else {
      g.lineWidth = 3.6;
      g.strokeStyle = ink;
      g.stroke(path(d));
    }
  }
  g.restore();
}

// ---- in the world
/** the card as a texture, for the spokes of a bicycle or a pocket */
export const cardTex = (n: number, side: 'front' | 'back' = 'front', wet = 0) =>
  paint(`card ${n} ${side} ${wet}`, 300, 420, (g, w, h) => (side === 'front' ? cardArt : cardBack)(g, w, h, n, { wet }));
/** the card itself, life size (63 by 88 mm), standing on its lower edge, its face to +z. `bend` curls it, as a night in the lake does */
export function cardModel(n: number, o: { wet?: number; bend?: number; k?: number } = {}) {
  const W = 0.063,
    H = 0.088,
    bend = o.bend ?? (o.wet ? 0.5 : 0.08),
    geo = new THREE.PlaneGeometry(W, H, 6, 4).translate(0, H / 2, 0),
    p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, bend * 0.012 * ((p.getX(i) / (W / 2)) ** 2 + 0.5 * (p.getY(i) / H) ** 2));
  geo.computeVertexNormals();
  const g = new THREE.Group();
  for (const s of ['front', 'back'] as const) {
    const q = s === 'front' ? geo : geo.clone(),
      m = new THREE.MeshStandardMaterial({
        map: cardTex(n, s, o.wet || 0),
        roughness: o.wet ? 0.42 : 0.62,
        side: s === 'front' ? THREE.FrontSide : THREE.BackSide,
      });
    if (s === 'back') {
      const uv = q.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    }
    const e = new THREE.Mesh(q, m);
    e.castShadow = true;
    g.add(e);
  }
  g.scale.setScalar(o.k ?? 1);
  return g;
}
/** all of them on one sheet, for looking at */
export function cardSheet(cols: number, w: number, side: 'front' | 'back', from = 1, to = CARDS.length) {
  const h = w * 1.4,
    n = to - from + 1,
    [cv, g] = canvas(cols * (w + 8), Math.ceil(n / cols) * (h + 8));
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate((i % cols) * (w + 8), Math.floor(i / cols) * (h + 8));
    (side === 'front' ? cardArt : cardBack)(g, w, h, from + i);
    g.restore();
  }
  return cv;
}

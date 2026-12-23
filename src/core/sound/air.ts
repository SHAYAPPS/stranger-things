// What a place sounds like while nothing happens: a few loops that everybody shares (so that walking from one place into the next only moves their
// faders), and one small thing every now and then, never the same twice in a row, never when you expect it.
import type * as THREE from 'three';
import type { Sound } from '../sound';
import type { RoomName } from './rooms';
import { LOOPS } from './loops';
import { ALIVE } from './lamp';
import { LOOPTRIM } from './trims';

export type Place = {
  /** loops: a name, how loud it is here in LUFS, `wide` if it is all around you */ air?: string;
  /**
   * Small things now and then: an effect (or @cough and the like for somebody you do not see), how loud it arrives in LUFS, how far away it sounds in
   * metres, lowest and highest pitch
   */
  now?: string;
  /** and how long it is quiet between them, seconds. Usually 11 to 36 */ gap?: [number, number];
  /** which echo it has: rooms.ts */ room: RoomName;
  /** it is under the sky, and can be heard through the walls of the houses in it */ out?: boolean;
};
const HILL: [number, number] = [11, 36];
export const PLACES: Record<string, Place> = {
  silence: { room: 'none' },
  // ---- under the sky
  shore: {
    out: true,
    room: 'open',
    air: 'waves -34 wide, wind -42 wide, leaves -43 wide, birds -47 wide',
    now: 'loon -41 60 .95 1.06, gull -42 40 .9 1.1, fish -42 14 .8 1.2, pier -42 9 .85 1.15, hulls -44 16 .9 1.2, branch -46 18 .8 1.2, geese -45 70 .95 1.05',
  },
  /* wind from the northwest, and nobody on the water */
  shoregrey: {
    out: true,
    room: 'open',
    air: 'waves -32 wide, wind -36 wide, leaves -42 wide',
    now: 'gust -41 40 .8 1.1, gull -41 45 .9 1.05, buoy -43 60 .95 1, pier -42 9 .8 1, flagrope -43 40 .95 1.05, hulls -42 16 .85 1.1, branch -45 18 .8 1.1',
  },
  shoredawn: {
    out: true,
    room: 'open',
    air: 'waves -37 wide, chorus -42 wide, wind -46 wide',
    now: 'loon -41 60 .97 1.06, geese -43 70 .95 1.05, fish -42 14 .8 1.2, gull -43 40 .95 1.1, pier -44 9 .9 1.15, crow -46 50 .95 1.05, rowlock -45 50 .95 1.05',
  },
  shorenight: {
    out: true,
    room: 'open',
    air: 'waves -34 wide, wind -44 wide, crickets -42 wide',
    now: 'loon -40 60 .95 1.05, owl -44 40 .93 1.07, fish -42 14 .8 1.2, pier -43 9 .85 1.1, hulls -45 16 .9 1.1, buoy -46 60 .95 1, branch -46 18 .8 1.2',
  },
  fog: {
    out: true,
    room: 'woods',
    gap: [9, 30],
    air: 'waves -42 wide, drips -44 wide, wind -48 wide',
    now: 'foghorn -40 90 1 1, buoy -44 50 .95 1, drip -44 6 .8 1.2, hulls -44 14 .9 1.1, loon -46 80 .94 .98, gull -48 60 .85 .95',
  },
  dawn: {
    out: true,
    room: 'street',
    air: 'chorus -39 wide, wind -45 wide, traffic -48 wide',
    now: 'bottles -44 25 .95 1.05, thud -46 20 1.3 1.6, bark -46 50 .9 1.1, gull -46 60 .95 1.05, screendoor -46 35 .95 1.05, carpass -46 60 .95 1.05, crow -45 45 .95 1.05',
  },
  town: {
    out: true,
    room: 'street',
    air: 'birds -41 wide, traffic -40 wide, leaves -44 wide, wind -45 wide',
    now: 'bark -44 45 .85 1.15, kids -44 60 .95 1.05, carpass -42 40 .92 1.08, screendoor -44 30 .93 1.07, bikebell -45 35 .95 1.15, crow -45 40 .93 1.07, hammer -46 60 .9 1.1, flagrope -46 30 .95 1.05, whistle -48 45 .94 .98',
  },
  noon: {
    out: true,
    room: 'street',
    air: 'traffic -39 wide, leaves -42 wide, birds -46 wide, wind -46 wide',
    now: 'sweep -45 30 .8 .95, geese -44 80 .95 1.05, screendoor -44 30 .93 1.07, kids -44 60 .95 1.05, carpass -43 40 .92 1.08, hammer -45 60 .9 1.1, flagrope -45 30 .95 1.05, horn -48 80 .9 1.1',
  },
  dusk: {
    out: true,
    room: 'street',
    air: 'leaves -42 wide, wind -44 wide, traffic -44 wide, crickets -48 wide',
    now: 'screendoor -43 30 .93 1.07, kids -43 60 .95 1.05, bark -44 45 .85 1.15, bikebell -45 35 .95 1.15, carpass -44 45 .92 1.08, lampon -44 20 .97 1.03, swing -46 40 .9 1, cat -47 25 .9 1.1',
  },
  night: {
    out: true,
    room: 'street',
    air: 'crickets -39 wide, wind -43 wide, leaves -46 wide',
    now: 'bark -45 60 .8 1.05, owl -44 45 .93 1.07, train -45 90 .97 1.02, cat -46 25 .9 1.1, screendoor -46 40 .93 1.05, carpass -46 60 .92 1.05, signchain -45 15 .9 1.1, branch -46 16 .8 1.2',
  },
  rain: {
    out: true,
    room: 'street',
    gap: [12, 40],
    air: 'rain -34 wide, drips -42 wide, wind -46 wide',
    now: 'thunder -38 90 .7 1.1, carpass -42 40 1 1.2, awning -44 12 .9 1.1, drip -42 4 .7 1.2',
  },
  old: {
    out: true,
    room: 'street',
    air: 'birds -45 wide, wind -41 wide, waves -45 wide, leaves -46 wide',
    now: 'signchain -43 14 .9 1.1, screendoor -44 30 .9 1.05, flagrope -45 25 .95 1.05, hammer -45 60 .9 1.1, gull -44 50 .95 1.05, awning -45 14 .9 1.1',
  },
  /* the last evening of 1951. Everybody is up on the hill already, and somebody has forgotten a bicycle */
  sundown: {
    out: true,
    room: 'street',
    air: 'wind -42 wide, waves -42 wide, murmur -48, crickets -48 wide',
    now: 'hammer -43 60 .9 1.05, screendoor -43 25 .9 1, signchain -44 12 .9 1.1, kids -46 80 .95 1.02, bark -46 70 .8 1, hulls -44 25 .9 1.1, gust -44 30 .8 1',
  },
  fest: {
    out: true,
    room: 'street',
    gap: [5, 16],
    air: 'crowd -32 wide, kids -40 wide, wind -48 wide',
    now: 'laughs -38 12 .92 1.1, cheer -39 30 .95 1.05, ding -40 18 .9 1.1, hoop -40 9 .95 1.1, ooh -41 25 .95 1.05, balloon -43 6 .9 1.2, clap -42 25 .95 1.05, whistle -44 20 .97 1.03',
  },
  drivein: {
    out: true,
    room: 'open',
    gap: [8, 26],
    air: 'speakers -36 wide, crickets -42 wide, wind -48 wide',
    now: 'cardoor -42 25 .93 1.07, laughs -44 30 .95 1.05, kids -45 35 .95 1.05, horn -46 60 .9 1.1, moth -44 2 .9 1.1, pops -45 20 .95 1.05, start -45 45 .95 1.05',
  },
  /* outside, and nothing lives here any more */
  dead: {
    out: true,
    room: 'street',
    gap: [16, 45],
    air: 'wind -40 wide, hum -52',
    now: 'signchain -44 15 .75 .9, gust -42 30 .7 .9, creak -46 12 .6 .8',
  },
  // ---- under water
  deep: {
    out: true,
    room: 'drowned',
    gap: [6, 21],
    air: 'deep -32 wide',
    now: 'creak -40 20 .45 .65, bubble -40 5 .7 1.2, deepbell -40 60 .95 1, hull -40 12 .9 1.05, swish -42 9 .7 .9, signchain -44 14 .5 .6',
  },
  /* the hour in which it is all as it was, and none of it is */
  hour: {
    out: true,
    room: 'drowned',
    gap: [7, 24],
    air: 'deep -36 wide, murmur -47, clock -48',
    now: 'deepbell -38 40 .97 1, screendoor -44 25 .55 .62, kids -46 60 .6 .65, hull -42 12 .85 1, whistle -47 30 .5 .5',
  },
  /* every seat is taken, and nobody has gone home since 1951 */
  lyric: {
    room: 'drowned',
    gap: [6, 19],
    air: 'deep -35 wide, projector -46, murmur -46 wide',
    now: 'springs -42 12 .5 .65, ooh -42 14 .5 .56, laughs -45 16 .45 .5, pops -46 8 .4 .5, bubble -42 6 .7 1.1, hull -42 14 .9 1',
  },
  flood: {
    room: 'shaft',
    gap: [5, 17],
    air: 'stream -33 wide, turbine -40, drips -40',
    now: 'strain -40 16 .7 1, clank -41 20 .7 1.1, splash -40 9 .7 1, rumble -40 25 .9 1.1',
  },
  // ---- the works
  dam: {
    room: 'shaft',
    gap: [8, 28],
    air: 'turbine -32, tube -46, drips -42',
    now: 'clank -42 25 .7 1.1, drip -40 5 .7 1.1, strain -44 25 .7 .9, relay -44 6 .8 1.1, creak -44 14 .6 .9',
  },
  shaft: {
    room: 'shaft',
    gap: [9, 30],
    air: 'hall -36 wide, turbine -44, drips -38 wide',
    now: 'clank -42 40 .6 1, strain -43 30 .6 .9, gust -43 25 .7 .9, chain -44 12 .7 .9',
  },
  lift: { room: 'car', gap: [9, 24], air: 'lift -33, tube -46', now: 'clank -42 6 .8 1.1, chain -44 5 .8 1' },
  station: {
    room: 'shop',
    gap: [10, 32],
    air: 'hum -44, tube -44, whir -46, room -48 wide',
    now: 'relay -42 4 .8 1.2, creak -45 5 .8 1.1, static -46 4 .9 1.1, gust -46 20 .8 1, radiator -45 5 .95 1.05, chair -47 4 .9 1.1',
  },
  // ---- shops
  diner: {
    room: 'shop',
    gap: [4, 13],
    air: 'murmur -36 wide, grill -39, coffee -42, fan -46',
    now: 'cup -37 3 .9 1.15, plate -38 5 .9 1.1, cutlery -38 4 .92 1.1, ding -39 6 .98 1.02, spoon -41 3 .95 1.08, pour -41 4 .9 1.1, till -40 7 .97 1.03, spin -42 6 .95 1.05, laughs -42 7 .9 1.05, sit -42 3 .9 1.1',
  },
  hardware: {
    room: 'shop',
    gap: [9, 30],
    air: 'fan -42, tube -46, clock -48, room -48 wide',
    now: 'drawer -42 5 .9 1.1, keys -43 4 .95 1.05, ladder -43 6 .95 1.05, creak -44 5 .9 1.1, bag -44 5 .95 1.05, saw -45 20 .95 1.05, coins -44 6 .8 .95',
  },
  /* forty of them. On the hour you should be somewhere else */
  clocks: {
    room: 'shop',
    gap: [7, 26],
    air: 'clocks -35 wide, room -48 wide',
    now: 'cuckoo -38 5 .94 1.06, strike -39 5 .6 1.6, windup -42 3 .95 1.1, chime -42 6 .8 1.3, tumbler -44 3 .95 1.1',
  },
  video: {
    room: 'shop',
    gap: [8, 26],
    air: 'tv -38, tube -44, whir -46, room -48 wide',
    now: 'case -41 4 .9 1.1, vcr -43 5 .95 1.05, channel -44 5 .95 1.05, till -43 6 1.02 1.06, page -45 4 .95 1.05',
  },
  hobby: {
    room: 'shop',
    gap: [8, 28],
    air: 'fan -44, tube -45, hamster -48, room -48 wide',
    now: 'choo -42 5 .96 1.04, marble -42 4 .9 1.1, dice -43 4 .9 1.1, drawer -44 5 1 1.15, chatter -44 5 .95 1.05, page -45 3 .95 1.05',
  },
  barber: {
    room: 'shop',
    gap: [6, 20],
    air: 'barber -37, fan -43, tube -47',
    now: 'snip -40 3 .95 1.1, laughs -42 5 .85 .95, page -44 3 .9 1.05, sit -43 4 .8 .95, hiss -43 3 1.05 1.2',
  },
  records: {
    room: 'shop',
    gap: [9, 30],
    air: 'groove -44, room -46 wide, tube -48',
    now: 'sleeve -41 3 .9 1.1, needle -42 5 .95 1.05, cards -44 4 .7 .8, creak -45 5 .9 1.1, till -44 6 .97 1.03',
  },
  /* a glass door, and the shop is gone */
  booth: { room: 'car', gap: [20, 50], air: 'room -46, hum -54', now: 'creak -48 1 1.1 1.3' },
  arcade: {
    room: 'shop',
    gap: [4, 14],
    air: 'arcade -34 wide, pinball -38, kids -44 wide, whir -48',
    now: 'coinslot -39 4 .95 1.1, bumper -40 5 .9 1.15, whoop -41 6 .8 1.2, tilt -42 7 .95 1.05, laughs -42 7 1.1 1.3, gumball -42 6 .95 1.05, claw -42 6 .95 1.05, coinback -42 5 .95 1.1',
  },
  lanes: {
    room: 'lanes',
    gap: [4, 14],
    air: 'lanes -34 wide, murmur -42 wide, fan -47',
    now: 'pins -36 16 .92 1.08, balldown -38 8 .92 1.08, gutter -40 14 .95 1.05, cheer -41 14 .95 1.1, laughs -41 9 .9 1.1, bottle -42 6 .95 1.05, clunk -42 10 .9 1.1',
  },
  // ---- school and offices
  classroom: {
    room: 'shop',
    gap: [6, 21],
    air: 'room -44 wide, clock -45, tube -47',
    now: 'write -42 3 .9 1.1, page -42 3 .9 1.1, chair -43 4 .95 1.1, @cough -42 4 1 1.3, chalk -43 5 .95 1.05, radiator -44 5 .95 1.05, rub -44 3 .95 1.05, sniff -46 3 1.1 1.3, dice -47 4 1.2 1.4',
  },
  /* the corridor while everybody is somewhere else */
  school: {
    room: 'corridor',
    gap: [8, 30],
    air: 'hall -42 wide, tube -45, murmur -52',
    now: 'locker -44 20 .95 1.05, shut -45 25 .95 1.05, @cough -46 16 .8 1.2, chalk -48 14 .95 1.05, squeak -46 18 .9 1.1, radiator -46 12 .95 1.05, type -48 18 .95 1.05',
  },
  /* and when the bell has rung */
  schoolbreak: {
    room: 'corridor',
    gap: [2, 7],
    air: 'crowd -34 wide, kids -37 wide, tube -47',
    now: 'locker -36 5 .9 1.1, laughs -38 7 1.1 1.3, whoop -44 12 .7 .8, shut -40 12 .95 1.05, squeak -40 6 .9 1.1, bagdown -40 4 .9 1.1',
  },
  office: {
    room: 'shop',
    gap: [6, 22],
    air: 'room -45 wide, fan -45, clock -47',
    now: 'type -42 5 .95 1.05, adding -43 6 .95 1.05, stamp -43 5 .95 1.05, staple -43 4 .95 1.05, cabinet -43 5 .95 1.05, ring -46 25 .97 1.03, carriage -44 6 .95 1.05, chair -45 4 .9 1.1',
  },
  library: {
    room: 'shop',
    gap: [11, 38],
    air: 'room -46 wide, clock -50',
    now: 'page -44 4 .9 1.1, @cough -46 9 .8 1.1, stamp -46 9 1 1.05, creak -47 6 .9 1.1, chair -46 7 .95 1.05, thud -47 6 1.4 1.7, write -48 4 .95 1.05',
  },
  gym: {
    room: 'corridor',
    gap: [8, 27],
    air: 'hall -40 wide, tube -45',
    now: 'thud -41 14 1.3 1.7, squeak -42 12 1 1.25, clank -44 16 1.1 1.3, shut -45 18 .95 1.05',
  },
  police: {
    room: 'shop',
    gap: [8, 27],
    air: 'tube -42, fan -44, room -46 wide, static -56',
    now: 'type -42 5 .95 1.05, keys -43 4 .95 1.05, radio -43 5 .95 1.05, cabinet -44 5 .95 1.05, ring -46 18 .95 1.02, cup -44 4 .8 .95, chair -44 4 .85 1, pour -46 5 .9 1',
  },
  museum: {
    room: 'corridor',
    gap: [12, 40],
    air: 'hall -43 wide, clock -47, tube -48',
    now: 'creak -44 6 .85 1.1, clunk -46 14 .9 1.1, radiator -46 9 .95 1.05, @cough -48 16 .7 .9, strike -46 20 .6 .6',
  },
  archive: {
    room: 'corridor',
    air: 'tube -40, hall -43 wide, whir -47',
    now: 'cabinet -45 12 .85 .95, creak -44 6 .8 1.1, tubeon -44 9 .95 1.05, clunk -46 16 .8 1, drip -46 12 .7 .9, page -47 5 .9 1',
  },
  church: {
    room: 'church',
    gap: [12, 40],
    air: 'hall -42 wide, wind -50 wide',
    now: 'creak -43 8 .7 1, rope -44 12 .8 1, gust -45 20 .7 .9, owl -48 20 .95 1, clunk -46 16 .7 .9, ping -46 8 .8 1',
  },
  // ---- pictures
  cinema: {
    room: 'lanes',
    gap: [12, 38],
    air: 'hall -40 wide, hum -54',
    now: 'springs -43 9 .75 .95, mouse -45 7 .95 1.1, creak -44 12 .7 .95, curtain -46 16 .6 .8, clunk -46 20 .8 1',
  },
  projection: { room: 'shop', gap: [10, 32], air: 'booth -34, arc -40', now: 'clank -42 3 1.1 1.3, splice -43 3 .95 1.05, ping -44 2 .8 1' },
  // ---- at home
  house: {
    room: 'kitchen',
    gap: [11, 38],
    air: 'fridge -42, clock -45, room -46 wide',
    now: 'creak -44 6 .8 1.15, radiator -45 6 .93 1.05, drip -45 5 .8 1.1, screendoor -48 18 .95 1.05, bark -49 40 .8 1, acorn -46 6 .9 1.1, clunk -47 8 .8 1',
  },
  /* seven people live here, and one kettle */
  whitlock: {
    room: 'kitchen',
    gap: [6, 20],
    air: 'clock -42, kettle -42, fridge -46, room -47 wide',
    now: 'cup -40 3 .9 1.1, chair -42 3 .95 1.1, spoon -43 3 .95 1.05, tap -43 3 .95 1.05, cupboard -43 3 .95 1.05, screendoor -44 7 .95 1.05, kids -46 25 .95 1.05, creak -44 5 .9 1.2',
  },
  attic: {
    room: 'kitchen',
    gap: [9, 32],
    air: 'wind -44, room -46 wide',
    now: 'acorn -43 3 .9 1.1, creak -42 4 .7 1, mouse -44 4 .95 1.1, fly -45 2 .95 1.1, branch -46 5 .9 1.1',
  },
  cellar: {
    room: 'garage',
    gap: [10, 33],
    air: 'furnace -39, drips -43, room -47 wide',
    now: 'clunk -43 5 .8 1, radiator -43 5 .85 .95, mouse -45 4 .9 1, clink -45 4 .8 .9, creak -44 4 .7 .9',
  },
  sauna: { room: 'kitchen', gap: [7, 24], air: 'steam -36 wide, fire -44, drips -46', now: 'ping -42 2 .7 1.1, creak -44 2 .8 1, hiss -44 2 .8 .95' },
  loft: {
    room: 'kitchen',
    gap: [10, 34],
    air: 'room -45 wide, wind -48, whir -52',
    now: 'creak -42 4 .85 1.15, acorn -42 3 .9 1.1, clunk -45 6 .9 1.1, mouse -45 4 .95 1.05, branch -46 7 .9 1.1, owl -48 30 .95 1.05',
  },
  loftrain: {
    room: 'kitchen',
    gap: [8, 28],
    air: 'rainroof -35 wide, rainglass -43, drips -42',
    now: 'thunder -39 90 .7 1.1, plop -41 3 .9 1.3, creak -43 4 .8 1.1, gust -42 15 .8 1',
  },
  garage: {
    room: 'garage',
    air: 'room -44 wide, hum -52, drips -48',
    now: 'clank -43 4 .9 1.2, ping -42 3 .85 1.1, clink -45 3 .8 .95, creak -45 4 .8 1, bark -48 40 .9 1.05',
  },
};
/** other names for the same places */
export const SAME: Record<string, string> = {
  none: 'silence',
  peltier: 'clocks',
  kitchen: 'house',
  vista: 'cinema',
  reel: 'video',
  street: 'town',
  lake: 'shore',
};
const db = (x: number) => Math.pow(10, x / 20);
const words = (s = '') =>
  s
    .split(',')
    .map((x) => x.trim().split(/\s+/))
    .filter((x) => x[0]);
export const airOf = (p?: Place) => words(p?.air).map(([n, lv, w]) => ({ n, lv: +lv, wide: w === 'wide' }));
export const nowOf = (p?: Place) => words(p?.now).map(([n, lv, far, lo, hi]) => ({ n, lv: +lv, far: +far, lo: +(lo ?? 1), hi: +(hi ?? lo ?? 1) }));
/** what a wall leaves of the outside: this much quieter, and nothing above so many hertz */
const WALL: [number, number] = [-13, 750];
/** something walks among the lamps that is no lamp: what is alive stops, the wind steps back */
const HUSH = { alive: -42, rest: -11 };
const apart = new Map<string, number>();
/**
 * A wide thing is the same loop twice, from two places in it. How far apart they are, as a part of the loop: so far that the left ear and the right one have
 * nothing to do with each other, and never so that one takes away what the other has when both come out of the same loudspeaker
 */
function twice(n: string, b: AudioBuffer) {
  const was = apart.get(n);
  if (was !== undefined) return was;
  const x = b.getChannelData(0),
    m = Math.floor(x.length / 48),
    y = new Float32Array(m);
  let e = 1e-9,
    best = 0.41,
    off = 9;
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < 48; j++) s += x[i * 48 + j];
    y[i] = s;
    e += s * s;
  }
  for (const q of [0.41, 0.37, 0.46, 0.33, 0.53, 0.29, 0.58, 0.64]) {
    const d = Math.floor(q * m);
    let s = 0;
    for (let i = 0; i < m; i++) s += y[i] * y[(i + d) % m];
    const k = Math.abs(s / e - 0.15);
    if (k < off - 0.05) {
      off = k;
      best = q;
    }
  }
  apart.set(n, best);
  return best;
}
type Row = { s: AudioBufferSourceNode[]; g: GainNode[]; v: number; wide: boolean; dead?: boolean };
/** the sounds of one place. `set` moves over to another one: what both have goes on, only louder or softer */
export class Air {
  name = '';
  private rows = new Map<string, Row>();
  private g: GainNode | null = null;
  private lp!: BiquadFilterNode;
  private pans: StereoPannerNode[] = [];
  private next = 0;
  private last = '';
  /** how much wall there is between: 0 you are in it, 1 a closed house */ private wall = 0;
  /** when the left side may be heard at the earliest, and when the right one */ private from = [0, 0];
  constructor(private S: Sound) {}
  /** the night opens at `t`, first on the left */
  opens(t: number) {
    this.from = [t, t + 0.9];
    this.next = t + 9;
    /* what has begun already goes back behind the curtain */
    for (const r of this.rows.values())
      r.g.forEach((g, i) => {
        g.gain.cancelScheduledValues(0);
        g.gain.value = 0;
        g.gain.setTargetAtTime(r.v, this.from[i], 0.8);
      });
  }
  private still = 0;
  /** 0 to 1: everything that lives holds its breath. One after the other, and in the same order they begin again */
  hush(k: number) {
    if (Math.abs(k - this.still) < 0.02 && !(k < 0.01 && this.still > 0)) return;
    this.still = k < 0.01 ? 0 : k;
    let i = 0;
    for (const [n, r] of this.rows) for (const g of r.g) this.S.glide(g.gain, r.v * this.quiet(n), 0.25 + 0.3 * (i++ % 3));
  }
  private quiet(n: string) {
    return this.still ? db((ALIVE.has(n) ? HUSH.alive : HUSH.rest) * this.still) : 1;
  }
  /** quieter and duller, 0 to 1 */
  behind(k: number, sec = 0.35) {
    if (Math.abs(k - this.wall) < 0.01) return;
    this.wall = k;
    if (!this.g) return;
    this.S.glide(this.g.gain, db(WALL[0] * k), sec);
    this.S.glide(this.lp.frequency, 20000 * Math.pow(WALL[1] / 20000, Math.sqrt(k)), sec);
  }
  /** `least`: loops that would be softer than this are left out, and so is what the level does by itself (`own`). `k`: about how many seconds it takes */
  set(name: string, k = 0.9, least = -99, own?: Set<string | undefined>) {
    const p = PLACES[name],
      l = airOf(p).filter((b) => b.lv >= least && !own?.has(b.n));
    if (name === this.name && l.length === this.rows.size && l.every((b) => this.rows.has(b.n))) return;
    if (name !== this.name) this.next = Math.max(this.next, (this.S.c?.currentTime ?? 0) + this.S.rand(3, 0.6 * (p?.gap ?? HILL)[1]));
    this.name = name;
    for (const [n, r] of this.rows) if (!l.some((b) => b.n === n)) this.end(n, r, k);
    for (const b of l) {
      const r = this.rows.get(b.n),
        v = db(b.lv - (LOOPS[b.n]?.lv ?? -30)) * (LOOPTRIM[b.n] ?? 1);
      if (r) {
        r.v = v;
        for (const g of r.g) this.S.glide(g.gain, v * this.quiet(b.n), k);
      } else this.begin(b.n, v, b.wide, k);
    }
  }
  private begin(n: string, v: number, wide: boolean, k: number) {
    const S = this.S,
      c = S.c!,
      r: Row = { s: [], g: [], v, wide };
    if (!LOOPS[n]) return;
    if (!this.g) {
      this.g = S.gain(S.bus.amb, db(WALL[0] * this.wall));
      this.lp = S.filt(this.g, 'lowpass', 20000 * Math.pow(WALL[1] / 20000, Math.sqrt(this.wall)), 0.5);
      if ((c as any).createStereoPanner)
        this.pans = [-0.9, 0.9].map((x) => {
          const q = c.createStereoPanner();
          q.pan.value = x;
          q.connect(this.lp);
          return q;
        });
    }
    this.rows.set(n, r);
    const go = (b: AudioBuffer) => {
      if (r.dead || !S.c) return;
      const at = S.rand(0, b.duration),
        two = wide && this.pans.length,
        by = two ? twice(n, b) : 0;
      for (let i = 0; i < (two ? 2 : 1); i++) {
        const s = c.createBufferSource(),
          g = c.createGain();
        s.buffer = b;
        s.loop = true;
        g.gain.value = 0;
        const t = c.currentTime,
          late = this.from[i] > t;
        g.gain.setTargetAtTime(r.v * this.quiet(n), late ? this.from[i] : t, late ? 0.8 : k);
        s.connect(g);
        g.connect(two ? this.pans[i] : this.lp);
        s.start(c.currentTime, (at + i * by * b.duration) % b.duration);
        r.s.push(s);
        r.g.push(g);
      }
    };
    const b = S.oven.get('loop ' + n, LOOPS[n], go);
    if (b) go(b);
  }
  private end(n: string, r: Row, k: number) {
    r.dead = true;
    this.rows.delete(n);
    const t = this.S.c?.currentTime ?? 0;
    r.s.forEach((s, i) => {
      this.S.glide(r.g[i].gain, 0, k * 0.8);
      s.onended = () => (s.disconnect(), r.g[i].disconnect());
      s.stop(t + k * 5);
    });
  }
  /** one small thing now and then. `quiet`: somebody is talking, or something else wants to be heard */
  tick(t: number, ear: THREE.Vector3, quiet: boolean) {
    const p = PLACES[this.name];
    if (!p?.now || t < this.next) return;
    const [a, b] = p.gap ?? HILL;
    if (quiet) return void (this.next = t + this.S.rand(1.5, 6));
    this.next = t + this.S.rand(a, b);
    const l = nowOf(p).filter((x) => x.n !== this.last),
      x = l[Math.floor(this.S.r() * l.length)];
    if (!x) return;
    this.last = x.n;
    this.S.somewhere(
      x.n,
      x.lv + WALL[0] * this.wall,
      x.far,
      this.S.rand(x.lo, x.hi),
      ear,
      this.wall > 0.05 ? 20000 * Math.pow(WALL[1] / 20000, Math.sqrt(this.wall)) : 20000,
    );
  }
}

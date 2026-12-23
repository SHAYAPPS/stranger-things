// Doors and telephones: what consists of several sounds in a row, and always the same ones.
import type * as THREE from 'three';
import type { Sound } from '../sound';

export type DoorKind =
  | 'wood'
  | 'heavy'
  | 'metal'
  | 'glass'
  | 'screen'
  | 'sauna'
  | 'shop'
  | 'car'
  | 'truck'
  | 'cupboard'
  | 'locker'
  | 'fridge'
  | 'gate'
  | 'hatch'
  | 'garage';
export type DoorWhat = 'open' | 'shut' | 'rattle' | 'thump' | 'burst';
/** [effect, how loud, pitch, seconds after the first] */
type Row = [n: string, v: number, r?: number, late?: number][];
/** what a door does when nobody has written down anything better */
const ANY: Record<DoorWhat, Row> = {
  open: [['door', 1]],
  shut: [['shut', 1]],
  /* it is locked, and somebody tries it all the same */
  rattle: [
    ['latch', 0.8],
    ['rattle', 0.9, 1, 0.12],
  ],
  /* a shoulder, a fist, something that wants to come in */
  thump: [
    ['thud', 0.7, 1.35],
    ['rattle', 0.5, 0.9, 0.05],
  ],
  burst: [
    ['slam', 1.1, 0.95],
    ['crate', 0.9, 0.9, 0.03],
    ['rattle', 0.7, 0.8, 0.12],
  ],
};
const DOORS: Record<DoorKind, Partial<Record<DoorWhat, Row>>> = {
  wood: {},
  heavy: {
    open: [
      ['bolt', 0.7, 0.8],
      ['door', 1, 0.74, 0.12],
      ['creak', 0.6, 0.6, 0.3],
    ],
    shut: [
      ['shut', 1.15, 0.7],
      ['bolt', 0.5, 0.85, 0.2],
    ],
  },
  metal: {
    open: [
      ['bolt', 0.9],
      ['cell', 0.55, 1.1, 0.1],
    ],
    shut: [['cell', 1, 0.95]],
    rattle: [['rattle', 1.1, 1.25]],
    thump: [
      ['boom', 0.3, 1.9],
      ['rattle', 0.7, 1.3, 0.04],
    ],
  },
  /* it shivers in its frame */
  glass: {
    open: [
      ['door', 0.8, 1.25],
      ['clink', 0.35, 0.7, 0.05],
    ],
    shut: [
      ['shut', 0.85, 1.2],
      ['clink', 0.4, 0.62, 0.03],
      ['clink', 0.2, 0.68, 0.09],
    ],
    burst: [
      ['slam', 0.8, 1.2],
      ['glass', 0.8, 1, 0.05],
    ],
  },
  /* one long complaint, and it always bounces twice */
  screen: { open: [['screendoor', 0.7, 1.08]], shut: [['screendoor', 1]], rattle: [['rattle', 0.7, 1.5]] },
  sauna: {
    open: [
      ['latch', 0.8, 0.55],
      ['creak', 0.7, 0.8, 0.1],
    ],
    shut: [
      ['shut', 0.9, 0.85],
      ['latch', 0.5, 0.5, 0.09],
    ],
  },
  shop: {
    open: [
      ['door', 0.8, 1.15],
      ['shopbell', 1, 1, 0.16],
    ],
    shut: [
      ['shut', 0.7, 1.1],
      ['shopbell', 0.35, 1.02, 0.05],
    ],
  },
  car: {
    open: [
      ['latch', 1, 0.8],
      ['creak', 0.35, 1.3, 0.12],
    ],
    shut: [['cardoor', 1]],
    rattle: [['latch', 0.9, 0.8]],
  },
  truck: {
    open: [
      ['latch', 1.1, 0.6],
      ['creak', 0.8, 0.75, 0.1],
    ],
    shut: [
      ['cardoor', 1.1, 0.78],
      ['rattle', 0.5, 0.9, 0.05],
    ],
    rattle: [['latch', 1, 0.6]],
  },
  cupboard: { open: [['cupboard', 1]], shut: [['cupboard', 0.9, 0.86]], rattle: [['rattle', 0.4, 1.7]] },
  locker: {
    open: [['locker', 1]],
    shut: [
      ['locker', 1.05, 0.88],
      ['rattle', 0.4, 1.6, 0.06],
    ],
  },
  fridge: { open: [['fridgedoor', 1]], shut: [['fridgedoor', 1, 0.82]], rattle: [['bottles', 0.7]] },
  gate: {
    open: [['gate', 1]],
    shut: [
      ['gate', 0.8, 1.05],
      ['latch', 0.9, 0.9, 0.55],
    ],
    rattle: [['chain', 0.8]],
  },
  hatch: { open: [['hatch', 1]], shut: [['hatch', 1.1, 0.88]], thump: [['boom', 0.35, 1.6]] },
  garage: { open: [['garage', 1]], shut: [['garage', 1, 0.93]], rattle: [['rattle', 1, 0.75]] },
};
export const DOORKINDS = Object.keys(DOORS) as DoorKind[];
/** the names of all effects that doors are made of */
export const asks = () => [ANY, ...Object.values(DOORS)].flatMap((d) => Object.values(d).flatMap((r) => r.map((x) => x[0])));
/** see A.door */
export function door(S: Sound, kind: DoorKind | string, what: DoorWhat, p?: THREE.Vector3, v = 1, r = 1) {
  const l = DOORS[kind as DoorKind]?.[what] ?? ANY[what] ?? ANY.open;
  /* no two doors in a house are quite alike, but each is always like itself */
  const own = p ? 1 + 0.07 * Math.sin(p.x * 12.9898 + p.z * 78.233) : 1;
  for (const [n, k, q = 1, late = 0] of l) S.sfx(n, { p, v: v * k, r: r * q * own * S.rand(0.985, 1.015), late });
}

/** a telephone that rings until somebody answers: two seconds on, four off. `A.phone(p)` */
export class Phone {
  /** is somebody still waiting for an answer? */ on = true;
  /** how many times it has rung */ rung = 0;
  private t = 0;
  constructor(
    private S: Sound,
    private o: { p?: THREE.Vector3; v?: number; r?: number; ref?: number; times?: number; each?: (n: number) => void },
  ) {}
  /** called by A.frame, also without any sound: whoever counts the rings can count them */
  step(dt: number) {
    if (!this.on || this.S.muted || (this.t -= dt) > 0) return;
    if (this.o.times && this.rung >= this.o.times) return void (this.on = false);
    this.t = 6;
    this.rung++;
    this.S.sfx('ring', { p: this.o.p, v: this.o.v, r: this.o.r, ref: this.o.ref ?? 4 });
    this.o.each?.(this.rung);
  }
  /** somebody picks it up: the bell stops in the middle of a ring, and there is a hand on it */
  pick(v = 1) {
    if (!this.on) return;
    this.on = false;
    this.S.cut('ring');
    this.S.sfx('receiver', { p: this.o.p, v });
  }
  /** they have given up */
  stop() {
    this.on = false;
  }
}

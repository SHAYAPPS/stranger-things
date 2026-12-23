// Any telephone in the game that can be dialled by hand: pick up, press seven numbers (or four, in town), and see who answers.
// The thing itself is mini/telephone.ts, the people are in mini/exchange.ts, and this puts the two together.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import type { Actor } from '../actors/actor';
import { E } from '../core/engine';
import { V, wrapA, PI, TAU } from '../core/util';
import { pick } from './talk';
import { flag, setFlag } from './state';
import { dash, isYear, last4, Telephone, type LineWill, type PhoneKind } from './mini/telephone';
import {
  FAR_AWAY,
  LEFT_OFF,
  manners,
  OPERATOR,
  PAGE,
  PEOPLE,
  RING_BACK,
  stranger,
  voice,
  YEAR,
  type Answer,
  type Call,
  type Said,
  type When,
} from './mini/exchange';
import { clink, snd } from './mini/workbench';
import { A } from '../core/audio';
import { Devices } from '../core/sound/device';
export type { Answer, Call, PhoneKind, Said, When };
const digits = (n: string) => {
  const d = n.replace(/\D/g, '');
  return d.length === 4 && !isYear(d) ? '555' + d : d;
};
/** a number and what happens when somebody rings it. Lines are said through the receiver */
export const NUMBERS: Record<string, Answer> = {};
/** how the line behaves: rings before somebody picks up, 'busy', 'none' for nobody at home, null for the usual */
type Line = (c: { me: string; day: When }) => LineWill | null;
const LINES: Record<string, Line | undefined> = {};
/** put somebody behind a number, for good. "555-0136", "5550136" and "0136" are the same number; "1951" to "1986" are years, and can be dialled too */
export const listed = (n: string, f: Answer, line?: Line) => ((LINES[digits(n)] = line), (NUMBERS[digits(n)] = f));
const FIRST: Record<string, Answer> = {};
for (const [n, f] of PEOPLE) FIRST[digits(n)] = listed(n, f);
/** the number in Rosalind's notebook */
export const NOTEBOOK = '555-0136';
/** how often this number has been talked to, all season */
export const rang = (n: string): number => flag('tel.n')?.[digits(n)] || 0;
/** which day it is in the story */
export function dayOf(s: Dir): When {
  if (s.id === 'lantern-night-again') return 'week';
  return (['mon', 'tue', 'wed', 'thu', 'thu', 'fri', 'sat', 'sun'] as const)[+(/^(\d)\./.exec(s.label)?.[1] || 1) - 1] ?? 'mon';
}
interface Place {
  kind: PhoneKind;
  own: string;
  col?: string;
  tag?: string;
}
/** what kind of telephone there is in a level, and its own number */
const PLACES: Record<string, Place> = {
  town: { kind: 'booth', own: '0190' },
  shore: { kind: 'booth', own: '0191' },
  house: { kind: 'wall', own: '0142', col: '#d8c49a', tag: 'GARAGE 0129' },
  whitlock: { kind: 'wall', own: '0144', col: '#5a8a84', tag: 'DAM 0188' },
  station: { kind: 'wall', own: '0162', col: '#4a4540', tag: 'ON AIR: WAIT' },
  archive: { kind: 'wall', own: '0110', col: '#4a4540', tag: 'KEEP IT SHORT' },
  school: { kind: 'desk', own: '0108' },
  police: { kind: 'desk', own: '0114', col: '#2c3a34' },
  dam: { kind: 'desk', own: '0188' },
  lanes: { kind: 'wall', own: '0140' },
  loft: { kind: 'wall', own: '0129', col: '#c9b48a', tag: 'HOUSE 0142' },
};
/** the red one on Ray's workbench, under the loft */
const BENCH: Place = { kind: 'desk', own: '0129', col: '#8a2f24' };
/** and in the shops on Main Street, by the name of the zone */
const SHOPS: Record<string, Place> = {
  heron: { kind: 'booth', own: '0192' },
  peltier: { kind: 'desk', own: '0101' },
  reel: { kind: 'desk', own: '0119', col: '#c8b88a' },
  hall: { kind: 'desk', own: '0110' },
  bakery: { kind: 'wall', own: '0183' },
  hardware: { kind: 'wall', own: '0125' },
  lanes: { kind: 'wall', own: '0140' },
  vista: { kind: 'wall', own: '0121' },
};
/** the telephone where the player is standing */
function placeOf(s: Dir, at: THREE.Vector3): Place | undefined {
  const w = s.w,
    p = PLACES[w?.name || ''],
    q = w?.obj.phone,
    far = (o: any) => (o?.isVector3 ? at.distanceTo(o) : 1e9);
  if (w?.name === 'town' && w.here?.interior) return SHOPS[w.here.n] ?? { kind: 'wall', own: '' };
  /* there are two boxes in town: on Main Street, and down on the promenade */
  if (w?.name === 'town' && far(w.obj.phoneshore) < far(w.obj.phonemain)) return PLACES.shore;
  if (w?.name === 'loft' && at.y < 1.5) return BENCH;
  /* a level that says where its telephone is: at the height of a table it is one with a dial */
  if (p && p.kind !== 'booth' && q?.isVector3) return { ...p, kind: q.y - at.y < 1.15 ? 'desk' : 'wall' };
  return p;
}
const TIMES: Record<When, string> = {
  mon: 'ten to four',
  tue: 'twenty past eight',
  wed: 'five to five',
  thu: 'half past five',
  fri: 'ten past seven',
  sat: 'noon, near enough',
  sun: "one o'clock",
  week: 'twenty past seven',
};
export interface PhoneOpts {
  /** the number the test player dials. Left out: it hangs up and goes */
  bot?: string;
  /** 'desk' has a dial, 'wall' has buttons, 'booth' has buttons and wants two dimes. Default: whatever hangs in this level */
  kind?: PhoneKind;
  /** its colour. The box that takes dimes is always black */
  col?: string;
  /** its own number, which is always busy from here */
  own?: string;
  /** the page beside it: name and last four digits. [] for none */
  page?: [string, string][];
  /** pencilled in on that page: { '0129': 'Dad' } */
  pencil?: Record<string, string>;
  /** a slip of paper with a number on it that lies beside the telephone */
  note?: { text: string; number: string } | null;
  /** label tape on the one on the wall. '' for none */
  tag?: string;
  /** dimes in the pocket (booth). Left out: enough, and nobody counts */
  dimes?: number;
  /** somebody has left a dime in the coin return (booth) */
  flap?: boolean;
  /** this is the call that matters: phone() comes back by itself when it is over, and somebody always answers */
  until?: string;
  /** nobody walks away before that call has been made, or before it has been answered when it rings */
  stay?: boolean;
  /** it is ringing already, and this is who it is */
  ring?: Answer;
  /** for this visit only: somebody else behind a number, or 'busy', or 'none' for nobody at home */
  here?: Record<string, Answer | 'busy' | 'none'>;
  /** left out: from the episode */
  day?: When;
  /** as somebody would say it: 'ten past four' */
  time?: string;
  /** every number that was dialled, whether anybody answered or not */
  onDial?: (n: string) => void;
  /** a dime went in or came back: how many are left */
  onCoins?: (left: number) => void;
  /** the dime from the coin return is in his pocket */
  onFlap?: () => void;
}
/** what somebody says their name is */
const NAMES: Record<string, string> = {
  june: 'June Maki',
  toby: 'Toby Maki',
  ray: 'Ray Maki',
  dez: 'Dez Whitlock',
  marcus: 'Marcus Whitlock',
  vic: 'Vic Sorensen',
  ada: 'Ada Virtanen',
  wren: 'Wren',
};
/** turn to where there is room, with the back to the telephone if it can be done: that is how people stand when they talk */
function room(s: Dir, m: Actor) {
  const from = m.headPos().clone(),
    d = V();
  let best = m.yaw,
    top = -9;
  for (let i = 0; i < 16; i++) {
    const y = m.yaw + (i / 16) * TAU;
    let k = 0;
    /* the camera stands in front of him, a little to one side */
    for (const a of [-0.55, 0, 0.5]) k += Math.min(1.7, s.w.phys.ray(from, d.set(Math.sin(y + a), 0, Math.cos(y + a)), 1.9, true));
    k += 0.55 * (Math.abs(wrapA(y - m.yaw)) / PI);
    if (k > top) ((top = k), (best = y));
  }
  return best;
}
/** the receiver in the hand has the colour of the telephone it belongs to. Gives back what is to be thrown away afterwards */
function dye(o: THREE.Object3D | null, col: string): THREE.BufferGeometry[] {
  const c = new THREE.Color(col),
    own: THREE.BufferGeometry[] = [];
  o?.traverse((m: any) => {
    const n = m.geometry?.attributes.color?.count;
    if (!n) return;
    const g: THREE.BufferGeometry = m.geometry.clone(),
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.userData = {};
    m.geometry = g;
    own.push(g);
  });
  return own;
}
/** the far end. The telephone's own filters come with the next part of the sound system (`cut` is new there); until then the radio's are the nearest */
const LINE = 'cut' in Devices.prototype ? { dev: 'phone' as const } : { radio: true };
/** somebody has picked up: the picture goes to whoever holds the receiver */
async function talk(s: Dir, m: Actor, f: Answer, o: { n: number; day: When; time: string; kind: PhoneKind; own: string; col: string }) {
  const yaw = m.yaw,
    had = m.held.R,
    hung = had?.parent,
    carry = m.an.carry;
  let said = 0,
    shots = 0;
  const frame = () => {
    /* the receiver is at the right ear: the first look shows it, the next one shows the face */
    const l = [
      { ang: -0.62, d: 1.32, fov: 32 },
      { ang: 0.46, d: 1.12, fov: 31 },
      { ang: -0.3, d: 0.98, fov: 31 },
    ][shots++ % 3];
    s.close(m, { ...l, dur: 30, push: 0.16, range: 1.1 });
    said = 0;
  };
  const c: Call = {
    me: m.id,
    name: NAMES[m.id] || m.look.name || 'nobody special',
    day: o.day,
    time: o.time,
    kind: o.kind,
    own: o.own,
    n: o.n,
    async say(...l) {
      for (const [who, text, how] of l) {
        if (said >= 5) frame();
        said++;
        if (who === 'me') await s.say(m.id, text, { ...(how?.sad ? { e: 'sad' } : {}), ...how });
        else {
          /* there is nobody to see at the other end, so the face that changes is the one that listens */
          if (how?.e) m.expr(how.e);
          await s.say(voice(who), text, { ...LINE, ...how, e: undefined, g: undefined });
        }
      }
    },
    pick: (l, bot = 0) => pick(s, l, { bot }),
    wait: (t) => s.wait(t),
    async click() {
      clink(0.4, 700);
      snd((d, t) => A.nz(d, t, 0.03, 0.4, { f: 1700, q: 1.4 }), { rev: 0 });
      await s.wait(0.5);
    },
  };
  if (had) {
    had.removeFromParent();
    delete m.held.R;
  }
  m.put(m.pos.x, m.pos.y, m.pos.z, room(s, m));
  const shell = dye(m.hold('phone', 'R', 'phone'), o.col);
  try {
    await s.cut(
      async () => {
        frame();
        await s.wait(0.45);
        await f(s, c);
        await s.wait(0.35);
      },
      { bars: false },
    );
  } finally {
    m.drop('R');
    shell.forEach((g) => g.dispose());
    m.an.carry = carry;
    if (had && hung) {
      hung.add(had);
      m.held.R = had;
    }
    m.expr('neutral');
    m.lookAt(null);
    m.put(m.pos.x, m.pos.y, m.pos.z, yaw);
  }
}
/**
 * Pick up and dial, as often as you like. Resolves when the player puts the receiver back and goes, with the last number that was dialled, written
 * '555-0136' ('0' for the operator, '1' for long distance, '' for none). With `until` it resolves as soon as that call is over.
 */
export async function phone(s: Dir, o: PhoneOpts = {}): Promise<string> {
  const P = E.player,
    m = P.a,
    at = placeOf(s, m?.pos ?? V()),
    kind = o.kind ?? at?.kind ?? 'wall',
    mine = kind === at?.kind || !o.kind,
    own = o.own ?? (mine && at ? at.own : ''),
    col = o.col ?? (mine ? at?.col : undefined),
    day = o.day ?? dayOf(s),
    want = o.until ? digits(o.until) : '',
    pad: string[] = [];
  let last = '',
    up = false,
    bot = o.bot ?? o.until,
    dimes = o.dimes ?? 99,
    flap = !!o.flap,
    ring: Answer | null = o.ring ?? null;
  if (!m || s.skipping) return bot ? dash(digits(bot)) : '';
  const here: NonNullable<PhoneOpts['here']> = {};
  for (const [n, f] of Object.entries(o.here || {})) here[digits(n)] = f;
  /** who is behind a number, and how the line behaves */
  const look = (n: string, dry = false): [LineWill, Answer | null] => {
    if (n === '0') return [1, OPERATOR];
    if (n === '1') return [1, FAR_AWAY];
    const mustBe = n === want;
    let f: Answer | 'busy' | 'none' | undefined = here[n];
    let k: LineWill | null = f ? null : (LINES[n]?.({ me: m.id, day }) ?? null);
    if (!f && !mustBe && own && last4(own) === last4(n)) return ['busy', null];
    f ??= NUMBERS[n];
    /* a scene that puts somebody new behind a number means it, whatever day it is */
    if (f && f === FIRST[n]) k = manners(last4(n), { me: m.id, day, own });
    /* this year is busy. That is you */
    if (!f) f = n === '1986' ? 'busy' : isYear(n) ? YEAR : stranger(n, dry);
    if (typeof f === 'string') return mustBe ? [2, OPERATOR] : [f, null];
    if (typeof k === 'string') return mustBe ? [3, f] : [k, null];
    return [k ?? 2, f];
  };
  const frozen = P.frozen,
    call = (f: Answer, n: string) => {
      const book: Record<string, number> = flag('tel.n') || {},
        k = book[n] || 0;
      if (n) setFlag('tel.n', { ...book, [n]: k + 1 });
      return talk(s, m, f, {
        n: k,
        day,
        time: o.time ?? TIMES[day],
        kind,
        own: own && last4(own),
        col: kind === 'booth' ? '#2a2622' : col || (kind === 'wall' ? '#d8c49a' : '#2a2622'),
      });
    };
  P.frozen = true;
  try {
    for (;;) {
      let who: Answer | null = null,
        caller = ring;
      const t: Telephone = new Telephone({
        kind,
        who: m.id,
        own,
        col,
        inside: !!(s.w?.here ? s.w.here.interior : s.w?.env?.interior),
        tag: o.tag ?? (mine ? at?.tag : '') ?? '',
        page: o.page ?? PAGE,
        pencil:
          o.pencil ??
          (m.id === 'june' || m.id === 'toby' ? { '0129': 'Dad', '0144': 'Dez' } : m.id === 'dez' ? { '0142': 'June', '0144': 'home' } : {}),
        note: o.note,
        pad,
        up,
        flap,
        dimes,
        bot,
        ringing: !!ring,
        stay: !!o.stay && (!!ring || (!!want && !(kind === 'booth' && dimes < 2))),
        line: (n) => {
          const [will, f] = look(n);
          who = f;
          o.onDial?.(dash(n));
          return will;
        },
        onCoins: (n) => o.onCoins?.(n),
        onHook: (on) => {
          /* the first wrong number of the season would like his wrong number back */
          if (on || s.fast || flag('tel.glad') !== 1) return;
          caller = RING_BACK;
          s.bg(s.wait(1.5).then(() => void (t.ring() && setFlag('tel.glad', 2))));
        },
      });
      const r = await s.mini(t);
      dimes = r.dimes;
      if (r.flap && flap) {
        flap = false;
        o.onFlap?.();
      }
      ring = null;
      if (r.answered) {
        up = true;
        await call(caller || LEFT_OFF, '');
        if (o.ring && caller === o.ring && s.fast) bot = o.bot;
        continue;
      }
      if (r.number === null) return last;
      if (r.number === 'idle') await call(LEFT_OFF, '');
      else {
        last = dash(r.number);
        if (!pad.includes(r.number)) pad.push(r.number);
        await call(who || OPERATOR, r.number);
      }
      if (want && r.number === want) {
        clink(0.5, 500);
        return last;
      }
      up = true;
      bot = undefined;
    }
  } finally {
    P.frozen = frozen;
  }
}
/** for the handbook and for tests: everybody who can be rung, with their number */
export const everybody = () => Object.keys(NUMBERS).sort().map(dash);

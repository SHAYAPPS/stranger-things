// The last night: one voice on the radio asks, and the town puts its porch lights on, one house after another, by name.
//
//     await s.level(() => town('final', 'sun'));
//     await s.cut(async () => {                                    // your own cut round it, if you want to go on from the last picture
//       const p = A.porches();
//       await porchLights(s, { lit: (c, at) => p.add(c.id, at), all: () => p.record(...) });
//       ...
//     });
//
// Who comes when is worked out from what the player has done since Monday (`callers()`), and what they say is in their own files (`LIGHTS`). Posy is always
// the first. Then whoever's story was brought to its end, then the ones that were begun, then whoever the player has talked to. Otto Brandt is always the last.
// It cannot fail, nobody is missing, and it is never as long for you as it was for somebody else.
//
// The microphone is opened once and stays open. After that every press answers a line that blinks. If nobody presses, it picks itself up after four seconds.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { ui } from '../../ui/ui';
import { CAST, LOCALS, VOICE } from '../../actors/cast';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { damp, PI, rng, smooth, V } from '../../core/util';
import { Mini } from '../../story/mini';
import { fav, met } from '../state';
import { short, type Line } from '../talk';
import { TOWN } from './who';
import { HOUSES } from '../../levels/town/plan';
import { lights } from './all';
type V3 = THREE.Vector3;
type G2 = CanvasRenderingContext2D;
export interface Caller {
  /** the entry in `LIGHTS` */
  id: string;
  /** who is on the telephone */
  who: string;
  /** which lamp, by its name in `w.obj.lights`. null: it is too far away to be seen */
  lamp: string | null;
  /** 3 the player has brought their story to its end. 2 has begun it, or done something for them. 1 has talked to them. 0 a stranger */
  close: 0 | 1 | 2 | 3;
  /** what is said. Empty: the lamp comes on, and nobody says a word */
  lines: Line[];
}
export interface PorchLightsO {
  /** a lamp has just come on: a note for each of them. `n` counts from 0 */
  lit?: (c: { id: string; lamp: string }, at: V3, n: number) => void;
  /** everything is lit */
  all?: () => void;
  /** Vic's own words, over the dark shore. false: they have been said, and the microphone is open */
  words?: Line[] | false;
  /** what she reads over Otto's dark house, if anything */
  before?: Line[];
}
/** whoever has no lamp of their own in town, and still puts one on */
const ELSEWHERE: Record<string, string> = { ostrander: 'school', reino: 'third.2' };
/** these four have something to say to a stranger, too */
const ALWAYS = ['posy', 'koski', 'fern', 'gil'],
  /** how many speak. Whoever has had their story brought to its end speaks in any case */
  MOST = 8;
const lampOf = (k: number | string | undefined) => (typeof k === 'number' ? 'house' + k : k || null);
/** who comes when, and with which words. Otto Brandt is the last in the list, after everybody who does not speak */
export function callers(): { speak: Caller[]; silent: Caller[]; last: Caller } {
  const all: (Caller & { order: number })[] = [];
  for (const [id, q] of Object.entries(lights())) {
    const who = q.who || id,
      line = q.line();
    let n = 0;
    for (const k of new Set([q.story || id, id])) n = Math.max(n, fav(k));
    all.push({
      id,
      who,
      lamp: lampOf(q.light ?? TOWN[id]?.light),
      order: q.order ?? 50,
      close: n >= (q.full ?? 3) ? 3 : n > 0 || q.known?.() ? 2 : met(who) || met(id) ? 1 : 0,
      lines: q.call ? q.call() : line ? [[who, line], ...(q.then?.() || [])] : [],
    });
  }
  const at = (c: { id: string; close: number; order: number }) => (c.id === 'posy' ? -1000 : c.order - c.close * 200);
  all.sort((a, b) => at(a) - at(b));
  const last = all.find((c) => c.id === 'brandt') || { id: 'brandt', who: 'brandt', lamp: 'house6', close: 0 as const, lines: [], order: 99 },
    can = all.filter((c) => c !== last && c.lines.length),
    speak = new Set(can.filter((c) => ALWAYS.includes(c.id) || c.close === 3));
  for (const c of can) if (speak.size < MOST && c.close) speak.add(c);
  const list = can.filter((c) => speak.has(c)),
    /* one light with two hands on it, and nobody who says anything. Not everybody can */
    two = all.find((c) => c.id === 'aho' && !c.lines.length);
  if (two) list.splice(Math.min(list.length, 4), 0, two);
  /* everybody else, by name */
  const taken = new Set([...list, last].flatMap((c) => [c.id, c.who, ...c.lines.map((l) => l[0])])),
    silent: Caller[] = [];
  if (two) taken.add('helmi').add('lempi');
  for (const n of Object.values(TOWN)) {
    const lamp = lampOf(ELSEWHERE[n.id] ?? lights()[n.id]?.light ?? n.light);
    if (!taken.has(n.id) && lamp) silent.push({ id: n.id, who: n.id, lamp, close: met(n.id) ? 1 : 0, lines: [] });
  }
  return { speak: list, silent, last };
}
/** for the page "Left a light on" in the credits: everybody in town by name, the ones the player has helped first */
export function leftOn(): string[] {
  const { speak, silent, last } = callers(),
    by = (c: Caller) =>
      (c.lines.length ? [...new Set(c.lines.map((l) => l[0]))] : c.id === 'aho' ? ['helmi', 'lempi'] : [c.who]).filter((k) => TOWN[k]),
    names = [...speak, last, ...silent].sort((a, b) => b.close - a.close).flatMap(by);
  return [...new Set([...names, ...Object.keys(TOWN).filter((k) => TOWN[k].light !== undefined)])].map((k) => TOWN[k].name);
}

// ---------- the request lines
/** six keys and a lamp that says ON AIR. What has been answered gets its name on the strip of paper, in Vic's hand */
class Board extends Mini<void> {
  cls = 'low';
  open = false;
  hit = false;
  on = 0;
  readonly key: { name: string; s: 'dark' | 'rings' | 'talks' }[] = Array.from({ length: 6 }, () => ({ name: '', s: 'dark' }));
  /** the deputy is on every line */
  every = false;
  constructor() {
    super(560, 132);
    this.say('Open the microphone');
  }
  say(label: string | null) {
    this.help = label ? [[E.input.dev === 'touch' ? 'Tap' : 'use', label]] : [];
    if (this.t > 0) ui.mini(this.cv, this.help, this.cls);
  }
  step(dt: number) {
    if (E.input.hit.has('use') || this.click) this.hit = true;
    this.click = false;
    this.on = damp(this.on, this.open ? 1 : 0, 9, dt);
  }
  auto() {
    this.bot = 1;
    this.hit = true;
  }
  end() {
    this.win(undefined, 0.05);
  }
  draw(g: G2) {
    const box = (x: number, y: number, w: number, h: number, r: number, c: string) => {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = c;
      g.fill();
    };
    /* bakelite from the forties. The station has never thrown anything away */
    box(4, 6, 552, 122, 14, '#1d1a17');
    box(7, 8, 546, 114, 12, '#4a4038');
    box(7, 8, 546, 3, 2, 'rgba(255,240,210,.22)');
    const a = this.on;
    g.save();
    g.shadowColor = '#ff5a3a';
    g.shadowBlur = 22 * a;
    box(24, 30, 92, 42, 5, a > 0.02 ? `rgb(${Math.round(70 + 170 * a)},${Math.round(28 + 42 * a)},${Math.round(24 + 26 * a)})` : '#46201c');
    g.restore();
    g.textAlign = 'center';
    g.fillStyle = `rgba(255,236,214,${0.34 + 0.66 * a})`;
    g.font = '800 19px Overpass,sans-serif';
    g.fillText('ON AIR', 70, 58);
    g.fillStyle = 'rgba(243,233,210,.55)';
    g.font = '600 11px Overpass,sans-serif';
    g.fillText('REQUESTS', 70, 98);
    this.key.forEach((k, i) => {
      const x = 140 + i * 68,
        blink = this.every || k.s === 'rings' ? (Math.sin(this.t * 9 + (this.every ? 0 : i)) > -0.2 ? 1 : 0.12) : k.s === 'talks' ? 1 : 0;
      box(x, 24, 58, 50, 6, '#1a1613');
      g.save();
      g.shadowColor = '#ffb040';
      g.shadowBlur = 20 * blink;
      box(
        x + 4,
        27 + (k.s === 'talks' ? 2 : 0),
        50,
        42,
        5,
        blink ? `rgb(255,${Math.round(150 + 54 * blink)},${Math.round(70 + 46 * blink)})` : '#b9a888',
      );
      g.restore();
      g.fillStyle = blink > 0.5 ? '#5a3208' : '#5c5140';
      g.font = '800 20px Overpass,sans-serif';
      g.fillText(String(i + 1), x + 29, 56);
      /* the strip */
      box(x + 1, 82, 56, 26, 2, '#e9dfc4');
      if (k.name) {
        g.save();
        g.translate(x + 29, 100);
        g.rotate(((i * 37) % 5) * 0.02 - 0.04);
        g.fillStyle = '#2a2a48';
        let q = 17;
        do g.font = `400 ${q}px 'Permanent Marker',cursive`;
        while (g.measureText(k.name).width > 52 && --q > 8);
        g.fillText(k.name, 0, 0);
        g.restore();
      }
    });
  }
}

// ---------- the pictures
interface View {
  from: V3;
  to: V3;
  look: V3;
  fov: number;
  /** where each of them stands, which way they look, and where their hand is */
  stand: { at: V3; yaw: number; hand?: V3 }[];
}
function view(s: Dir, lamp: string): View | null {
  const w = s.w,
    L = w.obj.lights,
    p = L.where(lamp) as V3 | undefined;
  if (lamp.startsWith('house')) {
    const h = w.obj.houses?.[+lamp.slice(5)],
      q = L.where('porch' + lamp.slice(5)) as V3 | undefined;
    if (!h || !q) return null;
    const i = +lamp.slice(5),
      x = h.step.x,
      z = h.step.z - 3.6,
      e = Math.sign(q.x - x) || 1,
      floor = w.phys.ground(x, z + 1, 1.4),
      hand = V(q.x, floor + 1.82, z + 0.2),
      me = V(q.x - e * 0.36, floor, z + 0.92);
    /* the posts of a porch stand where kit/ext.ts puts them, and that is often right in front of the door */
    const W = i % 4 === 1 ? 10 : 9,
      half = i % 3 === 2 && i !== 2,
      wide = half ? W * 0.6 : W,
      n = Math.max(2, Math.round(wide / 2.6)),
      posts = Array.from({ length: n + 1 }, (_, k) => (half ? x : HOUSES[i]) - wide / 2 + 0.1 + (k * (wide - 0.2)) / n),
      clear = (cx: number, p: V3) => {
        const k = (5.2 - 1.88) / (5.2 - (p.z - z)),
          at = cx + (p.x - cx) * k;
        return Math.min(...posts.map((q) => Math.abs(q - at)));
      },
      best = [-0.5, 1.4, 0.5, -1.2, 2.1, 0.9]
        .map((k) => x + e * k)
        .map((cx) => ({ cx, d: Math.min(0.3, clear(cx, me), clear(cx, hand)) }))
        .sort((a, b) => b.d - a.d)[0].cx;
    return {
      from: V(best, 1.72, z + 5.7),
      to: V(best + (me.x - best) * 0.15, 1.74, z + 4.9),
      look: V(me.x + e * 0.12, 1.74, z + 0.8),
      fov: 34,
      stand: [
        { at: me, yaw: Math.atan2(best - me.x, 7), hand },
        { at: V(q.x + e * 0.42, floor, z + 1.0), yaw: Math.atan2(best - q.x, 4), hand: hand.clone().add(V(e * 0.05, -0.08, 0.02)) },
      ],
    };
  }
  /* a few that are not a door in a street */
  const y = (x: number, z: number) => w.phys.ground(x, z, w.phys.height(x, z) + 0.5),
    at = (x: number, z: number, yaw: number, hand?: V3) => ({ at: V(x, y(x, z), z), yaw, hand });
  if (p)
    switch (lamp) {
      case 'screen':
        return { from: V(p.x - 31, y(p.x - 31, p.z + 4) + 1.5, p.z + 4), to: V(p.x - 28, y(p.x - 28, p.z + 3.4) + 1.5, p.z + 3.4), look: V(p.x, p.y - 1.4, p.z), fov: 46, stand: [at(p.x - 20, p.z + 1.6, PI / 2)] }; // prettier-ignore
      case 'plow': {
        const m = w.marks.plow;
        if (!m) break;
        return { from: V(m[0] + 3.4, m[1] + 1.6, m[2] + 4.6), to: V(m[0] + 2.7, m[1] + 1.6, m[2] + 3.9), look: V(m[0] - 1.4, m[1] + 1.5, m[2] - 0.6), fov: 42, stand: [{ at: V(m[0] - 0.5, m[1], m[2] + 0.4), yaw: 0.6, hand: V(m[0] - 1.1, m[1] + 1.7, m[2] - 0.1) }, { at: V(m[0] + 0.6, m[1], m[2] + 1.2), yaw: 0.6 }] }; // prettier-ignore
      }
      case 'clinic':
        /* the second floor. It is only the desk lamp */
        return { from: V(p.x - 12.5, 2.1, p.z + 4.4), to: V(p.x - 11.4, 2.2, p.z + 3.8), look: V(p.x, p.y - 0.9, p.z), fov: 34, stand: [] };
      case 'dock':
        return { from: V(p.x - 6.4, y(p.x, p.z - 3) + 2.2, p.z - 5.6), to: V(p.x - 5.6, y(p.x, p.z - 3) + 2.1, p.z - 4.8), look: V(p.x - 0.4, p.y - 1.9, p.z - 0.2), fov: 40, stand: [at(p.x - 0.7, p.z - 0.8, -2.4, V(p.x - 0.12, y(p.x - 0.7, p.z - 0.8) + 1.5, p.z - 0.1))] }; // prettier-ignore
      case 'lightbar':
        return { from: V(p.x - 3.6, 1.62, p.z + 5.4), to: V(p.x - 3.1, 1.6, p.z + 4.8), look: V(p.x + 0.5, 1.3, p.z + 0.6), fov: 38, stand: [at(p.x + 1.0, p.z + 1.5, -0.5, V(p.x + 0.75, 1.05, p.z + 0.7))] }; // prettier-ignore
    }
  const d = w.marks[lamp + '.door'] || (lamp === 'arcade' ? w.marks.arcdoor : null);
  if (d) {
    /* a door's own mark looks at the door */
    const out = -Math.cos(d[3]) > 0 ? 1 : -1,
      cx = p ? p.x : d[0],
      e = Math.sign(cx - d[0]) || 1,
      wall = d[2] - out * 0.62;
    return {
      from: V(d[0] + e * 2.6, 1.66, d[2] + out * 5.6),
      to: V(d[0] + e * 2.1, 1.66, d[2] + out * 4.9),
      look: V(d[0] + e * 0.75, 1.72, d[2] - out * 0.4),
      fov: 40,
      stand: [
        { at: V(d[0] + e * 0.1, d[1], d[2]), yaw: (out > 0 ? 0 : PI) + e * out * 0.35, hand: V(d[0] - e * 0.55, d[1] + 1.25, wall) },
        { at: V(d[0] + e * 0.95, d[1], d[2] + out * 0.15), yaw: (out > 0 ? 0 : PI) + e * out * 0.1 },
      ],
    };
  }
  if (!p) return null;
  return { from: V(p.x - 5, p.y - 0.4, p.z + 9), to: V(p.x - 4.4, p.y - 0.4, p.z + 8), look: p.clone(), fov: 40, stand: [] };
}
/** what she says when she picks up. Fewer words every time: it gets quicker than she is */
const ANSWER = ['Line one. Go ahead.', "Line two. You're on.", 'Go ahead, line three.', 'Line four.', '', '', ''],
  COUNT = ['one', 'two', 'three', 'four', 'five', 'six'],
  WORDS: Line[] = [
    ['vic', 'If you can hear this, get out of bed. Go to your front door.'],
    ['vic', 'And turn on your *porch light*.', { after: 0.3 }],
    ['vic', "That's it. That's the show. Turn it on, and leave it on."],
  ];
/** two at one lamp have one name between them */
const PAIRS: Record<string, [ids: string[], hand: string, read: string]> = {
  hardware: [['kivela', 'arvo'], 'Kivela & Kivela', 'Both Kivelas'],
  house3: [['lorraine', 'marcus'], 'The Whitlocks', 'Both Whitlocks'],
  house7: [['nora', 'arlo'], 'Nora & Arlo', 'Nora, and Arlo'],
  house8: [['ines', 'marisol'], 'Ines & Marisol', 'Ines and Marisol'],
};
export async function porchLights(s: Dir, o: PorchLightsO = {}) {
  const w = s.w,
    L = w.obj.lights,
    { speak, silent, last } = callers(),
    r = rng(114),
    bodies = new Map<string, Actor>(),
    /** what is lit, in order */
    on: string[] = [],
    t0 = s.t,
    has = (id: string | null): id is string => !!id && !!L?.ids().includes(alias(id));
  function alias(id: string) {
    /* the names in the plan and the numbers on the doors */
    return /^house\d/.test(id) ? String(114 + (+id.slice(5) - 2) * 6) : id;
  }
  if (!L) return { spoke: [], secs: 0, off() {} };

  // ---- everybody at their own lamp, the ones on the telephone first
  const stand = new Map<string, { ids: string[]; v: View }>();
  const place = (lamp: string | null, ids: string[]) => {
    if (!lamp) return;
    const q = stand.get(lamp),
      v = q?.v || view(s, lamp);
    if (v)
      stand.set(lamp, {
        ids: [...new Set([...(q?.ids || []), ...ids])].filter((id) => CAST[id] || LOCALS[id]).slice(0, Math.max(1, v.stand.length)),
        v,
      });
  };
  for (const c of [...speak, last]) place(c.lamp, c.id === 'aho' ? ['helmi', 'lempi'] : [...new Set([c.who, ...c.lines.map((l) => l[0])])].filter((id) => id !== 'vic' && TOWN[id])); // prettier-ignore
  if (E.q.dens > 0.6) for (const c of silent) place(c.lamp, [c.who]);
  const make = (lamp: string) => {
    const q = stand.get(lamp);
    q?.ids.forEach((id, i) => {
      const n = q.v.stand[i];
      if (!n || bodies.has(id) || s.get(id)) return;
      const a = s.actor(id, n.at.clone(), n.yaw),
        small = a.look.h < 1.3;
      if (small && n.hand) {
        /* she got the stool */
        const h = 0.36,
          b = new Builder().use(mat('wood'), '#9a6a3c').box(n.at.x, n.at.y + h - 0.035, n.at.z, 0.4, 0.035, 0.3);
        for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.bar(n.at.x + x * 0.15, n.at.y + h - 0.03, n.at.z + z * 0.1, n.at.x + x * 0.18, n.at.y, n.at.z + z * 0.13, 0.016, 6); // prettier-ignore
        b.build(w.scene);
        a.ground = false;
        a.root.position.y = n.at.y + h;
      }
      a.busy('stand');
      if (n.hand) a.an.reach = { [Math.cos(a.yaw) * (n.hand.x - a.pos.x) - Math.sin(a.yaw) * (n.hand.z - a.pos.z) > 0 ? 'L' : 'R']: n.hand };
      bodies.set(id, a);
    });
  };
  const queue = [...stand.keys()];
  for (const k of queue.splice(0, 3)) make(k);
  let f = 0;
  const off = s.hook(() => {
    if (s.w !== w || !queue.length) return off();
    if (++f % 2 === 0) make(queue.shift()!);
  });

  // ---- a lamp comes on
  /** the hand is at the switch, and then it is not any more */
  const light = (lamp: string | null, id: string, far = false) => {
    if (!has(lamp) || on.includes(lamp)) return;
    const p = L.where(lamp) as V3;
    on.push(lamp);
    L.on(lamp);
    if (lamp === 'bakery' && has('oven')) L.on('oven', 0.8);
    if (lamp === 'clinic' && has('clinic.door')) L.on('clinic.door', 1.4);
    if (lamp === 'lightbar' && has('police')) L.on('police', 1.2);
    A.sfx('switch', { v: far ? 0.3 : 0.6, r: r.r(0.85, 1.25), p });
    o.lit?.({ id, lamp }, p, on.length - 1);
    for (const who of stand.get(lamp)?.ids || []) {
      const a = bodies.get(who);
      if (!a) continue;
      s.bg(
        s.wait(0.5).then(() => {
          a.an.reach = {};
          /* up at it, and then out at everybody else's */
          a.lookAt(p.clone());
          return s.wait(1.6).then(() => void (a.root.parent && a.lookAt(null)));
        }),
      );
    }
  };

  // ---- the two pictures one comes back to: the shore from the lake, and Main Street from its west end. Neither of them ever stands still
  const wide = (street = false) => {
    const k = Math.sin((s.t - t0) * 0.035);
    s.bg(
      s.shot(
        street
          ? { from: [-69 + 5 * k, 4.6, -11.2], to: [-62 + 5 * k, 4.4, -11.4], look: [0, 2.2, -12], fov: 48, dur: 14, dof: 0 }
          : { from: [24 - 20 * k, 7.4, 124], to: [16 - 20 * k, 6.6, 114], look: [6 - 8 * k, 4.6, 24], fov: 58, dur: 14, dof: 0 },
      ),
    );
  };
  const show = (lamp: string | null) => {
    const v = lamp && stand.get(lamp)?.v;
    if (!v) return false;
    s.bg(s.shot({ from: v.from, to: v.to, look: v.look, fov: v.fov, dur: 9, dof: 0.35 }));
    return true;
  };
  const b = new Board();
  /** until the player presses, or for so long */
  const press = async (t: number) => {
    const end = s.t + t;
    await s.until(() => b.hit || s.skipping || s.fast || s.t >= end);
    b.hit = false;
  };
  const say = (l: Line, name?: string) =>
    s.say(l[0], l[1], { ...(l[0] === 'vic' ? {} : { radio: true }), ...(name ? { name } : {}), after: 0.25, ...l[2] });

  await s.cut(
    async () => {
      const board = s.mini(b);
      s.bg(board);
      /* one lamp has been burning for two years. And up on Third Street somebody is sitting under another one, or nobody would hear anything */
      for (const k of ['porch.maki', 'station']) if (has(k)) L.on(k);
      wide();
      if (o.words !== false) {
        await press(1e9);
        b.open = true;
        A.sfx('switch', { v: 0.7, r: 0.7 });
        b.say(null);
        for (const l of o.words || WORDS) await say(l);
      } else b.open = true;
      /* and nothing at all */
      b.hit = false;
      b.say(null);
      await s.wait(4);

      // ---- one after the other
      let line = 0,
        n = 0;
      for (const [j, c] of speak.entries()) {
        const all = c.id === 'gil',
          i = line % 6,
          k = b.key[i],
          /* from the fifth on they do not wait for each other any more */
          rush = n > 3;
        if (!n) {
          /* the first one is seen from far away, and heard */
          light(c.lamp, c.id, true);
          await s.wait(1.5);
        }
        if (all) b.every = true;
        else {
          /* nobody has to answer the deputy, and nobody could keep him waiting */
          k.s = 'rings';
          k.name = '';
          b.say('Go ahead, line ' + COUNT[i]);
          await press(rush ? 0.7 : 4);
        }
        b.say(null);
        k.s = 'talks';
        A.sfx('button', { v: 0.4, r: 1.1 });
        const words = c.lines.length && !all ? ANSWER[line] : '';
        if (words && !s.fast) await s.say('vic', words, { dur: 1 });
        k.name = short(TOWN[c.who]?.name || VOICE[c.who]?.n || '').replace(/^(Mr|Mrs|Miss)\. /, '');
        const near = show(c.lamp);
        if (n) {
          if (near) await s.wait(0.55);
          light(c.lamp, c.id, !near);
          await s.wait(near ? 0.5 : 0.9);
        }
        let first = true;
        for (const l of c.lines) {
          const who = first && l[0] !== 'vic' ? VOICE[l[0]]?.n || '' : '';
          await say(l, who ? who + (all ? ', on every line' : ', on line ' + COUNT[i]) : undefined);
          if (who) first = false;
        }
        /* two hands on one chain */
        if (!c.lines.length) await s.wait(2.4);
        b.every = false;
        k.s = 'dark';
        if (!all) line++;
        n++;
        /* back to the whole town, with one more light in it: after each of the first four, then after every third */
        if (!b.hit && near && (n < 4 || n % 3 === 1 || j === speak.length - 1)) {
          const p = L.where(c.lamp!) as V3;
          wide(p.z < 8 && p.x < 60);
          await s.wait(0.7);
        }
      }

      // ---- more than can be read
      for (const k of b.key) k.s = 'rings';
      const names = new Map<string, { hand: string; read: string; at: V3 }>();
      for (const c of silent) {
        if (!has(c.lamp) || names.has(c.lamp) || on.includes(c.lamp)) continue;
        const pair = PAIRS[c.lamp],
          both = pair && pair[0].every((id) => silent.some((q) => q.id === id)),
          nm = short(TOWN[c.id].name);
        names.set(c.lamp, { hand: both ? pair[1] : nm, read: both ? pair[2] : nm, at: (L.where(c.lamp) as V3).clone().add(V(0, 0.35, 0)) });
      }
      const street = [...names].filter(([, q]) => q.at.z < 0 && q.at.x < 70 && q.at.y < 4).sort((a, c) => a[1].at.x - c[1].at.x),
        /** she reads some of them, three at a time */
        read = async (l: { read: string }[]) => {
          for (let i = 0; i + 1 < l.length && i < 9; i += 3) await s.say('vic', l.slice(i, i + 3).map((q) => q.read).join('. ') + '.', { after: 0.15 }); // prettier-ignore
        };
      const next = (l: typeof street, when: (p: V3) => boolean) => {
        for (const [lamp, q] of [...l])
          if (when(q.at)) {
            l.splice(
              l.findIndex((e) => e[1] === q),
              1,
            );
            light(lamp, silent.find((c) => c.lamp === lamp)!.id, true);
            ui.heard(q.hand, q.at, { hand: true, dur: 1.9 });
          }
      };
      if (!s.skipping) {
        /* down Main Street, and they come on as one goes by */
        s.bg(
          s.shot({
            from: [-67, 2.9, -11.4],
            to: [16, 3.2, -12.4],
            look: [-46, 2.3, -12],
            lookTo: [60, 2.3, -12],
            fov: 58,
            dur: 10,
            dof: 0,
            hand: 0.3,
          }),
        );
        const l = [...street],
          from = s.t,
          /* by the clock of the ride, so that it is the same with and without a picture */
          go = s.hook(() => (s.w === w && l.length ? next(l, (p) => p.x < -67 + 83 * smooth(0, 10, s.t - from) + 17) : go()));
        await Promise.all([read(street.map((q) => q[1])), s.wait(9.4)]);
        go();
        next(l, () => true);
      }
      /* the shops that are nobody's in particular, all at once */
      const shops = L.ids('shop').filter((k: string) => !on.includes(k));
      L.wave(shops, { from: E.cam.position, gap: 0.05 });
      on.push(...shops);
      await s.wait(1.1);

      // ---- and the shore, from the water
      wide();
      const rest = [...names].filter(([k]) => !on.includes(k)).sort((a, c) => a[1].at.x - c[1].at.x);
      const l = [...rest],
        from = s.t,
        go = s.hook(() => (s.w === w && l.length ? next(l, (p) => (s.t - from) * 46 > p.x + 90) : go()));
      await Promise.all([read(rest.map((q) => q[1])), s.wait(3.4)]);
      go();
      next(l, () => true);
      const dark = alias(last.lamp || 'house6');
      for (const k of [...L.ids('house'), ...L.ids('place')] as string[])
        if (k !== dark && k !== 'blinker' && !on.some((q) => alias(q) === k)) {
          on.push(k);
          L.on(k, r.r(0, 1.2));
        }
      for (const k of b.key) k.s = 'dark';
      await s.wait(1.6);

      // ---- one house in the middle of it all is dark
      const h = w.obj.houses?.[6];
      if (h) s.bg(s.shot({ from: [h.step.x + 1.6, 3.1, h.step.z + 23], to: [h.step.x + 0.6, 2.4, h.step.z + 13], look: [h.step.x + 0.4, 2.9, h.step.z - 3], fov: 46, dur: 15, dof: 0 })); // prettier-ignore
      if (o.before) for (const q of o.before) await say(q);
      await s.wait(5);
      light(last.lamp, 'brandt');
      const m = L.all(last.lamp || 'house6').length;
      for (let i = 1; i < m; i++) s.bg(s.wait(i * 0.16).then(() => A.sfx('switch', { v: 0.25, r: 0.9 + i * 0.03, p: L.where(last.lamp) })));
      await s.wait(m * 0.16 + 0.3);
      for (const q of last.lines) await say(q, q === last.lines[0] ? VOICE[q[0]]?.n : undefined);
      await s.wait(0.8);

      // ---- everybody
      wide();
      o.all?.();
      await s.wait(3.5);
      b.end();
      await board;
    },
    { bars: false },
  );
  /* whoever has skipped it finds the town lit all the same */
  for (const k of [...L.ids('house'), ...L.ids('shop'), ...L.ids('place'), 'station', 'police'] as string[])
    if (k !== 'blinker' && has(k) && !L.is(k)) L.on(k);
  return {
    spoke: [...speak, last].filter((c) => c.lines.length).map((c) => c.id),
    secs: s.t - t0,
    /** the people at their doors */
    off() {
      off();
      for (const a of bodies.values()) a.remove();
      bodies.clear();
    },
  };
}

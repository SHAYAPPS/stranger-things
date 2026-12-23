// The telephone exchange at the back of Halvorsen's: twelve lines. Put the plug in, turn the crank, and a telephone rings in the house you choose.
// Somebody has tied up every bell in this town with wool, and has forgotten these. A clean bell close by is more than the Lamplighter can stand:
// it leaves that house. One further off it goes to look at. And the shutters on the board tremble when something heavy walks past a line.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { clamp, damp, lerp, PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Lamplighter } from '../../actors/creatures';
import type { Dir } from '../../story/director';
import { Mini } from '../../story/mini';
import { F } from '../../kit/signs';
import { dot, type G, line, tx } from './art';
export interface Line {
  /** the number on its plate. One plate has none: somebody has pencilled a year on it, and there is a plug in it already */
  n: number;
  name: string;
  /** where its telephone hangs */
  p: THREE.Vector3;
}
/** the plates, in order, and where each house is on the painted map */
const PLATES: [n: number, name: string, x: number, z: number][] = [
  [1, 'Lindqvist', -13, -26],
  [2, 'Virtanen', 14, -29],
  [3, 'The Misses Aho', -13.4, -11],
  [4, 'School', 13.5, -1],
  [5, 'Lyric', 11.5, -15.5],
  [6, 'Barber', -13, 17],
  [7, 'Church', 0, 39],
  [8, 'Saari', 14.2, 12.5],
  [9, 'Calloway', -14, 28],
  [10, 'E. Koski', 15.5, 27.5],
  [0, '1955', -5.5, -43],
  [12, 'Up the hill', 0, -58],
];
/** the one that has been taken since 1955 */
export const TAKEN = 10;
/** the one that does not end in this town */
export const HILL = 11;
export const HERE: [number, number] = [-13, 4.5];
const RED = '#a8322a',
  LEAD = '#3a3a48',
  OAK = '#6f4526';

// ---------- the map, on the wall and in the hand
/** The street with its twelve wires. `sel`: the line somebody is thinking of; `ring`: the one that is ringing, and for how long */
export function chart(g: G, w: number, h: number, o: { sel?: number; ring?: number; t?: number } = {}) {
  const X = (x: number) => w * (0.5 + x / 46),
    Y = (z: number) => h * lerp(0.075, 0.95, (z + 60) / 104),
    r = rng(12),
    k = w / 200,
    jag = (x0: number, y0: number, x1: number, y1: number, c: string, l: number) => {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2 + r.r(-4, 4) * k, (y0 + y1) / 2 + r.r(-3, 3) * k, x1, y1);
      g.stroke();
    };
  g.fillStyle = '#e8dcba';
  g.fillRect(0, 0, w, h);
  // the street
  g.fillStyle = '#d2c094';
  g.fillRect(X(-3.6), 0, X(3.6) - X(-3.6), Y(33));
  for (const s of [-3.6, 3.6]) jag(X(s), 0, X(s), Y(33), '#7a6442', 1.4 * k);
  // wires first, houses on top of them
  PLATES.forEach(([, , x, z], i) => jag(X(HERE[0]), Y(HERE[1]), X(x), Y(z), i === o.sel ? RED : 'rgba(168,50,42,.42)', (i === o.sel ? 3 : 1.3) * k));
  PLATES.forEach(([n, , x, z], i) => {
    const cx = X(x),
      cy = Y(z),
      on = i === o.sel,
      a = (on ? 12.5 : 10.5) * k;
    if (i === TAKEN) {
      // only a pencil cross beside the road
      for (const s of [1, -1]) jag(cx - 6 * k, cy - 6 * k * s, cx + 6 * k, cy + 6 * k * s, LEAD, 2 * k);
      return;
    }
    if (i === HILL) {
      g.fillStyle = on ? RED : '#4a3a26';
      g.beginPath();
      g.moveTo(cx, cy - a);
      g.lineTo(cx + a, cy + a * 0.7);
      g.lineTo(cx - a, cy + a * 0.7);
      g.fill();
      tx(g, '12', cx, cy + a * 0.16, 30 * k, 10 * k, F.ov, 900, '#f4ead0');
      return;
    }
    g.fillStyle = on ? RED : '#f6eed8';
    g.strokeStyle = '#4a3a26';
    g.lineWidth = 1.8 * k;
    g.beginPath();
    if (i === 6) {
      // the church has a tower
      g.moveTo(cx - a, cy + a);
      g.lineTo(cx - a, cy - a * 0.5);
      g.lineTo(cx - a * 0.42, cy - a * 0.5);
      g.lineTo(cx, cy - a * 1.75);
      g.lineTo(cx + a * 0.42, cy - a * 0.5);
      g.lineTo(cx + a, cy - a * 0.5);
      g.lineTo(cx + a, cy + a);
    } else {
      g.moveTo(cx - a, cy + a);
      g.lineTo(cx - a, cy - a * 0.3);
      g.lineTo(cx, cy - a * 1.15);
      g.lineTo(cx + a, cy - a * 0.3);
      g.lineTo(cx + a, cy + a);
    }
    g.closePath();
    g.fill();
    g.stroke();
    tx(g, '' + n, cx, cy + a * 0.34, 30 * k, 14 * k, F.ov, 900, on ? '#fff6e0' : '#2f2418');
  });
  // this is where it is all plugged in
  dot(g, X(HERE[0]), Y(HERE[1]), 7 * k, 7 * k, '#c8963c');
  g.strokeStyle = '#4a3a26';
  g.lineWidth = 2 * k;
  g.stroke();
  if (o.ring !== undefined && o.ring >= 0) {
    const [, , x, z] = PLATES[o.ring];
    for (let i = 0; i < 3; i++) {
      const u = ((o.t || 0) * 0.9 + i / 3) % 1;
      g.strokeStyle = `rgba(200,120,20,${(1 - u) * 0.9})`;
      g.lineWidth = 3 * k;
      g.beginPath();
      g.arc(X(x), Y(z), (10 + 34 * u) * k, 0, TAU);
      g.stroke();
    }
  }
}
/** what is on plate i: a printed number and a name, or a year in pencil */
export function plate(g: G, i: number, w: number, h: number, on = false) {
  const [n, name] = PLATES[i];
  g.fillStyle = on ? '#fff3cf' : '#ece1c4';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(70,50,30,.6)';
  g.lineWidth = Math.max(1.5, h * 0.06);
  g.strokeRect(1, 1, w - 2, h - 2);
  if (!n) return void tx(g, name, w / 2, h * 0.55, w * 0.8, h * 0.72, F.mk, 400, LEAD);
  tx(g, '' + n, h * 0.55, h * 0.55, h, h * 0.62, F.ov, 900, RED);
  tx(g, name.replace('The ', ''), h * 1.02, h * 0.55, w - h * 1.2, h * 0.52, F.ov, 800, '#2a2018', 'left');
}

// ---------- the board in the level
export interface Exchange {
  /** the middle of its face, and which way somebody stands who uses it */
  p: THREE.Vector3;
  lines: Line[];
  /** how much each shutter trembles, 0 to 1: how near the Lamplighter is to that telephone, and how fast it walks */
  near: number[];
  /** which line is ringing, or -1, and since when */
  on: number;
  t: number;
  /** a telephone rings three times in that house. In a scene pass `s`, and the Lamplighter will hear it; gives back when it is over */
  ring(i: number, s?: Dir): Promise<boolean>;
}
/** the noise tools, if this build has them: then the ring runs along the ground, and everybody with ears hears it (docs/handbook/danger.md) */
const tools = Object.values(import.meta.glob('../../play/noise.ts', { eager: true }))[0] as any;
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
/** how far a bell in a house still hurts */
const HURTS = 10;
export function exchange(w: World, p: THREE.Vector3): Exchange {
  const homes = w.obj.homes as { door: THREE.Vector3; step: THREE.Vector3 }[],
    inHouse = (i: number) => {
      const h = homes[i],
        d = h.door.clone().sub(h.step).setY(0).normalize();
      return h.door
        .clone()
        .addScaledVector(d, 1.8)
        .setY(h.door.y + 1.4);
    },
    at = [
      w.obj.phone.clone(),
      inHouse(0),
      inHouse(1),
      V(8.7, 1.7, -3.15),
      V(11.6, 1.6, -18.4),
      V(-12.4, 1.7, 17.6),
      V(-4.8, 1.75, 34.6),
      inHouse(2),
      inHouse(3),
      inHouse(4),
      V(-5.9, 5, -39.5),
      V(0, 6, -76),
    ] as THREE.Vector3[],
    X: Exchange = { p, lines: PLATES.map(([n, name], i) => ({ n, name, p: at[i] })), near: PLATES.map(() => 0), on: -1, t: 0, ring };
  w.obj.exchange = X;
  w.ups.push((dt) => {
    if (X.on >= 0) X.t += dt;
    const L = w.obj.lamp as Lamplighter | undefined,
      up = !!L && L.vis;
    X.lines.forEach((l, i) => {
      let k = i === TAKEN ? 0.12 : 0;
      if (up && i !== HILL && i !== TAKEN) k = clamp(1.25 - flat(L!.pos, l.p) / 9) * (0.3 + 0.7 * clamp(L!.speed / 1.1));
      if (i === X.on && X.t % 2.3 < 1.05) k = 1;
      X.near[i] = damp(X.near[i], k, 7, dt);
    });
  });
  function ring(i: number, s?: Dir) {
    const l = X.lines[i];
    let n = 0,
      hit = false;
    X.on = i;
    X.t = 0;
    const once = () => {
      const far = i === HILL;
      A.sfx('ring', { p: l.p, v: far ? 0.6 : 1.1, r: 0.86, ref: far ? 14 : 9, rev: 0.7 });
      // in the earpiece
      A.sfx('ring', { v: 0.07, r: 0.7 });
      if (!far) w.obj.puff?.(l.p.x + (l.p.x < 0 ? 3 : -3), 3.2, l.p.z, 0.5);
      const L = s?.lamp;
      if (!s || far || !L || L.w !== w || !L.vis) return;
      const close = flat(L.pos, l.p) < HURTS;
      if (tools?.noise) hit = tools.noise(s, l.p, 48, 'bell', { stun: HURTS }) || hit;
      else if (close) hit = L.ring(l.p, HURTS, 3.6) || hit;
      else if (!hit) L.hear(l.p, 3);
    };
    return new Promise<boolean>((done) => {
      const step = () => {
        if (X.on !== i) return end();
        if (n < 3 && X.t >= n * 2.3) {
          n++;
          once();
        }
        if (X.t > 6.4) {
          X.on = -1;
          if (hit && s) leaves(s, l.p);
          end();
        }
      };
      let off = () => {};
      const end = () => {
        off();
        done(hit);
      };
      if (s) off = s.hook(step);
      else {
        w.ups.push(step);
        off = () => {
          w.ups.splice(w.ups.indexOf(step), 1);
        };
      }
    });
  }
  return X;
}
/** it has had enough of that house, and goes to the far end of its round */
function leaves(s: Dir, p: THREE.Vector3) {
  const L = s.lamp as (Lamplighter & { leave?: (p: THREE.Vector3) => void }) | null;
  if (!L?.patrol.length) return;
  let j = 0;
  L.patrol.forEach((q, i) => {
    if (flat(q, p) > flat(L.patrol[j], p)) j = i;
  });
  const off = s.hook(() => {
    if (L.state === 'stun') return;
    off();
    if (L.state === 'hunt' || L.state === 'script') return;
    L.pi = j;
    L.heard = null;
    L.repath = 0;
    if (L.leave) L.leave(L.patrol[j]);
  });
}

// ---------- the board in the hands
const COLS = 6,
  PX = 330,
  DX = 104,
  ROWS = [80, 232];
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
/** One plug, twelve holes and a crank. Resolves with the lines that were rung */
export class Switchboard extends Mini<number[]> {
  cls = 'dimmed';
  cursor = true;
  sel: number;
  plug = -1;
  rung: number[] = [];
  private lag = 0;
  private hold = 0;
  private ang = 0;
  private keyT = 0;
  private clickT = 0;
  private done = -1;
  private busyT = 0;
  constructor(public o: { x: Exchange; call: (i: number) => void; first?: number; bot?: number }) {
    super(940, 600);
    this.sel = o.first ?? 0;
    const p = this.at(this.sel);
    this.cx = p[0];
    this.cy = p[1];
    this.help =
      E.input.dev === 'touch'
        ? [
            ['Tap', 'Put the plug in'],
            ['Hold', 'Turn the crank'],
          ]
        : [
            ['W A S D', 'Choose a line'],
            ['use', 'Put the plug in, then hold: turn the crank'],
            ['act', 'Hang up'],
          ];
  }
  private at(i: number): [number, number] {
    return [PX + (i % COLS) * DX, ROWS[(i / COLS) | 0] + 62];
  }
  private hung() {
    if (this.ended) return;
    A.sfx('switch', { v: 0.6, r: 0.8 });
    this.win(this.rung, 0.1);
  }
  step(dt: number) {
    const i = E.input,
      X = this.o.x;
    this.keyT -= dt;
    this.busyT -= dt;
    const kx = (i.mx > 0.5 ? 1 : i.mx < -0.5 ? -1 : 0) || (i.hit.has('right') ? 1 : i.hit.has('left') ? -1 : 0),
      ky = (i.my > 0.5 ? -1 : i.my < -0.5 ? 1 : 0) || (i.hit.has('down') ? 1 : i.hit.has('up') ? -1 : 0);
    if ((kx || ky) && this.keyT <= 0) {
      this.keyT = 0.2;
      const c = clamp((this.sel % COLS) + kx, 0, COLS - 1),
        r = clamp(((this.sel / COLS) | 0) + ky, 0, 1);
      this.sel = r * COLS + c;
      [this.cx, this.cy] = this.at(this.sel);
      A.sfx('ui', { v: 0.4 });
    } else if (!kx && !ky) this.keyT = 0;
    const back = this.cy > 512 && this.cx > 40 && this.cx < 230,
      crank = Math.hypot(this.cx - 846, this.cy - 502) < 74;
    for (let k = 0; k < 12; k++) {
      const [x, y] = this.at(k);
      if (Math.abs(this.cx - x) < DX / 2 && this.cy > y - 74 && this.cy < y + 78) this.sel = k;
    }
    if (i.hit.has('act')) return this.hung();
    const press = this.click || (i.hit.has('use') && !i.locked);
    if (press && back) return this.hung();
    if (press && !crank && this.sel !== this.plug) {
      if (this.sel === TAKEN) {
        A.sfx('buzz', { v: 0.16, r: 0.5 });
        this.busyT = 2.2;
      } else {
        this.plug = this.sel;
        this.done = -1;
        this.hold = 0;
        this.lag = 0.3;
        A.sfx('plug', { v: 0.7 });
        A.sfx('switch', { v: 0.6, r: 1.25 });
        if (X.on >= 0) X.on = -1;
      }
    }
    this.lag -= dt;
    const turn = (i.down.has('use') || this.held) && this.plug >= 0 && (this.sel === this.plug || crank) && X.on < 0 && this.lag <= 0 && !this.ended;
    if (turn) {
      this.hold += dt / 1.05;
      this.ang += dt * 9;
      this.clickT -= dt;
      if (this.clickT <= 0) {
        this.clickT = 0.52;
        A.sfx('crank', { v: 0.4, r: 0.9 + 0.25 * this.hold });
      }
      if (this.hold >= 1) this.call();
    } else this.hold = Math.max(0, this.hold - dt * 1.4);
    if (this.rung.length && X.on < 0 && this.plug === this.rung[this.rung.length - 1] && this.done !== this.plug && this.hold === 0)
      this.done = this.plug;
  }
  private call() {
    this.hold = 0;
    this.done = -1;
    this.rung.push(this.plug);
    this.o.call(this.plug);
  }
  auto() {
    this.bot = 1;
    if (this.ended) return;
    this.plug = this.sel = this.o.bot ?? 0;
    this.call();
    this.win(this.rung, 0);
  }
  draw(g: G) {
    const W = this.W,
      H = this.H,
      X = this.o.x,
      t = this.t;
    // oak
    rr(g, 8, 8, W - 16, H - 16, 16);
    const b = g.createLinearGradient(0, 0, W * 0.3, H);
    b.addColorStop(0, '#8a5a32');
    b.addColorStop(0.5, OAK);
    b.addColorStop(1, '#472b17');
    g.fillStyle = b;
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 34; i++) {
      g.strokeStyle = `rgba(40,20,8,${0.05 + 0.07 * ((i * 7) % 5)})`;
      g.lineWidth = 1 + (i % 3);
      g.beginPath();
      g.moveTo(0, i * 19 + 6);
      g.bezierCurveTo(W * 0.3, i * 19 + 14 * Math.sin(i), W * 0.6, i * 19 - 12 * Math.cos(i * 2), W, i * 19 + 8);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = 'rgba(255,226,170,.28)';
    g.lineWidth = 2.5;
    rr(g, 16, 16, W - 32, H - 32, 11);
    g.stroke();
    // the map, on four tacks
    g.save();
    g.translate(136, 262);
    g.rotate(-0.012);
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 4;
    g.fillStyle = '#e8dcba';
    g.fillRect(-98, -222, 196, 444);
    g.shadowColor = 'transparent';
    g.translate(-98, -222);
    chart(g, 196, 444, { sel: this.sel, ring: X.on, t: X.t });
    for (const x of [9, 187]) for (const y of [9, 435]) dot(g, x, y, 4.5, 4.5, '#c8a45a');
    g.restore();
    // the black face
    rr(g, 262, 36, 650, 384, 8);
    g.fillStyle = '#1d1a17';
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,.7)';
    g.lineWidth = 5;
    g.stroke();
    for (let i = 0; i < 12; i++) this.hole(g, i, t);
    // the shelf, and the cords that nobody is using
    const sh = g.createLinearGradient(0, 420, 0, 446);
    sh.addColorStop(0, '#a87444');
    sh.addColorStop(1, '#5a3519');
    g.fillStyle = sh;
    g.fillRect(262, 420, 650, 26);
    for (let i = 0; i < 5; i++) {
      if (i === 2 && this.plug >= 0) continue;
      this.plugAt(g, 330 + i * 74, 420, i === 2 ? RED : ['#5f7a4a', '#c8a45a', '', '#3f5a6a', '#8a7a6a'][i]);
    }
    if (this.plug >= 0) {
      const [x, y] = this.at(this.plug);
      this.cord(g, 478, 422, x, y + 10, RED);
      this.plugIn(g, x, y, RED);
    }
    this.crank(g);
    // what to say
    const l = X.lines[this.sel],
      on = X.on >= 0,
      txt = this.busyT > 0 ? 'Taken' : on ? 'Ringing' : this.done === this.sel ? 'Nobody' : '';
    g.textAlign = 'left';
    tx(g, (l.n ? l.n + '  ' : '') + l.name, 330, 494, 340, 40, l.n ? F.cap : F.mk, 400, '#ffeccb', 'left');
    tx(
      g,
      txt || (this.plug === this.sel ? 'Hold to turn the crank' : this.sel === TAKEN ? 'There is a plug in it already' : ''),
      330,
      536,
      360,
      22,
      F.ov,
      700,
      on ? '#ffc870' : 'rgba(255,236,203,.72)',
      'left',
    );
    // for a finger: the way out
    rr(g, 48, 512, 176, 50, 10);
    g.fillStyle = 'rgba(0,0,0,.34)';
    g.fill();
    g.strokeStyle = 'rgba(255,226,170,.34)';
    g.lineWidth = 2;
    g.stroke();
    tx(g, 'Hang up', 136, 538, 150, 22, F.ov, 800, '#ffeccb');
  }
  private hole(g: G, i: number, t: number) {
    const [x, y] = this.at(i),
      X = this.o.x,
      k = X.near[i],
      on = this.sel === i,
      sh = k * Math.sin(t * 47 + i * 2) * 2.2;
    if (on) {
      rr(g, x - DX / 2 + 3, y - 74, DX - 6, 152, 9);
      g.fillStyle = 'rgba(255,196,110,.13)';
      g.fill();
      g.strokeStyle = 'rgba(255,206,130,.75)';
      g.lineWidth = 2;
      g.stroke();
    }
    // behind the shutter it is dark. When it trembles it shows
    rr(g, x - 32, y - 66, 64, 44, 5);
    g.fillStyle = '#050403';
    g.fill();
    g.save();
    g.translate(x + sh, y - 23 + Math.abs(sh) * 0.4);
    g.rotate(sh * 0.012);
    const open = 1 - 0.16 * k * (0.6 + 0.4 * Math.sin(t * 31 + i)),
      q = g.createLinearGradient(-30, -42, 30, 0);
    q.addColorStop(0, '#f2d488');
    q.addColorStop(0.45, '#b98a3c');
    q.addColorStop(1, '#7d5a24');
    g.fillStyle = q;
    rr(g, -30, -42 * open, 60, 42 * open, 4);
    g.fill();
    g.strokeStyle = 'rgba(60,36,10,.8)';
    g.lineWidth = 1.6;
    g.stroke();
    const n = X.lines[i].n;
    if (n) tx(g, '' + n, 0, -21 * open, 46, 25, F.ov, 900, '#3a240c');
    g.restore();
    // brass round a hole
    const br = g.createRadialGradient(x - 5, y - 5, 2, x, y, 18);
    br.addColorStop(0, '#ffe9b0');
    br.addColorStop(1, '#8a6428');
    dot(g, x, y, 15, 15, '#000');
    g.fillStyle = br;
    g.beginPath();
    g.arc(x, y, 14, 0, TAU);
    g.fill();
    dot(g, x, y, 7.5, 7.5, '#060403');
    if (i === TAKEN) {
      this.cord(g, x + 46, y + 238, x, y + 10, '#6a6252');
      this.plugIn(g, x, y, '#6a6252');
    }
    g.save();
    g.translate(x - 45, y + 34);
    plate(g, i, 90, 28, on);
    g.restore();
  }
  private cord(g: G, x0: number, y0: number, x1: number, y1: number, c: string) {
    const drop = 44 + Math.abs(x1 - x0) * 0.1;
    for (const [col, l] of [
      ['rgba(0,0,0,.45)', 9],
      [c, 6],
      ['rgba(255,255,255,.16)', 1.5],
    ] as [string, number][]) {
      g.strokeStyle = col;
      g.lineWidth = l;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x0, y0);
      g.bezierCurveTo(x0, y0 - 60, x1, y1 + drop + 60, x1, y1);
      g.stroke();
    }
  }
  /** a plug that stands in the shelf, waiting */
  private plugAt(g: G, x: number, y: number, c: string) {
    g.fillStyle = c;
    rr(g, x - 9, y - 34, 18, 34, 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.fillRect(x - 5, y - 31, 3, 26);
    g.fillStyle = '#e6c884';
    g.fillRect(x - 3.5, y - 54, 7, 21);
    dot(g, x, y - 55, 4.6, 4.6, '#f4dca0');
  }
  /** one that is in its hole, seen from its end */
  private plugIn(g: G, x: number, y: number, c: string) {
    dot(g, x, y, 12.5, 12.5, 'rgba(0,0,0,.55)');
    dot(g, x, y, 10.5, 10.5, c);
    dot(g, x - 3, y - 3.5, 3.4, 3.4, 'rgba(255,255,255,.4)');
  }
  private crank(g: G) {
    const x = 846,
      y = 502,
      a = this.ang - 0.7;
    dot(g, x + 3, y + 4, 52, 52, 'rgba(0,0,0,.35)');
    const q = g.createRadialGradient(x - 14, y - 16, 4, x, y, 52);
    q.addColorStop(0, '#f0d48a');
    q.addColorStop(1, '#7a5722');
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, y, 34, 0, TAU);
    g.fill();
    // how much of a ring is in it
    g.lineWidth = 7;
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.arc(x, y, 45, 0, TAU);
    g.stroke();
    if (this.hold > 0) {
      g.strokeStyle = '#ffc56a';
      g.beginPath();
      g.arc(x, y, 45, -PI / 2, -PI / 2 + TAU * clamp(this.hold));
      g.stroke();
    }
    const ex = x + 58 * Math.cos(a),
      ey = y + 58 * Math.sin(a);
    g.lineCap = 'round';
    line(g, x, y, ex, ey, '#4a3212', 15);
    line(g, x, y, ex, ey, '#d8b060', 10);
    dot(g, x, y, 10, 10, '#5a3f18');
    dot(g, ex, ey, 14, 14, '#2a1710');
    dot(g, ex - 4, ey - 4, 4.5, 4.5, 'rgba(255,255,255,.35)');
  }
}
/**
 * Somebody stands at the exchange. Comes back when they hang up, with the lines they have rung.
 * `on` is told about every call when its ringing is over: which line, and whether the Lamplighter could not stand it
 */
export function operate(s: Dir, o: { first?: number; bot?: number; on?: (i: number, hit: boolean) => void } = {}): Promise<number[]> {
  const x = s.w.obj.exchange as Exchange;
  return s.mini(new Switchboard({ x, first: o.first, bot: o.bot, call: (i) => void x.ring(i, s).then((hit) => o.on?.(i, hit)) }));
}

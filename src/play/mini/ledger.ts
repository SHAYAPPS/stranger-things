// A table under a lamp, a few things in a row, and a ledger with one line for every year. Pick a thing up, turn it over, and it says whose
// it was. That goes on its tag, and the tag goes on its line. The column "Name" is printed in the book; nobody has ever filled it in.
import * as THREE from 'three';
import { mat, patch } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, rng, smooth, PI, V } from '../../core/util';
import { Stage, Rub, mid, snd, stick, slip, io, back, paper, upright, CP, OV, type G } from './h3-bench';
import { ink, write, type Written } from './h3-hand';
import { THINGS, type Model, type Thing } from './h3-things';
export { THINGS, type Thing } from './h3-things';

// ---------------------------------------------------------------- the book
export interface Line {
  year: number;
  /** typed: 21 letters at most */
  what: string;
  /** in his own hand: 17 letters at most */
  sky: string;
  /** what he says about it, if somebody asks */
  weather: string;
}
const SKIES =
  'Clear, 31|Ground fog|North 5, gusts|Drizzle|Overcast, 44|Clear, 28|West 3, haze|Flat calm|Rain, then none|First snow|Clear, 35|Fog, three hours|Rain, then stars|Overcast|West 4|Warm, 58|Sleet|Clear, 30|Fog|South 2, haze|Dry. Leaves down|Rain|Clear, 33|Early snow|West 5|Overcast, 40|Clear|Mist at dawn|Rain, 41|North 3|Hail, briefly|Clear, 27|Fog, then clear|Sleet from west|First frost|Clear. No wind'.split(
    '|',
  );
const KNOWN: Record<number, [string, string]> = {
  1951: ['Calloway, W. and E.', 'Clear, and colder than we had forecast.'],
  1952: ['Surveyor. Walked in.', 'Fog to the knee. It lifted at four.'],
  1953: ['Resident. Went back.', 'Wind from the north. It had put out every lamp on the dock.'],
  1958: ['Trapper. Assisted.', 'Flat calm. You could have heard a cup put down.'],
  1963: ['Hitchhiker. Assisted.', 'Rain until nine. Then stars. A great many stars.'],
  1971: ['Motorist. Assisted.', 'Dry leaves. There was a radio playing.'],
  1984: ['Maki, L. It chose.', 'Sleet, from the west. It was over before I got there.'],
  1985: ['Camper. Assisted.', 'First frost. The moon was one day short of full.'],
  1986: ['Maki, T. Not mine.', 'Clear. No wind at all.'],
};
/** and all the others: what they were, as far as he took notice. Who they were is in src/play/finds/thirtysix.ts */
const WAS: Record<number, string> = {
  1954: 'Cook. Assisted.',
  1955: 'Lineman. Assisted.',
  1956: 'Teacher. Assisted.',
  1957: 'Substitute. Assisted.',
  1959: 'Hunter. Assisted.',
  1960: 'Press. Assisted.',
  1961: 'Boatwright. Assisted.',
  1962: 'Waitress. Assisted.',
  1964: 'Warden. Assisted.',
  1965: 'Visitor. Assisted.',
  1966: 'Musician. Assisted.',
  1967: 'Soldier. Assisted.',
  1968: 'Resident. Assisted.',
  1969: 'Repairman. Assisted.',
  1970: 'Hiker. Walked in.',
  1972: 'Driver. Assisted.',
  1973: 'Carrier. Assisted.',
  1974: 'County man. Assisted.',
  1975: 'Geologist. Assisted.',
  1976: 'Painter. Assisted.',
  1977: 'Caller. Assisted.',
  1978: 'Runner. Did not stop.',
  1979: 'Lost a dog. Assisted.',
  1980: 'Census. Assisted.',
  1981: 'Driver. Assisted.',
  1982: 'Astronomer. Assisted.',
  1983: 'Singer. Assisted.',
};
/** thirty-six lines, 1951 to 1986: what people were, and the weather. A name stands there only three times */
export const LINES: Line[] = SKIES.map((sky, i) => {
  const year = 1951 + i,
    k = KNOWN[year];
  return { year, sky, what: k?.[0] ?? WAS[year], weather: k?.[1] ?? sky + '.' };
});

// the right-hand page, in metres: from its left edge, from its top
const PW = 0.2,
  PH = 0.3,
  TOP = 0.0185,
  ROW = 0.0075,
  COL = [0.006, 0.027, 0.108, 0.1545];
const rowY = (i: number) => TOP + (i + 0.5) * ROW;
function page(lines: Line[], pencil: string | null) {
  const S = 1024 / PW,
    [c, g] = canvas(1024, Math.round(PH * S));
  g.drawImage(paper('#e0d2ae', 512, 768, { seed: 36, old: 0.9 }), 0, 0, c.width, c.height);
  g.scale(S / 1000, S / 1000);
  /* from here on in millimetres */
  g.strokeStyle = 'rgba(70,104,120,.42)';
  g.lineWidth = 0.18;
  for (let i = 0; i <= 37; i++) {
    const y = (TOP + i * ROW) * 1000;
    g.beginPath();
    g.moveTo(3, y);
    g.lineTo(197, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(176,60,40,.55)';
  g.lineWidth = 0.25;
  for (const x of [COL[1] - 0.003, COL[2] - 0.003, COL[3] - 0.003])
    for (const d of [0, 0.8]) {
      g.beginPath();
      g.moveTo(x * 1000 + d, 4);
      g.lineTo(x * 1000 + d, 297);
      g.stroke();
    }
  g.strokeStyle = '#3a3226';
  g.lineWidth = 0.5;
  g.beginPath();
  g.moveTo(3, TOP * 1000 - 0.4);
  g.lineTo(197, TOP * 1000 - 0.4);
  g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = '#2c2011';
  g.font = `800 6.2px ${OV}`;
  ['Year', 'Entry', 'Weather', 'Name'].forEach((t, i) => g.fillText(t, COL[i] * 1000, 11.5));
  const r = rng(77);
  lines.forEach((l, i) => {
    const y = rowY(i) * 1000 + 0.35;
    /* struck hard: he has never changed the ribbon late */
    g.font = `700 7px ${CP}`;
    g.fillStyle = `rgba(14,11,8,${r.r(0.9, 1)})`;
    g.fillText(String(l.year), COL[0] * 1000 + r.r(-0.15, 0.15), y);
    /* a machine whose e sits a little high */
    let x = COL[1] * 1000;
    for (const ch of l.what) {
      g.fillStyle = `rgba(14,11,8,${r.r(0.84, 1)})`;
      g.fillText(ch, x, y + (ch === 'e' ? -0.22 : 0) + r.r(-0.07, 0.07));
      x += Math.min(4.2, 77.5 / Math.max(1, l.what.length));
    }
    const w = write(l.sky, { size: 5, seed: i + 3, wild: 0.18, slant: 0.24, gap: 1.6 }),
      k = Math.min(1, 42 / w.w);
    g.save();
    g.translate(COL[2] * 1000, y + 2.2);
    g.scale(k, 1);
    ink(g, w.strokes, 0, 0, { tool: 'pen', w: 0.74, col: '#13224e', seed: i });
    g.restore();
  });
  if (pencil) {
    /* under the last line, and somebody has begun to rub it out */
    const w = write(pencil, { size: 5.6, seed: 9, wild: 0.4, slant: 0.2 }),
      y = rowY(lines.length) * 1000 + 2.2;
    ink(g, w.strokes, COL[3] * 1000 + 1, y, { tool: 'pencil', w: 0.72, col: '#45424a', alpha: 0.7 });
    g.fillStyle = 'rgba(238,226,196,.3)';
    for (let i = 0; i < 16; i++) g.fillRect(COL[3] * 1000 + r.r(-1, 30), y - r.r(0, 6), r.r(3, 12), 0.7);
  }
  /* where a hand has rested for thirty-five years */
  const q = g.createRadialGradient(150, 262, 5, 150, 262, 74);
  q.addColorStop(0, 'rgba(110,70,30,.13)');
  q.addColorStop(1, 'rgba(110,70,30,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 200, 300);
  return c;
}
function cover() {
  const [c, g] = canvas(683, 1024);
  g.drawImage(paper('#e6dabb', 512, 768, { seed: 6, old: 1 }), 0, 0, 683, 1024);
  g.strokeStyle = '#3a3226';
  g.lineWidth = 3;
  g.strokeRect(70, 150, 543, 420);
  g.lineWidth = 1;
  g.strokeRect(80, 160, 523, 400);
  g.textAlign = 'center';
  g.fillStyle = '#2c251a';
  g.font = `700 34px ${OV}`;
  g.fillText('NAVAL ACOUSTIC STATION', 341, 226);
  g.font = `600 26px ${OV}`;
  g.fillText('Marrow, Michigan', 341, 268);
  g.font = `40px ${CP}`;
  g.fillText('Annual', 341, 356);
  g.fillText('reconciliation', 341, 402);
  g.font = `30px ${CP}`;
  g.fillText('1951 -', 341, 462);
  ink(g, write('C. Vale', { size: 54, seed: 3, slant: 0.28, wild: 0.2 }).strokes, 250, 536, { tool: 'pen', w: 4.4, col: '#23386a' });
  g.save();
  g.translate(480, 760);
  g.rotate(-0.12);
  g.strokeStyle = g.fillStyle = 'rgba(150,44,30,.5)';
  g.lineWidth = 6;
  g.strokeRect(-150, -42, 300, 84);
  g.font = `800 40px ${OV}`;
  g.fillText('DO NOT COPY', 0, 15);
  g.restore();
  return c;
}
/** half an open book: the paper rises out of the fold and falls to the edge */
function leaf(side: 1 | -1, m: THREE.Material) {
  const n = 26,
    g = new THREE.PlaneGeometry(PW, PH, n, 1),
    p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + PW / 2;
    p.setXYZ(i, side > 0 ? x : x - PW, rise(side > 0 ? x : PW - x), -p.getY(i));
  }
  g.computeVertexNormals();
  const q = new THREE.Mesh(g, m);
  q.receiveShadow = true;
  return q;
}
const rise = (x: number) => 0.006 + 0.0135 * (1 - Math.exp(-x / 0.014)) - 0.0055 * Math.pow(x / PW, 2);

// ---------------------------------------------------------------- the game
export interface Reckoned {
  /** in the order in which they were laid down */
  order: string[];
  /** how often a tag was held to the wrong line */
  wrong: number;
  /** the parts somebody has tried: the rule clicked open, the snare snapped... */
  tried: string[];
  /** the name in pencil under the last line was seen */
  pencil: boolean;
  secs: number;
}
export interface LedgerOpts {
  /** the middle of the table top: a place in the level. Without it the game brings a table and a lamp of its own */
  at?: THREE.Vector3;
  /** the way the player looks, like the yaw of somebody who sits there */
  yaw?: number;
  /** which things: ids of THINGS, or things of your own. Four or five are right */
  things?: (string | Thing)[];
  /** other words in the book. The secrets know who all thirty-six were */
  lines?: Partial<Record<number, Partial<Line>>>;
  /** in pencil under 1986 */
  pencil?: string | null;
  /** at the end a pencil lies there, to be pushed across the table. What it is for is said by somebody else */
  push?: boolean;
  /** people who sit where the lens is */
  hide?: Actor[];
  /** more or less light on the table than usual */
  lamp?: number;
  onPick?: (t: Thing) => void;
  /** it has been turned over, and the tag is being written */
  onTell?: (t: Thing) => void;
  /** the tag lies on its line. The next one waits until what this returns is finished; the hand does not */
  onLay?: (t: Thing, l: Line, first: boolean) => void | Promise<unknown>;
  /** held to a line where it does not belong */
  onWrong?: (t: Thing, l: Line) => void;
  /** a part has moved: 'open', 'snap', 'leaf' (one falls out of the map), 'stone' (out of the boot), 'ring', 'note', 'wet'... */
  onTry?: (t: Thing, what: string) => void;
  /** somebody has seen the name in pencil */
  onPencil?: (name: string) => void;
  /** all are laid down */
  onAll?: () => void | Promise<unknown>;
  /** the pencil has come to rest on the other side */
  onPush?: () => void;
}
interface Item {
  t: Thing;
  m: Model;
  /** where it lies */
  p: THREE.Vector3;
  yaw: number;
  /** 0 on the table, 1 in the hand */
  k: number;
  /** 0 not yet, 1 all of it is on the tag */
  told: number;
  /** it comes up a little when one reaches for it */
  up: number;
  laid: boolean;
  wrong: number;
  w: Written;
  tag?: THREE.Mesh;
  /** its true middle, and how big it is just now: some of them fold out */
  mid: THREE.Vector3;
  big: number;
}
const Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  M1 = new THREE.Matrix4(),
  Y = V(0, 1, 0),
  BOX = new THREE.Box3(),
  C1 = V();
export class Ledger extends Stage<Reckoned> {
  private items: Item[] = [];
  private lines: Line[];
  private state: 'table' | 'hand' | 'page' | 'end' | 'push' = 'table';
  private it: Item | null = null;
  private near = -1;
  private rot = new THREE.Quaternion();
  private av = V();
  private hold = V(0, 0, -0.36);
  private rad = 0.085;
  private stay = 0;
  private idle = 0;
  private press = 0;
  private moved = 0;
  private row = 14;
  private rowK = 14;
  private lastRow = -1;
  private busy: Promise<unknown> | null = null;
  private ruler = new THREE.Group();
  private tagG = new THREE.Group();
  private tagT: THREE.CanvasTexture | null = null;
  private lift = 0;
  private bits: { m: THREE.Object3D; v: THREE.Vector3; w: number; rest: boolean }[] = [];
  private moth: { g: THREE.Group; wing: THREE.Object3D[]; k: number; to: THREE.Vector3 } | null = null;
  private seenPencil = 0;
  private pencil = new THREE.Group();
  private pv = 0;
  private pz = 0.2;
  private pt = 0;
  private order: string[] = [];
  private tried: string[] = [];
  private wrongs = 0;
  private secs = 0;
  private junk: { dispose(): void }[] = [];
  private lampK = 1;
  private pageK = 0;
  private scr = new Rub((d, t, v) => A.nz(d, t, 0.045, 0.17 + 0.23 * v, { f: lerp(2300, 4200, v), q: 1.4, a: 0.01 }), 0.04);
  private wood = new Rub((d, t, v) => A.nz(d, t, 0.07, 0.12 + 0.36 * v, { f: lerp(420, 900, v), q: 1.1, a: 0.015 }), 0.045);
  /** fingers on whatever it is, while it is being turned */
  private skin = new Rub((d, t, v) => A.nz(d, t, 0.1, 0.12 + 0.3 * v, { k: 'pink', f: lerp(420, 1150, v), q: 0.8, a: 0.03 }), 0.07);
  private botT = 0;
  private tagBox = { x: 0, y: 0, w: 0, h: 0 };
  constructor(public o: LedgerOpts = {}) {
    super();
    this.lines = LINES.map((l) => ({ ...l, ...(o.lines?.[l.year] || {}) }));
    this.help = this.lines_('table');
    this.cursor = false;
    this.glide = 7;
    this.soft = 1;
    this.fov = 40;
  }
  // ---- making it
  protected build() {
    const o = this.o,
      root = this.root,
      keep = <T extends { dispose(): void }>(t: T) => (this.junk.push(t), t),
      tex = (c: HTMLCanvasElement) => {
        const t = keep(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      },
      face = (t: THREE.Texture, rough = 0.9) => {
        const m = keep(new THREE.MeshStandardMaterial({ map: t, roughness: rough }));
        patch(m, {});
        return m;
      };
    if (o.at) root.position.copy(o.at);
    else {
      /* a table that belongs to nobody, in front of whoever is playing */
      const f = E.player.pos,
        a = E.player.yaw;
      root.position.set(f.x + Math.sin(a) * 0.7, f.y + 0.75, f.z + Math.cos(a) * 0.7);
      o.yaw ??= a;
    }
    root.rotation.y = (o.yaw ?? 0) + PI;
    root.updateMatrixWorld(true);
    this.gone = o.hide ?? [];
    const b = mid();
    if (!o.at) {
      b.use(mat('wood', { rough: 0.6 }), '#6e4a2c');
      b.box(0, -0.02, 0, 1.5, 0.04, 0.86, { r: 0.006 });
      b.box(0, -0.075, 0, 1.36, 0.07, 0.72);
      for (const x of [-0.66, 0.66]) for (const z of [-0.34, 0.34]) b.box(x, -0.4, z, 0.06, 0.7, 0.06);
    }
    // ---- book: boards, two blocks of paper, two pages
    b.use(mat('fabric', { rough: 0.85 }), '#24443c').box(0, 0.003, 0, 0.424, 0.006, 0.314, { r: 0.002 });
    b.use(mat('fabric', { rough: 0.7 }), '#7a2f22');
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * 0.199, 0.0033, z * 0.144, 0.028, 0.0062, 0.028, { r: 0.002 });
    b.use(mat(null, { rough: 0.9, key: 'h3block' }), '#d9cba4');
    for (const s of [-1, 1]) {
      const p: number[][] = [];
      for (let i = 0; i <= 14; i++) p.push([s * (0.0006 + (PW * i) / 14), rise((PW * i) / 14) - 0.0004]);
      p.push([s * PW, 0.006], [0, 0.006]);
      b.prism(s > 0 ? p.reverse() : p, -PH / 2 + 0.0004, PH / 2 - 0.0004);
    }
    b.build(root);
    root.add(leaf(1, face(tex(page(this.lines, o.pencil === undefined ? 'Koski' : o.pencil)))), leaf(-1, face(tex(cover()))));
    // ---- a ruler to read by, a tag on a string, a pencil
    const rl = mid();
    rl.use(mat('wood', { rough: 0.4 }), '#c89a54').box(0, 0, 0, 0.232, 0.0028, 0.0145, { r: 0.0009 });
    rl.use(mat(null, { rough: 0.35, metal: 0.8, key: 'h3brass' }), '#c9a254').box(0, 0.0004, -0.0071, 0.232, 0.0026, 0.0009);
    rl.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#3a2414');
    for (let i = 0; i <= 44; i++) rl.box(-0.111 + i * 0.00505, 0.00145, -0.0042, 0.0004, 0.0002, i % 5 ? 0.0032 : 0.0058);
    rl.build(this.ruler);
    root.add(this.ruler);
    this.ruler.position.set(PW / 2, 0.022, PH / 2 + 0.03);
    this.tagG.visible = false;
    root.add(this.tagG);
    const pe = mid();
    pe.use(mat(null, { rough: 0.45, key: 'h3penc' }), '#1f5f58')
      .push()
      .rx(PI / 2);
    pe.cyl(0, -0.01, 0, 0.0038, 0.0038, 0.145, 6);
    pe.use(mat('wood', { rough: 0.7 }), '#d8b078').cyl(0, 0.135, 0, 0.0038, 0.001, 0.014, 12);
    pe.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#22201f').cyl(0, 0.149, 0, 0.001, 0.0002, 0.0035, 8);
    pe.use(mat(null, { rough: 0.35, metal: 0.8, key: 'h3brass' }), '#c9a254').cyl(0, -0.02, 0, 0.0041, 0.0041, 0.011, 12);
    pe.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#c8705a').cyl(0, -0.029, 0, 0.0036, 0.0039, 0.009, 12);
    pe.pop().build(this.pencil);
    root.add(this.pencil);
    // ---- the things
    const known: Thing[] = [];
    for (const id of o.things ?? ['rule', 'snare', 'map', 'boots']) {
      const t = typeof id === 'string' ? THINGS[id] : id;
      if (t) known.push(t);
      else console.error('Ledger: no such thing', id);
    }
    this.items = known.map((t, i) => {
      const m = t.build();
      m.g.traverse((x: any) => x.isMesh && (x.castShadow = true));
      root.add(m.g);
      return {
        t,
        m,
        p: V(),
        yaw: 0,
        k: 0,
        told: 0,
        up: 0,
        laid: false,
        wrong: 0,
        w: write(t.tag, { size: 52, seed: 60 + i, wild: 0.45, slant: 0.12 }),
        mid: V(),
        big: m.r,
      };
    });
    this.place();
    /* light: one lamp over the table, and a little from the side of whoever holds the thing */
    this.lampK = o.lamp ?? 1;
  }
  protected sweep() {
    this.junk.forEach((j) => j.dispose());
    this.items.forEach((i) => i.m.dispose());
    this.tagT?.dispose();
  }
  /** round the book, the big ones at the back */
  private place() {
    const tall = upright(),
      n = this.items.length,
      spots = tall
        ? [
            [-0.135, 0.235],
            [0.098, 0.24],
            [-0.125, -0.245],
            [0.12, -0.262],
            [0, -0.27],
            [0, 0.25],
          ]
        : [
            [-0.338, 0.075],
            [-0.33, -0.1],
            [0.335, 0.085],
            [0.36, -0.11],
            [-0.1, -0.262],
            [0.13, -0.27],
          ],
      free = [...spots.slice(0, Math.max(n, 1))],
      /* the biggest thing gets the place furthest away */
      by = [...this.items].sort((a, b) => b.m.r - a.m.r),
      /* and on a wide screen only the smallest lie behind the book: something tall would be cut off up there */
      behind = tall ? [] : free.splice(4);
    for (const it of by) {
      if (!free.length) free.push(...behind.splice(0, 1));
      let k = 0;
      free.forEach((s, i) => {
        if (s[1] < free[k][1]) k = i;
      });
      const [x, z] = free.splice(it === by[0] || free.length === 1 ? k : Math.floor(free.length / 2), 1)[0];
      it.p.set(x, it.m.y + 0.0005, z);
      it.yaw = (x < 0 ? 0.25 : -0.25) + 0.13 * Math.sin(x * 40);
      /* long things lie across, so that nothing leans over the book */
      if (tall && it.m.r > 0.1) it.yaw = PI / 2 - 0.1;
    }
  }
  protected layout() {
    if (this.items.length) this.place();
  }
  // ---- playing it
  play(dt: number) {
    const i = E.input;
    this.secs += dt;
    this.pt += dt;
    this.idle = this.on || this.dx || this.dy || i.mx || i.my ? 0 : this.idle + dt;
    for (const it of this.items) it.m.tick(dt);
    if (!this.items.length && this.state !== 'end') {
      this.go('end');
      this.win(this.result(), 0.6);
    }
    this.fall(dt);
    if (this.bot) this.robot(dt);
    else if (this.state === 'table') this.table(dt);
    else if (this.state === 'hand') this.turn(dt);
    else if (this.state === 'page') this.read(dt);
    else if (this.state === 'push') this.shove(dt);
    if (this.state === 'hand' && this.it) this.telling(dt);
    if (this.moth) this.flutter(dt);
    this.rowK = damp(this.rowK, this.row, 16, dt);
  }
  private table(dt: number) {
    this.steer(dt, Math.min(this.W, this.H) * 0.8);
    this.near = -1;
    let best = E.input.dev === 'touch' ? 74 : 84;
    this.items.forEach((it, n) => {
      if (it.laid) return;
      const [x, y] = this.onSheet(it.m.g.getWorldPosition(V())),
        d = Math.hypot(x - this.cx, y - this.cy);
      if (d < best) {
        best = d;
        this.near = n;
      }
    });
    const book = this.near < 0 && this.overPage();
    if (!this.hit) return;
    if (this.near >= 0) this.take(this.items[this.near]);
    else if (book) {
      this.go('page');
      A.sfx('paper', { v: 0.4 });
    }
  }
  private overPage() {
    const q = this.plane(this.root.localToWorld(V(0, 0.018, 0)), V(0, 1, 0));
    if (!q) return false;
    this.root.worldToLocal(q);
    return Math.abs(q.x) < PW && Math.abs(q.z) < PH / 2;
  }
  /** which keys do what, where we are now */
  private lines_(s: Ledger['state']): [string, string][] {
    if (E.input.dev === 'touch')
      return s === 'table'
        ? [['Tap', 'Pick it up']]
        : s === 'hand'
          ? [
              ['Drag', 'Turn it'],
              ['Tap', 'Try it'],
            ]
          : s === 'page' && this.it
            ? [['Drag', 'Find the line, let go']]
            : [];
    return s === 'table'
      ? [['use', 'Pick it up']]
      : s === 'hand'
        ? [
            [stick(), 'Turn it'],
            ['use', 'Try it'],
            ['act', 'Put it back'],
          ]
        : s === 'page'
          ? this.it
            ? [
                ['use', 'Lay it on this line'],
                ['act', 'Back'],
              ]
            : [['act', 'Back']]
          : [];
  }
  private go(s: Ledger['state']) {
    this.state = s;
    this.tell(this.lines_(s));
    this.pt = 0;
    this.idle = 0;
    this.press = this.moved = 0;
  }
  private take(it: Item) {
    this.it = it;
    this.go('hand');
    this.stay = 0;
    this.av.set(0, 0, 0);
    this.rot.setFromEuler(it.m.hold);
    snd({ v: 2.4 }, (d, t) => {
      A.nz(d, t, 0.09, 0.2, { k: 'pink', f: 500, q: 0.8, a: 0.02 });
      A.nz(d, t + 0.06, 0.02, 0.12, { f: 2100, q: 1.6 });
    });
    this.o.onPick?.(it.t);
  }
  private drop() {
    this.it?.m.rest?.();
    this.it = null;
    this.go('table');
    this.knock(0.18);
  }
  private knock(v = 0.3) {
    snd({}, (d, t) => {
      A.osc(d, t, 170, 0.07, v, { to: 95, w: 'triangle' });
      A.nz(d, t, 0.05, v, { k: 'pink', f: 640, q: 0.9 });
    });
  }
  /** the thing in the hand: turn it, try it, let it tell */
  private turn(dt: number) {
    const it = this.it!,
      i = E.input,
      m = it.m;
    if (i.hit.has('act') && this.pt > 0.3) return this.drop();
    /* the tag underneath: when something is written on it, it can be taken to the book */
    const b = this.tagBox,
      on = it.told >= 1 && this.cx > b.x && this.cx < b.x + b.w && this.cy > b.y && this.cy < b.y + b.h;
    if (this.hit) {
      this.press = 0;
      this.moved = 0;
      if (on && !this.keys) return this.toPage();
    }
    const heavy = 1 / m.heft;
    if (this.on && !this.keys) {
      this.press += dt;
      this.moved += Math.hypot(this.dx, this.dy);
      const k = 0.0088 / Math.max(dt, 0.008);
      this.av.lerp(V(this.dy * k, this.dx * k, 0), 1 - Math.exp(-(9 + 13 * heavy) * dt));
    } else {
      const x = i.mx,
        y = i.my;
      if (Math.hypot(x, y) > 0.1) {
        this.keys = true;
        this.av.lerp(V(-y * 3.4, x * 3.4, 0), 1 - Math.exp(-6 * heavy * dt));
      } else this.av.multiplyScalar(Math.exp(-(3.4 + 3 * heavy) * dt));
    }
    if (this.off && this.pt > 0.25) {
      const tap = this.moved < 9 && this.press < 0.35;
      if (this.keys || i.locked ? tap || this.keys : tap) {
        if (it.told >= 1 && this.keys) return this.toPage();
        this.attempt(it);
      }
    }
    if (this.keys && it.told < 1 && i.hit.has('alt')) this.attempt(it);
    if (this.on || i.mx || i.my) this.skin.tick(dt, clamp(this.av.length() / 7));
    this.spin(dt);
  }
  private attempt(it: Item) {
    const what = it.m.act();
    if (!what) return;
    if (!this.tried.includes(it.t.id)) this.tried.push(it.t.id);
    this.o.onTry?.(it.t, what);
    if (what === 'leaf') this.loose('leaf');
  }
  private spin(dt: number) {
    const a = this.av.length() * dt;
    if (a > 1e-5) this.rot.premultiply(Q.setFromAxisAngle(V().copy(this.av).normalize(), a));
    if (this.it!.m.tip?.(V(0, 1, 0).applyQuaternion(this.rot).y)) {
      this.loose('stone');
      this.o.onTry?.(this.it!.t, 'stone');
    }
  }
  private measureIt(it: Item, dt: number) {
    const g = it.m.g,
      p = g.position.clone(),
      q = g.quaternion.clone(),
      s = g.scale.x,
      par = g.parent;
    par?.remove(g);
    g.position.set(0, 0, 0);
    g.quaternion.identity();
    g.scale.setScalar(1);
    /* parts that never move by themselves do not notice otherwise */
    g.updateMatrixWorld(true);
    BOX.setFromObject(g);
    par?.add(g);
    g.position.copy(p);
    g.quaternion.copy(q);
    g.scale.setScalar(s);
    const now = it.k <= dt / 0.36 + 0.01,
      f = now ? 1 : 1 - Math.exp(-7 * dt);
    it.mid.lerp(BOX.getCenter(C1), f);
    it.big = lerp(it.big, Math.max(0.03, BOX.getSize(C1).length() * 0.43), f);
  }
  /** does the place that says it look at us? */
  private facing(it: Item) {
    return V(it.t.n[0], it.t.n[1], it.t.n[2]).normalize().applyQuaternion(this.rot).z;
  }
  private want(it: Item) {
    const n = V(it.t.n[0], it.t.n[1], it.t.n[2]).normalize(),
      u = V(it.t.up[0], it.t.up[1], it.t.up[2]),
      x = V().crossVectors(u, n).normalize();
    u.crossVectors(n, x);
    return Q2.setFromRotationMatrix(M1.makeBasis(x, u, n)).invert();
  }
  private telling(dt: number) {
    const it = this.it!;
    if (it.told > 0) {
      const was = it.told;
      it.told = Math.min(1, it.told + dt / (this.bot && this.quick ? 0.05 : 1.15));
      if (it.told < 1) this.scr.tick(dt, 0.6);
      else if (was < 1) this.idle = 0;
      return;
    }
    const f = this.facing(it);
    this.stay = f > 0.8 && this.av.length() < 2.4 ? this.stay + dt : Math.max(0, this.stay - dt);
    /* it wants to be read: near the right side it turns the last bit by itself. If nobody finds that side it does so sooner or later, for those
       who stop and think after nine seconds, and for those who go on turning a little more at every rest */
    const pull = this.on ? 0 : f > 0.62 ? 5 : Math.max(this.pt > 9 && this.idle > 2.5 ? 1.1 : 0, 3.2 * smooth(8, 15, this.pt));
    if (pull) this.rot.slerp(this.want(it), 1 - Math.exp(-pull * dt));
    if (this.stay > 0.34) {
      it.told = 0.001;
      this.av.multiplyScalar(0.3);
      A.sfx('paper', { v: 0.45 });
      this.o.onTell?.(it.t);
    }
  }
  private toPage() {
    const it = this.it!;
    it.m.rest?.();
    this.go('page');
    this.lift = 1;
    this.lastRow = -1;
    this.makeTag(it);
    snd({ v: 2.2 }, (d, t) => {
      A.nz(d, t, 0.08, 0.24, { f: 1500, q: 0.9, a: 0.02 });
      A.nz(d, t + 0.16, 0.1, 0.12, { k: 'pink', f: 700, q: 0.8, a: 0.03 });
    });
  }
  private tagArt(it: Item) {
    const [c, g] = canvas(512, 256);
    this.paintTag(g, it, 0, 0, 512, 1);
    return c;
  }
  private makeTag(it: Item) {
    this.tagG.clear();
    this.tagT?.dispose();
    const t = (this.tagT = new THREE.CanvasTexture(this.tagArt(it)));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: true, alphaTest: 0.4 });
    patch(m, {});
    this.junk.push(m);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.0644, 0.0322), m);
    q.rotation.x = -PI / 2;
    q.castShadow = true;
    this.tagG.add(q);
    this.tagG.visible = true;
  }
  /** leaning over the book: the ruler goes down the lines, the tag goes along */
  private read(dt: number) {
    const i = E.input,
      it = this.it;
    if (i.hit.has('act') && this.pt > 0.3) {
      if (it) {
        this.tagG.visible = false;
        this.go('hand');
      } else this.go('table');
      return;
    }
    /* keys go line by line, a stick runs, a finger is a little below what it points at, and when it lets go the line it pointed at last counts */
    const y0 = this.cy,
      thumb = i.dev === 'touch' && !this.keys;
    this.steer(dt, this.rowPx() * 13);
    if (i.hit.has('up')) this.cy = y0 - this.rowPx();
    if (i.hit.has('down')) this.cy = y0 + this.rowPx();
    if (this.hit) this.press = this.moved = 0;
    if (this.on) {
      this.press += dt;
      this.moved += Math.hypot(this.dx, this.dy);
    }
    const p = this.plane(this.root.localToWorld(V(0, 0.018, 0)), V(0, 1, 0), this.cx, this.cy - (thumb ? 44 : 0));
    if (p && this.pt > 0.25 && (this.on || !thumb)) {
      this.root.worldToLocal(p);
      this.setRow(clamp(Math.round((p.z + PH / 2 - TOP) / ROW - 0.5), 0, this.lines.length));
    }
    if (this.row >= this.lines.length - 1) this.glimpse(dt);
    if (!it) {
      if (this.hit && this.pt > 0.4 && !this.overPage()) this.go('table');
      else if (this.hit && this.pt > 0.4 && this.keys) this.go('table');
      return;
    }
    /* a quick tap only takes the ruler there */
    const lay = thumb ? this.off && (this.press > 0.25 || this.moved > 14) : this.hit;
    if (lay && this.pt > 0.45) this.lay(it);
  }
  private glimpse(dt: number) {
    this.seenPencil += dt;
    if (this.seenPencil > 0.35 && this.seenPencil - dt <= 0.35 && this.o.pencil !== null) this.o.onPencil?.(this.o.pencil ?? 'Koski');
  }
  private rowPx() {
    const a = this.onSheet(this.root.localToWorld(V(0.1, 0.018, 0))),
      b = this.onSheet(this.root.localToWorld(V(0.1, 0.018, ROW)));
    return Math.max(4, b[1] - a[1]);
  }
  private setRow(r: number) {
    if (r === this.row && this.lastRow >= 0) return;
    if (this.lastRow >= 0 && r !== this.lastRow)
      snd({ v: 2.4 }, (d, t) => {
        A.nz(d, t, 0.016, 0.12, { f: 2600 + (r % 3) * 200, q: 1.6 });
        A.nz(d, t, 0.05, 0.05, { f: 900, q: 0.8 });
      });
    this.row = this.lastRow = r;
  }
  private lay(it: Item) {
    const l = this.lines[this.row];
    if (!l || this.busy) return;
    if (l.year !== it.t.year) {
      it.wrong++;
      this.wrongs++;
      this.lift = 1.7;
      snd({ v: 1.9 }, (d, t) => {
        A.osc(d, t, 190, 0.09, 0.2, { to: 120, w: 'triangle' });
        A.nz(d, t, 0.05, 0.16, { f: 700, q: 1.2 });
      });
      this.o.onWrong?.(it.t, l);
      /* after the second time something small and gray comes to the lamp, and sits down on the right line. They do not lie */
      if (it.wrong >= 2) this.callMoth(it);
      return;
    }
    it.laid = true;
    this.order.push(it.t.id);
    this.stick(it);
    this.tagG.visible = false;
    this.it = null;
    this.moth && (this.moth.to = V(0.5, 0.6, -0.5));
    snd({ v: 1.9 }, (d, t) => {
      A.nz(d, t, 0.03, 0.3, { f: 1300, q: 1 });
      A.osc(d, t, 230, 0.05, 0.16, { to: 150, w: 'triangle' });
    });
    const p = this.o.onLay?.(it.t, l, it.wrong === 0),
      done = this.items.every((q) => q.laid);
    if (p && !this.bot) {
      this.busy = p;
      p.finally(() => this.busy === p && (this.busy = null));
    }
    if (done) {
      this.go('end');
      Promise.resolve(p).then(async () => {
        await this.o.onAll?.();
        if (this.o.push) this.go('push');
        else this.win(this.result(), 0.6);
      });
    } else this.go('table');
  }
  /** the tag stays on its line, with a string to the thing it came from */
  private stick(it: Item) {
    const i = this.lines.findIndex((l) => l.year === it.t.year),
      t = new THREE.CanvasTexture(this.tagArt(it)),
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: true, alphaTest: 0.4 }),
      n = this.order.length;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    patch(m, {});
    this.junk.push(t, m);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.0644, 0.0322), m),
      z = rowY(i) - PH / 2,
      x = 0.171;
    q.rotation.set(-PI / 2, 0, 0.05 * Math.sin(i * 1.7));
    q.position.set(x, rise(x) + 0.0009 + n * 0.0004, z);
    q.receiveShadow = q.castShadow = true;
    this.root.add(q);
    it.tag = q;
    const b = mid(),
      a = V(x - 0.026, rise(x) + 0.0016, z),
      e = it.p,
      pts: number[][] = [];
    for (let k = 0; k <= 22; k++) {
      const s = k / 22,
        px = lerp(a.x, e.x, s),
        pz = lerp(a.z, e.z, s) + 0.022 * Math.sin(s * PI) * (i % 2 ? 1 : -1) + 0.004 * Math.sin(s * 17);
      const on = Math.abs(px) < PW + 0.004 && Math.abs(pz) < PH / 2 + 0.004;
      pts.push([px, on ? rise(Math.min(PW, Math.abs(px))) + 0.0014 : 0.0012, pz]);
    }
    b.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#b0341f').tube(pts, 0.0008, 5);
    b.build(this.root);
  }
  private callMoth(it: Item) {
    const i = this.lines.findIndex((l) => l.year === it.t.year),
      to = V(0.0235, 0.0225, rowY(i) - PH / 2);
    if (this.moth) {
      this.moth.to = to;
      return;
    }
    const g = new THREE.Group(),
      wing: THREE.Object3D[] = [],
      b = mid();
    b.use(mat(null, { rough: 0.9, key: 'h3moth' }), '#8a7a66').sphere(0, 0.0009, 0, 0.001, 0.0009, 0.0034, 8, 6);
    b.build(g);
    for (const s of [-1, 1]) {
      const w = new THREE.Group(),
        q = mid();
      q.use(mat(null, { rough: 0.9, key: 'h3wing', side: THREE.DoubleSide }), '#b9a88c');
      q.tube(
        [
          [0, 0, 0],
          [0, 0, 0.0001],
        ],
        0.0001,
        3,
      );
      q.quad([0, 0, 0.0034], [s * 0.0064, 0, 0.0016], [s * 0.0076, 0, -0.0032], [0, 0, -0.0012]);
      q.col('#a39275').quad([0, 0, -0.001], [s * 0.006, 0, -0.0026], [s * 0.0042, 0, -0.0062], [0, 0, -0.0038]);
      w.position.y = 0.0014;
      q.build(w);
      g.add(w);
      wing.push(w);
    }
    g.position.set(0.12, 0.5, -0.1);
    this.root.add(g);
    this.moth = { g, wing, k: 0, to };
    A.sfx('moth', { v: 0.9 });
  }
  private flutter(dt: number) {
    const m = this.moth!;
    m.k += dt;
    const p = m.g.position,
      d = p.distanceTo(m.to),
      sit = d < 0.0016;
    if (!sit) {
      p.lerp(m.to, 1 - Math.exp(-2.6 * dt));
      const w = Math.min(0.02, d * 0.35);
      p.x += Math.sin(m.k * 13) * w * dt * 9;
      p.y += Math.cos(m.k * 17) * w * dt * 9;
      p.z += Math.sin(m.k * 11 + 1) * w * dt * 9;
      p.y = Math.max(p.y, 0.0215);
      m.g.rotation.y = Math.sin(m.k * 5) * 0.8;
    }
    const a = sit ? 0.14 + 0.1 * Math.max(0, Math.sin(m.k * 1.7)) : 0.6 + 0.7 * Math.sin(m.k * 46);
    m.wing[0].rotation.z = -a;
    m.wing[1].rotation.z = a;
  }
  /** something falls out of what one holds, lands on the table and stays there */
  private loose(what: 'leaf' | 'stone') {
    const g = new THREE.Group(),
      b = mid(),
      from = V().copy(this.it!.m.g.position);
    if (what === 'stone') {
      b.use(mat(null, { rough: 0.5, key: 'h3pebble' }), '#dcd6c6').sphere(0, 0, 0, 0.0068, 0.0048, 0.0058, 12, 8);
      snd({}, (d, t) => A.nz(d, t, 0.3, 0.26, { f: 3400, q: 0.7, a: 0.05 }));
    } else {
      /* a maple leaf that somebody thought was worth keeping */
      b.use(mat(null, { rough: 0.85, key: 'h3leaf', side: THREE.DoubleSide }), '#b8482a');
      const o = [0, 1, 0.22, 0.62, 0.62, 0.74, 0.5, 0.36, 0.98, 0.22, 0.64, -0.06, 0.7, -0.4, 0.2, -0.3, 0.05, -0.42],
        pts: number[][] = [];
      for (let i = 0; i < o.length; i += 2) pts.push([o[i] * 0.026, o[i + 1] * 0.03]);
      for (let i = o.length - 2; i >= 2; i -= 2) pts.push([-o[i] * 0.026, o[i + 1] * 0.03]);
      b.push().rx(-PI / 2);
      b.prism(pts.reverse(), -0.0003, 0.0003);
      b.pop();
      b.col('#8a3a20').bar(0, 0, 0.011, 0.004, 0, 0.034, 0.0007);
    }
    b.build(g);
    g.position.copy(from);
    this.root.add(g);
    this.bits.push({ m: g, v: V(what === 'leaf' ? 0.12 : 0.05, what === 'leaf' ? 0.1 : 0.2, 0.05), w: what === 'leaf' ? 1 : 0, rest: false });
  }
  private fall(dt: number) {
    for (const q of this.bits) {
      if (q.rest) continue;
      const p = q.m.position;
      if (q.w) {
        q.v.y = Math.max(-0.32, q.v.y - 2.2 * dt);
        q.v.x = 0.2 * Math.sin(this.t * 3.1);
        q.m.rotation.set(0.5 * Math.sin(this.t * 3.1 + 1), q.m.rotation.y + dt * 1.2, 0.5 * Math.sin(this.t * 3.1));
      } else {
        q.v.y -= 9.8 * dt;
        q.m.rotation.x += dt * 9;
      }
      p.addScaledVector(q.v, dt);
      const on = Math.abs(p.x) < PW && Math.abs(p.z) < PH / 2 ? rise(Math.abs(p.x)) : 0,
        r = q.w ? 0.001 : 0.0048;
      if (p.y < on + r) {
        p.y = on + r;
        if (q.w || Math.abs(q.v.y) < 0.35) {
          q.rest = true;
          q.m.rotation.x = q.m.rotation.z = 0;
          if (q.w) snd({}, (d, t) => A.nz(d, t, 0.05, 0.3, { f: 2400, q: 0.8 }));
          continue;
        }
        const v = Math.min(0.3, Math.abs(q.v.y) * 0.12);
        snd({ v: 2 }, (d, t) => {
          A.osc(d, t, 1900 + Math.random() * 500, 0.03, v, { to: 1300, w: 'triangle' });
          A.nz(d, t, 0.012, v, { f: 3600, q: 1.6 });
        });
        q.v.y *= -0.42;
        q.v.x *= 0.7;
        q.v.z *= 0.7;
      }
      /* it does not roll away: it ends up beside the book */
      if (Math.abs(p.x) > 0.24) q.v.x *= Math.exp(-6 * dt);
    }
  }
  /** a pencil, end on, over to the other side */
  private shove(dt: number) {
    if (this.pt < 0.4) return;
    const i = E.input;
    if (!this.pv && !this.once) {
      if (this.on && !this.keys && this.dy < -1) this.pv = clamp((-this.dy / Math.max(dt, 0.008)) * 0.0011, 0.35, 1.15);
      if (this.keys || i.locked || i.dev !== 'touch') if (this.off || i.hit.has('up')) this.pv ||= 0.95;
      if (i.dev === 'touch' && this.off) this.pv ||= 0.95;
      if (this.pv) this.once = true;
    }
    this.slide(dt);
  }
  private once = false;
  private slide(dt: number) {
    if (!this.pv) return;
    this.wood.tick(dt, this.pv);
    this.pz -= this.pv * dt;
    /* it always gets there: nobody pushes a pencil half way */
    const left = this.pz + 0.31;
    this.pv = Math.min(this.pv, 0.16 + left * 2.4) - 0.1 * dt;
    if (this.pz < -0.31) {
      this.pv = 0;
      snd({ v: 2 }, (d, t) => {
        A.nz(d, t, 0.02, 0.2, { f: 1500, q: 2 });
        A.osc(d, t, 420, 0.04, 0.12, { to: 300, w: 'triangle' });
      });
      this.o.onPush?.();
      this.win(this.result(), 1.2);
    }
  }
  private result(): Reckoned {
    return { order: this.order, wrong: this.wrongs, tried: this.tried, pencil: this.seenPencil > 0.35, secs: this.secs };
  }
  // ---- the test player
  private robot(dt: number) {
    this.botT += dt * (this.quick ? 30 : 1);
    if (this.state === 'table') {
      const it = this.items.find((q) => !q.laid);
      this.near = it ? this.items.indexOf(it) : -1;
      if (this.botT > 0.9 && it) {
        this.take(it);
        this.botT = 0;
      }
    } else if (this.state === 'hand') {
      const it = this.it!;
      if (this.botT > 1.1 && it.told === 0) this.rot.slerp(this.want(it), 1 - Math.exp(-(this.quick ? 90 : 2.6) * dt));
      this.spin(dt);
      if (it.told >= 1 && !this.tried.includes(it.t.id) && this.botT > 2.6) this.attempt(it);
      if (it.told >= 1 && this.botT > 4.4) {
        this.toPage();
        this.botT = 0;
      }
    } else if (this.state === 'page') {
      const it = this.it;
      if (!it) return this.go('table');
      const to = this.lines.findIndex((l) => l.year === it.t.year);
      if (this.botT > 0.7) this.setRow(this.quick ? to : Math.round(damp(this.row, to, 6, dt * 2) + Math.sign(to - this.row) * 0.5));
      if (this.botT > 2.2) {
        this.setRow(to);
        this.lay(it);
        this.botT = 0;
      }
    } else if (this.state === 'push') {
      if (this.botT > 0.6 && !this.once) {
        this.once = true;
        this.pv = 0.95;
      }
      this.slide(this.quick ? dt * 8 : dt);
    }
  }
  // ---- where everything is
  protected pose(dt: number) {
    const root = this.root,
      tall = upright(),
      c = E.cam,
      W = (x: number, y: number, z: number) => root.localToWorld(V(x, y, z));
    // ---- the lens
    const page = this.state === 'page';
    if (page) {
      /* so near that every line can be read, and no nearer */
      const h = tall ? this.fit(0.218, 0.2) : this.fit(0.2, clamp(this.H / 1950, 0.17, 0.315)),
        see = 2 * h * Math.tan((this.fov * PI) / 360),
        z = tall ? 0.004 : clamp(rowY(this.rowK) - PH / 2, -PH / 2 + see * 0.42, PH / 2 - see * 0.36),
        zz = see > PH ? 0.004 : z;
      this.eye = W(PW / 2 + (tall ? 0.007 : 0.012), 0.02 + h * 0.985, zz + h * 0.17);
      this.look = W(PW / 2 + (tall ? 0.007 : 0.012), 0.015, zz);
      this.focus = h;
      this.range = 0.3;
    } else {
      const d = tall ? this.fit(0.46, 0.62) : this.fit(0.955, 0.47),
        push = this.state === 'push' || this.state === 'end' ? 1 : 0;
      this.eye = W(0, d * 0.74, 0.03 + d * (0.67 + 0.05 * push));
      this.look = W(0, 0.0, (tall ? 0 : -0.035) - 0.05 * push);
      this.focus = this.it && this.it.k > 0.5 ? -this.hold.z : d;
      this.range = this.it && this.it.k > 0.5 ? 0.09 : 0.5;
    }
    // ---- things: on the table, or in the hand
    const see = 2 * Math.tan((this.fov * PI) / 360) * 0.36,
      w = see * (this.W / this.H);
    this.rad = Math.min(see * 0.33, w * 0.42);
    this.hold.set(0, see * (tall ? 0.03 : 0.07), -0.36);
    Q2.setFromRotationMatrix(M1.extractRotation(root.matrixWorld)).invert();
    for (const it of this.items) {
      const g = it.m.g,
        held = it === this.it && this.state === 'hand',
        e = (it.k = clamp(it.k + (held ? dt : -dt) / 0.36)),
        a = io(e),
        up = this.state === 'table' && this.items[this.near] === it ? 1 : 0;
      it.up = damp(it.up, up, 12, dt);
      const lie = Q.setFromEuler(it.m.lie),
        q = new THREE.Quaternion().setFromAxisAngle(Y, it.yaw).multiply(lie),
        p = V().copy(it.p);
      p.y += it.up * 0.012;
      if (a > 0) {
        /* from the table into the hand: camera space, brought back into the room of the table */
        const h = root.worldToLocal(V().copy(this.hold).applyMatrix4(c.matrixWorld)),
          hq = new THREE.Quaternion().multiplyQuaternions(Q2, c.quaternion).multiply(this.rot);
        p.lerp(h, a);
        p.y += Math.sin(a * PI) * 0.04;
        q.slerp(hq, a);
        /* what is folded out needs more room: measure it, and hold it by its middle */
        if (held) this.measureIt(it, dt);
        const s = lerp(1, this.rad / it.big, a);
        g.scale.setScalar(s);
        p.sub(
          V()
            .copy(it.mid)
            .multiplyScalar(s * a)
            .applyQuaternion(q),
        );
      } else g.scale.setScalar(1);
      g.position.copy(p);
      g.quaternion.copy(q);
    }
    // ---- ruler, tag and pencil
    const rz = rowY(this.rowK) - PH / 2 + ROW / 2 + 0.0082,
      to = page ? V(PW / 2 - 0.004, 0.0205, rz) : V(PW / 2, 0.0205, 0.115);
    this.ruler.position.lerp(to, 1 - Math.exp(-(page ? 22 : 7) * dt));
    this.ruler.rotation.y = damp(this.ruler.rotation.y, page ? 0 : -0.06, 8, dt);
    if (this.tagG.visible) {
      this.lift = damp(this.lift, 0.42, 7, dt);
      const x = 0.171;
      this.tagG.position.lerp(V(x + 0.006, rise(x) + 0.004 + this.lift * 0.02, rowY(this.rowK) - PH / 2 + this.lift * 0.006), 1 - Math.exp(-20 * dt));
      this.tagG.rotation.set(-0.12 * this.lift, 0, 0.04 * Math.sin(this.t * 2.1));
    } else this.tagG.position.set(0.2, 0.09, 0.2);
    const pen = this.state === 'push' || this.state === 'end' || this.once;
    const px = tall ? 0.226 : 0.262;
    if (pen) {
      this.pencil.position.lerp(V(px + 0.004 * Math.sin(this.pz * 9), 0.0039, this.pz), 1 - Math.exp(-(this.once ? 60 : 6) * dt));
      this.pencil.rotation.set(0, damp(this.pencil.rotation.y, PI + (this.once ? 0.16 * (0.2 - this.pz) : 0), 7, dt), 0);
    } else {
      /* in the fold of the book until somebody needs it */
      this.pencil.position.set(-0.004, 0.0118, 0.02);
      this.pencil.rotation.set(0, PI, 0);
    }
    // ---- light
    const open = smooth(0, 0.5, this.t),
      /* near a white page the eye closes a little */
      sun = lerp(5.2, 2.3, (this.pageK = damp(this.pageK, page ? 1 : 0, 6, dt))),
      K = this.key(W(-0.12, 1.02, -0.2), W(0.02, 0, 0.02), '#ffce8c', sun * this.lampK * open, 0.62, 3.4);
    K.shadow.radius = 3;
    const F = E.pool.face,
      k = E.pool.faceK;
    F.p.copy(c.localToWorld(V(-0.16, 0.13, -0.1)));
    F.i = (0.12 + 0.12 * k) * (this.it && this.state === 'hand' ? 1 : 0.35) * open;
    F.r = 1.3;
  }
  // ---- on the sheet
  /** a tag of brown card, with as much on it as has been written so far */
  private paintTag(g: G, it: Item, x: number, y: number, w: number, k: number) {
    const s = w / 512;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(74, 34);
    g.lineTo(496, 34);
    g.lineTo(496, 222);
    g.lineTo(74, 222);
    g.lineTo(16, 168);
    g.lineTo(16, 88);
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(paper('#d6b47c', 256, 128, { seed: 4, old: 0.7, fibre: 2 }), 0, 0, 512, 256);
    g.restore();
    g.strokeStyle = 'rgba(70,40,14,.35)';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#b0563a';
    g.beginPath();
    g.arc(58, 128, 22, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(58, 128, 10, 0, 7);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(70,40,14,.4)';
    g.lineWidth = 2;
    for (const q of [92, 160]) {
      g.beginPath();
      g.moveTo(104, q);
      g.lineTo(474, q);
      g.stroke();
    }
    const q = Math.min(1, 372 / it.w.w);
    g.save();
    g.translate(102, 152);
    g.scale(q, q);
    ink(g, it.w.strokes, 0, 0, { tool: 'pencil', w: 7.2, col: '#2b2a30', upto: k * it.w.len, seed: 3 });
    g.restore();
    if (k >= 1) {
      g.fillStyle = 'rgba(60,40,20,.62)';
      g.font = `700 30px ${OV}`;
      g.fillText(it.t.name.replace(/^An? /, ''), 104, 204);
    }
    g.restore();
  }
  draw(g: G) {
    const tall = upright(),
      touch = E.input.dev === 'touch';
    this.foot(g, this.state === 'page' ? 0.85 : 0.5);
    if (this.t < 0.6) return;
    if (this.state === 'table' && !this.bot) {
      const it = this.items[this.near];
      if (it) {
        const [x, y] = this.onSheet(it.m.g.getWorldPosition(V()));
        slip(g, it.t.name, clamp(x, 96, this.W - 96), Math.max(40, y - (tall ? 66 : 74)), { size: tall ? 17 : 18, rot: 0.02 });
      }
      if (!touch || this.keys) this.finger(g);
    }
    if (this.state === 'hand' && this.it) {
      const it = this.it,
        w = clamp(Math.min(this.W * 0.62, this.H * 0.44), 190, 330),
        a = io(this.pt / 0.35),
        x = this.W / 2 - w / 2,
        y = this.H - (tall ? 118 : 58) - w / 2 + (1 - back(a)) * 160;
      this.tagBox = { x, y, w, h: w / 2 };
      const ready = it.told >= 1,
        hot = ready && this.cx > x && this.cx < x + w && this.cy > y && this.cy < y + w / 2,
        j = ready ? 0.012 * Math.sin(this.t * 3) + (hot ? 0.02 : 0) : 0;
      g.save();
      g.globalAlpha = a;
      g.translate(x + w / 2, y + w / 4 - (hot ? 5 : 0));
      g.rotate(-0.025 + j);
      /* its string goes up to the thing */
      g.strokeStyle = '#b0341f';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-w * 0.386, 0);
      g.bezierCurveTo(-w * 0.62, -w * 0.12, -w * 0.4, -w * 0.4, -w * 0.12, -w * 0.52);
      g.stroke();
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 5;
      if (!this.tagC) [this.tagC] = canvas(512, 256);
      const q = this.tagC.getContext('2d')!;
      q.clearRect(0, 0, 512, 256);
      this.paintTag(q, it, 0, 0, 512, it.told);
      g.drawImage(this.tagC, -w / 2, -w / 4, w, w / 2);
      g.restore();
      if (ready && !this.bot) {
        slip(g, 'To the ledger', x + w * (tall ? 0.76 : 0.96), y - (tall ? 4 : -8), {
          size: 16,
          rot: 0.05,
          a: smooth(0, 0.4, this.idle + (hot ? 1 : 0.1)) * 0.96,
        });
      }
      if (!touch && !this.keys && this.pt > 0.4) this.finger(g);
    }
    if (this.state === 'page') {
      const l = this.lines[this.row];
      /* the line once more, large, for whoever plays on something small */
      if (l && (tall || this.H < 560)) {
        const s = tall ? 16 : 15,
          y = tall ? 96 : 50;
        slip(g, `${l.year}  ${l.what}`, this.W / 2, y, { font: CP, size: s, rot: 0, tape: false, max: this.W * 0.86 });
      }
    }
    if (this.state === 'push' && !this.once && this.pt > 0.5) {
      const [x, y] = this.onSheet(this.root.localToWorld(V(tall ? 0.226 : 0.262, 0.004, this.pz))),
        k = (this.t * 0.9) % 1;
      g.save();
      g.strokeStyle = `rgba(247,236,214,${0.8 * Math.sin(k * PI)})`;
      g.lineWidth = 4;
      g.lineCap = g.lineJoin = 'round';
      g.translate(x, y - 30 - k * 46);
      g.beginPath();
      g.moveTo(-11, 9);
      g.lineTo(0, -4);
      g.lineTo(11, 9);
      g.stroke();
      g.restore();
    }
  }
  private tagC: HTMLCanvasElement | null = null;
  /** the tip of a finger, seen from above */
  private finger(g: G) {
    const down = this.on ? 1 : 0;
    g.save();
    g.translate(this.cx, this.cy);
    g.fillStyle = 'rgba(12,8,6,.32)';
    g.beginPath();
    g.ellipse(3, 5, 10, 9, 0, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(20,14,8,.75)';
    g.fillStyle = '#f7ecd6';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 8.5 - down * 2, 0, 7);
    g.fill();
    g.stroke();
    g.restore();
  }
}

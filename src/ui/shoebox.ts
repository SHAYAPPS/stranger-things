// June's shoebox: "White, 7 1/2", seen from above under a desk lamp. Everything that has been found lies in it, each kind in its own corner,
// and what you take out lies in the lid, large, and does its one thing. `openShoebox()` from anywhere: the title, the pause menu, a closing card.
//
// What it costs: the desk, the box and everything flat is painted once; every model is drawn once into a small picture (src/ui/hold.ts).
// After that only the one thing in your hand is drawn, and the game behind it is not. A hundred things cost what three do.
import { E } from '../core/engine';
import { A } from '../core/audio';
import { SONGS, words } from '../core/songs';
import { progress } from '../story/director';
import { FINDS, object, ofKind, picture, type Find, type Kind } from '../play/finds';
import { LAMP_STEPS } from '../play/finds/lamp';
import { saveSeason, season } from '../play/state';
import { album, lose, rename, type Picture } from '../play/album';
import { been, homeOf, MAT, PLACES, shortName, type Place } from '../play/places';
import { clamp, lerp, rng, TAU } from '../core/util';
import { h } from './ui';
import { fmt, plain } from './dom';
import { aloud, calm, cap, grab, near, over, snd, thumb as onPhone, type Asked, type Over, type Way } from './over';
import * as D from './desk';
import { drawMap, foot } from './map';
import { bust, clearBench, Hand, thumb } from './hold';
import { people, type Known } from './known';
import { canSave, drawPrint, HOLD, image, labDate, marker, Print, readyToSave, SAID, seedOf, tape } from './print';

type At = 'cloth' | 'tapes' | 'rim' | 'cards' | 'pics' | 'papers' | 'people' | 'map';
/** the corners of the box, in the order Q and T go through them */
const CORNERS: At[] = ['tapes', 'rim', 'cloth', 'people', 'papers', 'pics', 'cards', 'map'],
  CORNER: Record<Kind, At> = { tape: 'tapes', card: 'cards', keep: 'cloth', loon: 'rim', lamp: 'papers', note: 'papers' },
  /** corners in which every thing lies by itself. In the others they lie on top of each other, and you go through them */
  LOOSE = new Set<At>(['cloth', 'tapes', 'rim']);
interface Thing {
  id: string;
  at: At;
  f?: Find;
  p?: Picture;
  who?: Known;
  /** false: a pencil outline of something that is still out there */
  have: boolean;
  /** which place it has in its corner */
  i: number;
  el?: HTMLElement;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Plan {
  mode: 'wide' | 'tall' | 'flat';
  /** pixels for one unit */
  u: number;
  /** size of the painting */
  W: number;
  H: number;
  lamp: D.Lamp;
  box: Box & { face: number; back: number; wall: number };
  rim: { x: number; y: number; step: number; s: number };
  tapes: Box & { cols: number; rows: number; row: number };
  cloth: { x: number; y: number; cell: number; hem: number };
  tin: Box;
  pics: Box;
  papers: Box;
  people: Box;
  map: Box;
  /** the lid, and what lies in it: the thing, the words, the buttons */
  lid: Box;
  thing: Box;
  words: Box;
  row: Box;
}
const ROOM: Record<string, number> = { rim: 8, cloth: 36, tapes: 12 };
/** something flat, with a picture on it: one reads it, and does not walk round it */
const flat = (f: Find) => !!f.art && (!f.model || !!f.h);

// ---------------------------------------------------------------- where everything lies
function plan(vw: number, vh: number, tapes: number): Plan {
  const b = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
  if (vw >= 860 && vh >= 500) {
    const u = Math.min(vw / 1280, vh / 720),
      ox = (vw - 1280 * u) / 2,
      oy = (vh - 720 * u) / 2,
      q = (x: number, y: number, w: number, h: number) => b(ox + x * u, oy + y * u, w * u, h * u),
      rows = Math.max(12, tapes);
    return {
      mode: 'wide',
      u,
      W: vw,
      H: vh,
      lamp: { x: ox + 1030 * u, y: Math.min(0, oy) - 34 * u, r: 1040 * u },
      box: { ...q(40, 36, 728, 572), face: 44 * u, back: 26 * u, wall: 18 * u },
      rim: { ...q(82, 14, 0, 0), step: 84 * u, s: 56 * u },
      tapes: { ...q(68, 86, 284, 336), cols: 1, rows, row: (336 / rows) * u },
      cloth: { ...q(386, 76, 0, 0), cell: 56 * u, hem: 8 * u },
      tin: q(68, 444, 220, 144),
      pics: q(306, 450, 150, 132),
      papers: q(470, 444, 128, 144),
      people: q(616, 440, 118, 150),
      map: q(92, 640, 620, 74),
      lid: q(804, 56, 446, 590),
      thing: q(824, 78, 406, 312),
      words: q(824, 396, 406, 184),
      row: q(824, 590, 406, 46),
    };
  }
  if (vh >= vw) {
    const u = clamp(vw / 390, 0.82, 1.8),
      ox = (vw - 390 * u) / 2,
      q = (x: number, y: number, w: number, h: number) => b(ox + x * u, y * u, w * u, h * u),
      rows = Math.max(4, tapes),
      /* no strip is thinner than a thumb, also on the smallest phone */
      rh = Math.max(45, 45 / u),
      y1 = 742 + rows * rh + 12;
    return {
      mode: 'tall',
      u,
      W: vw,
      H: (y1 + 46 + 96) * u,
      lamp: { x: ox + 306 * u, y: -46 * u, r: 1050 * u },
      box: { ...q(6, 52, 378, y1 - 52), face: 46 * u, back: 16 * u, wall: 10 * u },
      rim: { ...q(18, 30, 0, 0), step: 44.4 * u, s: Math.max(44, 44 * u) },
      tapes: { ...q(20, 742, 350, rows * rh), cols: 1, rows, row: rh * u },
      cloth: { ...q(20, 82, 0, 0), cell: 56 * u, hem: 7 * u },
      tin: q(20, 446, 214, 138),
      people: q(254, 442, 112, 144),
      pics: q(26, 600, 156, 128),
      papers: q(208, 596, 150, 134),
      map: q(24, y1 + 30, 342, 104),
      lid: b(8, 8, vw - 16, vh - 16),
      thing: b(24, 70, vw - 48, Math.round((vh - 70) * 0.46)),
      words: b(24, 70 + Math.round((vh - 70) * 0.46) + 10, vw - 48, vh - 70 - Math.round((vh - 70) * 0.46) - 10 - 84),
      row: b(24, vh - 74, vw - 48, 48),
    };
  }
  const u = clamp(vh / 390, 0.82, 1.6),
    q = (x: number, y: number, w: number, h: number) => b(x * u, y * u, w * u, h * u),
    cols = Math.max(1, Math.ceil(tapes / 6)),
    x1 = 342 + cols * 262;
  return {
    mode: 'flat',
    u,
    W: Math.max(vw, (x1 + 364 + 330) * u),
    H: vh,
    lamp: { x: Math.min(vw * 0.86, 720 * u), y: -40 * u, r: 1150 * u },
    box: { ...q(8, 20, x1 + 352, 334), face: 28 * u, back: 14 * u, wall: 10 * u },
    rim: { ...q(24, 0, 0, 0), step: 45 * u, s: 44 * u },
    tapes: { ...q(342, 62, cols * 262 - 12, 270), cols, rows: 6, row: 45 * u },
    cloth: { ...q(22, 46, 0, 0), cell: 48 * u, hem: 6 * u },
    tin: q(x1, 50, 204, 134),
    people: q(x1 + 224, 48, 108, 138),
    pics: q(x1 + 4, 200, 156, 128),
    papers: q(x1 + 184, 198, 144, 132),
    map: q(x1 + 344, 50, 330, 270),
    lid: b(8, 8, vw - 16, vh - 16),
    thing: b(24, 22, vw * 0.45 - 30, vh - 44),
    words: b(vw * 0.45 + 6, 66, vw * 0.55 - 34, vh - 66 - 80),
    row: b(vw * 0.45 + 6, vh - 72, vw * 0.55 - 34, 48),
  };
}

// ---------------------------------------------------------------- what is in it
/** how far the story has got: nothing from a later day is given away */
const far = () => (progress.done ? 8 : season.found.reduce((m, id) => Math.max(m, FINDS.get(id)?.ep || 0), progress.ep || 1));
const got = (f: Find) => season.found.includes(f.id);
function collect(): Thing[] {
  const o: Thing[] = [],
    day = far();
  const put = (at: At, l: Find[], place?: (f: Find, i: number) => number) => {
    const n = l.filter(got).length;
    l.forEach((f, i) => {
      const have = got(f);
      /* what is missing is only drawn once there are three of a kind */
      if (have || (n >= 3 && f.ep <= day)) o.push({ id: f.id, at, f, have, i: place ? place(f, i) : 0 });
    });
  };
  const loons = ofKind('loon'),
    keeps = ofKind('keep').sort((a, b) => (a.year ?? 9e3) - (b.year ?? 9e3) || a.id.localeCompare(b.id));
  put('tapes', ofKind('tape'));
  put('rim', loons, (f, i) => (loons.filter((x) => x.ep === f.ep).length > 1 ? i : f.ep - 1));
  put('cloth', keeps, (_f, i) => i);
  put('cards', ofKind('card'));
  put('papers', [...ofKind('note'), ...ofKind('lamp')]);
  /* more belongings than panes: what has been found goes first */
  const cloth = o.filter((t) => t.at === 'cloth');
  if (keeps.length > ROOM.cloth) cloth.sort((a, b) => +b.have - +a.have).forEach((t, i) => (t.i = i));
  for (const t of cloth) if (t.i >= ROOM.cloth) o.splice(o.indexOf(t), 1);
  o.filter((t) => t.at === 'tapes').forEach((t, i) => (t.i = i));
  for (const at of ['cards', 'papers'] as At[]) o.filter((t) => t.at === at).forEach((t, i) => (t.i = i));
  [...album].reverse().forEach((p, i) => o.push({ id: 'pic ' + p.id, at: 'pics', p, have: true, i }));
  people().forEach((who, i) => o.push({ id: 'who ' + who.id, at: 'people', who, have: true, i }));
  o.push({ id: 'map', at: 'map', have: true, i: 0 });
  return o;
}
/** "21 of 36", and only once more than half of them are there */
function tally(at: At): string {
  const l = [...FINDS.values()].filter((f) => CORNER[f.kind] === at && f.kind !== 'note'),
    n = l.filter(got).length;
  return n >= 4 && n * 2 >= l.length ? (n === l.length ? `all ${n}` : `${n} of ${l.length}`) : '';
}

// ---------------------------------------------------------------- the cassette player
/** what is on, and it stays on while you look at other things */
class Deck {
  f: Find | null = null;
  len = 1;
  words: { t: number; d?: number; line: string }[] = [];
  private t0 = 0;
  private tune: { stop(k?: number): void; pos?(): number } | null = null;
  /** the score that was playing before somebody's voice was put on */
  private back = '';
  /** how much louder than usual the song had to be */
  private up = 1;
  get pos() {
    if (!this.f) return 0;
    /* without any sound the reels turn all the same */
    return clamp(A.c && this.tune?.pos ? this.tune.pos() : performance.now() / 1000 - this.t0, 0, this.len);
  }
  /** which line is being sung: -1 before the first */
  get line() {
    const p = this.pos;
    let k = -1;
    this.words.forEach((w, i) => w.t <= p + 0.12 && (k = i));
    return k;
  }
  play(f: Find) {
    this.stop(0.15);
    A.unlock();
    this.f = f;
    this.t0 = performance.now() / 1000 + 0.35;
    if (f.rec) {
      /* a song makes the score step back by itself, a voice does not */
      this.len = f.rec.len;
      this.words = f.rec.words;
      this.back ||= A.playing;
      A.music(null, 0.8);
      this.tune = f.rec.play?.() ?? null;
    } else {
      this.up = near();
      const t = A.song(f.song!, { v: 0.8 * this.up, medium: 'tape', again: false, end: () => this.f === f && this.stop(0) });
      this.tune = t;
      this.len = t.len;
      this.words = words(f.song!);
    }
    snd('play');
  }
  stop(fade = 0.25) {
    if (!this.f) return;
    this.f = null;
    this.words = [];
    /* when the box is closed the score comes back from the next room, and the song must not come with it */
    this.tune?.stop(this.up > 1.1 ? Math.min(fade, 0.08) : fade);
    this.tune = null;
    this.up = 1;
    if (this.back)
      setTimeout(() => {
        if (this.f) return;
        if (!A.playing) A.music(this.back, 2);
        this.back = '';
      }, 900);
  }
  step() {
    if (this.f && this.pos >= this.len - 0.05) this.stop(0.1);
  }
}

// ---------------------------------------------------------------- opening it
let coming: Promise<void> | null = null;
/** June's shoebox. Resolves when the lid is on again. `at`: what to take out first (the id of a find) */
export function openShoebox(o: { at?: string } = {}): Promise<void> {
  /* the letters may take a second to come, and an impatient second click must not bring a second box */
  return (coming ??= open(o).finally(() => (coming = null)));
}
async function open(o: { at?: string }): Promise<void> {
  const FONTS = [
    "400 20px 'Permanent Marker'",
    '400 20px Caprasimo',
    "400 16px 'Courier Prime'",
    "700 16px 'Courier Prime'",
    '600 14px Overpass',
    '800 14px Overpass',
  ];
  await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f))).catch(() => 0), new Promise((r) => setTimeout(r, 1200))]);
  const box = new Shoebox(o.at);
  readyToSave();
  await box.o.gone;
}

/** one button in the lid */
interface Does {
  key: 'use' | 'act';
  label: string;
  run: () => void;
}
/** what lies in the lid */
interface Held {
  t: Thing;
  el: HTMLElement;
  does: Does[];
  step?: (dt: number) => void;
  drag?: (dx: number, dy: number) => void;
  close?: () => void;
}
class Shoebox {
  o: Over;
  private P!: Plan;
  private all: Thing[] = [];
  private inner = h('div', { class: 'inner' });
  private desk!: HTMLCanvasElement;
  private piles = new Map<At, HTMLElement>();
  private ring!: HTMLElement;
  private lid = h('div', { class: 'lid' });
  private words = h('div', { class: 'words', 'aria-live': 'polite' });
  private row = h('div', { class: 'doing' });
  private strip = h('button', { class: 'nowplaying', type: 'button', hidden: true });
  private cur: Thing | null = null;
  private held: Held | null = null;
  private deck = new Deck();
  private moth!: Moth;
  private sheet: MapSheet | null = null;
  /** counts up whenever the box is laid out again, so that late pictures know whether they are still wanted */
  private no = 0;
  private wait: (() => void) | null = null;
  private waitT = 0;
  private lidOn = false;
  private size = '';
  private t = 0;
  private fast: number | undefined;

  constructor(at?: string) {
    this.o = over('shoebox', "June's shoebox", (a) => this.step(a));
    this.o.el.append(this.inner, this.lid, this.strip);
    snd('lid', { v: 0.9 });
    this.build();
    this.o.el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: calm() ? 0 : 220, easing: 'ease-out' });
    /* the game is behind a desk now: nobody needs to draw it */
    this.fast = window.setTimeout(() => (E.draw = false), 260);
    this.drag();
    const f = (at && this.all.find((t) => t.id === at)) || this.all.find((t) => t.have && t.f && season.fresh.includes(t.id));
    if (this.P.mode === 'wide') {
      const last =
        f ||
        [...season.found]
          .reverse()
          .map((id) => this.all.find((t) => t.id === id))
          .find(Boolean) ||
        this.all.find((t) => t.at === 'pics');
      if (last) this.go(last, { quiet: true });
      else this.empty();
    } else if (at && f) this.go(f, { quiet: true });
    else if (f) this.mark(f, true);
  }

  // ---- laying it out
  private build() {
    const vw = innerWidth,
      vh = innerHeight;
    this.no++;
    this.size = vw + 'x' + vh;
    this.all = collect();
    const P = (this.P = plan(vw, vh, this.all.filter((t) => t.at === 'tapes').length)),
      el = this.o.el;
    el.classList.remove('wide', 'tall', 'flat');
    el.classList.add(P.mode);
    el.style.setProperty('--u', String(P.mode === 'wide' ? P.u : 1));
    this.inner.replaceChildren();
    this.piles.clear();
    this.desk = this.paint();
    this.desk.className = 'desk';
    this.ring = h('div', {
      class: 'loop',
      html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="100" d="M52 3C22 1 3 18 3 49c0 30 18 47 48 48 31 0 46-19 46-49C97 19 80 2 44 5"/></svg>',
    });
    this.ring.hidden = true;
    const body = h('div', { class: 'body' });
    body.style.width = P.W + 'px';
    body.style.height = P.H + 'px';
    body.append(this.desk);
    this.inner.append(body);
    this.lay(body);
    body.append(this.ring);
    this.moth?.el.remove();
    this.moth?.shadow.remove();
    this.moth = new Moth(P, this.all);
    body.append(this.moth.shadow, this.moth.el);
    this.lidUp();
    const put = (e: HTMLElement, b: Box) => Object.assign(e.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    put(this.words, P.words);
    put(this.row, P.row);
    if (P.mode === 'wide') put(this.strip, { x: P.lid.x, y: P.lid.y + P.lid.h + 14 * P.u, w: 262 * P.u, h: 44 });
    else this.strip.removeAttribute('style');
  }
  /** everything that never moves */
  private paint() {
    const P = this.P,
      { u, lamp: L, box: B } = P,
      k = P.W * P.H * D.dpr() ** 2 > 9e6 ? Math.sqrt(9e6 / (P.W * P.H)) : D.dpr();
    return D.sheet(
      P.W,
      P.H,
      (g) => {
        D.wood(g, P.W, P.H);
        if (P.mode === 'wide') {
          D.ring(g, P.W - 58 * u, P.H - 30 * u, 42 * u, 4);
        }
        this.mat(g);
        D.shoebox(g, B.x, B.y, B.w, B.h, L, { face: B.face, back: B.back, wall: B.wall, seed: 5 });
        const f = B.face,
          y = B.y + B.h;
        D.label(g, B.x + 22 * u, y + f * 0.12, f * 4.1, f * 0.78);
        g.save();
        g.translate(B.x + 22 * u + f * 4.1 + 24 * u, y + f * 0.52);
        g.rotate(-0.008);
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        marker(g, 'June’s. Not for frogs.', 0, 0, f * 0.54, B.w - f * 4.1 - 60 * u, 'rgba(38,30,26,.86)');
        g.restore();
        /* as long as there are few tapes, there is something else to look at in their corner */
        const T = P.tapes,
          low = T.y + Math.ceil(this.all.filter((t) => t.at === 'tapes').length / T.cols) * T.row;
        if (T.y + T.h - low > 128 * u) {
          const s = Math.min(150 * u, T.y + T.h - low);
          D.leaf(g, T.x + T.w * 0.64, T.y + T.h - s * 0.42, s, 0.5, L);
          D.marble(g, T.x + T.w * 0.2, T.y + T.h - s * 0.3, 10.5 * u, L);
        }
        const c = P.cloth;
        D.cloth(g, c.x, c.y, c.cell, 6, 6, c.hem, L);
        D.tin(
          g,
          P.tin.x,
          P.tin.y,
          P.tin.w,
          P.tin.h,
          L,
          this.all.some((t) => t.at === 'cards'),
        );
        if (P.mode === 'wide') {
          D.stub(g, P.tapes.x + P.tapes.w + 17 * u, c.y + 300 * u, 118 * u, -1.52, L);
          this.lidPaint(g, P.lid);
        }
        D.lightAll(g, L, 0, 0, P.W, P.H);
        this.notes(g);
        D.shadeOf(g, L.x, L.y, (P.mode === 'wide' ? 62 : 58) * u);
      },
      k,
    );
  }
  /** what June has pencilled beside the corners: how many, once it is more than half */
  private notes(g: D.G) {
    const { P } = this,
      u = P.u,
      w = (t: string, x: number, y: number) => {
        if (!t) return;
        g.save();
        g.translate(x, y);
        g.rotate(-0.04);
        g.font = `${15 * u}px 'Permanent Marker', cursive`;
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.fillStyle = 'rgba(52,42,38,.72)';
        g.fillText(t, 0, 0);
        g.restore();
      };
    const c = P.cloth;
    /* the notebook begins under the corner of the cloth */
    w(tally('cloth'), P.mode !== 'flat' ? P.people.x - 12 * u : c.x + 6 * c.cell + 2 * c.hem - 2, c.y + 6 * c.cell + 2 * c.hem + 11 * u);
    if (P.mode === 'wide') w(tally('tapes'), P.tapes.x + P.tapes.w, P.tapes.y + P.tapes.h + 11 * u);
  }
  private lidPaint(g: D.G, b: Box) {
    D.lid(g, b.x, b.y, b.w, b.h, this.P.lamp, { wall: this.P.mode === 'wide' ? 15 * this.P.u : 9 });
  }
  /** on a phone the lid is a sheet of its own that slides over the box */
  private lidUp() {
    const P = this.P;
    this.lid.replaceChildren();
    if (P.mode !== 'wide') {
      const c = D.sheet(innerWidth, innerHeight, (g) => {
        D.wood(g, innerWidth, innerHeight, 9);
        const L = { x: innerWidth * 0.8, y: -40, r: 760 };
        D.lid(g, P.lid.x, P.lid.y, P.lid.w, P.lid.h, L, { wall: 9 });
        D.lightAll(g, L, 0, 0, innerWidth, innerHeight);
      });
      c.className = 'desk';
      this.lid.append(c);
    }
    this.lid.append(this.words, this.row);
    this.lid.classList.toggle('up', this.lidOn || P.mode === 'wide');
    for (const e of this.o.el.querySelectorAll('.shut, .keyline')) e.remove();
    /* the way out: always there, always big enough for a thumb */
    const shut = h('button', { class: 'masking shut', type: 'button', onclick: () => this.away() }, P.mode === 'wide' ? 'Put the lid on' : 'Lid on');
    this.o.el.append(shut);
    if (P.mode === 'wide') {
      Object.assign(shut.style, { left: P.lid.x + P.lid.w - 176 * P.u + 'px', top: P.lid.y + P.lid.h + 14 * P.u + 'px' });
      this.keys();
    }
  }
  /** what the keys do, small, on the wood */
  private keys() {
    this.o.el.querySelector('.keyline')?.remove();
    if (this.P.mode !== 'wide' || onPhone()) return;
    const P = this.P,
      pad = E.input.dev === 'pad',
      e = h('p', {
        class: 'keyline',
        html: `${pad ? '<kbd>LB</kbd><kbd>RB</kbd>' : '<kbd>Q</kbd><kbd>T</kbd>'}<span>next corner</span>${pad ? '<kbd>B</kbd>' : '<kbd>Esc</kbd>'}<span>put it back</span>`,
      });
    e.dataset.dev = E.input.dev;
    Object.assign(e.style, { left: P.lid.x + 'px', top: P.lid.y + P.lid.h + 14 * P.u + 'px' });
    this.o.el.append(e);
  }
  /** the place mat, as much of it as sticks out */
  private mat(g: D.G) {
    const { map: m, lamp: L, mode, u } = this.P,
      k = mode === 'flat' ? (m.h * 1.06) / MAT.h : (m.w * (mode === 'wide' ? 1.02 : 1.3)) / MAT.w,
      w = MAT.w * k,
      hh = MAT.h * k,
      [sx, sy] = D.shade(L, m.x + m.w / 2, m.y + m.h, 4),
      c = D.sheet(w, hh, (q) => {
        q.scale(k, k);
        drawMap(q, k * D.dpr(), MAPPED());
      });
    g.save();
    if (mode === 'flat') g.translate(m.x + m.w - w, m.y - 8 * u);
    else g.translate(m.x - 4 * u, m.y + m.h - hh);
    g.rotate(mode === 'flat' ? 0.02 : -0.012);
    g.shadowColor = 'rgba(10,4,0,.6)';
    g.shadowBlur = 8;
    g.shadowOffsetX = sx;
    g.shadowOffsetY = sy + 2;
    g.drawImage(c, 0, 0, w, hh);
    g.restore();
  }
  /** a button at `b`, with a painting that may stick out by `m` on every side */
  private button(t: Thing | null, b: Box, name: string, cls: string) {
    const e = h('button', { class: 'it ' + cls, type: 'button', tabindex: -1, 'aria-label': name });
    Object.assign(e.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    if (t) t.el = e;
    return e;
  }
  /** a painting on a button, with its shadow falling away from the lamp */
  private art(e: HTMLElement, b: Box, f: (g: D.G) => void, z = 5, a = 1) {
    const m = 16,
      L = this.P.lamp,
      flat = D.sheet(b.w + m * 2, b.h + m * 2, (g) => {
        g.translate(m, m);
        f(g);
        g.setTransform(g.getTransform().a, 0, 0, g.getTransform().d, 0, 0);
        D.lightOn(g, L, b.x + b.w / 2, b.y + b.h / 2, b.w + m * 2, b.h + m * 2);
      }),
      [sx, sy] = D.shade(L, b.x + b.w / 2, b.y + b.h / 2, z),
      c = D.sheet(b.w + m * 2, b.h + m * 2, (g) => {
        const k = g.getTransform().a;
        if (z) {
          g.shadowColor = 'rgba(40,20,6,.62)';
          g.shadowBlur = (z * 0.9 + 2) * k;
          g.shadowOffsetX = sx * k;
          g.shadowOffsetY = (sy + 1) * k;
        }
        g.globalAlpha = a;
        g.drawImage(flat, 0, 0, b.w + m * 2, b.h + m * 2);
      });
    c.style.left = c.style.top = -m + 'px';
    e.querySelector('canvas')?.remove();
    e.prepend(c);
    return c;
  }
  private lay(body: HTMLElement) {
    const P = this.P,
      u = P.u,
      of = (at: At) => this.all.filter((t) => t.at === at),
      add = (e: HTMLElement) => body.append(e),
      fresh = (t: Thing) => (t.f && season.fresh.includes(t.id) ? ' fresh' : '') + (t.have ? '' : ' gone');
    /* the map lies under the box, so it comes first */
    const map = this.button(
      this.all.find((t) => t.at === 'map')!,
      P.map,
      'The map',
      'mat',
    );
    const tag = D.tapeNote('the map', 25 * u, 5);
    tag.className = 'maptag';
    Object.assign(tag.style, P.mode === 'flat' ? { right: '16px', bottom: '6px' } : { left: 14 * u + 'px', bottom: 8 * u + 'px' });
    map.append(tag);
    add(map);
    /* tapes, on edge */
    for (const t of of('tapes')) {
      const T = P.tapes,
        w = (T.w - (T.cols - 1) * 12 * u) / T.cols,
        b = { x: T.x + Math.floor(t.i / T.rows) * (w + 12 * u), y: T.y + (t.i % T.rows) * T.row, w, h: T.row },
        e = this.button(t, b, t.have ? 'Tape: ' + t.f!.name : 'A tape that is missing', 'tapeedge' + fresh(t));
      if (t.have) this.art(e, b, (g) => D.spine(g, b.w, Math.min(b.h, 34 * u), t.f!.name, seedOf(t.id) % 997), 3);
      else this.art(e, b, (g) => D.pencil(g, [[4, 3], [b.w - 4, 4], [b.w - 5, b.h - 4], [5, b.h - 3], [4, 3]], 1.2, D.PENCIL, t.i + 3), 0, 0.8); // prettier-ignore
      add(e);
    }
    /* Duane, eight times, on the rim */
    for (const t of of('rim')) {
      const R = P.rim,
        b = { x: R.x + t.i * R.step, y: R.y, w: R.s, h: R.s },
        e = this.button(t, b, t.have ? t.f!.name : 'A loon that is missing', 'small' + fresh(t));
      this.model(e, b, t, 8);
      add(e);
    }
    /* belongings, a pane each, by year */
    for (const t of of('cloth')) {
      const c = P.cloth,
        b = { x: c.x + c.hem + (t.i % 6) * c.cell, y: c.y + c.hem + Math.floor(t.i / 6) * c.cell, w: c.cell, h: c.cell },
        e = this.button(t, b, t.have ? t.f!.name : 'Something that is missing', 'small' + fresh(t));
      this.model(e, b, t, 5);
      add(e);
    }
    /* the rest lies in piles */
    const pile = (at: At, b: Box, name: string, cls: string) => {
      const l = of(at),
        e = this.button(null, b, name, 'pile ' + cls + (l.some((t) => t.f && season.fresh.includes(t.id)) ? ' fresh' : ''));
      for (const t of l) t.el = e;
      this.piles.set(at, e);
      add(e);
      return e;
    };
    pile('cards', P.tin, 'Hockey cards', 'tin');
    pile('pics', P.pics, 'Pictures', 'pics');
    pile('papers', P.papers, 'Papers', 'papers');
    pile('people', P.people, 'People I know', 'people');
    for (const at of ['cards', 'pics', 'papers', 'people'] as At[]) this.heap(at);
    for (const [at, e] of this.piles) if (at !== 'people' && !of(at).length) e.classList.add('none');
    body.onclick = (ev) => {
      const e = (ev.target as HTMLElement).closest('.it') as HTMLElement | null;
      if (!e) return;
      const l = this.all.filter((t) => t.el === e);
      if (!l.length) return;
      /* a pile gives you its top thing, and then the next one */
      const k =
        this.held && l.includes(this.held.t) && l.length > 1
          ? l[(l.indexOf(this.held.t) + 1) % l.length]
          : l.find((t) => t.f && season.fresh.includes(t.id)) || l[0];
      this.go(k, { tap: true });
    };
  }
  /** a small picture of something that has a body, as soon as it is there */
  private model(e: HTMLElement, b: Box, t: Thing, z: number) {
    const no = this.no,
      f = t.f!,
      yaw = -0.5 + ((seedOf(f.id) % 100) / 100 - 0.5) * 0.9;
    /* a sheet of paper lies on its back: one looks straight at it */
    thumb(f.id, () => object(f), flat(f) ? { yaw: yaw * 0.3, pitch: 0.12 } : { yaw: f.grip?.ry ?? yaw, pitch: 0.98 }).then(
      (c) => {
        if (no !== this.no) return;
        const s = b.w * 1.04,
          o = (b.w - s) / 2;
        if (t.have) this.art(e, b, (g) => g.drawImage(c, o, o, s, s), z);
        else this.art(e, b, (g) => g.drawImage(D.outline(c, b.w, b.h, 0.7), 0, 0, b.w, b.h), 0);
        if (!calm()) e.firstElementChild!.animate?.([{ opacity: 0 }, { opacity: 1 }], 160);
      },
      () => 0,
    );
  }
  /** paint a pile again: what is in the lid is not in it */
  private heap(at: At) {
    const e = this.piles.get(at);
    if (!e) return;
    const P = this.P,
      u = P.u,
      l = this.all.filter((t) => t.at === at),
      out = this.held?.t.at === at ? this.held.t : null,
      rest = l.filter((t) => t !== out),
      no = this.no;
    if (at === 'cards') {
      const b = P.tin,
        N = 7,
        /* the seven around the one you hold */
        c = out ? l.indexOf(out) : 0,
        from = clamp(c - 3, 0, Math.max(0, l.length - N)),
        show = l.slice(from, from + N),
        ch = b.h * 0.86,
        cw = ch * 0.714;
      if (!l.length) return void e.querySelector('canvas')?.remove();
      this.art(
        e,
        b,
        (g) => {
          /* they stand in the tin: nothing of them shows below its edge */
          g.save();
          g.beginPath();
          g.rect(-12, -14, b.w + 24, b.h * 0.6 + 14);
          g.clip();
          show.forEach((t, i) => {
            if (t === out) return;
            const k = show.length > 1 ? i / (show.length - 1) - 0.5 : 0,
              spread = Math.min(1, show.length / 5);
            g.save();
            g.translate(b.w / 2 + k * b.w * 0.4 * spread, b.h * 1.02);
            g.rotate(k * 0.5 * spread + ((seedOf(t.id) % 7) - 3) * 0.008);
            if (t.have) {
              g.shadowColor = 'rgba(20,8,0,.55)';
              g.shadowBlur = 5 * D.dpr();
              g.shadowOffsetX = -2 * D.dpr();
              const p = picture(t.f!);
              if (p) g.drawImage(p, -cw / 2, -ch, cw, (cw * p.height) / p.width);
            } else {
              D.pencil(g, [[-cw / 2, -ch], [cw / 2, -ch], [cw / 2, 0], [-cw / 2, 0], [-cw / 2, -ch]], 1.1, 'rgba(240,225,195,.34)', i + 2); // prettier-ignore
            }
            g.restore();
          });
          g.restore();
          g.save();
          g.translate(0, b.h * 0.56);
          D.tinFront(g, b.w, b.h * 0.44);
          g.restore();
        },
        0,
      );
    } else if (at === 'pics') {
      const b = P.pics,
        top = rest.slice(0, 3).reverse(),
        w = b.w * 0.9,
        hh = (w * 960) / 1248;
      const draw = (img: (HTMLImageElement | null)[]) =>
        this.art(
          e,
          b,
          (g) => {
            if (!top.length) {
              /* the band is there already: somebody has plans */
              band(g, b.w, b.h, u, 11);
              return;
            }
            top.forEach((t, i) => {
              const a = (i - top.length + 1) * -0.075 + ((seedOf(t.id) % 9) - 4) * 0.007;
              g.save();
              g.translate(b.w / 2 + (top.length - 1 - i) * 3, b.h / 2 - (top.length - 1 - i) * 3);
              g.rotate(a);
              g.shadowColor = 'rgba(30,14,2,.5)';
              g.shadowBlur = 4 * D.dpr();
              g.shadowOffsetY = 1.5 * D.dpr();
              const p = img[i];
              if (p) g.drawImage(drawPrint(p, { cap: t.p!.cap, seed: seedOf(t.p!.id), w: Math.round(w * D.dpr()) }), -w / 2, -hh / 2, w, hh);
              else {
                g.fillStyle = '#efe4ca';
                g.fillRect(-w / 2, -hh / 2, w, hh);
              }
              g.restore();
            });
            if (l.length > 1) band(g, b.w, b.h, u, 3);
          },
          6,
        );
      if (!top.length) draw([]);
      else
        Promise.all(top.map((t) => image(t.p!.src).catch(() => null))).then((i) => {
          if (no === this.no && out === (this.held?.t.at === at ? this.held.t : null)) draw(i);
        });
    } else if (at === 'papers') {
      const b = P.papers,
        top = rest.slice(0, 4).reverse();
      this.art(
        e,
        b,
        (g) =>
          top.forEach((t, i) => {
            const R = rng(seedOf(t.id)),
              w = b.w * 0.66,
              q = b.h * 0.76;
            g.save();
            g.translate(b.w * (0.42 + (i % 2) * 0.16), b.h * (0.42 + ((i + 1) % 2) * 0.12));
            g.rotate((R() - 0.5) * 0.5);
            g.shadowColor = 'rgba(30,14,2,.45)';
            g.shadowBlur = 5 * D.dpr();
            g.shadowOffsetY = 2 * D.dpr();
            const c = D.sheet(w, q, (y) => paper(y, w, q, t));
            g.drawImage(c, -w / 2, -q / 2, w, q);
            g.restore();
          }),
        0,
      );
    } else if (at === 'people') {
      const b = P.people;
      this.art(e, b, (g) => D.pad(g, b.w, b.h, ['People', 'I know']), 7);
    }
  }

  // ---- taking things out
  private empty() {
    this.put();
    const nothing = !this.all.some((t) => t.f || t.p || t.who);
    this.say('', nothing ? 'Nothing yet.\nKeep your eyes open.' : 'Take something out.\nIt will not mind.');
    this.lid.classList.add('empty');
  }
  /** put back what is in the lid */
  private put() {
    const q = this.held;
    this.wait = null;
    this.words.replaceChildren();
    this.row.replaceChildren();
    this.lid.classList.remove('empty');
    if (!q) return;
    this.held = null;
    q.close?.();
    q.el.remove();
    if (LOOSE.has(q.t.at)) q.t.el?.classList.remove('lifted');
    else this.heap(q.t.at);
  }
  /** draw the ring round a thing */
  private mark(t: Thing, still = false) {
    this.cur = t;
    const e = t.el;
    if (!e) return;
    const m = LOOSE.has(t.at) ? (t.at === 'tapes' ? 3 : 1) : 7,
      r = this.ring;
    r.hidden = false;
    Object.assign(r.style, {
      left: e.offsetLeft - m + 'px',
      top: e.offsetTop - m + 'px',
      width: e.offsetWidth + m * 2 + 'px',
      height: e.offsetHeight + m * 2 + 'px',
    });
    r.classList.remove('drawn');
    void r.offsetWidth;
    r.classList.add('drawn');
    /* on a phone the box is larger than the glass. It opens at its beginning, whatever is marked */
    if (this.P.mode !== 'wide' && !still) e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  /** take it out and put it in the lid */
  private go(t: Thing, o: { quiet?: boolean; tap?: boolean } = {}) {
    if (t.at === 'map' && (o.tap || this.P.mode !== 'wide')) {
      this.mark(t);
      return this.unfold();
    }
    if (this.held?.t === t) return;
    const from = t.el?.getBoundingClientRect();
    this.put();
    this.mark(t);
    this.lidOn = true;
    this.lid.classList.add('up');
    this.o.el.classList.add('taken');
    if (LOOSE.has(t.at)) t.el?.classList.add('lifted');
    if (!o.quiet)
      snd(
        t.have
          ? (
              {
                tapes: 'case',
                rim: 'pickup',
                cloth: 'pickup',
                cards: 'cards',
                pics: 'paper',
                papers: 'paper',
                people: 'page',
                map: 'fold',
              } as Record<At, string>
            )[t.at]
          : 'pencil',
        { v: 0.7 },
      );
    const q = (this.held = this.show(t));
    this.lid.insertBefore(q.el, this.words);
    this.buttons();
    if (!LOOSE.has(t.at)) this.heap(t.at);
    /* it comes over from the box */
    if (from && from.width && !o.quiet && !calm()) {
      const b = q.el.getBoundingClientRect(),
        dx = from.x + from.width / 2 - (b.x + b.width / 2),
        dy = from.y + from.height / 2 - (b.y + b.height / 2),
        k = clamp(from.height / Math.max(60, b.height), 0.12, 0.9);
      q.el.animate?.(
        [
          { transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 0.6 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 210, easing: 'cubic-bezier(.2,.7,.3,1)' },
      );
      this.words.animate?.([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 260);
    }
    if (t.have && t.f && season.fresh.includes(t.id)) {
      season.fresh = season.fresh.filter((x) => x !== t.id);
      saveSeason();
      const l = LOOSE.has(t.at) ? [t] : this.all.filter((x) => x.at === t.at);
      if (!l.some((x) => season.fresh.includes(x.id))) t.el?.classList.remove('fresh');
    }
  }
  /** the words on the card */
  private say(name: string, text: string, facts: Facts = [], n = '') {
    const w = this.words,
      P = this.P.words,
      k = this.P.mode === 'wide' ? this.P.u : 1,
      t0 = h(
        'div',
        { class: 'text' },
        name ? h('h2', {}, name) : null,
        n ? h('span', { class: 'n' }, n) : null,
        text ? h('p', { class: 'say', html: fmt(text) }) : null,
        ...facts.filter(Boolean).map((f) => (typeof f === 'string' ? h('p', { class: 'fact', html: fmt(f) }) : f)),
      );
    w.replaceChildren(t0);
    /* whoever has a lot to say writes smaller, and then closer: the card has no second page */
    let lh = 24;
    const SIZES = [[17, 24], [16, 24], [15, 24], [15, 21], [14, 19], [13, 17.5]]; // prettier-ignore
    for (const [px, l] of SIZES) {
      lh = l;
      t0.style.setProperty('--px', px * k + 'px');
      t0.style.setProperty('--lh', l * k + 'px');
      if (t0.scrollHeight <= t0.clientHeight + 1) break;
    }
    const c = D.sheet(P.w, P.h, (g) => D.indexCard(g, P.w, P.h, { y0: (name ? 50 : 24) * k, lh: lh * k, seed: name.length + 9 }));
    c.className = 'cardback';
    w.prepend(c);
    /* a long name gets smaller, not longer */
    const t = w.querySelector('h2');
    if (t) {
      let s = parseFloat(getComputedStyle(t).fontSize);
      const [short, rest] = D.parts(name),
        fit = (to: number) => {
          while (t.scrollWidth > t.clientWidth + 1 && s > to) t.style.fontSize = (s -= 1) + 'px';
          return t.scrollWidth <= t.clientWidth + 1;
        };
      /* and what cannot be read any more keeps to its name. The remark stands on the thing itself */
      if (!fit(rest ? 23 * k : 15)) {
        if (rest) {
          t.textContent = short.replace(/[.,]$/, '');
          t.setAttribute('aria-label', name);
        }
        fit(15);
      }
    }
  }
  private buttons() {
    const q = this.held,
      phone = this.P.mode !== 'wide';
    this.row.replaceChildren();
    if (!q) return;
    const l = this.all.filter((t) => t.at === q.t.at && t.have),
      i = l.indexOf(q.t),
      step = (d: number, name: string) =>
        h('button', {
          class: 'masking arrow',
          type: 'button',
          'aria-label': name,
          disabled: !l[i + d],
          html: `<svg viewBox="0 0 20 20"><path d="${d < 0 ? 'M13 3 6 10l7 7' : 'M7 3l7 7-7 7'}"/></svg>`,
          onclick: () => l[i + d] && this.go(l[i + d]),
        });
    const arrows = l.length > 1 && (phone || !LOOSE.has(q.t.at));
    if (arrows) this.row.append(step(-1, 'The one before'));
    for (const d of q.does)
      this.row.append(
        h('button', { class: 'masking do k-' + d.key, type: 'button', onclick: () => d.run(), html: cap(d.key) + `<span>${d.label}</span>` }),
      );
    if (arrows) this.row.append(step(1, 'The next one'));
    for (const e of this.o.el.querySelectorAll('.shut')) e.textContent = phone && this.lidOn ? 'Put it back' : phone ? 'Lid on' : 'Put the lid on';
  }
  /** back: first the thing, then the box */
  private away() {
    if (this.P.mode !== 'wide' && this.lidOn) {
      this.lidOn = false;
      snd('pickup', { v: 0.5 });
      this.lid.classList.remove('up');
      this.o.el.classList.remove('taken');
      this.put();
      for (const e of this.o.el.querySelectorAll('.shut')) e.textContent = 'Lid on';
      if (this.cur) this.mark(this.cur);
      return;
    }
    this.close();
  }
  private close() {
    clearTimeout(this.fast);
    this.deck.stop(0.3);
    this.put();
    this.no++;
    snd('lid', { v: 0.8 });
    clearBench();
    const e = this.o.el;
    E.draw = true;
    if (calm() || !e.animate) return this.o.close();
    /* close at once for everybody else, and let the picture of it fade */
    const c = e.cloneNode(false) as HTMLElement;
    c.append(...e.childNodes);
    c.inert = true;
    c.style.pointerEvents = 'none';
    e.parentNode?.append(c);
    this.o.close();
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in' }).onfinish = () => c.remove();
    setTimeout(() => c.remove(), 400);
  }

  // ---- what each kind does
  private show(t: Thing): Held {
    const P = this.P,
      B = P.thing,
      el = h('div', { class: 'thing ' + t.at });
    Object.assign(el.style, { left: B.x + 'px', top: B.y + 'px', width: B.w + 'px', height: B.h + 'px' });
    const q: Held = { t, el, does: [] };
    if (!t.have) this.missing(q);
    else if (t.p) this.picture(q);
    else if (t.who) this.person(q);
    else if (t.at === 'map') this.mapSmall(q);
    else if (t.f!.kind === 'tape') this.tape(q);
    else if (t.f!.kind === 'card') this.card(q);
    else if (t.f!.kind === 'note' || t.f!.kind === 'lamp') this.sheetOf(q);
    else this.belonging(q);
    return q;
  }
  private missing(q: Held) {
    const f = q.t.f!,
      B = this.P.thing,
      s = Math.min(B.w, B.h) * 0.72;
    const c = (e: HTMLCanvasElement) => {
      e.className = 'mid';
      q.el.append(e);
    };
    if (f.model)
      thumb(f.id, () => object(f)).then(
        (p) => q.el.isConnected && c(D.outline(p, s, s, 0.5)),
        () => 0,
      );
    else {
      const w = f.kind === 'tape' ? s * 1.3 : s * (f.ratio ?? 0.714),
        hh = f.kind === 'tape' ? s * 0.83 : s;
      c(D.sheet(w + 8, hh + 8, (g) => D.pencil(g, [[4, 5], [w, 4], [w + 2, hh + 2], [5, hh + 1], [4, 5]], 1.8, D.PENCIL, f.id.length))); // prettier-ignore
    }
    this.say('Still out there', f.hint || 'Somewhere in Marrow. Keep your eyes open.');
  }
  private belonging(q: Held) {
    const f = q.t.f!;
    if (flat(f)) return this.card(q, whose(f));
    const B = this.P.thing,
      s = Math.min(B.w, B.h),
      loon = f.kind === 'loon',
      hand = new Hand(s, () => object(f), { pitch: f.grip?.rx ?? (loon ? 0.3 : undefined), yaw: f.grip?.ry });
    q.el.append(hand.el);
    hand.el.classList.add('mid');
    /* until the first real picture is there, the small one */
    thumb(f.id, () => object(f)).then(
      (c) => {
        if (!q.el.isConnected || hand.el.dataset.on) return;
        const e = D.sheet(s, s, (g) => g.drawImage(c, 0, 0, s, s));
        e.className = 'mid first';
        q.el.prepend(e);
        hand.ready.then(() => e.remove());
      },
      () => 0,
    );
    hand.ready.then(() => (hand.el.dataset.on = '1'));
    q.step = (dt) => hand.step(dt, calm());
    q.drag = (x, y) => hand.turn(x * 0.011, y * 0.009);
    q.close = () => hand.close();
    q.does = [
      {
        key: 'use',
        label: loon ? 'Call' : 'Turn it',
        run: () => {
          hand.spin();
          if (f.hear) aloud(f.hear);
          else snd(loon ? 'loon' : 'cloth', { v: 0.5 });
        },
      },
    ];
    this.say(f.name, f.text, whose(f));
  }
  private tape(q: Held) {
    const f = q.t.f!,
      B = this.P.thing,
      u = this.P.mode === 'wide' ? this.P.u : 1,
      inlayH = 92 * u,
      w = Math.min(B.w * 0.9, (B.h - inlayH - 12) * 1.57),
      hh = w / 1.57,
      /* a song by itself has a band on its label. With somebody's voice in front of it, it is June's */
      S = f.song && !f.rec ? SONGS[f.song] : null,
      seed = seedOf(f.id) % 997,
      by = S ? `${S.by}, ${S.year}` : '',
      d = w * 0.43,
      hubD = w * D.REEL.hub;
    const cass = h('div', { class: 'cassette' });
    Object.assign(cass.style, { width: w + 'px', height: hh + 'px', left: (B.w - w) / 2 + 'px', top: '2px' });
    const win = h('div', { class: 'window' }),
      [wx, wy, ww, wh] = D.REEL.win;
    Object.assign(win.style, { left: wx * 100 + '%', top: wy * 100 + '%', width: ww * 100 + '%', height: wh * 100 + '%' });
    const reel = (x: number) => {
      const r = D.sheet(d, d, (g) => D.wound(g, d)),
        a = D.sheet(hubD, hubD, (g) => D.hub(g, hubD));
      for (const [c, s] of [
        [r, d],
        [a, hubD],
      ] as [HTMLCanvasElement, number][])
        Object.assign(c.style, { left: (x - wx) * w - s / 2 + 'px', top: (D.REEL.y - wy) * hh - s / 2 + 'px' });
      win.append(r, a);
      return { r, a, turn: 0 };
    };
    const l = reel(D.REEL.l),
      r = reel(D.REEL.r),
      shell = D.sheet(w, hh, (g) => {
        if (!f.art) return D.cassette(g, w, hh, f.name, by, seed);
        /* somebody else has written on this one. Its picture is square and made for a thing in the world: the corners go, or they are black
           on the cardboard. The reels in it stand still: they go as well, and ours are behind the hole */
        g.save();
        g.beginPath();
        g.roundRect(0, 0, w, hh, w * 0.034);
        g.clip();
        f.art(g, w, hh);
        g.restore();
        g.globalCompositeOperation = 'destination-out';
        g.beginPath();
        g.roundRect(wx * w, wy * hh, ww * w, wh * hh, (wh * hh) / 2);
        g.fill();
      });
    cass.append(win, shell);
    const inlay = h('div', { class: 'liner' }),
      lines = [0, 1, 2].map(() => h('p'));
    Object.assign(inlay.style, { height: inlayH + 'px' });
    inlay.append(h('div', { class: 'run' }, ...lines));
    q.el.append(cass, inlay);
    let shown = -2,
      on: boolean | null = null;
    const playable = !!(S || f.rec);
    const tick = (dt: number) => {
      const mine = this.deck.f === f,
        k = mine ? this.deck.pos / this.deck.len : 0;
      if (mine !== on) {
        on = mine;
        q.does = playable ? [{ key: 'use', label: mine ? 'Stop' : 'Play', run: () => this.toggle(f) }] : [];
        inlay.classList.toggle('chosen', mine);
        if (this.held === q) this.buttons();
        shown = -2;
      }
      /* tape goes from the left reel to the right one, and the fuller one turns more slowly */
      const a = lerp(1, 0.56, k),
        b = lerp(0.56, 1, k);
      if (mine) {
        l.turn -= (dt * 2.3) / a;
        r.turn -= (dt * 2.3) / b;
      }
      l.r.style.transform = `rotate(${l.turn}rad) scale(${a})`;
      r.r.style.transform = `rotate(${r.turn}rad) scale(${b})`;
      l.a.style.transform = `rotate(${l.turn}rad)`;
      r.a.style.transform = `rotate(${r.turn}rad)`;
      const i = mine ? this.deck.line : -1;
      if (i === shown) return;
      shown = i;
      const W = (mine ? this.deck.words : wordsOf(f)).map((w) => ({ line: plain(w.line) }));
      /* before anybody presses Play it is a sheet of paper that begins with the first two lines */
      [lines[0].textContent, lines[1].textContent, lines[2].textContent] = mine
        ? [W[i - 1]?.line ?? '', W[i]?.line ?? (W.length ? '' : 'No words on this one.'), W[i + 1]?.line ?? '']
        : [W[0]?.line ?? '', W[1]?.line ?? '', ''];
      if (mine && !calm() && W.length)
        lines[1].animate?.(
          [
            { transform: 'translateY(9px)', opacity: 0.3 },
            { transform: 'none', opacity: 1 },
          ],
          200,
        );
    };
    q.step = tick;
    this.say(f.name, f.text, [by || null, f.where ? `Found ${f.where}.` : null]);
    tick(0);
  }
  private toggle(f: Find) {
    if (this.deck.f === f) {
      this.deck.stop();
      snd('stop');
    } else this.deck.play(f);
  }
  private card(q: Held, facts?: Facts) {
    const f = q.t.f!,
      B = this.P.thing,
      ratio = f.ratio ?? 0.714,
      hh = Math.min(B.h - 8, (B.w - 20) / ratio),
      w = hh * ratio,
      front = picture(f),
      k = D.dpr(),
      side = (c: HTMLCanvasElement | undefined, cls: string) => {
        const e = D.sheet(w, hh, (g) => c && g.drawImage(c, 0, 0, w, hh), k);
        e.className = cls;
        return e;
      },
      back = document.createElement('canvas');
    back.width = Math.round(560 * ratio);
    back.height = 560;
    if (facts && !f.back && front) otherSide(back.getContext('2d')!, front, back.width, back.height);
    else (f.back ?? plainBack)(back.getContext('2d')!, back.width, back.height);
    const shine = h('i', { class: 'shine' }),
      flip = h('div', { class: 'flip' + (facts ? ' sheet' : '') }, side(front, 'recto'), side(back, 'verso'), shine);
    Object.assign(flip.style, { width: w + 'px', height: hh + 'px', left: (B.w - w) / 2 + 'px', top: (B.h - hh) / 2 + 'px' });
    q.el.append(flip);
    let turned = 0,
      ry = 0,
      rx = 0,
      ty = 0.16,
      tx = -0.08,
      t = 0,
      shownY = 9;
    q.step = (dt) => {
      t += dt;
      const e = 1 - Math.exp(-9 * dt),
        idle = calm() ? 0 : Math.sin(t * 0.9) * 0.05;
      ry += (turned * Math.PI + ty + idle - ry) * e;
      rx += (tx - rx) * e;
      const v = ry + rx * 3;
      if (Math.abs(v - shownY) < 0.0008) return;
      shownY = v;
      flip.style.transform = `rotateX(${rx.toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad)`;
      /* the light of the lamp slides across */
      const s = Math.cos(ry) < 0 ? -1 : 1;
      shine.style.backgroundPosition = `${(50 + s * Math.sin(ry) * 150 - rx * 90).toFixed(1)}% 50%`;
      shine.style.transform = s < 0 ? 'rotateY(180deg) translateZ(.6px)' : 'translateZ(.6px)';
    };
    q.drag = (x, y) => {
      ty = clamp(ty + x * 0.008, -0.75, 0.75);
      tx = clamp(tx - y * 0.008, -0.6, 0.6);
    };
    q.does = [
      {
        key: 'use',
        label: 'Turn it over',
        run: () => {
          turned++;
          if (facts && f.hear) aloud(f.hear);
          else snd(facts ? 'paper' : 'cardflip', { v: 0.8 });
        },
      },
    ];
    this.say(f.name, f.text, facts ?? [f.where ? `Found ${f.where}.` : null, tied(f)]);
  }
  private sheetOf(q: Held) {
    const f = q.t.f!,
      B = this.P.thing,
      r = f.art ? (f.ratio ?? 0.714) : 0.8,
      hh = Math.min(B.h - 6, (B.w - 10) / r),
      w = hh * r,
      c = D.sheet(w, hh, (g) => paper(g, w, hh, q.t));
    c.className = 'mid leaf';
    q.el.append(c);
    /* what is written on it need not be said again */
    this.say(f.name, f.kind === 'note' && !f.art ? '' : f.text, [f.where ? `Found ${f.where}.` : null, tied(f)]);
    if (f.kind === 'lamp' && lampAt(f)) q.does = [{ key: 'use', label: 'Show it on the map', run: () => this.unfold(f) }];
  }
  private picture(q: Held) {
    const p = q.t.p!,
      B = this.P.thing,
      w = Math.min(B.w - 4, ((B.h - 4) * 1248) / 960);
    const note = h('p', { class: 'fact' }, HOLD + '.');
    this.say(p.cap || 'No words', p.loose ? 'There is no room left to keep it. Save it now, or it is gone when you close the game.' : EPWORDS(p), [
      note,
    ]);
    image(p.src).then(
      (i) => {
        if (this.held !== q) return;
        const v = new Print(i, {
          w,
          cap: p.cap,
          date: labDate(p),
          seed: seedOf(p.id),
          edit: (c) => {
            rename(p, c);
            const t = this.words.querySelector('h2');
            if (t) t.textContent = c || 'No words';
          },
        });
        v.el.classList.add('mid');
        q.el.append(v.el);
        const save = () => {
          note.textContent = 'One moment.';
          v.save().then((r) => {
            note.textContent = SAID[r];
            if (r === 'saved' || r === 'shared') snd('saved');
            if (r === 'no') this.does(q, q.does.filter((d) => d.key !== 'use')); // prettier-ignore
          });
        };
        this.does(q, [
          ...(canSave() ? [{ key: 'use' as const, label: 'Save', run: save }] : []),
          { key: 'act', label: 'Toss it', run: () => this.throwOut(q.t) },
        ]);
      },
      () => {
        note.textContent = 'This one did not come out.';
        this.does(q, [{ key: 'act', label: 'Toss it', run: () => this.throwOut(q.t) }]);
      },
    );
  }
  /** a picture goes, and can come back as long as you have not gone on */
  private throwOut(t: Thing) {
    const back = lose(t.p!),
      l = this.all.filter((x) => x.at === 'pics'),
      next = l[l.indexOf(t) + 1] || l[l.indexOf(t) - 1];
    snd('crumple');
    this.all.splice(this.all.indexOf(t), 1);
    this.all.filter((x) => x.at === 'pics').forEach((x, i) => (x.i = i));
    this.put();
    this.heap('pics');
    this.say('', 'It is in the basket.');
    const undo = () => {
      back();
      this.again('pic ' + t.p!.id);
    };
    const b = (key: 'use' | 'act', label: string, run: () => void) =>
      h('button', { class: 'masking do k-' + key, type: 'button', onclick: run, html: cap(key) + `<span>${label}</span>` });
    this.row.replaceChildren(b('act', 'Take it back', undo), ...(next ? [b('use', 'The next one', () => this.go(next))] : []));
    this.basket = { undo, next };
  }
  private basket: { undo: () => void; next?: Thing } | null = null;
  private does(q: Held, l: Does[]) {
    q.does = l;
    if (this.held === q) this.buttons();
  }
  private person(q: Held) {
    const k = q.t.who!,
      B = this.P.thing,
      hh = Math.min(B.h - 4, B.w * 1.16),
      w = hh / 1.22,
      e = h('div', { class: 'booth mid' });
    Object.assign(e.style, { width: w + 'px', height: hh + 'px' });
    const draw = (c?: HTMLCanvasElement) => {
      e.replaceChildren(D.sheet(w, hh, (g) => booth(g, w, hh, c, seedOf(k.id))));
    };
    draw();
    q.el.append(e);
    if (k.look)
      bust(k.id, k.look, k.face).then(
        (c) => {
          if (this.held !== q) return;
          draw(c);
          e.dataset.face = '1';
        },
        () => 0,
      );
    this.say(k.name, k.say, [...k.ties.slice(0, 2), k.where ? `Look for ${k.where === 'us' ? 'our house' : k.where}.` : null]);
    const p = homeOf(k.id);
    if (p && been(p.id)) q.does = [{ key: 'use', label: 'Show me on the map', run: () => this.unfold(undefined, p) }];
  }
  private mapSmall(q: Held) {
    const B = this.P.thing,
      w = Math.min(B.w, (B.h * MAT.w) / MAT.h),
      hh = (w * MAT.h) / MAT.w,
      c = D.sheet(w, hh, (g) => {
        g.scale(w / MAT.w, w / MAT.w);
        drawMap(g, (w / MAT.w) * D.dpr(), MAPPED());
      });
    c.className = 'mid leaf';
    c.onclick = () => this.unfold();
    q.el.append(c);
    const n = PLACES.filter((p) => been(p.id)).length;
    this.say('The map', 'A place mat from the Blue Heron. A house goes on it when I have been there, a name when we have talked.', [
      n ? `${n} ${n > 1 ? 'houses' : 'house'} so far.` : null,
    ]);
    q.does = [{ key: 'use', label: 'Unfold it', run: () => this.unfold() }];
  }
  private unfold(lamp?: Find, at?: Place) {
    if (this.sheet) return;
    snd('fold');
    this.sheet = new MapSheet(this.o.el, this.P.mode !== 'wide', MAPPED(lamp), () => {
      this.sheet = null;
      snd('fold', { v: 0.6 });
    }, at, lamp); // prettier-ignore
  }

  // ---- everything that happens in a frame
  private step({ hit, way, dt }: Asked) {
    this.t += dt;
    const writing = document.activeElement?.tagName === 'INPUT';
    if (!writing && this.size !== innerWidth + 'x' + innerHeight && this.t > 0.4) return this.again();
    this.deck.step();
    const k = this.o.el.querySelector<HTMLElement>('.keyline');
    if (k && k.dataset.dev !== E.input.dev) {
      this.keys();
      this.buttons();
    }
    this.held?.step?.(dt);
    this.moth.step(dt);
    this.nowPlaying();
    /* somebody writes on a strip of tape */
    if (writing) return;
    const back = hit.has('pause') || (hit.has('crouch') && E.input.dev === 'pad');
    if (this.sheet) return this.sheet.step(way, hit, back, dt);
    if (back) {
      if (this.P.mode === 'wide' && this.held) {
        snd('pickup', { v: 0.5 });
        this.basket = null;
        return this.empty();
      }
      return this.away();
    }
    if (this.basket && !this.held) {
      const b = this.basket;
      if (hit.has('act')) return ((this.basket = null), b.undo());
      if (hit.has('use') && b.next) return ((this.basket = null), this.go(b.next));
    }
    const open = this.P.mode === 'wide' || this.lidOn;
    if (hit.has('use')) {
      const d = this.held?.does.find((d) => d.key === 'use');
      if (open && d) return d.run();
      if (this.cur) return this.go(this.cur, { tap: true });
    }
    if (hit.has('act') && open) this.held?.does.find((d) => d.key === 'act')?.run();
    const pad = E.input.dev === 'pad',
      c = (hit.has('talk') || (pad && hit.has('run')) ? 1 : 0) - (hit.has('alt') ? 1 : 0);
    if (c) this.corner(c);
    /* the right stick, or dragging with the mouse, turns what you hold */
    if (pad && (E.input.lx || E.input.ly)) this.held?.drag?.(E.input.lx * 90, E.input.ly * 90);
    if (way) this.look(way);
  }
  /** the next corner of the box that has something in it */
  private corner(d: number) {
    let i = CORNERS.indexOf(this.cur?.at ?? 'map');
    for (let n = 0; n < CORNERS.length; n++) {
      i = (i + d + CORNERS.length) % CORNERS.length;
      const l = this.all.filter((t) => t.at === CORNERS[i]);
      if (!l.length) continue;
      const t = l.find((x) => season.fresh.includes(x.id)) || l.find((x) => x.have) || l[0];
      return this.arrive(t);
    }
  }
  private arrive(t: Thing) {
    if (this.P.mode === 'wide' || this.lidOn) this.go(t);
    else {
      this.mark(t);
      snd('slide', { v: 0.4 });
    }
  }
  /** one step with the arrows: inside a pile, to a neighbor, or over to the next corner */
  private look(w: Way) {
    const c = this.cur;
    if (!c?.el) {
      const t = this.all.find((x) => x.have);
      return t && this.arrive(t);
    }
    const dx = w === 'left' ? -1 : w === 'right' ? 1 : 0,
      dy = w === 'up' ? -1 : w === 'down' ? 1 : 0;
    if (!LOOSE.has(c.at) || (this.P.mode !== 'wide' && this.lidOn)) {
      const l = this.all.filter((t) => t.at === c.at && (t.have || t.f?.hint)),
        n = l[l.indexOf(c) + (dx || (this.lidOn && this.P.mode !== 'wide' ? dy : 0))];
      if (dx || (this.lidOn && this.P.mode !== 'wide')) {
        if (n && n !== c) return this.go(n);
        if (this.P.mode !== 'wide' && this.lidOn) return;
      }
    }
    const A0 = c.el,
      ax = A0.offsetLeft + A0.offsetWidth / 2,
      ay = A0.offsetTop + A0.offsetHeight / 2;
    let best: Thing | null = null,
      v = 1e9;
    const seen = new Set<HTMLElement>([A0]);
    for (const t of this.all) {
      if (!t.el || seen.has(t.el) || (!t.have && !t.f?.hint)) continue;
      if (!LOOSE.has(t.at)) seen.add(t.el);
      const e = t.el,
        gx = Math.max(e.offsetLeft - (A0.offsetLeft + A0.offsetWidth), A0.offsetLeft - (e.offsetLeft + e.offsetWidth), 0),
        gy = Math.max(e.offsetTop - (A0.offsetTop + A0.offsetHeight), A0.offsetTop - (e.offsetTop + e.offsetHeight), 0),
        x = e.offsetLeft + e.offsetWidth / 2 - ax,
        y = e.offsetTop + e.offsetHeight / 2 - ay,
        ahead = x * dx + y * dy;
      if (ahead < 4 || (dx ? gx <= 0 && Math.abs(x) < e.offsetWidth * 0.4 : gy <= 0 && Math.abs(y) < e.offsetHeight * 0.4)) continue;
      const side = dx ? gy + Math.abs(y) * 0.35 : gx + Math.abs(x) * 0.35,
        s = (dx ? gx : gy) + ahead * 0.25 + side * 2.4 + (t.at === c.at ? 0 : 26);
      if (s < v) {
        v = s;
        best = t;
      }
    }
    if (best) {
      const l = this.all.filter((t) => t.el === best!.el && t.have);
      this.arrive(LOOSE.has(best.at) ? best : l.find((t) => season.fresh.includes(t.id)) || l[0] || best);
    }
  }
  /** the strip at the edge of the desk: what is on while you look at something else */
  private nowPlaying() {
    const f = this.deck.f,
      s = this.strip,
      hide = !f || this.held?.t.f === f || !!this.sheet;
    if (s.hidden !== hide) {
      s.hidden = hide;
      if (!hide) {
        s.replaceChildren(h('i', { class: 'reel' }), h('i', { class: 'reel' }), h('span', {}, h('b', {}, f!.name), h('em')));
        s.setAttribute('aria-label', 'Playing: ' + f!.name);
        s.onclick = () => {
          const t = this.all.find((x) => x.f === this.deck.f);
          if (t) this.go(t);
        };
      }
      this.o.el.classList.toggle('playing', !hide);
    }
    if (hide) return;
    const em = s.querySelector('em')!,
      l = plain(this.deck.words[this.deck.line]?.line || '');
    if (em.textContent !== l) em.textContent = l;
  }
  /** the window has changed, or what is in the box */
  private again(id = this.held?.t.id) {
    const lid = this.lidOn,
      cur = this.cur?.id;
    this.put();
    this.sheet?.close();
    this.build();
    const t = this.all.find((x) => x.id === id),
      c = this.all.find((x) => x.id === cur);
    if (t && (lid || this.P.mode === 'wide')) this.go(t, { quiet: true });
    else {
      this.lidOn = false;
      this.lid.classList.toggle('up', this.P.mode === 'wide');
      if (this.P.mode === 'wide') this.empty();
      if (c) this.mark(c);
    }
  }
  /** a hand on the thing: a mouse turns it, a thumb turns it or goes on to the next one */
  private drag() {
    let id = -1,
      x = 0,
      y = 0,
      x0 = 0,
      y0 = 0,
      t0 = 0;
    const e = this.lid;
    e.addEventListener('pointerdown', (ev) => {
      if ((ev.target as HTMLElement).closest('button, input, img, .words')) return;
      id = ev.pointerId;
      x = x0 = ev.clientX;
      y = y0 = ev.clientY;
      t0 = performance.now();
      grab(e, id);
    });
    e.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== id) return;
      this.held?.drag?.(ev.clientX - x, ev.clientY - y);
      x = ev.clientX;
      y = ev.clientY;
    });
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      id = -1;
      const q = this.held;
      if (!q || this.P.mode === 'wide') return;
      const dx = ev.clientX - x0,
        dy = ev.clientY - y0,
        quick = performance.now() - t0 < 320;
      /* a flick sideways is the next one; a flick down puts it back */
      if (quick && !q.drag && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) this.look(dx < 0 ? 'right' : 'left');
      else if (quick && !q.drag && dy > 90 && dy > Math.abs(dx) * 1.6) this.away();
    };
    e.addEventListener('pointerup', up);
    e.addEventListener('pointercancel', up);
  }
}
type Facts = (string | HTMLElement | false | null | undefined)[];
/** the small print beside a belonging: when, whose, where, and who remembers */
function whose(f: Find): Facts {
  const who = f.who ? [f.who, f.age ? String(f.age) : '', f.job || ''].filter(Boolean).join(', ') : '';
  return [[f.year ? f.year + '.' : '', who && who + '.'].filter(Boolean).join(' ') || null, f.where ? `Found ${f.where}.` : null, tied(f)];
}
/** the words of a song, if the record knows them */
const wordsOf = (f: Find) => f.rec?.words ?? (f.song && SONGS[f.song] ? words(f.song) : []);
/** beside a belonging: somebody you have talked to, and what they know */
function tied(f: Find): HTMLElement | null {
  if (!f.tie) return null;
  const k = people().find((p) => p.id === f.tie![0]);
  return k ? h('p', { class: 'tie', html: `<b>${fmt(k.name)}:</b> ${fmt(f.tie[1])}` }) : null;
}
const NAMES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'],
  EPWORDS = (p: Picture) => (p.id.startsWith('own.') ? 'I took this one.' : p.ep ? `Episode ${NAMES[p.ep] || p.ep}.` : '');
/** where a lamp without moths stood */
const lampAt = (f: Find) => f.at ?? LAMP_STEPS.find((l) => l.ep === f.ep)?.at;
/** what June has on her map */
function MAPPED(lamp?: Find) {
  const by = new Map<string, string[]>();
  for (const k of people()) {
    const p = homeOf(k.id);
    if (p) by.set(p.id, [...(by.get(p.id) || []), shortName(k.name)]);
  }
  return {
    been: (p: Place) => been(p.id),
    names: (p: Place) => (p.id === 'h2' ? ['me', ...(by.get(p.id) || [])] : by.get(p.id) || []),
    lamps: ofKind('lamp').flatMap((f) => {
      const p = got(f) && lampAt(f);
      return p ? [{ x: p[0], z: p[1], on: f === lamp }] : [];
    }),
  };
}

// ---------------------------------------------------------------- small paintings
/** a rubber band, brown and a little too tight */
function band(g: D.G, w: number, hh: number, u: number, seed: number) {
  const R = rng(seed);
  g.save();
  g.lineCap = 'round';
  g.shadowColor = 'rgba(20,8,0,.6)';
  g.shadowBlur = 3 * D.dpr();
  g.shadowOffsetY = 1.5 * D.dpr();
  if (seed > 5) {
    /* nothing to hold yet: it lies there as an eight */
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * TAU;
      g.lineTo(w * 0.5 + Math.sin(a) * w * 0.3, hh * 0.52 + Math.sin(a * 2 + 0.3) * hh * 0.16);
    }
    g.lineWidth = 4.4 * u;
    g.strokeStyle = '#a86a40';
    g.stroke();
    g.shadowColor = 'transparent';
    g.lineWidth = 1.4 * u;
    g.strokeStyle = 'rgba(236,190,140,.55)';
    g.stroke();
    g.restore();
    return;
  }
  for (const [x, a] of [[w * 0.3, 0.05]] as [number, number][]) {
    g.beginPath();
    g.moveTo(x - hh * 0.5 * a, -2);
    g.quadraticCurveTo(x + 3 + R() * 2, hh / 2, x + hh * 0.5 * a, hh + 2);
    g.lineWidth = 5 * u;
    g.strokeStyle = '#a86a40';
    g.stroke();
    g.shadowColor = 'transparent';
    g.lineWidth = 1.4 * u;
    g.strokeStyle = 'rgba(240,196,146,.6)';
    g.stroke();
  }
  g.restore();
}
/** a note, or June's drawing of a lamp */
function paper(g: D.G, w: number, hh: number, t: Thing) {
  const f = t.f!;
  if (!t.have) return D.pencil(g, [[3, 3], [w - 3, 4], [w - 4, hh - 3], [4, hh - 4], [3, 3]], 1.3, D.PENCIL, 5); // prettier-ignore
  const p = picture(f);
  if (p) return void g.drawImage(p, 0, 0, w, hh);
  D.scrap(g, w, hh, seedOf(f.id), f.kind === 'lamp' ? '#f2ecdc' : '#efe6cf');
  if (f.kind === 'lamp') {
    /* a page from a school pad, torn off */
    g.fillStyle = 'rgba(72,112,138,.2)';
    for (let y = hh * 0.12; y < hh; y += hh * 0.055) g.fillRect(0, y, w, 1);
    D.lampSketch(g, w, hh, seedOf(f.id) % 90);
    g.textAlign = 'right';
    g.textBaseline = 'alphabetic';
    marker(g, 'no moths', w * 0.94, hh * 0.95, hh * 0.062, w * 0.5, 'rgba(70,62,56,.85)');
    return;
  }
  /* somebody has written it with whatever pen was there */
  const px = Math.max(3, hh * 0.056),
    ink = seedOf(f.id) % 2 ? 'rgba(38,57,107,.9)' : 'rgba(43,36,32,.86)',
    lines: string[] = [''];
  g.font = `${px}px 'Permanent Marker', cursive`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  for (const q of plain(f.text).split(/(?<=\s)/)) {
    if (g.measureText(lines[lines.length - 1] + q).width > w * 0.82) lines.push('');
    lines[lines.length - 1] += q;
  }
  g.rotate(-0.012);
  lines.forEach((l, i) => marker(g, l.trim(), w * (0.09 + ((i * 7) % 3) * 0.006), hh * 0.15 + i * px * 1.6, px, w * 0.86, ink));
}
/** a card whose maker has forgotten the back */
function plainBack(g: D.G, w: number, hh: number) {
  g.fillStyle = '#c9b48c';
  g.fillRect(0, 0, w, hh);
  D.fibres(g, 0, 0, w, hh, 7, 1.4);
  g.strokeStyle = 'rgba(63,110,106,.8)';
  g.lineWidth = w * 0.012;
  g.strokeRect(w * 0.06, w * 0.06, w * 0.88, hh - w * 0.12);
  g.fillStyle = 'rgba(63,110,106,.85)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${w * 0.13}px Caprasimo, serif`;
  g.fillText('Marrow', w / 2, hh * 0.44);
  g.font = `600 ${w * 0.052}px Overpass, sans-serif`;
  g.fillText('COLLECT THEM ALL,', w / 2, hh * 0.55);
  g.fillText('OR SOME OF THEM', w / 2, hh * 0.6);
}
/** the other side of a sheet of paper: the same edges, nothing written on it, and a little of the ink that has come through */
function otherSide(g: D.G, front: HTMLCanvasElement, w: number, hh: number) {
  g.save();
  g.translate(w, 0);
  g.scale(-1, 1);
  g.drawImage(front, 0, 0, w, hh);
  g.restore();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(232,220,192,.9)';
  g.fillRect(0, 0, w, hh);
  D.fibres(g, 0, 0, w, hh, 11, 1.2);
  g.globalCompositeOperation = 'source-over';
}
/** a face from the photo booth, taped to the page */
function booth(g: D.G, w: number, hh: number, face: HTMLCanvasElement | undefined, seed: number) {
  const m = w * 0.055,
    R = rng(seed);
  g.save();
  g.shadowColor = 'rgba(30,14,2,.55)';
  g.shadowBlur = 9 * D.dpr();
  g.shadowOffsetY = 3 * D.dpr();
  g.fillStyle = '#f2e9d4';
  g.fillRect(3, 9, w - 6, hh - 14);
  g.restore();
  g.save();
  g.beginPath();
  g.rect(3 + m, 9 + m, w - 6 - m * 2, hh - 14 - m * 2);
  g.clip();
  const c = ['#6a4038', '#3f5a58', '#54506a', '#5f5a3c', '#7a5a3a'][Math.floor(R() * 5)],
    q = g.createLinearGradient(0, 0, 0, hh);
  q.addColorStop(0, c);
  q.addColorStop(1, '#241a18');
  g.fillStyle = q;
  g.fillRect(0, 0, w, hh);
  /* a curtain */
  for (let x = 0; x < w; x += w * 0.09) {
    const s = g.createLinearGradient(x, 0, x + w * 0.09, 0);
    s.addColorStop(0, 'rgba(0,0,0,.26)');
    s.addColorStop(0.5, 'rgba(255,236,210,.1)');
    s.addColorStop(1, 'rgba(0,0,0,.26)');
    g.fillStyle = s;
    g.fillRect(x, 0, w * 0.09, hh);
  }
  if (face) {
    const s = Math.max(w, hh) * 1.02;
    g.drawImage(face, (w - s) / 2, hh - s * 0.985, s, s);
  }
  g.fillStyle = 'rgba(255,214,150,.09)';
  g.fillRect(0, 0, w, hh);
  g.restore();
  g.save();
  g.translate(w * 0.5, 10);
  g.rotate((R() - 0.5) * 0.12);
  tape(g, w * 0.42, hh * 0.085, rng(seed));
  g.restore();
}

// ---------------------------------------------------------------- the map, unfolded
class MapSheet {
  private el: HTMLElement;
  private view: HTMLElement;
  private sheet: HTMLElement;
  private note: HTMLElement;
  private ring: HTMLElement;
  private at: Place | null = null;
  private k: number;
  private dead = false;
  constructor(
    host: HTMLElement,
    phone: boolean,
    private m: ReturnType<typeof MAPPED>,
    private gone: () => void,
    at?: Place,
    lamp?: Find,
  ) {
    // prettier-ignore
    const vw = innerWidth,
      vh = innerHeight,
      pad = phone ? 0 : 26;
    /* on a small screen it is larger than the glass, and you push it around. The strip that folds it up stands above it if there is room */
    const fit = Math.min((vw - pad * 2) / MAT.w, (vh - pad * 2 - (phone ? 0 : 34)) / MAT.h),
      k = (this.k = phone ? Math.max(fit, 0.86, Math.min(1.25, (vh - 90) / MAT.h)) : fit),
      w = MAT.w * k,
      hh = MAT.h * k,
      top = phone ? clamp(vh - hh, 0, 58) : 0,
      c = D.sheet(w, hh, (g) => {
        g.scale(k, k);
        drawMap(g, k * D.dpr(), m);
      });
    this.ring = h('i', { class: 'spot' });
    this.ring.hidden = true;
    this.sheet = h('div', { class: 'paper' }, c, this.ring);
    Object.assign(this.sheet.style, { width: w + 'px', height: hh + 'px', ...(phone && { marginTop: top + 'px' }) });
    this.view = h('div', { class: 'view' }, this.sheet);
    this.note = h('p', { class: 'placename' });
    this.note.hidden = true;
    const shut = h('button', { class: 'masking shut', type: 'button', onclick: () => this.close() }, 'Fold it up');
    this.el = h('div', { class: 'mapsheet' + (phone ? ' small' : '') }, this.view, this.note, shut);
    host.append(this.el);
    this.sheet.onclick = (e) => {
      const r = this.sheet.getBoundingClientRect();
      this.near((e.clientX - r.x) / this.k, (e.clientY - r.y) / this.k);
    };
    if (!calm()) {
      this.el.animate?.([{ opacity: 0 }, { opacity: 1 }], 140);
      this.sheet.animate?.([{ transform: 'scale(.94) rotate(-1.4deg)' }, { transform: 'none' }], {
        duration: 240,
        easing: 'cubic-bezier(.2,.8,.3,1)',
      });
    }
    const p = lamp && lampAt(lamp);
    if (at) this.to(at);
    else if (p) {
      const { x, y } = foot({ x: p[0], z: p[1], look: 'booth' } as Place);
      this.view.scrollTo({ left: x * k - vw / 2, top: y * k - vh / 2 });
    } else if (phone) {
      /* in the middle of what has been drawn so far */
      const l = this.there().map(foot),
        mid = (a: 'x' | 'y', none: number) => (l.length ? l.reduce((s, f) => s + f[a], 0) / l.length : none) * k;
      this.view.scrollTo({ left: mid('x', MAT.w * 0.45) - vw / 2, top: mid('y', MAT.h * 0.55) - vh / 2 });
    }
  }
  private there = () => PLACES.filter(this.m.been);
  private near(x: number, y: number) {
    let best: Place | null = null,
      d = 34;
    for (const p of this.there()) {
      const f = foot(p),
        q = Math.hypot(f.x - x, f.y - f.h * 0.4 - y);
      if (q < d) {
        d = q;
        best = p;
      }
    }
    if (best) this.to(best);
  }
  private to(p: Place) {
    this.at = p;
    const f = foot(p),
      k = this.k,
      s = Math.max(f.w, f.h) * k + 14;
    snd('slide', { v: 0.4 });
    this.ring.hidden = false;
    Object.assign(this.ring.style, { left: f.x * k - s / 2 + 'px', top: (f.y - f.h * 0.42) * k - s / 2 + 'px', width: s + 'px', height: s + 'px' });
    const n = this.m.names(p);
    this.note.hidden = false;
    this.note.replaceChildren(
      h('b', {}, p.name === 'us' ? 'Our house' : p.name[0].toUpperCase() + p.name.slice(1)),
      n.length ? h('span', {}, n.map((x) => (x === 'me' ? 'Me' : x)).join(', ')) : '',
    );
    const v = this.view;
    if (v.scrollWidth > v.clientWidth + 4 || v.scrollHeight > v.clientHeight + 4)
      v.scrollTo({ left: f.x * k - v.clientWidth / 2, top: f.y * k - v.clientHeight * 0.45, behavior: calm() ? 'auto' : 'smooth' });
  }
  step(way: Way | null, hit: Set<string>, back: boolean, _dt: number) {
    if (back || hit.has('use')) return this.close();
    if (!way) return;
    const l = this.there();
    if (!l.length) return;
    if (!this.at) return this.to(l.find((p) => p.id === 'h2') || l[0]);
    const a = foot(this.at),
      dx = way === 'left' ? -1 : way === 'right' ? 1 : 0,
      dy = way === 'up' ? -1 : way === 'down' ? 1 : 0;
    let best: Place | null = null,
      v = 1e9;
    for (const p of l) {
      if (p === this.at) continue;
      const f = foot(p),
        x = f.x - a.x,
        y = f.y - a.y,
        ahead = x * dx + y * dy,
        side = Math.abs(x * dy) + Math.abs(y * dx);
      if (ahead < 8 || side > ahead * 2.4) continue;
      const s = ahead + side * 1.8;
      if (s < v) {
        v = s;
        best = p;
      }
    }
    if (best) this.to(best);
  }
  close() {
    if (this.dead) return;
    this.dead = true;
    this.el.remove();
    this.gone();
  }
}

// ---------------------------------------------------------------- the moth
/** it is a real lamp. One moth goes round it, and now and then it sits down on something you own */
class Moth {
  el = h('div', { class: 'moth' });
  shadow = h('i', { class: 'mothshadow' });
  private w: HTMLElement[];
  private t = 0;
  private x: number;
  private y: number;
  private vx = 0;
  private vy = 0;
  private a = 0;
  private sit = 0;
  private next = 6;
  private goal: { x: number; y: number } | null = null;
  constructor(
    private P: Plan,
    private all: Thing[],
  ) {
    const s = 17 * Math.max(0.9, Math.min(P.u, 1.4));
    this.w = [1, -1].map((k) => {
      const c = D.sheet(s, s * 1.3, (g) => D.wing(g, s, s * 1.3));
      c.dataset.k = String(k);
      return c;
    });
    this.el.append(...this.w, h('b'));
    this.x = P.lamp.x - 90 * P.u;
    this.y = 70 * P.u;
    if (calm()) {
      /* it has found its place already */
      this.sit = 1e9;
      this.x = P.lamp.x - 130 * P.u;
      this.y = (P.mode === 'wide' ? 40 : 34) * P.u;
      this.a = 2.6;
      this.pose(0.86);
    }
  }
  private pose(open: number) {
    const [sx, sy] = D.shade(this.P.lamp, this.x, this.y, this.sit > 0 ? 3 : 26);
    this.el.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px) rotate(${(this.a + Math.PI / 2).toFixed(3)}rad)`;
    this.w[0].style.transform = `scaleX(${open.toFixed(3)})`;
    this.w[1].style.transform = `scaleX(${(-open).toFixed(3)})`;
    this.shadow.style.transform = `translate(${(this.x + sx).toFixed(1)}px,${(this.y + Math.abs(sy)).toFixed(1)}px) scale(${this.sit > 0 ? 0.85 : 1.3})`;
    this.shadow.style.opacity = this.sit > 0 ? '.42' : '.2';
  }
  step(dt: number) {
    if (this.sit > 1e8) return;
    this.t += dt;
    const { lamp: L, u } = this.P;
    if (this.sit > 0) {
      this.sit -= dt;
      /* wings open and close, slowly, like somebody breathing */
      this.pose(0.62 + 0.3 * Math.sin(this.t * 1.1));
      if (this.sit <= 0) this.next = 7 + Math.random() * 12;
      return;
    }
    this.next -= dt;
    if (!this.goal && this.next < 0) {
      const l = this.all.filter((t) => t.el && t.have && t.at !== 'map');
      const e = l[Math.floor(Math.random() * l.length)]?.el;
      const sc = this.el.closest('.inner');
      if (e && sc) {
        const x = e.offsetLeft + e.offsetWidth * (0.3 + Math.random() * 0.4),
          y = e.offsetTop + e.offsetHeight * (0.3 + Math.random() * 0.4);
        if (x > sc.scrollLeft && x < sc.scrollLeft + sc.clientWidth && y > sc.scrollTop && y < sc.scrollTop + sc.clientHeight) this.goal = { x, y };
      }
      this.next = 3;
    }
    const g = this.goal,
      o = this.t * 1.9 + Math.sin(this.t * 0.7) * 2,
      r = (96 + 34 * Math.sin(this.t * 2.3)) * u,
      gx = g ? g.x : L.x + Math.cos(o) * r * 1.5,
      gy = g ? g.y : Math.max(18 * u, L.y + 60 * u + Math.sin(o) * r),
      dx = gx - this.x,
      dy = gy - this.y,
      d = Math.hypot(dx, dy) || 1,
      go = Math.min(d * 3, 190 * u);
    /* it never flies straight */
    this.vx += ((dx / d) * go + Math.sin(this.t * 13) * 70 * u - this.vx) * Math.min(1, dt * 4.5);
    this.vy += ((dy / d) * go + Math.cos(this.t * 11) * 70 * u - this.vy) * Math.min(1, dt * 4.5);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.a = Math.atan2(this.vy, this.vx);
    if (g && d < 9 * u) {
      this.goal = null;
      this.sit = 8 + Math.random() * 12;
      this.x = g.x;
      this.y = g.y;
    }
    this.pose(0.2 + 0.8 * Math.abs(Math.sin(this.t * 34)));
  }
}

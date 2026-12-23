// The title film: one moth, thirty-six seconds, five lamps and one dark house. The places are in `title/`, the way through them is here.
// Everything is a plain function of the time (`seek`), so that it can be stopped, skipped, shown as stills and photographed.
import * as THREE from 'three';
import { E, settings } from '../core/engine';
import type { World } from '../core/world';
import { clamp, lerp, PI, smooth, V } from '../core/util';
import { Film, Track, type Place } from './title/film';
import { Hero } from './title/moth';
import { halo } from '../gfx/fx';
import { lakeside, DUSK, BOX, LAKE_Y } from './title/lake';
import { basket, BASKET, bench, BENCH, booth, BOOTH } from './title/things';
import { roadEnd, NIGHT, WATER } from './title/road';
import { drowned, DEEP } from './title/drowned';
import { vista, RAIN } from './title/vista';
import { porch, HOME, BULB } from './title/porch';
import { marrow, LATE } from './title/night';

/** when what happens, in seconds. The music is cut to the same table (`OPENING` in src/core/music/titles.ts) */
export const HIT = {
  bell: 0,
  pedal: 0.6,
  lamps: [3.6, 4.8, 5.4, 6.6, 7.2],
  theme: 10.8,
  second: 18,
  roll: 24.3,
  all: 25.2,
  answers: [27, 28.2, 28.8, 30, 30.6],
  /* everything stops, and there is only the town, going to bed. "Good-" at `black`, "night" at `fourth`, "Mar-" at `name`, "row" at `row` */
  black: 32.4,
  off: [32.7, 33, 33.3, 33.6, 33.9, 34.2],
  fourth: 33.6,
  name: 34.2,
  row: 35.4,
  end: 37.8,
};
/** the twelve-second version: a quick look across the water (it stands at `lead` in the film), and from `from` seconds on the end of the long one, this much later */
export const SHORT = { from: 1.8, plus: 23.4, end: 13.5, lead: -10 };

/** the same places a week after the story, for the credits: when each of them is on, in seconds of `A.music('credits')` (a line of the song is 7.5) */
export const LATER = { lake: 15, brandt: 22.5, booth: 30, bench: 37.5, vista: 45, boats: 67.5, home: 90, end: 105 };
/**
 * The last light, in seconds after LATER.end: somebody comes home, one house after another goes to bed, and with the last of them comes the name.
 * From `ask` on the lights go out on the notes of `A.hit('ask')`, whose last one stays until somebody presses the switch
 */
export const LAST = { off: [4.3, 5.7, 6.9, 8.15, 8.8, 10], ask: 6.9, name: 10, row: 11.2 };

interface Cut {
  n: string;
  a: number;
  b: number;
  place: string;
  /** x y z, looks at x y z, opening of the lens in degrees, lean in degrees */
  cam?: Track;
  /** where the moth is */
  hero?: (t: number, c: THREE.PerspectiveCamera) => THREE.Vector3 | null;
  /** size of a forewing in metres */
  size?: number;
  /** 1 flying, 0 sitting */
  fly?: (t: number) => number;
  each?: (t: number, p: Place) => void;
  /** depth of field: strength, how deep the sharp part is, and what is sharp (otherwise what the camera looks at) */
  dof?: [k: number, range: number];
  focus?: (t: number) => number;
  /** how unsteady the flight of the camera is, in metres */
  shiver?: number;
  /** a picture that places the camera itself, instead of `cam` */
  stand?: (t: number) => void;
  /** the light it comes out of, and the one it flies into: a point in the place, or in the picture ([across, up] in halves of it) */
  from?: THREE.Vector3 | number[];
  into?: THREE.Vector3 | number[];
  /** what a player who wants less motion sees instead: one picture from each of these moments on */
  still: number[];
}

/** a point in the picture: across and up in halves of a 16:9 frame, and how far away */
const inPicture = (k: Track) => {
  const o: number[] = [];
  return (t: number, c: THREE.PerspectiveCamera) => {
    k.at(t, o);
    const th = Math.tan((c.fov * PI) / 360),
      hw = th * Math.min(c.aspect, 1.7778),
      vh = Math.min(th, (th * c.aspect) / 1.2);
    return V(o[0] * hw * o[2], o[1] * vh * o[2], -o[2]).applyMatrix4(c.matrixWorld);
  };
};
/** a point on the glass, from the middle, in heights of the picture, so many metres away from us. It knows about a shifted lens */
const onGlass = (c: THREE.PerspectiveCamera, x: number, y: number, d: number) =>
  V((2 * x) / c.aspect, 2 * y, 0.5)
    .unproject(c)
    .sub(c.position)
    .normalize()
    .multiplyScalar(d)
    .add(c.position);
const inPlace = (k: Track) => {
  const o: number[] = [];
  return (t: number) => {
    k.at(t, o);
    return V(o[0], o[1], o[2]);
  };
};

export class TitleFilm {
  film = new Film('title');
  hero = new Hero(0.05);
  cuts: Cut[] = [];
  cut: Cut | null = null;
  t = -1;
  private o: number[] = [];
  /** where the dot of the i is on the screen: from the middle, in heights of the picture, how tall it is, and how tall the letters are (one em) */
  dot = { x: -0.07, y: 0.16, h: 0.03, em: 0.193 };
  /** less motion: the camera stands still from one hit to the next */
  still = false;
  /** the light between two pictures */
  private glare = halo('#ffd596', 1, 1);
  /**
   * 'full': the thirty-six seconds. 'short': only what the twelve seconds need. 'lake': only the lake, for `evening`.
   * 'later': the pictures of the credits (`LATER`). 'last': only the town at night, for the last light
   */
  constructor(public kind: 'full' | 'short' | 'lake' | 'later' | 'last' = 'full') {
    const f = this.film,
      full = kind === 'full',
      later = kind === 'later';
    if (kind !== 'last') f.add('lake', DUSK, (w) => lakeside(w, later));
    if (later) {
      f.add('booth', BOOTH, (w) => booth(w, true));
      f.add('bench', BENCH, (w) => bench(w, true));
    }
    if (full) {
      f.add('basket', BASKET, basket);
      f.add('bench', BENCH, bench);
      f.add('booth', BOOTH, booth);
      f.add('road', NIGHT, roadEnd);
      f.add('deep', DEEP, drowned);
    }
    if (kind !== 'lake' && kind !== 'last') f.add('vista', RAIN, (w) => vista(w, later));
    if (later) f.add('home', HOME, porch);
    if (kind !== 'lake') f.add('night', LATE, (w) => marrow(w, later || kind === 'last'));
    if (later) this.week();
    else if (kind !== 'last') this.lake();
    if (full) {
      this.things();
      this.under();
    }
    if (full || kind === 'short') this.street();
    if (kind !== 'lake') this.night();
    this.hero.g.visible = false;
    const m = this.glare.material;
    m.depthTest = false;
    m.fog = false;
    this.glare.renderOrder = 90;
    this.glare.visible = false;
    this.glare.frustumCulled = false;
    f.w.scene.add(this.hero.g, this.glare);
  }
  /** the first picture, and the mailboxes */
  private lake() {
    const P = this.film.at.get('lake')!,
      o = P.obj,
      wt = o.water;
    wt.ring(0, 63.9, 109, 0, 1);
    wt.ring(1, 63.9, 109, 0.62, 0.55);
    wt.ring(2, 63.75, 108.8, 1.05, 0.3);
    const lamp = (t: number) => {
      const order = ['Hale', 'Ruiz', 'Laine', 'Koski', 'Peltier'];
      for (const L of o.lamps) {
        const i = order.indexOf(L.name);
        L.l.on = i >= 0 && (this.lit >= 0 ? i < this.lit : t < 0 || t >= HIT.lamps[i]);
        L.far.visible = L.l.on && t < 7.8;
      }
    };
    const rise = inPlace(
        new Track([
          [0.5, 63.9, LAKE_Y - 0.06, 109],
          [0.72, 63.9, LAKE_Y + 0.03, 109],
          [1.2, 63.84, LAKE_Y + 0.16, 108.95],
          [1.7, 63.6, LAKE_Y + 0.36, 108.7],
          [2.2, 63.55, LAKE_Y + 0.5, 108.2],
          [2.8, 62.95, LAKE_Y + 0.92, 107.3],
        ]),
      ),
      ahead = inPicture(
        new Track([
          [2.2, -0.05, 0.02, 1.7],
          [3, 0.12, 0.2, 1.7],
          [3.6, 0.3, 0.12, 1.6],
          [4.2, 0.2, 0.3, 1.8],
          [4.8, 0.02, 0.16, 1.7],
          [5.4, -0.16, 0.26, 1.9],
          [6, -0.12, 0.12, 1.7],
          [6.6, -0.3, 0.22, 2],
          [7.2, -0.44, 0.1, 2.3],
          [7.8, -0.52, 0.16, 2.8],
        ]),
      );
    this.cuts.push({
      n: 'lake',
      a: 0,
      b: 7.8,
      place: 'lake',
      cam: new Track([
        [0, 66, LAKE_Y + 0.44, 112, 60.2, LAKE_Y - 0.52, 103.2, 34, 0],
        [1.1, 65.95, LAKE_Y + 0.45, 111.9, 60.2, LAKE_Y - 0.4, 103.2, 34, 0],
        [2.2, 65.5, LAKE_Y + 0.7, 111.2, 58.8, LAKE_Y + 0.7, 101, 34.5, -1],
        [3.6, 63.6, LAKE_Y + 1.5, 108, 55, LAKE_Y + 2.1, 94, 35, 1.5],
        [4.8, 61, LAKE_Y + 1.1, 103.4, 51, LAKE_Y + 1.9, 88, 35, -1],
        [6, 57.8, LAKE_Y + 1.5, 98, 45.5, LAKE_Y + 2.1, 83, 34.5, -2.5],
        [7.2, 54, LAKE_Y + 1.25, 92.6, 39.5, LAKE_Y + 2.2, 78, 34, -1.5],
        [7.8, 52, LAKE_Y + 1.3, 90, 37, LAKE_Y + 2.2, 75.6, 34, 0],
      ]),
      hero: (t, c) => {
        if (t < 0.5) return null;
        const a = rise(t),
          k = smooth(2.2, 2.8, t);
        return k <= 0 ? a : a.lerp(ahead(t, c), k);
      },
      size: 0.045,
      each: (t) => {
        wt.at(t);
        wt.mesh.visible = true;
        lamp(t);
      },
      shiver: 0.02,
      into: o.lamps.find((l: any) => l.name === 'Peltier').l.p,
      still: [0.35, 2.4, 3.6, 4.8, 5.4, 6.6, 7.2],
    });
    /* the short version begins here: every lamp is on already, and there is no time to look. Down it goes, and comes up in front of the movies */
    wt.ring(3, 53.2, 90.9, SHORT.lead + 1.5, 1);
    this.cuts.push({
      n: 'dash',
      a: SHORT.lead,
      b: SHORT.lead + SHORT.from,
      place: 'lake',
      cam: new Track([
        [-10, 63, LAKE_Y + 2, 105.6, 50, LAKE_Y + 2.4, 86, 35, -2],
        [-9.4, 59.8, LAKE_Y + 1.5, 100.8, 47.5, LAKE_Y + 1.9, 82.6, 36, 3],
        [-8.9, 57, LAKE_Y + 0.95, 96.6, 46.6, LAKE_Y + 0.5, 81.4, 39, -3],
        [-8.5, 55.2, LAKE_Y + 0.42, 93.9, 48, LAKE_Y - 1.4, 84, 43, -2],
        [-8.2, 54.2, LAKE_Y + 0.03, 92.4, 50, LAKE_Y - 3.4, 87, 47, 0],
      ]),
      hero: inPicture(
        new Track([
          [-10, 0.34, 0.2, 1.5],
          [-9.5, 0.02, 0.05, 1.6],
          [-9.1, -0.2, 0.24, 1.8],
          [-8.8, -0.05, 0.05, 1.9],
          [-8.5, 0.02, -0.1, 1.9],
          [-8.35, 0.02, -0.35, 1.9],
          [-8.2, 0.02, -0.7, 1.9],
        ]),
      ),
      size: 0.05,
      each: (t) => {
        wt.at(t);
        lamp(t);
      },
      shiver: 0.02,
      still: [SHORT.lead + 0.6],
    });
    const tops: THREE.Vector3[] = o.tops,
      hop: number[][] = [];
    /* it is always at the box we are reading. There is nothing to look at on the dark one, so it passes that by */
    tops.slice(0, 6).forEach((p, i) => {
      const t = [7.75, 8.45, 9.1, 9.8, 10.35, 10.95][i];
      if (i === 3) return void hop.push([t, p.x + 0.3, p.y + 0.52, p.z + 0.5]);
      hop.push([t - 0.1, p.x + 0.12, p.y + 0.07, p.z + 0.1]);
      hop.push([t + 0.12, p.x - 0.02, p.y + 0.06, p.z + 0.03]);
      hop.push([t + 0.34, p.x + BOX.dx * 0.5, p.y + 0.3 + 0.07 * Math.sin(i * 2), p.z + 0.3 + 0.12 * Math.sin(i * 1.7)]);
    });
    this.cuts.push({
      n: 'boxes',
      a: 7.8,
      b: 10.8,
      place: 'lake',
      cam: new Track([
        [7.8, 18.4, 1.5, 37.3, 14.4, 1.24, 35.8, 21, 0],
        [8.6, 16.8, 1.42, 37.2, 9.8, 1.22, 35.9, 18, -1],
        [9.4, 14.6, 1.36, 37.1, 5, 1.2, 35.9, 14, 1],
        [10.2, 12.2, 1.42, 37, -1, 1.2, 35.95, 11, 0],
        [10.8, 10.6, 1.4, 36.95, -5, 1.2, 35.95, 9.5, 0],
      ]),
      hero: inPlace(new Track(hop)),
      size: 0.075,
      each: (t) => {
        wt.at(t);
        lamp(t);
      },
      dof: [1, 1.4],
      shiver: 0.008,
      from: [-0.7, 0.9],
      still: [7.8, 9.0, 10.2],
    });
  }
  /** four names, and each comes out of the light of its own lamp */
  private things() {
    const at = (n: string) => this.film.at.get(n)!.obj;
    {
      const o = at('basket'),
        tp: THREE.Vector3 = o.tape;
      this.cuts.push({
        n: 'june',
        a: 10.8,
        b: 12.6,
        place: 'basket',
        cam: new Track([
          [10.8, 0.5, 2.1, 1.25, 0.18, 1.25, 0.2, 36, 4],
          [11.3, 0.3, 1.38, 0.86, 0.05, 0.9, 0.08, 33, -3],
          [11.9, 0.13, 1.13, 0.52, tp.x + 0.005, tp.y, tp.z, 29, 0],
          [12.6, 0.09, 1.09, 0.45, tp.x + 0.004, tp.y + 0.004, tp.z, 27, 1.5],
        ]),
        hero: inPlace(
          new Track([
            [10.8, 0.36, 1.75, 0.62],
            [11.2, 0.2, 1.24, 0.5],
            [11.6, 0.14, 1.03, 0.26],
            [11.9, 0.135, 0.965, 0.16],
            [12.1, 0.128, 0.945, 0.15],
            [12.6, 0.126, 0.944, 0.149],
          ]),
        ),
        fly: (t) => 1 - smooth(11.95, 12.15, t),
        size: 0.03,
        dof: [1, 0.16],
        shiver: 0.002,
        from: o.lamp,
        still: [12.2],
      });
    }
    {
      const o = at('bench'),
        lb: THREE.Vector3 = o.label,
        ed: THREE.Vector3 = o.edge;
      this.cuts.push({
        n: 'dez',
        a: 12.6,
        b: 14.4,
        place: 'bench',
        cam: new Track([
          [12.6, -0.3, 0.42, 0.44, -0.16, 0.26, -0.02, 38, -4],
          [13.1, -0.06, 0.31, 0.46, 0.02, 0.12, -0.08, 34, 2],
          [13.7, 0.05, 0.25, 0.34, lb.x + 0.02, lb.y + 0.004, lb.z, 30, 0],
          [14.4, 0.07, 0.235, 0.27, lb.x + 0.012, lb.y + 0.006, lb.z, 28, -1],
        ]),
        hero: inPlace(
          new Track([
            [12.6, -0.17, 0.33, 0.06],
            [13.0, 0.02, 0.27, 0.12],
            [13.35, 0.2, 0.22, 0.07],
            [13.6, 0.17, 0.27, -0.02],
            [13.85, ed.x + 0.01, ed.y + 0.022, ed.z + 0.01],
            [14.05, ed.x, ed.y + 0.003, ed.z],
            [14.4, ed.x, ed.y + 0.003, ed.z],
          ]),
        ),
        fly: (t) => 1 - smooth(13.9, 14.08, t),
        size: 0.028,
        each: (t) => {
          const u = o.smoke.uniforms;
          u.uK.value = t > 13.3 ? Math.exp(-(t - 13.3) * 1.6) : 0;
          u.uAt.value = 0.42 + (t - 13.3) * 0.25;
        },
        dof: [1, 0.12],
        shiver: 0.0014,
        from: o.lamp,
        still: [14.1],
      });
    }
    {
      const o = at('booth'),
        cd: THREE.Vector3 = o.card,
        lp: THREE.Vector3 = o.lamp;
      this.cuts.push({
        n: 'vic',
        a: 14.4,
        b: 16.2,
        place: 'booth',
        cam: new Track([
          [14.4, -0.42, 2.02, 0.95, lp.x + 0.02, lp.y - 0.06, lp.z - 0.1, 38, 3],
          [14.95, -0.08, 1.74, 1.02, 0, 1.6, 0, 36, -3],
          [15.6, 0.1, 1.44, 0.74, 0.01, 1.4, 0, 33, 0],
          [16.2, 0.1, 1.38, 0.62, 0.01, 1.365, 0, 32, 1],
        ]),
        hero: inPlace(
          new Track([
            [14.4, lp.x + 0.12, lp.y - 0.02, lp.z + 0.1],
            [14.65, lp.x - 0.1, lp.y - 0.07, lp.z + 0.12],
            [14.9, lp.x + 0.13, lp.y - 0.1, lp.z + 0.04],
            [15.2, 0.12, 1.72, 0.2],
            [15.5, 0.24, 1.5, 0.12],
            [15.75, 0.215, 1.385, 0.03],
            [15.95, cd.x + 0.205, cd.y + 0.078, 0.014],
            [16.2, cd.x + 0.205, cd.y + 0.078, 0.014],
          ]),
        ),
        fly: (t) => 1 - smooth(15.8, 15.98, t),
        size: 0.034,
        dof: [0.8, 0.4],
        shiver: 0.003,
        from: o.lamp,
        still: [15.9],
      });
    }
    {
      const o = at('road'),
        nm: THREE.Vector3 = o.name;
      this.cuts.push({
        n: 'ray',
        a: 16.2,
        b: 19.8,
        place: 'road',
        cam: new Track([
          [16.2, 0.95, 1.62, -2.6, nm.x, 1.12, nm.z - 0.3, 40, -3],
          [16.8, 0.78, 1.12, -1.75, nm.x, nm.y + 0.03, nm.z - 0.02, 36, 1],
          [17.5, 0.7, 1.02, -1.15, nm.x, nm.y + 0.02, nm.z + 0.06, 37, 0],
          [18.05, 0.62, 1.05, -0.1, -0.7, 0.88, 1.2, 40, 3],
          [18.6, 0.25, 1.1, 2.2, -0.25, 0.2, 8, 44, 5],
          [19.2, -0.1, 0.72, 5.4, -0.2, -0.5, 10.5, 47, -2],
          [19.6, -0.16, 0.1, 7.9, -0.2, -0.9, 12, 48, -3],
          [19.8, -0.18, WATER + 0.02, 9.1, -0.2, -1.6, 12.4, 50, 0],
        ]),
        hero: inPlace(
          new Track([
            [16.2, 0.25, 1.42, -1.7],
            [16.6, -0.3, 1.2, -1.9],
            [17.0, -0.55, 1.16, -1.2],
            [17.4, -0.45, 1.0, -0.72],
            [17.9, -0.2, 1.0, 0.5],
            [18.4, -0.3, 0.8, 3.4],
            [18.9, -0.15, 0.45, 6.4],
            [19.4, -0.25, -0.05, 9.2],
            [19.7, -0.22, WATER - 0.1, 10.6],
            [19.8, -0.22, WATER - 0.3, 11],
          ]),
        ),
        size: 0.05,
        each: (t) => {
          o.water.at(t);
          o.water.ring(0, -0.22, 10.5, 19.66, 1);
          const a = t * 5.2,
            k = Math.pow(Math.max(0, Math.cos(a)), 6);
          o.beacon.i = 1.2 + 9 * k;
          o.beacon.halo.userData.o = 0.35 + 0.65 * k;
        },
        dof: [0.6, 1.6],
        shiver: 0.008,
        from: o.lamps[1] || o.lamps[0],
        still: [17.2, 18.7],
      });
    }
  }
  /** the drowned schoolroom, and up again */
  private under() {
    const o = this.film.at.get('deep')!.obj,
      tb: THREE.Vector3 = o.toby,
      rm: THREE.Vector3 = o.rim,
      pg: THREE.Vector3 = o.pegs;
    this.cuts.push({
      n: 'toby',
      a: 19.8,
      b: 21.6,
      place: 'deep',
      cam: new Track([
        [19.8, -2.3, 3.4, 3.7, -1.3, 1.5, 1.4, 48, -6],
        [20.3, -1.15, 1.95, 2.55, -1.08, 1.02, 1.2, 40, 2],
        [20.9, -0.88, 1.42, 1.86, tb.x + 0.02, tb.y - 0.03, tb.z + 0.04, 34, 0],
        [21.6, -0.86, 1.34, 1.66, tb.x + 0.012, tb.y - 0.016, tb.z + 0.03, 31, 1],
      ]),
      hero: inPlace(
        new Track([
          [19.8, -1.75, 2.6, 2.6],
          [20.2, -1.2, 1.75, 1.95],
          [20.6, -0.86, 1.28, 1.62],
          [20.9, -0.94, 1.16, 1.3],
          [21.1, rm.x, rm.y + 0.01, rm.z],
          [21.6, rm.x, rm.y + 0.008, rm.z],
        ]),
      ),
      fly: (t) => 1 - smooth(21, 21.2, t),
      size: 0.034,
      each: () => {
        o.warm.visible = false;
        o.silt.follow(V(-1, 1.4, 1.2));
      },
      dof: [0.9, 0.5],
      shiver: 0.006,
      from: [-0.35, 0.95],
      still: [21.2],
    });
    this.cuts.push({
      n: 'pegs',
      a: 21.6,
      b: 23.4,
      place: 'deep',
      cam: new Track([
        [21.6, -1.15, 1.72, -1.35, pg.x - 0.35, pg.y - 0.02, pg.z, 40, -3],
        [22.2, -0.35, 1.6, -2.2, pg.x - 0.04, pg.y - 0.06, pg.z, 37, 1],
        [22.9, 0.12, 1.52, -2.55, pg.x, pg.y - 0.08, pg.z, 35, 0],
        [23.4, 0.22, 1.54, -2.62, pg.x + 0.02, pg.y - 0.05, pg.z, 36, -2],
      ]),
      hero: inPlace(
        new Track([
          [21.6, -0.85, 1.75, -2.1],
          [22, -0.35, 1.52, -2.95],
          [22.35, 0.02, 1.78, -3.25],
          [22.7, 0.24, 1.66, -3.3],
          [23.0, 0.36, 1.46, -3.32],
          [23.4, 0.42, 1.7, -2.95],
        ]),
      ),
      size: 0.034,
      each: () => {
        o.warm.visible = false;
        o.silt.follow(V(0.1, 1.5, -2.4));
      },
      dof: [0.9, 0.6],
      shiver: 0.005,
      still: [22.8],
    });
    this.cuts.push({
      n: 'rise',
      a: 23.4,
      b: 25.2,
      place: 'deep',
      cam: new Track([
        [23.4, 0.1, 1.9, -1.9, -2.4, 4.2, -0.4, 50, 4],
        [24.1, -2.2, 3.7, -0.7, -5.4, 8, 0.4, 54, -4],
        [24.7, -4.9, 6.3, 0.2, -7.4, 10.4, 0.6, 58, 3],
        [25.2, -7.4, 9.1, 0.6, -8.4, 11.6, 0.7, 62, 0],
      ]),
      hero: inPicture(
        new Track([
          [23.4, 0.1, -0.1, 1],
          [24, -0.12, 0.12, 1.3],
          [24.6, 0.1, 0.2, 1.2],
          [25.2, 0, 0.1, 0.7],
        ]),
      ),
      size: 0.05,
      each: (t) => {
        o.warm.visible = t > 23.6;
        o.silt.follow(E.cam.position);
      },
      shiver: 0.02,
      into: [0, 0.15],
      still: [24.6],
    });
  }
  /** out of a puddle, and everybody comes */
  private street() {
    const o = this.film.at.get('vista')!.obj;
    this.cuts.push({
      n: 'vista',
      a: 25.2,
      b: HIT.black,
      place: 'vista',
      cam: new Track([
        [25.2, -0.2, 0.3, 9.7, -0.05, -3.0, 4, 44, 0],
        [25.7, -0.2, 0.46, 9.9, -0.05, -2.2, 3.4, 44, 1],
        [26.4, -0.3, 1.1, 10.6, 0, 1.4, 2.4, 43, -1.5],
        [27, -0.6, 1.75, 11.3, 0, 3.5, 2.2, 42, 0],
        [28.2, -1.7, 2.1, 10.9, -0.1, 3.95, 2.2, 41, 2],
        [28.8, -1.6, 2.35, 10.4, 0, 4, 2.2, 41, 1],
        [30, 0.7, 2.7, 9.7, 0.1, 4.05, 2.2, 42, -2.5],
        [30.6, 1.2, 2.95, 9.2, 0.1, 4.1, 2.2, 43, -1],
        [31.6, 0.6, 3.5, 7.9, 0, 4.1, 2.2, 45, 1],
        [32.4, 0.1, 3.9, 6.2, 0, 4.12, 2.2, 48, 0],
      ]),
      hero: inPicture(
        new Track([
          [25.2, 0.02, -0.12, 0.5],
          [25.6, 0.14, 0.1, 1.2],
          [26.2, -0.18, 0.28, 1.8],
          [27, 0.12, -0.02, 2.4],
          [28.2, -0.24, 0.12, 3.2],
          [28.8, 0.02, -0.1, 3.4],
          [30, 0.3, 0.06, 3.8],
          [31.2, -0.1, 0.16, 3.6],
          [32.4, 0, 0, 2.6],
        ]),
      ),
      size: 0.055,
      each: (t) => {
        o.water.at(t);
        o.water.ring(0, -0.2, 8.9, 25.14, 1);
        o.water.ring(1, -0.2, 8.9, 25.5, 0.5);
        const N = [0, 2, 6, 16, 60, 320];
        let i = 0;
        while (i < 5 && t >= HIT.answers[i]) i++;
        const k = i ? clamp((t - HIT.answers[i - 1]) / 0.8) : 0;
        o.count(i ? lerp(N[i - 1], N[i], k) : 0);
      },
      shiver: 0.015,
      still: [25.5, 27, 28.2, 28.8, 30, 30.6],
    });
  }
  /** the credits: every place once more, a week later, for long enough to look round. What happens in them is small and good */
  private week() {
    const L = LATER,
      at = (n: string) => this.film.at.get(n)!.obj,
      o = at('lake'),
      wt = o.water;
    const lamp = (t: number) => {
      for (const l of o.lamps) {
        l.l.on = l.name !== 'Brandt' || t >= L.brandt;
        l.far.visible = l.l.on;
      }
    };
    this.cuts.push({
      n: 'lake',
      a: -10,
      b: L.booth,
      place: 'lake',
      cam: new Track([
        [L.lake, 62, LAKE_Y + 1.9, 104.5, 46.5, LAKE_Y + 2.7, 84, 34, 0],
        [L.lake + 7, 58.6, LAKE_Y + 1.75, 99.6, 40.5, LAKE_Y + 2.7, 79, 33, -0.6],
        [L.booth, 54.4, LAKE_Y + 1.6, 94, 32, LAKE_Y + 2.7, 74, 32, 0],
      ]),
      hero: inPicture(
        new Track([
          [L.lake, 0.1, 0.42, 2.2],
          [L.lake + 2.5, 0.3, 0.22, 2],
          [L.lake + 5, 0.12, 0.34, 2.2],
          [L.lake + 7.5, -0.12, 0.16, 2.4],
          [L.lake + 9.5, 0.06, 0.3, 2.6],
          [L.lake + 12, 0.34, 0.24, 2.4],
          [L.booth, 0.2, 0.4, 2.2],
        ]),
      ),
      size: 0.05,
      each: (t) => {
        wt.at(t);
        o.boats.hide();
        lamp(t);
      },
      shiver: 0.012,
      still: [L.lake + 1, L.brandt],
    });
    {
      const c = at('booth').card as THREE.Vector3,
        l = at('booth').lamp as THREE.Vector3;
      this.cuts.push({
        n: 'booth',
        a: L.booth,
        b: L.bench,
        place: 'booth',
        cam: new Track([
          [L.booth, 0.16, 1.52, 1.12, 0.0, 1.5, 0, 35, 0],
          [L.bench, 0.12, 1.42, 0.86, 0.0, 1.41, 0, 34, 0.5],
        ]),
        hero: inPlace(
          new Track([
            [L.booth, l.x + 0.1, l.y - 0.04, l.z + 0.1],
            [L.booth + 1.2, l.x + 0.24, l.y - 0.26, l.z + 0.06],
            [L.booth + 2.2, c.x + 0.24, c.y + 0.16, 0.05],
            [L.booth + 2.8, c.x + 0.2, c.y + 0.078, 0.014],
            [L.bench, c.x + 0.2, c.y + 0.078, 0.014],
          ]),
        ),
        fly: (t) => 1 - smooth(L.booth + 2.6, L.booth + 2.9, t),
        size: 0.034,
        dof: [0.7, 0.5],
        shiver: 0.002,
        still: [L.booth + 4],
      });
    }
    {
      const q = at('bench'),
        lb: THREE.Vector3 = q.label,
        ed: THREE.Vector3 = q.edge;
      this.cuts.push({
        n: 'bench',
        a: L.bench,
        b: L.vista,
        place: 'bench',
        cam: new Track([
          [L.bench, -0.02, 0.32, 0.5, lb.x + 0.02, lb.y - 0.03, lb.z + 0.03, 34, 0],
          [L.vista, 0.05, 0.26, 0.39, lb.x + 0.015, lb.y - 0.012, lb.z + 0.01, 33, -0.6],
        ]),
        hero: inPlace(
          new Track([
            [L.bench, 0.2, 0.3, 0.1],
            [L.bench + 1.2, 0.05, 0.27, 0.1],
            [L.bench + 2, ed.x + 0.02, ed.y + 0.03, ed.z + 0.01],
            [L.bench + 2.4, ed.x, ed.y + 0.003, ed.z],
            [L.vista, ed.x, ed.y + 0.003, ed.z],
          ]),
        ),
        fly: (t) => 1 - smooth(L.bench + 2.2, L.bench + 2.5, t),
        size: 0.028,
        each: (t) => {
          const u = q.smoke.uniforms;
          u.uK.value = 0.5;
          u.uAt.value = 0.42 + ((t * 0.12) % 0.6);
        },
        dof: [0.9, 0.18],
        shiver: 0.0012,
        still: [L.bench + 4],
      });
    }
    {
      const q = at('vista');
      this.cuts.push({
        n: 'vista',
        a: L.vista,
        b: L.boats,
        place: 'vista',
        cam: new Track([
          [L.vista, -2.4, 1.5, 13.6, 0, 3.7, 2.2, 42, 0],
          [L.vista + 11, -0.4, 1.75, 12.9, 0, 3.8, 2.2, 41, 0.5],
          [L.boats, 1.8, 2, 12.2, 0, 3.85, 2.2, 40, 0],
        ]),
        hero: inPicture(
          new Track([
            [L.vista, 0.4, -0.2, 3],
            [L.vista + 3, 0.1, 0.1, 3.4],
            [L.vista + 6, 0.36, 0.24, 3.8],
            [L.vista + 10, 0.02, 0.18, 4],
            [L.vista + 14, 0.3, 0.02, 3.8],
            [L.vista + 18, 0.1, 0.26, 4],
            [L.boats, 0.24, 0.1, 4],
          ]),
        ),
        size: 0.055,
        each: (t) => {
          q.water.at(t);
          q.count(320);
        },
        shiver: 0.008,
        still: [L.vista + 1, L.vista + 12],
      });
    }
    this.cuts.push({
      n: 'boats',
      a: L.boats,
      b: L.home,
      place: 'lake',
      cam: new Track([
        [L.boats, 61.5, LAKE_Y + 2.5, 103.4, 52.4, LAKE_Y + 0.75, 88, 38, 0],
        [L.boats + 11, 60.4, LAKE_Y + 2.05, 101.6, 48.6, LAKE_Y + 1.3, 85, 37, 0],
        [L.home, 59.4, LAKE_Y + 1.8, 100, 45, LAKE_Y + 2.1, 82, 36, 0],
      ]),
      hero: inPicture(
        new Track([
          [L.boats, 0.42, 0.5, 2.4],
          [L.boats + 4, 0.16, 0.12, 2.8],
          [L.boats + 8, 0.36, 0.02, 3],
          [L.boats + 13, 0.06, 0.22, 3.2],
          [L.boats + 18, 0.3, 0.34, 2.8],
          [L.home, 0.12, 0.6, 2.4],
        ]),
      ),
      size: 0.05,
      each: (t) => {
        wt.at(t);
        lamp(t);
        o.boats.at(t - L.boats + 6, (i: number) => this.glow(i, t));
      },
      shiver: 0.01,
      still: [L.boats + 2, L.boats + 12],
    });
    {
      const q = at('home');
      this.cuts.push({
        n: 'home',
        a: L.home,
        b: L.end,
        place: 'home',
        cam: new Track([
          [L.home, 3.1, 1.52, 2.0, -0.9, 1.86, 0.55, 40, 0],
          [L.end, 2.35, 1.62, 1.75, -0.7, 1.9, 0.5, 38, -0.5],
        ]),
        each: () => {
          q.burn(this.power);
          q.moths.m.uniforms.uOn.value = this.company;
        },
        focus: () => 3,
        shiver: 0.004,
        still: [L.home + 5],
      });
    }
  }
  /** how bright lantern number i is. The credits say so: a name lights it, a year alone lets it glow */
  glow = (i: number, t: number) => smooth(LATER.boats + 0.5 + i * 0.5, LATER.boats + 1.4 + i * 0.5, t);

  /**
   * All of Marrow goes to bed, one light after another. The one that stays on is the dot of the i, and its reflection in the lake is where the rest of the i belongs.
   * The picture is as large as the letters make it: whatever window this is, the lamp and its reflection are as far apart as the dot and the stem.
   */
  private night() {
    const o = this.film.at.get('night')!.obj,
      B: THREE.Vector3 = o.bulb,
      last = this.kind === 'later' || this.kind === 'last',
      /* when it begins, when the lights go out, and when the last one is alone */
      t0 = this.kind === 'last' ? 0 : last ? LATER.end : HIT.black,
      off = last ? LAST.off.map((t) => t + t0) : HIT.off,
      nm = last ? t0 + LAST.name : HIT.name,
      /* the moth, seen from the lamp: across and up in heights of the picture, and how far from us */
      way = new Track([
        [32.4, -0.74, -0.52, 0.95],
        [32.75, -0.46, -0.24, 1.5],
        [33.1, -0.19, -0.3, 2.3],
        [33.45, 0.05, -0.17, 3.8],
        [33.8, 0.1, -0.02, 7],
        [34.05, 0.03, 0.045, 12],
        [34.3, 0.004, 0.012, 24],
      ]),
      q: number[] = [],
      moth = (t: number, c: THREE.PerspectiveCamera) => {
        way.at(t, q);
        const k = Math.min(1, c.aspect / 1.7);
        return onGlass(c, this.dot.x + q[0] * k, this.dot.y + q[1] * lerp(0.7, 1, k), q[2]);
      };
    this.cuts.push({
      n: 'night',
      a: this.kind === 'last' ? -1e9 : t0,
      b: 1e9,
      place: 'night',
      stand: (t) => {
        const c = E.cam,
          d = this.dot,
          D = c.aspect < 1 ? 235 : 190,
          /* this many metres of the town fit into the height of the picture */
          H = (2 * (B.y - LAKE_Y)) / (0.45 * d.em),
          u = this.still ? 1 : last ? smooth(0, 11, t - t0) : 1 - Math.pow(1 - clamp((t - t0) / (nm + 0.3 - t0)), 3),
          far = D * lerp(last ? 1.09 : 1.2, 1, u) - (this.still ? 0 : Math.min(9, 0.35 * Math.max(0, t - nm))),
          s = (this.still ? 0 : settings.shake) * (last ? 5 * Math.sin((t - t0) * 0.07) : lerp(-15, 0, u));
        c.fov = (Math.atan(H / (2 * D)) * 360) / PI;
        c.position.set(B.x + s, LAKE_Y + 2.5, B.z + far);
        c.up.set(0, 1, 0);
        c.lookAt(c.position.x, c.position.y, c.position.z - 1);
        c.updateMatrixWorld();
        const m = (H * far) / D;
        c.setViewOffset(
          c.aspect * 1000,
          1000,
          ((B.x - c.position.x) / m - d.x) * 1000,
          (d.y - (B.y - c.position.y) / m) * 1000,
          c.aspect * 1000,
          1000,
        );
        E.aim.copy(B);
        /* who is still up */
        let n = 0;
        while (n < off.length && t >= off[n]) n++;
        o.quiet(n);
        const k = smooth(off[3] - 0.1, nm + 0.1, t);
        o.last(t, d.h * m, k, this.power, k * this.company);
        o.water.at(t);
        /* a little of all that light falls on the moth */
        o.near.on = !last && t < 34;
        if (o.near.on) o.near.p.copy(moth(t, c)).add(V(0.25, 0.4, -0.55));
      },
      hero: last ? undefined : (t, c) => (t < 34.3 ? moth(t, c) : null),
      size: 0.05,
      shiver: 0,
      still: [t0],
    });
  }
  /** the last light: how much of it is left, and how many of its moths */
  power = 1;
  company = 1;
  /** out of one light into the next: that is how a moth goes through a night, and how one picture follows another in here */
  private shine(t: number, c: Cut) {
    const g = this.glare,
      a = (t - c.a) / 0.36,
      b = 1 - (c.b - t) / 0.3,
      on = c.from && a < 1 && a >= 0 ? (1 - a) * (1 - a) : 0,
      off = c.into && b > 0 ? b * b * b : 0,
      k = this.still ? 0 : Math.max(on, off) * (settings.flash ? 1 : 0.3),
      p = off > on ? c.into : c.from;
    g.visible = k > 0.002 && !!p;
    if (!g.visible) return;
    const cam = E.cam,
      th = Math.tan((cam.fov * PI) / 360),
      v = Array.isArray(p) ? V(p[0] * th * cam.aspect, p[1] * th, -1) : p!.clone().applyMatrix4(cam.matrixWorldInverse);
    /* a light that is behind us shines in from the edge */
    if (v.z > -0.05) v.z = -0.05;
    v.multiplyScalar(-1 / v.z);
    const m = Math.max(Math.abs(v.x) / (th * cam.aspect), Math.abs(v.y) / th);
    if (m > 1.1) {
      v.x *= 1.1 / m;
      v.y *= 1.1 / m;
    }
    g.position.copy(v).applyMatrix4(cam.matrixWorld);
    /* it grows until it is all there is */
    g.scale.setScalar(th * (0.6 + 9 * k) * Math.max(1, cam.aspect));
    g.material.opacity = Math.min(1, 0.25 + 1.5 * k) * Math.min(1, k * 8);
    g.material.color.set('#ffd596').multiplyScalar(0.7 + 5 * k * k);
  }
  /** the road from the lake, with its first `n` lamps lit, for as long as somebody has something to say. The dark house stays dark */
  evening(t: number, n: number) {
    this.lit = n;
    const c = this.cuts.find((q) => q.n === 'lake')!,
      w = 3.7 + (this.still ? 0 : 3.4 * (1 - Math.exp(-t / 14)));
    this.seek(Math.min(w, c.b - 0.4));
    this.film.at.get('lake')!.obj.water.at(40 + t);
  }
  /** 1: there are words on the left (in a narrow window: below), and the picture makes room for them */
  beside = 0;
  private lit = -1;
  /** everything as it is at `t` seconds */
  seek(t: number) {
    const f = this.film,
      cam = E.cam,
      L = this.cuts,
      c = L.find((q) => t >= q.a && t < q.b) || L[L.length - 1],
      fresh = c !== this.cut || Math.abs(t - this.t) > 0.4;
    this.t = t;
    this.cut = c;
    const p = f.show(c.place);
    c.each?.(t, p);
    /* for the camera and the moth, time may stand still */
    let ct = t;
    if (this.still) {
      ct = c.still[0];
      for (const x of c.still) if (x <= t) ct = x;
    }
    if (c.stand) c.stand(t);
    else if (c.cam) {
      const k = c.cam.at(ct, this.o),
        s = this.still ? 0 : (c.shiver ?? 0.01) * settings.shake;
      cam.position.set(
        k[0] + s * (Math.sin(t * 5.1) + 0.6 * Math.sin(t * 11.3 + 1)),
        k[1] + s * (Math.sin(t * 6.7 + 2) + 0.7 * Math.sin(t * 13.1)),
        k[2] + s * (Math.sin(t * 4.3 + 4) + 0.6 * Math.sin(t * 9.7)),
      );
      E.aim.set(k[3], k[4], k[5]);
      cam.up.set(0, 1, 0);
      cam.lookAt(E.aim);
      cam.rotateZ(((k[7] || 0) * PI) / 180);
      /* a narrow window opens the lens, so that what matters still fits between the edges */
      cam.fov = Math.min(100, (Math.atan(Math.tan((k[6] * PI) / 360) * (cam.aspect < 1.5 ? Math.pow(1.5 / cam.aspect, 0.75) : 1)) * 360) / PI);
      cam.updateMatrixWorld();
      /* words beside the picture: what matters moves over. In a narrow window it moves up */
      const W = cam.aspect * 1000;
      if (this.beside) cam.setViewOffset(W, 1000, cam.aspect > 1.1 ? -W * 0.17 * this.beside : 0, cam.aspect > 1.1 ? 0 : 190 * this.beside, W, 1000);
      else if (cam.view) cam.clearViewOffset();
      else cam.updateProjectionMatrix();
    }
    const d = c.dof,
      q = E.post.p;
    q.dof = d?.[0] ?? 0;
    q.range = d?.[1] ?? 4;
    q.focus = c.focus ? c.focus(ct) : cam.position.distanceTo(E.aim);
    this.shine(t, c);
    const h = this.hero,
      at = c.hero?.(ct, cam) || null;
    h.g.visible = !!at;
    if (at) {
      const e = 0.03,
        n = c.hero!(ct + e, cam) || at,
        b = c.hero!(ct - e, cam) || at,
        v = n
          .clone()
          .sub(b)
          .divideScalar(2 * e),
        a = n
          .clone()
          .add(b)
          .addScaledVector(at, -2)
          .divideScalar(e * e),
        sp = v.length(),
        side = V(v.z, 0, -v.x).normalize(),
        fl = c.fly ? c.fly(ct) : 1;
      h.fly = fl;
      h.g.scale.setScalar(c.size ?? 0.045);
      /* a moth is never quite where it is going */
      const j = (c.size ?? 0.045) * 0.55 * fl;
      at.x += j * Math.sin(t * 7.3);
      at.y += j * Math.sin(t * 9.1 + 1);
      at.z += j * Math.sin(t * 8.2 + 2);
      h.put(at, sp > 0.05 ? v : V(-1, 0, 0), fl * lerp(0.75, 0.25, clamp(sp / 4)), clamp(-a.dot(side) * 0.05, -0.8, 0.8) * fl);
      h.beat(t);
    }
    if (fresh) f.settle();
  }
}
/** the level the titles play in. `w.obj.film` is the film: `film.seek(t)` shows any moment of it */
export function title(kind: TitleFilm['kind'] = 'full'): World {
  const f = new TitleFilm(kind),
    w = f.film.w;
  w.obj.film = f;
  /* the lens goes back to the middle for whoever comes next */
  w.disposables.push({ dispose: () => E.cam.clearViewOffset() });
  return w;
}

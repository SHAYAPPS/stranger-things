// Where found things go: thirty-six places for belongings, a rack for tapes, a line for cards, pins on the map for lamps, a sill for one loon, a beam for notes.
// Until something is found its place is taken by whatever was there before.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import { mat } from '../../gfx/materials';
import { C, canvas, PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { type Find, FINDS, ofKind, picture } from '../../play/finds';
import { season } from '../../play/state';
import { F as FONT, fit } from '../../kit/signs';
import { canvasTex } from '../../gfx/textures';
import { F, LoftV, ROUND, Z } from './plan';
import { M } from './mats';
import { onMap, stick } from './paper';
import { onSlope } from './attic';
/** the three boards on each side of the window */
const ROWS = [1.06, 1.42, 1.78],
  STEP = 0.292;
/** place n, 0 to 35: top left first, the way you read, seen from the room (left is +x) */
export const place = (n: number) => {
  const right = n % 12 >= 6,
    row = Math.floor(n / 12),
    k = n % 6;
  return V(right ? -0.84 - k * STEP : 0.84 + (5 - k) * STEP, F + ROWS[2 - row] + 0.011, Z - 0.1);
};
/** eight steps towards the Makis' house: where the lamps without moths were seen (metres in town) */
export const LAMPS: [number, number][] = [
  [116, 36],
  [92, -8],
  [60, -17],
  [34, -7],
  [2, -17],
  [-9, 36],
  [-20, 36],
  [-26, 34],
];
type R = ReturnType<typeof rng>;
/** what stood there before: nobody throws anything away up here */
const JUNK: Record<number, (b: Builder, r: R) => void> = {
  /* a trophy: most improved */
  1: (b) => {
    b.use(M.paint(), '#3a2a20');
    b.box(0, 0, 0, 0.09, 0.045, 0.07, { r: 0.004 });
    b.use(M.chrome(), '#c8a44a');
    b.lathe(0, 0.045, 0, [[0.02, 0], [0.008, 0.02], [0.008, 0.06], [0.034, 0.09], [0.044, 0.14], [0.041, 0.14], [0.03, 0.095], [0.001, 0.09]], 14); // prettier-ignore
  },
  /* a globe that has been outside */
  3: (b) => {
    b.use(M.dark(), '#2a2826');
    b.cyl(0, 0, 0, 0.055, 0.045, 0.02, 16);
    b.cyl(0, 0.02, 0, 0.006, 0.006, 0.04, 6);
    b.use(M.paint(), '#5a8a9a');
    b.sphere(0, 0.14, 0, 0.082, 0.082, 0.082, 20, 12);
    b.col('#b8a46a');
    for (const [a, e, s] of [[0.2, 0.3, 0.03], [0.7, -0.2, 0.035], [-0.5, 0.1, 0.04], [2.4, 0.4, 0.045]]) b.sphere(Math.sin(a) * Math.cos(e) * 0.056, 0.14 + Math.sin(e) * 0.056, Math.cos(a) * Math.cos(e) * 0.056, s, s, s, 9, 7); // prettier-ignore
  },
  /* valves in an egg cup */
  6: (b) => {
    for (const [x, z] of [[-0.05, 0], [0.03, 0.03], [0.02, -0.035]]) {
      b.use(M.dark(), '#241c18');
      b.cyl(x, 0, z, 0.015, 0.015, 0.018, 10);
      b.use(M.glass(), '#d8e4e0');
      b.lathe(x, 0.018, z, [[0.0145, 0], [0.0145, 0.05], [0.006, 0.062], [0.001, 0.068]], 10);
      b.use(M.steel(), '#8a8880');
      b.cyl(x, 0.02, z, 0.008, 0.008, 0.032, 8);
    }
  },
  /* an alarm clock that stopped when it liked */
  9: (b) => {
    b.use(M.chrome(), '#a8b0a8');
    b.push().t(0, 0.075, 0).rx(PI / 2);
    b.cyl(0, -0.025, 0, 0.06, 0.06, 0.05, 22);
    b.use(M.paint(), '#efe8d4');
    b.cyl(0, 0.0255, 0, 0.052, 0.052, 0.001, 20);
    b.pop();
    b.use(M.chrome(), '#a8b0a8');
    for (const s of [1, -1]) {
      b.sphere(s * 0.033, 0.138, 0, 0.022, 0.018, 0.022, 10, 7);
      b.bar(s * 0.03, 0.02, 0.01, s * 0.045, 0, 0.015, 0.005, 5);
    }
    b.use(M.dark(), '#1c1a18');
    for (const [a, l] of [[-1.676, 0.026], [-1.257, 0.04]]) b.bar(0, 0.075, 0.0275, -Math.sin(a) * l, 0.075 + Math.cos(a) * l, 0.0275, 0.0022, 4);
  },
  /* a bird's nest with a marble in it */
  13: (b, r) => {
    b.use(M.wood(), '#8a6a44');
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        R = r.r(0.045, 0.07);
      b.bar(Math.sin(a) * R, r.r(0.004, 0.04), Math.cos(a) * R, Math.sin(a + 1.1) * R, r.r(0.004, 0.045), Math.cos(a + 1.1) * R, 0.0025, 4);
    }
    b.use(M.glass(), '#5a9aa0');
    b.sphere(0.01, 0.02, 0, 0.012, 0.012, 0.012, 10, 7);
  },
  /* a ship in a bottle, minus the ship */
  16: (b) => {
    b.use(M.wood(), '#6a4a2e');
    b.box(-0.05, 0, 0, 0.014, 0.03, 0.09);
    b.box(0.05, 0, 0, 0.014, 0.03, 0.09);
    b.push().t(-0.11, 0.063, 0).rz(-PI / 2);
    b.use(M.glass(), '#c8dcd0');
    b.lathe(0, 0, 0, [[0.001, 0], [0.042, 0.004], [0.042, 0.13], [0.018, 0.17], [0.014, 0.215]], 14);
    b.pop();
  },
  /* film cans */
  20: (b) => {
    for (let i = 0; i < 3; i++) {
      b.use(M.steel(), ['#a8a49a', '#b8b0a0', '#98948a'][i]);
      b.cyl(0.004 * i, i * 0.026, 0, 0.085, 0.085, 0.024, 22);
    }
  },
  /* a truck made of a sardine tin */
  23: (b) => {
    b.use(M.steel(), '#b8a878');
    b.box(0, 0.025, 0, 0.15, 0.03, 0.07, { r: 0.006 });
    b.use(M.paint(), '#2f5a4a');
    b.box(0.05, 0.055, 0, 0.045, 0.045, 0.06, { r: 0.004 });
    b.use(M.wood(), '#c8a46c');
    for (const x of [-0.05, 0.05]) for (const s of [1, -1]) {
      b.push().t(x, 0.018, s * 0.04).rx(PI / 2);
      b.cyl(0, -0.005, 0, 0.018, 0.018, 0.01, 12);
      b.pop();
    }
    b.use(M.dark(), '#2a2826');
    b.bar(-0.03, 0.05, 0, -0.085, 0.12, 0, 0.003, 5);
  },
  /* a stack of tins with nothing in them on purpose */
  27: (b) => {
    for (const [x, y, c] of [[-0.05, 0, '#3f6a5a'], [0.05, 0, '#c89a3c'], [0, 0.085, '#a83a2c']] as [number, number, string][]) {
      b.use(M.paint(), c);
      b.cyl(x, y, 0, 0.044, 0.044, 0.08, 16);
      b.use(M.chrome(), '#b8b4a8');
      b.cyl(x, y + 0.08, 0, 0.045, 0.045, 0.004, 16);
    }
  },
  /* a brick. It has a label: BRICK */
  31: (b) => {
    b.use(mat('brick', { rough: 1, bump: 0.3 }), '#a86a50');
    b.box(0, 0, 0, 0.2, 0.06, 0.095, { r: 0.004 });
  },
  34: (b, r) => {
    for (let i = 0; i < 6; i++) {
      b.use(M.paint(), ['#7a2f2a', '#2f4a5a', '#c9a24a', '#3f5a40', '#d8c49a', '#5a3f5a'][i]);
      const t = r.r(0.018, 0.034);
      b.box(-0.09 + i * 0.034, 0, 0, t, r.r(0.17, 0.22), 0.12);
    }
  },
}; // prettier-ignore
export interface Shelf {
  /** fill the places from what has been found. Without a list: from the season itself. Call it again whenever something new comes */
  putFinds(ids?: string[]): void;
  /** where the thing with this id stands (or would stand), in the level, or null when it has no place here */
  at(id: string): THREE.Vector3 | null;
  /** how many of each kind are up there now */
  n: Record<Find['kind'], number>;
  /** the thirty-six places, the tape rack, the line of cards, the sill, the map, the beam with the notes: where to stand and look */
  p: Record<'keeps' | 'tapes' | 'cards' | 'loon' | 'lamps' | 'notes', THREE.Vector3>;
}
export function shelf(w: World, v: LoftV): Shelf {
  const b = w.b;
  // ---------- the boards
  for (const s of [1, -1]) {
    const cx = s * (0.84 + 2.5 * STEP);
    b.use(M.wood(), '#a8845a');
    for (const y of ROWS) b.box(cx, F + y - 0.011, Z - 0.105, 6 * STEP + 0.05, 0.022, 0.19, { r: 0.004 });
    b.col('#8a6a46');
    for (const e of [-1, 0, 1]) for (const y of ROWS) b.box(cx + e * (3 * STEP - 0.06), F + y - 0.12, Z - 0.05, 0.028, 0.11, 0.1);
  }
  /* the rack: Mom's, from the bathroom. Seven by four */
  const rk = { x: 4.24, y: F + 0.418, z: 2.98 };
  b.push()
    .t(rk.x, rk.y, rk.z)
    .ry(-PI / 2);
  b.use(M.wood(), '#b08a5a');
  b.box(0, 0, -0.045, 0.52, 0.2, 0.01);
  for (const x of [-0.255, -0.125, 0, 0.125, 0.255]) b.box(x, 0, 0, 0.01, 0.2, 0.09);
  for (const y of [0, 0.19]) b.box(0, y, 0, 0.52, 0.01, 0.09);
  b.pop();
  /* the line: butcher's string from rafter to rafter */
  const ln = (k: number) => V(2.86, F + 1.83 - 0.07 * Math.sin(k * PI), -0.533 + k * 2.9);
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#d8c8a0');
  b.tube(
    Array.from({ length: 13 }, (_, i) => ln(i / 12).toArray()),
    0.0025,
    4,
    false,
  );
  let g: THREE.Group | null = null,
    tex: THREE.Texture | null = null;
  const where = new Map<string, THREE.Vector3>(),
    loonP = V(ROUND.x + 0.24, F + ROUND.y - ROUND.r - 0.065, Z - 0.13),
    o: Shelf = {
      n: { tape: 0, card: 0, keep: 0, loon: 0, lamp: 0, note: 0 },
      p: {
        keeps: V(-1.4, F + 1.4, Z - 0.1),
        tapes: V(rk.x, rk.y + 0.1, rk.z),
        cards: ln(0.5),
        loon: loonP,
        lamps: V(2.5, F + 1.8, -2.72),
        notes: V(2.5, F + 1.6, -1.6),
      },
      at: (id) => where.get(id) ?? null,
      putFinds(ids = season.found) {
        g?.traverse((m: any) => m.geometry?.dispose());
        g?.removeFromParent();
        tex?.dispose();
        tex = null;
        where.clear();
        const got = new Set(ids),
          r = rng(36),
          q = new Builder(),
          keeps = ofKind('keep').filter((f) => got.has(f.id)),
          all = ofKind('keep'),
          tapes = ofKind('tape').filter((f) => got.has(f.id)),
          cards = ofKind('card').filter((f) => got.has(f.id)),
          notes = ofKind('note').filter((f) => got.has(f.id)),
          loons = ofKind('loon').filter((f) => got.has(f.id)),
          lamps = ofKind('lamp').filter((f) => got.has(f.id));
        o.n = { tape: tapes.length, card: cards.length, keep: keeps.length, loon: loons.length, lamp: lamps.length, note: notes.length };
        /* the drawn things share one sheet: 6 cards a row, then 4 tape spines a row, then notes */
        const CW = 128,
          CH = 176,
          rows = Math.ceil(Math.min(24, cards.length) / 8),
          sp = Math.ceil(tapes.length / 4),
          nr = Math.ceil(Math.min(12, notes.length) / 6),
          H = Math.max(64, rows * CH + sp * 34 + nr * 210);
        const [cv, c] = canvas(1024, H),
          art = (f: Find, x: number, y: number, W: number, h: number) => {
            const p = picture(f);
            c.fillStyle = '#efe6cf';
            c.fillRect(x, y, W, h);
            if (!p) return;
            const k = Math.min(W / p.width, h / p.height);
            c.drawImage(p, x + (W - p.width * k) / 2, y + (h - p.height * k) / 2, p.width * k, p.height * k);
          },
          uv = (x: number, y: number, W: number, h: number): [number, number, number, number] => [
            x / 1024,
            1 - (y + h) / H,
            (x + W) / 1024,
            1 - y / H,
          ];
        const flat = cards.length + tapes.length + notes.length > 0;
        if (flat) tex = canvasTex(cv);
        const paper = flat ? mat(null, { map: tex!, rough: 0.7, key: 'finds' + w.name + (tex as any).id }) : null;
        // ---- belongings: each where its year belongs, with the year under it
        const used = new Set<number>();
        for (const f of keeps) {
          const i = Math.min(35, all.indexOf(f)),
            p = place(i);
          used.add(i);
          where.set(f.id, p);
          if (f.model) {
            /* measured first, so that something big still fits */
            const m = new Builder();
            f.model(m);
            const box = new THREE.Box3().setFromBufferAttribute(m.merged().getAttribute('position') as THREE.BufferAttribute),
              s = box.getSize(V()),
              mid = box.getCenter(V()),
              k = Math.min(1, 0.25 / Math.max(s.x, 0.001), 0.29 / Math.max(s.y, 0.001), 0.17 / Math.max(s.z, 0.001));
            q.push()
              .t(p.x, p.y, p.z)
              .ry(PI + r.r(-0.22, 0.22))
              .s(k)
              .t(-mid.x, -box.min.y, -mid.z);
            f.model(q);
            q.pop();
          }
          q.push()
            .t(p.x, p.y - 0.011, Z - 0.2005)
            .ry(PI);
          stick(q, 'yr' + i, 0, 0, 0, 0.062);
          q.pop();
        }
        for (const k in JUNK) {
          if (used.has(+k)) continue;
          const p = place(+k);
          q.push()
            .t(p.x, p.y, p.z)
            .ry(PI + r.r(-0.3, 0.3));
          JUNK[k](q, r);
          q.pop();
        }
        // ---- tapes: spine out
        tapes.forEach((f, i) => {
          const cx = -0.19 + (i % 4) * 0.1275,
            y = 0.012 + Math.floor(i / 4) * 0.0225,
            X = (i % 4) * 256,
            Y = rows * CH + Math.floor(i / 4) * 34;
          c.fillStyle = ['#e8dfc8', '#d9cbb0', '#c8d4d0', '#e4c8b4'][i % 4];
          c.fillRect(X, Y, 256, 34);
          c.fillStyle = '#22314e';
          fit(c, f.name, X + 128, Y + 18, 236, 22, FONT.mk, 400);
          q.push()
            .t(rk.x, rk.y, rk.z)
            .ry(-PI / 2);
          q.use(M.dark(), '#23201d');
          q.box(cx, y, 0, 0.109, 0.0165, 0.066);
          q.use(paper!);
          q.pic(cx, y + 0.0083, 0.0335, 0.107, 0.0145, ...uv(X + 1, Y + 1, 254, 32));
          q.pop();
          where.set(f.id, V(rk.x, rk.y + y, rk.z - cx));
        });
        // ---- cards on the line, each with a peg
        cards.slice(0, 24).forEach((f, i) => {
          const k = (i + 0.7) / 24.4,
            p = ln(k),
            X = (i % 8) * CW,
            Y = Math.floor(i / 8) * CH;
          art(f, X, Y, CW, CH);
          q.push()
            .t(p.x, p.y, p.z)
            .ry(-PI / 2 + r.r(-0.16, 0.16))
            .rz(r.r(-0.05, 0.05));
          q.use(paper!);
          q.pic(0, -0.062, 0.002, 0.082, 0.113, ...uv(X, Y, CW, CH));
          q.use(M.card(), '#d8ccb0');
          q.push().ry(PI);
          q.quad([-0.041, -0.1185, 0], [0.041, -0.1185, 0], [0.041, -0.0055, 0], [-0.041, -0.0055, 0]);
          q.pop();
          q.use(M.wood(), '#d8bc88');
          q.box(0, -0.024, 0.004, 0.011, 0.05, 0.012);
          q.pop();
          where.set(f.id, V(p.x, p.y - 0.06, p.z));
        });
        // ---- a loon on the sill, and how often he has been somebody else's problem
        if (loons.length) {
          const f = loons[0];
          q.push().t(loonP.x, loonP.y, loonP.z).ry(-0.5);
          if (f.model) {
            const m = new Builder();
            f.model(m);
            const box = new THREE.Box3().setFromBufferAttribute(m.merged().getAttribute('position') as THREE.BufferAttribute),
              s = box.getSize(V()),
              k = Math.min(1, 0.3 / Math.max(s.x, s.z, 0.001), 0.3 / Math.max(s.y, 0.001));
            q.s(k).t(0, -box.min.y, 0);
            f.model(q);
          }
          q.pop();
          q.use(M.paint(), '#a83226');
          for (let i = 0; i < loons.length; i++) q.box(ROUND.x - 0.42 + i * 0.022, F + ROUND.y - ROUND.r - 0.096, Z - 0.2512, 0.004, 0.026, 0.001);
          for (const l of loons) where.set(l.id, loonP);
        }
        // ---- lamps without moths: a red pin each, and one thread
        if (lamps.length) {
          const at = LAMPS.slice(0, lamps.length).map(([x, z]) => {
            const [a, e] = onMap(x, z);
            return [(a - 0.5) * 0.98, (0.5 - e) * 0.68];
          });
          onSlope(q, 1, 2.72, -2.72, () => {
            q.use(M.paint(), '#c8321e');
            for (const [x, y] of at) {
              q.sphere(x, y, 0.012, 0.0085, 0.0085, 0.0085, 8, 6);
              q.bar(x, y, 0, x, y, 0.012, 0.0014, 4);
            }
            for (let i = 1; i < at.length; i++) q.bar(at[i - 1][0], at[i - 1][1], 0.007, at[i][0], at[i][1], 0.007, 0.0012, 4);
          });
          lamps.forEach((l) => where.set(l.id, o.p.lamps));
        }
        // ---- notes, pinned under the dogs
        notes.slice(0, 12).forEach((f, i) => {
          const X = (i % 6) * 168,
            Y = rows * CH + sp * 34 + Math.floor(i / 6) * 210;
          art(f, X, Y, 160, 206);
          onSlope(q, 1, 2.5 + Math.floor(i / 6) * 0.24, -1.18 + (i % 6) * -0.17, () => {
            q.use(paper!);
            q.pic(0, 0, 0.004 + i * 0.0006, 0.15, 0.193, ...uv(X, Y, 160, 206));
          });
          where.set(f.id, o.p.notes);
        });
        if (tex) tex.needsUpdate = true;
        g = q.build(w.scene);
      },
    };
  w.disposables.push({ dispose: () => tex?.dispose() });
  o.putFinds(v === 'mon' && !season.found.length ? [] : season.found);
  void FINDS;
  void C;
  void halo;
  return o;
}

// The hands-on games of the drive-in, the picture house, the museum and Dez's table: ?try=aerial, ?try=speakerpost, ...
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { World } from '../core/world';
import { C, noise2, smooth } from '../core/util';
import { mat } from '../gfx/materials';
import { lake } from '../gfx/sky';
import { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import { emptyRoom } from '../levels/empty';
import { still } from '../levels/oldtown';
import { folk, plaid, plain } from '../actors/cast';
import * as N from '../kit/int';
import { ui } from '../ui/ui';
import { Aerial } from '../play/mini/aerial';
import { Arc, ArcLamp } from '../play/mini/arclamp';
import { whisperers, type Post } from '../play/mini/speaker';
import { Slides } from '../play/mini/slides';
import { Labels } from '../play/mini/labels';
import { HoldStill, type HoldStillOut } from '../play/mini/holdstill';
/** a room, somebody in it, and a note with what the game gave back */
async function bare(s: Dir, who: string) {
  await s.level(() => emptyRoom('museum', 'day'));
  s.play(s.actor(who, 'start'));
  await s.fadeIn(0.3);
}
/** run a game, and let the scripts that take pictures get at it */
const run = <T>(s: Dir, m: { run(): Promise<T>; auto(): void; stop(): void }) => (((window as any).__mini = m), s.mini(m));
async function told(s: Dir, r: unknown) {
  ui.note('Done', JSON.stringify(r));
  await s.wait(2.5);
  ui.noteOff();
}
async function aerial(s: Dir) {
  await bare(s, 'dez');
  const rules: Record<number, string> = {
    10: 'One. It counts us.',
    20: 'Two. Warm lights lie.',
    30: 'Three. It hates bells.',
    40: "Four. Don't sit down.",
  };
  const r = await run(s, new Aerial({ onTurn: (n) => rules[n] && s.bark('wren', rules[n]) }));
  await told(s, r);
}
/** a sloping field by the lake at night, humped for cars, with nothing in it */
function field() {
  const w = new World(30);
  w.name = 'field';
  w.env = {
    sky: {
      top: '#081226',
      mid: '#16283c',
      low: '#2c4452',
      stars: 0.8,
      cloud: 0.4,
      cloudCol: '#101a28',
      cloudLit: '#2c4054',
      moon: [-0.35, 0.3, 0.88],
      moonI: 1,
    },
    fog: { c: '#1a2c3a', sun: '#3a5466', d: 0.012, k: 0.05, y: 0, max: 0.94 },
    sun: { c: '#9cc0ea', i: 1.7, dir: [-0.35, 0.45, 0.84] },
    hemi: { s: '#4a6a94', g: '#26302c', i: 1.25 },
    env: 0.8,
    wind: 0.8,
    rim: '#2c4668',
    amb: 'shorenight',
    post: { exposure: 1.25, bloom: 0.62, shadow: '#6c7c90', high: '#8a8274', vig: 0.55 },
  };
  w.phys.height = (x, z) =>
    2.1 -
    0.055 * z +
    0.16 * Math.sin((z / 5.4) * Math.PI * 2 + 1) * smooth(24, 18, Math.abs(z - 8)) -
    1.4 * smooth(23, 32, z) +
    0.12 * noise2(x * 0.2, z * 0.2);
  w.phys.bounds = [-17, -17, 17, 20.5];
  w.surf = () => 'leaves';
  const c = C('#fff');
  X.terrain(
    w,
    [-60, -40, 60, 44],
    2,
    (x, z) => (noise2(x * 0.09 + 3, z * 0.09) > 0.62 ? mat('dirt') : mat('grass')),
    (x, z) => c.setRGB(0.95, 0.86, 0.66).multiplyScalar(0.8 + 0.4 * noise2(x * 0.3, z * 0.3)),
  );
  const f = new Flora(w);
  f.grass([-20, -20, 20, 24], 3600, () => false, ['#8c7c4c', '#a08a54', '#7a6c44'], 0.4);
  f.grass([-20, 18, 20, 25], 500, () => false, ['#a8986a', '#8c8258'], 0.8, 'weed');
  for (let i = 0; i < 16; i++) f.pine((i % 2 ? 1 : -1) * (21 + ((i * 7) % 13)), -18 + i * 2.6, { h: 9 + ((i * 5) % 6), seed: i });
  f.done();
  X.picket(w, [
    [-18, 21.6],
    [18, 21.6],
  ]);
  const lk = lake(400, 300, { deep: '#050c14', sky: '#101e2e', low: '#1e2e3a', glit: '#a8c8f0', chop: 0.8 }) as any;
  lk.position.set(0, -0.6, 180);
  w.scene.add(lk);
  w.mark('start', -3, -13.5, 0);
  w.b.build(w.scene);
  return w;
}
/** six rows of posts, letters from the back to the front, and the last one alone at the fence */
export const FIELD: Post[] = [];
for (let r = 0; r < 6; r++)
  for (let i = 0; i < 7; i++) {
    const x = -13.5 + i * 4.5 + (r % 2) * 0.6;
    if (!(r === 2 && i === 5) && !(r === 4 && i === 0)) FIELD.push({ p: [x, -8.5 + r * 5.2], yaw: Math.PI, row: 'FEDCBA'[r], n: i + 1 });
  }
FIELD.push({ p: [3.4, 20.2], yaw: Math.PI, row: 'A', n: 9 });
async function speakerpost(s: Dir) {
  await s.level(() => field());
  s.play(s.actor('ray', 'start'));
  s.torch();
  await s.fadeIn(0.3);
  const q = whisperers(s, FIELD, [4, 28, FIELD.length - 1], {
    build: true,
    goal: 'Find the one that counts',
    onFind: async (k) => {
      const t = ['Toby?', "He counts when he's scared.", "Keep counting, bud. I'm coming."][k];
      await s.say('ray', t, { whisper: k < 2 });
    },
  });
  (window as any).__mini = q;
  await told(s, await q.done);
}
async function arclamp(s: Dir) {
  await bare(s, 'june');
  const r = await run(s, new ArcLamp({ onMoth: (n) => n === 1 && s.bark('june', "Oh. You're real.") }));
  await told(s, r);
}
/** the end of it: the tall one looks up the beam */
async function arcout(s: Dir) {
  await bare(s, 'june');
  await told(s, await run(s, new ArcLamp({ mode: 'out', usher: true })));
}
/** the box of slides, and an audience that obeys */
async function slides(s: Dir) {
  await bare(s, 'june');
  const lines: Record<string, string> = { hats: 'They *did* it.', intermission: "Five minutes. That's all I need." };
  const r = await run(s, new Slides({ need: 'hats', start: 'quiet', onShow: (id, ok) => (ok && lines[id] ? s.say('june', lines[id]) : undefined) }));
  await told(s, r);
}
/** nobody is there, the lamp burns down, and one glass is still empty */
async function slidelast(s: Dir) {
  await bare(s, 'june');
  const arc = new Arc(1.1).warm();
  await told(s, await run(s, new Slides({ need: 'blank', start: 'thanks', house: 'full', boy: true, arc })));
}
/** the seats of the Vista get up */
async function slideseats(s: Dir) {
  await bare(s, 'june');
  await told(s, await run(s, new Slides({ need: ['intermission', 'fire'], start: 'seats', house: 'seats' })));
}
/** four cards under the wrong things, and a mitten at the back */
async function labels(s: Dir) {
  await bare(s, 'wren');
  const say: Record<string, string> = {
    pot: "That isn't a lunch pail. Oh, that is *not* a lunch pail.",
    churn: 'Mam had one. My arm went before the butter came.',
    washer: 'It ate a sleeve once.',
    pail: "Da's had a dent just there.",
  };
  await told(s, await run(s, new Labels({ onRight: (id) => say[id] && s.bark('wren', say[id]) })));
}
/** another case, and she has the other mitten in her pocket */
async function labels2(s: Dir) {
  await bare(s, 'wren');
  await told(s, await run(s, new Labels({ things: ['warmer', 'tureen', 'banjo', 'spittoon'], plate: 'CASE 5. SUNDAYS', mitten: 'pair' })));
}
/** the rest of the attic */
async function labels3(s: Dir) {
  await bare(s, 'wren');
  await told(s, await run(s, new Labels({ things: ['snowshoe', 'curler', 'beater', 'tongs'], plate: 'CASE 1. WINTER', mitten: false })));
  await told(s, await run(s, new Labels({ things: ['trap', 'funnel', 'jack', 'trumpet'], plate: 'CASE 8. VARIOUS', mitten: false })));
}
/** a corner of a town hall with a schoolroom behind glass: three pupils of plaster, and room for one more */
function glassroom() {
  const w = new World(0),
    H = 3,
    wall = mat('plaster'),
    b = w.b;
  w.name = 'glassroom';
  w.env = {
    interior: true,
    bg: '#0a0c0e',
    fog: { c: '#2a221a', d: 0.012, max: 0.6 },
    hemi: { s: '#d8d2c0', g: '#6a5238', i: 0.75 },
    env: 0.45,
    amb: 'house',
    surface: 'wood',
    post: { exposure: 1.05 },
  };
  w.phys.height = () => -2;
  w.phys.bounds = [-5.2, -4.2, 5.2, 4.2];
  N.floor(w, -5, -4, 5, 4, 0, mat('parquet'), '#a8805a');
  N.wall(w, -5, -4, 5, -4, H, { in_: wall, ic: '#8f9a7c' });
  N.wall(w, 5, -4, 5, 4, H, { in_: wall, ic: '#c9b48c' });
  N.wall(w, 5, 4, -5, 4, H, { in_: wall, ic: '#c9b48c' });
  N.wall(w, -5, 4, -5, -4, H, {
    in_: wall,
    ic: '#c9b48c',
    ops: [2.2, 5.4].map((u) => ({ k: 'win' as const, u, w: 1.3, y0: 0.9, y1: 2.5, sky: '#ffc878', lit: 2.2 })),
  });
  /* the case: a step, four posts, a rail, glass from end to end */
  const oak = mat('wood');
  b.use(oak, '#7a5030');
  b.box(0, 0, -2.75, 5.2, 0.1, 2.5);
  b.solid(0, 0, -2.75, 5.2, 0.1, 2.5);
  for (const x of [-2.6, -0.87, 0.87, 2.6]) b.box(x, 0.1, -1.52, 0.07, 2.35, 0.07);
  b.box(0, 2.42, -1.52, 5.3, 0.09, 0.1);
  b.box(0, 0.1, -1.52, 5.2, 0.1, 0.07);
  for (const x of [-2.6, 2.6]) {
    b.box(x, 2.42, -2.76, 0.08, 0.08, 2.5);
    b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.1, env: 2.6, key: 'caseglass' }), '#bcd0d0');
    b.box(x, 0.2, -2.76, 0.012, 2.22, 2.4);
    b.use(oak, '#7a5030');
  }
  b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.09, env: 2.6, key: 'caseglass2' }), '#cfe0de');
  b.box(0, 0.2, -1.52, 5.1, 2.22, 0.012);
  w.phys.box(0, -1.52, 5.2, 0.06, 0, 2.4, 0, { nocam: true } as any);
  /* the board, two rows of desks, a stove that is not lit */
  b.use(mat(null, { rough: 0.9 }), '#22302a');
  b.box(0.3, 1.25, -3.89, 2.6, 1.1, 0.03);
  b.use(oak, '#8a6038');
  for (const y of [1.2, 2.35]) b.box(0.3, y, -3.87, 2.74, 0.06, 0.06);
  const desk = (x: number, z: number) => {
    b.use(oak, '#a8743e');
    b.box(x, 0.68, z + 0.42, 0.62, 0.035, 0.42);
    b.box(x, 0.52, z + 0.42, 0.56, 0.16, 0.36);
    b.box(x, 0.48, z, 0.46, 0.04, 0.36);
    b.box(x, 0.72, z - 0.17, 0.46, 0.22, 0.03);
    b.use(mat(null, { rough: 0.5, metal: 0.5 }), '#2c2824');
    for (const d of [-0.24, 0.24]) {
      b.box(x + d, 0.1, z + 0.42, 0.03, 0.42, 0.3);
      b.box(x + d * 0.8, 0.1, z, 0.03, 0.4, 0.24);
    }
    N.paper(b, x - 0.05, 0.716, z + 0.4, 0.1, 0.2, 0.26);
  };
  desk(-1.25, -2.65);
  desk(1.5, -2.95);
  /* the label, on a stand, where a grown-up can read it */
  b.use(oak, '#6b4322');
  b.box(0.0, 0, -0.98, 0.06, 0.86, 0.06);
  b.push().t(0, 0.88, -0.98).rx(0.62);
  b.box(0, 0, 0, 0.5, 0.02, 0.34);
  b.use(mat(null, { rough: 0.9 }), '#efe6cc');
  b.box(0, 0.021, 0, 0.44, 0.004, 0.28);
  b.pop();
  /* what else a History Room has */
  N.shelf(w, [4.7, 0, -1, -Math.PI / 2], 1.4, 1.9);
  N.chair(w, [4.4, 0, 1.6, -Math.PI / 2]);
  w.light(-3.4, 2, 0.9, '#ffb866', 26, 8);
  w.light(-1.2, 2.3, -2.3, '#ffd9a0', 9, 4.5);
  w.light(2.6, 2.4, 0.8, '#a8c4d8', 7, 7);
  /* the ceiling last: marks and dolls are put on the highest thing below them */
  w.mark('girl', 0.05, -2.2, 0);
  w.mark('glass', 0, -0.42, Math.PI);
  w.mark('door', 4.3, 3.2, -2.4);
  w.mark('desk', 3.6, 0.4, -2);
  const child = (seed: number, h: number, s: string, c: string) => ({
    ...folk(seed, 50),
    hair: { s, c },
    age: 10,
    h,
    skin: '#dccfbc',
    blush: '#d09a88',
    lips: '#b87a70',
    glasses: undefined,
    beard: undefined,
    stache: undefined,
    hat: undefined,
  });
  still(w, -1.25, -2.6, 0, 3, 50, child(11, 1.36, 'mop', '#8a7458'), (a) => ((a.an.mode = 'sit'), a.expr('neutral')));
  still(w, 1.5, -2.9, 0, 4, 50, child(24, 1.32, 'bob', '#5a4636'), (a) => ((a.an.mode = 'sit'), a.expr('neutral')));
  still(w, -2.0, -3.4, 0.9, 5, 50, child(37, 1.4, 'short', '#4a3a2e'), (a) => ((a.an.mode = 'loco'), a.do('hips'), a.expr('neutral')));
  N.ceil(w, -5, -4, 5, 4, H, wall, '#cfc4ac');
  w.b.build(w.scene);
  const board = document.createElement('canvas');
  board.width = 900;
  board.height = 380;
  const g = board.getContext('2d')!;
  g.fillStyle = 'rgba(238,236,220,.82)';
  g.font = "56px 'Permanent Marker'";
  ['7 x 8 = 56', 'Ore. Pine. Fish. School.', 'No bell before 3.'].forEach((t, i) => g.fillText(t, 40, 100 + i * 105));
  const map = new THREE.CanvasTexture(board);
  map.colorSpace = THREE.SRGBColorSpace;
  const chalk = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.01),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1, depthWrite: false }),
  );
  chalk.position.set(0.3, 1.8, -3.87);
  w.scene.add(chalk);
  return w;
}
async function hold(s: Dir, o: { bell?: boolean; keeper?: boolean; hard?: number } = {}) {
  await s.level(glassroom);
  const wren = s.play(s.actor('wren', 'girl')),
    vale = s.actor('vale', 'door'),
    keeper =
      o.keeper === false
        ? undefined
        : s.actor('kivela', 'desk', -2, {
            ...folk(77, 86),
            name: 'Mrs. Kivela',
            age: 79,
            h: 1.48,
            fem: 0.75,
            skin: '#ecc8b2',
            hair: { s: 'bun', c: '#eceae4', c2: '#d8d5cc' },
            hat: undefined,
            scarf: undefined,
            glasses: { c: '#8a5a3a', round: false },
            top: { p: plaid('#33405a', '#d8a8a0', '#2a344c'), fit: 0.35, collar: 'crew', collarC: '#e8e0cc', hem: -0.05 },
            jacket: { p: plain('#6e5a3c', 0.3), sp: plain('#6e5a3c', 0.3), fit: 1.25, open: 0.44, collar: 'none', hem: -0.22 },
            skirt: { p: plaid('#33405a', '#d8a8a0', '#2a344c'), len: 0.27, flare: 0.05 },
          });
  await s.fadeIn(0.3);
  const r = await run<HoldStillOut>(
    s,
    new HoldStill(s, {
      who: wren,
      reader: vale,
      at: 'glass',
      from: 'door',
      keeper,
      keeperName: 'Mrs. Kivela',
      others: [
        [-2, 1.3, -3.4],
        [-1.25, 1.1, -2.6],
        [1.5, 1.1, -2.9],
      ],
      glass: 0.6,
      bell: o.bell,
      hard: o.hard,
    }),
  );
  await told(s, r);
}
/** the glass schoolroom: a bell, a breath, a moth */
const holdstill = (s: Dir) => hold(s);
/** the same with nobody to explain it away, and nothing in her hand */
const holdstill2 = (s: Dir) => hold(s, { bell: false, keeper: false, hard: 1.3 });
export const tries = { aerial, speakerpost, arclamp, arcout, slides, slidelast, slideseats, labels, labels2, labels3, holdstill, holdstill2 };

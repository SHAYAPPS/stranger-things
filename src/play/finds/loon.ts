// Duane, a plastic lawn loon from the house next door to the Makis. Once in every episode he is somewhere he cannot have got to by himself, looking as if
// nothing had happened. Nobody ever finds out how. Whoever sees him says one thing about it, and he stays where he is; whenever the scene is in town, he is
// back on his lawn.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { World } from '../../core/world';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { loon } from '../../kit/landmarks';
import { PI, rng, TAU, V } from '../../core/util';
import { has } from '../state';
import { define, gain, LIE_IN, ofKind, type Find } from './finds';
import { everywhere, hidden } from './hide';
import { label, later, print, scrawl, sheet, type G } from './make';

// ---------------------------------------------------------------- what he brings back
type Part = (b: Builder) => void;
const cloth = () => mat('fabric', { rough: 1, side: THREE.DoubleSide, key: 'du cloth' }),
  shiny = () => mat(null, { rough: 0.35, env: 1.2, key: 'du shiny' });
/** white, for third place. Nobody has ever found out in what */
const ribbon: Part = (b) => {
  b.push().t(0.052, 0.2, 0.172).ry(0.42).rx(-0.16);
  b.use(cloth(), '#ece6d2');
  for (const [x, a] of [
    [-0.012, 0.2],
    [0.012, -0.16],
  ])
    b.push().t(x, -0.02, 0.001).rz(a).box(0, -0.085, 0, 0.019, 0.085, 0.0016).pop();
  /* pleats */
  b.surf(
    64,
    1,
    (u, v) => {
      const a = u * TAU,
        r = 0.019 + 0.019 * v;
      return [Math.sin(a) * r, Math.cos(a) * r, 0.004 + (Math.round(u * 64) % 2 ? 0.0035 : 0) * v];
    },
    { flip: true },
  );
  b.use(
    label('du third', 160, 160, (g, w, h) => {
      g.fillStyle = '#f4efdf';
      g.beginPath();
      g.arc(w / 2, h / 2, w / 2 - 2, 0, TAU);
      g.fill();
      g.strokeStyle = '#a8322a';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(w / 2, h / 2, w / 2 - 14, 0, TAU);
      g.stroke();
      print(g, '3RD', w / 2, h / 2 + 18, 54, '#a8322a', 'center', 800);
    }),
  ).pic(0, 0, 0.009, 0.047, 0.047);
  b.pop();
};
/** on a string round his neck, for a car that has not been there since spring */
const key: Part = (b) => {
  b.use(cloth(), '#c8402c');
  b.tube(
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * TAU;
      return [Math.sin(a) * 0.063, 0.262 - 0.055 * Math.max(0, Math.cos(a)) ** 2, 0.178 + Math.cos(a) * (0.062 + 0.012 * Math.max(0, Math.cos(a)))];
    }),
    0.0026,
    5,
    false,
  );
  b.use(mat(null, { rough: 0.3, metal: 0.9, env: 1.2, key: 'du brass' }), '#c8a048');
  b.push().t(0, 0.196, 0.256).rx(-0.22);
  b.tube(
    Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.011, Math.cos((i / 12) * TAU) * 0.011, 0]),
    0.003,
    5,
    false,
  );
  b.box(0, -0.05, 0, 0.006, 0.04, 0.003).box(0.006, -0.05, 0, 0.01, 0.006, 0.003).box(0.005, -0.038, 0, 0.007, 0.005, 0.003);
  b.pop();
};
const felt: Part = (b) => {
  b.push().t(0, 0.424, 0.205).rx(-0.1).rz(0.12);
  b.use(cloth(), '#6a4c34');
  b.lathe(0, 0, 0, [[0.001, 0.004], [0.09, 0], [0.108, 0.006], [0.106, 0.009], [0.062, 0.008], [0.058, 0.05], [0.05, 0.068], [0.026, 0.066], [0.001, 0.06]], 20); // prettier-ignore
  b.use(cloth(), '#2a1e18').lathe(0, 0, 0, [[0.0625, 0.009], [0.0608, 0.026]], 20); // prettier-ignore
  b.pop();
};
/** too big for him. It is too big for everybody */
const helmet: Part = (b) => {
  b.push().t(0, 0.402, 0.208).rx(-0.2);
  b.use(shiny(), '#e8b820');
  b.lathe(0, 0, 0, [[0.112, 0], [0.116, 0.004], [0.094, 0.014], [0.086, 0.044], [0.066, 0.07], [0.034, 0.085], [0.001, 0.088]], 22); // prettier-ignore
  b.lathe(0, 0, 0, [[0.001, 0.082], [0.082, 0.04], [0.09, 0.012], [0.112, -0.001]], 22); // prettier-ignore
  b.box(0, 0.02, 0, 0.012, 0.072, 0.16, { r: 0.005 });
  b.box(0, -0.003, 0.11, 0.1, 0.006, 0.05, { r: 0.003 });
  b.use(
    label('du tape', 220, 60, (g, w, h) => {
      g.fillStyle = '#ece4cc';
      g.fillRect(3, 4, w - 6, h - 8);
      scrawl(g, 'VISITOR', w / 2, 42, 34, { col: '#22201c', align: 'center', seed: 6, wild: 0.2, max: w - 30 });
    }),
  );
  b.push().t(0, 0.034, 0.0925).rx(-0.28).pic(0, 0, 0, 0.074, 0.02).pop();
  b.pop();
};
/** up to the chin. `w` and `d`: a corner of it, or the whole of June's */
const quilt =
  (w: number, d: number, up = 0): Part =>
  (b) => {
    const f = (u: number, v: number, dy: number): [number, number, number] => {
      const x = (u - 0.5) * w,
        z = 0.168 - v * d,
        k = Math.exp(-((x / 0.165) ** 2)) * (v * d < 0.46 ? 1 : Math.exp(-(((v * d - 0.46) / 0.12) ** 2))),
        e = Math.abs(u - 0.5) * 2;
      return [x, up + dy + 0.275 * k + 0.012 * Math.sin(u * 17 + v * 9) + 0.009 * Math.sin(v * 23 + u * 5) - (e > 0.9 ? (e - 0.9) * w * 1.1 : 0), z];
    };
    b.use(mat('curtain', { bump: 0.5, rough: 1, side: THREE.DoubleSide }), '#3f6a72').surf(30, 26, (u, v) => f(u, v, 0), {
      flip: true,
      us: 1,
      vs: 1.4,
    });
    /* the edge is folded back, and it is another color inside */
    b.use(cloth(), '#d8c8a8').surf(
      30,
      3,
      (u, v) => {
        const p = f(u, (v * 0.075) / d, 0.007 + 0.006 * Math.sin(v * PI));
        return [p[0], p[1], p[2]];
      },
      { flip: true },
    );
  };
/** from the bottom of a lake. He has never said which */
export const weed =
  (seed = 8): Part =>
  (b) => {
    const r = rng(seed);
    b.use(cloth());
    for (let i = 0; i < 7; i++) {
      const a = -0.1 + i * 0.05 + r.r(-0.04, 0.04),
        s = i % 2 ? 1 : -1,
        n = 7;
      b.col(['#3f5a34', '#2f4a30', '#56683a'][i % 3]);
      const p: number[][] = Array.from({ length: n }, (_, j) => {
        const q = (j / (n - 1)) * r.r(1.9, 2.4) - 0.5;
        return [s * Math.sin(q) * 0.148, 0.128 + Math.cos(q) * 0.148, a - 0.1 + 0.012 * Math.sin(j * 1.7 + i)];
      });
      b.tube(p as [number, number, number][], (t) => 0.0062 * (1 - 0.6 * t), 4, false);
    }
    b.col('#3f5a34').tube(
      [
        [-0.05, 0.425, 0.2],
        [0, 0.437, 0.21],
        [0.05, 0.41, 0.2],
        [0.062, 0.34, 0.19],
        [0.058, 0.25, 0.2],
      ],
      0.0055,
      4,
      false,
    );
  };
/** four pictures, four seconds apart. He is the only one who has ever held still for it */
const four = (g: G, W: number, H: number) => {
  sheet(g, W, H, '#ece6d6', { seed: 66, age: 0.15 });
  const w = W - 26,
    h = (H - 13 * 5) / 4;
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(13, 13 + i * (h + 13));
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    /* the curtain, in folds */
    for (let x = 0; x < w; x += 2) {
      const q = 0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(x * 0.05) * 1.4);
      g.fillStyle = `rgb(${96 + q * 62},${92 + q * 58},${88 + q * 52})`;
      g.fillRect(x, 0, 2, h);
    }
    const s = h / 200,
      cx = w / 2;
    g.translate(cx, h);
    g.scale(s, s);
    /* body, neck, head: seen from the front, black, with the flash on it */
    const k = g.createLinearGradient(-70, 0, 70, 0);
    k.addColorStop(0, '#131312');
    k.addColorStop(0.42, '#4a4a46');
    k.addColorStop(0.6, '#262624');
    k.addColorStop(1, '#0e0e0d');
    g.fillStyle = '#dcd8cc';
    g.beginPath();
    g.ellipse(0, -8, 66, 46, 0, 0, TAU);
    g.fill();
    g.fillStyle = k;
    g.beginPath();
    g.moveTo(-66, -8);
    g.bezierCurveTo(-66, -62, -34, -64, -27, -78);
    g.bezierCurveTo(-24, -92, -25, -110, -26, -124);
    g.bezierCurveTo(-27, -166, 27, -166, 26, -124);
    g.bezierCurveTo(25, -110, 24, -92, 27, -78);
    g.bezierCurveTo(34, -64, 66, -62, 66, -8);
    g.bezierCurveTo(40, -36, -40, -36, -66, -8);
    g.fill();
    g.fillStyle = '#e8e4d8';
    for (let j = 0; j < 9; j++) g.fillRect(-23 + j * 5.2, -84 + 2.4 * Math.cos((j - 4) * 0.4), 2.6, 13);
    for (let j = 0; j < 7; j++)
      for (const y of [0, 1]) g.fillRect(-58 + j * 18 + (y ? 8 : 0) + (j > 2 ? 4 : 0), -32 + y * 9 - 12 * Math.cos((j - 3) * 0.42), 7, 4);
    /* a beak pointing at whoever put the quarter in */
    g.fillStyle = '#0c0c0b';
    g.beginPath();
    g.moveTo(-11, -126);
    g.quadraticCurveTo(0, -138, 11, -126);
    g.quadraticCurveTo(6, -112, 0, -106);
    g.quadraticCurveTo(-6, -112, -11, -126);
    g.fill();
    g.strokeStyle = 'rgba(230,226,214,.4)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-9, -124);
    g.lineTo(9, -124);
    g.stroke();
    for (const e of [-1, 1]) {
      if (i === 2) {
        /* the third flash comes too early. It always has */
        g.strokeStyle = '#c9c4b6';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(e * 17, -140, 6, 0.25, PI - 0.25);
        g.stroke();
      } else {
        g.fillStyle = '#8e867a';
        g.beginPath();
        g.arc(e * 17, -138, 6.4, 0, TAU);
        g.fill();
        g.fillStyle = '#f6f2e8';
        g.beginPath();
        g.arc(e * 17 - 2, -141, 2.2, 0, TAU);
        g.fill();
      }
    }
    g.restore();
    /* a flash in the middle, dark in the corners */
    g.save();
    g.translate(13, 13 + i * (h + 13));
    const v = g.createRadialGradient(cx, h * 0.45, h * 0.2, cx, h * 0.5, h * 0.8);
    v.addColorStop(0, 'rgba(255,250,235,.12)');
    v.addColorStop(1, 'rgba(20,18,16,.42)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
};
/** himself, with whatever he has on */
const him =
  (...with_: Part[]): Part =>
  (b) => {
    loon(b, 0, 0, 0);
    for (const f of with_) f(b);
  };
const WITH: Record<number, Part[]> = { 2: [ribbon], 3: [key], 4: [felt], 5: [helmet], 7: [quilt(0.5, 0.52)], 8: [weed()] };
/** what whoever finds him has to say about it */
const SAID: [name: string, text: string, where: string, hint: string][] = [
  ['Duane, at home', 'Plastic. Lives next door. Has never done anything.', 'on his lawn, next door', 'Next door, on the lawn.'],
  ['Duane, third place', 'Third. In *what?*', 'in the trophy case at school', 'The trophy case at school has an empty place.'],
  ['Duane, Row F', 'Linnea used to say he had his own *key*.', 'by the last speaker in Row F', 'Somebody has the last speaker in Row F to himself.'],
  ['Duane, with a hat', 'He took it off when the screen said to.', 'in Row C at the Lyric', 'Somebody came to the Lyric by himself.'],
  ['Duane, visitor', "He's got clearance. *I* don't have clearance.", 'at the controls of the dam', 'Somebody is minding the control room.'],
  [
    'Duane, four times',
    'The same face, four times. In the third one he *blinked*.',
    'in the photo booth',
    'Somebody left their pictures in the photo booth.',
  ],
  ['Duane, in my bed', "I'm not asking.", 'in *my bed*', 'Upstairs, under the blanket.'],
  ['Duane, in class', "Don't sit down, we said. We told *everybody*.", 'at a desk in the old school', 'Somebody in the old school did sit down.'],
];
define(...SAID.map(([name, text, where, hint], i): Find => ({
  id: 'loon-' + (i + 1),
  kind: 'loon',
  ep: i + 1,
  name,
  text,
  where: where.replace(/\*/g, ''),
  hint,
  ...(i === 5
    ? { art: four, ratio: 0.27, h: 0.2, model: him() }
    : { model: him(...(WITH[i + 1] ?? [])), grip: { rx: 0.12, ry: i === 6 ? 0.35 : 0.62 } }),
})));
export const loonsSeen = () => ofKind('loon').filter((f) => has(f.id)).length;
export const allLoons = () => loonsSeen() >= ofKind('loon').length;

// ---------------------------------------------------------------- where he is
/** put him there. Gives back the group */
export function stand(w: World, p: number[] | THREE.Vector3, yaw = 0, k = 1, ...with_: Part[]) {
  const g = new THREE.Group(),
    b = new Builder();
  him(...with_)(b);
  b.build(g);
  if (Array.isArray(p)) g.position.set(p[0], p[1], p[2]);
  else g.position.copy(p);
  g.rotation.y = yaw;
  g.scale.setScalar(k);
  w.scene.add(g);
  return g;
}
const wear = (g: THREE.Object3D, ...f: Part[]) => {
  const b = new Builder();
  for (const q of f) q(b);
  b.build(g);
};
/** "Is that a loon?" He stays where he is, whatever anybody says */
function spotted(s: Dir, ep: number, g: THREE.Object3D, o: { r?: number; then?: () => Promise<void> | void } = {}) {
  if (s.fast || has('loon-' + ep)) return;
  const p = g.localToWorld(V(0, 0.3, 0.1));
  s.side(
    p,
    'Is that a loon?',
    async () => {
      E.player.a?.lookAt(p);
      A.sfx('loon', { p: p.clone().add(V(9, 3, 14)), v: 0.3, rev: 0.9 });
      await gain(s, 'loon-' + ep);
      await o.then?.();
    },
    { r: o.r ?? 1.8, id: 'loon ' + ep },
  );
}
for (const [i, at] of [
  ['three-dollars', 'beat-the-lamps'],
  ['here'],
  ['row-f'],
  ['same-projector'],
  ['key-card'],
  ['one-with-your-name-on-it', 'live-for-once'],
  ['by-the-door', 'hour-nobody-counts'],
  ['facing-the-front'],
].entries())
  // prettier-ignore
  LIE_IN.set('loon-' + (i + 1), at);
/* Monday: at home, where one gets used to him */
hidden(['three-dollars', 'beat-the-lamps'], (s) => s.w.obj.duane && spotted(s, 1, s.w.obj.duane, { r: 2.2 }));
/* Tuesday: the empty place in the trophy case, over the year 1987 */
hidden('here', (s) => {
  const m = s.w.marks.trophy;
  if (m) spotted(s, 2, stand(s.w, [m[0], m[1], m[2]], m[3], 0.92, ribbon), { r: 2 });
});
/* Wednesday: he has the place to himself */
hidden('row-f', (s) => {
  const g = s.w.obj.duane as THREE.Group | undefined;
  if (!g?.children.length) return;
  wear(g, key);
  spotted(s, 3, g, { r: 2 });
});
/* below, a seat with its cushion down. He has paid */
hidden('same-projector', (s) => {
  const g = s.w.obj.duane as THREE.Group | undefined;
  if (!g?.children.length) return;
  spotted(s, 4, g, {
    r: 1.7,
    async then() {
      const t = E.player.a;
      if (t?.id !== 'toby') return;
      await s.wait(0.6);
      await s.say('toby', 'Knock knock.', { whisper: true });
      await s.wait(2.4);
      await s.say('toby', "You're supposed to say who's *there*.", { whisper: true });
      await s.wait(2);
      await s.say('toby', "It's *you*. That's why it's funny.", { whisper: true });
    },
  });
});
/* Thursday: the left one of the two chairs in the control room */
hidden('key-card', (s) => {
  if (!s.w.marks.panel || !s.w.marks.breaker) return;
  const yaw = PI - 0.25;
  spotted(s, 5, stand(s.w, [-6.6 + Math.sin(yaw) * 0.05, 0.5, -3.72 + Math.cos(yaw) * 0.05], yaw, 1, helmet), { r: 1.8 });
});
/* Friday: four pictures that nobody has come back for */
hidden(['one-with-your-name-on-it', 'live-for-once'], (s) => {
  const p = s.w.obj.photoslot as THREE.Vector3 | undefined;
  if (!p || s.fast || has('loon-6')) return;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(0.054, 0.2), mat(null, { map: strip(), rough: 0.5, side: THREE.DoubleSide, key: 'du four' }));
  g.position.set(p.x + 0.002, p.y - 0.1, p.z + 0.012);
  g.rotation.set(-0.14, 0, 0.05);
  s.w.scene.add(g);
  s.side(
    p,
    'Somebody left their pictures',
    async () => {
      g.removeFromParent();
      E.player.a?.do('reach');
      A.sfx('paper', { p, v: 0.4 });
      await gain(s, 'loon-6');
    },
    { r: 1.7, id: 'loon 6' },
  );
});
let tex: THREE.CanvasTexture | null = null;
function strip() {
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 151;
    c.height = 560;
    four(c.getContext('2d')!, c.width, c.height);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
  }
  return tex;
}
/* and once more, over somebody's shoulder, whenever the booth is used that evening: the third picture, the one that comes too early */
hidden('one-with-your-name-on-it', (s) => {
  if (s.fast) return;
  void later('photobooth').then((m) => {
    const P = m?.PhotoBooth?.prototype;
    if (!P?.build || P.duane) return;
    P.duane = true;
    const build = P.build;
    P.build = function (this: any, ...q: any[]) {
      const o = this.o,
        paint = o.paint;
      o.paint = (g: G, n: number, w: number, h: number) => {
        paint?.(g, n, w, h);
        if (n === 2) peek(g, w, h);
      };
      return build.apply(this, q);
    };
  });
});
/** between two heads and the curtain, a black neck and one red eye */
function peek(g: G, w: number, h: number) {
  g.save();
  g.translate(w * 0.86, h * 0.62);
  g.scale(h / 400, h / 400);
  const k = g.createLinearGradient(-30, 0, 30, 0);
  k.addColorStop(0, 'rgba(16,16,18,.94)');
  k.addColorStop(0.5, 'rgba(58,58,60,.94)');
  k.addColorStop(1, 'rgba(14,14,16,.94)');
  g.fillStyle = k;
  g.beginPath();
  g.moveTo(-30, 170);
  g.bezierCurveTo(-26, 90, -24, 40, -26, 0);
  g.bezierCurveTo(-28, -46, 26, -46, 25, 0);
  g.bezierCurveTo(24, 40, 28, 90, 34, 170);
  g.fill();
  g.beginPath();
  g.moveTo(-22, -10);
  g.quadraticCurveTo(-48, -4, -70, 8);
  g.quadraticCurveTo(-46, 14, -22, 10);
  g.fill();
  g.fillStyle = 'rgba(226,222,210,.9)';
  for (let i = 0; i < 7; i++) g.fillRect(-21 + i * 6.4, 52, 3.2, 17);
  g.fillStyle = 'rgba(168,60,44,.95)';
  g.beginPath();
  g.arc(-8, -10, 6, 0, TAU);
  g.fill();
  g.restore();
}
/* Saturday night: June's bed */
hidden(['hour-nobody-counts', 'by-the-door'], (s) => {
  const m = s.w.marks.junebed;
  if (s.w.name !== 'house' || !m) return;
  /* the pillow is at the end by the wall, and the quilt has to lie on the blanket that is there already */
  const g = stand(s.w, [-4.4, m[1] + 0.475, 3.3], 0, 1);
  wear(g, quilt(1.16, 1.56, 0.115));
  spotted(s, 7, g, { r: 1.9 });
});
/* below, in the last hour: in the front row, looking at the board like everybody else */
hidden('facing-the-front', (s) => {
  const m = s.w.marks,
    d = s.w.obj.desk as THREE.Vector3 | undefined;
  if (m.keep30 && m.schoolmid) spotted(s, 8, stand(s.w, [14.1 - 0.25, m.schoolmid[1] + 0.39, -0.7], PI / 2, 0.9, weed()), { r: 1.9 });
  else if (d) spotted(s, 8, stand(s.w, [d.x, d.y - 0.03, d.z], -PI / 2, 0.9, weed()), { r: 1.9 });
});

// ---------------------------------------------------------------- and always back on his lawn
type Lines = [who: string, text: string][];
/** what somebody says to him who passes by on another day. He never says anything */
const HOME: Record<string, () => Lines> = {
  'three-gardens': () => [['june', has('loon-2') ? 'I heard you came in *third*.' : "At least *you're* where you belong."]],
  'have-you-seen-him': () => [
    ['june', 'Have *you* seen him?'],
    ['dez', "He's thinking about it."],
  ],
  'three-bearings': () => [['vic', 'You and me. Outside all night, and nobody calls.']],
  'one-with-your-name-on-it': () => [['wren', has('loon-6') ? 'You *blinked*. I have it in writing.' : "He hasn't blinked yet. I'm waiting."]],
  'live-for-once': () => [
    ['vic', 'Sir? Any comment?'],
    ['vic', 'No comment.'],
  ],
  'twenty-two-cents': () => [
    ['toby', 'Did *anybody* feed you?'],
    ['toby', '...He says no.'],
  ],
};
for (const [id, f] of Object.entries(HOME))
  hidden(id, (s) => {
    const g = s.w.obj.duane as THREE.Object3D | undefined;
    if (!g || s.fast) return;
    s.side(
      g.localToWorld(V(0, 0.3, 0)),
      'Look at Duane',
      async () => {
        for (const [who, text] of f()) {
          if (!s.get(who)) continue;
          await s.say(who, text);
          await s.wait(0.7);
        }
      },
      { r: 2, id: 'duane at home' },
    );
  });
/** in water up to the ankles he has not got. For whoever has seen all eight, one lantern on the pier road is his */
export async function lanternFor(s: Dir, name: string, at: THREE.Vector3, o: { side?: number; size?: number; light?: number } = {}) {
  const m = await later('lantern'),
    w = s.w;
  if (!m?.hangLantern || s.dead) return;
  return m.hangLantern(w, at, m.lanternArt({ name, seed: name.length * 7 + 2 }), { sway: 0.6, ...o });
}
/* the Friday after: he has been swimming */
hidden('lantern-night-again', (s) => {
  const g = s.w.obj.duane as THREE.Object3D | undefined;
  if (!g || s.fast) return;
  wear(g, weed(3));
  const w = s.w,
    p = g.position,
    b = new Builder();
  b.use(mat(null, { rough: 0.04, metal: 0.1, env: 1.6, transparent: true, opacity: 0.55, decal: true, key: 'du puddle' }), '#1c2628');
  b.surf(
    20,
    1,
    (u, v) => {
      const a = u * TAU,
        r = v * (0.42 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5));
      return [p.x + Math.sin(a) * r, p.y + 0.012, p.z + Math.cos(a) * r];
    },
    { flip: true },
  );
  b.build(w.scene);
  const all = allLoons();
  if (all) void lanternFor(s, 'Duane', V(p.x + 0.62, p.y + 0.3, p.z + 0.1), { side: g.rotation.y, light: 6 });
  s.side(
    g.localToWorld(V(0, 0.3, 0)),
    'Look at Duane',
    async () => {
      await s.say('june', "You're *wet*.");
      await s.wait(1.4);
      if (all) {
        await s.say('june', "And you've got a lantern.");
        await s.wait(0.9);
        await s.say('june', 'Who *made* you a lantern?');
        A.sfx('loon', { p: p.clone().add(V(20, 2, 60)), v: 0.5, rev: 0.9 });
        await s.wait(2);
      }
      await s.say('june', "I'm still not asking.");
    },
    { r: 2.2, id: 'duane at home' },
  );
});
/* the very last picture, for whoever has seen all eight of him: the sign counts once more. Nobody has seen him arrive */
everywhere((s) => {
  if (s.id !== 'everybodys-home' || s.fast || !allLoons()) return;
  const w = s.w,
    p = w.obj.signP as THREE.Vector3 | undefined,
    pop = w.obj.pop as ((n: number | string) => void) | undefined;
  if (!p || !pop) return;
  let t = -1;
  w.obj.pop = (n: number | string) => {
    pop(n);
    if (n === 1) t = 0;
  };
  stand(w, [p.x + 0.42, p.y + 0.62, p.z], PI - 0.35, 0.92, weed(5));
  const tick = (dt: number) => {
    if (t < 0) return;
    if ((t += dt) < 14.2) return;
    w.ups = w.ups.filter((u) => u !== tick);
    pop(2);
    A.sfx('switch', { v: 0.4, rev: 0.8 });
  };
  w.ups.push(tick);
});

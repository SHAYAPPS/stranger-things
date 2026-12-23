// What the thirty-six left, as things: paper with somebody's writing on it, and twelve objects at their true size. Eight more were built for the police
// table (src/play/mini/h3-things.ts) and are only looked up here. Who, where and when: thirtysix.ts.
import type { Builder } from '../../gfx/builder';
import type { Find } from './finds';
import { mat } from '../../gfx/materials';
import { rng, TAU } from '../../core/util';
import { F } from '../../kit/signs';
import { fit, label, leaf, made, ringed, ruled, scrawl, sheet, stroke, trim, type Art, type G } from './make';
import { five, mallet, rattle, reed, ting, wire } from './sounds';
export type Looks = Pick<Find, 'model' | 'art' | 'ratio' | 'h' | 'grip' | 'hear'>;
/** draw in the units of the sheet, whatever size it is wanted in */
const on =
  (W: number, H: number, f: (g: G, w: number, h: number) => void): Art =>
  (g, w, h) => {
    g.save();
    g.scale(w / W, h / H);
    f(g, W, H);
    g.restore();
  };
/** a piece of paper: how big it is (metres), and what is on it */
const paper = (
  key: string,
  W: number,
  H: number,
  tall: number,
  f: (g: G, w: number, h: number) => void,
  o: { cut?: boolean; lean?: number } = {},
): Looks => {
  const art = on(W, H, f),
    ratio = W / H;
  return { art, ratio, h: tall, model: (b) => leaf(b, key, art, tall, ratio, { cut: true, ...o }) };
};
const type = (g: G, t: string, x: number, y: number, px: number, c = '#2a2620', al: CanvasTextAlign = 'left', wt = 400) => {
  g.fillStyle = c;
  g.font = `${wt} ${px}px ${F.cp}`;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
};
const print = (g: G, t: string, x: number, y: number, px: number, c = '#2a2620', al: CanvasTextAlign = 'left', wt = 700, font = F.ov) => {
  g.fillStyle = c;
  g.font = `${wt} ${px}px ${font}`;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
};
const rule = (g: G, x0: number, y0: number, x1: number, y1: number, c = '#2a2620', w = 2) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
};
// ---------- metal, glass, wood
const steel = () => mat(null, { rough: 0.34, metal: 0.8, key: 'bl steel' }),
  brass = () => mat(null, { rough: 0.38, metal: 0.8, key: 'bl brass' }),
  wood = () => mat(null, { rough: 0.62, key: 'bl wood' }),
  dull = () => mat(null, { rough: 0.9, key: 'bl dull' }),
  gloss = () => mat(null, { rough: 0.28, key: 'bl gloss' });
/** wood that one can see is wood: a long thing with a grain, along x */
const grain = (key: string, c: string, dark: string, seed = 1, f?: Art) =>
  label('grain ' + key, 512, 128, (g, w, h) => {
    const r = rng(seed * 77);
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.5;
    for (let i = 0; i < 70; i++) {
      const y = r() * h,
        a = r.r(1, 5);
      g.strokeStyle = r() < 0.7 ? dark : '#fff2d8';
      g.globalAlpha = r.r(0.06, 0.34);
      g.lineWidth = r.r(0.6, 2.4);
      g.beginPath();
      for (let x = 0; x <= w; x += 16) x ? g.lineTo(x, y + Math.sin(x * 0.011 + i) * a) : g.moveTo(0, y + Math.sin(i) * a);
      g.stroke();
    }
    g.globalAlpha = 1;
    f?.(g, w, h);
  });
const tinCup = (b: Builder) => {
  b.use(mat(null, { rough: 0.45, metal: 0.55, side: 2, key: 'bl tin' }), '#8c928e');
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0.002],
      [0.036, 0.002],
      [0.038, 0.006],
      [0.041, 0.074],
      [0.043, 0.077],
    ],
    26,
  );
  b.use(dull(), '#3a2416').cyl(0, 0.004, 0, 0.0352, 0.0352, 0.0008, 24);
  b.use(steel(), '#8c928e').tube(
    [
      [0.041, 0.066, 0],
      [0.06, 0.064, 0],
      [0.068, 0.048, 0],
      [0.062, 0.028, 0],
      [0.039, 0.02, 0],
    ],
    0.0032,
    8,
  );
};
// ---------- the solid ones
/** eating, 1961: seven inches, four tines, and the name of the house on the back */
function fork(b: Builder) {
  const L = 0.188,
    /* how wide it is and how far forward it bends, along its length: 0 the end of the handle, 1 the tips */
    wide = (t: number) => (t < 0.55 ? 0.0095 - 0.0052 * Math.sin((t / 0.55) * 1.5) : t < 0.7 ? 0.0044 + 0.0086 * ((t - 0.55) / 0.15) ** 1.6 : 0.013),
    bend = (t: number) => 0.004 * Math.sin(t * 2.6) - 0.021 * Math.max(0, t - 0.62) ** 1.3 + 0.05 * Math.max(0, t - 0.78) ** 2,
    at = (t: number, x: number, z: number) => [x, t * L, bend(t) + z];
  b.use(steel(), '#c8c8c0');
  b.surf(
    14,
    26,
    (u, v) => {
      const t = v * 0.735,
        a = u * TAU,
        w = wide(t) * (v < 0.03 ? 0.4 + v * 20 : 1);
      return at(t, Math.sin(a) * w, Math.cos(a) * (0.0013 + 0.0006 * (1 - v)));
    },
    { closed: true },
  );
  for (const x of [-1.5, -0.5, 0.5, 1.5])
    b.tube(
      Array.from({ length: 9 }, (_, i) => at(0.725 + (i / 8) * 0.275, x * 0.007, 0)),
      (t) => 0.00195 * (1 - 0.55 * t * t),
      7,
    );
  const back = label(
    'fork',
    420,
    60,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      fit(g, 'BLUE HERON', w / 2, h / 2 + 3, w * 0.96, 50, F.ov, 800);
    },
    { cut: true, decal: true },
  );
  b.push()
    .t(0, 0.052, -0.0019)
    .ry(Math.PI)
    .rz(Math.PI / 2);
  b.use(back, '#4a4a48').pic(0, 0, 0.0008, 0.052, 0.0072);
  b.pop();
}
/** a rosette: pleats, a button in the middle, two tails */
function ribbon(b: Builder, c: string, dark: string, place: string, year: string) {
  const satin = mat(null, { rough: 0.42, side: 2, key: 'bl satin' }),
    N = 36,
    ring = (r0: number, r1: number, z: number, deep: number, col: string) => {
      b.use(satin, col);
      b.surf(
        N * 4,
        3,
        (u, v) => {
          const a = u * TAU,
            r = r0 + (r1 - r0) * v,
            f = Math.abs(((((u * N) % 1) + 1) % 1) - 0.5) * 2;
          return [Math.sin(a) * r, 0.1 + Math.cos(a) * r, z + deep * (f - 0.5) * v - 0.006 * v * v];
        },
        { closed: true, shade: (u, v) => 0.72 + 0.28 * Math.abs(((((u * N) % 1) + 1) % 1) - 0.5) * 2 * (0.4 + 0.6 * v) },
      );
    };
  const text = label('ribbon ' + year, 128, 512, (g, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    const q = g.createLinearGradient(0, 0, w, 0);
    q.addColorStop(0, 'rgba(0,0,0,.25)');
    q.addColorStop(0.3, 'rgba(255,255,255,.1)');
    q.addColorStop(1, 'rgba(0,0,0,.2)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 2);
    g.fillStyle = '#e8c878';
    fit(g, year, 0, 4, h * 0.9, 66, F.cap);
    g.restore();
  });
  /* the tails first, behind */
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.012, 0.088, -0.004)
      .rz(s * 0.13);
    b.use(s > 0 ? text : satin, s > 0 ? '#ffffff' : dark);
    b.surf(
      4,
      12,
      (u, v) => [(u - 0.5) * 0.028, -0.098 * (1 - v) - (v === 0 ? 0.01 * Math.abs(u - 0.5) * 2 : 0) + 0.008, 0.004 * Math.sin((1 - v) * 5 + s)],
      { us: 1, vs: 1 },
    );
    b.pop();
  }
  ring(0.014, 0.047, 0.002, 0.007, c);
  ring(0.01, 0.034, 0.007, 0.006, dark);
  const mid = label('ribbon mid ' + place, 256, 256, (g, w, h) => {
    g.fillStyle = '#efe6cc';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = c;
    g.lineWidth = 8;
    g.beginPath();
    g.arc(w / 2, h / 2, 108, 0, TAU);
    g.stroke();
    g.fillStyle = c;
    fit(g, place, w / 2, h * 0.44, 190, 58, F.ov, 800);
    fit(g, 'PLACE', w / 2, h * 0.66, 130, 34, F.ov, 800);
  });
  b.push()
    .t(0, 0.1, 0.0105)
    .rx(Math.PI / 2);
  b.use(dull(), '#c8bc98').cyl(0, -0.004, 0, 0.0215, 0.0215, 0.004, 30);
  b.pop();
  b.use(mid);
  b.surf(28, 1, (u, v) => {
    const a = u * TAU;
    return [Math.sin(a) * 0.021 * v, 0.1 + Math.cos(a) * 0.021 * v, 0.0109];
  });
  disc(b, 0, 0.1, 0.0112, 0.021);
  /* the pin that held it to an apron */
  b.use(steel(), '#b8b4a8').bar(-0.016, 0.104, -0.005, 0.016, 0.104, -0.005, 0.0007, 5);
}
/** a round picture facing +z, in the material that is in use */
function disc(b: Builder, x: number, y: number, z: number, r: number, seg = 30) {
  const m = b.v(x, y, z, 0, 0, 1, 0.5, 0.5);
  let was = -1;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU,
      j = b.v(x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, 1, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    if (was >= 0) b.tri(m, was, j);
    was = j;
  }
}
/** a stick from beside some trail, peeled, with a day cut into it every evening */
function stick(b: Builder) {
  const at = (t: number) => [0.012 * Math.sin(t * 5 + 0.6) + 0.008 * Math.sin(t * 13), t * 1.24, 0.009 * Math.cos(t * 4)],
    R = (t: number) => 0.0125 + 0.0035 * t + (t > 0.93 ? 0.005 * Math.sin(((t - 0.93) / 0.07) * Math.PI) : 0) + 0.0009 * Math.sin(t * 60);
  b.use(grain('stick', '#a87c4c', '#5a3a1c', 70));
  b.tube(
    Array.from({ length: 60 }, (_, i) => at(i / 59)),
    R,
    16,
  );
  b.sphere(at(1)[0], 1.24, at(1)[2], 0.0128, 0.007, 0.0128, 14, 8);
  /* the bark is still on, further down */
  b.use(grain('bark', '#5a4634', '#2a1c12', 71));
  b.tube(
    Array.from({ length: 34 }, (_, i) => at((i / 33) * 0.62)),
    (t) => R(t * 0.62) + 0.0012 * (1 - t ** 8),
    16,
    false,
  );
  b.use(steel(), '#8a847a').cyl(at(0)[0], -0.012, at(0)[2], 0.007, 0.0142, 0.03, 16);
  /* eleven, and room for more */
  b.use(dull(), '#ecd8ae');
  for (let i = 0; i < 11; i++) {
    const t = 0.905 - i * 0.0175,
      p = at(t);
    b.push().t(p[0], p[1], p[2]).rx(0.1);
    b.cyl(0, -0.0026, 0, R(t) + 0.0003, R(t) + 0.0011, 0.0026, 16, { cap: false, arc: 2.2 }).cyl(0, 0, 0, R(t) + 0.0011, R(t) + 0.0003, 0.0026, 16, {
      cap: false,
      arc: 2.2,
    });
    b.pop();
  }
  b.use(dull(), '#3a2414');
  for (let i = 0; i < 11; i++) {
    const t = 0.905 - i * 0.0175,
      p = at(t);
    b.cyl(p[0], p[1] - 0.0005, p[2], R(t) + 0.0013, R(t) + 0.0013, 0.001, 16, { cap: false, arc: 2.2 });
  }
  /* a red thread, so that nobody takes the wrong one at a hut */
  b.use(dull(), '#b8392a');
  for (let i = 0; i < 5; i++) {
    const p = at(0.945 - i * 0.0026);
    b.tube(
      Array.from({ length: 17 }, (_, j) => [
        p[0] + Math.sin((j / 16) * TAU) * (R(0.94) + 0.0008),
        p[1] + (j / 16) * 0.003,
        p[2] + Math.cos((j / 16) * TAU) * (R(0.94) + 0.0008),
      ]),
      0.0012,
      5,
      false,
    );
  }
}
/** gray pulp for a dozen. Eleven stones, each with a white spot of paint and a number, and one empty place */
function eggBox(b: Builder) {
  const pulp = mat('fabric', { rough: 1, bump: 0.6, key: 'bl pulp' }),
    c = '#a8a294',
    P = 0.049,
    r = rng(75);
  b.use(pulp, c);
  b.box(0, 0.026, 0, P * 6 + 0.012, 0.004, P * 2 + 0.012, { r: 0.002 });
  for (let i = 0; i < 12; i++) {
    const x = ((i % 6) - 2.5) * P,
      z = (i < 6 ? -0.5 : 0.5) * P;
    b.lathe(
      x,
      0,
      z,
      [
        [0.013, 0],
        [0.0175, 0.01],
        [0.0225, 0.03],
      ],
      12,
    );
    b.col('#7c766a').cyl(x, 0.0302, z, 0.0212, 0.0212, 0.0003, 14).col(c);
  }
  for (let i = 0; i < 5; i++)
    b.lathe(
      (i - 2) * P,
      0.028,
      0,
      [
        [0.012, 0],
        [0.007, 0.012],
        [0.0035, 0.016],
        [0, 0.0165],
      ],
      8,
    );
  /* the lid stands open */
  b.push()
    .t(0, 0.03, -P - 0.006)
    .rx(-0.36);
  b.surf(
    12,
    6,
    (u, v) => {
      const x = (u - 0.5) * (P * 6 + 0.012),
        q = Math.sin(v * Math.PI);
      return [x * (1 - 0.03 * q), v * (P * 2 + 0.01), -0.026 * Math.sqrt(q) * (Math.abs(u - 0.5) > 0.49 ? 0.2 : 1)];
    },
    { flip: false },
  );
  b.push().t(0, 0, -0.001);
  b.surf(
    12,
    6,
    (u, v) => {
      const x = (u - 0.5) * (P * 6 + 0.012),
        q = Math.sin(v * Math.PI);
      return [x * (1 - 0.03 * q), v * (P * 2 + 0.01), -0.026 * Math.sqrt(q) * (Math.abs(u - 0.5) > 0.49 ? 0.2 : 1)];
    },
    { flip: true },
  );
  b.pop();
  b.use(
    label('egg lid', 700, 230, (g, w, h) => {
      sheet(g, w, h, '#b4ae9e', { seed: 75, age: 0.8 });
      print(g, 'F. OYAMA', 40, 66, 40, '#2a2620', 'left', 800);
      scrawl(g, 'in the order they lay', 40, 128, 34, { col: '#2a3550', seed: 75, slant: 0.1, wild: 0.4 });
      scrawl(g, 'NOT the right order', 40, 186, 34, { col: '#a83226', seed: 75, slant: 0.1, wild: 0.4 });
    }),
  );
  b.push()
    .rx(0.06)
    .pic(0, P + 0.004, -0.0135, P * 4.6, P * 1.35)
    .pop();
  b.pop();
  const stones = ['#6a5a58', '#8a4a38', '#c8bca4', '#4a5458', '#a8826a', '#787a70', '', '#3c3a3e', '#9a9488', '#7a3c34', '#5a6a5c', '#c8a888'];
  stones.forEach((s, i) => {
    if (!s) return;
    const x = ((i % 6) - 2.5) * P,
      z = (i < 6 ? -0.5 : 0.5) * P,
      a = r.r(0.0165, 0.02),
      h = r.r(0.0115, 0.016),
      q = r() * 9;
    b.use(mat(null, { rough: 0.55, key: 'bl stone' }), s);
    b.surf(
      12,
      8,
      (u, v) => {
        const t = u * TAU,
          k = (v - 0.5) * Math.PI,
          n = 1 + 0.08 * Math.sin(t * 2 + q) + 0.05 * Math.sin(t * 3 + q * 2 + k * 2);
        return [x + Math.sin(t) * Math.cos(k) * a * n, 0.036 + Math.sin(k) * h, z + Math.cos(t) * Math.cos(k) * a * 0.9 * n];
      },
      { closed: true },
    );
    if (i === 3 || i === 9) {
      b.col('#e8e0d0');
      b.tube(
        Array.from({ length: 9 }, (_, j) => [x - a * 0.8 + j * a * 0.2, 0.036 + h * Math.sqrt(Math.max(0, 1 - ((j - 4) / 4.4) ** 2)), z + 0.004]),
        0.0011,
        5,
        false,
      );
    }
    const num = label(
      'stone ' + (i + 1),
      64,
      64,
      (g, w) => {
        g.clearRect(0, 0, w, w);
        g.fillStyle = '#f2ead8';
        g.beginPath();
        g.ellipse(32, 32, 29, 26, 0.3, 0, TAU);
        g.fill();
        print(g, `${i + 1}`, 32, 45, 36, '#1c1814', 'center', 800);
      },
      { cut: true, decal: true },
    );
    b.push()
      .t(x, 0.036 + h * 0.97, z + 0.003)
      .rx(-Math.PI / 2 + 0.25);
    b.use(num).pic(0, 0, 0.0005, 0.0135, 0.0135);
    b.pop();
  });
}
/** a sign painter's quill, number eight: a long handle, a brass collar, long hair with old red in it */
function brush(b: Builder) {
  b.use(gloss(), '#1f3f3a');
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [0.0022, 0.0006],
      [0.0031, 0.006],
      [0.0038, 0.03],
      [0.0052, 0.08],
      [0.0066, 0.118],
      [0.0062, 0.134],
      [0.0052, 0.142],
    ],
    18,
  );
  b.use(brass(), '#c8a050').lathe(
    0,
    0.138,
    0,
    [
      [0.0054, 0],
      [0.0058, 0.002],
      [0.0058, 0.005],
      [0.0054, 0.007],
      [0.0054, 0.011],
      [0.0058, 0.013],
      [0.0058, 0.017],
      [0.0062, 0.022],
    ],
    18,
  );
  /* the hair, flat, and stiff with paint at the tip */
  b.use(dull(), '#4a3220');
  b.surf(
    16,
    10,
    (u, v) => {
      const a = u * TAU,
        w = 0.0064 + 0.0012 * Math.sin(v * 2.4) - 0.0014 * v ** 4,
        d = 0.006 * (1 - 0.78 * v);
      return [Math.sin(a) * w, 0.158 + v * 0.03 + 0.0007 * Math.sin(a * 9) * v, Math.cos(a) * d];
    },
    { closed: true, shade: (_u, v) => 0.7 + 0.3 * v },
  );
  b.use(gloss(), '#b03426');
  b.surf(
    16,
    6,
    (u, v) => {
      const a = u * TAU,
        w = 0.0074 - 0.0016 * v ** 3,
        d = 0.0032 * (1 - 0.7 * v);
      return [Math.sin(a) * w, 0.179 + v * 0.0115 + 0.0009 * Math.sin(a * 9) * v, Math.cos(a) * d];
    },
    { closed: true },
  );
  const name = label(
    'brush',
    460,
    56,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      print(g, 'R. TULL, SIGNS', 12, 42, 40, '#ffffff', 'left', 800);
      print(g, '8', w - 14, 42, 40, '#ffffff', 'right', 800);
    },
    { cut: true, decal: true },
  );
  for (const q of [0, Math.PI]) {
    b.push()
      .ry(q)
      .t(0, 0.082, 0.0053)
      .rx(0.028)
      .rz(Math.PI / 2);
    b.use(name, '#e8cf8a').pic(0, 0, 0.0004, 0.062, 0.0076);
    b.pop();
  }
}
/** MOOSE, on brass, and teeth marks */
function dogTag(b: Builder) {
  const R = 0.0172;
  b.push().t(0, R, 0);
  b.push().rx(Math.PI / 2);
  b.use(brass(), '#b8923e').cyl(0, -0.0008, 0, R, R, 0.0016, 40);
  b.push().rx(Math.PI).cyl(0, -0.0008, 0, R, R, 0.0016, 40).pop();
  b.pop();
  const face = (key: string, l: [string, number, number][]) =>
    label(
      'tag ' + key,
      256,
      256,
      (g, w, h) => {
        const r = rng(79);
        g.fillStyle = '#b8923e';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const a = r() * TAU,
            x = r() * w,
            y = r() * h,
            L = r.r(4, 40);
          g.strokeStyle = r() < 0.5 ? 'rgba(255,236,180,.35)' : 'rgba(60,40,10,.3)';
          g.lineWidth = r.r(0.6, 1.8);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
          g.stroke();
        }
        g.strokeStyle = 'rgba(60,40,10,.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(w / 2, h / 2, 116, 0, TAU);
        g.stroke();
        for (const [t, y, px] of l) {
          g.fillStyle = 'rgba(255,240,190,.5)';
          fit(g, t, w / 2 + 2, y + 3, 196, px, F.ov, 800);
          g.fillStyle = '#33220a';
          fit(g, t, w / 2, y, 196, px, F.ov, 800);
        }
        /* he has been thinking about it */
        for (const [x, y] of [
          [64, 188],
          [92, 204],
          [188, 72],
        ]) {
          g.fillStyle = 'rgba(40,26,6,.55)';
          g.beginPath();
          g.ellipse(x, y, 7, 4.4, 0.6, 0, TAU);
          g.fill();
        }
      },
      { rough: 0.42, metal: 0.5 },
    );
  b.use(face('front', [['MOOSE', 134, 76]]));
  disc(b, 0, 0, 0.00095, R - 0.0005, 36);
  b.push().ry(Math.PI);
  b.use(
    face('back', [
      ['M. GAGNON', 112, 46],
      ['MARROW', 164, 34],
    ]),
  );
  disc(b, 0, 0, 0.00095, R - 0.0005, 36);
  b.pop();
  b.use(steel(), '#a8a49a');
  b.tube(
    Array.from({ length: 27 }, (_, i) => [
      0.0012 * Math.sin((i / 26) * TAU * 0.5),
      R + 0.0052 + Math.cos((i / 26) * (TAU + 0.5)) * 0.0066,
      Math.sin((i / 26) * (TAU + 0.5)) * 0.0066,
    ]),
    0.0009,
    6,
  );
  b.pop();
}
/** a silver shoe with a heel, left foot, walked in for a very long time */
function shoe(b: Builder) {
  const L = 0.236,
    H = 0.066,
    /* from the heel (0) to the toe (1): half the width inside and outside, the height of the sole, the height of the upper above it */
    lerpAt = (t: number, k: number[]) => {
      const x = Math.min(0.9999, Math.max(0, t)) * (k.length - 1),
        i = Math.floor(x),
        f = x - i,
        s = f * f * (3 - 2 * f);
      return k[i] + (k[i + 1] - k[i]) * s;
    },
    wide = (t: number) => lerpAt(t, [0.006, 0.0255, 0.028, 0.0268, 0.0275, 0.0325, 0.038, 0.037, 0.028, 0.0125, 0.001]),
    sole = (t: number) => H * lerpAt(t, [1, 1, 0.97, 0.82, 0.55, 0.28, 0.1, 0.04, 0.05, 0.075, 0.1]),
    top = (t: number) => lerpAt(t, [0.052, 0.047, 0.036, 0.025, 0.019, 0.017, 0.018, 0.027, 0.027, 0.02, 0.006]),
    skew = (t: number) => 0.006 * Math.sin(t * 3.4 - 0.4),
    z = (t: number) => (t - 0.5) * L,
    silver = mat(null, { rough: 0.32, metal: 0.62, side: 2, env: 1.5, key: 'bl silver' }),
    lining = mat(null, { rough: 0.8, side: 2, key: 'bl lining' });
  /* once round the foot: along the outside to the toe and back along the inside */
  const rim = (u: number) => {
      const t = u < 0.5 ? u * 2 : 2 - u * 2,
        s = u < 0.5 ? 1 : -1;
      return { t, s };
    },
    skin = (k: number, r0: number) => (u: number, v: number) => {
      const { t, s } = rim(u),
        w = wide(t) * k,
        /* the vamp closes over the toes; behind it stands open */
        close = t > 0.66 ? ((t - 0.66) / 0.34) ** 0.7 : 0,
        q = v * v * (3 - 2 * v),
        lean = 1 - 0.1 * Math.sin(v * 2.2) - close * q * 0.98 - 0.07 * q;
      return [s * w * lean + skew(t), sole(t) + 0.003 + v * top(t) * (1 - close * 0.12) + Math.sin(v * Math.PI * 0.5) * close * 0.004 + r0, z(t)];
    };
  b.use(silver, '#c4ccd6').surf(72, 10, skin(1, 0), { closed: true, shade: (_u, v) => 0.62 + 0.38 * v });
  b.use(lining, '#7a6a5c').surf(72, 10, skin(0.94, -0.0006), { closed: true, flip: true });
  /* the sole, thin, and worn through under the ball of the foot */
  const under = (k: number, y: number) => (u: number, v: number) => {
    const t = v;
    return [(u - 0.5) * 2 * wide(t) * k + skew(t), sole(t) + y, z(t)];
  };
  b.use(dull(), '#4a3a2c').surf(8, 40, under(1.03, 0), { flip: true });
  b.surf(8, 40, under(1.03, 0.003), {});
  b.use(lining, '#a89a86').surf(8, 40, under(0.93, 0.0046), {});
  /* the heel */
  b.use(silver, '#aab4c0');
  b.surf(
    18,
    8,
    (u, v) => {
      const a = u * TAU,
        y = v * (H + 0.001),
        k = 0.0062 + 0.0165 * v ** 3.2;
      return [Math.sin(a) * k * 0.98 + skew(0.12), y, z(0.108) + Math.cos(a) * k * 1.02 + 0.003 * (1 - v)];
    },
    { closed: true, shade: (_u, v) => 0.7 + 0.3 * v },
  );
  b.use(dull(), '#2a2420').cyl(skew(0.12), 0, z(0.108) + 0.003, 0.0068, 0.0068, 0.0026, 16);
  /* mud, up to where the road goes under */
  b.use(dull(), '#5a4a38');
  const r = rng(83);
  for (let i = 0; i < 26; i++) {
    const t = r.r(0.5, 0.95),
      s = r() < 0.5 ? 1 : -1;
    b.sphere(s * wide(t) * 0.98 + skew(t), sole(t) + r.r(0.002, 0.009), z(t), r.r(0.002, 0.006), r.r(0.001, 0.003), r.r(0.003, 0.009), 7, 5);
  }
  /* a strap, broken, and a button that is still shining */
  b.use(silver, '#c4ccd6');
  b.tube(
    Array.from({ length: 12 }, (_, i) => {
      const k = i / 11;
      return [skew(0.3) + 0.025 * Math.cos(k * 2.4), sole(0.3) + 0.026 + 0.03 * Math.sin(k * 2.2), z(0.3) + 0.012 * k];
    }),
    0.0021,
    6,
  );
  b.use(gloss(), '#f4f0e4').sphere(skew(0.3) + 0.0262, sole(0.3) + 0.024, z(0.3), 0.0036, 0.0036, 0.0036, 12, 8);
}
export const LOOK: Record<string, Looks> = {
  'keep-1951': {
    model: (b) => {
      if (made(b, 'pipe', { n: [0, -1, 0], up: [0, 0, 1] })) return;
      b.use(brass(), '#c9a24a')
        .push()
        .rx(Math.PI / 2)
        .cyl(0, -0.005, 0, 0.033, 0.033, 0.01, 30)
        .pop();
    },
    /* an A, blown by somebody who was never any good at it */
    hear: () => reed(440, 1.5),
  },
  'keep-wren': {
    model: (b) => {
      if (made(b, 'mitten', { n: [0, -1, 0], up: [0, 0, -1] })) return;
      b.use(dull(), '#a83226').sphere(0, 0.07, 0, 0.042, 0.066, 0.016, 14, 10).sphere(0.05, 0.07, 0, 0.016, 0.034, 0.013, 10, 8);
      b.box(0, -0.012, 0, 0.062, 0.03, 0.02, { r: 0.008 });
    },
  },
  'keep-1952': {
    model: (b) => {
      if (made(b, 'rule', { n: [0, -1, 0], up: [0, 0, -1] })) return;
      b.use(wood(), '#e0c070');
      for (let i = 0; i < 6; i++) b.box(0, i * 0.0036, 0, 0.2, 0.0032, 0.017, { r: 0.001 });
    },
  },
  'keep-1953': {
    model: (b) => {
      if (!made(b, 'burner', { lie: true })) {
        b.use(brass(), '#a8843c').lathe(
          0,
          0,
          0,
          [
            [0, 0],
            [0.026, 0],
            [0.03, 0.012],
            [0.022, 0.02],
            [0.03, 0.03],
            [0.012, 0.05],
            [0, 0.05],
          ],
          20,
        );
        b.bar(0.02, 0.02, 0, 0.05, 0.02, 0, 0.002).cyl(0.05, 0.013, 0, 0.007, 0.007, 0.014, 12);
      }
      /* and his matches */
      b.push().t(0.062, 0, 0.03).ry(0.5);
      b.use(dull(), '#7c2a22').box(0, 0, 0, 0.05, 0.013, 0.034, { r: 0.001 });
      b.use(
        label('matches', 200, 136, (g, w, h) => {
          sheet(g, w, h, '#d8b24a', { seed: 5, age: 0.9 });
          print(g, 'MATCHES', w / 2, 58, 34, '#7c2a22', 'center', 800);
          print(g, 'keep dry', w / 2, 98, 24, '#7c2a22', 'center', 600);
        }),
      );
      b.push()
        .t(0, 0.0132, 0)
        .rx(-Math.PI / 2)
        .pic(0, 0, 0, 0.046, 0.031)
        .pop();
      b.pop();
    },
  },
  'keep-1954': paper('1954', 635, 380, 0.076, (g, w, h) => {
    sheet(g, w, h, '#f3ecd6', { seed: 54, age: 0.8, spots: 11, wet: 0.5 });
    ruled(g, w, h, 122, 44);
    rule(g, 0, 78, w, 78, 'rgba(180,60,50,.6)', 2);
    const p = { col: '#2b3550', seed: 54, wild: 0.5, slant: 0.2, w: 3 };
    scrawl(g, 'Gravy', 34, 62, 36, p);
    scrawl(g, 'for 40', w - 34, 62, 32, { ...p, align: 'right' });
    [
      'Drippings. All of them.',
      'Flour, till it stops arguing',
      'Water off the potatoes, hot',
      'Salt. More than that.',
      "Don't leave it. It knows.",
    ].forEach((t, i) => scrawl(g, t, 34, 114 + i * 44, 23, { ...p, max: 480 }));
    g.save();
    g.translate(w - 34, h - 46);
    g.rotate(-Math.PI / 2);
    scrawl(g, 'for 1?', 0, 0, 42, { col: '#5a5650', tool: 'pencil', seed: 54, wild: 0.3, slant: 0.2, w: 4 });
    g.restore();
    trim(g, w, h, { r: 8 });
  }),
  'keep-1955': {
    model: (b) => {
      const glass = (o: number, k: string) =>
        mat(null, { rough: 0.08, color: '#6fc4a0', transparent: true, opacity: o, env: 1.8, key: 'bl glass' + k });
      const out = [
        [0.033, 0],
        [0.035, 0.003],
        [0.0352, 0.017],
        [0.031, 0.024],
        [0.0262, 0.031],
        [0.0235, 0.037],
        [0.0232, 0.041],
        [0.0268, 0.045],
        [0.0272, 0.05],
        [0.0232, 0.055],
        [0.0215, 0.063],
        [0.0176, 0.071],
        [0.0095, 0.0762],
        [0, 0.0772],
      ];
      /* the thread inside, seen through it */
      b.use(mat(null, { rough: 0.3, key: 'bl in' }), '#2c6a50');
      b.lathe(
        0,
        0.001,
        0,
        [
          [0.03, 0.001],
          [0.0285, 0.014],
          [0.021, 0.022],
          [0.0142, 0.03],
          [0.0136, 0.056],
          [0.006, 0.062],
          [0, 0.0625],
        ],
        26,
      );
      b.use(glass(0.62, 'a'), '#ffffff').lathe(0, 0, 0, out, 34);
      /* a row of drops along the rim, so that the rain lets go */
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU;
        b.sphere(Math.sin(a) * 0.0325, 0.0008, Math.cos(a) * 0.0325, 0.0022, 0.0026, 0.0022, 6, 5);
      }
      /* thirty years of tar and weather in the groove */
      b.use(dull(), '#3a3428');
      b.tube(
        Array.from({ length: 25 }, (_, i) => [Math.sin((i / 24) * 5.4) * 0.0236, 0.0392, Math.cos((i / 24) * 5.4) * 0.0236]),
        0.0013,
        5,
      );
    },
    /* it hums. Not with anything in it */
    hear: () => wire(),
  },
  'keep-1956': paper('1956', 410, 270, 0.024, (g, w, h) => {
    g.fillStyle = '#f0e8d4';
    g.fillRect(0, 0, w, h);
    const v = '#5b3f7c',
      x0 = 26,
      y0 = 26,
      W = w - 52,
      H = h - 52;
    g.fillStyle = v;
    g.fillRect(x0, y0, W, H);
    g.save();
    g.beginPath();
    g.rect(x0 + 8, y0 + 34, W - 16, H - 42);
    g.clip();
    g.fillStyle = '#e9dfe8';
    g.fillRect(x0, y0, W, H);
    /* engraved: a light on a rock, and it is all lines */
    g.strokeStyle = v;
    for (let i = 0; i < 40; i++) {
      const y = y0 + 36 + i * 4;
      g.lineWidth = 0.6 + (i > 24 ? 1.2 : 0.3 + i * 0.03);
      g.beginPath();
      for (let x = x0; x <= x0 + W; x += 5) {
        const q = i > 24 ? Math.sin(x * 0.09 + i * 1.7) * 1.8 : 0;
        x === x0 ? g.moveTo(x, y + q) : g.lineTo(x, y + q);
      }
      g.stroke();
    }
    g.fillStyle = 'rgba(240,232,220,.92)';
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(206, 102);
      g.lineTo(206 + s * 190, 78);
      g.lineTo(206 + s * 190, 126);
      g.fill();
    }
    g.fillStyle = v;
    g.beginPath();
    g.moveTo(120, 214);
    g.quadraticCurveTo(160, 176, 206, 180);
    g.quadraticCurveTo(262, 178, 300, 214);
    g.fill();
    g.fillStyle = '#f0e8d4';
    g.fillRect(194, 112, 24, 70);
    g.fillStyle = v;
    g.fillRect(190, 108, 32, 6);
    g.fillRect(196, 92, 20, 16);
    g.fillRect(201, 84, 10, 9);
    for (let i = 0; i < 5; i++) g.fillRect(214, 114 + i * 14, 4, 12);
    g.restore();
    print(g, 'U.S. POSTAGE', w / 2, y0 + 27, 25, '#f4ecdc', 'center', 800);
    for (const s of [0, 1]) {
      g.fillStyle = v;
      g.fillRect(s ? x0 + W - 66 : x0, y0 + H - 50, 66, 50);
      print(g, '3¢', s ? x0 + W - 33 : x0 + 33, y0 + H - 12, 38, '#f4ecdc', 'center', 800);
    }
    const holes: [number, number, number][] = [];
    for (let i = 0; i <= 20; i++) holes.push([(i / 20) * w, 0, 6.6], [(i / 20) * w, h, 6.6]);
    for (let i = 0; i <= 13; i++) holes.push([0, (i / 13) * h, 6.6], [w, (i / 13) * h, 6.6]);
    trim(g, w, h, { holes });
  }),
  'keep-1957': paper('1957', 560, 400, 0.106, (g, w, h) => {
    sheet(g, w, h, '#f0e8d0', { seed: 57, age: 0.9, foldsX: [0.5] });
    /* run off a drum: violet, and never quite straight */
    g.save();
    g.rotate(-0.008);
    const c = '#5a4a92';
    g.globalAlpha = 0.86;
    print(g, 'MARROW CONSOLIDATED SCHOOL', 34, 52, 26, c, 'left', 800);
    print(g, 'Office', w - 34, 52, 22, c, 'right', 600);
    rule(g, 34, 68, w - 34, 68, c, 2);
    [
      ['Date', 118],
      ['Substitute', 176],
      ['for', 234],
      ['until', 292],
    ].forEach(([t, y]) => {
      print(g, t as string, 34, y as number, 19, c, 'left', 600);
      rule(g, 150, (y as number) + 8, w - 34, (y as number) + 8, 'rgba(90,74,146,.5)', 1.5);
    });
    g.restore();
    type(g, 'Oct. 24, 1957', 156, 118, 30);
    type(g, 'Miss I. Wojcik', 156, 176, 30, '#2a2620', 'left', 700);
    type(g, 'Miss Aalto', 156, 234, 30, '#2a2620', 'left', 700);
    type(g, 'she is back', 156, 292, 30);
    scrawl(g, 'Key is under the globe.', 40, 356, 26, { col: '#2b3f78', seed: 71, slant: 0.24, wild: 0.6, w: 2.6 });
    trim(g, w, h, { torn: ['b'], seed: 4 });
  }),
  'keep-1958': { model: (b) => void (made(b, 'cup', { lie: true }) || tinCup(b)), grip: { rx: 0.72 } },
  'keep-1959': {
    model: (b) => {
      const s = 0.104;
      b.use(dull(), '#8c2f26').box(0, 0, 0, s, 0.058, s, { r: 0.002 });
      b.use(dull(), '#caa876').box(0, 0.0545, 0, s - 0.004, 0.0042, s - 0.004);
      /* twenty-five, and every one of them still there */
      for (let i = 0; i < 25; i++) {
        const x = ((i % 5) - 2) * 0.0202,
          z = (Math.floor(i / 5) - 2) * 0.0202;
        b.use(brass(), '#c8a24c').cyl(x, 0.056, z, 0.0096, 0.0096, 0.0058, 14);
        b.use(steel(), '#8a6a34').cyl(x, 0.0612, z, 0.0032, 0.0032, 0.0009, 10);
      }
      const lid = label('shells lid', 320, 320, (g, w, h) => {
          sheet(g, w, h, '#d8c08a', { seed: 59, age: 1, wet: 0.7 });
          g.fillStyle = '#8c2f26';
          g.fillRect(0, 0, w, 74);
          g.fillRect(0, 246, w, 74);
          fit(g, 'OLD PATIENCE', w / 2, 40, 290, 44, F.cap);
          print(g, '25', w / 2, 212, 128, '#8c2f26', 'center', 800);
          print(g, 'DUCK LOADS', w / 2, 296, 38, '#d8c08a', 'center', 800);
          g.fillStyle = '#d8c08a';
          fit(g, 'OLD PATIENCE', w / 2, 40, 290, 44, F.cap);
        }),
        side = label('shells side', 320, 178, (g, w, h) => {
          sheet(g, w, h, '#d8c08a', { seed: 60, age: 1, wet: 1 });
          g.fillStyle = '#8c2f26';
          g.fillRect(0, 0, w, 20);
          g.fillRect(0, 158, w, 20);
          fit(g, 'OLD PATIENCE', w / 2, 66, 290, 40, F.cap);
          print(g, '12 GAUGE · 25 DUCK LOADS', w / 2, 126, 22, '#4a2a1c', 'center', 800);
        });
      for (let i = 0; i < 4; i++) {
        b.push()
          .ry((i * Math.PI) / 2)
          .use(side)
          .pic(0, 0.029, s / 2 + 0.0004, s - 0.004, 0.054)
          .pop();
      }
      /* the lid stands open behind them */
      b.push()
        .t(0, 0.058, -s / 2)
        .rx(-0.42);
      b.use(dull(), '#8c2f26').box(0, 0, -0.002, s, s, 0.003);
      b.box(0, s, 0.008, s, 0.003, 0.02)
        .box(s / 2, 0.02, 0.008, 0.003, s - 0.02, 0.02)
        .box(-s / 2, 0.02, 0.008, 0.003, s - 0.02, 0.02);
      b.use(lid).pic(0, s / 2, 0.0002, s - 0.004, s - 0.004);
      b.push()
        .ry(Math.PI)
        .pic(0, s / 2, 0.0042, s - 0.002, s - 0.002)
        .pop();
      b.pop();
    },
    grip: { rx: 0.42 },
  },
  'keep-1960': {
    model: (b) => {
      b.use(steel(), '#c8ccc8').cyl(0, 0, 0, 0.0075, 0.0075, 0.018, 20);
      b.use(mat(null, { rough: 0.5, key: 'bl black' }), '#1c1a18').cyl(0, -0.0012, 0, 0.0055, 0.0072, 0.0014, 18);
      b.use(steel(), '#e0ddd0').sphere(0, -0.0014, 0, 0.0026, 0.0014, 0.0026, 10, 6);
      for (const s of [1, -1]) b.bar(s * 0.007, 0.0055, 0, s * 0.0095, 0.0055, 0, 0.0011, 8);
      /* the shavings that would have been the light */
      const r = rng(60);
      b.use(steel(), '#e8eef4');
      for (let i = 0; i < 26; i++) {
        const p: number[][] = [];
        let a = r() * TAU,
          y = r.r(0.026, 0.05);
        for (let j = 0; j < 7; j++) {
          a += r.r(-1.4, 1.4);
          y = Math.min(0.054, Math.max(0.024, y + r.r(-0.009, 0.009)));
          const R = r.r(0.002, 0.0125) * Math.sin(((y - 0.018) / 0.042) * Math.PI) ** 0.5;
          p.push([Math.sin(a) * R, y, Math.cos(a) * R]);
        }
        b.tube(p, 0.00016, 3, false);
      }
      b.use(steel(), '#a8a49a').bar(0.002, 0.018, 0, 0.003, 0.03, 0, 0.0004, 4).bar(-0.002, 0.018, 0, -0.003, 0.03, 0, 0.0004, 4);
      b.use(mat(null, { rough: 0.05, color: '#cfe4ff', transparent: true, opacity: 0.3, env: 2.2, key: 'bl bulb' }), '#ffffff');
      b.lathe(
        0,
        0.0165,
        0,
        [
          [0.0074, 0],
          [0.0078, 0.004],
          [0.0115, 0.0105],
          [0.0158, 0.019],
          [0.0166, 0.026],
          [0.0146, 0.034],
          [0.0088, 0.0402],
          [0.003, 0.0424],
          [0, 0.0426],
        ],
        30,
      );
      /* a blue spot: it means the bulb is still good */
      b.use(gloss(), '#3f6ac0').sphere(0.0118, 0.044, 0.0088, 0.0021, 0.0021, 0.0021, 10, 8);
    },
  },
  'keep-1961': {
    model: (b) => {
      const head = grain('mallet', '#a8743c', '#4a2c12', 61);
      b.push().t(0, 0.022, 0);
      /* the head is long and thin, and slotted, so that it rings */
      b.push().rz(Math.PI / 2);
      b.use(head);
      b.surf(
        24,
        10,
        (u, v) => {
          const a = u * TAU,
            y = (v - 0.5) * 0.31,
            R = 0.0205 - 0.0028 * Math.cos(v * TAU) * 0.6;
          return [Math.sin(a) * R, y, Math.cos(a) * R];
        },
        { closed: true, us: 1, vs: 1 },
      );
      b.use(wood(), '#7a5226').cyl(0, 0.155, 0, 0.0188, 0.0188, 0.0005, 24).push().rx(Math.PI).cyl(0, 0.155, 0, 0.0188, 0.0188, 0.0005, 24).pop();
      b.use(steel(), '#6a6058');
      for (const y of [0.132, -0.146, 0.034, -0.048])
        b.cyl(0, y, 0, 0.0226, 0.0226, 0.014, 26, { cap: false }).cyl(0, y, 0, 0.0226, 0.0226, 0.0002, 26);
      b.pop();
      b.use(dull(), '#2a1a0e');
      for (const s of [1, -1]) b.box(s * 0.09, -0.021, 0, 0.062, 0.042, 0.0035);
      const name = label(
        'mallet name',
        512,
        80,
        (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.globalAlpha = 0.92;
          fit(g, 'A. HAUTALA', w / 2, h / 2 + 4, w * 0.94, 62, F.ov, 800);
        },
        { cut: true, decal: true },
      );
      for (const q of [0, Math.PI]) {
        b.push().rx(-0.25).ry(q);
        b.use(name, '#1c0e06').pic(0, 0.0, 0.0229, 0.068, 0.0112);
        b.pop();
      }
      /* the handle */
      b.push().rx(Math.PI / 2);
      b.use(grain('handle', '#b88a50', '#5a3a1a', 62));
      b.surf(
        14,
        12,
        (u, v) => {
          const a = u * TAU,
            R = 0.0092 + 0.0022 * Math.sin(v * 2.6 + 0.3) + (v > 0.94 ? -0.004 : 0);
          return [Math.sin(a) * R * 0.86, -0.026 + v * 0.4, Math.cos(a) * R];
        },
        { closed: true },
      );
      b.sphere(0, 0.374, 0, 0.0064, 0.004, 0.0074, 12, 8);
      b.pop();
      b.pop();
    },
    grip: { at: [0, 0.03, 0.03], tall: 0.27, rx: 0.5, ry: 0.35 },
    hear: () => mallet(),
  },
  'keep-1962': paper('1962', 330, 600, 0.142, (g, w, h) => {
    sheet(g, w, h, '#e4ecd8', { seed: 62, age: 0.5, spots: 3, cup: [0.76, 0.8, 0.2] });
    const c = '#2f6a4c';
    g.fillStyle = c;
    fit(g, 'Blue Heron', w / 2, 58, 250, 42, F.cap);
    print(g, 'GUEST CHECK', w / 2, 100, 18, c, 'center', 800);
    rule(g, 18, 116, w - 18, 116, c, 3);
    print(g, 'TABLE', 26, 142, 14, c, 'left', 700);
    print(g, 'SERVER', 180, 142, 14, c, 'left', 700);
    const p = { col: '#3c3a38', tool: 'pencil' as const, seed: 62, slant: 0.1, wild: 0.5 };
    scrawl(g, '4', 92, 158, 34, p);
    scrawl(g, 'R.A.', 250, 156, 24, p);
    rule(g, 18, 170, w - 18, 170, c, 2);
    ruled(g, w, h - 70, 222, 52, 'rgba(47,106,76,.35)', 2);
    rule(g, 62, 170, 62, h - 70, 'rgba(47,106,76,.4)', 2);
    rule(g, 252, 170, 252, h - 70, 'rgba(47,106,76,.4)', 2);
    scrawl(g, '1', 34, 266, 34, p);
    scrawl(g, 'pie', 84, 266, 36, p);
    scrawl(g, '2', 28, 318, 34, p);
    scrawl(g, 'forks', 84, 318, 36, p);
    print(g, 'Pay at the counter. No hurry.', w / 2, h - 34, 17, c, 'center', 600);
    trim(g, w, h, { torn: ['t'], seed: 8, bite: 0.01 });
  }),
  'keep-1963': paper('1963', 400, 600, 0.128, (g, w, h) => {
    sheet(g, w, h, '#f1ead6', { seed: 63, age: 0.7, wet: 0.4 });
    ruled(g, w, h, 104, 46);
    rule(g, 66, 0, 66, h, 'rgba(190,70,60,.45)', 2);
    const p = { col: '#2c4a7c', seed: 63, slant: 0.02, wild: 0.65 };
    scrawl(g, '555-0136', 84, 146, 46, { ...p, max: 280 });
    ringed(g, 224, 128, 160, 44, '#2c4a7c', 3, 2);
    /* she was going to, every day */
    ['call tomorrow', 'call tomorrow', 'call tomorrow'].forEach((t, i) => {
      const l = scrawl(g, t, 84, 286 + i * 46, 29, { ...p, seed: 63 + i });
      stroke(g, 78, 276 + i * 46, 92 + l, 272 + i * 46, '#2c4a7c', 3.4, i + 2, 2);
    });
    scrawl(g, 'call Sunday', 84, 424, 33, { ...p, seed: 67 });
    const holes: [number, number, number][] = [];
    for (let i = 0; i < 17; i++) holes.push([22 + (i * (w - 44)) / 16, 24, 7]);
    trim(g, w, h, { holes, r: 10 });
  }),
  'keep-1964': { model: (b) => fork(b), grip: { rx: 0.18, ry: 2.7 }, hear: () => ting(1320, 1.4) },
  'keep-1965': paper('1965', 440, 620, 0.152, (g, w, h) => {
    sheet(g, w, h, '#eee6cc', { seed: 65, age: 0.7, wet: 0.5 });
    ruled(g, w, h, 74, 43, 'rgba(90,120,90,.34)');
    rule(g, 92, 0, 92, h, 'rgba(90,120,90,.45)', 2);
    const p = { col: '#4a463e', tool: 'pencil' as const, seed: 65, slant: 0.12, wild: 0.3 };
    [
      ['9', 'Merganser, six'],
      ['11', 'Snow buntings. Early.'],
      ['14', 'Nothing. Good sandwich.'],
      ['19', 'Raven, one. Laughed.'],
      ['23', 'Loon, one.'],
      ['', 'On a roof?'],
    ].forEach(([d, t], i) => {
      const y = 116 + i * 43 + (i > 3 ? 43 : 0),
        big = i > 3;
      if (d) scrawl(g, d, 40, y - 2, 22, { ...p, align: 'center' });
      scrawl(g, t, 108, y - 2, big ? 31 : 23, { ...p, w: big ? 3.4 : undefined, max: 316 });
    });
    print(g, 'OCT.', 46, 52, 17, '#5a7a5a', 'center', 800);
    /* a roof, and somebody on it. She drew what she saw */
    const c = '#4a463e';
    stroke(g, 118, 572, 250, 470, c, 3, 4);
    stroke(g, 250, 470, 396, 572, c, 3, 5);
    for (let i = 0; i < 6; i++) stroke(g, 142 + i * 20, 566 - i * 13, 368 - i * 19, 566 - i * 13, 'rgba(74,70,62,.4)', 1.6, i + 9);
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(252, 456, 34, 12, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(284, 430, 11, 8, 0.1, 0, TAU);
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = c;
    g.beginPath();
    g.moveTo(276, 452);
    g.quadraticCurveTo(290, 444, 280, 430);
    g.stroke();
    stroke(g, 292, 430, 314, 433, c, 4, 3, 0.2);
    scrawl(g, '?', 336, 452, 40, p);
    trim(g, w, h, { r: 14 });
  }),
  'keep-1966': paper('1966', 380, 640, 0.19, (g, w, h) => {
    sheet(g, w, h, '#c8a678', { seed: 66, age: 1, foldsX: [0.5], folds: [0.5], cup: [0.24, 0.86, 0.17] });
    const c = '#2a201a',
      p = { col: c, tool: 'grease' as const, seed: 66, slant: 0.05, wild: 0.7, w: 4.4 };
    ['Slow one', 'Polka', 'Polka, quicker', "Bride's mother", 'Schottische', 'Hats', 'Polka. LAST ONE', 'No it was not'].forEach((t, i) => {
      const l = scrawl(g, t, 44, 88 + i * 58, 33, { ...p, seed: 66 + (i % 3), max: 300 });
      stroke(g, 34, 74 + i * 58, 58 + l, 70 + i * 58, c, 5, i + 3, 2);
    });
    scrawl(g, 'LAST WALTZ', 44, 588, 40, { ...p, max: 300 });
    trim(g, w, h, { torn: ['t', 'r'], seed: 6, bite: 0.03 });
  }),
  'keep-1967': paper('1967', 700, 300, 0.058, (g, w, h) => {
    sheet(g, w, h, '#ecdcae', { seed: 67, age: 0.6, foldsX: [0.42] });
    g.save();
    g.globalAlpha = 0.14;
    for (let i = -10; i < 60; i++) rule(g, i * 16, 0, i * 16 + 80, h, '#7a2e24', 2);
    g.restore();
    const c = '#7a2e24';
    g.strokeStyle = c;
    g.lineWidth = 4;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = c;
    fit(g, 'TAMARACK STAGES', 212, 58, 340, 36, F.cap);
    print(g, 'FROM', 38, 116, 16, c);
    print(g, 'TO', 38, 188, 16, c);
    type(g, 'Milwaukee, Wis.', 38, 148, 28, '#2a2620', 'left', 700);
    type(g, 'Marrow, Mich.', 38, 220, 28, '#2a2620', 'left', 700);
    print(g, 'KEEP THIS HALF', 38, 262, 15, c, 'left', 600);
    rule(g, 428, 30, 428, h - 30, c, 3);
    print(g, 'ONE WAY', 556, 104, 54, c, 'center', 800);
    print(g, 'NOT GOOD FOR RETURN', 556, 136, 17, c, 'center', 700);
    g.save();
    g.translate(556, 206);
    g.rotate(-0.09);
    g.globalAlpha = 0.8;
    g.strokeStyle = '#2f3f7a';
    g.lineWidth = 4;
    g.strokeRect(-98, -30, 196, 56);
    print(g, 'OCT 27 1967', 0, 10, 30, '#2f3f7a', 'center', 800);
    g.restore();
    trim(g, w, h, { holes: [[404, 60, 12]], torn: ['l'], seed: 5, bite: 0.03 });
  }),
  'keep-1968': { model: (b) => ribbon(b, '#a8261c', '#7c1812', 'SECOND', 'MARROW FAIR 1957') },
  'keep-1969': paper('1969', 300, 580, 0.134, (g, w, h) => {
    sheet(g, w, h, '#dcb87c', { seed: 69, age: 0.9, spots: 4 });
    const c = '#3a2a1c';
    g.fillStyle = '#b8864a';
    g.beginPath();
    g.arc(w / 2, 46, 28, 0, TAU);
    g.fill();
    fit(g, 'D. KEMPPAINEN', w / 2, 100, 250, 30, F.ov, 800);
    g.fillStyle = c;
    fit(g, 'D. KEMPPAINEN', w / 2, 100, 250, 30, F.ov, 800);
    print(g, 'Television. We come to you.', w / 2, 134, 17, c, 'center', 600);
    const p = { col: '#22314e', seed: 69, slant: 0.14, wild: 0.6, max: 240 };
    [
      ['SET OF', 'O. Brandt'],
      ['COMPLAINT', 'somebody in it'],
      ['FOUND', 'somebody in it'],
      ['CHARGE', 'none'],
    ].forEach(([a, t], i) => {
      const y = 176 + i * 98;
      rule(g, 22, y - 26, w - 22, y - 26, c, 1.6);
      print(g, a, 26, y - 4, 16, c, 'left', 700);
      scrawl(g, t, 32, y + 48, 34, { ...p, seed: 69 + i });
    });
    trim(g, w, h, { holes: [[w / 2, 46, 11]] });
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const s of [0, 1]) {
      g.beginPath();
      g.moveTo(s * w, 0);
      g.lineTo(s ? w - 62 : 62, 0);
      g.lineTo(s * w, 62);
      g.fill();
    }
    g.restore();
  }),
  'keep-1970': { model: (b) => stick(b), grip: { at: [0, 1.02, 0], tall: 0.44, rx: 0.12, ry: 0.2 } },
  'keep-1971': {
    model: (b) => {
      if (made(b, 'chime', { n: [0, 1, 0], up: [0, 0, -1] })) return;
      b.use(gloss(), '#2f5a50').box(0, 0, 0, 0.13, 0.018, 0.09, { r: 0.004 });
      b.use(brass(), '#c9a24a').cyl(0.03, 0.018, 0, 0.012, 0.012, 0.004, 20);
      b.use(gloss(), '#efe6d0').cyl(0.03, 0.022, 0, 0.007, 0.007, 0.003, 18);
    },
    /* the five notes. There is somebody at the door */
    hear: () => five({ gap: 0.3, v: 0.16, up: 0 }),
  },
  'keep-1972': paper('1972', 480, 680, 0.204, (g, w, h) => {
    sheet(g, w, h, '#f2d8d0', { seed: 72, age: 0.8, folds: [0.5] });
    const c = '#3a3a5a';
    g.fillStyle = c;
    fit(g, 'LUDLOW & DAUGHTERS', w / 2, 58, 410, 38, F.cap);
    print(g, 'Chairs, folding and otherwise', w / 2, 92, 20, c, 'center', 600);
    rule(g, 26, 112, w - 26, 112, c, 3);
    print(g, 'DELIVER TO', 30, 142, 16, c);
    type(g, 'Vista Theater, T. Ruiz', 30, 176, 27, '#2a2620', 'left', 700);
    type(g, 'Main Street, Marrow', 30, 208, 27);
    rule(g, 26, 232, w - 26, 232, c, 2);
    type(g, '36', 34, 306, 62, '#2a2620', 'left', 700);
    type(g, 'folding chairs', 132, 286, 31, '#2a2620', 'left', 700);
    type(g, 'oak, stacked', 132, 318, 25);
    rule(g, 26, 350, w - 26, 350, c, 2);
    print(g, 'DRIVER', 30, 380, 16, c);
    scrawl(g, 'V. Stroud', 40, 424, 34, { col: '#22314e', seed: 72, wild: 0.8, slant: 0.2 });
    print(g, 'DATE', 300, 380, 16, c);
    type(g, 'Oct 27 72', 300, 422, 27);
    rule(g, 26, 452, w - 26, 452, c, 2);
    print(g, 'RECEIVED IN GOOD ORDER BY', 30, 482, 16, c);
    /* and here is nothing */
    rule(g, 40, 566, w - 40, 566, c, 2);
    print(g, 'Sign here', w / 2, 590, 16, c, 'center', 600);
    print(g, 'No. 1036', w - 30, 650, 22, '#a8322a', 'right', 800);
    trim(g, w, h, { holes: [[w * 0.53, 262, 9]], torn: ['t'], seed: 12, bite: 0.012 });
  }),
  'keep-1973': paper('1973', 400, 660, 0.168, (g, w, h) => {
    sheet(g, w, h, '#efe9d4', { seed: 73, age: 0.6, folds: [0.33, 0.66] });
    ruled(g, w, h, 88, 48);
    const p = { col: '#23407c', seed: 73, slant: 0.1, wild: 0.8 };
    scrawl(g, 'EVENINGS', 40, 58, 30, { ...p, wild: 0.4 });
    ['Halvorsen', 'Brandt (NOT on step)', 'Lund', 'Karvonen x2', 'Pelto', 'Rinne (dog)', 'Sippola', 'Maki', 'Kivela, back door', 'Aho'].forEach(
      (t, i) => {
        scrawl(g, `${i + 1}`, 34, 128 + i * 48, 22, { ...p, align: 'center' });
        scrawl(g, t, 66, 128 + i * 48, 26, { ...p, seed: 73 + (i % 2), max: 300 });
      },
    );
    /* not her pen, not her hand, and not in a hurry */
    scrawl(g, '11', 34, 610, 24, { col: '#1a1814', seed: 5, wild: 0, slant: 0, align: 'center' });
    scrawl(g, 'And us, please.', 66, 610, 30, { col: '#1a1814', seed: 5, wild: 0, slant: 0, max: 300 });
    trim(g, w, h, { torn: ['t'], seed: 3, bite: 0.014 });
  }),
  'keep-1974': {
    model: (b) => {
      b.use(steel(), '#8a8478');
      /* a big plain county key, and a ring */
      b.push().rz(0.12);
      b.use(steel(), '#7c766c').cyl(0, 0.046, 0, 0.0001, 0.0001, 0.0001, 4);
      b.tube(
        Array.from({ length: 23 }, (_, i) => [Math.sin((i / 22) * TAU) * 0.0115, 0.066 + Math.cos((i / 22) * TAU) * 0.0125, 0]),
        0.0029,
        9,
      );
      b.box(0, 0.002, 0, 0.0062, 0.053, 0.0034, { r: 0.0012 });
      for (const [y, l] of [
        [0.003, 0.0095],
        [0.0095, 0.007],
        [0.0155, 0.0095],
        [0.022, 0.0055],
      ])
        b.box(0.003 + l / 2, y, 0, l, 0.0042, 0.0026, { r: 0.0006 });
      b.pop();
      b.use(steel(), '#a8a298');
      b.tube(
        Array.from({ length: 31 }, (_, i) => [
          0.004 + Math.sin((i / 30) * TAU) * 0.013,
          0.079 + Math.cos((i / 30) * TAU) * 0.012,
          0.004 * Math.sin((i / 30) * TAU),
        ]),
        0.0011,
        6,
      );
      /* the tag */
      const t = label('key tag', 420, 260, (g, w, h) => {
        sheet(g, w, h, '#d9c08c', { seed: 74, age: 1, spots: 5, wet: 0.4 });
        g.strokeStyle = '#6a4a2a';
        g.lineWidth = 7;
        g.strokeRect(8, 8, w - 16, h - 16);
        const p = { col: '#2a1c14', tool: 'grease' as const, seed: 74, wild: 0.5, slant: 0, align: 'center' as const, w: 6 };
        print(g, 'COUNTY ROADS · PLOW 1', w / 2 + 12, 52, 21, '#6a4a2a', 'center', 800);
        scrawl(g, 'BRING HER', w / 2 + 8, 118, 40, { ...p, max: 330 });
        scrawl(g, 'BACK WITH', w / 2 + 8, 174, 40, { ...p, max: 330 });
        scrawl(g, 'GAS IN', w / 2 + 8, 230, 40, { ...p, max: 330 });
      });
      b.push().t(0.031, 0.034, 0.003).rz(-0.1);
      b.use(dull(), '#b89a64').box(0, 0, 0, 0.064, 0.0396, 0.0014, { r: 0.0004 });
      b.use(t).pic(0, 0.0198, 0.0009, 0.0632, 0.0388);
      b.push().ry(Math.PI).pic(0, 0.0198, 0.0009, 0.0632, 0.0388).pop();
      b.pop();
      b.use(dull(), '#c8b48c').tube(
        [
          [0.006, 0.0672, 0.002],
          [0.012, 0.062, 0.006],
          [0.0052, 0.052, 0.004],
        ],
        0.0009,
        5,
      );
    },
    grip: { rx: 0.05, ry: -0.3 },
  },
  'keep-1975': { model: (b) => eggBox(b), grip: { rx: 0.62, ry: 0.15 }, hear: () => rattle(900, 4) },
  'keep-1976': { model: (b) => brush(b), grip: { rx: 0.1 } },
  'keep-1977': paper('1977', 600, 380, 0.078, (g, w, h) => {
    sheet(g, w, h, '#f5efde', { seed: 77, age: 0.4, spots: 1 });
    g.strokeStyle = '#a83a4c';
    g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = '#a83a4c';
    fit(g, 'Gloria Hedman, Caller', w / 2, 66, 470, 36, F.cap);
    print(g, 'Squares, rounds, and people who have never danced', w / 2, 102, 18, '#6a5a4a', 'center', 600);
    type(g, 'Bow to your partner.', w / 2, 182, 36, '#2a2620', 'center', 700);
    type(g, 'Left hand to your neighbor.', w / 2, 240, 32, '#2a2620', 'center', 700);
    type(g, 'Everybody home.', w / 2, 298, 36, '#2a2620', 'center', 700);
    stroke(g, 168, 314, 434, 310, '#c03a2c', 4, 3, 2);
    trim(g, w, h, { holes: [[w / 2, 32, 4]] });
  }),
  'keep-1978': paper('1978', 520, 700, 0.236, (g, w, h) => {
    sheet(g, w, h, '#f3eedd', { seed: 78, age: 0.4, folds: [0.5], foldsX: [0.5], wet: 0.3 });
    const c = '#b0402c';
    g.fillStyle = c;
    fit(g, '26 MILES FOR THE HEART MACHINE', w / 2, 46, 470, 32, F.ov, 800);
    print(g, 'Marrow Clinic. Every cent goes in it.', w / 2, 78, 19, '#4a443a', 'center', 600);
    print(g, 'RUNNER', 28, 120, 16, c);
    const p = { col: '#22314e', seed: 78, wild: 0.6, slant: 0.05 };
    scrawl(g, 'Pete Dombrowski', 116, 122, 28, p);
    rule(g, 24, 140, w - 24, 140, c, 3);
    [
      ['Blue Heron', '25¢'],
      ['Halvorsens', '5¢'],
      ['C. Whitlock', '5¢'],
      ['Tess Abad', '10¢'],
    ].forEach(([a, k], i) => {
      const y = 186 + i * 52;
      scrawl(g, a, 34, y, 27, { col: ['#2b3f78', '#2a2620', '#22314e', '#7a2a5a'][i], seed: 80 + i, wild: 0.5, slant: i * 0.06, w: 2.6 });
      type(g, k, 372, y, 28, '#2a2620', 'left', 700);
      rule(g, 24, y + 14, w - 24, y + 14, 'rgba(176,64,44,.4)', 1.6);
    });
    print(g, 'a mile', w - 30, 168, 15, c, 'right', 600);
    print(g, 'MILES RUN', 28, 404, 17, c, 'left', 800);
    for (let i = 0; i < 27; i++) {
      const x = 30 + (i % 9) * 52,
        y = 422 + Math.floor(i / 9) * 62,
        own = i === 26;
      /* the last box is not printed: he drew it on */
      if (own) {
        const q = '#22314e';
        stroke(g, x, y, x + 40, y - 1, q, 3, 1);
        stroke(g, x + 40, y - 1, x + 41, y + 43, q, 3, 2);
        stroke(g, x + 41, y + 43, x + 1, y + 44, q, 3, 3);
        stroke(g, x + 1, y + 44, x, y, q, 3, 4);
      } else {
        g.strokeStyle = c;
        g.lineWidth = 2.4;
        g.strokeRect(x, y, 40, 44);
      }
      stroke(g, x + 8, y + 10, x + 33, y + 36, '#22314e', 4, i + 5);
      stroke(g, x + 33, y + 8, x + 8, y + 36, '#22314e', 4, i + 40);
    }
    scrawl(g, 'one more for luck', 296, 650, 24, { ...p, max: 200 });
    trim(g, w, h, { torn: ['b'], seed: 9, bite: 0.01 });
  }),
  'keep-1979': { model: (b) => dogTag(b), hear: () => ting(2900, 0.8, 0.07) },
  'keep-1980': paper('1980', 540, 700, 0.244, (g, w, h) => {
    sheet(g, w, h, '#e6ecdc', { seed: 88, age: 0.4, folds: [0.34, 0.67], wet: 0.4 });
    const c = '#2f5a6a';
    g.fillStyle = c;
    g.fillRect(0, 0, w, 74);
    print(g, 'COUNT OF PERSONS, 1980', 26, 34, 26, '#eef2e4', 'left', 800);
    print(g, 'Leave no line empty', 26, 60, 17, '#eef2e4', 'left', 600);
    const p = { col: '#22314e', seed: 81, wild: 0.35, slant: 0.1 };
    const row = (y: number, q: string, a: string, px = 32) => {
      print(g, q, 26, y, 17, c, 'left', 700);
      scrawl(g, a, 34, y + 48, px, { ...p, max: 470 });
      rule(g, 26, y + 62, w - 26, y + 62, c, 1.6);
    };
    row(112, '1. Address', 'Main Street, Marrow');
    print(g, '2. Persons at this address', 26, 204, 17, c, 'left', 700);
    scrawl(g, '31', 44, 296, 84, { ...p, w: 7 });
    /* she got to the last box and stood there a moment */
    scrawl(g, '30', 236, 286, 40, { ...p, alpha: 0.75 });
    stroke(g, 224, 270, 306, 262, '#22314e', 4, 3, 2);
    rule(g, 26, 316, w - 26, 316, c, 1.6);
    print(g, '3. Do they intend to remain?', 26, 344, 17, c, 'left', 700);
    for (const [i, t] of ['Yes', 'No', 'They did not say'].entries()) {
      const x = 34 + [0, 118, 224][i];
      g.strokeStyle = c;
      g.lineWidth = 2.4;
      g.strokeRect(x, 362, 28, 28);
      print(g, t, x + 40, 384, 21, '#2a2620', 'left', 600);
    }
    stroke(g, 262, 366, 282, 388, '#22314e', 4, 7);
    stroke(g, 284, 364, 260, 388, '#22314e', 4, 8);
    rule(g, 26, 410, w - 26, 410, c, 1.6);
    row(444, 'Counted by', 'Nancy Ojala');
    row(540, 'If found, telephone', '555-0180  (my mother)', 30);
    print(g, 'This form is the property of people who like to know.', 26, 656, 16, c, 'left', 600);
    trim(g, w, h, { torn: ['l'], seed: 14, bite: 0.01 });
  }),
  'keep-1981': paper('1981', 760, 110, 0.0128, (g, w, h) => {
    const r = rng(81);
    g.fillStyle = '#a8261c';
    g.fillRect(0, 0, w, h);
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, 'rgba(255,255,255,.28)');
    q.addColorStop(0.16, 'rgba(255,255,255,0)');
    q.addColorStop(1, 'rgba(40,0,0,.3)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    /* pressed from behind: the plastic turns white where it is bent */
    [...'DOORSTEP'].forEach((c, i) => {
      const x = 64 + i * 90,
        y = h / 2 + 3 + r.r(-2.5, 2.5);
      g.save();
      g.translate(x, y);
      g.rotate(r.r(-0.025, 0.025));
      g.font = `800 74px ${F.ov}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(60,0,0,.5)';
      g.fillText(c, 2.5, 4);
      g.fillStyle = '#f4ece2';
      g.shadowColor = 'rgba(255,240,230,.8)';
      g.shadowBlur = 5;
      g.fillText(c, 0, 0);
      g.restore();
    });
    trim(g, w, h, { r: 5 });
  }),
  'keep-1982': paper('1982', 620, 640, 0.25, (g, w, h) => {
    const r = rng(82);
    sheet(g, w, h, '#e9e2cc', { seed: 82, age: 0.6, foldsX: [0.5], folds: [0.5] });
    const X = w / 2,
      Y = 300,
      R = 268;
    g.fillStyle = '#1d2f52';
    g.beginPath();
    g.arc(X, Y, R, 0, TAU);
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(200,214,236,.24)';
    g.lineWidth = 1.4;
    for (const k of [0.33, 0.66]) {
      g.beginPath();
      g.arc(X, Y - 40, R * k, 0, TAU);
      g.stroke();
    }
    for (let i = 0; i < 12; i++)
      rule(g, X, Y - 40, X + Math.cos((i * TAU) / 12) * R * 1.4, Y - 40 + Math.sin((i * TAU) / 12) * R * 1.4, 'rgba(200,214,236,.16)', 1.2);
    const star = (x: number, y: number, k: number) => {
      g.fillStyle = '#f4f0e0';
      g.beginPath();
      g.arc(x, y, k, 0, TAU);
      g.fill();
    };
    /* shapes nobody has named, joined up the way he taught them to the fourth grade */
    const fig: [string, number[][], number, number][] = [
      [
        'The Plow',
        [
          [0, 0],
          [46, 12],
          [92, 8],
          [130, 34],
          [122, 78],
          [78, 70],
        ],
        90,
        116,
      ],
      [
        'Ladder',
        [
          [0, 0],
          [14, 56],
          [30, 112],
          [58, 102],
          [42, 46],
          [28, -8],
        ],
        398,
        92,
      ],
      [
        'Man With Hat',
        [
          [0, 0],
          [34, -26],
          [70, -4],
          [58, 40],
          [84, 86],
          [10, 84],
          [24, 38],
        ],
        128,
        262,
      ],
      [
        'The Pasty',
        [
          [0, 0],
          [38, -26],
          [84, -22],
          [112, 6],
          [56, 14],
        ],
        386,
        268,
      ],
    ];
    for (const [t, l, x, y] of fig) {
      l.forEach((q, i) => i && rule(g, x + l[i - 1][0], y + l[i - 1][1], x + q[0], y + q[1], 'rgba(214,226,246,.55)', 1.6));
      l.forEach((q) => star(x + q[0], y + q[1], r.r(3, 5.2)));
      print(g, t, x + l[0][0] - 4, y + l[0][1] - 14, 16, '#c8d4ea', 'left', 600);
    }
    for (let i = 0; i < 130; i++) star(r.r(40, w - 40), r.r(30, 430), r.r(0.6, 2));
    /* everything below this line is the lake */
    g.fillStyle = '#101b30';
    g.fillRect(0, 442, w, 200);
    rule(g, 0, 442, w, 442, 'rgba(214,226,246,.8)', 2.4);
    g.restore();
    print(g, 'LAKE', 146, 478, 18, '#8a9ab8', 'left', 700);
    const pc = '#f0b03a';
    star(330, 502, 6);
    ringed(g, 330, 502, 30, 26, pc, 4, 4);
    scrawl(g, '?', 372, 520, 42, { col: pc, tool: 'grease', seed: 82, w: 5 });
    print(g, 'OCTOBER, 10 P.M., FACING NORTH', X, 602, 19, '#2a2620', 'center', 700);
    scrawl(g, 'T. Achterberg', w - 34, 630, 18, { col: '#22314e', seed: 82, align: 'right', slant: 0.2, w: 2 });
    trim(g, w, h, { r: 6 });
  }),
  'keep-1983': { model: (b) => shoe(b), grip: { rx: 0.32, ry: -0.9 } },
  'keep-1984': {
    model: (b) => {
      if (made(b, 'badge', { n: [0, 1, 0], up: [0, 0, -1] })) return;
      b.use(gloss(), '#e4e6e0').box(0, 0, 0, 0.074, 0.025, 0.0036, { r: 0.0012 });
      b.use(
        label('badge', 512, 170, (g, w) => {
          g.fillStyle = '#eef0ea';
          g.fillRect(0, 0, w, 170);
          print(g, 'L. MAKI, R.N.', w / 2, 90, 62, '#1d4a5c', 'center', 800);
          print(g, 'MARROW CLINIC', w / 2, 142, 32, '#4a6a70', 'center', 700);
        }),
      ).pic(0, 0.0125, 0.0019, 0.071, 0.0232);
    },
    grip: { rx: 0.05, ry: -0.35 },
  },
  'keep-1985': {
    model: (b) => {
      if (made(b, 'tin', { lie: true, act: true })) return;
      b.use(steel(), '#7f8c84').box(0, 0, 0, 0.128, 0.034, 0.09, { r: 0.007 });
      b.use(dull(), '#c8a870').box(0, 0.034, 0, 0.094, 0.018, 0.068, { r: 0.004 });
    },
    grip: { rx: 0.62, ry: 0.35 },
  },
};

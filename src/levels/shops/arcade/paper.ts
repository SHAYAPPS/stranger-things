// Everything painted, printed, taped up or written by hand in the Quarter Moon: one sheet, and a carpet.
import * as THREE from 'three';
import { mat } from '../../../gfx/materials';
import { canvasTex } from '../../../gfx/textures';
import { F, fit } from '../../../kit/signs';
import { canvas, PI, rng, TAU } from '../../../core/util';
import { CABINETS } from '../../../play/arcade';
import { scores } from '../../../play/state';
import { at, box, cut, disc, fade, house, ink, ring, shine, small, title, wash, type G } from '../reel/draw';
import { card, sheet, tag, type Cell, type Day, type Pt } from '../common-b';
import { wrapText } from '../leaf';
import { KINDS } from './cabs';
// ---- the sides of the machines: 160 units wide, 370 high, the front on the right hand
const side =
  (seed: number, f: (g: G, H: number) => void): Pt =>
  (g, w, h) => {
    const k = w / 160,
      H = h / k,
      r = rng(seed * 13 + 1);
    g.save();
    g.scale(k, k);
    f(g, H);
    /* knees, shoes and a floor polisher */
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = r.r(0.08, 0.3);
      box(g, r() < 0.6 ? '#0a0a0c' : '#b8a890', r.r(10, 150), H - r.r(2, 40), r.r(3, 22), r.r(0.5, 1.6));
    }
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = r.r(0.08, 0.26);
      const x = r.r(10, 150),
        y = r.r(20, H - 20);
      ink(g, '#e8e0d0', 0.4, `M${x},${y} l${r.r(-14, 14)},${r.r(-10, 22)}`);
    }
    g.globalAlpha = 1;
    g.restore();
  };
const moth = (g: G, x: number, y: number, s: number, rot: number, c: string, d: string) =>
  at(
    g,
    x,
    y,
    s,
    () => {
      cut(
        g,
        c,
        'M0,-2 C4,-11 15,-12 14,-5 C13,1 6,2 0,2Z M0,-2 C-4,-11 -15,-12 -14,-5 C-13,1 -6,2 0,2Z M0,0 C7,0 10,6 6,9 C3,9 1,6 0,3Z M0,0 C-7,0 -10,6 -6,9 C-3,9 -1,6 0,3Z',
      );
      disc(g, d, 0, 0.5, 1.4, 5);
      disc(g, d, 8.6, -5.4, 1.5);
      disc(g, d, -8.6, -5.4, 1.5);
      ink(g, d, 0.5, 'M0,-4 L-2.6,-9 M0,-4 L2.6,-9');
    },
    rot,
  );
const SIDES: ((g: G, H: number) => void)[] = [
  /* Moth Run */
  (g, H) => {
    wash(g, fade(g, ['#0c1530', '#16264c', '#28467a'], 0, 0, 0, H), 0, 0, 160, H);
    shine(g, 96, 96, 150, '#ffc860', 0.95);
    shine(g, 96, 96, 60, '#fff2c8', 0.9);
    box(g, '#5a4632', 86, 44, 20, 20, 2);
    for (let i = 0; i < 4; i++) box(g, i & 1 ? '#7a6248' : '#3e2f22', 85, 46 + i * 4.6, 22, 2.4, 1);
    cut(g, '#fff6d4', 'M86,64 Q70,80 70,96 A26,26 0 0 0 122,96 Q122,80 106,64Z');
    ink(g, '#e08a2a', 1.6, 'M90,66 L84,92 L91,84 L96,94 L101,84 L108,92 L102,66');
    const r = rng(12);
    for (let i = 0; i < 34; i++) {
      const k = i / 34,
        a = i * 1.32,
        R = 34 + k * 210,
        x = 96 + Math.cos(a) * R * 0.52,
        y = 96 + Math.sin(a) * R * 0.3 + k * 176;
      moth(g, x, y, 0.42 + k * 1.15, a + r.r(-0.6, 0.6), ['#f6e2b0', '#d8a45c', '#a87440'][i % 3], '#3a2114');
    }
    for (let i = 0; i < 6; i++) house(g, 12 + i * 29, H - 2, 0.34 + (i % 3) * 0.05, '#0a1126', '#070c1c', i % 2 ? '#ffc860' : '#14203e');
  },
  /* Muskie Patrol */
  (g, H) => {
    wash(g, fade(g, ['#3a2440', '#a84a3a', '#f2b45c'], 0, 0, 0, 118), 0, 0, 160, 118);
    disc(g, '#ffe6a0', 118, 92, 17);
    cut(g, '#1c2c30', 'M0,118 L0,104 L10,96 L18,106 L30,92 L42,106 L58,98 L70,108 L96,103 L120,110 L160,104 L160,118Z');
    wash(g, fade(g, ['#3f8a80', '#1f5a62', '#0c2632', '#071720'], 0, 116, 0, H), 0, 116, 160, H - 116);
    for (let i = 0; i < 16; i++) box(g, 'rgba(255,220,150,.35)', ((i * 47) % 150) - 4, 121 + i * 3.2, 14 + (i % 4) * 7, 1);
    /* the boat, very small, and its lamp */
    cut(g, 'rgba(255,240,170,.28)', 'M62,112 L20,330 L104,330Z');
    cut(g, '#f0ead8', 'M34,108 L92,108 L84,120 L42,120Z');
    box(g, '#c8d4d0', 52, 95, 18, 13, 1);
    box(g, '#2a4a5a', 55, 98, 12, 6);
    ink(g, '#d8d8d0', 1, 'M61,95 L61,80');
    disc(g, '#5a9aff', 61, 79, 2.6);
    /* the fish, very large, and it has all the time in the world */
    at(
      g,
      94,
      236,
      1,
      () => {
        cut(
          g,
          fade(g, ['#3c5a2a', '#8aa04a', '#e6e2ae'], -40, 0, 44, 0),
          'M-4,-112 C-20,-96 -34,-70 -38,-30 C-40,16 -34,60 -18,88 L-40,122 C-20,116 -8,112 0,106 C10,112 24,116 42,122 L16,88 C30,58 36,14 32,-30 C28,-70 16,-98 -4,-112Z',
        );
        g.globalAlpha = 0.55;
        for (let i = 0; i < 9; i++) ink(g, '#2c4420', 5, `M-35,${-44 + i * 14} q18,-6 30,4`);
        g.globalAlpha = 1;
        cut(g, '#c0603a', 'M-37,44 L-58,70 L-32,66Z M31,44 L54,70 L28,66Z');
        ink(g, '#1c2c14', 1.8, 'M-14,-104 Q-26,-78 -22,-66');
        disc(g, '#ffe9a0', -8, -76, 7.5);
        disc(g, '#101410', -6, -77, 3.6);
        disc(g, '#ffffff', -4.8, -78.6, 1);
        ink(g, '#22341a', 2.4, 'M-18,-84 Q-8,-90 2,-83');
      },
      -0.14,
    );
    for (let i = 0; i < 12; i++) ring(g, 'rgba(220,245,235,.6)', 1, 118 + Math.sin(i * 1.7) * 9, 150 + i * 13, 1.5 + (i % 4));
  },
  /* Copper Cage */
  (g, H) => {
    wash(g, fade(g, ['#5a3c30', '#38241f', '#1c1214'], 0, 0, 0, H), 0, 0, 160, H);
    const r = rng(77);
    for (let i = 0; i < 90; i++) disc(g, r.pick(['#6e4c3c', '#2c1c1c', '#7e5a44', '#46302a']), r() * 160, r() * H, r.r(3, 13), r.r(2, 7));
    for (const [y, c, l] of [
      [70, '#3a9478', 9],
      [66, '#74dcb0', 3],
      [208, '#c8682e', 10],
      [203, '#ffb070', 3],
      [312, '#3a9478', 8],
      [309, '#74dcb0', 2.5],
    ] as [number, string, number][]) {
      let d = `M-4,${y}`;
      for (let i = 0; i <= 16; i++) d += ` L${i * 10.6},${y + Math.sin(i * 1.4 + y) * 9 - i * 1.2}`;
      ink(g, c, l, d);
    }
    box(g, '#0a0608', 58, -4, 66, H + 8);
    for (let i = 0; i < 25; i++) {
      box(g, '#7a5236', 50, i * 15, 82, 4);
      box(g, '#3a241a', 50, i * 15 + 4, 82, 1.6);
    }
    box(g, '#c8c4bc', 90, -4, 2, 150);
    shine(g, 91, 196, 84, '#ffc470', 0.9);
    cut(g, '#9a968e', 'M60,158 L91,138 L122,158Z');
    box(g, 'rgba(255,214,130,.5)', 64, 158, 54, 74);
    /* three men and a lunch */
    for (const [x, h] of [
      [76, 50],
      [92, 56],
      [107, 48],
    ]) {
      box(g, '#1a1010', x - 6, 232 - h * 0.76, 12, h * 0.76, 3);
      disc(g, '#1a1010', x, 232 - h * 0.86, 5);
      cut(g, '#1a1010', `M${x - 7},${232 - h * 0.9} Q${x},${232 - h * 1.14} ${x + 7},${232 - h * 0.9}Z`);
      disc(g, '#fff6d0', x + 2, 232 - h * 0.97, 2.2);
    }
    box(g, '#1a1010', 111, 214, 9, 6, 1);
    for (let i = 0; i <= 7; i++) box(g, '#c8c4bc', 63 + i * 7.6, 158, 1.8, 76);
    box(g, '#c8c4bc', 60, 232, 62, 5);
    for (let i = 1; i < 5; i++) small(g, String(i * 400), 142, i * 74 + 6, 24, 9, '#e8c89a', F.ov, 800);
  },
  /* Rural Route */
  (g, H) => {
    wash(g, fade(g, ['#0e1838', '#1f3268', '#34508e'], 0, 0, 0, H), 0, 0, 160, H);
    const r = rng(9);
    for (let i = 0; i < 60; i++) disc(g, '#dfe8ff', r() * 160, r() * H * 0.7, r.r(0.3, 1));
    /* hill behind hill, and on every hill somebody who is up, or not */
    for (let i = 0; i < 6; i++) {
      const y = 92 + i * 52,
        x = [112, 46, 104, 58, 116, 50][i],
        on = i !== 1 && i !== 4,
        s = 0.5 + i * 0.09;
      g.fillStyle = ['#2c4680', '#263d72', '#203464', '#1a2b56', '#142248', '#0e193a'][i];
      g.beginPath();
      g.moveTo(-4, H);
      for (let u = -4; u <= 164; u += 6) g.lineTo(u, y + 16 - 18 * Math.cos((u - x) * 0.026));
      g.lineTo(164, H);
      g.fill();
      if (on) shine(g, x, y - 12 * s, 44 * s, '#ffd27a', 0.8);
      house(g, x, y + 2, s, '#0c1530', '#080e22', on ? '#ffdf90' : '#1c2c58');
      ink(g, '#0a1228', 1.8 * s, `M${x + 34 * s},${y + 6} l0,${-13 * s}`);
      box(g, '#c8ccd0', x + 28 * s, y + 6 - 20 * s, 13 * s, 7 * s, 2);
      box(g, '#e0483e', x + 40 * s, y + 6 - 26 * s, 1.6 * s, 9 * s);
    }
    /* the mail, on its way by itself */
    for (let i = 0; i < 11; i++) {
      const x = 140 - i * 11 + r.r(-5, 5),
        y = 30 + i * 28 + r.r(-9, 9);
      at(
        g,
        x,
        y,
        0.7 + (i % 3) * 0.2,
        () => {
          box(g, '#f8f0dc', -11, -7, 22, 14, 1);
          ink(g, '#b8a888', 0.9, 'M-11,-6.5 L0,2 L11,-6.5');
          box(g, '#d8483e', 5, -5, 4, 4);
        },
        r.r(-0.6, 0.6),
      );
    }
    for (let i = 0; i < 24; i++) {
      cut(g, i & 1 ? '#d8403c' : '#f6f1e2', `M150,${i * 16} l12,-7 l0,16 l-12,7Z`);
    }
  },
  /* Loon Dive: real imitation walnut */
  (g, H) => {
    wash(g, '#6a4428', 0, 0, 160, H);
    const r = rng(31);
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = r.r(0.1, 0.4);
      const x = r() * 164;
      ink(
        g,
        r() < 0.6 ? '#3e2414' : '#94683e',
        r.r(0.5, 2),
        `M${x},-4 C${x + r.r(-6, 6)},${H * 0.3} ${x + r.r(-9, 9)},${H * 0.6} ${x + r.r(-6, 6)},${H + 4}`,
      );
    }
    g.globalAlpha = 1;
    /* stripes that were very modern once */
    for (const [d, c] of [
      [0, '#f0e6cc'],
      [13, '#e8913a'],
      [26, '#2f8a92'],
      [39, '#12404c'],
    ] as [number, string][])
      ink(g, c, 11, `M${-10},${60 + d} C60,${60 + d} ${34 - d * 0.3},${190 + d} ${112 - d},${214 + d * 0.4} S${150 - d},${300} ${150 - d},${H + 8}`);
    disc(g, '#0d3340', 92, 132, 58);
    ring(g, '#f0e6cc', 3, 92, 132, 58);
    g.save();
    g.beginPath();
    g.arc(92, 132, 56, 0, TAU);
    g.clip();
    wash(g, fade(g, ['#f2c07a', '#e88a4a'], 0, 70, 0, 104), 30, 70, 130, 34);
    wash(g, fade(g, ['#2f8a92', '#0d3340', '#061c26'], 0, 102, 0, 190), 30, 102, 130, 92);
    for (let i = 0; i < 4; i++) ring(g, 'rgba(240,248,240,.6)', 1.1, 92, 104, 10 + i * 12, 2 + i * 1.7);
    /* head first */
    at(
      g,
      92,
      136,
      1,
      () => {
        cut(g, '#0a1014', 'M-9,-36 C-15,-14 -13,8 -5,22 C-5,30 -6,34 0,44 C6,34 5,30 5,22 C13,8 15,-14 9,-36 L3,-30 L0,-40 L-3,-30Z');
        for (let i = 0; i < 6; i++) for (let j = -1; j < 2; j++) box(g, '#f2f6f0', j * 5 - 1.3, -26 + i * 6 + (j ? 2 : 0), 2.6, 2);
        for (let i = -2; i < 3; i++) box(g, '#f2f6f0', i * 1.9 - 0.5, 20, 1, 6);
        disc(g, '#d0302a', -3, 33, 1);
      },
      0.35,
    );
    for (let i = 0; i < 9; i++) ring(g, 'rgba(200,240,240,.8)', 0.9, 118 + Math.sin(i * 2) * 5, 156 - i * 6, 1 + (i % 3));
    g.restore();
  },
  /* Saw Mill */
  (g, H) => {
    wash(g, fade(g, ['#c03c2a', '#e8803a', '#f6c25a'], 0, 0, 0, H), 0, 0, 160, H);
    for (let i = 0; i < 9; i++) cut(g, 'rgba(255,240,190,.13)', `M150,40 L${-60 + i * 44},${H + 10} L${-38 + i * 44},${H + 10}Z`);
    cut(
      g,
      '#54201c',
      'M0,150 L8,120 L16,148 L26,108 L38,150 L48,124 L58,152 L72,112 L84,154 L98,128 L108,154 L122,116 L136,154 L148,126 L160,152 L160,190 L0,190Z',
    );
    wash(g, fade(g, ['#2f6a78', '#1c3f50'], 0, 186, 0, H), 0, 186, 160, H - 186);
    for (let i = 0; i < 18; i++) box(g, 'rgba(255,230,180,.4)', (i * 53) % 150, 192 + i * 9, 10 + (i % 5) * 8, 1.4);
    /* two logs coming, one of them yours */
    for (const [x, y, R] of [
      [30, 226, 30],
      [112, 300, 58],
    ]) {
      disc(g, '#4a2416', x, y, R * 1.07);
      for (let i = 0; i < 9; i++) disc(g, i & 1 ? '#c98a4c' : '#efc588', x + i * 0.5, y - i * 0.4, R * (1 - i * 0.112));
      ink(g, '#9a5c30', 1.4, `M${x},${y} L${x + R * 0.8},${y - R * 0.5} M${x},${y} L${x - R * 0.3},${y + R * 0.86}`);
    }
    /* the blade, from the front edge */
    at(g, 152, 86, 1, () => {
      const n = 30;
      g.fillStyle = '#d8dcde';
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        g.lineTo(Math.cos(a) * 56, Math.sin(a) * 56);
        g.lineTo(Math.cos(a + 0.16) * 66, Math.sin(a + 0.16) * 66);
      }
      g.fill();
      ring(g, '#a8aeb2', 1.2, 0, 0, 44);
      ring(g, '#a8aeb2', 1.2, 0, 0, 30);
      disc(g, '#a83424', 0, 0, 16);
    });
    const r = rng(4);
    for (let i = 0; i < 70; i++) {
      const a = r.r(2.4, 4),
        q = r.r(58, 150);
      box(g, '#ffe9b0', 152 + Math.cos(a) * q, 86 - Math.sin(a) * q * 0.8, r.r(1, 3.4), r.r(1, 2));
    }
  },
  /* Rust Belt */
  (g, H) => {
    wash(g, fade(g, ['#42202a', '#9a3e26', '#ea8c3c', '#f8d07a'], 0, 0, 0, 200), 0, 0, 160, 200);
    disc(g, '#fff0cc', 88, 138, 44);
    for (let i = 0; i < 13; i++) disc(g, `rgba(58,30,34,${0.75 - i * 0.04})`, 78 - i * 6 - Math.sin(i) * 5, 108 - i * 7, 10 + i * 3.2, 8 + i * 2.2);
    cut(g, '#5a281e', `M0,176 Q40,160 80,174 T160,168 L160,${H} L0,${H}Z`);
    cut(g, '#401a16', `M0,214 Q60,196 160,216 L160,${H} L0,${H}Z`);
    /* the rails run at you, and so does the rest */
    cut(g, '#2a1614', `M80,172 L96,172 L176,${H} L-16,${H}Z`);
    for (let i = 0; i < 18; i++) {
      const k = (i / 18) ** 1.7;
      box(g, '#7a4430', 88 - 9 - k * 86, 176 + k * (H - 176), 18 + k * 172, 1.4 + k * 7);
    }
    ink(g, '#d0d8da', 3, `M84,172 L14,${H}`);
    ink(g, '#d0d8da', 3, `M92,172 L148,${H}`);
    for (let i = 0; i < 5; i++) {
      const y = 170 - i * 4.4,
        s = 1 - i * 0.13;
      box(g, i & 1 ? '#6a7a88' : '#4e5c6c', 88 + i * 9 - 17 * s, y - 13 * s, 34 * s, 13 * s, 1);
      disc(g, '#7a3a22', 88 + i * 9, y - 13 * s, 14 * s, 4 * s);
    }
    at(g, 88, 226, 1, () => {
      box(g, '#1d2636', -38, -78, 76, 74, 6);
      box(g, '#e8b84a', -38, -28, 76, 9);
      for (let i = 0; i < 8; i++) cut(g, '#1d2636', `M${-38 + i * 10},-19 l5,-9 l5,0 l-5,9Z`);
      box(g, '#ffe8a8', -30, -68, 24, 18, 2);
      box(g, '#ffe8a8', 6, -68, 24, 18, 2);
      disc(g, '#fff8dc', 0, -40, 7);
      shine(g, 0, -40, 46, '#fff0b8', 0.85);
      cut(g, '#0e131c', 'M-38,-4 L38,-4 L28,12 L-28,12Z');
    });
  },
  /* Star Pike: faded, and the marks of eleven signs that said the same thing */
  (g, H) => {
    wash(g, fade(g, ['#0c0e20', '#1a2148', '#2c3466'], 0, 0, 0, H), 0, 0, 160, H);
    const r = rng(41);
    for (let i = 0; i < 150; i++) {
      g.globalAlpha = r.r(0.25, 0.95);
      disc(g, '#cfd8ff', r() * 160, r() * H, r.r(0.3, 1.1));
    }
    g.globalAlpha = 1;
    const p = [
      [100, 46],
      [84, 74],
      [74, 110],
      [70, 150],
      [74, 192],
      [86, 232],
      [98, 262],
      [78, 292],
      [104, 278],
      [128, 288],
      [106, 256],
      [112, 226],
      [118, 188],
      [118, 148],
      [114, 108],
      [110, 74],
      [100, 46],
    ];
    cut(g, 'rgba(120,138,220,.22)', 'M' + p.map((q) => q.join(',')).join(' L') + 'Z');
    ink(g, 'rgba(170,184,240,.75)', 1, 'M' + p.map((q) => q.join(',')).join(' L'));
    p.forEach(([x, y], i) => {
      shine(g, x, y, 9, '#bcc8ff', 0.8);
      disc(g, '#ffffff', x, y, i % 4 ? 1.8 : 2.8);
    });
    disc(g, '#fff6d0', 98, 74, 3.4);
    shine(g, 98, 74, 16, '#fff0c0', 0.8);
    g.globalAlpha = 0.3;
    /* envelopes nobody can read: the ones with the questions about it */
    for (let i = 0; i < 11; i++)
      at(g, 34 + ((i * 41) % 90), 40 + i * 24, 1, () => ink(g, '#b8bcd0', 0.8, 'M-16,-9 L16,-9 L16,9 L-16,9Z'), r.r(-0.2, 0.2));
    g.globalAlpha = 1;
  },
];
/** the card beside the glass */
const HOW: string[][] = [
  ['You are the light.', 'Stay on.', 'Moths help.', 'Mostly.'],
  ['Measure the fish before the fish measures you.'],
  ['Go down.', 'Come up.', 'In that order.', 'No stick, no ride.'],
  ['If the light is on, they are home. If not, come back.'],
  ['Breathe.', 'Dive.', 'Do not mix', 'them up.'],
  ['Left hand left. Right hand right. Keep both.'],
  ['The train gets longer. This is good news at first.'],
  ['OUT OF ORDER.   Still.   Yes, still.   C.'],
];
const how =
  (i: number): Pt =>
  (g, w, h) => {
    const k = KINDS[i],
      pike = i === 7;
    card('', { bg: pike ? '#e8e4d8' : k.panel, seed: i + 4 })(g, w, h);
    if (h > w) {
      g.fillStyle = k.stripe;
      g.fillRect(0, 0, w, h * 0.17);
      g.fillStyle = k.panel;
      fit(g, 'How to play', w / 2, h * 0.09, w * 0.9, h * 0.1, F.ov, 900);
      HOW[i].forEach((t, q) => {
        g.fillStyle = '#f6efdc';
        fit(g, t, w / 2, h * (0.3 + q * 0.14), w * 0.88, h * 0.075, F.ov, 700);
      });
      g.fillStyle = k.stripe;
      fit(g, '1 play 25¢', w / 2, h * 0.93, w * 0.8, h * 0.07, F.ov, 900);
    } else {
      g.fillStyle = pike ? '#8a2a20' : '#f6efdc';
      fit(g, HOW[i][0], w / 2, h * 0.54, w * 0.95, h * 0.6, pike ? F.mk : F.ov, pike ? 400 : 700);
    }
  };
// ---- the rules
const RULES: Record<Day, string[]> = {
  mon: ['No running past the window', 'to get to the door.'],
  wed: ['No running past the window', 'to get to the door.'],
  sat: ['Toby may run. Today only.', 'And Dale. Today ONLY.'],
};
export const rules =
  (d: Day): Pt =>
  (g, w, h) => {
    const r = rng(17);
    g.fillStyle = '#1c2348';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8bc50';
    g.lineWidth = w * 0.014;
    g.strokeRect(w * 0.03, w * 0.03, w * 0.94, h - w * 0.06);
    g.fillStyle = '#ffd05a';
    fit(g, 'House Rules', w / 2, h * 0.075, w * 0.74, h * 0.082, F.cap);
    g.textAlign = 'left';
    [
      ['1.', 'No running.'],
      ['2.', 'No kicking the machines.'],
      ['3.', 'No food on the machines.'],
      ['4.', 'No crying.'],
    ].forEach(([n, t], i) => {
      g.fillStyle = '#f2ead2';
      fit(g, n, w * 0.09, h * (0.147 + i * 0.047), w * 0.08, h * 0.04, F.cap, 400, 'left');
      fit(g, t, w * 0.17, h * (0.147 + i * 0.047), w * 0.72, h * 0.04, F.cap, 400, 'left');
    });
    g.strokeStyle = '#d8483a';
    g.lineWidth = w * 0.009;
    g.beginPath();
    g.moveTo(w * 0.16, h * 0.291);
    g.lineTo(w * 0.47, h * 0.283);
    g.stroke();
    g.fillStyle = '#ff9a7a';
    fit(g, 'That’s allowed. C.', w * 0.51, h * 0.288, w * 0.36, h * 0.034, F.mk, 400, 'left');
    /* and then it grew: tape, cards, the back of an envelope, a paper plate */
    const strip = (t: string, y: number, o: { x?: number; w?: number; h?: number; bg?: string; fg?: string; rot?: number; under?: string } = {}) => {
      const ww = w * (o.w ?? 0.62),
        hh = h * (o.h ?? 0.044);
      g.save();
      g.translate(w * (o.x ?? 0.5), h * y);
      g.rotate(o.rot ?? r.r(-0.03, 0.03));
      g.shadowColor = 'rgba(0,0,0,.4)';
      g.shadowBlur = w * 0.012;
      g.shadowOffsetY = h * 0.004;
      g.fillStyle = o.bg ?? '#e6dab0';
      g.fillRect(-ww / 2, -hh / 2, ww, hh);
      g.shadowColor = 'transparent';
      g.fillStyle = o.fg ?? '#2a2430';
      fit(g, t, 0, hh * 0.06, ww * 0.94, hh * 0.84, F.mk);
      if (o.under) {
        g.strokeStyle = o.fg ?? '#2a2430';
        g.lineWidth = hh * 0.07;
        g.beginPath();
        g.moveTo(ww * 0.1, hh * 0.44);
        g.lineTo(ww * 0.42, hh * 0.38);
        g.stroke();
      }
      g.restore();
    };
    strip('No running, Dale.', 0.345, { x: 0.42, w: 0.56 });
    strip('Slush is food.', 0.4, { x: 0.62, w: 0.46 });
    strip('Slush is food, DALE.', 0.455, { x: 0.45, w: 0.66, fg: '#a8281e', under: 'dale' });
    strip('A washer is not a quarter. We have 61 of them.', 0.512, { w: 0.84, bg: '#f4efe0' });
    strip('One at a time in the little door.', 0.565, { x: 0.44, w: 0.66, bg: '#f4efe0' });
    /* the plate */
    g.save();
    g.translate(w * 0.69, h * 0.675);
    g.rotate(0.09);
    g.shadowColor = 'rgba(0,0,0,.4)';
    g.shadowBlur = w * 0.014;
    g.fillStyle = '#f8f6ee';
    g.beginPath();
    g.arc(0, 0, w * 0.185, 0, TAU);
    g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = '#dcd8c8';
    g.lineWidth = w * 0.008;
    for (const q of [0.175, 0.13]) {
      g.beginPath();
      g.arc(0, 0, w * q, 0, TAU);
      g.stroke();
    }
    g.fillStyle = '#2a3a7a';
    ['Dale may run', 'on June 3.', 'It’s his', 'birthday.'].forEach((t, i) => fit(g, t, 0, h * (-0.05 + i * 0.034), w * 0.27, h * 0.032, F.mk));
    g.restore();
    strip('He ran June 4.', 0.645, { x: 0.27, w: 0.4 });
    strip('And 5.', 0.695, { x: 0.22, w: 0.2 });
    strip('Do NOT ask me', 0.745, { x: 0.27, w: 0.42, bg: '#f4efe0' });
    strip('about Star Pike.', 0.786, { x: 0.29, w: 0.42, bg: '#f4efe0' });
    strip(RULES[d][0], 0.862, { w: 0.86, bg: d === 'sat' ? '#ffe27a' : '#e6dab0' });
    strip(RULES[d][1], 0.912, { x: 0.52, w: d === 'sat' ? 0.72 : 0.6, bg: d === 'sat' ? '#ffe27a' : '#e6dab0' });
    if (d === 'wed') {
      /* on this day there is only one */
      g.save();
      g.translate(w * 0.5, h * 0.5);
      g.rotate(-0.025);
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = w * 0.03;
      g.fillStyle = '#fbf8ee';
      g.fillRect(-w * 0.41, -h * 0.33, w * 0.82, h * 0.66);
      g.shadowColor = 'transparent';
      g.fillStyle = '#1c1c26';
      fit(g, 'No rules today.', 0, -h * 0.235, w * 0.7, h * 0.09, F.mk);
      fit(g, 'If you see', 0, -h * 0.1, w * 0.5, h * 0.07, F.mk);
      g.fillStyle = '#b02a1e';
      fit(g, 'Toby Maki', 0, 0, w * 0.74, h * 0.12, F.mk);
      g.fillStyle = '#1c1c26';
      fit(g, 'RUN', 0, h * 0.135, w * 0.6, h * 0.15, F.mk);
      fit(g, 'and tell somebody.', 0, h * 0.25, w * 0.7, h * 0.07, F.mk);
      g.fillStyle = 'rgba(230,216,160,.75)';
      for (const s of [-1, 1]) g.fillRect(s * w * 0.36 - w * 0.06, -h * 0.35, w * 0.12, h * 0.04);
      g.restore();
    } else if (d === 'sat') {
      g.fillStyle = 'rgba(230,216,160,.6)';
      for (const s of [-1, 1]) g.fillRect(w * 0.5 + s * w * 0.36 - w * 0.06, h * 0.155, w * 0.12, h * 0.03);
    }
  };
// ---- the names
/** what Curtis calls the people behind the initials */
const NAMES: Record<string, string> = {
  DEZ: 'Dez',
  TOB: 'Toby M.',
  BOT: 'Toby M. again',
  LIN: 'Linnea M.',
  RAY: 'Ray M.',
  ADA: 'Ada',
  JUN: 'June M.',
  VIC: 'Vic, nights',
  CUR: 'Me',
  KYL: 'Kyle',
  CON: 'Connie L.',
  POS: 'Posy D.',
  REI: 'Reino A.',
  ONN: 'Onni S.',
  GIL: 'Deputy Gil',
  DOT: 'Grandma',
  OTT: 'Otto B.',
  KOS: 'Mr. Koski',
  TOBY: 'Toby M.',
};
/** who comes first, in case the games are not plugged in */
const FIRST: Record<string, [string, number][]> = {
  mothrun: [['DEZ', 88450]],
  muskiepatrol: [['GIL', 41200]],
  coppercage: [['DOT', 77750]],
  nightmail: [['REI', 66225]],
  loonlake: [['LIN', 18200]],
  sawmill: [['VIC', 96340]],
  rustbelt: [['ONN', 47310]],
};
/** who holds a machine, and with how many points */
export const best = (id: string): [string, number] | undefined => {
  const now = scores(id) as [string, number][];
  return (now.length ? now : (CABINETS[id]?.table ?? FIRST[id] ?? []))[0];
};
export const champs: Pt = (g, w, h) => {
  const r = rng(5);
  g.fillStyle = '#4a2c1a';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '24,12,6' : '150,100,60'},${r.r(0.05, 0.2)})`;
    g.fillRect(0, r() * h, w, r.r(1, 3));
  }
  g.strokeStyle = '#c89a4a';
  g.lineWidth = w * 0.008;
  g.strokeRect(w * 0.016, w * 0.016, w * 0.968, h - w * 0.032);
  /* it used to belong to the lanes, and gold leaf does not come off */
  g.fillStyle = 'rgba(214,170,90,.34)';
  fit(g, 'Ladies’ Thursday League', w / 2, h * 0.075, w * 0.86, h * 0.09, F.cap);
  g.save();
  g.translate(w / 2, h * 0.085);
  g.rotate(-0.012);
  g.fillStyle = 'rgba(28,35,72,.93)';
  g.fillRect(-w * 0.3, -h * 0.052, w * 0.6, h * 0.104);
  g.fillStyle = '#ffd05a';
  fit(g, 'Champions', 0, h * 0.004, w * 0.5, h * 0.094, F.cap);
  g.restore();
  KINDS.forEach((k, i) => {
    const y = h * (0.21 + i * 0.094),
      t = best(k.id);
    g.fillStyle = 'rgba(20,10,4,.35)';
    g.fillRect(w * 0.045, y + h * 0.041, w * 0.91, 1.6);
    g.fillStyle = '#e8c070';
    fit(g, k.n, w * 0.055, y, w * 0.29, h * 0.066, F.cap, 400, 'left');
    if (!t) {
      g.fillStyle = '#d8c8a8';
      fit(g, 'Nobody. It’s broken. Stop asking.', w * 0.39, y, w * 0.55, h * 0.05, F.mk, 400, 'left');
      return;
    }
    const x = w * 0.38,
      ww = w * 0.57,
      hh = h * 0.074,
      mum = t[0] === 'LIN';
    g.save();
    g.translate(x + ww / 2, y);
    if (mum) {
      /* this one is painted on, and somebody has put a coat of varnish over it */
      g.fillStyle = 'rgba(255,240,200,.1)';
      g.fillRect(-ww / 2, -hh / 2, ww, hh);
      g.fillStyle = '#f6dc98';
    } else {
      g.rotate(r.r(-0.012, 0.012));
      g.fillStyle = r.pick(['#f2ead0', '#e6dab0', '#f4efe0']);
      g.fillRect(-ww / 2, -hh / 2, ww, hh);
      g.fillStyle = '#26242c';
    }
    fit(g, NAMES[t[0]] ?? t[0], -ww * 0.46, hh * 0.05, ww * 0.52, hh * 0.86, mum ? F.cap : F.mk, 400, 'left');
    fit(g, t[1].toLocaleString('en-US'), ww * 0.46, hh * 0.05, ww * 0.38, hh * 0.78, mum ? F.cap : F.mk, 400, 'right');
    g.restore();
  });
  g.fillStyle = '#d8b878';
  fit(g, 'New names go up on Fridays. Bring a witness.', w / 2, h * 0.962, w * 0.8, h * 0.036, F.mk);
};
// ---- letters and cards
export const letter: Pt = (g, w, h) => {
  card('', { bg: '#f4eeda', seed: 8 })(g, w, h);
  g.fillStyle = '#7a3a5a';
  fit(g, 'Halvorsen Floor Covering', w / 2, h * 0.075, w * 0.8, h * 0.055, F.cap);
  fit(g, 'Green Bay, Wisconsin', w / 2, h * 0.125, w * 0.5, h * 0.032, F.ov, 600);
  g.fillStyle = '#2a2426';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `400 ${h * 0.034}px ${F.cp}`;
  let y = h * 0.205;
  for (const t of [
    'March 2, 1981',
    'Dear Mrs. Beaudry,',
    'You ordered 140 square yards of “Quarter Moon on Midnight.” We have now looked at your photograph.',
    'We agree with you. Those are bananas.',
    'We would be glad to take it back. Please roll it up and send all 140 square yards.',
    'Sincerely, P. Halvorsen',
  ])
    y = wrapText(g, t, w * 0.09, y, w * 0.82, h * 0.043) + h * 0.018;
  g.save();
  g.translate(w * 0.56, h * 0.9);
  g.rotate(-0.06);
  g.fillStyle = '#2a4a9a';
  fit(g, 'It’s glued. D.B.', 0, 0, w * 0.6, h * 0.062, F.mk);
  g.restore();
};
/** the front of the canoe card on every day */
export const CANOE: Record<Day, string[]> = {
  mon: ['Canoe', '25,000 tickets'],
  wed: ['Out looking for Toby.', 'Back when he is.'],
  sat: ['Canoe', 'Wet. Same price.'],
};
export const canoe = (d: Day) =>
  card(CANOE[d], d === 'wed' ? { bg: '#fbf8ee', fg: '#1c1c26', seed: 5 } : { bg: '#ffd05a', fg: '#1c1838', head: '#a8281e', seed: 4 });
export const envelope =
  (paid: boolean): Pt =>
  (g, w, h) => {
    card('', { bg: '#e2cfa0', seed: 21 })(g, w, h);
    g.strokeStyle = 'rgba(110,80,40,.5)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w / 2, h * 0.4);
    g.lineTo(w, 0);
    g.stroke();
    g.fillStyle = '#28407a';
    fit(g, 'Toby', w * 0.5, h * 0.42, w * 0.5, h * 0.3, F.cap);
    fit(g, '312 of 400', w * 0.5, h * 0.7, w * 0.6, h * 0.24, F.cap);
    if (paid) {
      g.strokeStyle = '#2a2430';
      g.lineWidth = h * 0.03;
      g.beginPath();
      g.moveTo(w * 0.2, h * 0.73);
      g.lineTo(w * 0.42, h * 0.68);
      g.stroke();
      g.save();
      g.translate(w * 0.62, h * 0.9);
      g.rotate(-0.05);
      g.fillStyle = '#2a2430';
      fit(g, '400. All there. C.', 0, 0, w * 0.66, h * 0.17, F.mk);
      g.restore();
    }
  };
/** what is on the door of the change booth */
export const booth = (d: Day) =>
  card(
    d === 'mon'
      ? ['We don’t break twenties.', 'We tried.']
      : d === 'wed'
        ? ['Quarters are free today', 'if you’re calling home.']
        : ['I’m at the door.', 'I can see you from there.'],
    { bg: '#f4efe0', fg: '#2a2a3a', tape: true, seed: 3 },
  );
/** the little door with the moon behind it. On Wednesday it says how often somebody has looked */
export const searched: Pt = (g, w, h) => {
  card('', { bg: '#f6f0dc', seed: 11 })(g, w, h);
  g.fillStyle = '#1c1c26';
  fit(g, 'Looked in here:', w / 2, h * 0.11, w * 0.86, h * 0.12, F.mk);
  ['Mon 9:00', 'Mon 11:00', 'Tue 7:00', 'Tue 7:10', 'Tue 4:00', 'Tue 9:00', 'Wed 6:30', 'Wed 12:00'].forEach((t, i) =>
    fit(g, t, w * (i < 4 ? 0.27 : 0.74), h * (0.29 + (i % 4) * 0.135), w * 0.4, h * 0.1, F.mk),
  );
  fit(g, 'I’ll look again. C.', w / 2, h * 0.9, w * 0.8, h * 0.11, F.mk);
};
const moonSign: Pt = (g, w, h) => {
  g.fillStyle = '#151a38';
  g.fillRect(0, 0, w, h);
  const r = rng(6);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,244,214,${r.r(0.3, 0.9)})`;
    g.fillRect(r() * w, r() * h, r.r(1, 2.6), r.r(1, 2.6));
  }
  const x = w * 0.19,
    y = h * 0.42,
    R = h * 0.3;
  disc(g, '#ffd98a', x, y, R);
  disc(g, '#151a38', x + R * 0.52, y - R * 0.14, R * 0.86);
  g.fillStyle = '#ff9a4a';
  fit(g, 'See the', w * 0.62, h * 0.17, w * 0.4, h * 0.2, F.cap);
  g.fillStyle = '#ffe9b8';
  fit(g, 'Moon', w * 0.63, h * 0.43, w * 0.6, h * 0.46, F.cap);
  g.fillStyle = '#ff9a4a';
  fit(g, 'one quarter', w * 0.62, h * 0.72, w * 0.52, h * 0.2, F.cap);
  g.fillStyle = 'rgba(255,240,210,.8)';
  fit(g, 'Since July 29, 1969. We were nine days late.', w * 0.5, h * 0.91, w * 0.92, h * 0.085, F.ov, 700);
  /* seventeen years of shoes */
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(200,190,170,${r.r(0.04, 0.16)})`;
    g.fillRect(r() * w, h * r.r(0.75, 1), r.r(6, 30), r.r(1, 3));
  }
};
/** the blue one, as seen from there. The Upper Peninsula was painted by somebody who lives in it */
const earth: Pt = (g, w, h) => {
  g.fillStyle = '#04060f';
  g.fillRect(0, 0, w, h);
  const r = rng(14);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(255,250,230,${r.r(0.2, 1)})`;
    const s = r() < 0.08 ? 2.6 : r.r(0.8, 1.6);
    g.fillRect(r() * w, r() * h, s, s);
  }
  const x = w * 0.6,
    y = h * 0.45,
    R = h * 0.33;
  shine(g, x, y, R * 1.7, '#5a9aff', 0.5);
  g.save();
  g.beginPath();
  g.arc(x, y, R, 0, TAU);
  g.clip();
  g.fillStyle = fade(g, ['#7ac0f0', '#2f78c8', '#123a80'], x - R, y - R, x + R, y + R);
  g.fillRect(x - R, y - R, R * 2, R * 2);
  g.translate(x, y);
  g.scale(R / 100, R / 100);
  /* the rest of the world, briefly */
  cut(
    g,
    '#5a9a58',
    'M-90,-60 Q-60,-84 -30,-70 L-20,-52 L-60,-34 L-84,-38Z M-70,44 Q-40,30 -10,46 L6,70 L-14,96 L-44,92Z M60,-60 Q86,-50 92,-20 L80,4 L66,-22Z',
  );
  /* and home */
  cut(
    g,
    '#7ab85a',
    'M-70,6 L-58,-6 L-38,-8 L-24,-20 L-10,-38 L4,-46 L-2,-32 L-12,-18 L4,-14 L22,-20 L42,-14 L62,-12 L74,-4 L66,4 L48,2 L36,8 L20,6 L10,14 L-2,26 L-10,20 L-22,14 L-40,16 L-56,12Z',
  );
  cut(g, '#6aa850', 'M22,22 L32,18 L40,24 L44,36 L40,50 L22,52 L18,38Z');
  g.fillStyle = 'rgba(255,255,255,.7)';
  for (const [a, b, c] of [
    [-40, -58, 40],
    [30, -66, 34],
    [40, 70, 44],
    [-70, 26, 30],
  ]) {
    g.beginPath();
    g.ellipse(a, b, c, 5, -0.2, 0, TAU);
    g.fill();
  }
  g.restore();
  g.save();
  g.beginPath();
  g.arc(x, y, R, 0, TAU);
  g.clip();
  disc(g, 'rgba(2,6,24,.55)', x + R * 0.7, y + R * 0.4, R * 1.05);
  g.restore();
  g.fillStyle = '#ffe9b8';
  fit(g, 'home', x + R * 1.5, y - R * 0.7, w * 0.16, h * 0.09, F.mk);
  ink(g, '#ffe9b8', 2.4, `M${x + R * 1.18},${y - R * 0.6} Q${x + R * 0.7},${y - R * 0.55} ${x + R * 0.3},${y - R * 0.2} m2,-10 l-2,10 l10,-1`);
};
/** plaster, and everybody who ever fitted through the door */
const PRINTS: [string, string, number, number, number, number][] = [
  ['Curtis', '1969', 0.2, 0.74, 0.6, -0.2],
  ['Vic', '1969', 0.42, 0.84, 0.95, 0.1],
  ['Kyle', '1973', 0.66, 0.78, 0.62, 0.3],
  ['T. Koski', '1974', 0.84, 0.6, 1.5, -0.1],
  ['Connie', '1975', 0.1, 0.5, 0.66, 0.5],
  ['Marisol', '1976', 0.34, 0.58, 0.66, -0.3],
  ['June', '1979', 0.56, 0.56, 0.7, 0.05],
  ['Dez', '1980', 0.22, 0.33, 0.72, 0.4],
  ['Toby', '1983', 0.62, 0.34, 0.6, 0.16],
  ['Arlo', '1982', 0.42, 0.32, 0.62, -0.2],
  ['Posy', '1986', 0.83, 0.33, 0.52, -0.4],
];
export const ground =
  (d: Day): Pt =>
  (g, w, h) => {
    const r = rng(23);
    g.fillStyle = '#b4b0a6';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '90,88,84' : '232,228,216'},${r.r(0.05, 0.2)})`;
      g.beginPath();
      g.arc(r() * w, r() * h, r.r(0.6, 5), 0, TAU);
      g.fill();
    }
    const sole = (x: number, y: number, s: number, a: number) =>
      at(
        g,
        x,
        y,
        (s * w) / 420,
        () => {
          for (const [dx, dy, c] of [
            [-1.2, -1.4, 'rgba(240,236,224,.9)'],
            [0, 0, '#6e6a64'],
          ] as [number, number, string][]) {
            g.save();
            g.translate(dx, dy);
            cut(g, c, 'M-7,-20 Q-9,-30 0,-31 Q9,-30 8,-19 L6,-4 L-5,-4Z M-5,0 L6,0 L6,10 Q0,15 -5,10Z');
            g.restore();
          }
          for (let i = 0; i < 5; i++) box(g, 'rgba(180,176,166,.8)', -6, -26 + i * 4.6, 12, 1.4);
          box(g, 'rgba(180,176,166,.8)', -4, 3.6, 9, 1.4);
        },
        a,
      );
    for (const [n, y, u, v, s, a] of PRINTS) {
      sole(u * w - 9 * s, v * h, s * 1.05, a - 0.08);
      if (n !== 'T. Koski') sole(u * w + 11 * s, v * h - 5, s * 1.05, a + 0.1);
      g.fillStyle = '#5a5650';
      fit(g, n, u * w, v * h + 24 * s + 3, w * 0.17, h * 0.042, F.mk);
      fit(g, n === 'T. Koski' ? '1974. One foot only.' : y, u * w, v * h + 24 * s + 18, w * (n === 'T. Koski' ? 0.24 : 0.12), h * 0.032, F.mk);
    }
    if (d === 'sat') {
      /* somebody new, next to Toby, and not under four feet by accident */
      for (let i = 0; i < 4; i++)
        at(
          g,
          w * (0.735 + (i & 1) * 0.045),
          h * (0.27 + i * 0.035),
          0.55 * (w / 420),
          () => {
            for (const [dx, dy, c] of [
              [-1, -1.2, 'rgba(240,236,224,.9)'],
              [0, 0, '#625e58'],
            ] as [number, number, string][]) {
              disc(g, c, dx, dy + 3, 6, 5);
              for (let q = 0; q < 4; q++) disc(g, c, dx - 6.6 + q * 4.4, dy - 5 - (q === 1 || q === 2 ? 2.4 : 0), 2.1, 2.8);
            }
          },
          0.15,
        );
      g.fillStyle = '#5a5650';
      fit(g, 'Moose, 1986', w * 0.78, h * 0.455, w * 0.17, h * 0.036, F.mk);
    }
  };
/** phases of the moon, by somebody with a stencil and a sense of humor: seven of them on a band */
const band: Pt = (g, w, h) => {
  g.fillStyle = '#141632';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#c89a4a';
  g.fillRect(0, h * 0.06, w, h * 0.045);
  g.fillRect(0, h * 0.895, w, h * 0.045);
  const R = h * 0.3;
  for (let i = 0; i < 7; i++) {
    const x = (w * (i + 0.5)) / 7,
      y = h * 0.5,
      k = (i + 0.5) / 7;
    g.fillStyle = '#262a52';
    g.beginPath();
    g.arc(x, y, R, 0, TAU);
    g.fill();
    if (i === 2) {
      /* everybody has noticed. It stays */
      at(g, x, y, R / 13, () => {
        cut(g, '#ffd23a', 'M-9,-9 Q-13,4 -1,10 Q8,13 13,7 L12,4 Q2,7 -4,-1 Q-7,-5 -6.5,-10Z');
        cut(g, '#6a4a1e', 'M-9,-9 L-6.5,-10 L-6.8,-12.4 L-9.2,-12Z M13,7 L12,4 L14,4.6Z');
      });
    } else {
      g.fillStyle = '#f2dfb0';
      g.beginPath();
      g.arc(x, y, R, -PI / 2, PI / 2);
      g.ellipse(x, y, R * Math.abs(1 - 2 * k), R, 0, PI / 2, -PI / 2, k < 0.5);
      g.fill();
    }
    g.fillStyle = '#c89a4a';
    g.beginPath();
    const u = (w * i) / 7;
    for (let q = 0; q < 10; q++) {
      const a = (q / 10) * TAU - PI / 2,
        m = q & 1 ? h * 0.05 : h * 0.12;
      g.lineTo(u + Math.cos(a) * m, y + Math.sin(a) * m);
    }
    g.fill();
  }
};
/** four by four tiles of the ceiling. One of them went back up the wrong way round */
const ceiling: Pt = (g, w, h) => {
  g.fillStyle = '#1b1f45';
  g.fillRect(0, 0, w, h);
  const r = rng(61),
    x = w * 0.5,
    y = h * 0.5,
    R = w * 0.4;
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '40,48,100' : '16,18,44'},.35)`;
    g.fillRect(r() * w, r() * h, r.r(10, 60), r.r(2, 7));
  }
  g.fillStyle = '#ffdf8e';
  g.save();
  g.beginPath();
  g.arc(x, y, R, 0, TAU);
  g.clip();
  g.fillRect(x - R, y - R, R * 2, R * 2);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '232,176,84' : '255,240,196'},.4)`;
    g.fillRect(x - R + r() * R * 2, y - R + r() * R * 2, r.r(14, 60), r.r(3, 8));
  }
  for (const [a, b, c] of [
    [-0.72, 0.1, 0.12],
    [-0.5, 0.52, 0.09],
    [-0.12, 0.78, 0.11],
    [-0.82, -0.2, 0.06],
    [0.3, 0.86, 0.05],
  ]) {
    disc(g, '#e2ac58', x + a * R, y + b * R, c * R);
    disc(g, '#f6cf80', x + a * R + c * R * 0.2, y + b * R + c * R * 0.24, c * R * 0.8);
  }
  g.restore();
  disc(g, '#1b1f45', x + R * 0.46, y - R * 0.3, R * 0.88);
  g.save();
  g.beginPath();
  g.arc(x + R * 0.46, y - R * 0.3, R * 0.88, 0, TAU);
  g.clip();
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '40,48,100' : '16,18,44'},.35)`;
    g.fillRect(r() * w, r() * h, r.r(10, 60), r.r(2, 7));
  }
  for (const [u, v, q] of [
    [0.62, 0.34, 15],
    [0.78, 0.2, 9],
    [0.52, 0.18, 8],
    [0.82, 0.46, 10],
  ]) {
    g.fillStyle = '#ffeec0';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - PI / 2,
        s = (i & 1 ? 0.42 : 1) * q * (w / 480);
      g.lineTo(u * w + Math.cos(a) * s, v * h + Math.sin(a) * s);
    }
    g.fill();
  }
  g.restore();
};
// ---- snacks, change, prizes
const prices: Pt = (g, w, h) => {
  g.fillStyle = '#23303a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d8a04a';
  g.lineWidth = w * 0.02;
  g.strokeRect(w * 0.02, w * 0.02, w * 0.96, h - w * 0.04);
  g.fillStyle = '#ffd05a';
  fit(g, 'Snacks', w / 2, h * 0.12, w * 0.6, h * 0.15, F.cap);
  (
    [
      ['Slush, red', '35'],
      ['Slush, blue', '35'],
      ['Both', '50'],
      ['Pickle', '30'],
      ['Licorice, per foot', '10'],
      ['Pretzel, as is', '15'],
      ['Coffee', 'no'],
    ] as [string, string][]
  ).forEach(([t, p], i) => {
    const y = h * (0.265 + i * 0.1);
    g.fillStyle = '#f4ecd8';
    fit(g, t, w * 0.09, y, w * 0.6, h * 0.075, F.ov, 700, 'left');
    fit(g, p === 'no' ? 'no' : p + '¢', w * 0.91, y, w * 0.2, h * 0.075, F.ov, 800, 'right');
  });
};
const changer: Pt = (g, w, h) => {
  g.fillStyle = '#a9adad';
  g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,44,48'},.05)`;
    g.fillRect(0, r() * h, w, r.r(1, 4));
  }
  g.fillStyle = '#1c3a6a';
  g.fillRect(w * 0.07, h * 0.05, w * 0.86, h * 0.24);
  g.fillStyle = '#ffffff';
  fit(g, 'CHANGE', w / 2, h * 0.14, w * 0.74, h * 0.13, F.ov, 900);
  g.fillStyle = '#ffd05a';
  fit(g, '1 dollar. 4 quarters.', w / 2, h * 0.24, w * 0.76, h * 0.06, F.ov, 800);
  g.fillStyle = '#2a2c30';
  g.fillRect(w * 0.18, h * 0.37, w * 0.64, h * 0.05);
  g.fillStyle = '#c8ccca';
  g.fillRect(w * 0.14, h * 0.345, w * 0.72, h * 0.025);
  g.fillStyle = '#3a3c40';
  g.fillRect(w * 0.24, h * 0.76, w * 0.52, h * 0.16);
  g.fillStyle = '#17181c';
  g.fillRect(w * 0.28, h * 0.79, w * 0.44, h * 0.11);
};
const five = card(['Out of order.', 'Gave FIVE from March 3', 'to March 12, 1982.', 'You know who you are.'], {
  bg: '#fbf6e2',
  fg: '#26242c',
  head: '#a8281e',
  tape: true,
  k: 0.86,
});
const dale: Pt = (g, w, h) => {
  g.fillStyle = '#f4f1e6';
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.rect(w * 0.07, h * 0.06, w * 0.86, h * 0.7);
  g.clip();
  g.fillStyle = '#4a3a5a';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(${['255,190,90', '90,220,220', '255,120,90'][i % 3]},.35)`;
    g.fillRect(w * 0.07 + i * w * 0.1, h * (0.18 + (i % 4) * 0.05), w * 0.13, h * 0.13);
  }
  g.fillStyle = '#6a5470';
  g.fillRect(0, h * 0.62, w, h * 0.2);
  /* a grown man in a bowling shirt, at speed */
  for (let i = 0; i < 12; i++) {
    g.globalAlpha = 0.1 + i * 0.045;
    at(g, w * (0.18 + i * 0.036), h * 0.7, h / 190, () => {
      cut(g, '#d8483a', 'M-13,-64 Q0,-74 14,-62 L10,-30 L-12,-30Z');
      cut(g, '#3a3a4a', 'M-12,-32 L10,-32 L26,-14 L20,-8 L2,-20 L-18,0 L-30,-6Z');
      disc(g, '#e8b898', 8, -80, 11, 12);
      cut(g, '#6a4a30', 'M-3,-84 Q4,-96 18,-86 L16,-82Z');
      cut(g, '#e8b898', 'M8,-62 L32,-54 L30,-48 L8,-52Z');
      box(g, '#5ab0ff', 30, -62, 8, 12, 1);
    });
  }
  g.globalAlpha = 1;
  g.restore();
  g.fillStyle = '#26242c';
  fit(g, 'This is Dale.', w / 2, h * 0.875, w * 0.82, h * 0.12, F.mk);
};
const staff =
  (n: number): Pt =>
  (g, w, h) => {
    g.fillStyle = '#d8c08a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = n < 0 ? '#e8e0cc' : ['#7a9ab0', '#8ab08a', '#c0a07a'][n % 3];
    g.fillRect(w * 0.09, h * 0.07, w * 0.82, h * 0.66);
    if (n >= 0)
      at(g, w / 2, h * 0.73, h / 130, () => {
        cut(g, '#5a9a6a', 'M-30,0 Q-28,-24 -10,-26 L10,-26 Q28,-24 30,0Z');
        box(g, '#e6b896', -5, -36, 10, 14, 3);
        disc(g, '#ecc0a0', 0, -46, 13, 16);
        cut(g, '#3a2a20', 'M-16,-42 Q-20,-68 0,-68 Q20,-68 16,-42 Q14,-54 6,-56 Q-6,-54 -12,-52Z');
        disc(g, '#26201c', -5, -46, 1.5);
        disc(g, '#26201c', 5, -46, 1.5);
        ink(g, '#8a4a3a', 1.4, n === 2 ? 'M-5,-37 L5,-37' : 'M-5,-38 Q0,-35 5,-38');
      });
    g.fillStyle = '#3a2a1c';
    fit(g, n < 0 ? 'April: nobody' : ['January', 'February', 'March'][n % 3], w / 2, h * 0.87, w * 0.84, h * 0.13, F.mk);
  };
const claw: Pt = (g, w, h) => {
  g.fillStyle = fade(g, ['#e8402e', '#b02418'], 0, 0, 0, h);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i & 1 ? '#ffd05a' : '#fff3d0';
    g.beginPath();
    g.arc((w * (i + 0.5)) / 13, h * 0.08, h * 0.035, 0, TAU);
    g.arc((w * (i + 0.5)) / 13, h * 0.93, h * 0.035, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#5a0e0a';
  fit(g, 'Helping Hand', w / 2 + 3, h * 0.42 + 3, w * 0.9, h * 0.46, F.cap);
  g.fillStyle = '#fff6d8';
  fit(g, 'Helping Hand', w / 2, h * 0.42, w * 0.9, h * 0.46, F.cap);
  g.fillStyle = '#ffd05a';
  fit(g, 'A prize every time you win', w / 2, h * 0.76, w * 0.8, h * 0.17, F.ov, 800);
};
const hours: Pt = (g, w, h) => {
  g.fillStyle = '#1c1838';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffd05a';
  g.lineWidth = w * 0.02;
  g.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
  g.fillStyle = '#ffd05a';
  fit(g, 'Open', w / 2, h * 0.16, w * 0.7, h * 0.18, F.cap);
  g.fillStyle = '#f4ecd8';
  ['Weekdays 3 to 9', 'Saturday noon to 10', 'Sunday: go outside'].forEach((t, i) =>
    fit(g, t, w / 2, h * (0.38 + i * 0.13), w * 0.84, h * 0.09, F.ov, 700),
  );
  g.fillStyle = '#ff9a7a';
  fit(g, 'School days 3 to 9 means 3.', w / 2, h * 0.82, w * 0.84, h * 0.07, F.mk);
};
const boxno = card('R.R. 2  Box 14', { bg: '#8c979c', fg: '#1c2230', font: F.ov, wt: 800, k: 0.9 });
const stick = card(['Curtis has', 'the stick'], { bg: '#e6dab0', fg: '#26242c', seed: 2 });
/** what was ordered: quarter moons on midnight */
const swatch: Pt = (g, w, h) => {
  g.fillStyle = '#231c4c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.18 + (i % 3) * 0.32),
      y = h * (0.18 + Math.floor(i / 3) * 0.32),
      r = w * 0.095;
    disc(g, '#f2e2b0', x, y, r);
    disc(g, '#231c4c', x + r * 0.5, y - r * 0.2, r * 0.86);
  }
  g.strokeStyle = 'rgba(255,246,220,.5)';
  g.lineWidth = 2;
  g.setLineDash([5, 4]);
  g.strokeRect(3, 3, w - 6, h - 6);
  g.setLineDash([]);
};
/** the plate on the claw machine. The first number turns behind a window, the second one was painted on at the works */
const played: Pt = (g, w, h) => {
  g.fillStyle = '#e8dcc0';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8a2a1e';
  g.lineWidth = 3;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#8a2a1e';
  fit(g, 'Played', w * 0.32, h * 0.22, w * 0.4, h * 0.24, F.ov, 800);
  fit(g, 'Paid', w * 0.82, h * 0.22, w * 0.24, h * 0.24, F.ov, 800);
  g.fillStyle = '#14100e';
  g.fillRect(w * 0.06, h * 0.4, w * 0.54, h * 0.44);
  g.fillRect(w * 0.73, h * 0.4, w * 0.18, h * 0.44);
  g.fillStyle = '#f4ead0';
  g.fillRect(w * 0.745, h * 0.43, w * 0.15, h * 0.38);
  g.fillStyle = '#1a1614';
  fit(g, '0', w * 0.82, h * 0.63, w * 0.12, h * 0.36, F.ov, 800);
};
/** the paint behind the pay phone, which is where people think */
const scratches: Pt = (g, w, h) => {
  g.fillStyle = '#5a4a86';
  g.fillRect(0, 0, w, h);
  const r = rng(77);
  g.strokeStyle = 'rgba(230,220,250,.55)';
  g.lineWidth = 1.2;
  for (let i = 0; i < 20; i++) {
    g.beginPath();
    g.moveTo(r() * w, r() * h);
    g.lineTo(r() * w, r() * h);
    g.globalAlpha = 0.25;
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(240,232,255,.85)';
  (
    [
      ['Mom 4417', 0.36, 0.13, 0.5, -0.05],
      ['work 2210', 0.62, 0.27, 0.5, 0.04],
      ['Taxi (Dale)', 0.4, 0.42, 0.6, 0.02],
      ['NOT Dale', 0.66, 0.54, 0.46, -0.04],
      ['your mother knows', 0.5, 0.71, 0.84, 0.02],
      ['call home', 0.44, 0.87, 0.6, -0.03],
    ] as [string, number, number, number, number][]
  ).forEach(([t, x, y, ww, a]) => {
    g.save();
    g.translate(x * w, y * h);
    g.rotate(a);
    fit(g, t, 0, 0, ww * w, h * 0.115, F.mk);
    g.restore();
  });
};
/** the prizes, with what they cost */
export const PRIZES: [string, string][] = [
  ['ring', '5'],
  ['comb', '10'],
  ['pencil', '40'],
  ['worm', '60'],
  ['kazoo', '75'],
  ['cap', '150'],
  ['harp', '200'],
  ['torch', '400'],
  ['radio', '900'],
  ['toast', '1,200'],
];
export const paper = () =>
  sheet('arcade', 2048, 2048, () => {
    const c: Cell[] = [];
    SIDES.forEach((f, i) => c.push(['side' + i, 250, 578, side(i, f)]));
    KINDS.forEach((k, i) => c.push(['how' + i, k.up ? 96 : 300, k.up ? 208 : 46, how(i)]));
    c.push(
      ['rules', 400, 600, rules('mon')],
      ['champs', 700, 516, champs],
      ['letter', 260, 340, letter],
      ['moon', 420, 250, moonSign],
      ['searched', 170, 170, searched],
      ['under', 180, 84, card(['Under 4 ft only.', 'The Moon is small.'], { bg: '#f4efe0', seed: 6 })],
      ['earth', 420, 228, earth],
      ['ground', 410, 410, ground('mon')],
      ['band', 1024, 74, band],
      ['tiles', 448, 448, ceiling],
      ['prices', 240, 300, prices],
      ['changer', 200, 360, changer],
      ['five', 220, 150, five],
      ['breaker', 160, 90, card(['Do not touch.', 'Not you either, Dale.'], { bg: '#ffe27a', seed: 9 })],
      ['dale', 120, 140, dale],
      ['claw', 420, 130, claw],
      ['hours', 180, 230, hours],
      ['canoe', 220, 100, canoe('mon')],
      ['away', 150, 110, card(['Reino A. has', '24,980 of them.', 'Nobody tell him.'], { bg: '#f4efe0', ruled: true, seed: 7 })],
      ['envelope', 200, 110, envelope(false)],
      ['change', 420, 96, card('Change', { bg: '#ffd05a', fg: '#1c1838', font: F.cap, k: 1, rim: '#a8281e' })],
      ['booth', 210, 110, booth('mon')],
      ['evidence', 110, 80, card(['EVIDENCE', 'Copper Cage', 'Aug. 9'], { bg: '#f4efe0', head: '#a8281e', seed: 2 })],
      ['jan', 90, 116, staff(0)],
      ['feb', 90, 116, staff(1)],
      ['mar', 90, 116, staff(2)],
      ['apr', 90, 116, staff(-1)],
      ['honor', 180, 92, card(['Pay here.', 'I can hear what you put in.'], { bg: '#f4efe0', head: '#a8281e', seed: 5 })],
      ['bell', 150, 70, card(['Ring for Curtis.', 'He is coming.'], { bg: '#f4efe0', seed: 8 })],
      ['tickets', 250, 100, card(['5 tickets for every 10,000 points.', 'I have to SEE it.'], { bg: '#ffd05a', fg: '#1c1838', seed: 8 })],
      ['curtain', 180, 90, card(['This is the door.', 'Close it behind you.'], { bg: '#f4efe0', seed: 4 })],
      ['order', 130, 90, card(['As ordered'], { bg: '#f4efe0', seed: 4 })],
      ['swatch', 130, 130, swatch],
      ['lost', 170, 90, card(['Lost mittens.', 'One of each.'], { bg: '#f4efe0', seed: 6 })],
      ['seats', 190, 90, card(['For whoever', 'is waiting for you.'], { bg: '#f4efe0', seed: 9 })],
      ['free', 260, 170, card(['Free play', 'till ten tonight.', 'Really. C.'], { bg: '#ffe27a', head: '#a8281e', seed: 6, k: 0.9 })],
      ['played', 300, 90, played],
      ['book', 120, 150, card(['Marrow', 'and up the hill', '1986'], { bg: '#e8c23c', fg: '#1c1838', font: F.cap, seed: 3 })],
      ['phone', 130, 70, card(['Free if it’s', 'home.'], { bg: '#f4efe0', tape: true, seed: 3 })],
      ['mum', 150, 150, scratches],
      ['boxno', 160, 38, boxno],
      ['stick', 110, 70, stick],
      ['pellets', 170, 44, card('Not candy.', { bg: '#e6dab0', fg: '#a8281e' })],
      ['plant', 130, 60, card(['Leave the plant.', 'It likes it here.'], { bg: '#f4efe0', seed: 3 })],
      [
        'quarter',
        40,
        40,
        (g, w, h) => {
          g.fillStyle = '#c8ccca';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#8a8e8c';
          g.beginPath();
          g.arc(w / 2, h / 2, w * 0.28, 0, TAU);
          g.fill();
        },
      ],
      ['tag key', 90, 44, card('CLAW', { bg: '#d8362a', fg: '#fff6e0', font: F.ov, wt: 900 })],
      ['gum', 130, 60, card(['GUM 1¢', 'since 1958'], { bg: '#d8362a', fg: '#fff6e0', font: F.ov, wt: 800 })],
    );
    for (const [n, p] of PRIZES) c.push(['p ' + n, 74, 38, tag(p, '#fff3cc', '#a8281e')]);
    return c;
  });
// ---- the carpet
/** what the mill sent: a yellow crescent with a stalk at one end and a brown tip at the other */
const banana = (g: G, x: number, y: number, s: number, a: number, c: string) =>
  at(
    g,
    x,
    y,
    s,
    () => {
      cut(g, c, 'M-20,-16 Q-26,12 0,24 Q20,30 32,14 L29,8 Q8,18 -6,0 Q-13,-9 -13,-19Z');
      cut(g, 'rgba(90,50,10,.5)', 'M-20,-16 Q-25,10 -1,22 Q18,28 31,15 L30,12 Q14,22 -2,14 Q-18,4 -17,-18Z');
      cut(g, '#6a4418', 'M-20,-16 L-13,-19 L-14,-27 L-19,-26Z M32,14 L29,8 L34,9Z');
    },
    a,
  );
let moonpet: THREE.Material | null = null;
export function carpet(): THREE.Material {
  if (moonpet) return moonpet;
  const n = 640,
    [c, g] = canvas(n, n),
    r = rng(1981);
  g.fillStyle = '#2b2158';
  g.fillRect(0, 0, n, n);
  /* everything is drawn nine times, so that it runs on over the edges */
  const all = (f: () => void) => {
    for (const dx of [-n, 0, n])
      for (const dy of [-n, 0, n]) {
        g.save();
        g.translate(dx, dy);
        f();
        g.restore();
      }
  };
  const put: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) + 0.5 + r.r(-0.16, 0.16)) * (n / 3),
      y = (Math.floor(i / 3) + 0.5 + r.r(-0.16, 0.16)) * (n / 3),
      a = r() * TAU,
      s = r.r(1.5, 2.1);
    put.push([x, y]);
    all(() => banana(g, x, y, s, a, i % 4 === 1 ? '#f2a83c' : '#f0cc48'));
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * n,
      y = r() * n,
      a = r() * TAU,
      t = i % 4,
      c1 = r.pick(['#e0587a', '#48b8b0', '#f0e8d0', '#7a6ae0']);
    if (put.some(([u, v]) => Math.hypot(u - x, v - y) < 62)) continue;
    all(() =>
      at(
        g,
        x,
        y,
        1,
        () => {
          if (t === 0) ink(g, c1, 5, 'M-22,0 q6,-14 12,0 t12,0 t12,0');
          else if (t === 1) {
            g.fillStyle = c1;
            g.beginPath();
            for (let q = 0; q < 10; q++) {
              const b = (q / 10) * TAU,
                m = q & 1 ? 5 : 13;
              g.lineTo(Math.cos(b) * m, Math.sin(b) * m);
            }
            g.fill();
          } else if (t === 2) cut(g, c1, 'M-9,7 L0,-10 L9,7Z');
          else disc(g, c1, 0, 0, 5);
        },
        a,
      ),
    );
  }
  /* loops */
  const im = g.getImageData(0, 0, n, n),
    d = im.data;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        k = 0.86 + 0.14 * ((x + (y & 3)) % 4 < 2 ? 1 : 0.4) + (r() - 0.5) * 0.12;
      d[i] *= k;
      d[i + 1] *= k;
      d[i + 2] *= k;
    }
  g.putImageData(im, 0, 0);
  const t = canvasTex(c, { repeat: true });
  moonpet = mat(null, { map: t, rough: 1, key: 'moonpet' });
  (moonpet as any).tile = 1.5;
  return moonpet;
}
/** the room as it looks from across the street, before it is really there */
export const view = (g: G, w: number, h: number, lit: boolean) => {
  g.fillStyle = lit ? '#161232' : '#1c1a30';
  g.fillRect(0, 0, w, h);
  const vx = w / 2,
    vy = h * 0.5;
  g.fillStyle = lit ? '#2a2152' : '#2c2648';
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(w * 0.32, h * 0.62);
  g.lineTo(w * 0.68, h * 0.62);
  g.lineTo(w, h);
  g.fill();
  for (let i = 3; i >= 0; i--)
    for (const s of [-1, 1]) {
      const k = KINDS[s < 0 ? i : i + 4],
        q = 1 / (1 + i * 0.55),
        x = vx + s * w * 0.42 * q,
        hh = h * 0.72 * q,
        y = vy + h * 0.44 * q;
      g.fillStyle = '#0c0a18';
      g.fillRect(x - w * 0.045 * q, y - hh, w * 0.09 * q, hh);
      g.fillStyle = k.c;
      g.globalAlpha = lit ? 1 : 0.85;
      g.fillRect(x - w * 0.034 * q, y - hh * 0.98, w * 0.068 * q, hh * 0.09);
      g.fillRect(x - w * 0.026 * q, y - hh * 0.76, w * 0.052 * q, hh * 0.22);
      const f = g.createRadialGradient(x, y - hh * 0.6, 0, x, y - hh * 0.6, w * 0.13 * q);
      f.addColorStop(0, k.c + '66');
      f.addColorStop(1, k.c + '00');
      g.fillStyle = f;
      g.fillRect(x - w * 0.15 * q, y - hh * 1.4, w * 0.3 * q, hh * 1.7);
      g.globalAlpha = 1;
    }
  g.fillStyle = '#ffd05a';
  g.fillRect(vx - w * 0.07, h * 0.36, w * 0.14, h * 0.06);
  g.fillStyle = '#7a5a44';
  g.fillRect(vx - w * 0.09, h * 0.56, w * 0.18, h * 0.07);
};

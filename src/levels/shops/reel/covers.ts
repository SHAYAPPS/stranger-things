// The covers. One small painting for each film in films.ts, on a card of 160 x 240 units (see draw.ts).
import { film, FILMS } from './films';
import {
  at,
  box,
  CAP,
  CP,
  cut,
  disc,
  fade,
  horse,
  house,
  ink,
  man,
  MK,
  OV,
  rain,
  rays,
  ridge,
  ring,
  shine,
  small,
  snow,
  stars,
  title,
  wash,
  woman,
  wrap,
  type G,
} from './draw';
import { rng, TAU } from '../../../core/util';
type Art = (g: G, line: string) => void;
/** the colour of the paper round the box: sides, spine, and the letters on the spine */
export const SPINE: Record<string, [string, string]> = {};
const ART: Record<string, Art> = {};
const A = (id: string, bg: string, fg: string, f: Art) => {
  ART[id] = f;
  SPINE[id] = [bg, fg];
};
// ---- Kissing
A('umbrella', '#24505e', '#ffe08a', (g, l) => {
  wash(g, fade(g, ['#1d4654', '#3f7681', '#e8a878', '#c97a5a']));
  for (const [x, y, w, h] of [
    [6, 78, 20, 90],
    [30, 62, 16, 110],
    [118, 70, 22, 96],
    [142, 86, 16, 80],
  ]) {
    box(g, 'rgba(18,44,54,.55)', x, y, w, h);
    for (let i = 0; i < 9; i++) box(g, i % 3 ? 'rgba(18,44,54,.2)' : '#ffd88a', x + 3 + (i % 2) * 8, y + 6 + i * 9, 4, 5);
  }
  wash(g, fade(g, ['#7a4a44', '#33323c'], 0, 178, 0, 240), 0, 178, 160, 62);
  shine(g, 80, 182, 60, '#ffcf90', 0.7);
  woman(g, 62, 212, 92, '#f0d9b8', { hair: '#5a2a1c', legs: '#e9b793', skin: '#e9b793', arm: -0.9 });
  man(g, 100, 213, 100, '#1c2530', { hat: null, arm: 0.2 });
  const um = (x: number, y: number, s: number, c: string, d: string, rot: number) =>
    at(
      g,
      x,
      y,
      s,
      () => {
        ink(g, '#2a1a14', 1.6, 'M0,-2 L0,50');
        cut(g, c, 'M-44,4 Q-40,-36 0,-38 Q40,-36 44,4 Q36,-4 29,3 Q22,-5 14.5,3 Q7,-5 0,3 Q-7,-5 -14.5,3 Q-22,-5 -29,3 Q-36,-4 -44,4Z');
        ink(g, d, 0.9, 'M0,-38 Q-15,-22 -14.5,3 M0,-38 Q15,-22 14.5,3 M0,-38 Q-30,-28 -29,3 M0,-38 Q30,-28 29,3');
      },
      rot,
    );
  um(108, 116, 0.98, '#20242c', '#4a505c', 0.14);
  um(60, 122, 1, '#c8372d', '#8c1f1c', -0.1);
  rain(g, 120, 'rgba(230,240,245,.5)', 5);
  title(g, ['The Wrong', 'Umbrella'], { y: 8, px: 30, f: MK, c: '#ffe08a', sh: '#12303a' });
  small(g, l, 80, 226, 146, 8.5, '#fff1d4');
});
A('rumba', '#d9606a', '#fff4de', (g, l) => {
  wash(g, '#ef8f86');
  for (const [x, y, r, c] of [
    [30, 60, 0.4, '#f6b8a2'],
    [128, 96, 2.1, '#d9606a'],
    [22, 168, 1.2, '#d9606a'],
    [132, 190, 3.6, '#f6b8a2'],
  ] as const)
    at(g, x, y, 1, () => cut(g, c, 'M-30,-6 Q0,-24 30,-6 Q34,6 22,8 Q0,-2 -22,8 Q-34,6 -30,-6Z'), r);
  cut(g, '#dfe6ea', 'M160,82 L122,82 Q96,82 96,106 L96,118 L112,118 L112,108 Q112,98 124,98 L160,98Z');
  box(g, '#b8c4ca', 92, 116, 24, 6, 2);
  box(g, '#dfe6ea', 122, 66, 8, 18, 2);
  box(g, '#c03a30', 112, 60, 28, 8, 4);
  const note = (x: number, y: number, k: number) =>
    at(g, x, y, k, () => {
      disc(g, '#2b3f63', 0, 0, 4.4, 3.4);
      cut(g, '#2b3f63', 'M3,0 L3,-17 Q10,-14 10,-6 Q7,-11 4.6,-11 L4.6,0Z');
    });
  note(100, 134, 0.8);
  note(108, 152, 1);
  note(96, 170, 1.15);
  man(g, 44, 214, 96, '#2b3f63', { hat: '#c03a30', coat: false, arm: 1.7, lean: 0.1 });
  woman(g, 82, 214, 90, '#fff4de', { hair: '#7a3a1c', skin: '#f3c7a2', legs: '#f3c7a2', lean: -0.16, arm: 0.6 });
  at(g, 24, 152, 1, () => cut(g, '#dfe6ea', 'M-2,-20 L2,-20 L3,10 L-3,10Z M-7,-30 Q-9,-20 0,-18 Q9,-20 7,-30 L3,-25 L-3,-25Z'), -0.5);
  title(g, ['Rumba', 'for a Plumber'], { y: 8, px: 36, c: '#fff4de', sh: '#2b3f63' });
  small(g, l, 80, 225, 120, 9, '#2b3f63', CP);
});
A('skate', '#1b2c52', '#e8f2fa', (g, l) => {
  wash(g, fade(g, ['#14213f', '#2c4a7a', '#8ab0c8']));
  stars(g, 40, 90, 3);
  ridge(g, '#0f1a30', 128, 16, 6, true, 150);
  wash(g, fade(g, ['#cfe2ec', '#86b2ca'], 0, 140, 0, 240), 0, 140, 160, 100);
  ink(g, '#ffffff', 1.1, 'M10,190 Q60,170 90,200 T158,186 M-4,214 Q50,196 96,222 M60,158 Q100,148 150,160');
  /* what one sees of Miss Ellery */
  const leg = (x: number, r: number, f: boolean) =>
    at(
      g,
      x,
      204,
      1,
      () => {
        cut(g, '#c8433a', 'M-8,0 L-6,-52 L6,-52 L8,0Z');
        for (let i = 0; i < 4; i++) box(g, '#fff3e2', -7, -12 - i * 12, 14, 5);
        cut(g, '#fdf6ea', 'M-7,-50 L-8,-68 L9,-70 L20,-64 Q23,-58 18,-56 L7,-50Z');
        box(g, '#8a96a2', -9, -74, 32, 3);
        box(g, '#8a96a2', -5, -72, 3, 4);
        box(g, '#8a96a2', 12, -72, 3, 5);
      },
      r,
      f,
    );
  leg(62, -0.35, true);
  leg(82, 0.3, false);
  cut(g, '#3a5a48', 'M38,216 Q44,186 72,190 Q102,186 108,216 Q74,226 38,216Z');
  cut(g, '#2b3a30', 'M160,150 L126,162 L122,176 L160,184Z');
  cut(g, '#d9a03a', 'M126,160 Q112,156 104,164 Q100,170 108,172 L104,178 Q110,182 118,178 L126,177Z');
  snow(g, 40, 8);
  title(g, ['Miss Ellery', 'Learns to Skate'], { y: 8, px: 30, c: '#ffffff', sh: '#c8433a' });
  small(g, l, 80, 231, 130, 8.5, '#1b2c52');
});
A('ruth', '#b8453a', '#fff3da', (g, l) => {
  wash(g, '#efe2c2');
  const r = rng(77),
    hair = ['#3a2218', '#c98a3a', '#7a2f1c', '#1c1a1a', '#d8b46a', '#5a3a22', '#2a2028', '#a8562a', '#8a8a86'],
    skin = ['#f0c8a4', '#e6b088', '#f4d2b2', '#b87c54', '#f0c8a4', '#d89c74', '#f4d2b2', '#e6b088', '#f0d0b4'],
    dress = ['#5a8a9a', '#c8604a', '#6a7a4a', '#d9a03a', '#8a5a7a', '#3a6a5a', '#c87a8a', '#4a5a8a', '#a84a3a'];
  for (let i = 0; i < 9; i++) {
    const x = 32 + (i % 3) * 48,
      y = 72 + ((i / 3) | 0) * 46;
    g.save();
    g.beginPath();
    g.ellipse(x, y, 19, 21, 0, 0, TAU);
    g.clip();
    wash(g, ['#c9d6cc', '#e4c9a6', '#cfd8e0'][i % 3], x - 20, y - 22, 40, 44);
    const k = i % 4;
    if (k === 1) disc(g, hair[i], x, y + 1, 14, 17);
    if (k === 2) disc(g, hair[i], x, y - 15, 6, 6);
    disc(g, dress[i], x, y + 24, 16, 11);
    box(g, skin[i], x - 3, y + 6, 6, 9);
    disc(g, skin[i], x, y - 1, 8.4, 10.6);
    cut(
      g,
      hair[i],
      `M${x - 10},${y + (k === 0 ? 8 : 0)} Q${x - 13},${y - 15} ${x},${y - 14} Q${x + 13},${y - 15} ${x + 10},${y + (k === 0 ? 8 : 0)} Q${x + 8},${y - 6} ${x + r.r(-4, 5)},${y - 8} Q${x - 7},${y - 6} ${x - 10},${y}Z`,
    );
    ink(g, '#3a2218', 0.9, `M${x - 5},${y - 1} q1.6,-1.4 3.2,0 M${x + 2},${y - 1} q1.6,-1.4 3.2,0`);
    ink(g, '#b03a34', 1.4, `M${x - 2.6},${y + 5} q2.6,${r.r(0.6, 2)} 5.2,0`);
    g.restore();
    ring(g, '#b8453a', 1.6, x, y, 19, 21);
  }
  at(
    g,
    80,
    203,
    1,
    () => {
      box(g, '#fdf8ea', -26, -13, 52, 27, 1);
      ink(g, '#b8453a', 1, 'M-26,-13 L0,4 L26,-13');
      box(g, '#5a8a9a', 15, -10, 8, 9);
      cut(g, '#c8372d', 'M0,2 q-5,-6 -8,-2 q-2,5 8,11 q10,-6 8,-11 q-3,-4 -8,2Z');
    },
    -0.05,
  );
  title(g, ['Nine Girls', 'Named Ruth'], { y: 2, px: 25, c: '#b8453a' });
  small(g, l, 80, 226, 120, 9, '#5a3a22', CP);
});
A('keeper', '#122238', '#ffe6a0', (g, l) => {
  wash(g, fade(g, ['#0d1a2e', '#1d3a56', '#4a7080']));
  stars(g, 60, 150, 11);
  disc(g, '#f3ecd2', 30, 100, 9);
  disc(g, '#152a44', 34, 97, 8);
  /* the light looks the other way */
  g.save();
  g.globalCompositeOperation = 'lighter';
  cut(g, fade(g, ['rgba(255,220,140,.55)', 'rgba(255,220,140,0)'], 100, 0, 220, 0), 'M104,106 L170,84 L170,132Z');
  g.restore();
  ridge(g, '#0c1a26', 214, 8, 4);
  cut(g, '#efe6d2', 'M84,216 L90,122 L112,122 L118,216Z');
  cut(g, '#b8392e', 'M86.6,180 L88,158 L114,158 L115.4,180Z M89.2,140 L90,124 L112,124 L112.8,140Z');
  box(g, '#1c2a34', 84, 119, 34, 4);
  box(g, '#ffe29a', 90, 98, 22, 21);
  shine(g, 101, 108, 34, '#ffdf90', 0.8);
  cut(g, '#1c2a34', 'M87,98 L101,84 L115,98Z');
  man(g, 97, 119, 19, '#22303a', { hat: null, arm: 1.2 });
  woman(g, 104, 119, 18, '#22303a', { arm: 0.8, lean: -0.08 });
  at(g, 26, 206, 0.8, () => {
    cut(g, '#0a1520', 'M-24,0 L-18,10 L20,10 L28,-2Z M-4,-2 L-4,-14 L10,-14 L10,-2Z');
    disc(g, '#ffd27a', 3, -9, 1.6);
  });
  title(g, ['The Lighthouse', 'Keeper’s', 'Night Off'], { y: 6, px: 29, c: '#ffe6a0', x: 76, w: 144 });
  small(g, l, 80, 226, 146, 8.4, '#dfe8ea');
});
A('row', '#3a0f18', '#ffe9c0', (g, l) => {
  wash(g, '#17070c');
  box(g, fade(g, ['#fffaf0', '#e8dcc4'], 0, 66, 0, 142), 22, 64, 116, 78);
  shine(g, 80, 104, 96, '#fff0d0', 0.4);
  cut(g, '#5a1520', 'M0,54 L20,54 Q12,100 20,150 L0,150Z M160,54 L140,54 Q148,100 140,150 L160,150Z');
  const seat = (y: number, k: number, c: string) => {
    for (let x = -8; x < 170; x += 22 * k) box(g, c, x, y, 20 * k, 40 * k, 6 * k);
  };
  seat(146, 0.7, '#54131f');
  seat(160, 0.85, '#6a1825');
  disc(g, '#1a0c10', 52, 166, 8.6, 10);
  cut(g, '#1a0c10', 'M42,176 Q40,158 52,155 Q65,158 62,176Z');
  disc(g, '#1a0c10', 74, 165, 8, 10);
  cut(g, '#1a0c10', 'M34,192 Q36,177 52,177 Q60,177 63,182 Q66,176 76,176 Q90,177 92,192Z');
  seat(180, 1, '#841f2e');
  seat(206, 1.25, '#9a2838');
  title(g, ['Third Row,', 'Left Side'], { y: 6, px: 30, c: '#ffe9c0' });
  small(g, 'They met every Friday.', 80, 97, 100, 8.6, '#5a3a30', CP);
  small(g, 'They never saw an ending.', 80, 110, 100, 8.6, '#5a3a30', CP);
  void l;
});
// ---- Kissing, but somebody leaves
A('canoe', '#c8683a', '#fff0d4', (g, l) => {
  wash(g, fade(g, ['#f4c27a', '#e88a52', '#9a4a4a'], 0, 0, 0, 128));
  disc(g, '#fff0c4', 104, 98, 17);
  ridge(g, '#5a2f3e', 116, 14, 5, false, 130);
  ridge(g, '#3a2232', 124, 6, 8, true, 130);
  wash(g, fade(g, ['#d9805a', '#7a4658', '#2a2a44'], 0, 126, 0, 240), 0, 126, 160, 114);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) box(g, '#ffe2ac', 104 - 14 + (i % 3) * 5 - i, 130 + i * 6, 26 - i * 1.6, 1.6);
  g.globalAlpha = 1;
  at(g, 92, 158, 0.95, () => {
    woman(g, 6, 2, 46, '#f6ead2', { hair: '#2a1a1a', skin: '#c98a6a' });
    cut(g, '#8c2f24', 'M-40,-8 Q-34,8 -18,9 L30,9 Q46,8 50,-9 Q30,-1 4,-1 Q-20,-1 -40,-8Z');
    ink(g, '#5a1c16', 1, 'M-34,0 Q4,6 44,-1');
  });
  cut(g, '#16121e', 'M0,206 Q40,196 84,214 Q120,226 160,222 L160,240 L0,240Z');
  man(g, 30, 212, 74, '#16121e', { hat: null, coat: false });
  at(g, 44, 204, 1, () => cut(g, '#16121e', 'M-1.4,-62 L1.4,-62 L1.8,-14 Q6,-8 4,6 L-4,6 Q-6,-8 -1.8,-14Z'), 0.14);
  title(g, ['She Kept', 'the Canoe'], { y: 4, px: 31, c: '#fff6e0', sh: '#7a2f2a' });
  small(g, l, 112, 229, 88, 9.5, '#f0d8b4', CP);
});
A('piano', '#3f4a52', '#e9d9b6', (g, l) => {
  wash(g, fade(g, ['#7a7f78', '#8f8f80', '#5a564c']));
  wash(g, fade(g, ['#8a6f52', '#4a3828'], 0, 178, 0, 240), 0, 178, 160, 62);
  box(g, 'rgba(255,244,214,.16)', 16, 74, 30, 40);
  box(g, 'rgba(255,244,214,.16)', 116, 80, 26, 30);
  cut(g, 'rgba(255,236,180,.42)', 'M24,186 L70,184 L58,234 L0,236Z');
  at(g, 88, 188, 1, () => {
    box(g, '#2c1a12', -42, -62, 84, 62, 1);
    box(g, '#3d2618', -39, -58, 78, 22);
    box(g, '#1c100a', -45, -34, 90, 8, 1);
    box(g, '#f6efdc', -39, -33, 78, 4.4);
    for (let i = 0; i < 24; i++) if (![2, 6, 9, 13, 16, 20, 23].includes(i)) box(g, '#120c08', -37.6 + i * 3.25, -33, 1.7, 2.6);
    box(g, '#1c100a', -42, -4, 6, 6);
    box(g, '#1c100a', 36, -4, 6, 6);
    box(g, '#f3ead4', -10, -54, 9, 13);
    box(g, '#f3ead4', 0, -54, 9, 13);
    for (let i = 0; i < 4; i++) ink(g, '#8a7a5a', 0.5, `M-9,${-51 + i * 3} h7 M1,${-51 + i * 3} h7`);
  });
  at(g, 34, 212, 0.9, () => {
    cut(g, '#e8d9b8', 'M-10,0 Q-14,-20 -5,-27 L-8,-36 L-1,-33 Q6,-36 8,-29 L16,-26 Q16,-21 8,-21 Q10,-10 8,0Z');
    disc(g, '#2a1c14', 5, -29, 1.2);
    disc(g, '#2a1c14', 15.4, -25.6, 1.5);
    cut(g, '#c9b48a', 'M-9,-2 Q-22,-2 -20,-10 Q-16,-6 -9,-7Z M-5,-27 L-9,-18 L-3,-20Z');
  });
  title(g, ['The', 'Piano', 'Stays'], { x: 14, y: 2, px: 31, w: 100, c: '#f4e8cc', al: 'left', lh: 0.88 });
  small(g, l, 80, 229, 130, 9, '#f0e2c2', CP);
});
A('postcard', '#d8863a', '#2a3a4a', (g, l) => {
  wash(g, '#20303e');
  stars(g, 26, 140, 21, '#fff', 90);
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 34;
    house(g, x + 10, 216, 0.74, ['#33485a', '#2c4050', '#3a4e5e'][i % 3], '#18242e', i === 3 ? '#ffd27a' : '#1b2833');
  }
  shine(g, 118, 204, 26, '#ffcf70', 0.8);
  wash(g, '#141d26', 0, 215, 160, 25);
  man(g, 20, 228, 34, '#0b1117', { hat: null });
  at(
    g,
    82,
    62,
    1,
    () => {
      box(g, 'rgba(0,0,0,.4)', -65, -40, 134, 92);
      box(g, '#fbf4e0', -68, -44, 134, 92);
      wash(g, fade(g, ['#5ab0d0', '#f6d49a'], 0, -40, 0, 20), -64, -40, 126, 84);
      disc(g, '#fff2b0', 34, -20, 10);
      g.save();
      g.beginPath();
      g.rect(-64, -40, 126, 84);
      g.clip();
      cut(g, '#8a94a8', 'M-70,24 L-40,-14 L-24,4 L-6,-24 L16,10 L36,-8 L70,22Z');
      cut(g, '#ffffff', 'M-46,-6.4 L-40,-14 L-33,-6 L-38,-8Z M-14,-11 L-6,-24 L2,-12 L-5,-16Z');
      cut(g, '#c8a24a', 'M-70,18 Q-20,8 20,20 T70,14 L70,50 L-70,50Z');
      horse(g, 40, 40, 0.24, '#5a3a22');
      g.restore();
      title(g, ['Argentina'], { x: -8, y: 12, px: 24, w: 108, f: MK, c: '#d8372d', rim: '#fff6e0' });
    },
    -0.06,
  );
  title(g, ['Postcard from', 'the Same Town'], { y: 112, px: 23, c: '#f8d99a' });
  small(g, l, 80, 230, 130, 8.6, '#cfd8dc', CP);
});
A('half', '#e8b8b4', '#7a2f3a', (g, l) => {
  wash(g, fade(g, ['#f4cfc8', '#e9aaa6']));
  wash(g, '#c97a78', 0, 192, 160, 48);
  disc(g, '#fff', 100, 196, 58, 8);
  const tier = (y: number, w: number, h: number) => {
    box(g, '#fffaf2', 100 - w, y - h, w, h, 2);
    wash(g, '#e2b777', 97, y - h, 3, h);
    for (let i = 0; i < 3; i++) wash(g, i % 2 ? '#c8372d' : '#f3dba8', 97, y - h + 3 + (i * h) / 3, 3, h / 5);
    for (let x = 100 - w + 4; x < 98; x += 8) {
      disc(g, '#f3b6b4', x, y - 1.6, 3.4, 2.6);
      ink(g, '#f0c8c2', 1.2, `M${x - 4},${y - h + 2} q4,6 8,0`);
    }
  };
  tier(194, 52, 32);
  tier(162, 40, 28);
  tier(134, 28, 24);
  woman(g, 91, 111, 30, '#ffffff', { hair: '#5a2a1c', skin: '#e9b793', legs: '#fff' });
  g.setLineDash([3, 3]);
  ink(g, 'rgba(255,255,255,.9)', 1.2, 'M100,192 L148,192 M100,162 L140,162 L140,190 M100,134 L128,134 L128,160 M100,110 L122,110 L122,132 L128,134');
  g.setLineDash([]);
  title(g, ['Half a'], { x: 12, y: 2, px: 40, al: 'left', w: 140, c: '#7a2f3a' });
  title(g, ['Wedding'], { x: 12, y: 36, px: 40, al: 'left', w: 140, c: '#fffaf2', sh: '#c97a78' });
  small(g, l, 80, 224, 140, 9.6, '#fff4ea', CP);
});
A('soup', '#2f3f34', '#f4ecd4', (g, l) => {
  wash(g, '#f1ead8');
  g.fillStyle = 'rgba(40,80,60,.17)';
  for (let i = 0; i < 12; i += 2) g.fillRect(i * 14, 0, 14, 240);
  for (let i = 0; i < 18; i += 2) g.fillRect(0, i * 14, 160, 14);
  const plate = (x: number, y: number, full: boolean) => {
    disc(g, 'rgba(40,30,20,.18)', x + 3, y + 4, 36);
    disc(g, '#fffdf6', x, y, 36);
    ring(g, '#2f5a4a', 1.2, x, y, 31);
    ring(g, 'rgba(60,50,40,.18)', 1, x, y, 25);
    if (full) {
      at(
        g,
        x,
        y,
        1,
        () => {
          cut(g, '#8aa0a8', 'M-26,0 Q-10,-14 12,-3 L24,-10 L21,0 L24,10 L12,3 Q-10,14 -26,0Z');
          disc(g, '#1c2428', -18, -2, 1.6);
          ink(g, '#5a707a', 0.8, 'M-12,-6 q4,6 0,12 M-5,-7 q3,7 0,13 M2,-5 q3,5 0,10');
        },
        -0.3,
      );
    } else {
      ink(g, '#b8a890', 1.6, `M${x - 20},${y + 6} L${x + 18},${y - 4}`);
      for (let i = 0; i < 7; i++) ink(g, '#b8a890', 1, `M${x - 12 + i * 4.6},${y - 4 - i * 1.2 + 4} l1.6,${11 - i}`);
      disc(g, '#b8a890', x - 22, y + 6.6, 5, 4);
    }
    box(g, '#a8b0b4', x - 46, y - 18, 2.4, 36, 1);
    box(g, '#a8b0b4', x + 43, y - 18, 2.4, 36, 1);
  };
  plate(80, 116, true);
  plate(80, 198, false);
  cut(g, '#b8392e', 'M130,140 L156,134 L158,160 L134,164Z');
  title(g, ['We Should Have', 'Ordered', 'the Soup'], { y: 2, px: 27, c: '#b8392e', f: MK, lh: 0.94 });
  small(g, l, 80, 158, 132, 9, '#2f3f34', CP);
});
A('duluth', '#16181f', '#ffcf5a', (g, l) => {
  wash(g, fade(g, ['#0c1018', '#1f2a3a', '#0c0e14']));
  snow(g, 60, 14, '#dfe8f0', 0.5);
  shine(g, 38, 178, 70, '#ffe7a8', 0.9);
  shine(g, 122, 178, 70, '#ffe7a8', 0.9);
  box(g, '#8a969c', 18, 92, 124, 104, 12);
  box(g, '#b03a2c', 18, 150, 124, 20);
  box(g, '#26323c', 26, 112, 108, 38, 5);
  box(g, '#8a969c', 78, 112, 4, 38);
  box(g, '#0b0c0e', 34, 96, 92, 13, 2);
  title(g, ['DULUTH'], { y: 94, px: 13, w: 84, f: OV, wt: 800, c: '#ffcf5a' });
  disc(g, '#fffbe6', 38, 180, 8);
  disc(g, '#fffbe6', 122, 180, 8);
  box(g, '#5a656c', 56, 174, 48, 14, 2);
  for (let i = 0; i < 4; i++) box(g, '#2c343a', 60, 176.6 + i * 2.8, 40, 1.4);
  box(g, '#1a1d22', 20, 194, 24, 10, 3);
  box(g, '#1a1d22', 116, 194, 24, 10, 3);
  man(g, 54, 150, 34, '#141b22', { hat: '#3a4a5a' });
  title(g, ['Exact Fare'], { y: 4, px: 36, c: '#ffcf5a', w: 146 });
  title(g, ['to Duluth'], { y: 38, px: 36, c: '#f4ecd8', w: 146 });
  wash(g, '#1a1d26', 0, 206, 160, 34);
  small(g, l, 80, 220, 146, 9, '#f4ecd8', CP);
});
// ---- Men looking at horizons
A('squint', '#c8571e', '#1a0f0a', (g, l) => {
  wash(g, '#e27a2c');
  rays(g, '#ea8f3e', 80, 64, 18);
  cut(g, '#c98a5a', 'M8,70 Q10,150 40,170 L120,170 Q150,150 152,70Z');
  cut(g, '#a86a40', 'M8,70 Q10,150 40,170 L60,170 Q34,140 30,92Z');
  cut(g, '#150c08', 'M-6,80 Q80,38 166,80 L166,62 Q130,58 122,38 Q116,6 80,8 Q44,6 38,38 Q30,58 -6,62Z');
  const eye = (x: number, f: number) => {
    cut(g, '#1a100a', `M${x - 20},${104 - f * 3} q20,-9 40,${f * 6} l0,4 q-20,-7 -40,${-f * 5}Z`);
    cut(g, '#fff4e0', `M${x - 13},112 q13,-4 26,0 q-13,4 -26,0Z`);
    disc(g, '#2a5a6a', x, 112, 2.2, 2);
    ink(
      g,
      '#8a5230',
      1.3,
      `M${x - 15},118 q15,5 30,0 M${x + f * 18},108 l${f * 11},-4 M${x + f * 18},112 l${f * 13},0 M${x + f * 18},116 l${f * 11},4`,
    );
  };
  eye(50, -1);
  eye(110, 1);
  cut(g, '#a86a40', 'M80,104 L72,142 Q80,148 90,141Z');
  ink(g, '#5a2f1a', 2.4, 'M58,157 Q80,153 104,158');
  wash(g, '#150c08', 0, 170, 160, 70);
  title(g, ['The Man', 'Who Squinted'], { y: 168, px: 32, c: '#f4a03a', w: 146, lh: 0.92 });
  small(g, l, 80, 227, 146, 8.4, '#f4dcb8', CP);
});
A('cattle', '#4a86a8', '#fff8e6', (g, l) => {
  wash(g, fade(g, ['#2f6f98', '#7ab4cc', '#e8dcb4', '#c89a4a']));
  g.fillStyle = 'rgba(255,255,255,.96)';
  for (const [x, y, r] of [
    [54, 128, 20],
    [78, 114, 26],
    [106, 122, 22],
    [122, 134, 13],
    [36, 136, 12],
  ])
    disc(g, '#fffdf4', x, y, r);
  box(g, '#fffdf4', 26, 132, 108, 15, 7);
  g.globalAlpha = 0.25;
  box(g, '#6a8a9a', 30, 141, 100, 6, 3);
  g.globalAlpha = 1;
  wash(g, fade(g, ['#b8843a', '#7a4a22'], 0, 204, 0, 240), 0, 204, 160, 36);
  const r = rng(5);
  for (let i = 0; i < 34; i++)
    at(g, 4 + i * 4.6 + r.r(-1, 1), 207 + r.r(-0.6, 2), r.r(0.8, 1.1), () =>
      cut(g, r() < 0.3 ? '#5a3018' : '#2c1a10', 'M-3,-3 L3,-3.4 L4.6,-5 L5,-2.4 L3.2,-1.6 L3,1 L2.2,1 L2,-0.6 L-2,-0.6 L-2.2,1 L-3,1Z'),
    );
  for (const x of [30, 88, 140]) horse(g, x, 209, 0.12, '#1c100a');
  title(g, ['Cattle,'], { y: 4, px: 46, w: 146, c: '#fff8e6', sh: '#24536e' });
  title(g, ['Then Weather'], { y: 50, px: 34, w: 146, c: '#fff8e6', sh: '#24536e' });
  small(g, l, 80, 226, 110, 10, '#fff0cc', CP);
});
A('skipper', '#1f4a48', '#ffd23a', (g, l) => {
  wash(g, fade(g, ['#16302f', '#2f6a62', '#9ab8a0']));
  rain(g, 90, 'rgba(220,240,230,.4)', 14, 8, 18);
  at(g, 80, 190, 1, () => {
    cut(g, '#e0a81c', 'M-62,30 Q-60,-34 -30,-44 L30,-44 Q60,-34 62,30Z');
    ink(g, '#a8780c', 2, 'M0,-40 L0,30 M-34,-20 Q-30,10 -36,30 M34,-20 Q30,10 36,30');
    cut(g, '#d9a27a', 'M-24,-88 Q-26,-50 0,-44 Q26,-50 24,-88Z');
    cut(g, '#eef0ea', 'M-25,-72 Q-28,-34 0,-30 Q28,-34 25,-72 Q18,-62 0,-63 Q-18,-62 -25,-72Z');
    ink(g, '#7a4a34', 2, 'M-9,-57 L9,-57');
    disc(g, '#c9835c', 0, -71, 4.6, 6);
    cut(g, '#2a2420', 'M-16,-80 l10,0 l0,2 l-10,0Z M6,-80 l10,0 l0,2 l-10,0Z');
    cut(g, '#fff', 'M-17,-88 l12,2 l0,3 l-12,-1Z M17,-88 l-12,2 l0,3 l12,-1Z');
    cut(g, '#f0bc24', 'M-40,-82 Q-30,-122 0,-122 Q30,-122 40,-82 Q20,-94 0,-94 Q-20,-94 -40,-82Z');
  });
  ridge(g, '#1c4a46', 214, 16, 12);
  ridge(g, '#123632', 222, 14, 5);
  title(g, ['The Skipper', 'Says Nothing'], { y: 4, px: 28, c: '#ffd23a' });
  small(g, l, 80, 229, 120, 9.6, '#e8f0e0', CP);
});
A('well', '#b8421e', '#ffe2a8', (g, l) => {
  wash(g, fade(g, ['#8c2a1a', '#d85a24', '#f4a83c'], 0, 0, 0, 180));
  disc(g, '#ffe08a', 46, 150, 40);
  ridge(g, '#7a2c18', 178, 14, 4, false, 190);
  wash(g, fade(g, ['#c86a2a', '#6a2c14'], 0, 182, 0, 240), 0, 182, 160, 58);
  const c = '#1c0c08';
  /* they have come all that way */
  for (const [x, y, k] of [
    [18, 189, 0.2],
    [36, 191, 0.23],
    [57, 193, 0.26],
    [81, 195, 0.3],
  ]) {
    horse(g, x, y, k, c);
    g.globalAlpha = 0.3;
    disc(g, c, x + 2, y + 1, 40 * k, 1.6);
    g.globalAlpha = 1;
  }
  /* and there it is, with the bucket hung up to dry */
  at(g, 126, 214, 1, () => {
    cut(g, '#8a5a38', 'M-22,0 L-20,-22 L20,-22 L22,0 Q0,7 -22,0Z');
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 5; k++) box(g, ['#a8744a', '#7a4c2e', '#96653f'][(i + k * 2) % 3], -20 + k * 8.2 + (i % 2) * 3, -20 + i * 7, 7, 5.6, 1.4);
    disc(g, '#1c0c08', 0, -22, 20, 4.6);
    for (const q of [-17, 17]) box(g, c, q - 1.4, -66, 2.8, 46);
    cut(g, c, 'M-27,-62 L0,-80 L27,-62 L22,-60 L0,-74 L-22,-60Z');
    box(g, c, -18, -56, 36, 3, 1);
    ink(g, c, 1, 'M2,-54 V-42 M-3,-36 Q2,-46 7,-36');
    cut(g, c, 'M-4,-37 L8,-37 L6.4,-25 L-2.4,-25Z');
  });
  title(g, ['The Well Was', 'Already Dry'], { y: 4, px: 34, w: 148, c: '#ffe2a8', sh: '#5a1810' });
  small(g, l, 80, 229, 148, 8.8, '#ffe2a8', CP);
});
A('fence', '#d9b06a', '#4a2a18', (g, l) => {
  wash(g, fade(g, ['#e9dcb8', '#e2c184', '#b8803e']));
  ridge(g, '#c89a56', 122, 16, 6);
  ridge(g, '#b8803e', 150, 14, 2);
  /* it comes from far away, goes past you and round the back */
  const post = (x: number, y: number, k: number) => box(g, '#4a2a18', x - 1.4 * k, y - 18 * k, 2.8 * k, 18 * k, 0.4);
  const P: [number, number, number][] = [];
  for (let i = 0; i <= 30; i++) {
    const a = -0.35 + (i / 30) * (TAU * 0.86),
      z = 1 + 0.55 * Math.cos(a),
      k = 0.32 + 1.25 * Math.pow((Math.cos(a) + 1) / 2, 1.6);
    P.push([84 + Math.sin(a) * 74 * (0.5 + 0.5 * z), 122 + Math.pow((Math.cos(a) + 1) / 2, 1.2) * 88, k]);
  }
  for (const h of [0.86, 0.5])
    for (let i = 0; i < 30; i++) {
      const [x, y, k] = P[i],
        [u, v, m] = P[i + 1];
      ink(g, '#6a4a30', 0.5 + k * 0.5, `M${x},${y - 18 * k * h} L${u},${v - 18 * m * h}`);
    }
  [...P].sort((a, b) => a[1] - b[1]).forEach((p) => post(...p));
  man(g, 26, 238, 46, '#2a1810');
  at(g, 38, 210, 1, () => cut(g, '#2a1810', 'M-1,0 L1,0 L1,-16 L-1,-16Z M-6,-20 L6,-20 L6,-15 L-6,-15Z'), 0.5);
  title(g, ['The Fence', 'Goes All the', 'Way Around'], { y: 2, px: 29, c: '#6a2c18', lh: 0.94 });
  small(g, 'It took him nine years.', 104, 222, 104, 8.4, '#2a1810', CP);
  small(g, 'He was on the outside.', 104, 231, 104, 8.4, '#2a1810', CP);
  void l;
});
A('undertaker', '#1a0c0e', '#f4e6c8', (g, l) => {
  wash(g, '#b8261c');
  disc(g, '#f6ead0', 80, 132, 52);
  ridge(g, '#1a0c0e', 196, 8, 9);
  horse(g, 82, 200, 1.02, '#1a0c0e', true, 1);
  /* the tape measure */
  ink(g, '#e8b43a', 2.4, 'M62,140 Q40,146 26,170 Q20,182 24,192');
  for (let i = 0; i < 6; i++) ink(g, '#1a0c0e', 0.8, `M${54 - i * 5.4},${143 + i * 6.4} l3,3`);
  wash(g, '#1a0c0e', 0, 200, 160, 40);
  title(g, ['The Undertaker', 'Rides Ahead'], { y: 6, px: 34, w: 150, c: '#f6ead0', sh: '#1a0c0e' });
  small(g, l, 80, 220, 120, 11, '#f6ead0', CP);
});
// ---- Not before bed
A('stairs', '#0d1216', '#c8d8d0', (g, l) => {
  wash(g, '#0b0f12');
  /* wet footprints going up, one step left out */
  for (let i = 0; i < 9; i++) {
    const y = 214 - i * 15.5,
      w = 128 - i * 9.5,
      h = 12.5 - i * 0.5,
      c = 60 - i * 5.4;
    box(g, `rgb(${c * 0.72 + 8},${c * 0.86 + 8},${c * 0.84 + 8})`, 80 - w / 2, y, w, h);
    box(g, 'rgba(255,255,255,.1)', 80 - w / 2, y, w, 1);
    box(g, '#040607', 80 - w / 2, y + h, w, 3.4);
    if (i !== 4 && i < 8) {
      const s = 1 - i * 0.075,
        x = 80 + (i % 2 ? 9 : -9) * s;
      g.globalAlpha = 0.85 - i * 0.05;
      at(
        g,
        x,
        y + h * 0.5,
        s,
        () => {
          disc(g, '#a8d0cc', 0, 2.6, 3.1, 2.2);
          disc(g, '#a8d0cc', 0.4, -1.4, 3.9, 2.4);
          for (let k = 0; k < 5; k++) disc(g, '#a8d0cc', -3.4 + k * 1.7, -4.6 + Math.abs(k - 1.4) * 0.5, 0.9 - k * 0.08, 0.9);
        },
        0,
        i % 2 > 0,
      );
      g.globalAlpha = 1;
    }
  }
  shine(g, 80, 210, 110, '#6a8a84', 0.35);
  title(g, ['It Knows', 'the Stairs'], { y: 4, px: 34, w: 140, f: CP, wt: 700, c: '#d8e8e0', lh: 0.86 });
  small(g, l, 80, 232, 130, 8.6, '#8fb0a8', CP);
});
A('barn', '#1c1a2c', '#ffb45a', (g, l) => {
  wash(g, fade(g, ['#0f1020', '#2a2742', '#54455a'], 0, 0, 0, 200));
  stars(g, 50, 120, 31);
  ridge(g, '#17141f', 186, 6, 3);
  cut(g, '#3a1418', 'M58,196 L58,132 L74,108 L102,92 L130,108 L146,132 L146,196Z');
  ink(g, '#5a2226', 1.2, 'M58,132 L74,108 L102,92 L130,108 L146,132');
  box(g, '#ffb45a', 90, 144, 24, 52);
  shine(g, 102, 170, 52, '#ffa040', 0.75);
  cut(g, '#241014', 'M84,142 L100,144 L100,196 L84,198Z');
  cut(g, 'rgba(255,170,80,.4)', 'M90,196 L114,196 L134,240 L60,240Z');
  for (let i = 0; i < 3; i++) {
    ink(g, `rgba(255,210,140,${0.9 - i * 0.25})`, 1.5, `M${76 - i * 9},${116 - i * 7} q-8,-9 -4,-20 M${128 + i * 9},${116 - i * 7} q8,-9 4,-20`);
  }
  /* poles that stop before they get there */
  for (const [x, k] of [
    [8, 1],
    [34, 0.72],
  ]) {
    box(g, '#0d0b14', x, 196 - 88 * k, 3 * k, 88 * k);
    box(g, '#0d0b14', x - 9 * k, 196 - 80 * k, 21 * k, 2.4 * k);
  }
  ink(g, '#0d0b14', 0.8, 'M1,116 Q18,128 30,138 M15,116 Q24,126 40,138');
  man(g, 66, 224, 42, '#0b0910', { hat: null });
  shine(g, 57, 212, 14, '#ffd080', 1);
  title(g, ['The Barn', 'Is Ringing'], { y: 4, px: 34, w: 146, c: '#ffb45a' });
  small(g, l, 80, 233, 146, 8.6, '#f0dcc4', CP);
});
A('coats', '#3a1f2a', '#e8d6b0', (g, l) => {
  wash(g, fade(g, ['#4a3a34', '#2c201e']));
  for (let i = 0; i < 9; i++) box(g, 'rgba(0,0,0,.14)', i * 19, 60, 1, 150);
  box(g, '#1c1210', 0, 92, 160, 6);
  wash(g, '#1a1010', 0, 208, 160, 32);
  const c = ['#5a5248', '#3f4a4a', '#6a5a44', '#4a4038', '#54504c', '#3a3f48', '#665848', '#484440', '#525a54', '#b3261e'];
  for (let i = 0; i < 10; i++) {
    const x = 13 + i * 15.1,
      L = 78 + ((i * 7) % 5) * 7;
    disc(g, '#b89a5a', x, 95, 1.8);
    cut(g, c[i], `M${x},96 Q${x - 8},100 ${x - 8.4},112 L${x - 9},${96 + L} L${x + 9},${96 + L} L${x + 8.4},112 Q${x + 8},100 ${x},96Z`);
    ink(g, 'rgba(0,0,0,.35)', 0.9, `M${x},100 L${x},${96 + L} M${x - 5},112 L${x - 6},${90 + L}`);
  }
  /* shoes under the last one */
  cut(g, '#0c0808', 'M140,212 L146,212 L146,206 L141,206 Q134,209 134,212Z M151,212 L157,212 L157,206 L152,206 Q146,209 146,212Z');
  for (let i = 0; i < 3; i++) ink(g, 'rgba(255,240,230,.5)', 1, `M${144 + i * 5},${90 - i * 2} q-3,-7 0,-12 q3,-6 0,-12`);
  title(g, ['Nine Guests,', 'Ten Coats'], { y: 8, px: 30, w: 144, c: '#e8d6b0' });
  small(g, l, 80, 226, 144, 9, '#e8d6b0', CP);
});
A('cellar', '#0a0a0a', '#a8ff3a', (g, l) => {
  wash(g, '#0c0d0c');
  const r = rng(3);
  for (let i = 0; i < 900; i++) {
    const v = r.r(20, 90);
    box(g, `rgba(${v},${v},${v},.5)`, r() * 160, r() * 240, 1.4, 1.4);
  }
  shine(g, 80, 180, 110, '#e8ece0', 0.5);
  cut(g, '#6a6c66', 'M20,118 L140,118 L156,232 L4,232Z');
  cut(g, '#050505', 'M50,128 L110,128 L122,222 L38,222Z');
  for (let i = 0; i < 5; i++) box(g, `rgba(150,152,146,${0.5 - i * 0.1})`, 42 + i * 3, 206 - i * 15, 76 - i * 6, 4);
  cut(g, '#8a8c84', 'M50,128 L22,96 L10,190 L38,222Z');
  cut(g, '#7c7e76', 'M110,128 L138,96 L150,190 L122,222Z');
  ink(g, '#3a3b37', 1.4, 'M22,118 L34,196 M32,110 L42,178 M138,118 L126,196 M128,110 L118,178');
  title(g, ['Cellar Door,', 'Cellar Stairs,', 'Cellar'], { x: 78, y: 2, px: 28, w: 146, f: MK, c: '#a8ff3a', rot: -0.05, lh: 0.92 });
  small(g, l, 80, 232, 90, 11, '#a8ff3a', MK, 400);
});
A('waving', '#22304e', '#ffd98a', (g, l) => {
  wash(g, fade(g, ['#131a30', '#2b3a5c', '#5a6480'], 0, 0, 0, 170));
  stars(g, 40, 100, 21);
  ridge(g, '#18203a', 128, 16, 8);
  wash(g, fade(g, ['#33503f', '#141f1c'], 0, 156, 0, 240), 0, 156, 160, 84);
  /* three houses, and at every window the same good evening */
  for (const [x, y, s] of [
    [27, 162, 0.86],
    [133, 162, 0.86],
    [80, 158, 1.12],
  ]) {
    shine(g, x, y - 24 * s, 34 * s, '#ffcf7a', 0.55);
    at(g, x, y, s, () => {
      box(g, '#2a3250', -24, -43, 48, 43);
      cut(g, '#121829', 'M-30,-41 L0,-68 L30,-41Z');
      box(g, '#121829', 12, -70, 6, 18);
      box(g, '#ffe3a0', -14, -38, 28, 29);
      man(g, -2, -9, 25, '#1a1424', { hat: null, coat: false, arm: 2.72 });
      box(g, '#ece2cc', -15.4, -9.6, 30.8, 2);
    });
  }
  /* who waves back */
  man(g, 66, 214, 50, '#0c1019', { hat: null, coat: false, arm: 2.5 });
  woman(g, 92, 214, 46, '#0c1019', { arm: 0.1 });
  for (let i = 0; i < 10; i++) cut(g, '#e8e4d8', `M${i * 18 - 8},220 l0,-15 l4,-5 l4,5 l0,15Z`);
  box(g, '#e8e4d8', 0, 209, 160, 2.6);
  title(g, ['The Neighbors', 'Are Waving'], { y: 2, px: 31, w: 146, c: '#ffe3a0', sh: '#0c1019' });
  small(g, l, 80, 226, 130, 9.6, '#ffe3a0', CP);
});
A('snowman', '#22406a', '#f4f8fa', (g, l) => {
  wash(g, fade(g, ['#132548', '#2f5684', '#8fb0ca'], 0, 0, 0, 190));
  stars(g, 40, 100, 8);
  house(g, 34, 168, 0.95, '#1b3050', '#0f1d34', '#ffd27a');
  ridge(g, '#dfeaf2', 178, 10, 3);
  const sm = (x: number, y: number, s: number, face: boolean) =>
    at(g, x, y, s, () => {
      const q = fade(g, ['#ffffff', '#b8cce0'], -20, 0, 26, 0);
      disc(g, q, 0, -16, 21, 18);
      disc(g, q, 0, -44, 15, 14);
      disc(g, q, 0, -66, 10.5, 10.5);
      ink(g, '#3a2a20', 1.6, 'M-14,-48 L-30,-60 M14,-48 L30,-58');
      if (face) {
        disc(g, '#1a1a20', -3.6, -68, 1.3);
        disc(g, '#1a1a20', 3.6, -68, 1.3);
        cut(g, '#e8842a', 'M0,-65 L12,-62 L0,-62.4Z');
        ink(g, '#1a1a20', 0.8, 'M-4,-60 Q0,-57.6 4,-60');
      } else {
        disc(g, '#2a3a50', 0, -75, 13, 2.6);
        cut(g, '#2a3a50', 'M-8,-75 L-7,-86 L7,-86 L8,-75Z');
      }
    });
  sm(52, 206, 0.6, true);
  sm(112, 222, 1.12, false);
  g.globalAlpha = 0.3;
  disc(g, '#1b3050', 122, 222, 34, 4);
  g.globalAlpha = 1;
  /* a track to it, and none from it */
  for (let i = 0; i < 7; i++) disc(g, '#9ab4cc', 74 + i * 4 + (i % 2) * 3, 196 + i * 4, 1.8, 1.1);
  snow(g, 60, 5);
  title(g, ['Somebody Else’s', 'Snowman'], { y: 6, px: 34, w: 146, c: '#ffffff', sh: '#0f1d34' });
  small(g, l, 80, 232, 130, 9, '#132548', CP);
});
// ---- From space, or going there
A('tuesday', '#d8522a', '#fff0b8', (g, l) => {
  wash(g, fade(g, ['#1a2a5a', '#7a3a6a', '#e8703a', '#f8b84a']));
  stars(g, 40, 90, 2);
  disc(g, '#5ab4a0', 130, 86, 20);
  g.save();
  g.translate(130, 86);
  g.rotate(-0.35);
  ring(g, '#f6d88a', 3, 0, 0, 33, 7);
  g.restore();
  ridge(g, '#a8401f', 190, 18, 7);
  ridge(g, '#7a2a18', 208, 12, 3);
  /* the calendar they landed next to */
  at(
    g,
    62,
    152,
    1,
    () => {
      box(g, 'rgba(60,10,10,.4)', -24, -36, 58, 84);
      box(g, '#fffaf0', -30, -42, 58, 84, 2);
      box(g, '#c8372d', -30, -42, 58, 18, 2);
      small(g, 'TUESDAY', -1, -32.6, 50, 11, '#fffaf0', OV, 800);
      title(g, ['14'], { x: -1, y: -30, px: 58, w: 50, c: '#2a2a3a' });
      ring(g, '#8a8f98', 2, -16, -43, 3, 4);
      ring(g, '#8a8f98', 2, 14, -43, 3, 4);
    },
    -0.07,
  );
  at(g, 120, 206, 1, () => {
    cut(g, '#e4e8ea', 'M-9,-8 Q-12,-46 0,-66 Q12,-46 9,-8Z');
    cut(g, '#c8372d', 'M-9,-14 L-20,2 L-8,-4Z M9,-14 L20,2 L8,-4Z M-5.4,-50 Q-3,-60 0,-66 Q3,-60 5.4,-50Z');
    disc(g, '#3a7a9a', 0, -36, 3.6);
    ink(g, '#8a8f98', 1.4, 'M-6,-6 L-10,4 M6,-6 L10,4');
  });
  for (let i = 0; i < 4; i++) man(g, 26 + i * 9, 224 + (i % 2) * 2, 22, ['#f0e4c4', '#5ab4a0', '#f8b84a', '#f0e4c4'][i], { hat: null });
  title(g, ['The Planet', 'That Was Also', 'Tuesday'], { y: 0, px: 29, c: '#fff0b8', sh: '#5a1f3a', lh: 0.9 });
  small(g, l, 80, 233, 154, 7.4, '#fff0b8');
});
A('astronaut', '#e8b22a', '#1c2c3a', (g, l) => {
  wash(g, '#f2c23a');
  wash(g, fade(g, ['#4a9ab0', '#1f5a72'], 0, 150, 0, 240), 0, 150, 160, 90);
  ink(g, '#8ac8d4', 1, 'M4,166 h26 M120,160 h34 M10,196 h20 M128,200 h28 M70,222 h34');
  cut(g, '#c9ced0', 'M112,150 L120,112 Q134,102 148,112 L156,150 Q134,160 112,150Z');
  box(g, '#5a6468', 128, 120, 12, 10, 3);
  cut(g, '#8a4a2a', 'M112,150 Q134,160 156,150 L154,158 Q134,166 114,158Z');
  at(g, 66, 182, 1, () => {
    cut(g, '#f4f4ee', 'M-32,10 Q-36,-34 -18,-42 L18,-42 Q36,-34 32,10 Q0,18 -32,10Z');
    cut(g, '#d4d6d2', 'M22,-36 Q44,-30 50,-14 L42,-8 Q34,-20 22,-20Z');
    disc(g, '#e8d8c8', 48, -9, 5.4);
    box(g, '#c8372d', -14, -24, 28, 13, 2);
    disc(g, '#f4d23a', -7, -17.6, 2);
    disc(g, '#5ac8a0', 0, -17.6, 2);
    disc(g, '#f4f4ee', 0, -60, 25, 24);
    disc(g, '#10151c', 1, -58, 19, 17);
    cut(g, 'rgba(255,255,255,.5)', 'M-12,-66 Q-8,-73 2,-73 Q-6,-68 -9,-60Z');
  });
  const duck = (x: number, y: number, s: number, f = false) =>
    at(
      g,
      x,
      y,
      s,
      () => {
        cut(g, '#fffdf4', 'M-14,0 Q-16,-8 -8,-7 Q0,-9 4,-9 Q3,-18 9,-18 Q15,-18 14,-11 Q12,-4 8,2 Q-4,6 -14,0Z');
        cut(g, '#e8702a', 'M14,-14 L21,-12 L14,-10Z');
        disc(g, '#1a1a1a', 10, -14, 1);
      },
      0,
      f,
    );
  duck(18, 206, 0.9);
  duck(122, 212, 1, true);
  duck(132, 186, 0.7, true);
  duck(40, 222, 0.8);
  title(g, ['Please Do Not Feed', 'the Astronaut'], { y: 4, px: 40, w: 150, c: '#1c2c3a', lh: 0.94 });
  small(g, l, 80, 233, 146, 8.4, '#fff8e0');
});
A('casserole', '#3a6a3a', '#ffe86a', (g, l) => {
  wash(g, fade(g, ['#0f2424', '#24504a', '#6a9a5a']));
  stars(g, 30, 80, 17);
  at(g, 82, 88, 1, () => {
    disc(g, '#b8e0c8', 0, -8, 18, 14);
    cut(g, '#8a9aa0', 'M-48,0 Q-20,-14 0,-14 Q20,-14 48,0 Q20,12 0,12 Q-20,12 -48,0Z');
    for (let i = -3; i <= 3; i++) disc(g, '#ffe86a', i * 12, 2 - Math.abs(i) * 0.8, 2.6);
  });
  cut(g, fade(g, ['rgba(255,250,170,.85)', 'rgba(255,250,170,.15)'], 0, 98, 0, 208), 'M66,98 L98,98 L126,210 L38,210Z');
  cut(g, '#1a2c20', 'M0,206 L160,206 L160,240 L0,240Z');
  box(g, '#fff4e2', 10, 204, 140, 5);
  for (let i = 0; i < 10; i++) cut(g, i % 2 ? '#c8372d' : '#fff4e2', `M${10 + i * 14},208 h14 l-7,10Z`);
  /* the dish, on its way */
  at(
    g,
    82,
    168,
    1,
    () => {
      cut(g, '#e8dcc4', 'M-24,-8 L24,-8 L20,10 L-20,10Z');
      box(g, '#e8dcc4', -31, -6, 62, 4, 2);
      for (let i = 0; i < 5; i++) cut(g, '#4a8ab0', `M${-16 + i * 8},4 l3,-5 l3,5Z`);
      disc(g, '#d9952e', 0, -9, 22, 5);
      disc(g, '#f0c05a', -7, -11, 5, 2.4);
      disc(g, '#f0c05a', 8, -10, 6, 2.4);
      ink(g, 'rgba(255,255,255,.8)', 1.2, 'M-8,-18 q-3,-5 0,-9 M2,-19 q3,-5 0,-10 M11,-17 q-3,-5 0,-9');
    },
    0.08,
  );
  /* polite guests, too tall */
  for (const [x, h] of [
    [18, 78],
    [34, 88],
    [140, 84],
  ]) {
    cut(g, '#0c1a14', `M${x - 7},210 L${x - 4},${210 - h * 0.7} L${x + 4},${210 - h * 0.7} L${x + 7},210Z`);
    disc(g, '#0c1a14', x, 210 - h * 0.8, 6, 9);
    disc(g, '#0c1a14', x, 210 - h * 0.88, 10, 1.8);
    cut(g, '#0c1a14', `M${x - 5},${210 - h * 0.88} l1,-7 h8 l1,7Z`);
    disc(g, '#c8ff8a', x - 2.2, 210 - h * 0.8, 1.1, 1.7);
    disc(g, '#c8ff8a', x + 2.2, 210 - h * 0.8, 1.1, 1.7);
  }
  title(g, ['They Came for', 'the Casserole'], { y: 2, px: 30, w: 148, c: '#ffe86a', sh: '#0a1a18' });
  small(g, l, 80, 228, 146, 8.6, '#f4f0d0');
});
A('earl', '#101216', '#e8e4d8', (g, l) => {
  wash(g, '#08090c');
  stars(g, 90, 180, 44);
  disc(g, '#3a78a8', 116, 98, 19);
  cut(g, '#e8f0ea', 'M102,90 q9,-8 18,-2 q8,2 12,-2 q-4,10 -14,8 q-8,2 -16,-4Z M108,108 q10,-6 20,0 q-8,8 -20,0Z');
  disc(g, 'rgba(8,9,12,.55)', 122, 102, 19);
  ridge(g, fade(g, ['#c9c6bc', '#6a6860'], 0, 178, 0, 240), 186, 8, 5);
  for (const [x, y, r] of [
    [24, 214, 13],
    [120, 206, 9],
    [92, 230, 16],
    [148, 226, 7],
    [56, 200, 5],
  ]) {
    disc(g, '#8f8c82', x, y, r, r * 0.34);
    disc(g, '#a8a59a', x + 1, y + 1, r * 0.8, r * 0.22);
  }
  at(g, 34, 188, 0.7, () => {
    box(g, '#d8d4c8', -18, -22, 36, 22, 3);
    box(g, '#2a2c30', -5, -15, 10, 15, 1);
    box(g, '#17181b', 9, -16, 6, 6, 1);
    ink(g, '#d8d4c8', 1.4, 'M8,-22 L14,-40 M14,-40 l5,3 M14,-40 l-5,1');
  });
  at(g, 92, 206, 1, () => {
    ink(g, '#c8372d', 1.7, 'M-9,-10 L4,-10 L10,-24 M-9,-10 L-11,0 M4,-10 L6,0');
    ink(g, '#f4f0e4', 3.4, 'M7,-21 L2,-12 L-7,-12 L-9,-3');
    disc(g, '#f4f0e4', 8, -27, 4.6);
    disc(g, '#24303c', 6.6, -27, 2.6, 2.8);
  });
  title(g, ['Moon,'], { x: 12, y: 0, px: 54, w: 138, al: 'left', c: '#f4f0e4' });
  title(g, ['Population Earl'], { x: 12, y: 50, px: 24, w: 100, al: 'left', c: '#e8a83a' });
  small(g, l, 80, 231, 136, 9, '#1a1a1c', CP);
});
A('robot', '#3a9aa0', '#fff6de', (g, l) => {
  wash(g, fade(g, ['#7ad0d0', '#d8f0dc'], 0, 0, 0, 150));
  disc(g, '#ffe27a', 28, 86, 13);
  house(g, 116, 160, 1.15, '#f0a08a', '#c84a3a', '#fff6de');
  wash(g, '#5aa84a', 0, 158, 160, 82);
  for (let i = 0; i < 8; i++) cut(g, i % 2 ? '#4a983e' : '#66b454', `M${i * 20},158 L${i * 20 + 20},158 L${i * 40 - 60},240 L${i * 40 - 100},240Z`);
  at(g, 62, 206, 1.04, () => {
    const s = '#c4ccd0',
      d = '#7f8b92';
    box(g, d, -11, -26, 7, 26, 1);
    box(g, d, 4, -26, 7, 26, 1);
    box(g, '#4a565c', -15, -4, 13, 5, 2);
    box(g, '#4a565c', 2, -4, 13, 5, 2);
    box(g, s, -19, -66, 38, 42, 4);
    box(g, '#e8e2ca', -13, -58, 26, 14, 2);
    disc(g, '#c8372d', -7, -51, 2.6);
    disc(g, '#e8a82a', 0, -51, 2.6);
    disc(g, '#3a7a4a', 7, -51, 2.6);
    box(g, s, -14, -92, 28, 23, 3);
    disc(g, '#fff6b0', -6, -82, 4);
    disc(g, '#fff6b0', 6, -82, 4);
    disc(g, '#24303c', -5, -82, 1.6);
    disc(g, '#24303c', 7, -82, 1.6);
    ink(g, '#4a565c', 1.4, 'M-6,-74 h12 M0,-92 v-8');
    disc(g, '#c8372d', 0, -102, 2.6);
    ink(g, d, 5.6, 'M-19,-60 L-31,-72 L-36,-92');
    ink(g, s, 3, 'M-36,-92 l-5,-7 M-36,-92 l0,-9 M-36,-92 l5,-7');
    ink(g, d, 5.6, 'M19,-60 L34,-48 L46,-42');
    ink(g, '#c84a3a', 2.6, 'M46,-42 L66,-4');
    box(g, '#c84a3a', 58, -8, 20, 8, 2);
    disc(g, '#2a2a2a', 64, 1, 5);
  });
  for (let i = 0; i < 9; i++) cut(g, '#fffdf6', `M${i * 18},240 L${i * 18},214 L${i * 18 + 6},208 L${i * 18 + 12},214 L${i * 18 + 12},240Z`);
  wash(g, '#fffdf6', 0, 222, 160, 5);
  title(g, ['The Robot Keeps', 'a Nicer Lawn'], { y: 2, px: 32, w: 150, c: '#c8372d', rim: '#fff6de' });
  small(g, l, 80, 233.6, 90, 9, '#2a4a4a', MK, 400);
});
A('comet', '#1c1a4a', '#fff0a0', (g, l) => {
  wash(g, fade(g, ['#0c0c2c', '#28286a', '#6a4a8a']));
  stars(g, 70, 190, 19);
  g.save();
  g.globalCompositeOperation = 'lighter';
  cut(g, fade(g, ['rgba(170,220,255,.0)', 'rgba(200,235,255,.75)'], 10, 60, 104, 128), 'M-10,40 L100,116 L88,140 L-10,92Z');
  g.restore();
  shine(g, 100, 130, 50, '#dff2ff', 1);
  disc(g, '#ffffff', 100, 130, 15);
  /* the cord */
  ink(g, '#e8e2ca', 1.2, 'M100,145 L100,184');
  disc(g, '#e8e2ca', 100, 187, 3);
  cut(g, '#12102a', 'M0,240 L0,214 L22,214 L22,204 L32,204 L32,212 L92,202 L160,214 L160,240Z');
  man(g, 52, 211, 26, '#07061a', { hat: null, coat: false });
  woman(g, 64, 210, 24, '#07061a');
  man(g, 75, 209, 15, '#07061a', { hat: null, coat: false });
  man(g, 84, 208, 18, '#07061a', { hat: null, coat: false, arm: 2.7 });
  title(g, ['Somebody Left', 'the Comet On'], { y: 4, px: 34, w: 148, c: '#fff0a0' });
  small(g, l, 80, 228, 140, 9.2, '#e4defa');
});
// ---- For everybody in the car
A('moose', '#1f6a9a', '#ffe04a', (g, l) => {
  wash(g, fade(g, ['#5ac0e0', '#c4ecec'], 0, 0, 0, 160));
  disc(g, '#ffffff', 26, 88, 9);
  disc(g, '#ffffff', 38, 84, 12);
  disc(g, '#ffffff', 50, 89, 8);
  at(g, 88, 192, 1, () => {
    cut(g, '#f8f4e6', 'M-80,-14 L80,-14 L70,14 L-68,14Z');
    box(g, '#c8372d', -78, -8, 156, 5);
    box(g, '#f8f4e6', 34, -54, 36, 40, 3);
    for (let i = 0; i < 3; i++) box(g, '#3a7a9a', 38 + i * 10, -48, 7, 9, 1);
    box(g, '#c8372d', 44, -78, 14, 24);
    box(g, '#24303c', 44, -80, 14, 6);
  });
  /* he is looking at the water */
  at(g, 56, 180, 1.02, () => {
    const b = '#6a4028',
      d = '#4a2a1a';
    box(g, d, -22, -34, 6, 34);
    box(g, b, -13, -34, 6, 34);
    box(g, d, 12, -34, 6, 34);
    box(g, b, 21, -34, 6, 34);
    cut(g, b, 'M-26,-32 Q-30,-62 -6,-64 Q14,-62 28,-58 Q34,-46 30,-30 Q4,-24 -26,-32Z');
    cut(g, b, 'M-12,-58 Q-24,-76 -22,-90 L-6,-94 Q4,-78 6,-60Z');
    cut(g, b, 'M-8,-96 Q-14,-104 -24,-102 L-44,-88 Q-50,-80 -42,-76 Q-34,-74 -24,-80 L-10,-82Z');
    cut(g, d, 'M-44,-86 Q-50,-80 -42,-76 Q-38,-76 -36,-79Z');
    disc(g, '#1a100a', -22, -94, 1.7);
    cut(
      g,
      '#d8b888',
      'M-10,-100 Q-4,-108 4,-112 Q-6,-124 2,-130 Q4,-120 9,-118 Q10,-130 18,-130 Q16,-120 20,-114 Q28,-120 32,-114 Q24,-102 6,-100 Q-4,-98 -10,-100Z',
    );
    cut(g, '#d8b888', 'M-16,-102 Q-24,-108 -28,-114 Q-36,-112 -38,-120 Q-30,-120 -28,-122 Q-30,-130 -24,-132 Q-18,-122 -14,-104Z');
    cut(g, '#c8372d', 'M-20,-78 L4,-82 L6,-72 L-18,-68Z M-6,-72 L2,-73 L6,-52 L-1,-50Z');
  });
  at(g, 18, 180, 1, () => {
    box(g, '#8a5a2a', -10, -14, 20, 14, 2);
    ink(g, '#5a3818', 1.6, 'M-4,-14 q0,-4 4,-4 q4,0 4,4');
    box(g, '#e8d28a', -6, -10, 6, 5);
  });
  wash(g, fade(g, ['#2f8ab4', '#1a5a86'], 0, 198, 0, 240), 0, 200, 160, 40);
  ink(g, '#a8e0ec', 1.3, 'M4,208 q6,-4 12,0 t12,0 M50,212 q6,-4 12,0 t12,0 M110,206 q6,-4 12,0 t12,0');
  title(g, ['The Moose', 'Took the Ferry'], { y: 0, px: 30, w: 148, c: '#ffe04a', rim: '#1a4a72' });
  small(g, l, 80, 226, 120, 12, '#ffffff', CAP, 400);
});
A('silo', '#b8372d', '#fff0c8', (g, l) => {
  wash(g, fade(g, ['#8ad0e4', '#f4ecc8'], 0, 0, 0, 180));
  ridge(g, '#8ab45a', 170, 12, 4);
  cut(g, '#a8322a', 'M6,190 L6,142 L22,120 L44,112 L66,120 L82,142 L82,190Z');
  ink(g, '#fff0c8', 1.6, 'M30,190 L30,156 L58,156 L58,190 M30,156 L58,190 M58,156 L30,190 M6,142 L22,120 L44,112 L66,120 L82,142');
  at(g, 118, 192, 1, () => {
    box(g, '#c4c8c4', -20, -90, 40, 92, 4);
    for (let i = 0; i < 6; i++) box(g, '#9aa09c', -20, -82 + i * 15, 40, 1.8);
    disc(g, '#8a8f8c', 0, -90, 20, 13);
    disc(g, '#4aa0b8', 0, -56, 8);
    ring(g, '#6a706c', 3, 0, -56, 8);
    ring(g, '#6a706c', 3, 0, -26, 8);
    disc(g, '#4aa0b8', 0, -26, 8);
    ink(g, '#6a706c', 3.4, 'M10,-98 L10,-122 L20,-122');
    disc(g, '#24303c', 21, -122, 2.6);
    man(g, -5, -99, 30, '#3a5a8a', { coat: false, hat: '#e8c86a', arm: 2.6 });
  });
  at(g, 140, 196, 1, () => {
    cut(g, '#e8a83a', 'M0,0 Q14,-12 16,-2 Q12,6 0,0Z M0,0 Q14,12 16,2 Q12,-6 0,0Z');
  });
  at(g, 44, 212, 1, () => {
    cut(g, '#fffaf0', 'M-12,-4 Q-14,-14 0,-14 L8,-20 L16,-18 L15,-12 L9,-10 L9,4 L6,4 L5,-2 L-6,-2 L-7,4 L-10,4Z');
    ink(g, '#8a7a5a', 1.4, 'M9,-20 q-2,-6 -7,-7 M13,-20 q0,-6 -4,-9');
    disc(g, '#24303c', 11, -16, 0.9);
  });
  ridge(g, '#6a9a44', 214, 5, 8);
  title(g, ['Nebraska', 'Has a Submarine'], { y: 2, px: 36, w: 148, c: '#b8372d', rim: '#fff6dc' });
  small(g, l, 80, 228, 144, 10, '#fffbe8', CAP, 400);
});
A('goose', '#2a4a8a', '#ffffff', (g, l) => {
  wash(g, '#2a4a8a');
  for (let i = 0; i < 9; i++) wash(g, i % 2 ? '#c8372d' : '#f8f4e6', i * 18, 60, 18, 90);
  g.globalAlpha = 0.25;
  wash(g, '#0c1a3a', 0, 60, 160, 90);
  g.globalAlpha = 1;
  at(g, 78, 184, 1.18, () => {
    cut(g, '#ffffff', 'M-30,-10 Q-34,-42 -8,-46 Q-12,-74 -8,-86 Q-4,-98 8,-96 Q18,-94 16,-82 Q8,-76 6,-60 Q30,-48 28,-14 Q10,2 -30,-10Z');
    cut(g, '#e8842a', 'M14,-90 L34,-85 L15,-81Z');
    disc(g, '#141a24', 8, -89, 1.9);
    cut(g, '#d8dce0', 'M-26,-14 Q-10,-40 14,-34 Q4,-14 -26,-14Z');
    cut(g, '#c8372d', 'M-12,-54 L4,-60 L26,-20 L18,-10Z');
    disc(g, '#f0c23a', 16, -20, 6);
    cut(g, '#141a24', 'M-12,-94 L-9,-116 L10,-118 L12,-96Z');
    at(g, 0, -95, 1, () => box(g, '#141a24', -18, -2, 36, 4, 2), -0.06);
    box(g, '#c8372d', -10.4, -101, 22, 4);
  });
  cut(g, '#7a4a24', 'M24,240 L30,184 L130,184 L136,240Z');
  box(g, '#8a5a30', 24, 178, 112, 9, 2);
  disc(g, '#f0c23a', 80, 212, 15);
  small(g, 'HONK', 80, 212.6, 22, 9, '#7a4a24', OV, 800);
  for (const [x, r] of [
    [44, 0.4],
    [54, 0.25],
    [112, -0.3],
  ])
    at(
      g,
      x,
      180,
      1,
      () => {
        box(g, '#2a2f38', -1, -22, 2, 22);
        box(g, '#8a929c', -3, -30, 6, 11, 3);
      },
      r,
    );
  title(g, ['The Mayor', 'Is a Goose'], { y: 0, px: 31, w: 146, c: '#ffffff' });
  small(g, l, 80, 233, 104, 9, '#ffe8b0', CAP, 400);
});
A('cousins', '#3a9a7a', '#fff4d0', (g, l) => {
  wash(g, '#f2d89a');
  for (let i = 0; i < 14; i++) box(g, 'rgba(200,120,70,.22)', i * 12, 0, 4, 200);
  wash(g, '#8a5a3a', 0, 200, 160, 40);
  box(g, '#fff8ea', 106, 88, 48, 114);
  box(g, '#3a9a7a', 110, 92, 40, 110);
  box(g, '#2f8468', 115, 98, 30, 42, 2);
  box(g, '#2f8468', 115, 148, 30, 46, 2);
  disc(g, '#f0c23a', 115, 146, 3);
  shine(g, 130, 200, 26, '#ffe89a', 0.8);
  const c = [
      '#c8372d',
      '#3a6a9a',
      '#e8a02a',
      '#7a4a8a',
      '#5a8a3a',
      '#d8607a',
      '#2a5a5a',
      '#e07a3a',
      '#4a4a8a',
      '#b8a03a',
      '#c8372d',
      '#3a7a8a',
      '#d8a04a',
      '#8a3a4a',
    ],
    hr = ['#3a2218', '#c98a3a', '#7a2f1c', '#1c1a1a', '#d8b46a', '#5a3a22'];
  /* the tall ones at the back, so those come first */
  for (let k = 0; k < 14; k++) {
    const i = (k + 7) % 14,
      x = 99 - (i % 7) * 15 - (i > 6 ? 6 : 0),
      y = i > 6 ? 200 : 214,
      h = 42 + ((i * 17) % 32) + (i > 6 ? 20 : 0),
      s = h / 60;
    at(g, x, y, s, () => {
      box(g, c[i], -7, -38, 14, 34, 4);
      for (let k = 0; k < 4; k++) box(g, 'rgba(255,255,255,.4)', -7, -34 + k * 8, 14, 2);
      disc(g, '#e8b48c', -4, -2, 3.4, 2);
      disc(g, '#e8b48c', 4, -2, 3.4, 2);
      disc(g, '#f0c4a0', 0, -47, 8, 8.6);
      cut(g, hr[i % 6], 'M-9,-46 Q-10,-58 0,-58 Q10,-58 9,-46 Q6,-52 0,-52 Q-6,-52 -9,-46Z');
      disc(g, '#24180c', 2, -46, 0.9);
      disc(g, '#24180c', 6, -46, 0.9);
      ink(g, '#8a3a2a', 0.9, 'M2,-41.6 h4');
      if (i % 3 === 0) box(g, '#fffaf0', -12, -30, 5, 14, 2);
    });
  }
  title(g, ['Fourteen', 'Cousins'], { y: -2, px: 40, w: 146, c: '#c8372d', rim: '#fff8ea', lh: 0.9 });
  small(g, l, 80, 228, 130, 13, '#fff4d0', CAP, 400);
});
A('airport', '#2f7fa8', '#fff2cc', (g, l) => {
  wash(g, fade(g, ['#62b0d8', '#c8e6ee', '#fbeec8'], 0, 0, 0, 170));
  for (const [x, y, s] of [
    [22, 92, 0.75],
    [70, 80, 0.5],
  ])
    at(g, x, y, s, () => cut(g, '#ffffff', 'M-20,4 Q-22,-6 -11,-6 Q-6,-15 4,-10 Q14,-13 15,-4 Q23,-3 21,4Z'));
  /* it has parked where the washing was */
  at(g, 108, 146, 1.05, () => {
    cut(g, '#b8c4ca', 'M-70,2 L-8,-3 L-8,8 L-68,6Z M70,2 L8,-3 L8,8 L68,6Z');
    cut(g, '#d8402e', 'M-2.6,-14 L2.6,-14 L3.4,-56 L-3.4,-56Z');
    box(g, '#c8d2d6', -24, -31, 48, 3, 1);
    for (const s of [1, -1]) {
      disc(g, '#8a989e', s * 34, 11, 8);
      disc(g, '#222b32', s * 34, 11, 5.8);
      disc(g, '#8a989e', s * 34, 11, 1.8);
    }
    box(g, '#5a666c', -1.6, 18, 3.2, 12);
    disc(g, '#1c2226', -2.6, 30, 2.2, 4);
    disc(g, '#1c2226', 2.6, 30, 2.2, 4);
    disc(g, '#f6f8f6', 0, 0, 21);
    disc(g, '#dfe6e6', 0, 7, 9, 7);
    cut(g, '#22323c', 'M-13,-9 L13,-9 L10,-2.4 L-10,-2.4Z');
    ink(g, '#f6f8f6', 1.4, 'M0,-10 v9 M-6.6,-10 l1.2,9 M6.6,-10 l-1.2,9');
  });
  wash(g, fade(g, ['#86c25e', '#3f8038'], 0, 164, 0, 240), 0, 164, 160, 76);
  /* one strip of the lawn has been mown, and the geraniums show the way */
  cut(g, '#b4da84', 'M92,164 L122,164 L150,240 L70,240Z');
  for (let i = 0; i < 4; i++) {
    const k = 0.55 + i * 0.28,
      y = 172 + i * 13 + i * i * 1.6;
    for (const x of [90 - i * 6.5, 125 + i * 7.6]) {
      cut(g, '#b8603a', `M${x - 3.4 * k},${y - 5 * k} h${6.8 * k} l${-1.2 * k},${6 * k} h${-4.4 * k}Z`);
      disc(g, '#e8303a', x, y - 7 * k, 3.6 * k, 3 * k);
    }
  }
  house(g, 24, 168, 1.12, '#fbf2dc', '#a8402e', '#8ac0d8');
  ink(g, '#5a4a3a', 1.4, 'M44,140 L44,96');
  cut(g, '#f0742a', 'M44,96 L66,99 L66,103 L44,106Z');
  cut(g, '#fff6e0', 'M50,97 L56,98 L56,104.6 L50,105.4Z');
  /* the ground crew */
  at(g, 54, 219, 1, () => {
    for (const s of [1, -1]) {
      box(g, '#e8c0a0', s * 5 - 2, -12, 4, 11);
      disc(g, '#e0688a', s * 6, -0.6, 5, 2.6);
      ink(g, '#7a4a8a', 6.4, `M${s * 9},-42 L${s * 23},-58`);
      at(
        g,
        s * 26,
        -63,
        1,
        () => {
          box(g, '#c89a5a', -1.6, -6, 3.2, 10, 1);
          disc(g, '#d8302a', 0, -12, 7.4, 8);
          disc(g, '#f0584a', -1, -13, 5.6, 6);
        },
        s * 0.3,
      );
      disc(g, '#e8c0a0', s * 24.4, -60, 3.4);
    }
    cut(g, '#7a4a8a', 'M-9,-47 Q-17,-30 -18,-11 Q0,-6 18,-11 Q17,-30 9,-47Z');
    cut(g, '#fbf2dc', 'M-6,-39 L6,-39 Q11,-26 10,-12 Q0,-9 -10,-12 Q-11,-26 -6,-39Z');
    disc(g, '#e8c0a0', 0, -56, 8, 9);
    cut(g, '#f0ece6', 'M-9.4,-54 Q-12,-69 0,-69 Q12,-69 9.4,-54 Q6,-62 0,-62.4 Q-6,-62 -9.4,-54Z');
    disc(g, '#f0ece6', 0, -71, 5);
    for (const s of [1, -1]) ring(g, '#3a2a3a', 1.1, s * 3.6, -56, 2.9);
    ink(g, '#8a3a3a', 1.3, 'M-3,-50.8 Q0,-48.8 3,-50.8');
  });
  title(g, ['Grandma Won', 'an Airport'], { y: 0, px: 32, w: 148, c: '#1f4a68', rim: '#fff8e4' });
  small(g, l, 80, 228, 140, 10.5, '#fff8e4', CAP, 400);
});
A('pony', '#c8281e', '#fff2cc', (g, l) => {
  wash(g, fade(g, ['#f6e2b4', '#f0b878'], 0, 0, 0, 200));
  box(g, '#c8281e', -4, 128, 108, 66, 4);
  box(g, '#a01c16', -4, 164, 108, 8);
  box(g, '#e8c23a', -4, 156, 108, 3);
  box(g, '#fff6e0', 10, 136, 30, 18, 3);
  disc(g, '#24180c', 26, 198, 17);
  disc(g, '#e8c23a', 26, 198, 9);
  disc(g, '#24180c', 84, 198, 17);
  disc(g, '#e8c23a', 84, 198, 9);
  /* the ladder goes out of the picture */
  at(
    g,
    40,
    128,
    1,
    () => {
      box(g, '#c98a3a', 0, -6, 190, 3);
      box(g, '#c98a3a', 0, 6, 190, 3);
      for (let i = 0; i < 18; i++) box(g, '#c98a3a', 6 + i * 11, -5, 2.4, 13);
    },
    -0.5,
  );
  wash(g, '#8a6a4a', 0, 212, 160, 28);
  at(g, 128, 214, 0.62, () => {
    horse(g, 0, 0, 1, '#8a5a34', false);
    cut(g, '#f4e4c0', 'M-34,-62 Q-24,-51 -10,-50 L-8,-40 Q-24,-42 -38,-58Z M43,-40 Q50,-34 46,-12 L41,-14 Q42,-30 36,-40Z');
    disc(g, '#1a100a', -42, -57, 1.8);
    cut(g, '#c8281e', 'M-50,-62 Q-44,-76 -32,-70 L-24,-62 L-26,-58 L-40,-62 L-52,-59Z');
    box(g, '#e8c23a', -42, -71, 7, 6, 2);
  });
  title(g, ['The Shortest', 'Horse in the', 'Fire Department'], { y: 0, px: 25, w: 148, c: '#a01c16', rim: '#fff6e0', lh: 0.92 });
  small(g, l, 80, 228, 130, 10, '#fff2cc', CAP, 400);
});
// ---- Loud
A('truck', '#0e0c1c', '#ff7a2a', (g, l) => {
  wash(g, fade(g, ['#1c0f3a', '#a02a4a', '#ff7a2a', '#ffc04a'], 0, 0, 0, 170));
  wash(g, '#16101c', 0, 168, 160, 72);
  for (let i = 0; i < 7; i++) box(g, '#ffc04a', 78, 172 + i * i * 1.5, 4, 4 + i);
  const tr = (x: number, f: boolean, c: string, d: string) =>
    at(
      g,
      x,
      200,
      1,
      () => {
        box(g, d, -46, -80, 44, 74, 4);
        box(g, c, -30, -96, 30, 92, 5);
        cut(g, c, 'M-4,-62 L30,-56 L34,-10 L-4,-6Z');
        box(g, '#1c2a38', -22, -88, 20, 22, 3);
        cut(g, '#c9ced4', 'M26,-54 L34,-52 L37,-14 L29,-12Z');
        for (let i = 0; i < 6; i++) box(g, '#6a727a', 27, -50 + i * 6, 9, 1.6);
        disc(g, '#fffbe0', 31, -18, 6);
        shine(g, 34, -18, 22, '#fff0b0', 1);
        disc(g, '#0a080c', 14, -4, 12);
        disc(g, '#0a080c', -26, -4, 12);
        disc(g, '#7a828a', 14, -4, 5);
        disc(g, '#7a828a', -26, -4, 5);
        box(g, '#c9ced4', -34, -118, 4, 40);
        disc(g, 'rgba(40,30,50,.6)', -34, -124, 8, 6);
      },
      0,
      f,
    );
  tr(42, false, '#c8281e', '#6a1418');
  tr(118, true, '#2a5ac8', '#142a6a');
  rays(g, 'rgba(255,250,200,.9)', 80, 172, 9, 15);
  disc(g, '#ffffff', 80, 172, 5);
  title(g, ['TRUCK'], { y: 4, px: 38, w: 150, f: OV, wt: 800, c: '#ffe08a', sh: '#7a1420', lh: 0.84 });
  title(g, ['against'], { y: 32, px: 16, f: MK, c: '#ffffff' });
  title(g, ['TRUCK'], { y: 44, px: 40, w: 150, f: OV, wt: 800, c: '#ffe08a', sh: '#7a1420', lh: 0.84 });
  small(g, l, 80, 227, 130, 14, '#ff9a3a', MK, 400);
});
A('chopper', '#4a1a5a', '#ffd23a', (g, l) => {
  wash(g, fade(g, ['#2a1048', '#8a2a6a', '#f0603a', '#ffc85a'], 0, 0, 0, 190));
  disc(g, '#fff0b0', 80, 150, 34);
  ridge(g, '#2a1030', 186, 24, 13, true);
  at(
    g,
    86,
    122,
    1.05,
    () => {
      const c = '#170a1e';
      cut(g, c, 'M-34,0 Q-36,-20 -12,-22 L14,-20 L62,-14 L64,-26 L70,-26 L69,-6 L16,2 Q0,14 -20,10 Q-32,8 -34,0Z');
      cut(g, '#f8b85a', 'M-30,-3 Q-28,-16 -14,-17 L-14,-3Z');
      box(g, c, -8, -30, 4, 9);
      box(g, c, -66, -32, 122, 2.6, 1);
      ink(g, c, 2, 'M-26,18 L18,18 M-18,9 L-20,18 M8,6 L12,18');
      ring(g, c, 1.4, 67, -16, 9);
    },
    0.1,
  );
  ink(g, '#170a1e', 1, 'M76,136 L70,176');
  man(g, 68, 214, 42, '#170a1e', { hat: null, coat: false, arm: 2.8, lean: -0.1 });
  title(g, ['The Helicopter', 'Was His Brother’s'], { y: 6, px: 32, w: 150, f: OV, wt: 800, c: '#ffd23a', sh: '#3a0f3a', rot: -0.05 });
  small(g, l, 80, 229, 142, 9.6, '#ffe8c0', OV, 800);
});
A('retired', '#3a5a2a', '#ffe86a', (g, l) => {
  wash(g, fade(g, ['#f0a03a', '#f8dc8a', '#8ab44a'], 0, 0, 0, 200));
  rays(g, 'rgba(255,240,170,.45)', 80, 120, 14);
  at(g, 104, 176, 1, () => {
    const c = '#4a5638',
      d = '#2f3824';
    cut(g, d, 'M-48,0 Q-54,-16 -40,-18 L48,-18 Q60,-14 54,0 Q50,12 40,12 L-36,12 Q-46,12 -48,0Z');
    for (let i = 0; i < 6; i++) disc(g, '#6a7454', -34 + i * 15, 0, 6);
    cut(g, c, 'M-46,-18 L-34,-34 L44,-34 L52,-18Z');
    cut(g, c, 'M-16,-34 L-10,-54 L26,-54 L34,-34Z');
    box(g, c, -78, -49, 70, 6, 2);
    box(g, d, -82, -50.6, 8, 9, 1);
  });
  man(g, 38, 212, 104, '#e8dcc4', { hat: '#d8a83a', coat: false, arm: 0.5 });
  cut(g, '#5a7a9a', 'M31,212 L29,166 L47,166 L45,212Z');
  at(g, 64, 178, 1, () => {
    cut(g, '#c8372d', 'M-9,-10 L9,-10 L7,8 L-7,8Z M8,0 L22,-9 L23,-7 L8,5Z');
    ink(g, '#c8372d', 2, 'M-6,-10 Q0,-22 8,-10');
  });
  wash(g, '#5a8a34', 0, 208, 160, 32);
  const r = rng(12);
  for (let i = 0; i < 40; i++) {
    const x = r() * 160,
      y = 204 + r() * 12;
    ink(g, '#3a6a24', 1, `M${x},${y + 8} L${x},${y}`);
    disc(g, r.pick(['#e8482a', '#f8d23a', '#f0f0e4', '#d8609a']), x, y, 2.6);
  }
  title(g, ['RETIRED'], { y: 3, px: 38, w: 150, f: OV, wt: 800, c: '#7a1a14', lh: 0.9 });
  title(g, ['TWICE'], { y: 36, px: 46, w: 150, f: OV, wt: 800, c: '#7a1a14', lh: 0.86 });
  small(g, l, 80, 231, 148, 9.4, '#fff8d8', OV, 800);
});
A('ledger', '#c8281e', '#ffe08a', (g, l) => {
  wash(g, '#f0c23a');
  disc(g, '#c8281e', 80, 132, 62);
  g.globalAlpha = 0.25;
  for (let i = 0; i < 26; i++)
    small(g, String(((i * 7919) % 997) + 1).replace('11', '14'), ((i * 37) % 150) + 6, 64 + ((i * 53) % 150), 24, 9, '#5a1410', CP);
  g.globalAlpha = 1;
  at(g, 84, 150, 1.08, () => {
    const c = '#1a1216';
    /* one leg up, visor on, the ledger under the arm */
    cut(g, c, 'M-6,52 L-4,10 L6,6 L12,20 L2,24 L2,54 L-10,56Z');
    cut(g, c, 'M0,6 L46,-22 L56,-20 L60,-32 L52,-34 L44,-32 L4,-10Z');
    cut(g, '#f4ecd4', 'M-12,8 L-16,-34 Q-8,-42 6,-38 L10,8Z');
    cut(g, c, 'M-12,8 L-15,-30 L-6,-36 L-4,8Z M10,8 L7,-32 L2,-36 L2,8Z');
    cut(g, '#f4ecd4', 'M-14,-32 L-36,-20 L-34,-13 L-12,-22Z M4,-34 L22,-46 L26,-40 L8,-26Z');
    disc(g, '#e8b48c', -36, -16, 4);
    disc(g, '#e8b48c', 25, -45, 4);
    disc(g, '#e8b48c', -6, -48, 8, 9.4);
    cut(g, c, 'M-15,-48 Q-14,-60 -4,-60 Q4,-58 3,-50 Q-4,-56 -15,-48Z');
    cut(g, '#2f8a4a', 'M-12,-51 L6,-50 L13,-46 L-10,-47Z');
    ink(g, c, 1.2, 'M-3,-46 h6 M-4,-40.4 h5');
    at(
      g,
      -42,
      -14,
      1,
      () => {
        box(g, '#2f5a4a', -7, -12, 12, 22, 1);
        box(g, '#f4ecd4', -5, -9, 8, 5);
      },
      0.4,
    );
  });
  title(g, ['The Bookkeeper'], { y: 0, px: 30, w: 150, c: '#1a1216' });
  title(g, ['HITS BACK'], { y: 24, px: 34, w: 150, f: OV, wt: 800, c: '#c8281e', rim: '#fff4d4' });
  small(g, l, 80, 226, 146, 12, '#1a1216', MK, 400);
});
A('avalanche', '#1a5a9a', '#ffffff', (g, l) => {
  wash(g, fade(g, ['#1a4a9a', '#5ab0e0', '#e0f0f4'], 0, 0, 0, 160));
  cut(g, '#ffffff', 'M-10,160 L50,64 L74,96 L104,58 L170,160Z');
  cut(g, '#a8c8e0', 'M50,64 L58,104 L46,128 L70,160 L-10,160Z M104,58 L108,100 L98,126 L122,160 L78,160 L74,96Z');
  for (let i = 0; i < 26; i++) {
    const a = rng(i + 3);
    a();
    disc(g, i % 3 ? '#ffffff' : '#d4e6f0', -6 + i * 7, 168 - Math.sin(i * 0.9) * 9, a.r(9, 17));
  }
  wash(g, '#ffffff', 0, 172, 160, 70);
  const cop = (x: number, c: string, h: string) =>
    at(g, x, 214, 1, () => {
      ink(g, '#c8281e', 2.6, 'M-22,8 L24,2 q5,-1 6,-5');
      box(g, '#24303c', -6, -20, 6, 24, 2);
      box(g, '#24303c', 2, -20, 6, 24, 2);
      box(g, c, -11, -50, 24, 32, 6);
      box(g, '#ffd23a', 4, -42, 5, 6, 1);
      disc(g, '#e8b48c', 1, -60, 8, 9);
      cut(g, h, 'M-9,-60 Q-10,-72 1,-72 Q12,-72 10,-60 Q4,-66 -9,-60Z');
      box(g, '#0c1018', -4, -62, 13, 4.6, 1.5);
      ink(g, h, 2.2, 'M0,-54.6 q3,-2 6,0');
      ink(g, '#8a929c', 1.6, 'M12,-40 L26,6 M-10,-40 L-24,10');
    });
  cop(48, '#c8281e', '#5a3018');
  cop(108, '#1a5a9a', '#1a1210');
  title(g, ['AVALANCHE', 'COPS'], { y: 0, px: 34, w: 152, f: OV, wt: 800, c: '#ffffff', sh: '#c8281e', lh: 0.86 });
  small(g, l, 80, 230, 90, 13, '#c8281e', OV, 800);
});
A('choir', '#2a1a10', '#ffcf5a', (g, l) => {
  wash(g, '#ffb03a');
  rays(g, '#ff8a2a', 80, 128, 20);
  shine(g, 80, 128, 84, '#fff6c8', 1);
  cut(g, '#2a1410', 'M52,196 L52,132 L80,108 L108,132 L108,196Z M70,112 L70,82 L80,56 L90,82 L90,112Z');
  ink(g, '#2a1410', 2.2, 'M80,58 L80,44 M75,49 L85,49');
  g.save();
  g.beginPath();
  g.arc(80, 146, 12, 0, TAU);
  g.clip();
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#ffcf5a', '#c8372d', '#3a8ac0', '#5ab07a'][i % 4];
    g.beginPath();
    g.moveTo(80, 146);
    g.arc(80, 146, 12, (i / 8) * TAU, ((i + 1) / 8) * TAU);
    g.fill();
  }
  g.restore();
  box(g, '#ffcf5a', 72, 168, 16, 28, 8);
  wash(g, '#2a1410', 0, 194, 160, 46);
  for (let i = 0; i < 5; i++)
    at(g, 16 + i * 32, 226, 1, () => {
      cut(g, '#7a1a2a', 'M-13,14 L-9,-24 Q0,-30 9,-24 L13,14Z');
      cut(g, '#fff4dc', 'M-6,-24 L0,-10 L6,-24Z');
      disc(g, ['#f0c4a0', '#c98a6a', '#f0c4a0', '#8a5a3c', '#e8b48c'][i], 0, -34, 6.4, 7.4);
      disc(g, ['#d8d4cc', '#5a3a22', '#e8e4dc', '#1c1a1a', '#a8562a'][i], 0, -40, 7.6, 5);
      box(g, '#141014', -6, -36, 12, 3, 1);
      box(g, '#24406a', -7, -14, 14, 9, 1);
    });
  title(g, ['DETONATOR', 'SUNDAY'], { y: 3, px: 30, w: 150, f: OV, wt: 800, c: '#2a1410', lh: 0.84 });
  wash(g, 'rgba(20,8,8,.75)', 0, 228, 160, 12);
  small(g, l, 80, 234.4, 150, 8.4, '#ffcf5a', OV, 800);
});
// ---- True, more or less
A('ice', '#c4dce4', '#b3261e', (g, l) => {
  wash(g, '#dfeaee');
  title(g, ['ICE'], { x: 10, y: -14, px: 96, w: 140, al: 'left', f: OV, wt: 800, c: '#2f6a8a' });
  small(g, 'A WARNING', 12, 96, 100, 15, '#b3261e', OV, 800, 'left');
  wash(g, '#b8d0da', 0, 134, 160, 106);
  ink(g, '#ffffff', 1.6, 'M0,152 L30,158 L44,148 L70,162 M160,150 L136,160 L120,150 L98,164 M52,240 L62,214 L50,196 M110,240 L104,216 L118,200');
  disc(g, '#143444', 82, 184, 36, 13);
  ring(g, '#eef6f8', 2.4, 82, 184, 37, 14);
  at(g, 84, 181, 1, () => {
    disc(g, '#5a3a22', 0, 0, 17, 4.4);
    cut(g, '#6a4628', 'M-10,-1 L-8,-13 Q0,-17 8,-13 L10,-1Z');
    box(g, '#2a1c12', -10, -5, 20, 3.4);
  });
  ring(g, 'rgba(180,215,225,.7)', 1, 84, 184, 24, 7);
  small(g, 'It looks fine.', 12, 114, 130, 11, '#24404e', OV, 700, 'left');
  small(g, 'It is not fine.', 12, 126, 130, 11, '#24404e', OV, 700, 'left');
  small(g, 'NORTHERN COUNTIES SAFETY OFFICE', 12, 224, 130, 6.6, '#24404e', OV, 800, 'left');
  void l;
});
A('gulls', '#e8e4d8', '#2a3a44', (g, l) => {
  wash(g, '#f1ede0');
  /* all of it is gull */
  cut(g, '#ffffff', 'M24,240 Q16,120 54,82 Q92,52 124,92 Q142,120 136,240Z');
  cut(g, '#c4cccc', 'M24,240 Q20,176 40,150 Q48,196 62,240Z M136,240 Q138,176 122,150 Q114,196 100,240Z');
  cut(g, '#f0b42a', 'M72,120 Q84,108 98,118 Q100,146 86,164 Q72,148 72,120Z');
  ink(g, '#c8861a', 1.4, 'M74,132 Q86,140 98,130');
  disc(g, '#c8372d', 85, 152, 3);
  for (const x of [58, 112]) {
    disc(g, '#f4d23a', x, 112, 10);
    ring(g, '#c8372d', 1.4, x, 112, 10.6);
    disc(g, '#0c0c0c', x + (x < 80 ? 1.6 : -1.6), 113, 4.6);
    disc(g, '#fff', x + 2.4, 110.6, 1.3);
    ink(g, '#8a9494', 2, `M${x - 11},${x < 80 ? 98 : 104} L${x + 11},${x < 80 ? 104 : 98}`);
  }
  for (const [x, y, n, u, v] of [
    [12, 90, '1', 46, 106],
    [146, 146, '2', 100, 142],
    [12, 190, '3', 46, 190],
  ] as const) {
    ink(g, '#2a3a44', 0.7, `M${x},${y} L${u},${v}`);
    disc(g, '#2a3a44', x, y, 6);
    small(g, n, x, y + 0.6, 10, 8, '#f1ede0', OV, 800);
  }
  wash(g, '#2a3a44', 0, 0, 160, 56);
  title(g, ['Know', 'Your Gulls'], { x: 10, y: -2, px: 31, w: 140, al: 'left', c: '#f1ede0', lh: 0.88 });
  small(g, l, 80, 228, 130, 10, '#2a3a44', CP, 700);
});
A('back', '#e8408a', '#ffffff', (g, l) => {
  wash(g, '#1a1a4a');
  for (let i = 0; i < 5; i++)
    ink(g, ['#e8408a', '#3ad0c8', '#ffd23a'][i % 3], 5, `M-6,${92 + i * 24} l22,-14 l22,14 l22,-14 l22,14 l22,-14 l22,14 l22,-14 l22,14`);
  const st = (x: number, k: number, c: string) =>
    at(g, x, 210, 1, () => {
      ink(g, c, 7, `M0,-44 Q${k * 12},-62 ${k * 26},-72`);
      ink(g, c, 6, 'M0,-44 L-8,-22 L-9,0 M0,-44 L8,-22 L10,0');
      ink(g, c, 4.6, `M${k * 22},-68 Q${k * 38},-84 ${k * 52},-78 M${k * 20},-66 L${k * 8},-88`);
      disc(g, c, k * 32, -80, 7, 8);
      ink(g, '#ffd23a', 2.4, `M${k * 26},-86 L${k * 37},-82`);
      box(g, '#ffd23a', -13, -8, 8, 5, 2);
      box(g, '#ffd23a', 5, -8, 8, 5, 2);
    });
  st(38, 1, '#e8408a');
  st(78, 0.15, '#ffffff');
  st(122, -1, '#3ad0c8');
  title(g, ['Jazz', 'Your Way', 'to a Better Back'], { x: 80, y: 0, px: 34, w: 148, f: MK, c: '#ffffff', sh: '#e8408a', lh: 0.84 });
  wash(g, '#e8408a', 0, 216, 160, 24);
  small(g, l, 80, 226, 148, 8.8, '#ffffff', OV, 800);
});
A('hinge', '#e8e0cc', '#24508a', (g, l) => {
  wash(g, '#24508a');
  g.strokeStyle = 'rgba(255,255,255,.14)';
  g.lineWidth = 0.6;
  g.beginPath();
  for (let i = 0; i < 24; i++) {
    g.moveTo(i * 10, 0);
    g.lineTo(i * 10, 240);
    g.moveTo(0, i * 10);
    g.lineTo(160, i * 10);
  }
  g.stroke();
  const w = '#eaf2fa';
  ink(g, w, 1.8, 'M52,216 L52,96 L112,96 L112,216 M58,214 L58,102 L106,102 L106,214 M66,112 h32 v36 h-32Z M66,158 h32 v44 h-32Z');
  disc(g, w, 62, 156, 2.4);
  ink(g, w, 3.4, 'M106,116 h5 M106,122 h5 M106,192 h5 M106,198 h5');
  ink(g, w, 0.9, 'M146,118 L116,119 M146,195 L116,195 M20,156 L58,156 M116,119 l5,-2.4 M116,119 l5,2.4 M58,156 l-5,-2.4 M58,156 l-5,2.4');
  small(g, 'forgotten', 140, 110, 34, 8, '#ffd23a', MK, 400);
  small(g, 'also', 140, 187, 30, 8, '#ffd23a', MK, 400);
  small(g, 'fine', 20, 148, 30, 8, '#ffd23a', MK, 400);
  title(g, ['How to Hang', 'a Door'], { x: 10, y: 0, px: 27, w: 118, al: 'left', c: w, lh: 0.94 });
  small(g, 'VOLUME FOUR', 11, 66, 100, 12, '#ffd23a', OV, 800, 'left');
  title(g, ['4'], { x: 142, y: 2, px: 60, c: '#ffd23a' });
  small(g, l, 80, 228, 110, 11, w, CP);
});
A('bridge', '#c8542a', '#f4e8ca', (g, l) => {
  wash(g, fade(g, ['#f4d8a0', '#f0a868', '#8ab8b0'], 0, 0, 0, 180));
  wash(g, '#3a7a80', 0, 172, 160, 68);
  cut(g, '#5a6a3a', 'M0,150 Q22,148 34,176 L0,184Z M160,140 Q136,144 126,172 L160,180Z');
  /* half way over it goes home again */
  const p = 'M-4,152 Q40,122 84,128 Q124,136 116,164 Q104,190 60,184 Q24,180 -4,196';
  ink(g, '#7a2a14', 11, p);
  ink(g, '#d8602e', 8, p);
  g.setLineDash([4, 4]);
  ink(g, '#fff0c8', 0.9, p);
  g.setLineDash([]);
  for (const [x, y, h] of [
    [30, 136, 46],
    [70, 128, 60],
  ])
    ink(g, '#7a2a14', 2.4, `M${x},${y + h} L${x},${y - 34} M${x + 8},${y + h - 2} L${x + 8},${y - 34} M${x},${y - 20} h8 M${x},${y - 32} h8`);
  ink(g, '#7a2a14', 0.8, 'M-4,120 Q18,132 32,102 Q52,140 72,94 Q90,124 112,140');
  at(g, 92, 131, 1, () => {
    box(g, '#2a4a6a', -6, -8, 12, 6, 2);
    box(g, '#2a4a6a', -4, -11, 7, 4, 1.4);
  });
  title(g, ['The Bridge', 'That Changed', 'Its Mind'], { y: 0, px: 28, w: 144, c: '#7a2a14', lh: 0.9 });
  small(g, l, 80, 224, 148, 9, '#f4e8ca', CP);
});
A('mink', '#4a3a22', '#e8dcb0', (g, l) => {
  wash(g, fade(g, ['#b8b480', '#8a8450', '#3f3a20']));
  at(g, 118, 128, 1, () => {
    cut(g, '#c8b88a', 'M-26,20 L0,-16 L26,20Z');
    cut(g, '#5a4a2a', 'M-7,20 L0,-10 L7,20Z');
    /* he has a beard by now */
    disc(g, '#d8a27a', 0, 6, 3.6, 4);
    cut(g, '#d8d0bc', 'M-4,7 Q0,20 4,7 Q0,10 -4,7Z');
    disc(g, '#5a4a2a', 0, 2.6, 4.6, 2);
  });
  wash(g, '#5a5630', 0, 148, 160, 92);
  const r = rng(6);
  for (let i = 0; i < 120; i++) {
    const x = r() * 160,
      h = r.r(20, 60),
      y = 160 + r() * 70;
    ink(g, r.pick(['#8a8044', '#6a6430', '#a89a58', '#4a4622']), r.r(0.7, 1.7), `M${x},${y} q${r.r(-6, 6)},${-h * 0.6} ${r.r(-9, 9)},${-h}`);
  }
  at(g, 60, 218, 1.12, () => {
    const c = '#3a2416';
    cut(g, c, 'M-34,4 Q-30,-22 -8,-22 L4,-24 Q2,-46 12,-54 Q14,-62 19,-57 Q28,-60 32,-52 L42,-47 Q42,-41 32,-42 Q28,-30 32,-10 L34,4Z');
    cut(g, '#f0e8d4', 'M24,-40 Q30,-38 32,-42 Q31,-30 27,-24 Q22,-32 24,-40Z');
    disc(g, '#0c0806', 28, -50, 1.7);
    disc(g, '#fff', 28.6, -50.7, 0.6);
    disc(g, '#0c0806', 41, -46, 1.8);
    cut(g, c, 'M-30,2 Q-56,2 -54,-12 Q-46,-4 -30,-8Z');
  });
  title(g, ['Mink'], { x: 10, y: -2, px: 54, w: 110, al: 'left', c: '#f4ecc8' });
  small(g, 'THE WHOLE STORY', 12, 62, 110, 12.6, '#f4ecc8', OV, 800, 'left');
  wash(g, 'rgba(30,24,12,.6)', 0, 222, 160, 18);
  small(g, l, 80, 231, 150, 8.4, '#f4ecc8', CP);
});
// ---- Rainy Sunday: black and white, and one other colour
A('butler', '#1a1a1a', '#e03a2a', (g, l) => {
  wash(g, fade(g, ['#c8c8c4', '#6a6a68', '#1c1c1c']));
  for (let i = 0; i < 6; i++) cut(g, 'rgba(255,255,255,.1)', `M${i * 40 - 60},240 L${i * 40 - 40},240 L${i * 40 + 60},60 L${i * 40 + 40},60Z`);
  /* the train to Cleveland */
  at(g, 0, 178, 1, () => {
    cut(g, '#101010', 'M60,-46 L176,-46 L176,14 L60,14 Q36,6 36,-16 Q38,-44 60,-46Z');
    disc(g, '#e8e8e0', 52, -18, 9);
    shine(g, 40, -18, 60, '#ffffff', 0.9);
    for (let i = 0; i < 4; i++) box(g, '#e8e0c4', 84 + i * 20, -36, 13, 14, 1);
    disc(g, '#101010', 98, -29, 3);
    cut(g, '#101010', 'M92,-22 Q98,-28 104,-22Z');
    box(g, '#e03a2a', 40, -6, 130, 4);
    for (let i = 0; i < 5; i++) disc(g, '#2c2c2c', 66 + i * 22, 14, 8);
    ink(g, '#8a8a88', 2, 'M20,24 L170,24');
  });
  at(
    g,
    36,
    214,
    1,
    () => {
      disc(g, '#d8d8d4', 0, 0, 25, 5);
      disc(g, '#f4f4f0', 0, -2, 24, 4.6);
      box(g, '#e03a2a', -9, -8, 18, 9, 1);
      small(g, 'CLEVELAND', 0, -3.2, 15, 4, '#fff', OV, 800);
    },
    -0.07,
  );
  for (let i = 0; i < 8; i++) disc(g, '#0c0c0c', 84 + i * 9.4, 208 - (i % 3) * 3, 4, 5);
  for (let i = 0; i < 8; i++) cut(g, '#0c0c0c', `M${78 + i * 9.4},226 q0,-16 6,-14 q6,-2 6,14Z`);
  title(g, ['The Butler', 'Was in', 'Cleveland'], { y: 0, px: 34, w: 146, c: '#e03a2a', lh: 0.88 });
  small(g, l, 80, 231, 130, 11, '#f4f4f0', CP);
});
A('lift', '#e8e4da', '#1a1a1a', (g, l) => {
  wash(g, '#1c1c1e');
  cut(g, '#c8c8c4', 'M18,240 L18,112 Q18,56 80,52 Q142,56 142,112 L142,240Z');
  cut(g, '#2c2c2e', 'M34,240 L34,150 L126,150 L126,240Z');
  box(g, '#8a8a88', 36, 152, 43, 88);
  box(g, '#a4a4a0', 81, 152, 43, 88);
  for (const x of [57, 102])
    ink(g, '#5a5a58', 1.4, `M${x},158 L${x + 14},196 L${x},234 L${x - 14},196Z M${x},172 L${x + 8},196 L${x},220 L${x - 8},196Z`);
  /* one floor too many */
  g.save();
  g.translate(80, 138);
  cut(g, '#f4f0e0', 'M-52,0 A52,52 0 0 1 52,0Z');
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI + (Math.PI * (i + 0.6)) / 10.2,
      up = i === 9;
    small(g, String(i + 1), Math.cos(a) * 42, Math.sin(a) * 42, 14, up ? 12 : 9, up ? '#d8982a' : '#1a1a1a', up ? MK : OV, up ? 400 : 800);
  }
  const a = -Math.PI + (Math.PI * 9.6) / 10.2;
  ink(g, '#d8982a', 3, `M0,-2 L${Math.cos(a) * 33},${Math.sin(a) * 33}`);
  disc(g, '#1a1a1a', 0, -2, 5);
  g.restore();
  cut(g, '#d8982a', 'M100,240 q-6,-10 6,-14 q14,-4 18,8 l2,6Z');
  title(g, ['The Elevator', 'Had an Alibi'], { y: -2, px: 27, w: 148, c: '#f0b83a', lh: 0.92 });
  small(g, l, 80, 145, 90, 6.4, '#1a1a1a', OV, 800);
});
A('countess', '#d8d4cc', '#c83a6a', (g, l) => {
  wash(g, fade(g, ['#e8e6e0', '#a8a6a0']));
  for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) if ((i + k) % 2) wash(g, 'rgba(0,0,0,.08)', i * 18, 58 + k * 18, 18, 18);
  at(g, 74, 218, 1, () => {
    cut(g, '#1c1c1e', 'M-46,24 Q-48,-34 -20,-48 L20,-48 Q48,-34 46,24Z');
    cut(g, '#f8f6f0', 'M-22,24 L-18,-34 L18,-34 L22,24Z M-18,-34 L-13,-50 L-8,-50 L-8,-32Z M18,-34 L13,-50 L8,-50 L8,-32Z');
    box(g, '#d8d6d0', -7, -66, 14, 20);
    disc(g, '#e4e2dc', 0, -78, 17, 21);
    cut(g, '#2a2a2c', 'M-19,-70 Q-26,-104 0,-106 Q26,-104 19,-70 Q17,-90 8,-94 Q-10,-92 -19,-70Z');
    ink(g, '#1c1c1e', 1.6, 'M-11,-82 q4,-3 8,0 M4,-82 q4,-3 8,0 M-12,-88 q5,-4 9,-1 M4,-89 q4,-3 9,1');
    cut(g, '#c83a6a', 'M-5,-66 Q0,-70 5,-66 Q0,-62 -5,-66Z');
    /* she has kept one thing */
    cut(g, '#f4f0d8', 'M-20,-98 L-16,-114 L-9,-104 L0,-122 L9,-104 L16,-114 L20,-98 Q0,-106 -20,-98Z');
    disc(g, '#c83a6a', 0, -109, 2.6);
    disc(g, '#c83a6a', -12, -104, 1.6);
    disc(g, '#c83a6a', 12, -104, 1.6);
  });
  at(
    g,
    128,
    176,
    1,
    () => {
      cut(g, '#8a8a88', 'M-14,-22 L14,-22 L18,20 L-18,20Z');
      cut(g, '#6a6a68', 'M14,-14 L30,-20 L30,-15 L16,-2Z');
      box(g, '#1c1c1e', -8, -28, 16, 7, 2);
      ink(g, '#1c1c1e', 4, 'M-15,-14 q-14,14 0,28');
    },
    0.2,
  );
  ink(g, 'rgba(255,255,255,.8)', 1.6, 'M150,144 q-4,-7 0,-12 q4,-6 0,-12');
  wash(g, '#1c1c1e', 0, 222, 160, 18);
  title(g, ['The Countess', 'Takes a Job'], { y: 2, px: 29, w: 146, c: '#c83a6a' });
  small(g, l, 80, 232, 120, 10, '#f8f6f0', CP);
});
A('fog', '#8a8e90', '#f4f4f0', (g, l) => {
  wash(g, fade(g, ['#3c4246', '#8a9092', '#c4c8c6']));
  man(g, 52, 214, 126, '#23282b');
  g.save();
  g.globalAlpha = 0.62;
  wash(g, fade(g, ['rgba(180,186,186,0)', '#b4baba', 'rgba(180,186,186,0)'], 0, 112, 0, 172), 0, 112, 160, 60);
  g.restore();
  woman(g, 112, 212, 112, '#4a5054', { hair: '#4a5054' });
  /* she is wearing it */
  disc(g, '#4a5054', 112, 104, 17, 3.4);
  cut(g, '#4a5054', 'M101,104 L103,91 Q112,86 121,91 L123,104Z');
  for (let i = 0; i < 5; i++) {
    g.globalAlpha = 0.3 + i * 0.1;
    disc(g, '#c8ccca', 20 + i * 34, 208 + (i % 2) * 12, 52, 15);
  }
  g.globalAlpha = 0.35;
  disc(g, '#d4d8d6', 108, 148, 60, 9);
  disc(g, '#d4d8d6', 30, 172, 60, 8);
  g.globalAlpha = 1;
  title(g, ['Fog,'], { x: 12, y: -4, px: 54, w: 140, al: 'left', c: '#f4f4f0' });
  g.globalAlpha = 0.55;
  title(g, ['and a Second Fog'], { x: 12, y: 55, px: 24, w: 138, al: 'left', c: '#f4f4f0' });
  g.globalAlpha = 1;
  small(g, l, 80, 226, 144, 9, '#23282b', CP, 700);
});
A('line', '#2a2a30', '#ffb03a', (g, l) => {
  wash(g, '#24242a');
  box(g, '#3a3a42', 10, 70, 140, 96, 4);
  for (let i = 0; i < 12; i++)
    for (let k = 0; k < 6; k++) {
      disc(g, '#0c0c10', 20 + i * 11, 80 + k * 15, 2.8);
      ring(g, '#8a8a90', 0.7, 20 + i * 11, 80 + k * 15, 3.2);
    }
  /* five cords, and what she makes of them */
  for (let i = 0; i < 5; i++)
    ink(
      g,
      '#ffb03a',
      1.6,
      `M${20 + i * 22},${80 + ((i * 2) % 5) * 15} C${30 + i * 20},${190 + i * 5} ${90 + i * 8},${150 + i * 7} 164,${176 + i * 7}`,
    );
  for (const [x, y] of [
    [110, 186],
    [126, 179],
    [142, 196],
  ]) {
    disc(g, '#ffb03a', x, y, 4, 3);
    ink(g, '#ffb03a', 1.4, `M${x + 3.6},${y} L${x + 3.6},${y - 16}`);
  }
  at(g, 46, 236, 1, () => {
    cut(g, '#e8e6e0', 'M-30,6 Q-30,-22 -10,-26 L10,-26 Q30,-22 30,6Z');
    box(g, '#d0cec8', -5, -36, 10, 14);
    disc(g, '#d8d6d0', 2, -46, 12, 14);
    cut(g, '#0f0f12', 'M-14,-34 Q-20,-66 2,-66 Q20,-64 14,-52 Q2,-58 -4,-46 Q-6,-36 -14,-34Z');
    ink(g, '#ffb03a', 2.4, 'M-9,-62 Q8,-72 13,-54');
    box(g, '#ffb03a', -8, -52, 6, 11, 2);
    ink(g, '#ffb03a', 1.6, 'M-6,-42 Q2,-32 12,-37');
    disc(g, '#0f0f12', 14, -38, 3, 2);
  });
  title(g, ['Nightingale', 'on Line Two'], { y: 0, px: 31, w: 146, c: '#ffb03a', lh: 0.94 });
  small(g, l, 118, 229, 72, 9, '#ffcf7a', CP);
});
A('hand', '#2c2436', '#c8a0f0', (g, l) => {
  wash(g, fade(g, ['#1a181e', '#5a565e', '#2a282e']));
  shine(g, 104, 112, 90, '#f0ece4', 0.7);
  cut(g, '#201c22', 'M0,196 L160,176 L160,240 L0,240Z');
  at(
    g,
    84,
    192,
    1,
    () => {
      box(g, '#f0ece0', -56, -22, 104, 40);
      for (let i = 0; i < 5; i++) ink(g, '#5a4a7a', 1, `M-50,${-15 + i * 7} q8,-3 14,0 t14,0 t14,0 ${i < 3 ? 't14,0 t14,0' : ''}`);
    },
    -0.12,
  );
  /* nobody on the other end of it */
  at(
    g,
    104,
    164,
    1.2,
    () => {
      const c = '#d8d4cc',
        d = '#8a868a';
      cut(g, c, 'M-24,8 Q-30,-2 -20,-8 L-4,-18 Q8,-26 24,-20 L36,-12 L34,14 Q16,24 -2,16 L-18,14Z');
      ink(g, d, 1.1, 'M-20,4 L-4,-4 M-14,10 L2,2 M-4,15 L8,8');
      cut(g, '#f4f4f0', 'M32,-16 L48,-12 L46,20 L30,17Z');
      disc(g, '#c8a0f0', 39, 13, 2);
      cut(g, '#1a181e', 'M46,-13 L52,-10 L50,18 L45,19Z');
      ink(g, '#c8a0f0', 2.6, 'M-34,22 L-6,-28');
      cut(g, '#c8a0f0', 'M-36,26 L-35,20 L-31,22Z');
    },
    -0.06,
  );
  title(g, ['The Professor’s', 'Other Hand'], { y: 4, px: 32, w: 146, c: '#c8a0f0' });
  small(g, l, 80, 229, 140, 9.6, '#f4f0e4', CP);
});
// ---- Suomeksi: cut in lino, two colours and the paper
const lino = (g: G, paper: string) => {
  wash(g, paper);
  const r = rng(5);
  for (let i = 0; i < 160; i++) box(g, 'rgba(90,70,40,.06)', r() * 160, r() * 240, r.r(2, 14), 0.7);
};
A('ovi', '#2a3a3a', '#e8dcb8', (g, l) => {
  lino(g, '#e8dcb8');
  const k = '#1f3030';
  for (let i = 0; i < 10; i++) {
    box(g, k, 8, 74 + i * 14, 144, 11.5, 5);
    ink(g, '#e8dcb8', 0.7, `M14,${79 + i * 14} h${30 + ((i * 37) % 70)} M${70 + ((i * 23) % 40)},${82 + i * 14} h30`);
  }
  box(g, '#e8dcb8', 26, 112, 40, 102);
  box(g, k, 29, 115, 34, 99);
  for (let i = 0; i < 4; i++) ink(g, '#e8dcb8', 0.8, `M${36 + i * 7},118 v94`);
  disc(g, '#e8dcb8', 58, 166, 2.4);
  box(g, '#e8dcb8', 96, 112, 40, 102);
  box(g, '#b8402a', 99, 115, 34, 99);
  for (let i = 0; i < 4; i++) ink(g, '#e8dcb8', 0.8, `M${106 + i * 7},118 v94`);
  ink(g, '#e8dcb8', 2, 'M48,60 q-6,-8 0,-14 q6,-6 0,-12');
  title(g, ['Saunan', 'toinen ovi'], { x: 12, y: -2, px: 32, w: 138, al: 'left', c: '#b8402a', lh: 0.9 });
  small(g, l, 80, 226, 130, 10.4, k, CP, 700);
});
A('bussi', '#3a5a7a', '#f0ead8', (g, l) => {
  lino(g, '#f0ead8');
  const k = '#24384e';
  wash(g, '#c4d0d4', 0, 178, 160, 62);
  box(g, '#c8a030', 90, 102, 86, 52, 7);
  for (let i = 0; i < 4; i++) box(g, '#f0ead8', 97 + i * 18, 110, 13, 17, 2);
  disc(g, k, 112, 155, 9);
  disc(g, k, 156, 155, 9);
  ink(g, k, 1, 'M84,116 h-16 M84,126 h-24 M84,136 h-14');
  wash(g, k, 0, 163, 160, 3);
  for (let i = 0; i < 4; i++) man(g, 26 + i * 22, 214 + (i % 2) * 2, 76 + ((i * 5) % 9), k);
  box(g, k, 124, 144, 3, 72);
  disc(g, '#c8a030', 125.5, 142, 10);
  small(g, 'BUSSI', 125.5, 142.6, 16, 6, k, OV, 800);
  snow(g, 60, 3, '#ffffff', 1);
  title(g, ['Neljä miestä', 'odottaa bussia'], { x: 12, y: 2, px: 28, w: 140, al: 'left', c: k, lh: 0.94 });
  small(g, l, 60, 229, 100, 10.4, k, CP, 700);
});
A('valssi', '#6a2a3a', '#f0e4cc', (g, l) => {
  lino(g, '#f0e4cc');
  const k = '#3a1a26';
  for (let i = 0; i < 6; i++) box(g, 'rgba(106,42,58,.13)', 8 + i * 25, 76, 12, 116);
  wash(g, '#b88a5a', 0, 190, 160, 50);
  for (const [x, y, h, f] of [
    [36, 200, 74, 0.1],
    [80, 194, 62, -0.1],
    [122, 202, 72, 0.08],
  ]) {
    man(g, x - 7, y, h, k, { hat: null, coat: false, lean: f, arm: 1 });
    woman(g, x + 9, y, h * 0.93, '#b84a52', { hair: k, skin: k, legs: k, lean: -f, arm: 0.9 });
  }
  /* the chair by the wall, and what is on it */
  at(g, 146, 218, 0.9, () => {
    ink(g, k, 2.6, 'M-12,0 L-12,-22 L10,-22 L10,0 M10,-22 L12,-52 M-12,-22 L10,-22');
    box(g, '#c8a030', -13, -39, 9, 16, 1);
    for (let i = 0; i < 4; i++) box(g, i % 2 ? k : '#f0e4cc', -4 + i * 2.4, -39, 2.4, 16);
    box(g, '#c8a030', 5.6, -39, 7, 16, 1);
  });
  title(g, ['Hiljainen', 'häävalssi'], { x: 12, y: 2, px: 34, w: 138, al: 'left', c: '#6a2a3a', lh: 0.92 });
  small(g, l, 66, 226, 116, 10.4, k, CP, 700);
});
/* it is on fire, and it is on its way home. Both at once */
A('palaa', '#22303a', '#f0c860', (g, l) => {
  lino(g, '#ecdcb4');
  const k = '#22303a';
  wash(g, '#c8d2cc', 0, 62, 160, 70);
  for (let i = 0; i < 15; i++) cut(g, k, `M${i * 12 - 6},132 l5,${-20 - ((i * 5) % 11)} l5,${20 + ((i * 5) % 11)}Z`);
  cut(g, '#f8f6ea', 'M0,130 Q70,122 160,132 L160,240 L0,240Z');
  /* where it has been: over the hill, round the lake, and back */
  for (const d of [0, 9])
    ink(
      g,
      '#8a9aa0',
      2.2 + d * 0.08,
      `M${12 + d * 0.4},131 C${70 + d},${140 + d * 0.3} ${-6 + d},${160 + d * 0.6} ${30 + d},${182 + d} S${70},${200 + d} 92,${201 + d}`,
    );
  at(g, 106, 206, 1, () => {
    for (const [c, x, y, q] of [
      ['#b8402a', -14, -50, 1.15],
      ['#e8902a', 6, -56, 1.3],
      ['#b8402a', 20, -48, 1],
      ['#f0c860', 4, -50, 0.75],
      ['#f0c860', -12, -46, 0.6],
    ] as const)
      at(g, x, y, q, () => cut(g, c, 'M-9,4 Q-13,-10 -3,-18 Q-4,-28 4,-36 Q3,-24 9,-18 Q13,-8 9,4Z'));
    for (let i = 0; i < 5; i++) {
      box(g, k, -30, -38 + i * 7.6, 60, 6.6, 3);
      ink(g, '#ecdcb4', 0.6, `M${-26 + i * 3},${-35 + i * 7.6} h${14 + ((i * 11) % 18)}`);
    }
    cut(g, k, 'M-37,-36 L0,-56 L37,-36 L32,-34 L0,-50 L-32,-34Z');
    box(g, '#f0c860', -7, -28, 15, 28);
    box(g, '#b8402a', -4, -25, 9, 25);
    ink(g, k, 3, 'M-40,2 Q-34,5 38,4 Q46,3 47,-5');
  });
  ink(g, k, 2.4, 'M96,128 q-12,-8 -2,-16 q10,-8 -4,-16 q-8,-8 0,-14');
  title(g, ['Sauna', 'palaa'], { x: 12, y: -2, px: 38, w: 138, al: 'left', c: '#b8402a', lh: 0.86 });
  small(g, l, 80, 226, 130, 10.4, k, CP, 700);
});
A('kahvi', '#5a3a24', '#f4ead0', (g, l) => {
  lino(g, '#e4d2a8');
  const k = '#4a2a18';
  for (let i = 0; i < 9; i++) {
    const x = 34 + (i % 3) * 46,
      y = 92 + ((i / 3) | 0) * 46;
    disc(g, 'rgba(74,42,24,.22)', x + 2, y + 3, 19);
    disc(g, '#fbf4e2', x, y, 19);
    ring(g, '#3a6a8a', 1.2, x, y, 16.4);
    disc(g, '#fbf4e2', x, y, 11.6);
    ring(g, 'rgba(74,42,24,.3)', 0.8, x, y, 11.8);
    disc(g, k, x, y, 9.8);
    if (i === 4) disc(g, '#7a4a2a', x - 2, y - 2, 5, 3);
    ink(g, '#fbf4e2', 3, `M${x + 11},${y - 2} q7,2 0,7`);
    box(g, '#b0b4b0', x - 16, y + 12, 12, 1.8, 1);
  }
  ink(g, k, 1.2, 'M80,120 q-5,-7 0,-12 q5,-6 0,-13');
  title(g, ['Kahvi', 'jäähtyy'], { x: 12, y: 2, px: 38, w: 138, al: 'left', c: '#b8402a', lh: 0.88 });
  small(g, l, 80, 224, 130, 10.4, k, CP, 700);
});
const talvi = (g: G, back: boolean) => {
  lino(g, '#f2f2ea');
  const k = '#2a343c';
  wash(g, '#d4dee2', 0, 56, 160, 92);
  for (let i = 0; i < 15; i++) cut(g, k, `M${i * 12 - 4},150 l5,${-26 - ((i * 7) % 13)} l5,${26 + ((i * 7) % 13)}Z`);
  cut(g, '#f8f8f2', 'M0,148 Q60,140 160,150 L160,240 L0,240Z');
  at(g, 122, 184, 1, () => {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 6 - (r > 2 ? 1 : 0); i++) {
        disc(g, '#a8784a', -20 + i * 8.6 + (r % 2) * 4, -4 - r * 7.6, 4.2);
        ring(g, k, 0.8, -20 + i * 8.6 + (r % 2) * 4, -4 - r * 7.6, 4.2);
      }
    cut(g, '#f8f8f2', `M-28,${back ? -30 : -33} Q0,${back ? -48 : -42} 30,-32 L30,-28 L-28,-28Z`);
  });
  for (let i = 0; i < 9; i++) disc(g, '#b0c0c8', back ? 86 - i * 7 : 26 + i * 7, 216 - i * 2.6 + (i % 2) * 3, 1.8, 1);
  if (back) man(g, 24, 206, 40, k);
  else man(g, 88, 204, 40, k);
  if (back) house(g, 4, 200, 0.7, '#a83a2a', k, '#f0c860');
  snow(g, back ? 170 : 70, 4, '#ffffff', 1);
};
A('talvi', '#c8d0d4', '#24303a', (g, l) => {
  talvi(g, false);
  title(g, ['Talvi', 'jatkuu'], { x: 12, y: 2, px: 40, w: 138, al: 'left', c: '#24303a', lh: 0.88 });
  small(g, l, 80, 229, 130, 10.4, '#24303a', CP, 700);
});
A('talvi2', '#b8c4ca', '#24303a', (g, l) => {
  talvi(g, true);
  title(g, ['Talvi', 'jatkuu', 'yhä'], { x: 12, y: 2, px: 38, w: 138, al: 'left', c: '#24303a', lh: 0.84 });
  small(g, l, 80, 229, 130, 10.4, '#24303a', CP, 700);
});
A('lapio', '#7a3a24', '#f0e4c4', (g, l) => {
  lino(g, '#ecdfba');
  const k = '#33241a';
  wash(g, '#9aa87a', 0, 184, 160, 56);
  house(g, 28, 194, 1.05, '#b84a2e', k, '#f0e4c4');
  house(g, 134, 194, 1.05, '#d8b04a', k, '#f0e4c4');
  /* it has been in the middle of everything ever since */
  at(g, 82, 200, 1.05, () => {
    ink(g, k, 5, 'M0,-4 L0,-98 M-10,-104 L10,-104 M-10,-104 L0,-96 L10,-104');
    cut(g, '#6a7276', 'M-15,-34 L15,-34 L14,-8 Q8,8 0,14 Q-8,8 -14,-8Z');
    ink(g, '#c4ccd0', 1.6, 'M0,-32 L0,6 M-10,-28 L-9,-8');
  });
  ridge(g, '#7a8a5a', 206, 6, 4);
  title(g, ['Naapurin', 'lapio'], { x: 12, y: 2, px: 34, w: 138, al: 'left', c: '#7a3a24', lh: 0.9 });
  small(g, l, 80, 228, 130, 10.4, '#fbf4dc', CP, 700);
});
A('lautturi', '#2a7ab0', '#ffe04a', (g, l) => {
  wash(g, fade(g, ['#ff9a5a', '#ffd86a', '#8ad8d0'], 0, 0, 0, 170));
  disc(g, '#fff4c0', 124, 96, 16);
  ridge(g, '#4a9a5a', 140, 16, 4, false, 160);
  wash(g, fade(g, ['#3ab0c8', '#2a6aa8'], 0, 156, 0, 240), 0, 156, 160, 84);
  for (let i = 0; i < 6; i++) box(g, ['#a8683a', '#8a5228'][i % 2], 24 + i * 19, 198, 18, 9, 1);
  ink(g, '#8a5228', 1.6, 'M-4,176 L164,168');
  man(g, 68, 198, 86, '#1f4a7a', { hat: '#c8372d', coat: false, arm: 2.4, lean: -0.13 });
  ink(g, '#ffe8c8', 1.6, 'M65,130 q4,3 8,0');
  at(g, 104, 198, 0.86, () => {
    cut(g, '#fffaf0', 'M-16,-8 Q-18,-26 0,-26 L10,-34 L20,-32 L18,-24 L12,-22 L12,0 L8,0 L7,-8 L-8,-8 L-9,0 L-13,0Z');
    cut(g, '#c8372d', 'M9,-24 l8,1 l-1,4 l-8,-1Z');
    disc(g, '#24180c', 14, -29, 1);
  });
  for (const [x, y] of [
    [28, 106],
    [44, 88],
    [96, 74],
  ]) {
    disc(g, '#c8372d', x, y, 4.4, 3.4);
    ink(g, '#c8372d', 1.4, `M${x + 4},${y} v-15 q7,2 6,8`);
  }
  ink(g, '#c8f0f0', 1.4, 'M6,216 q8,-5 16,0 t16,0 M86,222 q8,-5 16,0 t16,0');
  title(g, ['Tanssiva', 'lautturi'], { x: 80, y: 2, px: 36, w: 142, c: '#c8372d', rim: '#fff6d8', lh: 0.92 });
  small(g, l, 80, 231, 120, 12, '#ffe04a', MK, 400);
});
/* a white box that somebody has carried in a coat pocket */
SPINE.blank = ['#e9e4d6', '#e9e4d6'];
/** the front of a film, `w` x `h` pixels (two by three looks best) */
export const cover = (id: string) => (g: G, w: number, h: number) => {
  const f = film(id);
  g.save();
  g.scale(w / 160, h / 240);
  if (id === 'blank') {
    wash(g, fade(g, ['#f1ecdf', '#e6e0d0', '#d8d1be']));
    const r = rng(26);
    for (let i = 0; i < 60; i++) box(g, `rgba(110,90,60,${r.r(0.03, 0.1)})`, r() * 160, r() * 240, r.r(2, 22), r.r(0.4, 1.4));
    ink(g, 'rgba(120,96,60,.4)', 1.2, 'M0,206 Q40,202 62,240 M118,0 Q124,18 160,22');
    ink(g, 'rgba(120,96,60,.22)', 5, 'M112,196 a22,22 0 1 0 1,0.2');
    g.restore();
    return;
  }
  g.save();
  g.scale(1, 230 / 240);
  ART[id]?.(g, f.l);
  g.restore();
  wrap(g, FILMS.indexOf(f), f.y, f.m, SPINE[id]);
  g.restore();
};
export const painted = () => FILMS.filter((f) => ART[f.id]).length;

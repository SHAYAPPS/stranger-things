// The chest behind the counter: twenty small drawers with his handwriting on them. Pull one, look in, push it back.
import { Mini } from '../../../story/mini';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { F, fit } from '../../../kit/signs';
import { clamp, damp, PI, rng, TAU } from '../../../core/util';
import { snd, type Day, type G } from '../common-b';
import { Steps, upright, wrapText } from '../leaf';
import { DRAWERS } from './paper';
type Draw = (g: G, w: number, h: number, t: number) => void;
const dot = (g: G, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const many =
  (n: number, seed: number, f: (g: G, x: number, y: number, r: ReturnType<typeof rng>, i: number, t: number) => void): Draw =>
  (g, w, h, t) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) f(g, w * r.r(0.1, 0.9), h * r.r(0.2, 0.82), r, i, t);
  };
const wheel = (g: G, x: number, y: number, R: number, c: string) => {
  dot(g, x, y, R, '#1c1a1a');
  dot(g, x, y, R * 0.68, c);
  dot(g, x, y, R * 0.16, '#1c1a1a');
};
const key = (g: G, x: number, y: number, a: number, k: number, c = '#c8a85a') => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = c;
  g.lineWidth = 3.4 * k;
  g.beginPath();
  g.arc(-9 * k, 0, 6 * k, 0, TAU);
  g.moveTo(-3 * k, 0);
  g.lineTo(17 * k, 0);
  g.lineTo(17 * k, 6 * k);
  g.moveTo(11 * k, 0);
  g.lineTo(11 * k, 5 * k);
  g.stroke();
  g.restore();
};
const spring = (g: G, x: number, y: number, h: number, a: number, c = '#a8b0b4') => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = c;
  g.lineWidth = 2.6;
  g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const k = i / 60;
    g.lineTo(Math.sin(k * TAU * 6) * 11, -k * h + Math.cos(k * TAU * 6) * 3);
  }
  g.stroke();
  g.restore();
};
const fluff = (c: string, d: string): Draw =>
  many(26, 8, (g, x, y, r) => {
    dot(g, x, y + 3, r.r(12, 24), d);
    dot(g, x, y, r.r(11, 22), c);
  });
interface In {
  /** what he says about it, in three or four words */
  note: string | Record<Day, string>;
  draw: Draw;
  sound?: () => void;
}
const IN: In[] = [
  {
    note: 'Forty-one. All turn.',
    draw: many(19, 3, (g, x, y, r) => wheel(g, x, y, r.r(9, 17), r.pick(['#c8322a', '#d8b050', '#4a6a7a', '#e8dcc0']))),
  },
  {
    note: 'One was enough.',
    draw(g, w, h) {
      g.save();
      g.translate(w * 0.5, h * 0.52);
      g.rotate(0.3);
      g.fillStyle = '#1c1a1a';
      g.beginPath();
      g.roundRect(-32, -32, 64, 64, 6);
      g.fill();
      g.fillStyle = '#c8322a';
      g.fillRect(-20, -20, 40, 40);
      g.restore();
      dot(g, w * 0.5, h * 0.52, 6, '#1c1a1a');
    },
  },
  {
    note: 'Twenty-eight. All on you.',
    draw(g, w, h, t) {
      const r = rng(12);
      for (let i = 0; i < 28; i++) {
        const x = w * (0.1 + 0.8 * ((i % 7) / 6)) + r.r(-7, 7),
          y = h * (0.28 + ((i / 7) | 0) * 0.17) + r.r(-5, 5),
          R = r.r(8, 13),
          a = Math.atan2(h * 1.4 - y, w * (0.5 + 0.4 * Math.sin(t * 0.5)) - x);
        dot(g, x, y, R, '#f4f0e6');
        dot(g, x + Math.cos(a) * R * 0.36, y + Math.sin(a) * R * 0.36, R * 0.56, r.pick(['#5a3a1c', '#2f5a8a', '#3a6a3a']));
        dot(g, x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.42, R * 0.28, '#0c0a0a');
      }
    },
  },
  {
    note: 'Buttons, mostly.',
    draw: many(24, 5, (g, x, y, r) => {
      const R = r.r(7, 14);
      dot(g, x, y, R, r.pick(['#1c1a1a', '#c8322a', '#6a4426', '#e8842a']));
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        dot(g, x + a * R * 0.28, y + b * R * 0.28, R * 0.13, 'rgba(255,240,210,.7)');
    }),
  },
  { note: 'These stay where you put them.', draw: many(12, 21, (g, x, y, r) => spring(g, x, y + 14, r.r(20, 34), r.r(-1.4, 1.4))) },
  {
    note: 'Told you.',
    draw(g, w, h, t) {
      for (let i = 0; i < 6; i++) {
        const k = clamp(t * 1.4 - i * 0.05, 0, 1);
        spring(
          g,
          w * (0.16 + i * 0.136) + Math.sin(i * 7) * 60 * k,
          h * 0.6 - Math.sin(k * PI) * h * (0.9 + 0.3 * (i % 3)) + k * h * 0.12,
          32,
          (i - 2.5) * k * 1.6,
          '#c8864a',
        );
      }
    },
    sound: () => A.sfx('swing', { v: 0.5, r: 2.2 }),
  },
  { note: 'Nineteen, for winding up.', draw: many(13, 31, (g, x, y, r) => key(g, x, y, r.r(0, TAU), r.r(0.9, 1.25))) },
  {
    note: 'Nothing yet.',
    draw(g, w, h) {
      g.fillStyle = '#7a4c2a';
      g.fillRect(w * 0.42, h * 0.34, w * 0.16, h * 0.42);
      dot(g, w * 0.5, h * 0.5, 7, '#1c1410');
      g.fillStyle = '#1c1410';
      g.fillRect(w * 0.5 - 3, h * 0.5, 6, 18);
    },
  },
  { note: 'Cotton.', draw: fluff('#fbfaf4', '#d4d8d8') },
  {
    note: 'Sawdust. Dyed.',
    draw: many(420, 44, (g, x, y, r) => {
      g.fillStyle = r.pick(['#5a7a34', '#6a8a3a', '#4a6a2c', '#7a8a44']);
      g.fillRect(x, y, r.r(3, 9), 3);
    }),
  },
  {
    note: 'Blue. Two coats.',
    draw(g, w, h, t) {
      const q = g.createLinearGradient(0, h * 0.1, 0, h * 0.9);
      q.addColorStop(0, '#3f7a96');
      q.addColorStop(1, '#1f4a62');
      g.fillStyle = q;
      g.fillRect(w * 0.05, h * 0.12, w * 0.9, h * 0.76);
      g.strokeStyle = 'rgba(220,240,240,.4)';
      g.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const x = w * (0.14 + ((i * 37) % 70) / 100),
          y = h * (0.22 + ((i * 23) % 60) / 100);
        g.beginPath();
        g.moveTo(x - 22, y);
        g.quadraticCurveTo(x, y - 7 - 3 * Math.sin(t * 2 + i), x + 22, y);
        g.stroke();
      }
      /* two streets down there, if you look long enough */
      g.globalAlpha *= clamp((t - 2.5) * 0.3, 0, 0.5);
      g.fillStyle = '#0c2434';
      for (let i = 0; i < 7; i++) {
        const x = w * (0.3 + i * 0.062);
        g.beginPath();
        g.moveTo(x, h * 0.62);
        g.lineTo(x + 11, h * 0.55 - (i === 3 ? 26 : 0));
        g.lineTo(x + 22, h * 0.62);
        g.lineTo(x + 22, h * 0.74);
        g.lineTo(x, h * 0.74);
        g.fill();
      }
    },
  },
  { note: 'It was snow, before.', draw: fluff('#7a7672', '#4a4846') },
  {
    note: 'Back doors are extra.',
    draw: many(14, 17, (g, x, y, r) => {
      g.save();
      g.translate(x, y);
      g.rotate(r.r(-0.7, 0.7));
      g.fillStyle = r.pick(['#8a2a22', '#2f5a4a', '#e8dcc0', '#3a4a6a']);
      g.fillRect(-9, -18, 18, 36);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(-6, -14, 12, 11);
      g.fillRect(-6, 2, 12, 11);
      dot(g, 6, 1, 1.8, '#e8c86a');
      g.restore();
    }),
  },
  {
    note: 'Bears lose the left one.',
    draw: many(9, 23, (g, x, y, r) => {
      g.save();
      g.translate(x, y);
      g.rotate(r.r(-0.9, 0.9));
      g.fillStyle = r.pick(['#b5261c', '#2f6a4a', '#d8a03a', '#4a5a8a']);
      g.beginPath();
      g.roundRect(-11, -18, 22, 32, 10);
      g.fill();
      g.beginPath();
      g.ellipse(-14, 0, 6, 10, 0.5, 0, TAU);
      g.fill();
      g.fillStyle = '#f0e8d4';
      g.fillRect(-11, 10, 22, 8);
      g.restore();
    }),
  },
  {
    note: 'From the sleigh. The horse is retired.',
    draw: many(13, 29, (g, x, y, r) => {
      const R = r.r(10, 16);
      dot(g, x, y, R, '#c89a3a');
      dot(g, x - R * 0.3, y - R * 0.3, R * 0.4, 'rgba(255,244,200,.6)');
      g.fillStyle = '#3a2814';
      g.fillRect(x - R * 0.7, y + R * 0.2, R * 1.4, 2.6);
    }),
    sound: () => {
      snd('ding', undefined, 0.35, 1.7);
      snd('marble', undefined, 0.4, 1.1);
    },
  },
  {
    note: { mon: 'His. He is saving up.', wed: 'Leave it as it is.', sat: 'Paid in full.' },
    draw(g, w, h) {
      g.save();
      g.translate(w * 0.3, h * 0.55);
      wheel(g, 0, 0, 20, '#e8b84a');
      g.restore();
      /* a loon's feather, forty cents, half a stick of gum */
      g.strokeStyle = '#1c1e22';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(w * 0.42, h * 0.7);
      g.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.58, h * 0.3);
      g.stroke();
      for (let i = 0; i < 6; i++) dot(g, w * (0.45 + i * 0.022), h * (0.61 - i * 0.055), 2, '#f4f0e6');
      for (const [x, y, R] of [
        [0.68, 0.62, 13],
        [0.74, 0.5, 11],
        [0.63, 0.46, 11],
      ]) {
        dot(g, w * x, h * y, R, '#a8aca8');
        dot(g, w * x - 2, h * y - 2, R * 0.72, '#c8ccc8');
      }
      g.fillStyle = '#d88a9a';
      g.fillRect(w * 0.8, h * 0.56, 34, 11);
    },
  },
  {
    note: 'One each.',
    draw: many(8, 37, (g, x, y, r) => {
      g.save();
      g.translate(x, y);
      g.rotate(r.r(-1.5, 1.5));
      g.fillStyle = r.pick(['#c8322a', '#b8bcc0', '#e8b84a', '#3a6a8a']);
      g.beginPath();
      g.roundRect(-20, -7, 40, 14, 4);
      g.fill();
      dot(g, 14, 0, 10, g.fillStyle as string);
      g.fillStyle = '#141414';
      g.fillRect(-6, -7, 9, 5);
      g.restore();
    }),
    sound: () => snd('whoop', undefined, 0.5, 1.8),
  },
  {
    note: 'They do that.',
    draw(g, w, h, t) {
      const o = Math.abs(Math.sin(t * 17)) * 15 * clamp(2.4 - t, 0, 1);
      for (const [y, s] of [
        [-1, -1],
        [1, 1],
      ] as [number, number][]) {
        g.fillStyle = '#c8485a';
        g.beginPath();
        g.roundRect(w * 0.36, h * 0.5 + y * (13 + o) - 15, w * 0.28, 30, 12);
        g.fill();
        g.fillStyle = '#fbf8ee';
        for (let i = 0; i < 7; i++) g.fillRect(w * (0.375 + i * 0.0365), h * 0.5 + y * (13 + o) - (s < 0 ? -2 : 17), w * 0.031, 15);
      }
      key(g, w * 0.71, h * 0.52, 0, 1);
    },
    sound: () => snd('chatter', undefined, 0.8),
  },
  {
    note: 'I said.',
    draw(g, w, h, t) {
      const k = clamp(t * 2, 0, 1);
      g.save();
      g.translate(w * 0.5, h * 0.52);
      g.scale(k, k);
      g.strokeStyle = '#2a2018';
      g.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? 1 : -1,
          a = ((i % 4) - 1.5) * 0.5;
        g.beginPath();
        g.moveTo(s * 14, a * 12);
        g.quadraticCurveTo(s * 44, a * 60 - 22, s * (56 + 5 * Math.sin(t * 9 + i)), a * 78);
        g.stroke();
      }
      dot(g, 0, 4, 20, '#2a2018');
      dot(g, 0, -17, 12, '#2a2018');
      for (const s of [1, -1]) dot(g, s * 5, -20, 3, '#f4f0e6');
      /* it is a rubber one: a seam and a price tag */
      g.strokeStyle = '#6a5a4a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(0, 24);
      g.stroke();
      g.fillStyle = '#f2d25a';
      g.fillRect(18, 14, 34, 18);
      g.fillStyle = '#7a1f18';
      fit(g, '15¢', 35, 24, 30, 15, F.mk);
      g.restore();
    },
    sound: () => A.sfx('thud', { v: 0.3, r: 1.6 }),
  },
  {
    note: 'Go on.',
    draw: many(20, 41, (g, x, y, r) => {
      const R = r.r(10, 13);
      dot(g, x, y, R, '#f8f4ec');
      g.strokeStyle = '#c8322a';
      g.lineWidth = 3.4;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + r.r(0, 1);
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, x + Math.cos(a + 0.7) * R, y + Math.sin(a + 0.7) * R);
        g.stroke();
      }
    }),
    sound: () => snd('pull', undefined, 0.5),
  },
];
/** twenty drawers. Comes back with the names of those that were opened */
export class Drawers extends Mini<string[]> {
  help: [string, string][] = [
    ['A D', 'Choose'],
    ['use', 'Pull it'],
    ['alt', 'Done'],
  ];
  cls = 'dimmed';
  cursor = true;
  private n: number;
  private rows: number;
  private sel = 0;
  private pulled = -1;
  private since = 0;
  private k = DRAWERS.map(() => 0);
  private seen = new Set<string>();
  private st = new Steps();
  private bye = 0;
  constructor(private day: Day) {
    super(upright() ? 440 : 960, upright() ? 700 : 600);
    this.n = upright() ? 3 : 5;
    this.rows = Math.ceil(DRAWERS.length / this.n);
  }
  private cell(i: number) {
    const top = this.H * (this.rows > 5 ? 0.34 : 0.42),
      w = (this.W - 40) / this.n,
      h = (this.H - top - 24) / this.rows;
    return { x: 20 + (i % this.n) * w, y: top + ((i / this.n) | 0) * h, w, h };
  }
  private pull(i: number) {
    if (this.pulled === i) {
      this.pulled = -1;
      snd('drawer', undefined, 0.5, 0.8);
      return;
    }
    this.pulled = this.sel = i;
    this.since = 0;
    this.seen.add(DRAWERS[i]);
    snd('drawer', undefined, 0.8, 1.2);
    IN[i].sound?.();
  }
  step(dt: number) {
    if (this.bot) return this.win([...DRAWERS], 0);
    if (this.bye) {
      if ((this.bye += dt) > 0.18) this.win([...this.seen], 0);
      return;
    }
    this.since += dt;
    const d = this.st.read(this),
      v = E.input.hit.has('up') ? -this.n : E.input.hit.has('down') ? this.n : 0,
      N = DRAWERS.length;
    if (d || v) {
      const n = this.sel + d + v;
      if (n >= 0 && n < N) {
        this.sel = n;
        A.sfx('click', { v: 0.12, r: 1.4 });
      }
      this.st.keys = true;
    }
    let over = -1;
    for (let i = 0; i < N; i++) {
      const c = this.cell(i);
      if (this.cx > c.x && this.cx < c.x + c.w && this.cy > c.y && this.cy < c.y + c.h) over = i;
    }
    if (!this.st.keys && over >= 0) this.sel = over;
    if (this.click) {
      if (this.st.keys) this.pull(this.sel);
      else if (over >= 0) this.pull(over);
      else if (this.cx > this.W - 116 && this.cy < 54) this.bye = 0.01;
      else if (this.pulled >= 0) this.pull(this.pulled);
      else this.bye = 0.01;
    }
    if (E.input.hit.has('alt')) this.bye = 0.01;
    this.k = this.k.map((q, i) => damp(q, i === this.pulled ? 1 : 0, 11, dt));
  }
  draw(g: G) {
    g.globalAlpha = clamp(this.t * 5, 0, 1) * (1 - clamp(this.bye * 6, 0, 1));
    const { W, H } = this,
      top = this.cell(0).y - 12;
    g.fillStyle = '#4a2c18';
    g.beginPath();
    g.roundRect(6, top, W - 12, H - top - 6, 10);
    g.fill();
    const r = rng(6);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(20,8,2,${r.r(0.05, 0.2)})`;
      g.fillRect(8, top + r() * (H - top - 10), W - 16, r.r(1, 3));
    }
    DRAWERS.forEach((t, i) => {
      const c = this.cell(i),
        k = this.k[i],
        x = c.x + 5,
        y = c.y + 5 + 5 * k,
        w = c.w - 10,
        h = c.h - 10;
      g.fillStyle = 'rgba(10,4,0,.65)';
      g.fillRect(x - 2, c.y + 3, w + 4, h + 4);
      g.save();
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = 3 + 14 * k;
      g.shadowOffsetY = 2 + 8 * k;
      g.fillStyle = i === this.sel ? '#c8925a' : i % 3 ? '#a8743e' : '#9c6a38';
      g.fillRect(x - 3 * k, y, w + 6 * k, h);
      g.restore();
      g.fillStyle = 'rgba(255,230,180,.22)';
      g.fillRect(x - 3 * k, y, w + 6 * k, 2.4);
      g.fillStyle = '#d8b868';
      g.fillRect(x + w * 0.12, y + h * 0.1, w * 0.76, h * 0.44);
      g.fillStyle = '#f4ead0';
      g.fillRect(x + w * 0.14, y + h * 0.13, w * 0.72, h * 0.38);
      g.fillStyle = '#2a2a3a';
      fit(g, t, x + w / 2, y + h * 0.33, w * 0.66, Math.min(24, h * 0.3), F.mk);
      dot(g, x + w / 2, y + h * 0.76, h * 0.09, '#8a6a2a');
      dot(g, x + w / 2 - 1, y + h * 0.75, h * 0.07, '#e0c070');
    });
    /* what is in it, seen from above */
    const i = this.pulled,
      wd = Math.min(W - 60, 560),
      hd = top - (upright() ? 74 : 60);
    if (i >= 0) {
      const k = this.k[i],
        x = (W - wd) / 2,
        y = 14 - (1 - k) * 30;
      g.globalAlpha *= k;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 20;
      g.fillStyle = '#8a5a30';
      g.beginPath();
      g.roundRect(x, y, wd, hd, 6);
      g.fill();
      g.restore();
      g.fillStyle = '#3a2414';
      g.fillRect(x + 11, y + 11, wd - 22, hd - 22);
      g.save();
      g.beginPath();
      g.rect(x + 11, y - 40, wd - 22, hd + 29);
      g.clip();
      g.translate(x, y);
      IN[i].draw(g, wd, hd, this.since);
      g.restore();
      const n = IN[i].note;
      g.fillStyle = '#ffe27a';
      g.save();
      g.translate(W / 2, y + hd + 21);
      g.rotate(-0.008);
      const nw = Math.min(wd, 420);
      g.fillRect(-nw / 2, -17, nw, 36);
      g.fillStyle = '#24406a';
      fit(g, typeof n === 'string' ? n : n[this.day], 0, 2, nw * 0.92, 21, F.mk);
      g.restore();
    } else {
      g.fillStyle = 'rgba(255,241,212,.75)';
      g.font = `400 ${upright() ? 20 : 26}px ${F.mk}`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      wrapText(g, 'Everything has a place. O. S.', W / 2, top * 0.55, W * 0.8, 30);
    }
    g.globalAlpha = clamp(this.t * 5, 0, 1) * (1 - clamp(this.bye * 6, 0, 1));
    g.fillStyle = 'rgba(20,10,6,.6)';
    g.beginPath();
    g.roundRect(W - 104, 12, 92, 34, 8);
    g.fill();
    g.fillStyle = '#fff1d4';
    g.font = `600 15px ${F.ov}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText('Done', W - 58, 34);
    g.globalAlpha = 1;
  }
}

// An audience, seen from the booth: twenty-odd heads in the dark, who do what the slide says. Or only their seats.
import { smooth } from '../../core/util';
import { clamp, damp, ink, lerp, rng, snd, OV, TAU, type G } from './bench';
import type { Does } from './courtesy';
type Hat = '' | 'felt' | 'cloche' | 'pheasant' | 'cap' | 'scarf' | 'bowler';
interface Pose {
  /** sideways and up, in heads */
  dx: number;
  dy: number;
  tilt: number;
  /** 0 on the head, 1 in the lap, -1 politely lifted */
  hat: number;
  /** a raised hand, and where it is */
  arm: number;
  ax: number;
  ay: number;
  /** 0 looks at the screen, 1 looks at us */
  face: number;
  /** a nose to the left (-1) or right */
  look: number;
}
interface Head extends Pose {
  x: number;
  row: number;
  k: number;
  i: number;
  r: number;
  hatK: Hat;
  hair: 'short' | 'bun' | 'bald' | 'curls' | 'braid' | 'mop';
  kid: boolean;
  /** 'over' the one too many, 'boy' somebody we know, 'love' two in the back row */
  who: '' | 'over' | 'boy' | 'love' | 'sleep' | 'throw';
  holds: '' | 'saucer' | 'glove' | 'tomato';
  out: number;
}
const REST: Pose = { dx: 0, dy: 0, tilt: 0, hat: 0, arm: 0, ax: 0, ay: 0, face: 0, look: 0 };
/** what each of them does, `q` seconds after reading it */
const ACTS: Record<Does, (p: Head, q: number) => Partial<Pose>> = {
  hats: (p, q) => {
    const d = p.hatK === 'pheasant' ? 2.9 : 0.55 + p.r * 1.3,
      off = q > d ? 1 : 0;
    return { hat: off, arm: q > d - 0.4 && q < d + 0.35 ? 1 : 0, ax: 0.75, ay: q > d ? 0.7 : -0.75 };
  },
  leave: (p, q) => {
    const d = 0.35 + p.r * 0.9 + p.row * 0.15,
      w = q - d - 0.9;
    if (p.who === 'sleep') return { tilt: 0.5, dy: -0.2 };
    return { dy: q > d ? 1.35 : 0, dx: w > 0 ? (p.x < 0.5 ? -1 : 1) * w * 5.2 : 0, tilt: w > 0 ? 0.05 * Math.sin(q * 8 + p.i) : 0 };
  },
  hush: (p, q) => (p.i === 13 ? { face: q > 0.7 ? 1 : 0, arm: q > 1 ? 1 : 0, ax: 0.05, ay: 0.55, dy: 0.2 } : { dy: q > 0.4 ? -0.22 : 0 }),
  sit: (p, q) => ({ dy: q < 0.75 ? 0.4 : -0.12 - 0.1 * Math.exp(-(q - 0.75) * 4), tilt: q < 0.75 ? 0.1 * (p.r - 0.5) : 0 }),
  count: (p, q) => {
    if (p.who === 'over') return { dy: q > 2.6 ? 0.75 : -2, face: q > 3.3 ? 1 : 0 };
    return p.kid ? { dy: q > 0.5 + ((p.i * 7) % 5) * 0.4 ? 0.7 : 0 } : { look: q > 2.7 ? (p.x < 0.86 ? 1 : 0) : 0, tilt: q > 2.7 ? 0.06 : 0 };
  },
  chew: (p, q) => {
    const m = Math.sin(q * 9 + p.i * 2.1);
    return q < 2.3 ? { arm: m > 0 ? 1 : 0.4, ax: 0.35, ay: 0.4, dy: 0.05 * Math.sin(q * 18 + p.i) } : {};
  },
  cry: (p, q) => {
    if (p.i === 11)
      return { dy: q > 0.8 ? 1.3 : 0, dx: q > 1.5 ? (q - 1.5) * 3.4 : 0, arm: 1, ax: 0.1, ay: 0.1, tilt: 0.2 + 0.06 * Math.sin(q * 11) };
    return { look: q > 0.9 ? Math.sign(0.55 + (q > 1.5 ? (q - 1.5) * 0.14 : 0) - p.x) : 0, tilt: q > 0.9 ? 0.04 : 0 };
  },
  drop: (p, q) =>
    p.who === 'throw'
      ? { arm: q < 1.5 ? 1 : 0, ax: 0.95, ay: q < 1.5 ? -1.5 : 0.8, dy: q < 1.5 ? 0.35 : -0.15, face: q > 2.2 && q < 3.2 ? 1 : 0 }
      : {},
  lean: (p, q) => (q < 2.3 ? { tilt: (p.i % 2 ? -1 : 1) * 0.24, dx: (p.i % 2 ? -1 : 1) * 0.34 } : {}),
  feet: (_, q) => (q > 0.5 && q < 3 ? { dy: -0.3 } : {}),
  part: (p, q) =>
    p.who === 'love'
      ? { dx: q > 0.6 ? (p.i % 2 ? 0.45 : -0.45) : 0, dy: q > 0.6 ? 0.18 : 0 }
      : { look: q > 1.1 && q < 2.6 ? Math.sign(0.62 - p.x) : 0 },
  look: (p, q) => {
    const m = p.i === 9 || p.i === 16;
    return m
      ? { arm: q > 0.6 ? 1 : 0, ax: 0.8, ay: -1.25, look: q > 1.7 ? (p.i === 9 ? 1 : -1) : 0, dy: q > 1.7 ? 0.35 : 0 }
      : { look: q > 2.2 ? (Math.floor(q * 1.6) % 2 ? 1 : -1) : 0 };
  },
  saucer: (p, q) => ({ arm: q > 0.4 + p.x * 1.1 ? 1 : 0, ax: 0.7, ay: -1.35 }),
  walk: (_, q) => ({ dy: q > 0.6 ? 1.35 : 0, dx: q > 1.4 ? (q - 1.4) * 2.7 : 0, tilt: q > 1.4 ? 0.045 * Math.sin(q * 6.6) : 0 }),
  turn: (p, q) => ({ face: q > 0.5 + p.r * 0.9 ? 1 : 0 }),
  close: (p, q) => ({ dx: (0.5 - p.x) * 15 * smooth(0.4, 1.9, q), dy: 0.05 * Math.sin(q * 14 + p.i) * (q < 1.9 ? 1 : 0) }),
  left: (p, q) => ({ look: q > 0.4 + p.r * 0.5 ? -1 : 0, tilt: q > 1.4 ? 0.07 * Math.sin(q * 3.1) : 0 }),
  down: () => ({}),
  sigh: (_, q) => ({ dy: q > 0.5 ? (q < 1.2 ? 0.14 : -0.36) : 0 }),
  tip: (p, q) => (q > 0.4 + p.r * 0.5 && q < 3.2 ? { hat: -1, arm: 1, ax: 0.62, ay: -1.15 } : {}),
  talk: (p, q) => {
    if (p.who === 'boy') return { dy: q > 1.2 ? 1.7 : 0, arm: q > 1.7 ? 1 : 0, ax: 0.7 + 0.35 * Math.sin(q * 11), ay: -1.7, face: q > 2 ? 1 : 0 };
    return { tilt: (p.i % 2 ? -1 : 1) * 0.16 + 0.04 * Math.sin(q * 7 + p.i), dx: (p.i % 2 ? -1 : 1) * 0.24 };
  },
};
/** what it sounds like, when they do it */
const NOISE: Partial<Record<Does, [number, () => void][]>> = {
  sit: [[0.75, () => snd.clunk({ v: 0.7, r: 0.8 })]],
  close: [[0.6, () => snd.slide({ v: 0.8, len: 1.2, r: 0.5 })]],
  sigh: [[1, () => snd.huff({ v: 1.6, len: 1.1, r: 0.8 })]],
  hush: [[1, () => snd.scrape({ v: 1, len: 0.6, r: 1.1 })]],
  down: [
    [0.8, () => snd.knock({ v: 1, r: 0.8 })],
    [1.05, () => snd.knock({ v: 0.9, r: 0.72 })],
  ],
  drop: [[2.1, () => snd.knock({ v: 0.4, r: 0.5 })]],
  lean: [[2.3, () => snd.slide({ v: 0.4, len: 0.12 })]],
  part: [[0.6, () => snd.squeak({ v: 0.8 })]],
  turn: [[0.7, () => snd.slide({ v: 0.8, len: 0.7, r: 0.6 })]],
};
export class House {
  heads: Head[] = [];
  does: Does | null = null;
  /** seconds since they read it */
  q = 0;
  /** heads on one side: the picture is the wrong way round */
  skew = 0;
  boots = 1;
  /** something enormous crosses the light: they all go down. It wears off by itself */
  duck = 0;
  /** seats tipped up, for a house with nobody in it */
  up: number[] = [];
  private rows = [9, 8, 7];
  private done = 0;
  constructor(
    /** without people only the seats answer */ public full = true,
    /** a boy hides in the second row */ boy = false,
  ) {
    const r = rng(1951),
      hats: Hat[] = [
        'felt',
        '',
        'cloche',
        'felt',
        'scarf',
        'bowler',
        '',
        'cap',
        'cloche',
        'felt',
        '',
        'scarf',
        'pheasant',
        'cap',
        'felt',
        '',
        'cloche',
        'cap',
        'felt',
        '',
        'scarf',
        'felt',
        'cloche',
        '',
      ],
      hair = [
        'short',
        'bald',
        'curls',
        'short',
        'bun',
        'bald',
        'braid',
        'short',
        'bun',
        'short',
        'mop',
        'curls',
        'bun',
        'short',
        'bald',
        'mop',
        'curls',
        'short',
        'short',
        'braid',
        'curls',
        'short',
        'bun',
        'mop',
      ] as Head['hair'][];
    let i = 0;
    this.rows.forEach((n, row) => {
      for (let k = 0; k < n; k++, i++)
        this.heads.push({
          ...REST,
          x: (k + 0.5) / n + (row % 2 ? 0.012 : -0.012) + r.r(-0.008, 0.008),
          row,
          k,
          i,
          r: r(),
          hatK: hats[i],
          hair: hair[i],
          kid: [1, 6, 10, 15, 19].includes(i),
          who: i === 20 || i === 21 ? 'love' : i === 14 ? 'sleep' : i === 5 ? 'throw' : '',
          holds: '',
          out: 0,
        });
    });
    this.heads.push({ ...REST, x: 0.955, row: 1, k: 8, i, r: 0.4, hatK: '', hair: 'mop', kid: true, who: 'over', holds: '', out: 0, dy: -2 });
    if (boy)
      this.heads.push({ ...REST, x: 0.7, row: 1, k: 9, i: i + 1, r: 0.5, hatK: '', hair: 'mop', kid: true, who: 'boy', holds: '', out: 0, dy: -0.5 });
    this.up = Array(24).fill(0);
  }
  /** they read a slide; `sx, sy` = -1 when it is the wrong way round. null: only white light again */
  read(d: Does | null, sx = 1, sy = 1) {
    const ok = sx > 0 && sy > 0;
    this.does = ok ? d : null;
    this.skew = !d || ok ? 0 : sy < 0 ? 1.15 : 0.4;
    this.q = 0;
    this.done = 0;
    for (const p of this.heads)
      p.holds = this.does === 'saucer' ? 'saucer' : this.does === 'look' ? 'glove' : this.does === 'drop' && p.who === 'throw' ? 'tomato' : '';
  }
  step(dt: number) {
    const was = this.q;
    this.q += dt;
    const d = this.does;
    this.duck = Math.max(0, this.duck - dt * 1.1);
    this.boots = damp(this.boots, d === 'down' && this.q > 0.7 ? 0 : 1, 7, dt);
    if (d && NOISE[d]) for (const [t, f] of NOISE[d]!) if (was < t && this.q >= t) f();
    if (!this.full) {
      /* nobody is there, and all of them get up */
      this.up = this.up.map((u, i) => {
        const go = (d === 'leave' || d === 'walk') && this.q > 0.4 + ((i * 7) % 24) * 0.055 ? 1 : 0;
        if (go && u < 0.02) snd.knock({ v: 0.5, r: 0.7 + ((i * 5) % 9) * 0.05 });
        return damp(u, go, 16, dt);
      });
      return;
    }
    if (d === 'hats' || d === 'tip') {
      const n = this.heads.filter((p) => p.hatK && p.hat > 0.5).length;
      if (n > this.done) ((this.done = n), snd.slide({ v: 0.3, len: 0.09, r: 0.7 + 0.03 * n }));
    }
    if ((d === 'leave' || d === 'walk') && this.done < Math.floor(this.q * 7) && this.q > 0.5 && this.q < 3) {
      this.done = Math.floor(this.q * 7);
      snd.knock({ v: 0.25, r: 0.5 + 0.2 * Math.sin(this.done * 3) });
    }
    if (d === 'saucer' && this.done < Math.floor(this.q * 8) && this.q > 0.5 && this.q < 2)
      ((this.done = Math.floor(this.q * 8)), snd.pluck({ v: 0.3, hz: 1400 + 130 * (this.done % 5), len: 0.2 }));
    for (const p of this.heads) {
      const love = p.who === 'love' ? { dx: p.i % 2 ? -0.42 : 0.42, tilt: p.i % 2 ? -0.22 : 0.22 } : null,
        base: Partial<Pose> =
          p.who === 'over' ? { dy: -2 } : p.who === 'boy' ? { dy: -0.5 } : p.who === 'sleep' && d !== 'turn' ? { tilt: 0.34 } : (love ?? {}),
        a = d ? ACTS[d](p, this.q) : {},
        t = { ...REST, ...base, ...a },
        v = d === 'leave' || d === 'walk' || d === 'cry' ? 9 : 8;
      if (this.skew) {
        t.tilt = this.skew * (p.i % 3 ? 1 : -1) * (0.8 + 0.3 * p.r) * smooth(0.3 + p.r * 0.5, 0.8 + p.r * 0.5, this.q);
        t.dx = 0.2 * Math.sin(this.q * 1.6 + p.i);
      }
      if (this.duck > 0.1) t.dy -= 0.5 * smooth(0.1, 0.4, this.duck);
      p.dx = damp(p.dx, t.dx, Math.abs(t.dx) > 1.5 ? 30 : v, dt);
      p.dy = damp(p.dy, t.dy, v, dt);
      p.tilt = damp(p.tilt, t.tilt + 0.012 * Math.sin(this.q * 1.3 + p.i * 2), 7, dt);
      p.hat = damp(p.hat, t.hat, 7, dt);
      p.arm = damp(p.arm, t.arm, 12, dt);
      p.ax = damp(p.ax, t.ax, 10, dt);
      p.ay = damp(p.ay, t.ay, 10, dt);
      p.face = damp(p.face, t.face, 7, dt);
      p.look = damp(p.look, t.look, 9, dt);
    }
  }
  /** in a window of w by h, whose upper part is the screen. `l` 0..1 is the light that comes back from it */
  paint(g: G, x: number, y: number, w: number, h: number, l: number) {
    const u = Math.min(w / 600, h / 330);
    this.rows.forEach((n, row) => {
      const s = u * [0.7, 0.9, 1.16][row],
        Y = y + h * [0.75, 0.835, 0.94][row],
        col = ['#16100f', '#100b0b', '#0a0606'][row],
        R = 17 * s,
        rim = `rgba(214,220,255,${0.42 * l * [1, 0.7, 0.45][row]})`;
      if (this.full)
        for (const p of this.heads)
          if (p.row === row) this.head(g, p, x + p.x * w + p.dx * R * 1.6, Y - p.dy * R * 1.5, R * (p.kid ? 0.8 : 1), col, rim, l);
      if (row === 1 && this.full && this.boots > 0.02) {
        /* two feet on the seat in front */
        for (const d of [0, 1]) {
          const bx = x + w * 0.285 + d * R * 1.5,
            by = Y + R * 0.75 + (1 - this.boots) * R * 3;
          g.fillStyle = '#0d0808';
          g.beginPath();
          g.ellipse(bx, by, R * 0.52, R * 0.95, d ? 0.16 : -0.12, 0, TAU);
          g.fill();
          g.strokeStyle = rim;
          g.lineWidth = 1.4 * u;
          g.stroke();
        }
      }
      /* the backs of their seats */
      for (let k = 0; k < n; k++) {
        const X = x + ((k + 0.5) / n) * w + (row % 2 ? 0.012 : -0.012) * w,
          W = (w / n) * 0.4;
        g.fillStyle = ['#2a1113', '#200c0e', '#150708'][row];
        g.beginPath();
        g.roundRect(X - W, Y + R * 0.95, W * 2, h, W * 0.36);
        g.fill();
        g.strokeStyle = `rgba(255,190,180,${0.16 * l})`;
        g.lineWidth = 1.2 * u;
        g.stroke();
        if (!this.full) {
          /* from up here one sees the cushion behind its back. When it stands up, only the edge */
          const i = [0, 9, 17][row] + k,
            q = this.up[i],
            top = Y + R * 0.95,
            D = R * lerp(0.95, 0.14, q),
            c = g.createLinearGradient(0, top - D, 0, top + 4);
          c.addColorStop(0, `rgb(${96 + 110 * l},${28 + 34 * l},${30 + 34 * l})`);
          c.addColorStop(1, `rgb(${44 + 40 * l},${12 + 10 * l},${14 + 12 * l})`);
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(X - W * 0.9, top + 3);
          g.quadraticCurveTo(X - W * 0.86, top - D, X - W * 0.6, top - D);
          g.lineTo(X + W * 0.6, top - D);
          g.quadraticCurveTo(X + W * 0.86, top - D, X + W * 0.9, top + 3);
          g.fill();
          g.strokeStyle = `rgba(255,206,196,${0.34 * l})`;
          g.stroke();
          /* dust, thirty years of it */
          const p = q * (1 - q) * 4;
          if (p > 0.05) {
            g.fillStyle = `rgba(232,222,206,${0.3 * p * l})`;
            for (const d of [-0.5, 0.1, 0.6]) {
              g.beginPath();
              g.arc(X + d * W, top - R * (0.9 + 0.8 * q), R * (0.3 + 0.35 * q), 0, TAU);
              g.fill();
            }
          }
        }
      }
    });
  }
  private head(g: G, p: Head, x: number, y: number, R: number, col: string, rim: string, l: number) {
    if (p.dy < -1.6) return;
    g.save();
    g.translate(x, y);
    const boy = p.who === 'boy',
      lit = (r: number, a: number, b: number) => `rgb(${r * (0.22 + 0.7 * l)},${a * (0.22 + 0.7 * l)},${b * (0.24 + 0.7 * l)})`;
    if (boy) col = lit(226, 218, 200);
    /* shoulders */
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(-R * 1.75, R * 4.4);
    g.quadraticCurveTo(-R * 1.8, R * 1.35, -R * 0.55, R * 1.02);
    g.lineTo(R * 0.55, R * 1.02);
    g.quadraticCurveTo(R * 1.8, R * 1.35, R * 1.75, R * 4.4);
    g.fill();
    g.strokeStyle = rim;
    g.lineWidth = Math.max(1, R * 0.09);
    g.beginPath();
    g.moveTo(-R * 1.6, R * 2);
    g.quadraticCurveTo(-R * 1.35, R * 1.2, -R * 0.5, R * 1.04);
    g.moveTo(R * 1.6, R * 2);
    g.quadraticCurveTo(R * 1.35, R * 1.2, R * 0.5, R * 1.04);
    g.stroke();
    if (boy) {
      /* his number */
      g.fillStyle = lit(31, 92, 70);
      g.font = `800 ${R * 1.25}px ${OV}`;
      g.textAlign = 'center';
      g.fillText('14', 0, R * 2.75);
    }
    if (p.arm > 0.04) {
      const hx = p.ax * R * 1.1,
        hy = lerp(R * 2.2, p.ay * R, p.arm);
      if (boy) col = lit(31, 92, 70);
      g.strokeStyle = col;
      g.lineCap = 'round';
      g.lineWidth = R * 0.56;
      g.beginPath();
      g.moveTo(R * 1.25, R * 1.75);
      g.quadraticCurveTo(R * 1.75, lerp(R * 1.8, hy + R * 0.7, 0.6), hx + R * 0.2, hy);
      g.stroke();
      if (boy) g.fillStyle = lit(236, 189, 156);
      g.beginPath();
      g.arc(hx + R * 0.15, hy, R * 0.34, 0, TAU);
      g.fill();
      g.strokeStyle = rim;
      g.lineWidth = Math.max(1, R * 0.07);
      g.stroke();
      if (p.holds) {
        g.fillStyle = p.holds === 'saucer' ? `rgb(${120 + 110 * l},${120 + 106 * l},${126 + 100 * l})` : p.holds === 'glove' ? '#a83a3a' : '#c8402a';
        g.beginPath();
        if (p.holds === 'saucer') g.ellipse(hx + R * 0.15, hy - R * 0.4, R * 0.85, R * 0.24, -0.1, 0, TAU);
        else if (p.holds === 'glove') g.ellipse(hx + R * 0.2, hy - R * 0.5, R * 0.3, R * 0.62, 0.3, 0, TAU);
        else g.arc(hx + R * 0.15, hy - R * 0.42, R * 0.42, 0, TAU);
        g.fill();
      }
    }
    g.translate(0, R * 1.05);
    g.rotate(p.tilt);
    g.translate(0, -R * 1.05);
    if (boy) return this.boy(g, R, l);
    g.fillStyle = col;
    g.fillRect(-R * 0.34, R * 0.5, R * 0.68, R * 0.8);
    /* the head, and what grows on it */
    g.beginPath();
    g.ellipse(0, 0, R * 0.86, R, 0, 0, TAU);
    g.fill();
    if (Math.abs(p.look) > 0.1) {
      g.beginPath();
      g.moveTo(p.look * R * 0.7, -R * 0.2);
      g.lineTo(p.look * R * 1.16, R * 0.16);
      g.lineTo(p.look * R * 0.7, R * 0.4);
      g.fill();
    }
    for (const d of [-1, 1]) {
      g.beginPath();
      g.ellipse(d * R * 0.86, R * 0.1, R * 0.14, R * 0.24, 0, 0, TAU);
      g.fill();
    }
    g.beginPath();
    if (p.hair === 'bun') g.arc(0, -R * 1.05, R * 0.42, 0, TAU);
    else if (p.hair === 'curls')
      for (let i = 0; i < 7; i++)
        (g.moveTo(0, 0), g.arc(Math.cos(i * 0.52 + 3.14) * R * 0.82, Math.sin(i * 0.52 + 3.14) * R * 0.86, R * 0.34, 0, TAU));
    else if (p.hair === 'mop')
      for (let i = 0; i < 6; i++)
        (g.moveTo(-R + i * R * 0.4, -R * 0.4),
          g.lineTo(-R * 0.86 + i * R * 0.36, -R * (1.22 + 0.16 * ((i * 5) % 3))),
          g.lineTo(-R * 0.5 + i * R * 0.36, -R * 0.4));
    else if (p.hair === 'braid') (g.roundRect(-R * 0.17, R * 0.3, R * 0.34, R * 1.5, R * 0.15), g.arc(0, -R * 0.1, R * 0.98, 3.3, 6.1));
    g.fill();
    g.strokeStyle = rim;
    g.lineWidth = Math.max(1, R * 0.1);
    g.beginPath();
    g.arc(0, R * 0.02, R * 0.9, -2.75, -0.4);
    g.stroke();
    if (p.hair === 'bald' && p.hat > 0.5) {
      g.fillStyle = `rgba(236,238,255,${0.55 * l})`;
      g.beginPath();
      g.ellipse(-R * 0.2, -R * 0.62, R * 0.36, R * 0.16, -0.4, 0, TAU);
      g.fill();
    }
    if (p.face > 0.05) {
      /* a face, in the light of the beam */
      const f = clamp(p.face);
      g.globalAlpha = f;
      g.fillStyle = `rgb(${54 + 160 * l},${42 + 132 * l},${40 + 118 * l})`;
      g.beginPath();
      g.ellipse(0, R * 0.12, R * 0.68, R * 0.8, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#0a0708';
      for (const d of [-1, 1]) (g.beginPath(), g.arc(d * R * 0.27, 0, Math.max(1, R * 0.085), 0, TAU), g.fill());
      g.fillRect(-R * 0.18, R * 0.46, R * 0.36, Math.max(1, R * 0.06));
      g.globalAlpha = 1;
    }
    if (p.hatK) this.hat(g, p, R, rim, l);
    g.restore();
  }
  /** somebody we know. The only face down there that is glad of the light */
  private boy(g: G, R: number, l: number) {
    const lit = (r: number, a: number, b: number) => `rgb(${r * (0.3 + 0.7 * l)},${a * (0.3 + 0.7 * l)},${b * (0.32 + 0.68 * l)})`;
    g.fillStyle = lit(214, 166, 134);
    g.fillRect(-R * 0.3, R * 0.5, R * 0.6, R * 0.6);
    for (const d of [-1, 1]) {
      g.beginPath();
      g.ellipse(d * R * 0.9, R * 0.12, R * 0.17, R * 0.25, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = lit(240, 194, 160);
    g.beginPath();
    g.ellipse(0, R * 0.04, R * 0.88, R * 0.98, 0, 0, TAU);
    g.fill();
    /* hair, cap with a bobble */
    g.fillStyle = lit(138, 92, 48);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const X = -R * 0.84 + i * R * 0.28;
      g.moveTo(X - R * 0.2, -R * 0.5);
      g.lineTo(X, -R * (0.12 + 0.1 * (i % 2)));
      g.lineTo(X + R * 0.2, -R * 0.5);
    }
    g.fill();
    g.fillStyle = lit(31, 100, 76);
    g.beginPath();
    g.arc(0, -R * 0.42, R * 0.96, Math.PI, 0);
    g.fill();
    g.beginPath();
    g.arc(0, -R * 1.45, R * 0.24, 0, TAU);
    g.fill();
    g.fillStyle = lit(232, 224, 204);
    g.beginPath();
    g.roundRect(-R, -R * 0.62, R * 2, R * 0.32, R * 0.12);
    g.fill();
    g.fillStyle = '#1c1210';
    for (const d of [-1, 1]) (g.beginPath(), g.ellipse(d * R * 0.32, 0, R * 0.1, R * 0.14, 0, 0, TAU), g.fill());
    /* freckles, and a grin with a gap in it */
    g.fillStyle = 'rgba(150,84,50,.7)';
    for (const [X, Y] of [
      [-0.46, 0.26],
      [-0.32, 0.33],
      [0.34, 0.32],
      [0.48, 0.25],
    ])
      g.fillRect(X * R, Y * R, Math.max(1, R * 0.07), Math.max(1, R * 0.07));
    g.fillStyle = '#4a1814';
    g.beginPath();
    g.moveTo(-R * 0.42, R * 0.42);
    g.quadraticCurveTo(0, R * 0.52, R * 0.42, R * 0.42);
    g.quadraticCurveTo(R * 0.3, R * 0.82, 0, R * 0.82);
    g.quadraticCurveTo(-R * 0.3, R * 0.82, -R * 0.42, R * 0.42);
    g.fill();
    g.fillStyle = lit(250, 246, 236);
    g.fillRect(-R * 0.3, R * 0.46, R * 0.22, R * 0.12);
    g.fillRect(R * 0.06, R * 0.47, R * 0.22, R * 0.12);
    g.restore();
  }
  private hat(g: G, p: Head, R: number, rim: string, l: number) {
    /* on the head, in the hand, in the lap */
    const k = p.hat,
      up = k < 0 ? -k : 0,
      off = Math.max(0, k);
    g.save();
    g.translate(R * (0.9 * Math.sin(off * Math.PI) + 0.35 * up), -R * 0.62 - R * 0.75 * up - R * 0.9 * Math.sin(off * Math.PI) + off * R * 3.6);
    g.rotate(0.5 * Math.sin(off * Math.PI) + 0.22 * up);
    const c = p.hatK === 'pheasant' ? '#1c1210' : '#120d0c';
    g.fillStyle = c;
    g.strokeStyle = rim;
    g.lineWidth = Math.max(1, R * 0.09);
    g.beginPath();
    if (p.hatK === 'cap') {
      g.ellipse(0, -R * 0.1, R * 1.02, R * 0.5, -0.06, 0, TAU);
    } else if (p.hatK === 'scarf') {
      g.arc(0, R * 0.55, R * 1.12, Math.PI * 1.02, -0.06);
      g.lineTo(R * 0.5, R * 1.6);
      g.lineTo(-R * 0.5, R * 1.6);
      g.closePath();
    } else if (p.hatK === 'cloche') {
      g.arc(0, R * 0.2, R * 1.06, Math.PI * 0.98, 0.06);
      g.ellipse(0, R * 0.22, R * 1.3, R * 0.2, 0, 0, Math.PI);
    } else {
      const t = p.hatK === 'bowler' ? 0.86 : 0.74;
      g.moveTo(-R * 0.86, 0);
      g.quadraticCurveTo(-R * 0.84, -R * t, -R * 0.4, -R * t);
      if (p.hatK === 'felt') g.quadraticCurveTo(0, -R * 0.52, R * 0.4, -R * t);
      else g.lineTo(R * 0.4, -R * t);
      g.quadraticCurveTo(R * 0.84, -R * t, R * 0.86, 0);
      g.ellipse(0, 0, R * (p.hatK === 'pheasant' ? 1.7 : 1.42), R * 0.26, 0, 0, Math.PI * 2);
    }
    g.fill();
    g.stroke();
    if (p.hatK === 'pheasant') {
      /* it looks round when it is lifted */
      const a = off > 0.02 && off < 0.98 ? 1 : 0;
      g.fillStyle = `rgb(${60 + 110 * l},${32 + 60 * l},${20 + 36 * l})`;
      g.beginPath();
      g.moveTo(-R * 0.7, -R * 0.7);
      g.quadraticCurveTo(0, -R * 1.5, R * 0.8, -R * 0.9);
      g.lineTo(R * 2.5, -R * 1.9);
      g.lineTo(R * 0.9, -R * 0.5);
      g.quadraticCurveTo(0, -R * 0.3, -R * 0.7, -R * 0.7);
      g.fill();
      g.fillStyle = `rgb(${30 + 40 * l},${60 + 80 * l},${46 + 60 * l})`;
      g.beginPath();
      g.arc(-R * (0.85 + 0.1 * a), -R * (0.95 + 0.4 * a), R * 0.34, 0, TAU);
      g.fill();
      ink(
        g,
        [
          [-R * (1.1 + 0.1 * a), -R * (0.95 + 0.4 * a)],
          [-R * (1.5 + 0.1 * a), -R * (0.88 + 0.4 * a)],
        ],
        { w: R * 0.16, col: '#d8a040' },
      );
    }
    g.restore();
  }
}

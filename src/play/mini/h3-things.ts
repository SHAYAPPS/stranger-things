// Twelve things that somebody had in their hand last: real objects at their true size, each with one part that moves and one place
// where it says whose it was. The ledger plays with them; anything else may show them: `THINGS.rule.build()` gives a Model.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat, patch } from '../../gfx/materials';
import { A } from '../../core/audio';
import { canvas, clamp, lerp, rng, smooth, PI, TAU, V } from '../../core/util';
import { CAP, OV, PM, mid, paper, snd, type G } from './h3-bench';
import { ink, write, shape } from './h3-hand';

export interface Model {
  /** true size in metres, its middle at 0, 0, 0 */
  g: THREE.Group;
  /** radius of a ball round it; changes when something is folded out */
  r: number;
  /** how it lies on a table: turned like this, with its middle this high */
  lie: THREE.Euler;
  y: number;
  /** how one holds it first, seen from the lens (the place that tells something looks away) */
  hold: THREE.Euler;
  /** 1 light, 3 heavy */
  heft: number;
  /** its moving part. Says what happened */
  act(): string;
  tick(dt: number): void;
  /** folded up again, without a word: it goes back to the table */
  rest?(): void;
  /** its own up is this far up (1) or down (-1) in the hand. true: something fell out, once */
  tip?(up: number): boolean;
  dispose(): void;
}
export interface Thing {
  id: string;
  /** what one calls it before turning it over */
  name: string;
  year: number;
  /** whose it was, for the people in the scene */
  who: string;
  /** what goes on the tag */
  tag: string;
  /** what stands there, word for word */
  says: string;
  /** the place that says it: which way it looks, and which way is up there */
  n: [number, number, number];
  up: [number, number, number];
  build(): Model;
}

/** a workshop for one object: what is made here is thrown away with it */
class Kit {
  g = new THREE.Group();
  private junk: { dispose(): void }[] = [];
  tex(w: number, h: number, f: (g: G, w: number, h: number) => void) {
    const [c, g] = canvas(w, h);
    f(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    this.junk.push(t);
    return t;
  }
  face(map: THREE.Texture | null, o: { rough?: number; metal?: number; side?: THREE.Side; cut?: boolean; color?: string } = {}) {
    const m = new THREE.MeshStandardMaterial({
      map,
      color: o.color ?? '#ffffff',
      roughness: o.rough ?? 0.8,
      metalness: o.metal ?? 0,
      side: o.side ?? THREE.FrontSide,
      transparent: !!o.cut,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    patch(m, {});
    this.junk.push(m);
    return m;
  }
  /** a picture on something: w by h metres, looking along n with `up` up */
  pic(p: THREE.Object3D, m: THREE.Material, at: number[], w: number, h: number, n: number[], up: number[] = [0, 1, 0]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m),
      z = V(n[0], n[1], n[2]).normalize(),
      x = V()
        .crossVectors(V(up[0], up[1], up[2]), z)
        .normalize(),
      y = V().crossVectors(z, x);
    q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    q.position.set(at[0], at[1], at[2]);
    q.receiveShadow = true;
    p.add(q);
    return q;
  }
  part(p: THREE.Object3D, f: (b: Builder) => void) {
    const b = mid();
    f(b);
    b.build(p);
  }
  group(p: THREE.Object3D, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }
  make(o: Partial<Model> & { r: number }): Model {
    const g = this.g,
      junk = this.junk;
    g.traverse((m: any) => {
      if (m.isMesh) m.castShadow = m.receiveShadow = true;
    });
    return {
      lie: new THREE.Euler(),
      y: 0.01,
      hold: new THREE.Euler(0.5, -0.4, 0),
      heft: 1,
      act: () => '',
      tick: () => {},
      ...o,
      g,
      dispose() {
        g.traverse((m: any) => m.geometry?.dispose());
        junk.forEach((j) => j.dispose());
      },
    };
  }
}
// materials that every object may use
const brass = () => mat(null, { rough: 0.36, metal: 0.85, key: 'h3brass' }),
  steel = () => mat(null, { rough: 0.42, metal: 0.85, key: 'h3steel' }),
  wood = () => mat('wood', { rough: 0.55 }),
  dull = () => mat(null, { rough: 0.72, key: 'h3dull' }),
  hide = () => mat(null, { rough: 0.56, key: 'h3hide', side: THREE.DoubleSide });

// ---------------------------------------------------------------- noises these things make
const click = (f = 1800, v = 0.3) =>
  snd({ v: 1.7 }, (d, t) => {
    A.nz(d, t, 0.014, v, { f, q: 2.2 });
    A.osc(d, t, f * 0.32, 0.03, v * 0.5, { to: f * 0.2, w: 'triangle' });
    A.nz(d, t + 0.035, 0.01, v * 0.4, { f: f * 1.4, q: 3 });
  });
const ting = (f: number, dur: number, v: number, parts = [1, 2.7, 5.2, 8.4]) =>
  snd({ rev: 0.25 }, (d, t) => {
    parts.forEach((k, i) => A.osc(d, t, f * k, dur / (1 + i * 0.7), v / (1 + i * 1.3)));
    A.nz(d, t, 0.008, v, { f: 5000, q: 0.8 });
  });
const thud = (v = 0.3, f = 90) =>
  snd({}, (d, t) => {
    A.osc(d, t, f, 0.12, v, { to: f * 0.55 });
    A.nz(d, t, 0.06, v * 0.8, { k: 'brown', ty: 'lowpass', f: 700 });
  });

// ---------------------------------------------------------------- drawing on them
const stamp = (
  g: G,
  t: string,
  x: number,
  y: number,
  s: number,
  o: { f?: string; c?: string; hi?: string; rot?: number; al?: CanvasTextAlign } = {},
) => {
  g.save();
  g.translate(x, y);
  g.rotate(o.rot ?? 0);
  g.font = o.f ?? `${s}px ${OV}`;
  g.textAlign = o.al ?? 'center';
  g.textBaseline = 'middle';
  if (o.hi) {
    g.fillStyle = o.hi;
    g.fillText(t, 1.6, 1.8);
  }
  g.fillStyle = o.c ?? '#1c1712';
  g.fillText(t, 0, 0);
  g.restore();
};
/** written by hand, and never wider than there is room */
const scrawl = (
  g: G,
  t: string,
  x: number,
  y: number,
  room: number,
  w: Parameters<typeof write>[1] & { size: number },
  how: Parameters<typeof ink>[4],
  mid = false,
) => {
  let q = write(t, w);
  if (q.w > room) q = write(t, { ...w, size: (w.size * room) / q.w });
  ink(g, q.strokes, mid ? x + (room - q.w) / 2 : x, y, how);
};

function rule(): Model {
  const k = new Kit(),
    N = 5,
    L = 0.128,
    W = 0.0165,
    H = 0.0036,
    step = H + 0.0003,
    t = k.tex(768, 1000, (g, w) => {
      const r = rng(5);
      for (let i = 0; i < 10; i++) {
        const y = i * 100;
        g.fillStyle = i === 1 ? '#c9a14a' : '#e0be63';
        g.fillRect(0, y, w, 100);
        for (let j = 0; j < 60; j++) {
          g.fillStyle = `rgba(${r() < 0.5 ? '90,54,14' : '255,240,180'},${r.r(0.03, 0.12)})`;
          g.fillRect(r() * w, y + r() * 100, r.r(20, 160), r.r(1, 3));
        }
        if (i === 1) continue;
        g.fillStyle = '#1e1912';
        for (let q = 0; q <= 80; q++) {
          const x = 10 + (q * (w - 20)) / 80;
          g.fillRect(x, y, 2.4, q % 16 === 0 ? 62 : q % 8 === 0 ? 42 : q % 4 === 0 ? 30 : 18);
        }
        for (let q = 0; q < 5; q++)
          stamp(g, String(((i >> 1) * 5 + q + 1) * (i % 2 ? 1 : 1)), 10 + ((q * 16 + 13) * (w - 20)) / 80, y + 74, 40, { f: `700 40px ${OV}` });
      }
      /* the back of the first leaf: burnt in with a hot wire, by somebody whose tools had walked off before */
      scrawl(g, 'W. TUNSTALL', 46, 170, 330, { size: 46, seed: 4, wild: 0.5, slant: 0, gap: 3 }, { w: 7, col: '#3a1e0a', tool: 'pen' });
      stamp(g, 'STATE SURVEY', 580, 152, 38, { f: `800 38px ${OV}`, c: 'rgba(58,30,10,.8)' });
    }),
    m = k.face(t, { rough: 0.5 }),
    leaf: THREE.Group[] = [];
  let p: THREE.Object3D = k.group(k.g, -L / 2 + 0.006, -step * 2, 0);
  for (let i = 0; i < N; i++) {
    const g = i ? k.group(p, L - 0.012, step, 0) : (p as THREE.Group),
      on = new THREE.Group();
    g.add(on);
    k.part(on, (b) => {
      b.use(dull(), '#d2ae54').box(L / 2 - 0.006, 0, 0, L, H, W, { r: 0.001 });
      b.use(brass(), '#c9a254');
      for (const x of i === N - 1 ? [0] : i ? [0, L - 0.012] : [L - 0.012]) b.cyl(x, -H / 2 - 0.0004, 0, 0.0052, 0.0052, H + 0.0008, 14);
      if (!i) b.box(-0.0045, 0, 0, 0.004, H + 0.0006, W + 0.0004);
    });
    for (const s of [0, 1]) {
      const q = k.pic(on, m, [L / 2 - 0.006, (s ? -1 : 1) * (H / 2 + 0.00015), 0], L - 0.004, W - 0.001, [0, s ? -1 : 1, 0], [0, 0, -1]),
        uv = q.geometry.attributes.uv as THREE.BufferAttribute,
        row = i * 2 + s;
      for (let j = 0; j < 4; j++) uv.setY(j, 1 - (row + 1 - uv.getY(j)) / 10);
    }
    leaf.push(g);
    p = g;
  }
  let open = 0,
    all = false;
  const now = leaf.map(() => 0);
  const M = k.make({
    r: 0.07,
    y: step * 2.5,
    lie: new THREE.Euler(0, 0.3, 0),
    hold: new THREE.Euler(0.75, -0.5, 0.15),
    rest() {
      open = 0;
    },
    act() {
      if (open < N - 1) open++;
      else {
        open = 0;
        all = true;
      }
      click(1500 + open * 130, 0.4);
      return open ? 'open' : 'shut';
    },
    tick(dt) {
      let far = 0;
      for (let i = 1; i < N; i++) {
        const to = i <= open ? 1 : 0,
          was = now[i];
        now[i] = clamp(now[i] + Math.sign(to - now[i]) * dt * 5.5);
        if (all && was > 0 && now[i] === 0) click(2100 - i * 160, 0.25);
        leaf[i].rotation.y = (i % 2 ? 1 : -1) * (PI - now[i] * now[i] * (3 - 2 * now[i]) * (PI - 0.95 - 0.12 * i));
        far += now[i];
      }
      if (!far) all = false;
      M.r = 0.07 + 0.017 * far;
      k.g.children[0].position.x = -L / 2 + 0.006 - 0.016 * far;
      k.g.children[0].position.z = 0.012 * far;
    },
  });
  M.tick(0);
  return M;
}

function snare(): Model {
  const k = new Kit(),
    lockZ = 0.05,
    m = steel(),
    ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#9b958a', roughness: 0.42, metalness: 0.8 }));
  /* a twisted wire: two strands round one another */
  const loop = (r: number) => {
    const a: number[] = [],
      n = 72,
      P = (i: number) => {
        const q = (i / n) * TAU + PI / 2,
          w = i * 1.9;
        return V(
          Math.cos(q) * r * 0.94 + 0.0007 * Math.cos(w) * Math.cos(q),
          0.0007 * Math.sin(w) + 0.003 * Math.sin(q * 2 + 1) * (r / 0.06),
          lockZ - r + Math.sin(q) * r + 0.0007 * Math.cos(w) * Math.sin(q),
        );
      };
    void a;
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        Array.from({ length: n }, (_, i) => P(i)),
        true,
      ),
      n,
      0.00125,
      6,
      true,
    );
  };
  k.g.add(ring);
  k.part(k.g, (b) => {
    b.use(m, '#8f887c');
    b.box(0, 0, lockZ, 0.011, 0.004, 0.006, { r: 0.0008 });
    b.box(0.004, 0.003, lockZ + 0.002, 0.0022, 0.008, 0.007, { r: 0.0006 });
    b.tube(
      [
        [0, 0, lockZ],
        [0.004, 0.001, lockZ + 0.018],
        [-0.004, 0, lockZ + 0.034],
        [0, 0, lockZ + 0.046],
      ],
      0.0013,
      6,
    );
    b.tube(
      Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.005, 0, lockZ + 0.05 + Math.cos((i / 12) * TAU) * 0.005]),
      0.0011,
      5,
      false,
    );
    b.use(wood(), '#7a5a38');
    b.push()
      .t(0, 0.001, lockZ + 0.062)
      .rz(0.2);
    b.tube(
      [
        [-0.045, 0, 0.004],
        [-0.015, 0.001, 0],
        [0.02, -0.001, 0.001],
        [0.046, 0, -0.003],
      ],
      (t) => 0.0058 - 0.0012 * Math.abs(t - 0.4),
      8,
    );
    b.pop();
  });
  /* the law says that whoever sets one puts his name on it */
  const tag = k.group(k.g, 0.012, 0.003, lockZ + 0.024),
    t = k.tex(512, 512, (g) => {
      const r = rng(9);
      g.fillStyle = '#b08a42';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${r() < 0.6 ? '60,40,12' : '240,214,140'},${r.r(0.05, 0.2)})`;
        g.fillRect(r() * 512, r() * 512, r.r(2, 60), r.r(1, 3));
      }
      const S = (s: string, x: number, y: number, z: number) => {
        for (const [i, c] of [...s].entries())
          stamp(g, c, x + (i - (s.length - 1) / 2) * z * 0.74, y + r.r(-3, 3), z, {
            f: `800 ${z}px ${OV}`,
            c: '#2c1c08',
            hi: 'rgba(255,232,170,.6)',
            rot: r.r(-0.06, 0.06),
          });
      };
      S('NO 7', 256, 128, 92);
      S('J.BEAUDRY', 256, 342, 66);
      S('MARROW MICH', 256, 430, 50);
    }),
    tm = k.face(t, { rough: 0.4, metal: 0.65 });
  tag.rotation.set(0.05, 0.5, 0.1);
  k.part(tag, (b) => {
    b.use(brass(), '#a8823c').box(0.021, 0, 0, 0.04, 0.0014, 0.02, { r: 0.0006 });
    b.use(m, '#8f887c').tube(
      Array.from({ length: 11 }, (_, i) => [-0.002 + Math.cos((i / 10) * TAU) * 0.004, Math.sin((i / 10) * TAU) * 0.004, 0]),
      0.0006,
      4,
      false,
    );
  });
  for (const s of [0, 1]) {
    const q = k.pic(tag, tm, [0.021, s ? -0.0009 : 0.0009, 0], 0.038, 0.0186, [0, s ? -1 : 1, 0], [0, 0, -1]),
      uv = q.geometry.attributes.uv as THREE.BufferAttribute;
    for (let j = 0; j < 4; j++) uv.setY(j, (s ? 0 : 0.5) + uv.getY(j) * 0.5);
  }
  let R = 0.066,
    to = 0.066,
    has = 0;
  return k.make({
    r: 0.088,
    y: 0.006,
    lie: new THREE.Euler(0, -0.5, 0),
    hold: new THREE.Euler(1.05, 0.25, -0.2),
    rest() {
      to = 0.066;
    },
    act() {
      to = to > 0.04 ? 0.016 : 0.066;
      if (to < 0.04)
        snd({}, (d, t) => {
          A.nz(d, t, 0.09, 0.4, { f: 1400, to: 6200, q: 1.6, a: 0.05 });
          A.osc(d, t + 0.085, 2300, 0.1, 0.3, { to: 1900, w: 'triangle' });
          A.nz(d, t + 0.085, 0.02, 0.5, { f: 3200, q: 1 });
        });
      else snd({}, (d, t) => A.nz(d, t, 0.4, 0.2, { f: 3800, to: 1500, q: 2, a: 0.1 }));
      return to < 0.04 ? 'snap' : 'open';
    },
    tick(dt) {
      R += clamp(to - R, -dt * 0.62, dt * 0.13);
      if (Math.abs(R - has) > 0.0004) {
        has = R;
        ring.geometry.dispose();
        ring.geometry = loop(R);
        ring.castShadow = true;
      }
    },
  });
}

function roadMap(): Model {
  const k = new Kit(),
    N = 4,
    w = 0.098,
    h = 0.2,
    land = '#e9dcb4',
    inside = k.tex(1600, 816, (g, W, H) => {
      const r = rng(63);
      g.drawImage(paper(land, 512, 256, { seed: 3, old: 0.5 }), 0, 0, W, H);
      /* the lakes, as somebody remembers them, and far on the right the thing she wanted */
      g.fillStyle = '#9fc0c4';
      const blob = (p: number[]) => {
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) {
          const n = p.length,
            x = (p[i] + p[(i + 2) % n]) / 2,
            y = (p[i + 1] + p[(i + 3) % n]) / 2;
          if (i) g.quadraticCurveTo(p[i], p[i + 1], x, y);
          else g.moveTo(x, y);
        }
        g.closePath();
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = '#5d8a94';
        g.stroke();
      };
      blob([60, 60, 190, 20, 380, 70, 520, 40, 560, 110, 430, 150, 300, 130, 170, 170, 80, 140]);
      blob([150, 210, 240, 190, 290, 300, 270, 470, 210, 580, 150, 520, 130, 360]);
      blob([430, 190, 540, 170, 640, 260, 600, 400, 500, 420, 450, 300]);
      blob([560, 500, 700, 440, 860, 420, 840, 480, 700, 540, 590, 560]);
      blob([1330, 0, 1290, 120, 1350, 230, 1270, 330, 1330, 470, 1250, 600, 1300, 720, 1280, 900, 1700, 900, 1700, -80, 1360, -60]);
      g.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        let x = r() * 1240,
          y = r() * H,
          a = r() * TAU;
        g.strokeStyle = r() < 0.25 ? 'rgba(176,52,31,.75)' : 'rgba(70,56,40,.38)';
        g.lineWidth = r() < 0.25 ? 4 : 2;
        g.beginPath();
        g.moveTo(x, y);
        for (let j = 0; j < 9; j++) {
          a += r.r(-0.5, 0.5);
          x += Math.cos(a) * 46;
          y += Math.sin(a) * 46;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = '#3a2f22';
      for (let i = 0; i < 74; i++) {
        const x = r() * 1220,
          y = r() * H;
        g.beginPath();
        g.arc(x, y, r.r(3, 6), 0, TAU);
        g.fill();
        g.fillRect(x + 9, y - 2, r.r(24, 60), 5);
      }
      /* her way, in pencil: north, because somebody had said there was a big water up there */
      const way = [
        [770, 640],
        [690, 610],
        [560, 600],
        [470, 520],
        [400, 470],
        [380, 330],
        [390, 240],
        [402, 168],
      ];
      ink(g, [way.flat()], 0, 0, { tool: 'pencil', w: 7, col: '#3b3a42' });
      ink(g, shape('9,2 10,6 7,9.6 3,9.6 0,6 1,2 4.5,0 9,2.4', 74), 366, 196, { tool: 'pencil', w: 6, col: '#3b3a42' });
      ink(g, write('is this it?', { size: 46, seed: 12 }).strokes, 452, 176, { tool: 'pencil', w: 6, col: '#3b3a42' });
      ink(g, shape('0,0 2,-0.4 4,0 6,-0.5 8,0 10,-0.3|0,-1.4 3,-1.8 6,-1.4 10,-1.9', 210), 1330, 392, { tool: 'pencil', w: 6, col: '#3b3a42' });
      g.strokeStyle = 'rgba(96,58,24,.35)';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(960, 250, 78, 0.4, 5.4);
      g.stroke();
      for (let i = 1; i < 4; i++) {
        g.fillStyle = 'rgba(80,54,24,.24)';
        g.fillRect((W * i) / 4 - 2, 0, 5, H);
      }
      g.fillRect(0, H / 2 - 2, W, 3);
    }),
    outer = k.tex(1600, 816, (g, W, H) => {
      const q = W / 4;
      g.drawImage(paper('#e6d7ae', 512, 256, { seed: 5, old: 0.8 }), 0, 0, W, H);
      /* the cover */
      g.fillStyle = '#a63a22';
      g.fillRect(0, 0, q, H);
      g.fillStyle = '#efe2c4';
      g.fillRect(26, 26, q - 52, H - 52);
      g.fillStyle = '#1f6f6a';
      g.fillRect(40, 300, q - 80, 300);
      g.fillStyle = '#f0b850';
      g.beginPath();
      g.arc(q / 2, 420, 66, 0, TAU);
      g.fill();
      g.fillStyle = '#3a3226';
      g.beginPath();
      g.moveTo(q / 2 - 8, 440);
      g.lineTo(q / 2 + 8, 440);
      g.lineTo(q - 70, 600);
      g.lineTo(70, 600);
      g.fill();
      stamp(g, 'ROAD MAP', q / 2, 116, 50, { f: `50px ${CAP}`, c: '#a63a22' });
      stamp(g, 'The Lakes and East', q / 2, 200, 33, { f: `700 33px ${OV}` });
      stamp(g, '1963', q / 2, 256, 40, { f: `800 40px ${OV}` });
      stamp(g, 'Fold it the way it was', q / 2, 660, 27, { f: `600 27px ${OV}`, c: '#6a5638' });
      stamp(g, '15 cents', q / 2, 726, 34, { f: `700 34px ${OV}` });
      /* the back: everybody who stopped for her. Everybody but herself */
      const list = ['Thank:', 'egg man (Toledo)', 'Mrs. Burke + dog', '2 nuns', 'the milk truck', 'Ed, who sang', 'lady w/ twins'];
      list.forEach((s, i) =>
        scrawl(
          g,
          s,
          W - q + 30,
          118 + i * 98 - (i ? 12 : 0),
          q - 58,
          { size: i ? 43 : 58, seed: 20 + i, slant: 0.1, wild: 0.6 },
          { tool: 'pencil', w: 6.5, col: '#33323a' },
        ),
      );
      g.fillStyle = 'rgba(80,54,24,.2)';
      for (let i = 1; i < 4; i++) g.fillRect(q * i - 3, 0, 6, H);
    }),
    mi = k.face(inside, { rough: 0.9 }),
    mo = k.face(outer, { rough: 0.9 }),
    leaf: THREE.Group[] = [];
  let p: THREE.Object3D = k.group(k.g, -w / 2, 0, 0);
  for (let i = 0; i < N; i++) {
    const g = i ? k.group(p, w, 0, 0) : (p as THREE.Group);
    for (const s of [0, 1]) {
      const q = k.pic(g, s ? mo : mi, [w / 2, s ? -0.0003 : 0.0003, 0], w, h, [0, s ? -1 : 1, 0], [0, 0, -1]),
        uv = q.geometry.attributes.uv as THREE.BufferAttribute;
      /* the outside is seen from the other side, so its strips run the other way */
      for (let j = 0; j < 4; j++) uv.setX(j, ((s ? [0, 1, 2, 3][i] : i) + (s ? uv.getX(j) : uv.getX(j))) / N);
    }
    leaf.push(g);
    p = g;
  }
  let open = 0,
    to = 0,
    slid = false;
  const M = k.make({
    r: 0.112,
    y: 0.004,
    lie: new THREE.Euler(PI, 0.24, 0),
    hold: new THREE.Euler(-PI / 2 + 0.25, 0.2, 0),
    rest() {
      to = 0;
    },
    act() {
      to = to ? 0 : 1;
      A.sfx('paper', { v: 0.7 });
      if (to && !slid) {
        slid = true;
        return 'leaf';
      }
      return to ? 'open' : 'shut';
    },
    tick(dt) {
      open = clamp(open + Math.sign(to - open) * dt * 1.7);
      const e = open * open * (3 - 2 * open);
      for (let i = 1; i < N; i++) {
        leaf[i].rotation.z = (i % 2 ? 1 : -1) * lerp(PI * 0.992, 0.42, e);
        leaf[i].position.y = 0;
      }
      leaf[0].rotation.z = lerp(0, -0.21, e);
      /* the middle of whatever is folded out stays in the hand */
      leaf[0].position.x = lerp(-w / 2, -w * 1.95, e);
      M.r = lerp(0.112, 0.205, e);
    },
  });
  M.tick(0);
  return M;
}

/** one leather boot, sole down, toe towards +z, 27 cm long, its middle over the ankle */
function boot(k: Kit, p: THREE.Object3D, side: number, c: string, seed: number) {
  const r = rng(seed),
    dark = new THREE.Color(c).multiplyScalar(0.55).getStyle();
  const half = (z: number) => {
    /* the outline of a foot, from heel (-0.09) to toe (0.18) */
    const t = clamp((z + 0.09) / 0.27);
    return 0.034 * Math.pow(Math.sin(PI * Math.pow(clamp(t * 0.985 + 0.0075), 0.62)), 0.55) * (0.84 + 0.3 * smooth(0.3, 0.72, t));
  };
  const bend = (z: number) => side * 0.007 * smooth(0, 0.18, z);
  k.part(p, (b) => {
    b.use(hide(), c);
    /* the foot */
    b.surf(
      20,
      22,
      (u, v) => {
        const z = lerp(-0.09, 0.18, v),
          a = u * TAU,
          w = half(z),
          top =
            lerp(0.088, 0.044, smooth(0.02, 0.13, z)) *
            Math.pow(Math.sin(PI * clamp(0.5 + 0.5 * smooth(0.18, 0.1, z) * 1)), 0.5) *
            (z > 0.13 ? Math.sqrt(clamp((0.181 - z) / 0.051)) * 0.42 + 0.58 : 1),
          cs = Math.cos(a),
          sn = Math.sin(a);
        return [
          bend(z) + Math.sign(sn) * Math.pow(Math.abs(sn), 0.72) * w,
          0.016 + (cs * 0.5 + 0.5) * top * (0.96 + 0.05 * Math.sin(z * 90 + r() * 0.2)),
          z,
        ];
      },
      { closed: true, us: 2 },
    );
    /* the shaft, with the creases of somebody's ankle in it */
    const shaft = (g: number, y0: number, y1: number) => (u: number, v: number) => {
      const a = u * TAU,
        y = lerp(y0, y1, v),
        q = 0.0016 * Math.sin(v * 15) * smooth(0.55, 0.1, v),
        w = lerp(0.034, 0.041, v) - g + q,
        d = lerp(0.049, 0.05, v) - g + q;
      return [Math.sin(a) * w, y + (v > 0.9 ? 0.004 * Math.cos(a) : 0), -0.032 + 0.012 * (1 - v) + Math.cos(a) * d - 0.008 * v];
    };
    b.surf(20, 12, shaft(0, 0.05, 0.168) as any, { closed: true, us: 2 });
    b.col(dark);
    b.surf(20, 8, ((u: number, v: number) => shaft(0.0035, 0.04, 0.1685)(1 - u, v)) as any, { closed: true, us: 2 });
    b.col('#1d1510').cyl(0, 0.043, -0.026, 0.036, 0.036, 0.002, 14);
    b.tube(
      Array.from({ length: 21 }, (_, i) => shaft(0.0016, 0.05, 0.169)(i / 20, 1)),
      0.0026,
      6,
      false,
    );
    /* tongue */
    b.use(hide(), dark);
    b.surf(6, 6, (u, v) => [(u - 0.5) * lerp(0.03, 0.044, v), 0.09 + v * 0.1, 0.012 + 0.005 * Math.cos((u - 0.5) * 3) + 0.004 * v * v], { us: 1 });
    /* sole and heel */
    b.use(dull(), '#231d19');
    const rim: number[][] = [];
    for (let i = 0; i <= 18; i++) rim.push([half(lerp(-0.09, 0.18, i / 18)) + 0.0035, lerp(-0.093, 0.184, i / 18)]);
    const out = [...rim.map(([w, z]) => [bend(z) + w, -z]), ...rim.reverse().map(([w, z]) => [bend(z) - w, -z])];
    b.push().rx(-PI / 2);
    b.prism(out.reverse(), 0.006, 0.0165);
    b.pop();
    b.box(0, 0.004, -0.058, 0.058, 0.02, 0.06, { r: 0.004 });
    b.box(bend(0.09), 0.003, 0.088, 0.066, 0.007, 0.1, { r: 0.003 });
    /* laces over the front */
    b.use(dull(), '#c9b48a');
    for (let i = 0; i < 5; i++) {
      const y = 0.094 + i * 0.0165,
        z = 0.026 - 0.003 * i * 0.6,
        w = 0.017 + 0.001 * i;
      b.tube(
        [
          [-w, y, z - 0.006],
          [0, y + 0.006, z + 0.0025],
          [w, y + 0.013, z - 0.007],
        ],
        0.0014,
        5,
      );
      b.tube(
        [
          [w, y, z - 0.006],
          [0, y + 0.007, z + 0.0035],
          [-w, y + 0.013, z - 0.007],
        ],
        0.0014,
        5,
      );
    }
    b.use(brass(), '#b08a4a');
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) b.sphere(s * (0.0185 + 0.001 * i), 0.094 + i * 0.0165, 0.0195 - 0.002 * i, 0.0024, 0.0024, 0.0024, 7, 5);
    /* a seam round the toe */
    b.use(dull(), new THREE.Color(c).multiplyScalar(1.35).getStyle());
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 2.5,
        w = half(0.115);
      b.sphere(bend(0.115) + Math.sin(a) * w * 1.02, 0.02 + Math.cos(a) * 0.036, 0.115 - Math.cos(a) * 0.004, 0.0011, 0.0011, 0.0022, 5, 4);
    }
  });
}
function boots(): Model {
  const k = new Kit(),
    a = k.group(k.g, -0.051, -0.088, -0.025),
    b = k.group(k.g, 0.052, -0.088, -0.035);
  a.rotation.y = 0.1;
  b.rotation.y = -0.16;
  boot(k, a, -1, '#6e4527', 3);
  boot(k, b, 1, '#6a4126', 8);
  k.part(k.g, (q) => {
    q.use(dull(), '#c9b48a');
    /* tied together, so that nobody loses one */
    q.tube(
      Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        return [
          lerp(-0.046, 0.046, t),
          0.074 - 0.034 * Math.sin(PI * t) + 0.004 * Math.sin(t * 19),
          lerp(-0.002, -0.012, t) + 0.018 * Math.sin(PI * t),
        ];
      }),
      0.0015,
      5,
    );
    for (const s of [-1, 1])
      q.tube(
        Array.from({ length: 11 }, (_, i) => [
          s * 0.013 * Math.sin((i / 10) * PI),
          0.04 + 0.003 * Math.sin((i / 10) * TAU),
          0.006 + 0.022 * Math.sin((i / 10) * PI) * Math.cos((i / 10) * 2),
        ]),
        0.0014,
        5,
      );
  });
  /* somebody's mother has written it on the tongue */
  const t = k.tex(384, 160, (g) => {
    g.drawImage(paper('#ece6d6', 128, 64, { fibre: 3 }), 0, 0, 384, 160);
    g.strokeStyle = 'rgba(120,40,30,.8)';
    g.setLineDash([14, 9]);
    g.lineWidth = 4;
    g.strokeRect(9, 9, 366, 142);
    g.setLineDash([]);
    scrawl(g, 'D. PRUETT', 34, 110, 316, { size: 64, seed: 6, wild: 0.4 }, { tool: 'pen', w: 9, col: '#23306a' }, true);
  });
  k.pic(b, k.face(t), [0, 0.168, 0.0135], 0.036, 0.0155, [0, 0.42, -1], [0, 1, 0.4]);
  let full = true,
    bump = 0;
  return k.make({
    r: 0.165,
    y: 0.089,
    heft: 2.6,
    lie: new THREE.Euler(0, 0.5, 0),
    hold: new THREE.Euler(0.3, 0.5, 0),
    act() {
      bump = 1;
      thud(0.4, 82);
      snd({}, (d, t) => A.nz(d, t + 0.03, 0.18, 0.12, { f: 2600, q: 0.7, a: 0.03 }));
      return 'knock';
    },
    tick(dt) {
      bump = Math.max(0, bump - dt * 4);
      const q = Math.sin(bump * PI) * 0.012;
      a.position.x = -0.051 + q;
      b.position.x = 0.052 - q;
    },
    tip(up) {
      if (!full || up > -0.35) return false;
      full = false;
      return true;
    },
  });
}

function pitchPipe(): Model {
  const k = new Kit(),
    notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C'],
    side = (back: boolean) =>
      k.tex(512, 512, (g) => {
        const r = rng(back ? 3 : 2),
          q = g.createLinearGradient(0, 0, 512, 512);
        q.addColorStop(0, '#d9d2c2');
        q.addColorStop(0.45, '#a59e90');
        q.addColorStop(0.55, '#c9c1b0');
        q.addColorStop(1, '#8b8374');
        g.fillStyle = q;
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 120; i++) {
          g.strokeStyle = `rgba(${r() < 0.5 ? '40,34,26' : '255,250,235'},${r.r(0.05, 0.2)})`;
          g.lineWidth = r.r(0.5, 1.6);
          g.beginPath();
          g.arc(256, 256, r() * 250, r() * TAU, r() * TAU);
          g.stroke();
        }
        if (back) {
          scrawl(g, 'E. Calloway', 84, 264, 344, { size: 62, seed: 5, slant: 0.2, wild: 0.2 }, { tool: 'pen', w: 6, col: '#2b241a' }, true);
          stamp(g, 'from the choir', 256, 330, 36, { f: `600 36px ${OV}`, c: '#4a4030' });
        } else {
          notes.forEach((n, i) => {
            const a = (i / 13) * TAU + 0.1;
            stamp(g, n, 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196, 50, { f: `800 50px ${OV}`, rot: a, c: '#221c14' });
          });
          g.strokeStyle = '#3a3226';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(256, 256, 142, 0, TAU);
          g.stroke();
          stamp(g, 'TRUE NOTE', 256, 236, 48, { f: `48px ${CAP}`, c: '#7a2a1a' });
          stamp(g, 'concert pitch', 256, 288, 30, { f: `600 30px ${OV}`, c: '#4a4030' });
        }
      });
  k.part(k.g, (b) => {
    b.use(steel(), '#cfc7b8').cyl(0, -0.0065, 0, 0.033, 0.033, 0.013, 44);
    b.use(dull(), '#14110d');
    for (let i = 0; i < 13; i++)
      b.push()
        .ry(-(i / 13) * TAU - 0.1 + PI)
        .box(0, 0, 0.0325, 0.0072, 0.0046, 0.003)
        .pop();
    b.use(brass(), '#b89a5a').tube(
      Array.from({ length: 41 }, (_, i) => [Math.sin((i / 40) * TAU) * 0.0332, 0.006, Math.cos((i / 40) * TAU) * 0.0332]),
      0.0009,
      5,
      false,
    );
  });
  for (const s of [1, -1]) {
    const q = new THREE.Mesh(new THREE.CircleGeometry(0.0322, 40), k.face(side(s < 0), { rough: 0.4, metal: 0.5 }));
    q.rotation.set((-s * PI) / 2, 0, 0);
    q.position.y = s * 0.0068;
    k.g.add(q);
  }
  let n = 9;
  return k.make({
    r: 0.036,
    y: 0.007,
    hold: new THREE.Euler(1.0, 0.2, 0),
    act() {
      const f = 261.63 * Math.pow(2, n / 12);
      snd({ rev: 0.2, v: 0.5 }, (d, t) => {
        A.osc(d, t, f, 1.1, 0.12, { w: 'sawtooth', a: 0.06, hold: true, vib: 5, vf: 5.5 });
        A.osc(d, t, f * 2.003, 0.9, 0.05, { w: 'square', a: 0.08, hold: true });
        A.nz(d, t, 0.9, 0.05, { f: 1800, q: 0.7, a: 0.08 });
      });
      n = (n + 5) % 13;
      return 'note';
    },
  });
}

function mitten(): Model {
  const k = new Kit(),
    knit = k.tex(256, 256, (g) => {
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const stripe = y === 10 || y === 12;
          g.fillStyle = stripe ? '#d8cdb6' : y % 2 ? '#7f2a22' : '#872e25';
          g.fillRect(x * 16, y * 16, 16, 16);
          g.lineCap = 'round';
          g.lineWidth = 6.4;
          for (const s of [-1, 1]) {
            g.strokeStyle = stripe ? '#efe6d2' : '#a63d31';
            g.beginPath();
            g.moveTo(x * 16 + 8 + s * 5.4, y * 16 + 1);
            g.lineTo(x * 16 + 8 + s * 0.8, y * 16 + 13);
            g.stroke();
          }
        }
    }),
    m = k.face(knit, { rough: 0.95, side: THREE.DoubleSide });
  knit.wrapS = knit.wrapT = THREE.RepeatWrapping;
  m.vertexColors = false;
  const tube = (n: number, r: number, f: (u: number, v: number) => number[], uv: number[]) => {
    const g = new THREE.BufferGeometry(),
      p: number[] = [],
      w: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= r; j++)
      for (let i = 0; i <= n; i++) {
        p.push(...f(i / n, j / r));
        w.push((i / n) * uv[0], (j / r) * uv[1]);
        if (i && j) {
          const q = j * (n + 1) + i;
          ix.push(q - n - 2, q - n - 1, q, q - n - 2, q, q - 1);
        }
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(w, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const q = new THREE.Mesh(g, m);
    k.g.add(q);
  };
  /* a child's hand, flat and a little full of something */
  tube(
    26,
    26,
    (u, v) => {
      const a = u * TAU,
        z = lerp(0.075, -0.075, v),
        cuff = smooth(0.32, 0.22, v),
        w = lerp(lerp(0.029, 0.04, smooth(0.2, 0.55, v)), 0.032, cuff) * Math.sqrt(clamp((1.001 - v) / 0.2)),
        h = (0.009 + 0.004 * Math.sin(v * 5)) * Math.sqrt(clamp((1.002 - v) / 0.16)) * (1 + 0.12 * cuff * Math.sin(u * 60)),
        s = Math.sin(a);
      return [Math.sign(s) * Math.pow(Math.abs(s), 0.8) * w, Math.cos(a) * h + 0.004 * Math.sin(z * 30), z];
    },
    [4, 2.4],
  );
  tube(
    14,
    12,
    (u, v) => {
      const a = u * TAU,
        w = 0.0115 * Math.sqrt(clamp((1.002 - v) / 0.3));
      return [-0.028 - 0.026 * v + Math.sin(a) * w * 0.8, 0.002 + Math.cos(a) * w * 0.62, 0.016 - 0.045 * v + Math.sin(a) * w * 0.5];
    },
    [1.4, 1],
  );
  const t = k.tex(384, 128, (g) => {
    g.fillStyle = '#ece4d0';
    g.fillRect(0, 0, 384, 128);
    scrawl(g, 'W. CALLOWAY', 26, 84, 332, { size: 50, seed: 2, wild: 0.2, slant: 0 }, { tool: 'pen', w: 6, col: '#8c2f24' }, true);
  });
  k.pic(k.g, k.face(t), [0, -0.0122, 0.061], 0.042, 0.0125, [0, -1, 0.05], [0, 0, -1]);
  let sq = 0;
  return k.make({
    r: 0.085,
    y: 0.011,
    lie: new THREE.Euler(0, 0.5, 0),
    hold: new THREE.Euler(1.15, 0.2, 0.1),
    act() {
      sq = 1;
      /* it has been dry for a long time, and it is still wet */
      snd({}, (d, t) => {
        A.nz(d, t, 0.22, 0.2, { k: 'pink', f: 700, q: 0.8, a: 0.05 });
        for (let i = 0; i < 5; i++) A.osc(d, t + 0.18 + i * 0.13 + Math.random() * 0.06, 520 + Math.random() * 500, 0.05, 0.13, { to: 1500 });
      });
      return 'wet';
    },
    tick(dt) {
      sq = Math.max(0, sq - dt * 2.6);
      k.g.scale.set(1 + 0.05 * Math.sin(sq * PI), 1 - 0.4 * Math.sin(sq * PI), 1);
    },
  });
}

function burner(): Model {
  const k = new Kit(),
    wick = k.group(k.g),
    wheel = k.group(k.g, 0.034, 0.004, 0);
  k.part(k.g, (b) => {
    b.use(brass(), '#b8924c');
    b.lathe(
      0,
      -0.024,
      0,
      [
        [0.016, 0],
        [0.0165, 0.001],
        [0.0165, 0.01],
        [0.02, 0.0115],
        [0.022, 0.014],
        [0.0205, 0.02],
        [0.0235, 0.024],
        [0.0255, 0.0265],
        [0.0255, 0.0285],
        [0.021, 0.0295],
        [0.0185, 0.036],
        [0.013, 0.042],
        [0.0065, 0.0445],
      ],
      36,
    );
    for (let i = 0; i < 4; i++)
      b.col('#9c7a3a').tube(
        Array.from({ length: 25 }, (_, j) => [Math.sin((j / 24) * TAU) * 0.0168, -0.0225 + i * 0.0024, Math.cos((j / 24) * TAU) * 0.0168]),
        0.0006,
        4,
        false,
      );
    b.col('#c8a05a');
    for (let i = 0; i < 8; i++)
      b.push()
        .ry((i / 8) * TAU)
        .t(0, 0.004, 0.0255)
        .rx(-0.12)
        .box(0, 0.0075, 0, 0.007, 0.017, 0.0008)
        .pop();
    b.bar(0.018, 0.004, 0, 0.034, 0.004, 0, 0.0011);
    b.use(dull(), '#2a2018').cyl(0, -0.0235, 0, 0.0165, 0.0165, 0, 24);
  });
  k.part(wick, (b) => b.use(dull(), '#d8ccb0').box(0, 0.012, 0, 0.012, 0.02, 0.0026).col('#241c16').box(0, 0.0205, 0, 0.0122, 0.0034, 0.0028));
  k.part(wheel, (b) => {
    b.use(brass(), '#c8a05a')
      .push()
      .rz(PI / 2)
      .cyl(0, 0, 0, 0.0085, 0.0085, 0.0022, 20)
      .pop();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      b.box(-0.0011, Math.sin(a) * 0.0086, Math.cos(a) * 0.0086, 0.0024, 0.0012, 0.0012);
    }
  });
  const t = k.tex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    scrawl(g, 'E.K.', 52, 150, 152, { size: 92, seed: 9, wild: 1, slant: 0 }, { tool: 'pen', w: 8, col: '#e8cf8a' }, true);
  });
  k.pic(k.g, k.face(t, { cut: true, rough: 0.4 }), [0, -0.0242, 0], 0.026, 0.026, [0, -1, 0], [0, 0, -1]);
  let up = 0,
    to = 0;
  return k.make({
    r: 0.036,
    y: 0.026,
    hold: new THREE.Euler(0.35, 0.5, 0),
    act() {
      to = to >= 3 ? 0 : to + 1;
      snd({}, (d, t) => {
        for (let i = 0; i < 6; i++) A.osc(d, t + i * 0.05, 1250 + i * 90 + Math.random() * 120, 0.04, 0.09, { to: 1500, w: 'triangle' });
      });
      return to ? 'wick' : 'down';
    },
    tick(dt) {
      up += clamp(to - up, -dt * 5, dt * 3);
      wick.position.y = up * 0.0036;
      wheel.rotation.x = -up * 1.4;
    },
  });
}

function cup(): Model {
  const k = new Kit();
  k.part(k.g, (b) => {
    b.use(mat(null, { rough: 0.34, metal: 0.15, key: 'h3enamel' }), '#c8d0cc');
    b.lathe(
      0,
      -0.036,
      0,
      [
        [0.0, 0],
        [0.032, 0],
        [0.036, 0.003],
        [0.0415, 0.071],
        [0.043, 0.0725],
        [0.0415, 0.0735],
        [0.0402, 0.071],
        [0.035, 0.005],
        [0, 0.004],
      ],
      36,
    );
    b.col('#27405c').tube(
      Array.from({ length: 41 }, (_, i) => [Math.sin((i / 40) * TAU) * 0.0425, 0.0368, Math.cos((i / 40) * TAU) * 0.0425]),
      0.0014,
      6,
      false,
    );
    b.tube(
      [
        [0.039, 0.024, 0],
        [0.056, 0.026, 0],
        [0.066, 0.012, 0],
        [0.064, -0.006, 0],
        [0.052, -0.017, 0],
        [0.036, -0.016, 0],
      ],
      0.0034,
      8,
    );
    b.use(dull(), '#2a211b');
    const r = rng(4);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        y = r.r(-0.034, 0.03),
        q = lerp(0.0362, 0.0416, (y + 0.036) / 0.072);
      b.push().ry(a).t(0, y, q).s(1, 1, 0.12).sphere(0, 0, 0, r.r(0.0012, 0.0034)).pop();
    }
    b.col('#3a2415').cyl(0, -0.0312, 0, 0.0345, 0.0345, 0, 24);
  });
  const t = k.tex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    scrawl(g, 'J.B.', 48, 158, 160, { size: 96, seed: 14, wild: 1.1, slant: 0 }, { tool: 'pen', w: 9, col: '#4a453c' }, true);
  });
  k.pic(k.g, k.face(t, { cut: true, rough: 0.5 }), [0, -0.0364, 0], 0.044, 0.044, [0, -1, 0], [0, 0, -1]);
  return k.make({
    r: 0.06,
    y: 0.036,
    lie: new THREE.Euler(0, 2.4, 0),
    hold: new THREE.Euler(0.4, 0.5, 0),
    act() {
      ting(1240, 0.9, 0.1);
      return 'ting';
    },
  });
}

function postcard(): Model {
  const k = new Kit(),
    front = k.tex(720, 464, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, 260);
      s.addColorStop(0, '#6fa6bc');
      s.addColorStop(1, '#efc98a');
      g.fillStyle = '#efe2c4';
      g.fillRect(0, 0, w, h);
      g.save();
      g.beginPath();
      g.rect(22, 22, w - 44, h - 44);
      g.clip();
      g.fillStyle = s;
      g.fillRect(0, 0, w, 260);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `rgba(${28 + i * 5},${98 + i * 7},${112 + i * 5},1)`;
        g.beginPath();
        g.moveTo(0, h);
        for (let x = 0; x <= w; x += 12) g.lineTo(x, 236 + i * 26 + (4 + i * 1.8) * Math.sin(x / (30 + i * 9) + i * 1.7));
        g.lineTo(w, h);
        g.fill();
      }
      g.restore();
      stamp(g, 'The Ocean', w / 2, 112, 98, { f: `98px ${CAP}`, c: '#f7ecd6', hi: '#8c2f24' });
      stamp(g, 'It is all like this', w / 2, h - 60, 34, { f: `700 34px ${OV}`, c: '#f7ecd6' });
    }),
    rear = k.tex(720, 464, (g, w, h) => {
      g.drawImage(paper('#ece0c2', 256, 160, { old: 0.9 }), 0, 0, w, h);
      g.fillStyle = '#6a5638';
      g.fillRect(w * 0.56, 40, 3, h - 80);
      for (let i = 0; i < 4; i++) g.fillRect(w * 0.61, 236 + i * 48, w * 0.33, 2);
      g.fillStyle = '#1f6f6a';
      g.fillRect(w - 128, 34, 92, 112);
      stamp(g, '4¢', w - 82, 92, 44, { f: `800 44px ${OV}`, c: '#efe2c4' });
      ['I will write', 'this when', 'I get there.'].forEach((s, i) =>
        ink(g, write(s, { size: 54, seed: 31 + i, slant: 0.1 }).strokes, 40, 138 + i * 92, { tool: 'pencil', w: 6, col: '#33323a' }),
      );
    }),
    n = 14,
    g = new THREE.PlaneGeometry(0.14, 0.09, n, 1),
    a = new THREE.Mesh(g, k.face(front, { rough: 0.5 })),
    b = new THREE.Mesh(g, k.face(rear, { rough: 0.9 }));
  a.rotation.x = -PI / 2;
  b.rotation.set(PI / 2, 0, 0);
  a.position.y = 0.0004;
  b.position.y = -0.0004;
  k.g.add(a, b);
  let f = 0;
  return k.make({
    r: 0.083,
    y: 0.002,
    lie: new THREE.Euler(0, -0.3, 0),
    hold: new THREE.Euler(1.25, 0.15, 0),
    act() {
      f = 1;
      snd({}, (d, t) => {
        A.nz(d, t, 0.05, 0.3, { f: 900, to: 500, q: 1 });
        A.osc(d, t, 150, 0.12, 0.14, { to: 90 });
      });
      return 'flick';
    },
    tick(dt) {
      f = Math.max(0, f - dt * 1.8);
      const q = Math.sin(f * 34) * f * 0.12;
      a.rotation.y = q;
      b.rotation.y = -q;
    },
  });
}

function chime(): Model {
  const k = new Kit(),
    knob = k.group(k.g, -0.042, 0.012, 0.012);
  k.part(k.g, (b) => {
    b.use(wood(), '#6a4526').box(0, 0, 0, 0.158, 0.018, 0.092, { r: 0.004 });
    b.use(brass(), '#c39c50');
    b.lathe(
      0.036,
      0.013,
      -0.004,
      Array.from({ length: 11 }, (_, i) => [0.031 * Math.cos((i / 10) * (PI / 2)), 0.004 + 0.021 * Math.sin((i / 10) * (PI / 2))]),
      32,
    );
    b.cyl(0.036, 0.009, -0.004, 0.007, 0.007, 0.006, 12);
    b.sphere(0.036, 0.0385, -0.004, 0.004, 0.003, 0.004, 10, 6);
    b.cyl(-0.042, 0.009, 0.012, 0.0165, 0.0155, 0.003, 28);
    b.tube(
      Array.from({ length: 27 }, (_, i) => [-0.042 + Math.sin((i / 26) * TAU) * 0.0125, 0.0125, 0.012 + Math.cos((i / 26) * TAU) * 0.0125]),
      0.0014,
      5,
      false,
    );
    b.use(steel(), '#a9a49a').bar(0.0, 0.0145, -0.022, 0.012, 0.018, -0.012, 0.0014).sphere(0.012, 0.018, -0.012, 0.0032);
    b.use(dull(), '#b0341f').tube(
      [
        [-0.03, 0.0098, 0.004],
        [-0.018, 0.0102, -0.018],
        [-0.004, 0.0102, -0.024],
        [0.002, 0.0115, -0.022],
      ],
      0.0013,
      5,
    );
  });
  k.part(knob, (b) => b.use(mat(null, { rough: 0.25, key: 'h3ivory' }), '#efe6d0').cyl(0, -0.001, 0, 0.0088, 0.008, 0.0044, 22));
  const plate = k.tex(256, 72, (g) => {
      g.fillStyle = '#1f3f3a';
      g.fillRect(0, 0, 256, 72);
      stamp(g, 'PRESS ME', 128, 38, 38, { f: `800 38px ${OV}`, c: '#efe2c4' });
    }),
    card = k.tex(640, 360, (g, w, h) => {
      g.drawImage(paper('#efe6d0', 256, 144, { old: 0.6 }), 0, 0, w, h);
      g.strokeStyle = '#1f3f3a';
      g.lineWidth = 5;
      g.strokeRect(18, 18, w - 36, h - 36);
      stamp(g, 'Miss D. Voss', w / 2, 120, 76, { f: `76px ${CAP}`, c: '#7a2a1a' });
      stamp(g, 'Doorbells and Chimes', w / 2, 204, 42, { f: `700 42px ${OV}` });
      stamp(g, 'I come to you', w / 2, 278, 36, { f: `600 36px ${OV}`, c: '#5a4a34' });
    });
  k.pic(k.g, k.face(plate, { rough: 0.6 }), [-0.042, 0.0096, 0.036], 0.036, 0.01, [0, 1, 0], [0, 0, -1]);
  k.pic(k.g, k.face(card), [0, -0.0094, 0], 0.112, 0.063, [0, -1, 0], [0, 0, -1]);
  let p = 0;
  return k.make({
    r: 0.092,
    y: 0.0092,
    heft: 1.6,
    lie: new THREE.Euler(0, -0.25, 0),
    hold: new THREE.Euler(0.95, 0.3, 0),
    act() {
      p = 1;
      snd({ rev: 0.3, v: 0.5 }, (d, t) => {
        A.nz(d, t, 0.012, 0.25, { f: 1800, q: 2 });
        [0, 0.36].forEach((o, i) => {
          const f = i ? 523 : 659;
          for (const [q, v, l] of [
            [1, 0.2, 1.5],
            [2.76, 0.08, 0.8],
            [5.4, 0.04, 0.4],
          ])
            A.osc(d, t + 0.02 + o, f * q, l, v);
        });
      });
      return 'ring';
    },
    tick(dt) {
      p = Math.max(0, p - dt * 3);
      knob.position.y = 0.012 - 0.0022 * Math.sin(Math.min(1, p * 1.4) * PI);
    },
  });
}

function badge(): Model {
  const k = new Kit(),
    pin = k.group(k.g, -0.024, -0.0032, 0),
    f = k.tex(768, 256, (g, w, h) => {
      g.fillStyle = '#eef0ea';
      g.fillRect(0, 0, w, h);
      const r = rng(8);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(60,70,70,${r.r(0.03, 0.1)})`;
        g.fillRect(r() * w, r() * h, r.r(10, 90), 1.5);
      }
      stamp(g, 'L. MAKI, R.N.', w / 2, 106, 92, { f: `800 92px ${OV}`, c: '#1d4a5c' });
      stamp(g, 'MARROW CLINIC', w / 2, 196, 44, { f: `700 44px ${OV}`, c: '#4a6a70' });
    }),
    bk = k.tex(512, 170, (g) => {
      g.clearRect(0, 0, 512, 170);
      /* a frog, by somebody who was seven */
      const c = { tool: 'pen' as const, w: 7, col: '#2a6a2e' };
      ink(
        g,
        shape(
          '0,3 1,6 3,7.4 7,7.4 9,6 10,3 8,1 2,1 0,3|2.4,7.6 2.2,9.4 3.6,9.8 4.2,7.8|5.8,7.8 6.4,9.8 7.8,9.4 7.6,7.6|2.4,3.6 5,2.6 7.6,3.6|1.4,1.4 -0.8,0 1,-0.6|8.6,1.4 10.8,0 9,-0.6',
          108,
        ),
        356,
        128,
        c,
      );
      ink(g, write('MOM', { size: 44, seed: 40, wild: 1.4, slant: 0 }).strokes, 214, 112, c);
    });
  k.part(k.g, (b) => {
    b.use(mat(null, { rough: 0.35, key: 'h3plast' }), '#e4e6e0').box(0, 0, 0, 0.074, 0.0036, 0.025, { r: 0.0012 });
    b.use(steel(), '#a9a49a')
      .box(-0.026, -0.0028, 0, 0.005, 0.0026, 0.006, { r: 0.0005 })
      .box(0.022, -0.0028, 0, 0.005, 0.0032, 0.007, { r: 0.0005 });
  });
  k.part(pin, (b) => b.use(steel(), '#c9c4ba').bar(0, 0, 0, 0.049, 0, 0, 0.0006));
  k.pic(k.g, k.face(f, { rough: 0.35 }), [0, 0.002, 0], 0.071, 0.0232, [0, 1, 0], [0, 0, -1]);
  k.pic(k.g, k.face(bk, { cut: true, rough: 0.5 }), [0, -0.002, 0.0], 0.07, 0.0232, [0, -1, 0], [0, 0, -1]);
  let open = false,
    a = 0;
  return k.make({
    r: 0.039,
    y: 0.0022,
    hold: new THREE.Euler(1.15, 0.2, 0),
    act() {
      open = !open;
      click(open ? 3600 : 2600, 0.2);
      return open ? 'open' : 'shut';
    },
    tick(dt) {
      a += clamp((open ? 1 : 0) - a, -dt * 6, dt * 9);
      pin.rotation.z = -a * 0.7;
      pin.rotation.y = a * 0.2;
    },
  });
}

function tin(): Model {
  const k = new Kit(),
    lid = k.group(k.g, 0, 0.012, -0.045),
    front = k.tex(640, 440, (g, w, h) => {
      const r = rng(12);
      g.fillStyle = '#2f5a4c';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? 'rgba(239,226,196,.16)' : 'rgba(239,226,196,.08)';
        g.fillRect(0, i * 58 + 10, w, 14);
        g.fillRect(i * 84 + 10, 0, 14, h);
      }
      for (let i = 0; i < 30; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(150,140,120,.5)' : 'rgba(90,50,24,.5)';
        g.fillRect(r() * w, r() * h, r.r(3, 34), r.r(1, 4));
      }
    }),
    tape = k.tex(640, 150, (g, w, h) => {
      g.drawImage(paper('#dfcfa0', 256, 64, { fibre: 4, old: 0.7 }), 0, 0, w, h);
      g.font = `62px ${PM}`;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillStyle = '#20180f';
      g.fillText("GIL'S. HANDS OFF.", w / 2, h / 2 + 4);
    });
  k.part(k.g, (b) => {
    b.use(steel(), '#7f8c84').box(0, -0.0055, 0, 0.128, 0.034, 0.09, { r: 0.007, top: false });
    b.use(dull(), '#7a5230').box(-0.006, 0.0045, 0, 0.094, 0.012, 0.068, { r: 0.004 });
    b.col('#d8c78e').box(-0.006, 0.011, 0.001, 0.09, 0.0024, 0.065, { r: 0.001 });
    b.col('#7a5230').box(-0.006, 0.0155, 0, 0.094, 0.008, 0.068, { r: 0.004 });
    b.use(mat(null, { rough: 0.5, transparent: true, opacity: 0.6, key: 'h3wax' }), '#efe8d2').box(0.02, 0.014, 0.006, 0.066, 0.014, 0.075, {
      r: 0.004,
    });
  });
  k.part(lid, (b) => b.use(steel(), '#7f8c84').box(0, 0.005, 0.045, 0.13, 0.011, 0.092, { r: 0.0055 }));
  k.pic(lid, k.face(front, { rough: 0.42, metal: 0.3 }), [0, 0.0107, 0.045], 0.12, 0.082, [0, 1, 0], [0, 0, -1]);
  k.pic(k.g, k.face(tape), [0.004, -0.0227, 0.006], 0.098, 0.023, [0, -1, 0], [0.06, 0, -1]);
  let open = false,
    a = 0;
  return k.make({
    r: 0.083,
    y: 0.0228,
    heft: 1.4,
    lie: new THREE.Euler(0, 0.35, 0),
    hold: new THREE.Euler(0.8, 0.35, 0),
    act() {
      open = !open;
      if (open)
        snd({}, (d, t) => {
          click(1400, 0.3);
          for (let i = 0; i < 5; i++) A.osc(d, t + 0.05 + i * 0.05, 700 + i * 130, 0.06, 0.07, { w: 'triangle', to: 760 + i * 130 });
        });
      else ting(720, 0.12, 0.2, [1, 1.9, 3.1]);
      return open ? 'lid' : 'shut';
    },
    tick(dt) {
      a += clamp((open ? 1 : 0) - a, -dt * 5, dt * 3);
      lid.rotation.x = -a * 1.95;
    },
  });
}

const T = (
  id: string,
  name: string,
  year: number,
  who: string,
  tag: string,
  says: string,
  n: Thing['n'],
  up: Thing['up'],
  build: () => Model,
): Thing => ({ id, name, year, who, tag, says, n, up, build });
/** the twelve. The first four are the ones in `a-small-room` */
export const THINGS: Record<string, Thing> = Object.fromEntries(
  [
    T('rule', 'A folding rule', 1952, 'Walter Tunstall', 'W. Tunstall', 'W. Tunstall, State Survey', [0, -1, 0], [0, 0, -1], rule),
    T('snare', 'A snare', 1958, 'Joseph Beaudry', 'J. Beaudry', 'J. Beaudry, Marrow, Mich.', [0, -1, 0], [0.48, 0, -0.88], snare),
    T('map', 'A road map', 1963, '', 'no name', 'Thank: egg man, Mrs. Burke + dog, 2 nuns, the milk truck...', [0, 1, 0], [0, 0, -1], roadMap),
    T('boots', 'A pair of boots', 1985, 'Danny Pruett', 'D. Pruett', 'D. Pruett', [0.16, 0.72, -0.68], [0, 0.7, 0.7], boots),
    T('pipe', 'A pitch pipe', 1951, 'Elias Calloway', 'E. Calloway', 'E. Calloway, from the choir', [0, -1, 0], [0, 0, 1], pitchPipe),
    T('mitten', 'A mitten', 1951, 'Wren Calloway', 'W. Calloway', 'W. Calloway', [0, -1, 0], [0, 0, -1], mitten),
    T('burner', 'Part of a lamp', 1953, 'Eino Koski', 'E. Koski', 'E. K.', [0, -1, 0], [0, 0, -1], burner),
    T('cup', 'A tin cup', 1958, 'Joseph Beaudry', 'J. Beaudry', 'J. B.', [0, -1, 0], [0, 0, -1], cup),
    T('card', 'A postcard', 1963, '', 'no name', 'I will write this when I get there.', [0, -1, 0], [0, 0, 1], postcard),
    T('chime', 'A doorbell', 1971, 'Dorothy Voss', 'D. Voss', 'Miss D. Voss, Doorbells and Chimes', [0, -1, 0], [0, 0, -1], chime),
    T('badge', 'A name badge', 1984, 'Linnea Maki', 'L. Maki', 'L. Maki, R.N. And on the back a frog, and MOM', [0, -1, 0], [0, 0, -1], badge),
    T('tin', 'A sandwich tin', 1985, 'Danny Pruett', 'D. Pruett', "Gil's. Hands off.", [0, -1, 0], [0.06, 0, -1], tin),
  ].map((t) => [t.id, t]),
);

// A paper lantern, four pots of paint and a brush. Paint what you like, go over the name in pencil if there is one, then light it.
// What was painted can hang in the street next day: keepLantern() / keptLantern() / hangLantern() at the end of this file.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, patch } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { A } from '../../core/audio';
import { E, store } from '../../core/engine';
import type { LightDef, World } from '../../core/world';
import { canvas, clamp, damp, lerp, noise2, rng, smooth, PI, TAU, V, wrapA } from '../../core/util';
import { Stage, Rub, snd, slip, io, back, paper, upright, type G } from './h3-bench';
import { ink, length, shape, write, type Stroke } from './h3-hand';

// ---------------------------------------------------------------- the paper
/** the widest place, half the height, and the hoops that hold the paper, in metres */
const R = 0.19,
  HH = 0.196,
  RIBS = 14;
const rad = (y: number) => Math.max(0.055, R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / 0.2, 2.6)), 0.42));
/** the outline by the way along it: v 0 at the bottom, 1 at the top */
const LINE = (() => {
  const n = 160,
    p: [number, number, number][] = [];
  let l = 0;
  for (let i = 0; i <= n; i++) {
    const y = lerp(-HH, HH, i / n),
      r = rad(y);
    if (i) l += Math.hypot(r - p[i - 1][0], y - p[i - 1][1]);
    p.push([r, y, l]);
  }
  return {
    len: l,
    at(v: number): [number, number] {
      const q = clamp(v) * l;
      let i = 1;
      while (i < n && p[i][2] < q) i++;
      const a = p[i - 1],
        b = p[i],
        t = clamp((q - a[2]) / (b[2] - a[2] || 1));
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    },
  };
})();
/** the paper laid flat, in centimetres: once round, and from hoop to hoop. x = CW / 2 is the front */
export const CW = TAU * R * 100,
  CH = LINE.len * 100;
function shell(seg: number, per: number) {
  const g = new THREE.BufferGeometry(),
    rows = RIBS * per,
    p: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows,
      [r0, y] = LINE.at(v),
      r = r0 - 0.0021 * Math.pow(Math.sin(PI * ((v * RIBS) % 1)), 2);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg - 0.5) * TAU;
      p.push(Math.sin(a) * r, y, Math.cos(a) * r);
      uv.push(i / seg, v);
      if (i && j) {
        const q = j * (seg + 1) + i;
        ix.push(q - seg - 2, q - seg - 1, q, q - seg - 2, q, q - 1);
      }
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  /* no seam in the light at the back */
  const n = g.attributes.normal as THREE.BufferAttribute,
    a = V(),
    b = V();
  for (let j = 0; j <= rows; j++) {
    const s = j * (seg + 1),
      e = s + seg;
    a.fromBufferAttribute(n, s).add(b.fromBufferAttribute(n, e)).normalize();
    n.setXYZ(s, a.x, a.y, a.z);
    n.setXYZ(e, a.x, a.y, a.z);
  }
  /* the paint is seen from anywhere, also where the material has no vertex colours */
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1), 3));
  return g;
}

// ---------------------------------------------------------------- brush and paint
export interface Pot {
  /** 'ink', 'red', 'lake', 'gold' or a name of your own */
  id: string;
  c: string;
}
export const POTS: Pot[] = [
  { id: 'ink', c: '#231b1e' },
  { id: 'red', c: '#b0341f' },
  { id: 'lake', c: '#1d6c6c' },
  { id: 'gold', c: '#d98a1c' },
];
type Box = [number, number, number, number];
/** A round brush on an unrolled lantern. Everything in centimetres; it runs dry, it drips, it leaves the marks of its hairs */
export class Painter {
  cv: HTMLCanvasElement;
  g: G;
  /** pixels in a centimetre */
  s: number;
  load = 1;
  c = POTS[0].c;
  /** pixels that have changed since somebody last looked */
  dirty: Box | null = null;
  /** how far the brush has gone with paint on it */
  way = 0;
  /** how many times paint has run down */
  drips = 0;
  onRun: (() => void) | null = null;
  private x = 0;
  private y = 0;
  private w = 0;
  private open = false;
  private d = 0;
  private dwell = 0;
  private hairs: { x: number; y: number; dry: number; w: number; a: number }[] = [];
  private runs: { x: number; y: number; w: number; v: number; left: number; c: string; ph: number }[] = [];
  private shades: string[] = [];
  constructor(W = 1024, seed = 3) {
    this.s = W / CW;
    [this.cv, this.g] = canvas(W, Math.round(CH * this.s));
    const r = rng(seed);
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.6) / 20);
      this.hairs.push({ x: Math.cos(a) * q, y: Math.sin(a) * q, dry: r(), w: r.r(0.1, 0.24), a: r.r(0.5, 1) });
    }
    this.dip(POTS[0].c);
  }
  dip(c: string) {
    this.c = c;
    this.load = 1;
    const k = new THREE.Color(c);
    this.shades = [0, 1, 2].map(
      (i) =>
        '#' +
        k
          .clone()
          .offsetHSL(0, 0, (i - 1) * 0.035)
          .getHexString(),
    );
  }
  private spoil(x: number, y: number, r: number) {
    const s = this.s,
      b: Box = [(x - r) * s, (y - r) * s, (x + r) * s, (y + r) * s],
      d = this.dirty;
    this.dirty = d ? [Math.min(d[0], b[0]), Math.min(d[1], b[1]), Math.max(d[2], b[2]), Math.max(d[3], b[3])] : b;
  }
  /** draw it, and draw it again on the other side of the seam when it is near */
  private around(x0: number, x1: number, f: () => void) {
    const g = this.g,
      s = this.s;
    const at = [0];
    if (Math.min(x0, x1) < 4) at.push(CW);
    if (Math.max(x0, x1) > CW - 4) at.push(-CW);
    for (const o of at) {
      g.save();
      g.scale(s, s);
      g.translate(o, 0);
      f();
      g.restore();
      if (o) this.dirty = [0, this.dirty?.[1] ?? 0, this.cv.width, this.dirty?.[3] ?? this.cv.height];
    }
  }
  down(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.w = 0.42;
    this.open = true;
    this.dwell = 0;
    this.seg(x + 0.02, y, 0.02, 20);
  }
  to(x: number, y: number, dt: number) {
    if (!this.open) return this.down(x, y);
    let dx = x - this.x;
    if (dx > CW / 2) dx -= CW;
    if (dx < -CW / 2) dx += CW;
    const dy = y - this.y,
      d = Math.hypot(dx, dy),
      sp = d / Math.max(dt, 0.004);
    this.dwell = sp < 2.5 && this.load > 0.5 ? this.dwell + dt : 0;
    if (this.dwell > 0.75 && this.drips < 6) {
      this.dwell = -1.5;
      this.run(this.x, this.y + this.w * 0.5, 0.34 + this.load * 0.2, 2 + 3 * Math.random());
    }
    if (d < 0.05) return;
    const n = Math.ceil(d / 0.4),
      x0 = this.x,
      y0 = this.y;
    for (let i = 1; i <= n; i++) this.seg(x0 + (dx * i) / n, y0 + (dy * i) / n, d / n, sp);
    this.x = ((this.x % CW) + CW) % CW;
  }
  up() {
    this.open = false;
  }
  private seg(x: number, y: number, d: number, sp: number) {
    const g = this.g,
      L = this.load,
      x0 = this.x,
      y0 = this.y,
      /* a hand that hurries lifts the brush */
      want = lerp(1.42, 0.72, smooth(6, 95, sp)) * (0.72 + 0.28 * L);
    this.w = lerp(this.w, want, 1 - Math.exp(-d * 1.7));
    this.d += d;
    const w = this.w,
      /* the paper is narrower towards the hoops, the brush is not */
      k = clamp((R * 1) / LINE.at(1 - y / CH)[0], 1, 1.7),
      wet = smooth(0.06, 0.34, L);
    this.around(x0, x, () => {
      g.lineCap = 'round';
      if (wet > 0.02) {
        g.globalAlpha = wet;
        g.strokeStyle = this.shades[1];
        g.lineWidth = w * (0.7 + 0.16 * wet);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x, y);
        g.stroke();
      }
      this.hairs.forEach((h, i) => {
        const dry = 1 - L;
        if (h.dry < dry * 1.06 && noise2(i * 7.3, this.d * 0.9) < 0.18 + dry * 0.62) return;
        const ox = h.x * w * 0.5 * k,
          oy = h.y * w * 0.5;
        g.globalAlpha = h.a * (0.35 + 0.65 * Math.min(1, L * 2.2));
        g.strokeStyle = this.shades[i % 3];
        g.lineWidth = w * h.w;
        g.beginPath();
        g.moveTo(x0 + ox, y0 + oy);
        g.lineTo(x + ox, y + oy);
        g.stroke();
      });
      g.globalAlpha = 1;
    });
    this.spoil((x0 + x) / 2, (y0 + y) / 2, w * k + Math.abs(x - x0) + Math.abs(y - y0));
    this.x = x;
    this.y = y;
    this.load = Math.max(0, L - d * 0.0092);
    this.way += d * (L > 0.02 ? 1 : 0);
  }
  /** paint starts to run from here */
  run(x: number, y: number, w: number, left: number, c = this.shades[1]) {
    this.runs.push({ x: ((x % CW) + CW) % CW, y, w, v: 0.4, left, c, ph: Math.random() * 9 });
    this.drips++;
    this.onRun?.();
  }
  /** a drop that fell: a round spot with a ragged edge and a few small ones round it */
  blot(x: number, y: number, r: number) {
    const g = this.g,
      q = rng(Math.round(x * 31 + y * 7)),
      N = 26,
      e = Array.from({ length: N }, (_, i) => r * (0.86 + 0.2 * noise2(i * 0.9, 3.3) + (q() < 0.22 ? q.r(0.12, 0.42) : 0)));
    this.around(x - r * 3, x + r * 3, () => {
      g.fillStyle = this.shades[1];
      g.beginPath();
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU,
          b = ((i - 0.5) / N) * TAU,
          m = (e[i % N] + e[(i + N - 1) % N]) / 2;
        if (!i) g.moveTo(x + Math.cos(a) * e[0], y + Math.sin(a) * e[0]);
        else g.quadraticCurveTo(x + Math.cos(b) * m * 1.02, y + Math.sin(b) * m * 1.02, x + Math.cos(a) * e[i % N], y + Math.sin(a) * e[i % N]);
      }
      g.fill();
      for (let i = 0; i < 7; i++) {
        const a = q() * TAU,
          d = r * q.r(1.5, 2.9);
        g.beginPath();
        g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * q.r(0.06, 0.2), r * q.r(0.05, 0.13), a, 0, TAU);
        g.fill();
      }
    });
    this.spoil(x, y, r * 3.2);
  }
  /** runs go on by themselves */
  tick(dt: number) {
    for (const q of this.runs) {
      const v = q.v * (0.6 + 0.8 * noise2(q.ph, q.y * 0.7)),
        y = q.y + v * dt * 3.2,
        x = q.x + (noise2(q.y * 0.5, q.ph) - 0.5) * 0.02;
      this.around(q.x, x, () => {
        this.g.strokeStyle = this.g.fillStyle = q.c;
        this.g.lineCap = 'round';
        this.g.lineWidth = q.w * 0.62;
        this.g.beginPath();
        this.g.moveTo(q.x, q.y);
        this.g.lineTo(x, y);
        this.g.stroke();
        this.g.beginPath();
        this.g.ellipse(x, y, q.w * 0.44, q.w * 0.56, 0, 0, TAU);
        this.g.fill();
      });
      this.spoil(x, y, q.w * 2);
      q.left -= y - q.y;
      q.w *= Math.exp(-0.28 * dt);
      q.y = y;
      q.x = x;
    }
    this.runs = this.runs.filter((q) => q.left > 0 && q.y < CH - 0.4);
  }
  /** how many of a hundred squares have paint on them */
  covered() {
    const [, g] = canvas(64, 26);
    g.drawImage(this.cv, 0, 0, 64, 26);
    const d = g.getImageData(0, 0, 64, 26).data;
    let n = 0,
      far = 0;
    for (let i = 3; i < d.length; i += 4)
      if (d[i] > 60) {
        n++;
        const x = ((i - 3) / 4) % 64;
        if (x < 13 || x > 51) far++;
      }
    return { all: n / (64 * 26), far: far / (25 * 26) };
  }
}

// ---------------------------------------------------------------- things somebody can draw
/** small drawings, 10 by 10 or so, in the notation of h3-hand.ts */
export const SKETCHES: Record<string, string> = {
  bell: '0,2^ 1.3,3.3 1.9,5.4 2.4,8 3.6,9.4 5,9.7 6.4,9.4 7.6,8 8.1,5.4 8.7,3.3 10,2^ 0,2^|4,1.8 4.2,0.7 5,0.3 5.8,0.7 6,1.8|4.3,10 4.4,11 5,11.4 5.6,11 5.7,10',
  moth: '5,7.6^ 5,2^|5,6.8 3.6,9 1.2,9.6 0,8 0.7,6 2.6,5 4.9,5.3|5,6.8 6.4,9 8.8,9.6 10,8 9.3,6 7.4,5 5.1,5.3|4.9,5 3,4.3 1.7,2.6 2.5,1 4,1.6 4.9,3.6|5.1,5 7,4.3 8.3,2.6 7.5,1 6,1.6 5.1,3.6|4.9,7.7 4.2,9.4 3.3,10.2|5.1,7.7 5.8,9.4 6.7,10.2',
  house: '1,0^ 1,5.4^|9,5.4^ 9,0^ 1,0^|0,5^ 5,9.6^ 10,5^|4,0^ 4,3.2^ 6,3.2^ 6,0^|7,7.9^ 7,10^ 8.2,10^ 8.2,6.8^',
  boat: '0,3^ 2,0.4^ 8,0.4^ 10,3^ 0,3^|5,3^ 5,10^ 8.8,4^ 5,4^|4.6,8.6^ 1.6,4^ 4.6,4^',
  star: '5,10^ 6.9,0.5^ 0,6.4^ 10,6.4^ 3.1,0.5^ 5,10^',
  pine: '5,10^ 2.6,6.6^ 7.4,6.6^ 5,10^|5,7.8^ 1.6,3.4^ 8.4,3.4^ 5,7.8^|5,5^ 0.8,1^ 9.2,1^ 5,5^|5,1^ 5,-0.8^',
  fish: '0,4.4 2.4,7.2 5.6,7 8,4.6^ 10,7^ 10,1.6^ 8,4.2^ 5.6,1.8 2.4,1.8 0,4.4|2.4,5^ 2.5,4.9^',
  wave: '0,3 1.6,6 3.4,6.4 4.2,4.6 3.2,3.6 2.8,4.6^|3.6,3 5.2,6 7,6.4 7.8,4.6 6.8,3.6 6.4,4.6^|7.2,3 8.8,6 10.6,6.4 11.4,4.6 10.4,3.6 10,4.6^',
};
/** where a name goes on the paper, as strokes in centimetres */
function lettering(name: string, seed = 1): Stroke[] {
  /* as wide as can be read from one side */
  const max = CW * 0.4;
  let t = write(name, { size: 9, seed, wild: 0.25, slant: 0.02, gap: 2.2 });
  if (t.w > max) t = write(name, { size: Math.max(5.6, (9 * max) / t.w), seed, wild: 0.25, slant: 0.02, gap: 2.2 });
  const x = CW / 2 - t.w / 2,
    y = CH / 2 + t.h / 2;
  return t.strokes.map((s) => s.map((n, i) => n + (i % 2 ? y : x)));
}
/** a small drawing at the back, or under the name when there is none */
const drawing = (id: string, x: number, y: number, size: number) =>
  shape(SKETCHES[id] ?? id, size).map((s) => s.map((n, i) => n + (i % 2 ? y + size / 2 : x - size / 2)));

/** a lantern that somebody else has painted: a name, a small drawing, in their hand */
export function lanternArt(o: { name?: string; sketch?: string | null; seed?: number; pot?: string; pot2?: string; W?: number }): HTMLCanvasElement {
  const seed = o.seed ?? 1,
    p = new Painter(o.W ?? 768, seed),
    r = rng(seed * 97 + 5),
    pot = (id?: string) => POTS.find((q) => q.id === id)?.c ?? id;
  const go = (l: Stroke[], c: string) => {
    for (const s of l) {
      p.dip(c);
      p.load = r.r(0.55, 1);
      p.down(s[0], s[1]);
      for (let i = 2; i < s.length; i += 2) p.to(s[i], s[i + 1], 0.02 + 0.03 * r());
      p.up();
    }
  };
  if (o.name) go(lettering(o.name, seed), pot(o.pot) ?? POTS[Math.floor(r() * 3)].c);
  if (o.sketch) go(drawing(o.sketch, o.name ? r.r(8, 16) : CW / 2, CH / 2, 15), pot(o.pot2) ?? r.pick(POTS).c);
  return p.cv;
}

// ---------------------------------------------------------------- the lantern as an object
const RICE = '#ecdfc2';
/** paper, pencil and paint on one canvas */
function layer(W: number, H: number) {
  const [c, g] = canvas(W, H),
    base = paper(RICE, 512, 256, { seed: 21, old: 0, fibre: 2.4 });
  return {
    c,
    g,
    draw(l: (HTMLCanvasElement | null)[], b?: Box | null) {
      const x = b ? Math.max(0, Math.floor(b[0]) - 1) : 0,
        y = b ? Math.max(0, Math.floor(b[1]) - 1) : 0,
        w = b ? Math.min(W, Math.ceil(b[2]) + 1) - x : W,
        h = b ? Math.min(H, Math.ceil(b[3]) + 1) - y : H;
      if (w <= 0 || h <= 0) return;
      g.globalCompositeOperation = 'source-over';
      g.drawImage(base, (x / W) * 512, (y / H) * 256, (w / W) * 512, (h / H) * 256, x, y, w, h);
      g.globalCompositeOperation = 'multiply';
      for (const q of l)
        if (q) {
          const kx = q.width / W,
            ky = q.height / H;
          g.drawImage(q, x * kx, y * ky, w * kx, h * ky, x, y, w, h);
        }
      g.globalCompositeOperation = 'source-over';
    },
  };
}
export interface Lit {
  g: THREE.Group;
  /** 0 dark, 1 burning */
  lit: number;
  /** a shadow with wings on the inside of the paper: x, y in centimetres, size, how far the wings are open, angle, strength */
  moth: { x: number; y: number; s: number; open: number; a: number; k: number };
  tex: THREE.CanvasTexture;
  /** call it every frame while it burns or while `moth` moves */
  tick(dt: number, t: number): void;
  dispose(): void;
}
/** the lantern itself, 40 cm high, hanging from (0, 0.3, 0). `art` is what somebody painted; without it the paper is bare */
export function paperLantern(tex: THREE.CanvasTexture, o: { fine?: boolean; wire?: boolean } = {}): Lit {
  const g = new THREE.Group(),
    u = {
      uLit: { value: 0 },
      uFlame: { value: V(0, -0.07, 0) },
      uMoth: { value: new THREE.Vector4(0, 0, 0, 1) },
      uMothB: { value: new THREE.Vector2(0, 0) },
    },
    m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: 0.7 });
  patch(m, { rim: 0.25 });
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'varying vec3 vLP,vLC;varying vec2 vLU;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vLP=position;vLC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vLU=uv;',
      );
    s.fragmentShader =
      `uniform float uLit;uniform vec3 uFlame;uniform vec4 uMoth;uniform vec2 uMothB;varying vec3 vLP,vLC;varying vec2 vLU;
float moth_(){if(uMothB.y<.01)return 0.;vec2 q=vec2((fract(vLU.x-uMoth.x+.5)-.5)*${CW.toFixed(1)},(vLU.y-uMoth.y)*${CH.toFixed(1)})/uMoth.z;
 float c=cos(uMothB.x),s=sin(uMothB.x);q=mat2(c,-s,s,c)*q;float x=abs(q.x)/max(.22,uMoth.w);
 float f=length(vec2(x-.5,q.y-.2-.25*(x-.5))*vec2(1.7,2.7)),h=length(vec2(x-.36,q.y+.24)*vec2(2.4,2.7)),b=length(q*vec2(6.5,1.9));
 return (1.-smoothstep(.62,1.12,min(min(f,h),b)))*uMothB.y;}
` +
      s.fragmentShader
        .replace(
          '#include <emissivemap_fragment>',
          `{vec3 d=vLP-uFlame,rd=normalize(vLP-vLC);float q=length(cross(uFlame-vLC,rd));
 float e=1./(1.+dot(d,d)*21.),hot=exp(-q*q*210.),rb=smoothstep(0.,.1,abs(fract(vLU.y*${RIBS}.+.5)-.5));
 vec3 pa=diffuseColor.rgb;totalEmissiveRadiance=pa*pa*vec3(2.05,.88,.24)*uLit*(.13+.8*e*e+.95*hot)*(.62+.38*rb)*(1.-.86*moth_());}`,
        )
        /* what it throws on the table must not light it from outside as well */
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse*=1.-.8*min(1.,uLit);');
  };
  m.customProgramCacheKey = () => key + 'lantern';
  const body = new THREE.Mesh(shell(o.fine ? 60 : 28, o.fine ? 4 : 2), m);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const b = new Builder();
  b.use(mat('wood', { rough: 0.7 }), '#5a3a22');
  for (const s of [-1, 1])
    b.tube(
      Array.from({ length: 25 }, (_, i) => [Math.sin((i / 24) * TAU) * 0.056, s * HH, Math.cos((i / 24) * TAU) * 0.056]),
      0.0042,
      6,
      false,
    );
  b.box(0, -HH - 0.004, 0, 0.11, 0.006, 0.016);
  if (o.wire !== false) {
    b.use(mat(null, { rough: 0.4, metal: 0.7, key: 'lantwire' }), '#3a332b');
    b.tube(
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * PI;
        return [Math.cos(a) * 0.056, HH + Math.sin(a) * 0.1, 0];
      }),
      0.0016,
      4,
      false,
    );
  }
  b.use(mat(null, { rough: 0.6, key: 'tallow' }), '#efe3c0');
  b.cyl(0, -HH, 0, 0.014, 0.013, 0.07, 10);
  b.build(g);
  const L: Lit = {
    g,
    lit: 0,
    moth: { x: CW / 2, y: CH / 2, s: 8, open: 1, a: 0, k: 0 },
    tex,
    tick(_dt, t) {
      const f =
        0.93 + 0.05 * Math.sin(t * 7.1 + g.id) + 0.04 * Math.sin(t * 17.3 + g.id * 2) - 0.12 * Math.pow(Math.max(0, Math.sin(t * 0.83 + g.id)), 40);
      u.uLit.value = L.lit * f;
      u.uFlame.value.set(0.006 * Math.sin(t * 3.1), -0.07 + 0.004 * Math.sin(t * 5.7), 0.006 * Math.cos(t * 2.3));
      const q = L.moth;
      u.uMoth.value.set(q.x / CW, 1 - q.y / CH, q.s, q.open);
      u.uMothB.value.set(q.a, q.k);
    },
    dispose() {
      m.dispose();
      g.traverse((x: any) => x.geometry?.dispose());
    },
  };
  L.tick(0, 0);
  return L;
}

// ---------------------------------------------------------------- the game
export interface Painted {
  /** the paint alone, unrolled, on nothing: give it to hangLantern(), or keepLantern() it for another day */
  art: HTMLCanvasElement;
  /** the name that was pencilled on it */
  name: string;
  /** how much of the pencil has been gone over, 0 to 1 (1 when there was nothing to go over) */
  named: number;
  /** which pots were used, in order */
  pots: string[];
  /** how much of the paper has paint on it, 0 to 1 */
  full: number;
  /** there is something on the back as well */
  round: boolean;
  /** what became of the drop that fell: left as it was, or made into something */
  blot: 'left' | 'used' | null;
  drips: number;
  secs: number;
}
export interface LanternOpts {
  /** pencilled on the paper, to be gone over with the brush. Without it the paper is bare */
  name?: string;
  /** a small pencil drawing on the back: one of SKETCHES, or strokes of your own */
  sketch?: string | null;
  pots?: Pot[];
  /** false: nobody lights it, "Done" ends it */
  light?: boolean;
  /** what the slip beside the matches says */
  label?: string;
  /** something is on it already */
  art?: HTMLCanvasElement | null;
  /** a pot has been dipped into: its id, and how often that makes */
  onDip?: (pot: string, n: number) => void;
  /** once: the drop that falls off a brush that was too full. Somebody ought to say something */
  onBlot?: () => void;
  /** the drop has become part of something */
  onSaved?: () => void;
  /** the pencilled name has been gone over */
  onNamed?: () => void;
  /** the lantern has been turned right round for the first time */
  onRound?: () => void;
  onLit?: () => void;
  /** a moth has found it: a lamp that is a lamp */
  onMoth?: () => void;
}
const ON = V(0, 0, 1),
  Y = V(0, 1, 0);
export class Lantern extends Stage<Painted> {
  private pots: Pot[];
  private pot = 0;
  private p = new Painter(E.q.px > 1.2 ? 1536 : 1024);
  private top = layer(this.p.cv.width, this.p.cv.height);
  private tex = new THREE.CanvasTexture(this.top.c);
  private pencil: HTMLCanvasElement | null = null;
  /** points of the pencilled name, and whether the brush has been there */
  private dots: { x: number; y: number; ok: boolean }[] = [];
  private L = paperLantern(this.tex, { fine: true });
  private turnG = new THREE.Group();
  private brush = new THREE.Group();
  private tuft!: THREE.Mesh;
  private match = new THREE.Group();
  private flame = halo('#ffc060', 0.09, 0);
  private dish: THREE.Mesh[] = [];
  private jars: { p: THREE.Vector3; id: string }[] = [];
  /** the matches, and how much they still rattle */
  private book: THREE.Group | null = null;
  private rattle = 0;
  private proxy = new THREE.Mesh(shell(28, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  private rig = { e: V(0, 0.07, 0.9), l: V(0, -0.045, 0), s: 0.4 };
  private a = 0.35;
  private va = 0;
  private wob = 0;
  private vw = 0;
  private seen = 0;
  private tip = V(0.16, 0.05, 0.2);
  private dir = V(0.5, -0.45, 0.75).normalize();
  private painting = false;
  /** where the brush was on the paper a moment ago */
  private last: { x: number; y: number } | null = null;
  private spin = false;
  private phase: 'paint' | 'match' | 'lit' = 'paint';
  private pt = 0;
  private over: { x: number; y: number; w: THREE.Vector3 } | null = null;
  private near = -1;
  private used: string[] = [];
  private dips = 0;
  private spot: { x: number; y: number; k: number } | null = null;
  private blot: 'left' | 'used' | null = null;
  private wantBlot = false;
  private named = false;
  private once = new Set<string>();
  private secs = 0;
  private ticks = 0;
  private rub = new Rub((d, t, v) => A.nz(d, t, 0.075, 0.12 + 0.3 * v, { f: lerp(1500, 3300, v), q: 0.7, a: 0.02 }), 0.04);
  private scratch = new Rub((d, t, v) => A.nz(d, t, 0.05, 0.12 + 0.24 * v, { f: lerp(2600, 5200, v), q: 1.2, a: 0.008 }), 0.035);
  private todo: { l: Stroke[]; c: number }[] = [];
  private botD = 0;
  constructor(public o: LanternOpts = {}) {
    super();
    this.pots = o.pots ?? POTS;
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.wrapS = THREE.RepeatWrapping;
    const end = o.light === false ? 'Done' : 'Light it';
    this.help =
      E.input.dev === 'touch'
        ? [
            ['Drag', 'Paint'],
            ['Tap', 'A pot of paint'],
            ['Drag beside it', 'Turn it'],
          ]
        : [
            ['use', 'Paint'],
            ['alt', 'Next pot'],
            ['act', end],
          ];
    this.cv.style.cursor = 'none';
    this.soft = 1;
    this.fov = 40;
  }
  protected build() {
    const o = this.o,
      root = this.root,
      b = new Builder();
    root.matrixAutoUpdate = false;
    // ---- table, a sheet of old newspaper, a turning stand
    b.use(mat('plank', { rough: 0.7 }), '#8a6038');
    b.box(0, -0.29, -0.25, 2.6, 0.04, 1.5);
    b.build(root);
    const news = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.54),
      new THREE.MeshStandardMaterial({ map: (this.news = new THREE.CanvasTexture(oldNews())), roughness: 0.95 }),
    );
    this.news.colorSpace = THREE.SRGBColorSpace;
    news.rotation.set(-PI / 2, 0, 0.09);
    news.position.set(0.02, -0.2488, 0.03);
    news.receiveShadow = true;
    root.add(news);
    const st = new Builder();
    st.use(mat('wood', { rough: 0.55 }), '#7a4a2a');
    st.lathe(
      0,
      -0.25,
      0,
      [
        [0.0, 0],
        [0.1, 0.0],
        [0.1, 0.012],
        [0.055, 0.018],
      ],
      30,
    );
    st.build(root);
    const pl = new Builder();
    pl.use(mat('wood', { rough: 0.45 }), '#9a6a3c');
    pl.cyl(0, -0.231, 0, 0.142, 0.142, 0.013, 44);
    pl.sphere(0, -0.2245, 0.132, 0.006, 0.0085, 0.006, 8, 6);
    pl.build(this.turnG);
    this.L.g.position.y = 0;
    this.turnG.add(this.L.g, this.proxy);
    this.proxy.visible = false;
    root.add(this.turnG);
    // ---- pots, a glass of water, matches
    const row = [...this.pots.map((q) => q.id), 'water', 'match'];
    this.jars = row.map((id) => ({ id, p: V() }));
    row.forEach((id, i) => {
      const g = new THREE.Group(),
        q = new Builder();
      if (id === 'match') {
        q.use(mat(null, { rough: 0.7, key: 'mbook' }), '#8c2f24');
        q.push().ry(0.5);
        q.box(0, 0, 0, 0.052, 0.005, 0.044, { r: 0.0015 });
        q.push().t(0, 0.004, -0.022).rx(-0.75);
        q.box(0, 0, -0.021, 0.052, 0.0012, 0.043);
        q.pop();
        q.col('#2a2320');
        q.box(0, 0.0052, 0.019, 0.05, 0.0006, 0.005);
        for (let k = 0; k < 10; k++) {
          q.col('#e8d8b0');
          q.box(-0.021 + k * 0.0046, 0.005, -0.006, 0.0026, 0.0016, 0.028);
          q.col('#b0341f');
          q.box(-0.021 + k * 0.0046, 0.0048, -0.0215, 0.0032, 0.0026, 0.006, { r: 0.001 });
        }
        q.pop();
      } else {
        q.use(mat(null, { rough: 0.06, metal: 0, transparent: true, opacity: 0.13, key: 'jam' }), '#cfe0d8');
        q.cyl(0, 0, 0, 0.027, 0.027, 0.054, 20, { cap: false });
        q.tube(
          Array.from({ length: 21 }, (_, k) => [Math.sin((k / 20) * TAU) * 0.027, 0.054, Math.cos((k / 20) * TAU) * 0.027]),
          0.0016,
          5,
          false,
        );
        if (id === 'water') {
          q.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.5, key: 'jamwater' }), '#9ab0a4');
          q.cyl(0, 0.001, 0, 0.025, 0.025, 0.037, 18);
          q.use(mat('wood', { rough: 0.5 }), '#6a4424');
          q.bar(-0.004, 0.004, 0.004, 0.052, 0.138, 0.03, 0.0028);
          q.use(mat(null, { rough: 0.35, metal: 0.8, key: 'ferr' }), '#c8b48a');
          q.bar(-0.004, 0.004, 0.004, 0.0072, 0.031, 0.0093, 0.0034);
        } else {
          const c = this.pots[i].c,
            m = new THREE.Mesh(
              new THREE.CylinderGeometry(0.0252, 0.0252, 0.034, 20),
              new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, envMapIntensity: 1.2 }),
            );
          m.position.y = 0.0185;
          this.dish.push(m);
          g.add(m);
          q.use(mat(null, { rough: 0.3 }), c);
          q.box(0.0262, 0.036, 0.004, 0.0016, 0.019, 0.006, { r: 0.0007 });
        }
      }
      q.build(g);
      g.userData.i = i;
      g.name = 'jar';
      root.add(g);
      if (id === 'match') this.book = g;
    });
    // ---- brush
    const br = new Builder();
    br.use(mat('wood', { rough: 0.4 }), '#c89a5a');
    br.tube(
      [
        [0, 0.05, 0],
        [0, 0.11, 0],
        [0, 0.24, 0],
      ],
      (t) => lerp(0.0052, 0.0028, t),
      8,
    );
    br.use(mat(null, { rough: 0.35, metal: 0.8, key: 'ferr' }), '#c8b48a');
    br.cyl(0, 0.026, 0, 0.0056, 0.0056, 0.027, 12);
    br.build(this.brush);
    this.tuft = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          [0.0002, 0],
          [0.0026, 0.0035],
          [0.0049, 0.011],
          [0.0056, 0.019],
          [0.005, 0.027],
        ].map((q) => new THREE.Vector2(q[0], q[1])),
        12,
      ),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    );
    this.brush.add(this.tuft);
    root.add(this.brush);
    const mb = new Builder();
    mb.use(mat('wood', { rough: 0.8 }), '#e8d8b0');
    mb.box(0, 0, 0, 0.0028, 0.055, 0.0018);
    mb.use(mat(null, { rough: 0.9 }), '#3a2018');
    mb.sphere(0, 0.056, 0, 0.0026, 0.0038, 0.0026, 8, 6);
    mb.build(this.match);
    this.flame.position.set(0, 0.066, 0);
    this.match.add(this.flame);
    this.match.visible = false;
    root.add(this.match);
    // ---- pencil
    if (o.name || o.sketch) {
      const [c, g] = canvas(this.p.cv.width, this.p.cv.height),
        s = this.p.s,
        l = o.name ? lettering(o.name) : [],
        d = o.sketch ? drawing(o.sketch, o.name ? 2 : CW / 2, CH / 2 + 1, 17) : [];
      g.scale(s, s);
      ink(g, l, 0, 0, { tool: 'pencil', w: 0.3, col: '#4a4850', alpha: 0.85 });
      for (const x of [0, CW]) ink(g, d, x, 0, { tool: 'pencil', w: 0.28, col: '#4a4850', alpha: 0.75 });
      this.pencil = c;
      for (const q of l) {
        let left = 0;
        for (let i = 0; i < q.length; i += 2) {
          left -= i ? Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]) : 0;
          if (left <= 0) {
            this.dots.push({ x: q[i], y: q[i + 1], ok: false });
            left = 0.7;
          }
        }
      }
      this.todo = [
        { l, c: 0 },
        { l: d, c: Math.min(3, this.pots.length - 1) },
      ];
    } else
      this.todo = [
        { l: drawing('moth', CW / 2, CH / 2, 17), c: 0 },
        { l: drawing('wave', CW / 2 + 20, CH / 2 + 6, 13), c: 2 },
      ];
    if (o.art) this.p.g.drawImage(o.art, 0, 0, this.p.cv.width, this.p.cv.height);
    this.p.onRun = () => this.say('drip');
    this.top.draw([this.pencil, this.p.cv]);
    this.tex.needsUpdate = true;
    this.p.c = this.pots[0].c;
    this.p.dip(this.p.c);
    this.wash();
    A.sfx('paper', { v: 0.5 });
  }
  private news!: THREE.CanvasTexture;
  protected sweep() {
    this.tex.dispose();
    this.news?.dispose();
    this.L.dispose();
    (this.tuft?.material as THREE.Material)?.dispose();
    for (const d of this.dish) (d.material as THREE.Material).dispose();
  }
  protected layout() {
    const tall = upright();
    this.rig.e.z = tall ? this.fit(0.44, 0.7) + 0.12 : 0.93;
    this.rig.e.y = tall ? 0.15 : 0.11;
    this.rig.l.y = tall ? -0.075 : -0.052;
    this.rig.s = 0.36 / this.rig.e.z;
    const z = tall ? 0.17 : 0.155,
      half = Math.tan((this.fov * PI) / 360) * (this.rig.e.z - z) * (this.W / this.H),
      n = this.jars.length,
      gap = Math.min(0.086, (half * 2 - 0.075) / (n - 1));
    this.root.children
      .filter((c) => c.name === 'jar')
      .forEach((g, i) => {
        const x = (i - (n - 1) / 2) * gap + (tall ? 0 : i > n - 3 ? 0.05 : -0.05);
        g.position.set(x, -0.25, z + 0.012 * Math.sin(i * 2.4));
        this.jars[i].p.copy(g.position).setY(-0.21);
      });
  }
  /** the brush shows what is in it */
  private wash() {
    const m = this.tuft.material as THREE.MeshStandardMaterial;
    m.color.set('#b89a72').lerp(new THREE.Color(this.p.c), 0.25 + 0.75 * smooth(0, 0.5, this.p.load));
  }
  private first(k: string, f?: () => void) {
    if (this.once.has(k)) return;
    this.once.add(k);
    f?.();
  }
  private say(what: 'dip' | 'drip' | 'tick' | 'strike' | 'puff' | 'wood') {
    snd({}, (d, t) => {
      if (what === 'dip') {
        A.nz(d, t, 0.05, 0.28, { f: 900, to: 420, q: 1.6 });
        for (let i = 0; i < 3; i++) A.osc(d, t + 0.05 + i * 0.045 + Math.random() * 0.03, 380 + Math.random() * 260, 0.06, 0.12, { to: 900 });
        A.osc(d, t + 0.23, 2900 + Math.random() * 300, 0.16, 0.05);
        A.osc(d, t + 0.31, 3100, 0.12, 0.035);
      } else if (what === 'drip') {
        A.osc(d, t, 620, 0.06, 0.16, { to: 1300 });
        A.nz(d, t + 0.03, 0.05, 0.14, { f: 1900, q: 1.2 });
      } else if (what === 'tick') {
        A.nz(d, t, 0.012, 0.16, { f: 1500 + Math.random() * 500, q: 2.4 });
        A.osc(d, t, 210, 0.03, 0.09, { to: 120, w: 'triangle' });
      } else if (what === 'strike') {
        A.nz(d, t, 0.24, 0.42, { f: 2600, to: 5200, q: 0.8, a: 0.05 });
        A.nz(d, t + 0.2, 0.55, 0.5, { k: 'pink', f: 900, to: 380, q: 0.6, a: 0.03 });
      } else if (what === 'puff') {
        A.nz(d, t, 0.5, 0.34, { k: 'pink', ty: 'lowpass', f: 700, to: 240, a: 0.12 });
        A.osc(d, t + 0.05, 92, 0.5, 0.16, { to: 62, a: 0.1 });
      } else {
        A.osc(d, t, 260, 0.05, 0.2, { to: 130, w: 'triangle' });
        A.nz(d, t, 0.03, 0.2, { f: 1100, q: 1.2 });
      }
    });
  }
  private dip(i: number) {
    this.pot = i;
    const q = this.pots[i];
    this.p.dip(q.c);
    if (!this.used.includes(q.id)) this.used.push(q.id);
    this.dips++;
    this.say('dip');
    this.o.onDip?.(q.id, this.dips);
    /* the first time the brush comes back from a pot it carries a little too much */
    if (!this.blot && !this.spot && this.p.way > 14) this.wantBlot = true;
  }
  private finish() {
    if (this.phase !== 'paint') return;
    /* nothing on the paper yet: whoever did that by mistake hears the matches rattle, once, and nothing is lost */
    if (!this.bot && this.p.way < 4 && !this.o.art && !this.once.has('rattle')) {
      this.first('rattle');
      this.rattle = 1;
      snd({ v: 1.7 }, (d, t) => {
        for (let i = 0; i < 5; i++) A.nz(d, t + i * 0.055 + Math.random() * 0.02, 0.02, 0.24 - i * 0.03, { f: 2700 + Math.random() * 900, q: 1.8 });
      });
      return;
    }
    this.painting = this.spin = false;
    this.p.up();
    this.pt = 0;
    if (this.o.light === false) {
      this.phase = 'lit';
      this.say('wood');
      this.win(this.result(), 0.7);
      return;
    }
    this.phase = 'match';
    this.say('dip');
  }
  private result(): Painted {
    const c = this.p.covered(),
      [a, g] = canvas(1024, Math.round((1024 * CH) / CW));
    g.drawImage(this.p.cv, 0, 0, a.width, a.height);
    return {
      art: a,
      name: this.o.name ?? '',
      named: this.dots.length ? this.dots.filter((d) => d.ok).length / this.dots.length : 1,
      pots: this.used.length ? this.used : [this.pots[0].id],
      full: c.all,
      round: c.far > 0.012,
      blot: this.blot,
      drips: this.p.drips,
      secs: this.secs,
    };
  }
  /** centimetres on the paper under this place of the sheet, on the side that faces us */
  private touch(x: number, y: number) {
    const h = this.ray(x, y).intersectObject(this.proxy, false)[0];
    return h?.uv ? { x: h.uv.x * CW, y: (1 - h.uv.y) * CH, w: h.point } : null;
  }
  private mark(x: number, y: number) {
    let n = 0;
    for (const d of this.dots) {
      if (!d.ok && Math.abs(d.y - y) < 1.15 && Math.abs(d.x - x) < 1.15) d.ok = true;
      if (d.ok) n++;
    }
    if (!this.named && this.dots.length && n > this.dots.length * 0.86) {
      this.named = true;
      A.sfx('check', { v: 0.6 });
      this.o.onNamed?.();
    }
    const s = this.spot;
    if (s && this.blot === 'left' && Math.hypot(s.x - x, s.y - y) < 3.4 && (s.k += 1) > 14) {
      this.blot = 'used';
      this.o.onSaved?.();
    }
  }
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    const i = E.input;
    this.steer(dt, Math.min(this.W, this.H) * 0.62);
    if (this.phase === 'paint') this.paint(dt);
    else if (this.phase === 'match') this.lightUp();
    else if (!this.ended) this.glowing(dt);
    this.p.tick(dt);
    // ---- the stand turns, and has some weight
    if (i.wheel) this.va += i.wheel * 1.1;
    const was = this.a;
    this.a += this.va * dt;
    this.va = damp(this.va, 0, this.spin ? 9 : 2.6, dt);
    this.seen += Math.abs(this.a - was);
    if (this.seen > PI * 0.9) this.first('round', this.o.onRound);
    if (Math.abs((this.ticks += this.a - was)) > 0.21) {
      this.ticks = 0;
      this.say('tick');
    }
    this.vw += (-this.wob * 60 - this.vw * 4 + this.va * 0.4) * dt;
    this.wob += this.vw * dt;
    if (E.draw && this.p.dirty) {
      const d = this.p.dirty;
      this.top.draw([this.pencil, this.p.cv], d);
      this.p.dirty = null;
      this.tex.needsUpdate = true;
    }
    this.L.tick(dt, this.t);
  }
  private paint(dt: number) {
    const i = E.input;
    if (this.bot) return this.robot(dt);
    if (i.hit.has('alt')) {
      this.dip((this.pot + 1) % this.pots.length);
      this.brushTo(this.jars[this.pot].p, true);
    }
    if (i.hit.has('act')) return this.finish();
    /* a finger hides what it touches, so the brush is a little above it */
    const lift = i.dev === 'touch' && this.held ? 30 : 0,
      h = this.touch(this.cx, this.cy - lift);
    this.over = h;
    this.near = -1;
    if (!this.painting && !this.spin) {
      const reach = i.dev === 'touch' ? 40 : 34;
      let best = reach;
      this.jars.forEach((j, n) => {
        const [x, y] = this.onSheet(this.root.localToWorld(V().copy(j.p))),
          d = Math.hypot(x - this.cx, y - this.cy);
        if (d < best) {
          best = d;
          this.near = n;
        }
      });
    }
    if (this.hit && !this.painting && !this.spin) {
      const j = this.near >= 0 ? this.jars[this.near].id : '';
      if (j === 'match') return this.finish();
      if (j === 'water') {
        this.p.load = 0;
        this.say('dip');
      } else if (this.near >= 0) this.dip(this.near);
      else if (h) this.stroke(h);
      else this.spin = true;
    }
    if (this.painting && this.on) {
      const pts = this.trail.length ? this.trail.slice(-24) : [[this.cx, this.cy]];
      let d = 0;
      pts.forEach(([x, y]) => {
        const q = this.touch(x, y - lift),
          was = this.last;
        if (!q) return;
        if (was) d += Math.hypot(wrapC(q.x - was.x), q.y - was.y);
        this.last = q;
        const p = this.keys ? this.pull(q) : q;
        this.p.to(p.x, p.y, dt / pts.length);
        this.mark(p.x, p.y);
      });
      const v = clamp(d / Math.max(dt, 0.004) / 45);
      (this.p.load > 0.12 ? this.rub : this.scratch).tick(dt, v);
      this.wash();
    }
    if (this.off || !this.on) {
      if (this.painting) this.p.up();
      this.painting = this.spin = false;
    }
    if (this.spin) {
      this.va = lerp(this.va, clamp((this.dx / Math.max(dt, 0.004)) * 0.0062, -9, 9), 0.5);
      if (this.hit) this.say('wood');
    } else if (h) {
      /* push against the side and it comes round to meet you */
      const q = V().copy(h.w);
      this.root.worldToLocal(q);
      const e = q.x / Math.max(0.09, rad(q.y)),
        k = smooth(0.6, 0.97, Math.abs(e)) * (this.painting ? 1.15 : 0.7);
      if (k > 0) this.va = damp(this.va, -Math.sign(e) * k, 5, dt);
    }
    // ---- a drop falls from the brush, once: when it comes back full from a pot, or on the way from one letter to the next
    if (!this.blot && !this.spot && this.p.way > 30) this.wantBlot = true;
    if (this.wantBlot && h && !this.painting && this.p.load > 0.4) this.drop(h);
  }
  private stroke(h: { x: number; y: number }) {
    this.painting = true;
    this.last = h;
    if (!this.used.includes(this.pots[this.pot].id)) this.used.push(this.pots[this.pot].id);
    const p = this.keys ? this.pull(h) : h;
    this.p.down(p.x, p.y);
    this.mark(p.x, p.y);
    this.vw += 0.05 * (Math.random() < 0.5 ? 1 : -1);
  }
  /** a stick is clumsier than a hand: let the pencil line help a little */
  private pull(h: { x: number; y: number }) {
    let b = 2.1,
      n: { x: number; y: number } | null = null;
    for (const d of this.dots) {
      if (d.ok) continue;
      const q = Math.hypot(d.x - h.x, d.y - h.y);
      if (q < b) {
        b = q;
        n = d;
      }
    }
    return n ? { x: lerp(h.x, n.x, 0.6), y: lerp(h.y, n.y, 0.6) } : h;
  }
  private drop(h: { x: number; y: number }) {
    this.wantBlot = false;
    /* where there is the most room */
    let best = -1,
      at = { x: h.x, y: h.y };
    const r = rng(Math.round(h.x * 13));
    for (let k = 0; k < 14; k++) {
      const x = h.x + r.r(-9, 9),
        y = clamp(h.y + r.r(1, 11), CH * 0.2, CH * 0.84);
      let d = 9;
      for (const q of this.dots) d = Math.min(d, Math.hypot(q.x - x, q.y - y));
      if (d > best) {
        best = d;
        at = { x, y };
      }
    }
    this.spot = { ...at, k: 0 };
    this.blot = 'left';
    this.p.blot(at.x, at.y, 0.78);
    this.p.run(at.x, at.y + 0.5, 0.42, 2.2);
    this.p.load = Math.min(this.p.load, 0.86);
    this.say('drip');
    this.o.onBlot?.();
  }
  private brushTo(p: THREE.Vector3, now = false) {
    if (now) this.tip.copy(p).setY(p.y - 0.02);
  }
  /** strike, reach in at the top, and wait for it to catch */
  private lightUp() {
    const t = this.pt;
    if (t > 0.45) this.first('strike', () => this.say('strike'));
    if (t > 1.75 || (t > 1.1 && this.hit)) {
      this.first('puff', () => this.say('puff'));
      this.phase = 'lit';
      this.pt = 0;
      this.o.onLit?.();
      if (this.quick) this.win(this.result(), 0);
    }
  }
  private glowing(dt: number) {
    const t = this.pt,
      m = this.L.moth;
    this.L.lit = clamp(io(t / 1.9) * (1 + 0.25 * Math.exp(-t * 2) * Math.sin(t * 23)), 0, 1.1);
    if (this.on) this.va = lerp(this.va, clamp((this.dx / Math.max(dt, 0.004)) * 0.0062, -9, 9), 0.4);
    // ---- and something with wings finds its way in
    if (t > 1.7) {
      this.first('moth', () => {
        A.sfx('moth', { v: 1.2 });
        this.o.onMoth?.();
      });
      const q = t - 1.7,
        rest = smooth(2.3, 3.4, q),
        front = CW / 2 - (this.a / TAU) * CW;
      m.k = smooth(0, 0.35, q) * 0.95;
      m.x = front + lerp(13 * Math.sin(q * 2.9) + 6 * Math.sin(q * 7.7), 9, rest);
      m.y = CH / 2 + lerp(9 * Math.sin(q * 4.3 + 1) + 3 * Math.sin(q * 11), -11, rest);
      m.s = lerp(11 + 3.5 * Math.sin(q * 3.7), 6.4, rest);
      m.open = lerp(0.3 + 0.7 * Math.abs(Math.sin(q * 27)), 0.72 + 0.28 * Math.sin(q * 1.6), rest);
      m.a = lerp(Math.sin(q * 5) * 0.9, 0.35, rest);
    }
    if ((this.hit && t > 1.6) || t > 7.5) this.win(this.result(), 0.35);
  }
  // ---- the test player goes over the pencil, turns it, draws on the back and lights it
  private robot(dt: number) {
    const job = this.todo[0];
    let left = Math.max(dt, 0.001) * (this.quick ? 1500 : 38);
    if (!job) return this.finish();
    if (!job.l.length) {
      this.todo.shift();
      this.p.up();
      return;
    }
    if (!this.painting || this.pot !== job.c) {
      if (this.pot !== job.c || this.p.load < 0.3) this.dip(job.c);
      this.painting = true;
      this.botD = 0;
      const s = job.l[0];
      this.p.up();
      this.p.down(s[0], s[1]);
    }
    const s = job.l[0],
      L = length(s);
    let x = s[0],
      y = s[1],
      d = 0;
    const to = this.botD + left;
    for (let k = 2; k < s.length; k += 2) {
      d += Math.hypot(s[k] - s[k - 2], s[k + 1] - s[k - 1]);
      if (d <= this.botD) continue;
      if (d > to) break;
      x = s[k];
      y = s[k + 1];
      this.p.to(x, y, Math.max(dt, 0.02) * 0.4);
      this.mark(((x % CW) + CW) % CW, y);
      left = 0;
    }
    this.botD = to;
    this.a = damp(this.a, wrapA(PI - (x / CW) * TAU) + Math.round((this.a - wrapA(PI - (x / CW) * TAU)) / TAU) * TAU, this.quick ? 60 : 4, dt);
    const [r0, yy] = LINE.at(1 - y / CH),
      a = (x / CW - 0.5) * TAU + this.a;
    this.tip.set(Math.sin(a) * r0, yy, Math.cos(a) * r0);
    this.over = { x, y, w: this.root.localToWorld(V().copy(this.tip)) };
    this.wash();
    if (this.wantBlot) this.drop({ x: ((x % CW) + CW) % CW, y });
    if (this.botD > L) {
      job.l.shift();
      this.painting = false;
      this.p.up();
      if (this.p.load < 0.35 && job.l.length) this.dip(job.c);
    }
  }
  protected pose(dt: number) {
    const root = this.root,
      c = E.cam,
      { e, l, s } = this.rig,
      up = (1 - back(clamp(this.t / 0.65), 1)) * -0.5;
    // ---- keep the whole table in front of the lens, whatever the lens is doing
    c.fov = this.fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    M1.lookAt(e, l, Y).setPosition(e).invert();
    root.matrix
      .copy(c.matrixWorld)
      .multiply(M2.makeScale(s, s, s))
      .multiply(M1)
      .multiply(M2.makeTranslation(0, up, 0));
    root.updateMatrixWorld(true);
    this.focus = (e.z - 0.12) * s;
    this.range = 0.2;
    this.rattle = Math.max(0, this.rattle - dt * 2.6);
    if (this.book) this.book.rotation.y = 0.16 * this.rattle * Math.sin(this.t * 62);
    this.turnG.rotation.y = this.a;
    this.L.g.rotation.z = this.wob * 0.16;
    // ---- brush, or match
    const lit = this.L.lit,
      j = this.near >= 0 ? this.jars[this.near] : null;
    let to = V(),
      d = V(0.42, -0.4, 0.82);
    if (this.phase !== 'paint') {
      const w = this.jars[this.jars.length - 2].p;
      to.copy(w).setY(w.y - 0.015);
      d.set(0.36, 1, 0.3);
    } else if (this.bot) to.copy(this.tip);
    else if (j) {
      to.copy(j.p).setY(j.p.y + (this.on && j.id !== 'match' ? -0.018 : 0.016));
      d.set(0.32, 1, 0.22);
    } else if (this.over) {
      root.worldToLocal(to.copy(this.over.w));
      if (!this.painting) {
        ON.set(to.x, 0, to.z).normalize();
        to.addScaledVector(ON, 0.014);
      }
    } else {
      const q = this.plane(root.localToWorld(V(0, 0, 0.14)), c.getWorldDirection(V()));
      if (q) root.worldToLocal(to.copy(q));
      to.y = Math.max(to.y, -0.225);
    }
    this.tip.lerp(to, 1 - Math.exp(-(this.painting ? 60 : 16) * dt));
    this.dir.lerp(d.normalize(), 1 - Math.exp(-9 * dt)).normalize();
    this.brush.position.copy(this.tip);
    this.brush.quaternion.setFromUnitVectors(Y, this.dir);
    this.brush.rotateY(this.t * 0.2);
    this.match.visible = this.phase === 'match' || (this.phase === 'lit' && this.pt < 0.5 && !this.ended);
    if (this.match.visible) {
      const t = this.phase === 'match' ? this.pt : 1.75 + this.pt,
        m = this.jars[this.jars.length - 1].p,
        k = io((t - 0.75) / 0.8);
      to.set(m.x, m.y - 0.02, m.z);
      this.match.position.lerpVectors(to, V(0.035, 0.17, 0.05), k);
      this.match.position.y += 0.1 * Math.sin(PI * k);
      this.match.rotation.set(lerp(-0.4, -0.2, k), 0, lerp(-0.7, 2.2, k) + (t < 0.45 ? 0 : 0.05 * Math.sin(t * 40)));
      const f = smooth(0.45, 0.62, t) * (1 - smooth(1.9, 2.2, t));
      (this.flame.material as THREE.SpriteMaterial).opacity = f;
      this.flame.scale.setScalar((0.05 + 0.05 * Math.exp(-(t - 0.5) * 5) + 0.006 * Math.sin(t * 31)) * 1);
    }
    // ---- light: a soft lamp over the shoulder, then the lantern itself
    const F = E.pool.face,
      k = E.pool.faceK,
      /* the nearer the table is held to the lens, the nearer its lamps are to it */
      near = Math.pow(s / 0.39, 1.8);
    root.localToWorld(F.p.set(-0.42, 0.42, 0.62));
    F.i = (0.2 + 0.2 * k) * lerp(1, 0.16, smooth(0, 1, lit)) * smooth(0, 0.4, this.t) * near;
    F.r = 1.6;
    this.lampL ??= this.light(V(), '#ff9a3c', 0, 1.2, 9);
    root.localToWorld(this.lampL.p.set(0, -0.1, 0.25));
    const mf = this.match.visible ? (this.flame.material as THREE.SpriteMaterial).opacity * 0.12 : 0;
    this.lampL.i = (lit * 0.17 * (0.94 + 0.06 * Math.sin(this.t * 13)) + mf) * near;
    if (mf > lit * 0.17) this.lampL.p.copy(root.localToWorld(V().copy(this.match.position)));
    this.dim = damp(this.dim, this.phase === 'lit' && !this.ended ? 0.62 : 1, 2.2, dt);
  }
  private lampL: LightDef | null = null;
  private dim = 1;
  draw(g: G) {
    this.foot(g, 0.5);
    if (this.dim < 0.995) {
      /* the room steps back when the lantern is lit */
      const [x, y] = this.onSheet(this.root.localToWorld(V(0, -0.02, 0))),
        q = g.createRadialGradient(x, y, this.H * 0.26, x, y, Math.max(this.W, this.H) * 0.72);
      q.addColorStop(0, 'rgba(8,6,10,0)');
      q.addColorStop(1, `rgba(8,6,10,${0.9 * (1 - this.dim) * 1.6})`);
      g.fillStyle = q;
      g.fillRect(0, 0, this.W, this.H);
    }
    if (this.phase !== 'paint' || this.t < 0.7) return;
    const m = this.jars[this.jars.length - 1],
      [mx, my] = this.onSheet(this.root.localToWorld(V().copy(m.p))),
      ready = smooth(8, 20, this.p.way),
      hot = this.near === this.jars.length - 1 || this.rattle > 0;
    if (ready > 0 || hot)
      slip(g, this.o.label ?? (this.o.light === false ? 'Done' : 'Light it'), clamp(mx, 64, this.W - 64), my - 52, {
        a: Math.max(ready * 0.9, hot ? 1 : 0),
        size: hot ? 19 : 17,
        rot: 0.03,
      });
  }
}
const M1 = new THREE.Matrix4(),
  M2 = new THREE.Matrix4();
const wrapC = (d: number) => (d > CW / 2 ? d - CW : d < -CW / 2 ? d + CW : d);
/** what the table is covered with: last week's paper, as far as anybody can read it */
let newsC: HTMLCanvasElement | null = null;
function oldNews() {
  if (newsC) return newsC;
  const [c, g] = canvas(1024, 708),
    r = rng(1951);
  g.drawImage(paper('#d9cfb4', 512, 354, { seed: 8, old: 0.8 }), 0, 0, 1024, 708);
  g.fillStyle = '#2c2822';
  g.textAlign = 'center';
  g.font = '700 58px Caprasimo,Georgia,serif';
  g.fillText('The Marrow Current', 512, 70);
  g.fillRect(40, 92, 944, 3);
  g.font = '700 34px Overpass,sans-serif';
  g.textAlign = 'left';
  g.fillText('LANTERNS UP FRIDAY, RAIN OR NO RAIN', 44, 140);
  g.font = '700 22px Overpass,sans-serif';
  g.fillText('Lake lowest since the gates', 700, 180);
  g.fillText('Lost: one glove, left', 700, 462);
  g.fillStyle = '#b7ab8e';
  g.fillRect(360, 166, 310, 210);
  g.fillStyle = '#8d8269';
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.arc(385 + i * 33, 230 + 22 * Math.sin(i * 0.9), 13, 0, TAU);
    g.fill();
  }
  g.fillRect(360, 330, 310, 46);
  g.fillStyle = 'rgba(44,40,34,.62)';
  for (const [x, y, w, n] of [
    [44, 170, 290, 34],
    [360, 398, 310, 18],
    [700, 200, 284, 14],
    [700, 484, 284, 13],
  ])
    for (let i = 0; i < n; i++) g.fillRect(x, y + i * 15, w * (i % 7 === 6 ? r.r(0.3, 0.8) : r.r(0.95, 1)), 4.5);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = r.pick(['#231b1e', '#b0341f', '#1d6c6c', '#d98a1c']);
    g.globalAlpha = r.r(0.5, 0.9);
    g.beginPath();
    g.ellipse(r() * 1024, 300 + r() * 400, r.r(2, 9), r.r(2, 8), r() * 3, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  return (newsC = c);
}

// ---------------------------------------------------------------- next day, in the street
/** paint on paper as a texture for paperLantern(), or for anything else that is unrolled the same way */
export function lanternTexture(art: HTMLCanvasElement | null) {
  const W = art ? Math.min(1024, art.width) : 512,
    l = layer(W, Math.round((W * CH) / CW)),
    t = new THREE.CanvasTexture(l.c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  const draw = () => {
    l.draw([art]);
    t.needsUpdate = true;
  };
  draw();
  /* one that is still being fetched from the shoebox comes in a moment later */
  (art as any)?.whenReady?.then(draw);
  return t;
}
/**
 * Hang a painted lantern in the level that is open: `at` is where its middle is. It burns, flickers and sways a little.
 * `side`: which way the name looks (0 = +z). Returns the lantern and the light in it
 */
export function hangLantern(
  w: World,
  at: THREE.Vector3 | number[],
  art: HTMLCanvasElement | null,
  o: { side?: number; size?: number; lit?: boolean; cord?: number; light?: number; sway?: number } = {},
) {
  const p = Array.isArray(at) ? V(at[0], at[1], at[2]) : at.clone(),
    L = paperLantern(lanternTexture(art)),
    s = o.size ?? 1,
    hang = new THREE.Group(),
    ph = p.x * 1.7 + p.z;
  hang.position.set(p.x, p.y + 0.3 * s, p.z);
  L.g.position.y = -0.3 * s;
  L.g.scale.setScalar(s);
  L.g.rotation.y = o.side ?? 0;
  hang.add(L.g);
  if (o.cord) {
    const b = new Builder();
    b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712');
    b.bar(0, 0, 0, 0, o.cord, 0, 0.004, 4);
    b.build(hang);
  }
  w.scene.add(hang);
  L.lit = o.lit === false ? 0 : 1;
  const l = o.light === 0 ? null : w.light(p.x, p.y, p.z, '#ffb060', o.light ?? 5, 5, { tag: 'lantern', fl: 'fire', pri: 0.8 });
  w.ups.push((dt, t) => {
    L.tick(dt, t);
    if (l) l.on = L.lit > 0.05;
    const k = (o.sway ?? 1) * 0.05;
    hang.rotation.set(k * Math.sin(t * 0.9 + ph), 0, k * Math.sin(t * 1.23 + ph * 2));
  });
  w.disposables.push(L.tex, L);
  return { lantern: L, light: l, group: hang };
}
/** take one of the plain lanterns off the strings on Lantern Night and hang this one in its place. `k` is its number in w.obj.lanternPos */
export function swapLantern(w: World, k: number, art: HTMLCanvasElement | null, o: Parameters<typeof hangLantern>[3] = {}) {
  const im = w.obj.lanterns as THREE.InstancedMesh | undefined,
    p = (w.obj.lanternPos as THREE.Vector3[] | undefined)?.[k];
  if (!im || !p) throw new Error('no lantern ' + k + ' here');
  im.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
  im.instanceMatrix.needsUpdate = true;
  return hangLantern(w, p, art, { cord: 0.08, light: 0, ...o });
}
const kept = new Map<string, HTMLCanvasElement>();
/** put a painted lantern away for another scene or another day */
export function keepLantern(id: string, p: Painted) {
  const [c, g] = canvas(640, Math.round((640 * CH) / CW));
  g.drawImage(p.art, 0, 0, c.width, c.height);
  kept.set(id, p.art);
  const { name, named, pots, full, round, blot, drips, secs } = p;
  store.set('lantern.' + id, { src: c.toDataURL('image/png'), name, named, pots, full, round, blot, drips, secs });
}
/** what is remembered about it: everything but the drawing. null when the player never painted one */
export const lanternNotes = (id: string): Omit<Painted, 'art'> | null => {
  const q = store.get<any>('lantern.' + id, {});
  return q.src ? q : null;
};
/** the drawing itself. `or`: what hangs there when the player has not painted one */
export function keptLantern(id: string, or: Parameters<typeof lanternArt>[0] = {}): HTMLCanvasElement {
  const have = kept.get(id);
  if (have) return have;
  const q = store.get<any>('lantern.' + id, {});
  if (!q.src) return lanternArt(or);
  const [c, g] = canvas(1024, Math.round((1024 * CH) / CW)),
    im = new Image();
  (c as any).whenReady = new Promise<void>((res) => {
    im.onload = () => {
      g.drawImage(im, 0, 0, c.width, c.height);
      res();
    };
    im.onerror = () => {
      g.drawImage(lanternArt(or), 0, 0, c.width, c.height);
      res();
    };
  });
  im.src = q.src;
  kept.set(id, c);
  return c;
}

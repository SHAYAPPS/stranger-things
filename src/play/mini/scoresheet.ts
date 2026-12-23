// A score sheet of the Saturday league on the overhead projector, and the wall is the screen. One writes names on it in grease pencil. The
// ones she knows she writes herself, letter by letter, with the shadow of her hand as large as a door; the others run on by themselves. The
// ten boxes behind every name stay empty: none of them ever got to bowl.
import * as THREE from 'three';
import { A } from '../../core/audio';
import type { Loop } from '../../core/sound';
import { E } from '../../core/engine';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, rng, smooth, PI, V } from '../../core/util';
import { Stage, Rub, paper, snd, io, back, upright, CAP, OV, type G } from './h3-bench';
import { ink, write, type Written } from './h3-hand';

// ---------------------------------------------------------------- the sheet: 2048 by 1254, two halves with eighteen lines each
const W = 2048,
  H = 1254,
  HALF = 1024,
  TOP = 150,
  RH = 57,
  X0 = 34,
  NAME = 68,
  NW = 452,
  BOX = 37,
  ROWS = 18,
  LAST = TOP + ROWS * RH + 14;
/** the top left corner of a name, in pixels of the whole sheet; line 36 (the thirty-seventh) runs under both halves */
const cell = (i: number) => (i >= ROWS * 2 ? { x: X0 + NAME, y: LAST } : { x: (i < ROWS ? 0 : HALF) + X0 + NAME, y: TOP + (i % ROWS) * RH });
export interface Named {
  name: string;
  year: number | string;
  /** the player writes this one. Eight to ten of them are right */
  hand?: boolean;
}
function blank(side: number, title: string, sub: string) {
  const [c, g] = canvas(HALF, H);
  /* light comes through the paper, so white is the lamp and everything else is a little less of it */
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, HALF, H);
  g.globalAlpha = 0.5;
  g.drawImage(paper('#fbf4e2', 512, 512, { seed: 36 + side, old: 0.2, fibre: 0.7 }), 0, 0, HALF, H);
  g.globalAlpha = 1;
  g.strokeStyle = g.fillStyle = '#5b4632';
  g.textBaseline = 'middle';
  if (!side) {
    g.font = `66px ${CAP}`;
    g.fillText(title, X0 + 4, 60);
  } else {
    g.textAlign = 'right';
    g.font = `800 34px ${OV}`;
    g.fillText(sub, HALF - X0, 62);
    g.textAlign = 'left';
  }
  g.font = `700 20px ${OV}`;
  g.fillText('Name', X0 + NAME + 6, 126);
  g.textAlign = 'center';
  for (let k = 0; k < 10; k++) g.fillText(String(k + 1), X0 + NAME + NW + (k + 0.5) * BOX, 126);
  g.lineWidth = 2;
  for (let r = 0; r <= ROWS; r++) {
    const y = TOP + r * RH;
    g.beginPath();
    g.moveTo(X0, y);
    g.lineTo(X0 + NAME + NW + 10 * BOX + 66, y);
    g.stroke();
  }
  for (const x of [X0, X0 + NAME, ...Array.from({ length: 11 }, (_, k) => X0 + NAME + NW + k * BOX), X0 + NAME + NW + 10 * BOX + 66]) {
    g.beginPath();
    g.moveTo(x, TOP);
    g.lineTo(x, TOP + ROWS * RH);
    g.stroke();
  }
  g.lineWidth = 1.2;
  for (let r = 0; r < ROWS; r++) {
    const y = TOP + r * RH;
    /* the little corner for the spare */
    for (let k = 0; k < 10; k++) g.strokeRect(X0 + NAME + NW + k * BOX + BOX * 0.52, y, BOX * 0.48, RH * 0.38);
    g.font = `800 25px ${OV}`;
    g.fillText(String(r + 1 + side * ROWS), X0 + NAME / 2, y + RH / 2 + 2);
  }
  g.textAlign = 'left';
  g.font = `600 17px ${OV}`;
  g.globalAlpha = 0.75;
  /* the first of these leaves room at the left: a thirty-seventh name fits under the last line, if somebody writes it small */
  g.textAlign = side ? 'left' : 'right';
  g.fillText(side ? 'Foul line judge: ____________________' : 'Shoes must be returned before you leave.', side ? X0 + 4 : HALF - X0, H - 26);
  g.textAlign = 'left';
  g.globalAlpha = 1;
  return c;
}
/** the shadow of a hand with a pencil. The point is at 64, 64 of 512 */
function handArt() {
  const [c, g] = canvas(512, 512);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#000';
  const line = (w: number, ...p: number[]) => {
    for (const [k, a] of [
      [16, 0.16],
      [9, 0.3],
      [3, 0.6],
      [0, 1],
    ]) {
      g.globalAlpha = a;
      g.lineWidth = w + k;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i + 3 < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
      if ((p.length - 2) % 4) g.lineTo(p[p.length - 2], p[p.length - 1]);
      g.stroke();
    }
  };
  line(3, 64, 64, 78, 70);
  line(12, 80, 71, 96, 78);
  line(17, 98, 79, 352, 192);
  /* index, thumb, and two that are tucked in */
  line(38, 116, 84, 158, 78, 212, 122, 240, 150, 262, 190);
  line(36, 120, 112, 132, 158, 190, 196, 220, 214, 250, 232);
  line(42, 156, 160, 160, 206, 222, 244);
  line(44, 184, 206, 196, 250, 256, 270);
  line(120, 268, 226, 292, 262, 318, 300);
  line(112, 312, 296, 400, 408, 520, 560);
  return c;
}
/** Light on a wall with a score sheet in it. Put one into a level and the names stay there when the game is over */
export class ScoreWall {
  g = new THREE.Group();
  /** the finished sheet, two halves; draw into them and call `fresh()` */
  halves: HTMLCanvasElement[];
  names: (Named | null)[] = Array(ROWS * 2 + 1).fill(null);
  /** 0 lamp off, 1 on. It takes a second */
  on = 1;
  lit = 0;
  /** metres */
  readonly w: number;
  readonly h: number;
  /** the line that is being written, before it is dry */
  live: HTMLCanvasElement;
  lg: G;
  private tex: THREE.CanvasTexture[];
  private lt: THREE.CanvasTexture;
  private ht: THREE.CanvasTexture;
  private m: THREE.ShaderMaterial;
  private mesh: THREE.Mesh;
  private flick = 0;
  private job: { i: number; n: Named; w: Written; d: number; v: number; tool: 'grease' | 'pencil'; res: () => void } | null = null;
  private jobRub = new Rub((d, t, v) => A.nz(d, t, 0.05, 0.06 + 0.1 * v, { f: 2600 + Math.random() * 500, q: 1.6, a: 0.01 }), 0.05, { rev: 0.2 });
  constructor(w = 3.6, o: { title?: string; sub?: string } = {}) {
    this.w = w;
    this.h = (w * H) / W;
    this.halves = [0, 1].map((s) => blank(s, o.title ?? 'Marrow Lanes', o.sub ?? 'Saturday League'));
    [this.live, this.lg] = canvas(NW + 90, 88);
    const tx = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    this.tex = this.halves.map(tx);
    this.lt = tx(this.live);
    this.ht = tx(handArt());
    this.wipe();
    this.m = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        tA: { value: this.tex[0] },
        tB: { value: this.tex[1] },
        tL: { value: this.lt },
        tH: { value: this.ht },
        uL: { value: new THREE.Vector4(0, 0, 0.001, 0.001) },
        uH: { value: new THREE.Vector4(-9, -9, 1, 1) },
        uK: { value: 0 },
        uS: { value: 0 },
      },
      vertexShader: 'varying vec2 vU;void main(){vU=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;uniform sampler2D tA,tB,tL,tH;uniform vec4 uL,uH;uniform float uK,uS;
       vec2 fl(vec2 p){return vec2(p.x,1.-p.y);}
       void main(){vec2 p=vU;vec3 a=texture2D(tA,fl(vec2(min(p.x*2.,.999),p.y))).rgb,b=texture2D(tB,fl(vec2(max(p.x*2.-1.,.001),p.y))).rgb;
        vec3 c=p.x<.5?a:b;vec2 q=(p-uL.xy)/uL.zw;
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)c*=texture2D(tL,fl(q)).rgb;
        vec2 h=(p-uH.xy)/uH.zw+vec2(.125);float hh=0.;
        if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.)hh=texture2D(tH,fl(h)).a;
        else{vec2 e=h-vec2(.781,.797);float s=dot(e,vec2(.62,.785));if(s>0.)hh=1.-smoothstep(.104+.05*s,.121+.05*s,abs(dot(e,vec2(.785,-.62))));}
        c*=1.-.95*uS*hh;
        vec2 d=(p-.5)*vec2(1.633,1.);float r=length(d);
        float v=1.12-.5*r*r;v*=1.+.012*sin(r*430.);
        vec2 e=min(p,1.-p);float k=smoothstep(0.,.006,e.x*1.6)*smoothstep(0.,.006,e.y);
        gl_FragColor=vec4(c*mix(vec3(1.,.84,.6),vec3(1.,.95,.84),smoothstep(.9,.1,r))*v*uK,k*min(1.,uK*3.));}`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.w, this.h), this.m);
    this.g.add(this.mesh);
  }
  put(at: THREE.Vector3, yaw: number) {
    this.g.position.copy(at);
    this.g.rotation.y = yaw;
    this.g.updateMatrixWorld(true);
    return this;
  }
  /** a place on the sheet (pixels) in the world */
  spot(x: number, y: number, z = 0) {
    return this.g.localToWorld(V((x / W - 0.5) * this.w, (0.5 - y / H) * this.h, z));
  }
  fresh(side?: number) {
    this.tex.forEach((t, i) => (side === undefined || side === i) && (t.needsUpdate = true));
  }
  /** a clean live line, over cell `i` */
  wipe(i = -1) {
    const g = this.lg;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, this.live.width, this.live.height);
    this.lt.needsUpdate = true;
    if (i >= 0 && this.m) {
      const c = cell(i);
      this.m.uniforms.uL.value.set((c.x - 12) / W, (c.y - 14) / H, this.live.width / W, this.live.height / H);
    }
  }
  /** as much of a name as has been written; in the live line, or for good */
  line(i: number, w: Written, upto: number, good = false, o: { blunt?: number; tool?: 'grease' | 'pencil' } = {}) {
    const k = Math.min(1, (NW - 18) / w.w),
      pen = {
        tool: o.tool ?? ('grease' as const),
        w: (o.tool === 'pencil' ? 3 : 6.4) * (1 + 0.5 * (o.blunt ?? 0)),
        col: o.tool === 'pencil' ? '#8a8078' : '#17100c',
        upto,
        seed: i + 3,
        alpha: 1 - 0.3 * (o.blunt ?? 0),
      };
    if (good) {
      const c = cell(i),
        s = c.x >= HALF ? 1 : 0,
        g = this.halves[s].getContext('2d')!;
      g.save();
      g.translate(c.x - s * HALF + 8, c.y + 43);
      g.scale(k, 1);
      ink(g, w.strokes, 0, 0, pen);
      g.restore();
      this.fresh(s);
      return;
    }
    const g = this.lg;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, this.live.width, this.live.height);
    g.save();
    g.translate(12 + 8, 14 + 43);
    g.scale(k, 1);
    ink(g, w.strokes, 0, 0, pen);
    g.restore();
    this.lt.needsUpdate = true;
  }
  /** the year, where the total belongs */
  total(i: number, t: string) {
    const c = cell(i),
      s = c.x >= HALF ? 1 : 0,
      g = this.halves[s].getContext('2d')!,
      w = write(t, { size: 30, seed: i + 40, wild: 0.35 });
    ink(g, w.strokes, c.x - s * HALF + NW + 10 * BOX + 33 - w.w / 2, c.y + 40, { tool: 'grease', w: 4.6, col: '#17100c', seed: i });
    this.fresh(s);
  }
  /** write a name at once, without anybody's hand: for a scene that begins when the wall is full already */
  fill(i: number, n: Named) {
    this.names[i] = n;
    this.line(i, handOf(n.name, i), 1e9, true);
    this.total(i, two(n.year));
  }
  /** Somebody writes a line while the scene goes on, with the shadow of a hand: lines 0 to 35, or 36, the one that is under the last */
  write(i: number, n: Named, o: { tool?: 'grease' | 'pencil'; secs?: number } = {}) {
    const w = handOf(n.name, i);
    this.wipe(i);
    return new Promise<void>((res) => (this.job = { i, n, w, d: 0, v: w.len / (o.secs ?? 1.8), tool: o.tool ?? 'grease', res }));
  }
  /** and somebody else takes it away again with a thumb */
  rub(i: number) {
    const c = cell(i),
      s = c.x >= HALF ? 1 : 0,
      g = this.halves[s].getContext('2d')!,
      p = blank(s, '', '');
    /* only the words: the lines stay, a little paler */
    g.globalAlpha = 0.88;
    g.drawImage(p, c.x - s * HALF + 3, c.y + 3, NW - 6, RH - 5, c.x - s * HALF + 3, c.y + 3, NW - 6, RH - 5);
    g.globalAlpha = 1;
    this.names[i] = null;
    this.fresh(s);
  }
  private pen(dt: number) {
    const j = this.job!,
      c = cell(j.i),
      k = Math.min(1, (NW - 18) / j.w.w);
    j.d += j.v * dt;
    this.jobRub.tick(dt, j.tool === 'pencil' ? 0.3 : 0.8);
    let q = j.d,
      n = 0;
    while (n < j.w.strokes.length - 1 && q > j.w.lens[n]) q -= j.w.lens[n++];
    const p = pointOn(j.w.strokes[n], q);
    this.line(j.i, j.w, j.d, false, { tool: j.tool });
    this.hand(c.x + 8 + p[0] * k, c.y + 43 + p[1], 1);
    if (j.d < j.w.len) return;
    this.line(j.i, j.w, 1e9, true, { tool: j.tool });
    if (j.i < ROWS * 2) this.total(j.i, two(j.n.year));
    this.names[j.i] = j.n;
    this.wipe();
    this.hand(-9999, 0, 0);
    this.job = null;
    j.res();
  }
  /** the point of the pencil, in pixels of the sheet; `k` how much of the hand is in the light */
  hand(x: number, y: number, k: number, size = 620) {
    this.m.uniforms.uH.value.set(x / W, y / H, size / W, size / H);
    this.m.uniforms.uS.value = k;
  }
  /** once a frame: the lamp */
  tick(dt: number) {
    if (this.job) this.pen(dt);
    this.lit = damp(this.lit, this.on, this.on ? 3 : 9, dt);
    this.flick = damp(this.flick, Math.random() < 0.01 ? 0.05 : 0, 8, dt);
    this.m.uniforms.uK.value = this.lit * (1 - this.flick) * 0.98;
  }
  /** the whole thing as one picture */
  sheet() {
    const [c, g] = canvas(W, H);
    this.halves.forEach((h, i) => g.drawImage(h, i * HALF, 0));
    return c;
  }
  dispose() {
    this.g.removeFromParent();
    this.mesh.geometry.dispose();
    this.m.dispose();
    [...this.tex, this.lt, this.ht].forEach((t) => t.dispose());
  }
}
const handOf = (t: string, i: number): Written => {
  const w = write(t, { size: 38, seed: 7 + i * 3, wild: 0.38, slant: 0.1, gap: 1.6 });
  if (w.strokes.length) return w;
  /* somebody whose name nobody knows: a line, to write on when somebody finds out */
  const q: number[] = [],
    r = rng(i + 11);
  for (let x = 0; x <= 330; x += 22) q.push(x, 1.5 * Math.sin(x * 0.02 + i) + r.r(-0.8, 0.8));
  return { strokes: [q], lens: [330], w: 330, h: 38, len: 330 };
};
const two = (y: number | string) => (typeof y === 'number' ? "'" + String(y).slice(2) : y);
/** a lit sheet for a level: `at` is its middle, `yaw` the way it looks. Hand it to ScoreSheet as `wall` */
export function scoreWall(w: World, at: THREE.Vector3, yaw: number, width = 3.6, o: { title?: string; sub?: string; on?: boolean } = {}) {
  const s = new ScoreWall(width, o).put(at, yaw);
  s.on = o.on === false ? 0 : 1;
  w.scene.add(s.g);
  w.disposables.push(s);
  /* it lights up the faces of whoever sits in front of it */
  const n = V(Math.sin(yaw), 0, Math.cos(yaw)),
    l = w.light(at.x + n.x * 1.5, at.y - 0.2, at.z + n.z * 1.5, '#ffe6bc', 0, width * 2.4, { tag: 'sheet', pri: 1.5 });
  w.ups.push((dt) => {
    s.tick(dt);
    l.i = 8 * s.lit * (width / 3.6);
  });
  return Object.assign(s, { light: l });
}

// ---------------------------------------------------------------- the game
export interface Scored {
  /** written by the player's own hand */
  byHand: number;
  /** 0 to 1: how closely the hand followed the letters. Scribbling is allowed, and remarked on */
  neat: number;
  secs: number;
  sheet: HTMLCanvasElement;
}
export interface SheetOpts {
  /** up to 36. The ones with `hand` are written by the player */
  names: Named[];
  /** a wall that is there already (scoreWall), or where to put one that is gone afterwards */
  wall?: ScoreWall | { at: THREE.Vector3; yaw: number; w?: number };
  /** the look at the whole room, between the names: people stand up in front of the light */
  wide?: { from: THREE.Vector3; look: THREE.Vector3; fov?: number };
  hide?: Actor[];
  /** after how many names of her own the pencil is blunt. null: a good pencil */
  blunt?: number | null;
  /** how many names a second write themselves */
  speed?: number;
  onStart?: (i: number, n: Named) => void;
  /** a name is there, and somebody may stand up. If this returns a promise, the room is shown and the next name of the player's waits for it */
  onName?: (i: number, n: Named, hand: boolean) => void | Promise<unknown>;
  /** the string has been pulled, and there is a new point */
  onPeel?: () => void;
  /** all of them */
  onFull?: () => void | Promise<unknown>;
}
export class ScoreSheet extends Stage<Scored> {
  private wall!: ScoreWall;
  private own = false;
  private i = -1;
  private st: 'hand' | 'run' | 'look' | 'peel' | 'full' = 'look';
  private wr!: Written;
  private d = 0;
  private pt = 0;
  private hold: Promise<unknown> | null = null;
  private min = 0.4;
  private byHand = 0;
  private worn = 0;
  private near = 0;
  private far = 0;
  private penX = 0;
  private penY = 0;
  private shade = 0;
  private secs = 0;
  private peeled = 0;
  private peelV = 0;
  private wasStroke = -1;
  private fan: Loop | null = null;
  private rub = new Rub(
    (d, t, v) => {
      A.nz(d, t, 0.05, 0.05 + 0.12 * v, { f: lerp(900, 2100, v) + Math.random() * 300, q: 2.6, a: 0.01 });
      if (Math.random() < 0.12) A.osc(d, t, 1300 + 900 * v + Math.random() * 300, 0.03, 0.02, { to: 1700 });
    },
    0.042,
    { rev: 0.16, v: 2.3 },
  );
  private rip = new Rub((d, t, v) => A.nz(d, t, 0.05, 0.22 + 0.36 * v, { f: 1500 + 2200 * v, q: 0.9, a: 0.01 }), 0.05);
  constructor(public o: SheetOpts) {
    super();
    this.help = E.input.dev === 'touch' ? [['Drag', 'Write']] : [['use', 'Hold, and write']];
    this.glide = 4.2;
    this.fov = 40;
    this.cursor = false;
  }
  protected build() {
    const w = this.o.wall;
    if (w instanceof ScoreWall) this.wall = w;
    else {
      const f = E.player.pos,
        a = E.player.yaw,
        at = w?.at ?? V(f.x + Math.sin(a) * 3, f.y + 1.7, f.z + Math.cos(a) * 3);
      this.wall = new ScoreWall(w?.w ?? 3.6).put(at, w?.yaw ?? a + PI);
      this.own = true;
      E.world!.scene.add(this.wall.g);
      const n = V(0, 0, 0.9).applyAxisAngle(V(0, 1, 0), this.wall.g.rotation.y);
      this.light(at.clone().add(n), '#ffe6bc', 7, 8, 1.6);
    }
    this.gone = this.o.hide ?? [];
    this.fan = A.loop('fridge', { v: 0.09 });
    const c = cell(0);
    this.penX = c.x;
    this.penY = c.y;
    this.view();
    this.next();
  }
  protected sweep() {
    this.fan?.stop(0.4);
    this.wall.hand(-9999, 0, 0);
    if (this.own) this.wall.dispose();
  }
  protected layout(first: boolean) {
    if (!first) this.view();
    else this.cx = this.W / 2;
  }
  // ---- where one looks
  private view() {
    const w = this.wall,
      tall = upright();
    if (this.st === 'look' || this.st === 'full') {
      const o = this.o.wide;
      if (o) {
        this.eye = o.from.clone();
        this.look = o.look.clone();
        this.fov = (o.fov ?? 40) * (tall ? 1.45 : 1);
        return;
      }
      const d = this.fit(w.w * 1.12, w.h * 1.25, 40);
      this.fov = 40;
      this.look = w.spot(W / 2, H / 2);
      this.eye = w.spot(W / 2, H * 0.66, d);
      return;
    }
    const c = cell(this.i),
      run = this.st === 'run',
      m = w.w / W;
    this.fov = 40;
    if (run) {
      const d = this.fit(HALF * 1.02 * m, RH * 9 * m);
      this.look = w.spot(c.x - X0 - NAME + HALF / 2, clamp(c.y + 30, TOP + 200, LAST - 120));
      this.eye = w.spot(c.x - X0 - NAME + HALF / 2, clamp(c.y + 60, TOP + 230, LAST - 90), d);
      return;
    }
    /* near enough to write: the name is as wide as the window allows, with a little room for a thumb below */
    const d = this.fit((NW + (tall ? 104 : 74)) * m, RH * (tall ? 9 : 5.4) * m),
      dy = tall ? RH * 1.1 : 6,
      left = tall ? 20 : 6;
    this.look = w.spot(c.x + NW / 2 - left, c.y + RH / 2 + dy);
    this.eye = w.spot(c.x + NW / 2 - left + 20, c.y + RH / 2 + dy + 26, d);
  }
  // ---- one after the other
  private next() {
    const n = this.o.names;
    this.i++;
    this.pt = 0;
    if (this.i >= Math.min(n.length, ROWS * 2)) {
      this.st = 'full';
      this.view();
      this.tell([]);
      Promise.resolve(this.o.onFull?.()).then(() => {
        this.win(
          /* a key that is held down has no handwriting, and nobody shall be told off for it */
          {
            byHand: this.byHand,
            neat: this.near + this.far > 60 ? this.near / (this.near + this.far) : 0.75,
            secs: this.secs,
            sheet: this.wall.sheet(),
          },
          this.quick ? 0 : 1.6,
        );
      });
      return;
    }
    const e = n[this.i];
    this.wr = handOf(e.name, this.i);
    this.d = 0;
    this.wasStroke = -1;
    this.wall.wipe(this.i);
    const blunt = this.o.blunt === undefined ? 3 : this.o.blunt;
    if (e.hand && blunt !== null && this.byHand === blunt && !this.peeled) {
      this.st = 'peel';
      this.tell(E.input.dev === 'touch' ? [['Drag', 'Pull the string']] : [['use', 'Pull the string']]);
    } else this.st = e.hand ? 'hand' : 'run';
    if (this.st === 'hand') this.tell(E.input.dev === 'touch' ? [['Drag', 'Write']] : [['use', 'Hold, and write']]);
    else if (this.st === 'run' && this.help.length) this.tell([]);
    this.view();
    this.o.onStart?.(this.i, e);
  }
  private finish() {
    const n = this.o.names[this.i],
      w = this.wall,
      mine = this.st === 'hand';
    w.line(this.i, this.wr, 1e9, true, { blunt: this.worn });
    w.wipe();
    w.total(this.i, two(n.year));
    w.names[this.i] = n;
    if (mine) {
      this.byHand++;
      snd({ rev: 0.2, v: 1.8 }, (d, t) => {
        A.nz(d, t, 0.02, 0.2, { f: 1300, q: 1.8 });
        A.osc(d, t, 180, 0.07, 0.14, { to: 120, w: 'triangle' });
      });
      const b = this.o.blunt === undefined ? 3 : this.o.blunt;
      if (b !== null && !this.peeled) this.worn = clamp(this.byHand / b);
    }
    const p = this.o.onName?.(this.i, n, mine);
    if (p && !this.quick) {
      const q: Promise<unknown> = p.finally(() => this.hold === q && (this.hold = null));
      this.hold = q;
      this.min = 1.1;
    } else this.min = mine ? 0.34 : 0;
    if (!mine && !this.hold) return this.next();
    if (this.hold) {
      /* now it is the turn of whoever sits in the dark */
      this.st = 'look';
      this.view();
      if (this.help.length) this.tell([]);
    } else this.st = 'look';
    this.pt = 0;
  }
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    this.fan?.vol(0.09);
    if (this.own) this.wall.tick(dt);
    if (this.st === 'look') {
      if (this.pt > (this.quick ? 0 : this.min) && !this.hold) this.next();
    } else if (this.st === 'run') this.run36(dt);
    else if (this.st === 'hand') this.hand(dt);
    else if (this.st === 'peel') this.peel(dt);
    this.shade = damp(this.shade, this.st === 'hand' || this.st === 'run' ? 1 : 0, 5, dt);
  }
  /** which way the letter goes on from the point */
  private way: [number, number] = [1, 0];
  /** how far the pencil has come: draws what is there and moves the hand */
  private pen(dt: number, v: number) {
    const w = this.wr,
      k = Math.min(1, (NW - 18) / w.w),
      c = cell(this.i);
    let q = this.d,
      s = 0;
    while (s < w.strokes.length - 1 && q > w.lens[s]) q -= w.lens[s++];
    if (s !== this.wasStroke) {
      this.wasStroke = s;
      if (this.d < w.len) snd({ rev: 0.12 }, (d, t) => A.nz(d, t, 0.014, 0.34, { f: 2300, q: 2 }));
    }
    const p = pointOn(w.strokes[s], q),
      p2 = pointOn(w.strokes[s], q + 5),
      l = Math.hypot(p2[0] - p[0], p2[1] - p[1]);
    if (l > 0.5) this.way = [(p2[0] - p[0]) / l, (p2[1] - p[1]) / l];
    this.penX = damp(this.penX, c.x + 8 + p[0] * k, this.st === 'run' ? 60 : 34, dt);
    this.penY = damp(this.penY, c.y + 43 + p[1], this.st === 'run' ? 60 : 34, dt);
    this.wall.line(this.i, w, this.d, false, { blunt: this.worn });
    this.rub.tick(dt, v);
  }
  private run36(dt: number) {
    const n = Math.max(1, this.o.speed ?? 3.2) * (this.on && !this.bot ? 1.7 : 1) * (this.quick ? 30 : 1);
    this.d += this.wr.len * n * dt;
    this.pen(dt, 0.8);
    if (this.d >= this.wr.len) this.finish();
  }
  private hand(dt: number) {
    const w = this.wr,
      c = cell(this.i),
      k = Math.min(1, (NW - 18) / w.w),
      a = this.onSheet(this.wall.spot(c.x, c.y)),
      b = this.onSheet(this.wall.spot(c.x + 100, c.y)),
      px = Math.max(0.05, Math.hypot(b[0] - a[0], b[1] - a[1]) / 100);
    if (this.pt < 0.3) {
      /* the hand is on its way to the next line */
      this.penX = damp(this.penX, c.x + 8 + w.strokes[0][0] * k, 12, dt);
      this.penY = damp(this.penY, c.y + 43 + w.strokes[0][1], 12, dt);
      return;
    }
    let adv = 0;
    if (this.bot) adv = (this.quick ? 60000 : 760) * dt;
    else if (this.on) {
      if (this.keys || (!E.input.locked && E.input.dev !== 'touch' && !this.held)) adv = 560 * dt;
      else {
        const m = Math.hypot(this.dx, this.dy) / px,
          [x, y] = this.onSheet(this.wall.spot(this.penX, this.penY)),
          off = Math.hypot(this.cx - x, this.cy - y) / px;
        /* who follows the letters is a little quicker, but moving is enough */
        const near = E.input.locked
          ? /* a caught mouse has no place of its own: it stays with the point, and what counts is whether it goes the way the letter goes */
            clamp(((this.dx * this.way[0] + this.dy * this.way[1]) / Math.max(0.01, m * px)) * 1.3)
          : smooth(130, 24, off);
        adv = Math.min(m * lerp(0.9, 1.3, near), 1500 * dt);
        if (m > 0.5) {
          this.near += m * near;
          this.far += m * (1 - near);
        }
        if (E.input.locked) {
          this.cx = x;
          this.cy = y;
        }
      }
      if (E.input.mx || E.input.my) {
        this.keys = true;
        adv = Math.max(adv, 560 * dt);
      }
    }
    this.d += adv;
    this.pen(dt, clamp(adv / dt / 900));
    if (this.d >= w.len) this.finish();
  }
  /** a string, and a turn of paper comes off */
  private peel(dt: number) {
    let v = 0;
    if (this.pt > 0.45 && !this.bot) {
      if (this.on && !this.keys && this.held) v = Math.max(0, this.dy + this.dx * 0.5) / (this.H * 0.2);
      else if (this.on || E.input.my < -0.3) v = dt * 1.4;
      if (E.input.locked && this.on) v = Math.max(v, (Math.abs(this.dx) + Math.abs(this.dy)) / 420);
    }
    if (this.bot && this.pt > (this.quick ? 0 : 0.6)) v = dt * (this.quick ? 60 : 1.3);
    this.peelV = damp(this.peelV, v / Math.max(dt, 1e-3), 12, dt);
    const was = this.peeled;
    this.peeled = Math.min(1, this.peeled + Math.min(v, dt * 3));
    if (this.peeled > was) this.rip.tick(dt, clamp(this.peelV));
    if (this.peeled >= 1 && was < 1) {
      this.worn = 0;
      this.pt = 0;
      this.min = 0;
      snd({ v: 1.8 }, (d, t) => {
        A.nz(d, t, 0.05, 0.3, { f: 2600, q: 1 });
        A.osc(d, t + 0.05, 1500, 0.03, 0.1, { to: 1100, w: 'triangle' });
      });
      this.o.onPeel?.();
    }
    if (this.peeled >= 1 && this.pt > (this.quick ? 0 : 0.55)) {
      this.st = 'hand';
      this.pt = 0;
      this.tell(E.input.dev === 'touch' ? [['Drag', 'Write']] : [['use', 'Hold, and write']]);
    }
  }
  protected pose(_dt: number) {
    const s = this.shade;
    /* it comes in from the lower right, as arms do */
    this.wall.hand(this.penX + (1 - s) * 420, this.penY + (1 - s) * 520, smooth(0.02, 0.3, s));
  }
  draw(g: G) {
    this.foot(g, 0.7);
    if (this.st === 'hand' && this.pt > 0.35 && this.d < 6 && !this.bot && !this.on) {
      /* here it begins */
      const [x, y] = this.onSheet(this.wall.spot(this.penX, this.penY)),
        q = 0.5 + 0.5 * Math.sin(this.t * 4.4);
      g.strokeStyle = `rgba(200,80,47,${0.35 + 0.5 * q})`;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 15 + 6 * q, 0, 7);
      g.stroke();
    }
    if (this.st === 'peel') this.drawPeel(g);
  }
  /** a pencil of wax in a coat of paper, as long as the window */
  private drawPeel(g: G) {
    const W0 = this.W,
      H0 = this.H,
      a = this.peeled >= 1 ? 1 - io((this.pt - 0.2) / 0.35) : back(clamp(this.pt / 0.5), 0.8),
      s = Math.min(W0 / 760, H0 / 640),
      k = this.peeled;
    g.fillStyle = `rgba(18,10,6,${0.5 * clamp(a)})`;
    g.fillRect(0, 0, W0, H0);
    g.save();
    g.translate(W0 / 2 + (1 - a) * W0 * 0.5, H0 * 0.44 + (1 - a) * H0 * 0.7);
    g.scale(s, s);
    g.rotate(-0.5);
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 30;
    g.shadowOffsetY = 16;
    /* the coat goes from here to the right; the wax looks out on the left */
    const x0 = -230 + 74 * k,
      body = (x: number, w: number, c: string[]) => {
        const q = g.createLinearGradient(0, -38, 0, 38);
        c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v));
        g.fillStyle = q;
        g.fillRect(x, -38, w, 76);
      };
    /* what is left of the point, or the new one */
    const q = g.createLinearGradient(0, -34, 0, 34);
    q.addColorStop(0, '#5a5450');
    q.addColorStop(0.35, '#2a2422');
    q.addColorStop(1, '#0e0a09');
    g.fillStyle = q;
    g.beginPath();
    const tip = lerp(26, 92, io(k));
    g.moveTo(x0 + 8, -30);
    g.lineTo(x0 - tip * 0.55, -22);
    g.quadraticCurveTo(x0 - tip - lerp(4, 22, k), 0, x0 - tip * 0.55, 22);
    g.lineTo(x0 + 8, 30);
    g.closePath();
    g.fill();
    body(x0, 620, ['#7d8c94', '#2f5a6a', '#1f4350', '#10242c']);
    g.shadowColor = 'transparent';
    /* the edge of the paper runs round it like a stair */
    g.lineWidth = 3;
    for (let x = x0 + 24; x < x0 + 620; x += 74) {
      g.strokeStyle = 'rgba(8,16,20,.6)';
      g.beginPath();
      g.moveTo(x + 24, -38);
      g.quadraticCurveTo(x - 4, 0, x - 24, 38);
      g.stroke();
      g.strokeStyle = 'rgba(214,232,236,.3)';
      g.beginPath();
      g.moveTo(x + 27, -38);
      g.quadraticCurveTo(x - 1, 0, x - 21, 38);
      g.stroke();
    }
    g.fillStyle = 'rgba(239,226,196,.92)';
    g.font = `800 25px ${OV}`;
    g.textBaseline = 'middle';
    g.fillText('GLASS   METAL   FILM', -76, 2);
    /* a curl of it, longer and longer */
    if (k > 0.01) {
      g.strokeStyle = '#24505e';
      g.lineWidth = 20;
      g.lineCap = 'butt';
      g.beginPath();
      const n = 60;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * k,
          an = u * 13,
          r = lerp(34, 13, u),
          x = x0 - 6 + Math.sin(an) * r - u * 24,
          y = 38 + u * 120 + (1 - Math.cos(an)) * r * 0.6;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      g.strokeStyle = 'rgba(214,232,236,.4)';
      g.lineWidth = 3;
      g.stroke();
    }
    /* the string */
    const pull = this.peelV * 26,
      sx = x0 + 30,
      sy = 36,
      ex = sx - 60 + pull * 0.3,
      ey = sy + 118 + k * 60 + pull;
    g.strokeStyle = '#f1e6cc';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(sx, sy);
    g.bezierCurveTo(sx - 8, sy + 50, ex + 34, ey - 60, ex, ey);
    g.stroke();
    if (k < 0.05 && !this.bot) {
      const z = 0.5 + 0.5 * Math.sin(this.t * 4.4);
      g.strokeStyle = `rgba(255,206,130,${0.4 + 0.5 * z})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(ex, ey, 26 + 6 * z, 0, 7);
      g.stroke();
    }
    g.restore();
  }
}
/** the point at this distance along a stroke of x, y, x, y */
function pointOn(s: number[], d: number): [number, number] {
  let q = d;
  for (let i = 0; i + 3 < s.length; i += 2) {
    const l = Math.hypot(s[i + 2] - s[i], s[i + 3] - s[i + 1]);
    if (q <= l || i + 5 >= s.length) {
      const k = l ? clamp(q / l) : 0;
      return [lerp(s[i], s[i + 2], k), lerp(s[i + 1], s[i + 3], k)];
    }
    q -= l;
  }
  return [s[0] ?? 0, s[1] ?? 0];
}

// Photographs of the people in this game, with the faces they really have: they are put in front of a backdrop, lit, and photographed once,
// a few frames after the level has opened. The print goes on a paper sheet (paper.ts) and is kept for the rest of the session.
//
//     photo(w, S, 'ph1984', [{ id: 'linnea', x: 0.2, z: -0.3, e: 'happy' }, { id: 'june', h: 1.36, age: 10, x: -0.2 }], { d: 1.9, y: 1.35 });
//
// Until it is developed the place on the sheet shows whatever was painted there with `S.add`.
import * as THREE from 'three';
import { E } from '../core/engine';
import { Actor } from '../actors/actor';
import { CAST, LOCALS } from '../actors/cast';
import type { Look } from '../actors/character';
import type { Expr } from '../actors/anim';
import type { World } from '../core/world';
import { canvasTex } from '../gfx/textures';
import { glow } from '../gfx/materials';
import { canvas, rng, V } from '../core/util';
import type { G, Painter, Sheet } from './paper';
export interface Sitter {
  id: string;
  /** how tall and how old they were then */
  h?: number;
  age?: number;
  x?: number;
  z?: number;
  yaw?: number;
  /** stands on something */
  y?: number;
  e?: Expr;
  mode?: string;
  look?: Partial<Look>;
}
export interface PhotoO {
  /** the backdrop: a colour, or something painted (it is 6 m wide and 4 m high) */
  back?: string | Painter;
  /** how far away the camera is, how high, and what it looks at */
  d?: number;
  y?: number;
  ly?: number;
  x?: number;
  fov?: number;
  /** 0 = printed yesterday, 1 = hung in the sun for years */
  age?: number;
  bw?: boolean;
  bright?: number;
}
type Job = { w: World; S: Sheet; n: string; who: Sitter[]; o: PhotoO; W: number; H: number };
const prints = new Map<string, HTMLCanvasElement>(),
  queue: Job[] = [],
  people = new Map<string, Actor>(),
  touched = new Set<Sheet>();
let running: World | null = null;
/** a print that has been developed already, to show it large */
export const developed = (S: Sheet, n: string) => prints.get(S.key + '/' + n);
export function photo(w: World, S: Sheet, n: string, who: Sitter[], o: PhotoO = {}) {
  const k = S.key + '/' + n;
  if (prints.has(k) || !S.has(n)) return;
  const [u0, v0, u1, v1] = S.uv(n);
  queue.push({ w, S, n, who, o, W: Math.round((u1 - u0) * S.W), H: Math.round((v1 - v0) * S.H) });
  if (running === w) return;
  running = w;
  let wait = 3;
  w.ups.push(() => {
    if (!queue.length || E.world !== w || !E.draw || !E.r || wait-- > 0) return;
    /* one thing a frame: dress somebody, or press the button */
    while (queue.length && queue[0].w !== w) queue.shift();
    const j = queue[0];
    if (!j) return;
    const next = j.who.find((s) => !people.has(key(s)));
    if (next) return void people.set(key(next), dressed(next));
    queue.shift();
    if (!prints.has(j.S.key + '/' + j.n)) take(j);
    if (queue.length) return;
    for (const s of touched) s.tex.needsUpdate = true;
    touched.clear();
    for (const a of people.values())
      for (const m of a.B.meshes) {
        m.geometry.dispose();
        for (const q of Array.isArray(m.material) ? m.material : [m.material]) (q as THREE.MeshStandardMaterial).map?.dispose();
      }
    people.clear();
  });
}
const key = (s: Sitter) => s.id + (s.h || '') + JSON.stringify(s.look || {}, (_, v) => (typeof v === 'function' ? String(v).length : v));
function dressed(s: Sitter) {
  const L = CAST[s.id] || LOCALS[s.id],
    a = new Actor(s.id, { ...L, h: s.h ?? L.h, age: s.age ?? L.age, lod: 0.5, ...s.look });
  return a;
}
function take({ S, n, who, o, W, H }: Job) {
  const r = E.r,
    P = E.pool,
    w = E.world!,
    SS = 2,
    sc = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(o.fov ?? 30, W / H, 0.1, 20),
    d = o.d ?? 2.4,
    y = o.y ?? 1.4,
    X = o.x ?? 0;
  cam.position.set(X, y, d);
  cam.lookAt(X, o.ly ?? y - 0.06, 0);
  const [bc, g] = canvas(384, 256);
  if (typeof o.back === 'function') o.back(g, 384, 256);
  else mottled(g, 384, 256, o.back || '#5f7f92');
  const bt = canvasTex(bc),
    back = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), glow('#ffffff', 0.72, { map: bt }));
  back.position.set(0, 1.55, -1.15);
  sc.add(back);
  sc.environment = w.scene.environment;
  sc.environmentIntensity = 0.35;
  const eye = V(X, y, d);
  for (const s of who) {
    const a = people.get(key(s))!;
    a.root.visible = true;
    a.put(s.x ?? 0, s.y ?? 0, s.z ?? 0, s.yaw ?? 0);
    a.expr(s.e || 'neutral').lookAt(eye);
    if (s.mode) a.an.mode = s.mode as any;
    for (let i = 0; i < 24; i++) a.update(1 / 20);
    a.root.updateMatrixWorld(true);
    sc.add(a.root);
  }
  /* the lamps of the game are borrowed for one picture: the same number of lights means that no shader has to be built */
  const old = P.pts.map((p) => ({ p: p.position.clone(), c: p.color.clone(), i: p.intensity, d: p.distance })),
    hs = P.hemi.color.clone(),
    hg = P.hemi.groundColor.clone(),
    hi = P.hemi.intensity,
    dim = [P.sun, P.torch, P.key],
    di = dim.map((l) => l.intensity),
    auto = r.shadowMap.autoUpdate,
    to = r.getRenderTarget(),
    home = P.g.parent;
  sc.add(P.g);
  for (const l of dim) l.intensity = 0;
  P.hemi.color.set('#fff2e2');
  P.hemi.groundColor.set('#7a6450');
  P.hemi.intensity = 1.25 * (o.bright ?? 1);
  P.pts.forEach((p, i) => {
    p.intensity = [9, 3.2][i] ?? 0;
    if (i > 1) return;
    p.distance = 12;
    p.color.set(i ? '#d8e4f4' : '#ffe9cc');
    p.position.set(X + (i ? 1.7 : -1.3), y + (i ? 0.1 : 0.75), d * 0.72);
    p.intensity *= o.bright ?? 1;
  });
  r.shadowMap.autoUpdate = false;
  const rt = new THREE.WebGLRenderTarget(W * SS, H * SS, { colorSpace: THREE.SRGBColorSpace }),
    px = new Uint8Array(W * SS * H * SS * 4);
  r.setRenderTarget(rt);
  r.clear();
  r.render(sc, cam);
  r.readRenderTargetPixels(rt, 0, 0, W * SS, H * SS, px);
  r.setRenderTarget(to);
  r.shadowMap.autoUpdate = auto;
  for (const s of who) people.get(key(s))!.root.removeFromParent();
  home?.add(P.g);
  dim.forEach((l, i) => (l.intensity = di[i]));
  P.hemi.color.copy(hs);
  P.hemi.groundColor.copy(hg);
  P.hemi.intensity = hi;
  P.pts.forEach((p, i) => {
    p.position.copy(old[i].p);
    p.color.copy(old[i].c);
    p.intensity = old[i].i;
    p.distance = old[i].d;
  });
  rt.dispose();
  bt.dispose();
  back.geometry.dispose();
  (back.material as THREE.Material).dispose();
  /* from the tray to the paper: the right way up, half as big, and as old as it is */
  const [c1, g1] = canvas(W * SS, H * SS),
    im = g1.createImageData(W * SS, H * SS),
    row = W * SS * 4;
  for (let i = 0; i < H * SS; i++) im.data.set(px.subarray((H * SS - 1 - i) * row, (H * SS - i) * row), i * row);
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
  g1.putImageData(im, 0, 0);
  const [c, q] = canvas(W, H);
  q.imageSmoothingQuality = 'high';
  q.drawImage(c1, 0, 0, W, H);
  aged(q, W, H, o.age ?? 0.4, !!o.bw);
  prints.set(S.key + '/' + n, c);
  S.redraw(n, (g, a, h) => g.drawImage(c, 0, 0, a, h), false);
  touched.add(S);
}
/** the painted cloth every school photographer in America hangs up */
export function mottled(g: G, w: number, h: number, col: string) {
  g.fillStyle = col;
  g.fillRect(0, 0, w, h);
  const r = rng(17);
  for (let i = 0; i < 90; i++) {
    const x = r() * w,
      y = r() * h,
      s = r.r(20, 70),
      q = g.createRadialGradient(x, y, 0, x, y, s),
      c = r() < 0.5 ? '255,255,255' : '20,30,50';
    q.addColorStop(0, `rgba(${c},.11)`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  const q = g.createRadialGradient(w / 2, h * 0.5, h * 0.1, w / 2, h * 0.5, w * 0.5);
  q.addColorStop(0, 'rgba(255,255,255,.2)');
  q.addColorStop(1, 'rgba(0,0,0,.4)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}
/** colour film gets warm and pale: the dark goes first */
export function aged(g: G, w: number, h: number, k: number, bw = false) {
  const lay = (op: GlobalCompositeOperation, c: string) => {
    g.globalCompositeOperation = op;
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  };
  if (bw) lay('saturation', '#808080');
  if (bw) lay('multiply', '#f2e2c8');
  lay('multiply', `rgba(255,${(244 - 20 * k) | 0},${(230 - 60 * k) | 0},1)`);
  lay('lighten', `rgb(${(20 + 44 * k) | 0},${(16 + 26 * k) | 0},${(20 + 24 * k) | 0})`);
  const r = rng(w + h);
  for (let i = 0; i < w * h * 0.03; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.05)' : 'rgba(40,20,10,.05)';
    g.fillRect(r() * w, r() * h, 1.6, 1.6);
  }
  const q = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  q.addColorStop(0, 'rgba(60,30,10,0)');
  q.addColorStop(1, 'rgba(60,30,10,.26)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
}

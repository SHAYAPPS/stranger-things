// Things worth stopping for. Define one, drop it in a level, and it ends up in June's shoebox.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { ui } from '../../ui/ui';
import { clamp, damp, smooth, V } from '../../core/util';
import { has, keep, season } from '../state';
/** tape: a song you can play back. card: a trading card. keep: somebody's belonging. loon: the travelling loon. lamp: a lamp without moths. note: something to read */
export type Kind = 'tape' | 'card' | 'keep' | 'loon' | 'lamp' | 'note';
export interface Find {
  id: string;
  kind: Kind;
  name: string;
  /** one or two sentences, in the voice of whoever found it */
  text: string;
  /** the episode it belongs to, for the closing card */
  ep: number;
  /** draws the thing itself, centred on the origin, about as big as it really is (metres) */
  model?: (b: Builder) => void;
  /** draws the front of something flat (cards, tapes, photos), any size, portrait or landscape */
  art?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  /** width / height of `art` */
  ratio?: number;
  /** for tapes: which song (see src/core/songs.ts) */
  song?: string;
  /** a nudge for the shoebox while it is still missing */
  hint?: string;
  // ---- the rest is for the shoebox (src/ui/shoebox.ts), and all of it can be left out
  /** cards: the back, as big as the front */
  back?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  /** belongings: whose it was, the year, how old they were then and what they did */
  who?: string;
  year?: number;
  age?: number;
  job?: string;
  /** where it turned up, the way June would write it on a map: "under the pier" */
  where?: string;
  /** somebody in town who knows more, and what stands there once you have talked: ['koski', 'Eino was his brother.'] */
  tie?: [who: string, line: string];
  /** lamps without moths: where on the map, in metres of the town */
  at?: [x: number, z: number];
  /** tapes with a voice on them instead of a song: how long, what is said when, and how to start it */
  rec?: { len: number; words: { t: number; d?: number; line: string }[]; play?: () => { stop(fade?: number): void } | null };
  // ---- how it is held up (`show`) and left lying about (`drop`)
  /** something flat: how tall `art` really is, in metres. Its `model` is then only for shelves, and `art` is what one holds */
  h?: number;
  /** how it is held up: the middle of the part to look at and how tall that part is (a walking stick is not held whole), and how it is turned */
  grip?: { at?: [x: number, y: number, z: number]; tall?: number; rx?: number; ry?: number };
  /** the sound it makes in the hand */
  hear?: () => void;
}
export const FINDS = new Map<string, Find>();
export const define = (...l: Find[]) => l.forEach((f) => FINDS.set(f.id, f));
/** the scenes something lies in (placed.ts and the others fill it in), and whether the season has such a scene (hide.ts knows) */
export const LIE_IN = new Map<string, string[]>();
export const REACH = { can: (_scene: string): boolean => true };
/** nobody is asked for a thing that cannot be found yet. What has been found counts in any case */
const there = (f: Find) => has(f.id) || !LIE_IN.has(f.id) || LIE_IN.get(f.id)!.some((x) => REACH.can(x));
export const ofKind = (k: Kind) => [...FINDS.values()].filter((f) => f.kind === k && there(f));
export const ofEpisode = (ep: number) => [...FINDS.values()].filter((f) => f.ep === ep && there(f));
export const count = (l: Find[]) => l.filter((f) => season.found.includes(f.id)).length;
const pics = new Map<string, HTMLCanvasElement>();
/** the drawn front of a find, as a canvas (kept, so asking twice is free) */
export function picture(f: Find) {
  let c = pics.get(f.id);
  if (!c && f.art) {
    const r = f.ratio ?? 0.714;
    c = document.createElement('canvas');
    c.width = r < 1 ? Math.round(560 * r) : 560;
    c.height = r < 1 ? 560 : Math.round(560 / r);
    f.art(c.getContext('2d')!, c.width, c.height);
    pics.set(f.id, c);
  }
  return c;
}
const flat = new Map<string, THREE.Texture>();
/** is it something flat, with a picture on it? */
export const sheet = (f: Find) => !!f.art && (!f.model || !!f.h);
/** the thing as an object: its model, or a card with its picture on */
export function object(f: Find) {
  const g = new THREE.Group();
  if (f.model && !sheet(f)) {
    const b = new Builder();
    f.model(b);
    b.build(g);
  } else {
    const c = picture(f)!;
    let t = flat.get(f.id);
    if (!t) {
      t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      flat.set(f.id, t);
    }
    const h = f.h ?? (f.kind === 'tape' ? 0.065 : 0.09),
      w = (h * c.width) / c.height;
    if (f.h) {
      /* paper: as thin as paper, with whatever is torn off it, and never quite flat */
      const p = new THREE.PlaneGeometry(w, h, 10, 1),
        q = p.getAttribute('position');
      for (let i = 0; i < q.count; i++) q.setZ(i, 0.05 * w * (0.5 + q.getY(i) / h) * Math.pow((2 * q.getX(i)) / w, 2));
      p.computeVertexNormals();
      const m = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide, alphaTest: 0.5 }));
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return g;
    }
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.003),
      [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i > 3 ? { map: t, roughness: 0.6 } : { color: '#d8cfb8', roughness: 0.8 })),
    );
    m.castShadow = true;
    g.add(m);
  }
  return g;
}
/** hold it up and look at it. Resolves when it goes in the pocket */
export async function show(s: Dir, f: Find, first = true) {
  if (s.fast || s.skipping) return s.wait(0.05);
  const P = E.player,
    g = object(f),
    box = new THREE.Box3().setFromObject(g),
    size = f.grip?.tall ? V(0, f.grip.tall, 0) : box.getSize(V()),
    mid = f.grip?.at ? V(...f.grip.at) : box.getCenter(V()),
    hold = new THREE.Group(),
    wide = E.cam.aspect > 1,
    paper = !!f.h && sheet(f),
    /* what one reads is held nearer than what one looks at */
    k = paper ? Math.min(0.13 / size.y, (wide ? 0.15 : 0.12) / size.x) : 0.085 / Math.max(size.y, Math.hypot(size.x, size.z) * 0.62, 0.001),
    fwd = V(),
    right = V(),
    up = V(),
    lamp = E.pool.face;
  g.position.copy(mid).multiplyScalar(-k);
  g.scale.setScalar(k);
  hold.add(g);
  s.w.scene.add(hold);
  let t = 0,
    ry = f.grip?.ry ?? -0.5,
    /* things that lie flat are tipped up so you can see them */
    rx = f.grip?.rx ?? (!sheet(f) && size.y < 0.45 * Math.max(size.x, size.z) ? 0.95 : 0.1),
    out = 0,
    vy = 0;
  const pose = (dt: number) => {
    t += dt;
    vy = damp(vy, E.input.lx * 9 + E.input.mx * 0.5, 8, dt);
    ry += dt * (0.35 * Math.max(0, 1 - Math.abs(vy) * 4)) - vy * dt * 9;
    rx = clamp(rx + E.input.ly * 0.6, -0.7, 1.3);
    const c = E.cam,
      a = smooth(0, 0.45, t) * (1 - out);
    c.getWorldDirection(fwd);
    right.setFromMatrixColumn(c.matrixWorld, 0);
    up.setFromMatrixColumn(c.matrixWorld, 1);
    const d = 0.3 * (52 / c.fov);
    hold.position
      .copy(c.position)
      .addScaledVector(fwd, d)
      .addScaledVector(right, c.aspect > 1 ? (paper ? -0.078 : -0.062) : 0)
      .addScaledVector(up, (c.aspect > 1 ? 0.004 : 0.04) - 0.1 * (1 - a) + 0.0016 * Math.sin(t * 1.3));
    hold.quaternion.copy(c.quaternion);
    g.rotation.set(rx, sheet(f) ? 0.5 * Math.sin(ry) : ry, 0);
    g.position.copy(mid).multiplyScalar(-k).applyEuler(g.rotation);
    lamp.p.copy(hold.position).addScaledVector(right, 0.35).addScaledVector(up, 0.3).addScaledVector(fwd, -0.3);
    lamp.i = 0.55 * E.pool.faceK * a;
    lamp.r = 1.4;
    E.post.p.dof = 1;
    E.post.p.focus = d;
    E.post.p.range = 0.16;
  };
  E.late.push(pose);
  const fz = P.frozen;
  P.frozen = true;
  s.modal++;
  const want = { k: 'mini' as const, auto: () => ui.found(null) };
  s.want = want;
  A.sfx('find', { v: 0.7 });
  if (f.hear) s.bg(s.wait(0.7).then(() => f.hear!()));
  try {
    await s.p<void>((res) => {
      ui.found({ f, first, n: count(ofKind(f.kind)), of: ofKind(f.kind).length }).then(() => res());
      return () => ui.found(null);
    });
    const off = s.hook((dt) => (out = Math.min(1, out + dt * 4)));
    await s.wait(0.25);
    off();
  } finally {
    E.late = E.late.filter((x) => x !== pose);
    hold.removeFromParent();
    if (!sheet(f)) g.traverse((o: any) => o.geometry?.dispose());
    lamp.i = 0;
    s.modal--;
    P.frozen = fz;
    if (s.want === want) s.want = null;
  }
}
/** somebody hands something over: it is kept, and looked at. Nothing happens if they already have it */
export async function gain(s: Dir, id: string) {
  const f = FINDS.get(id);
  if (!f || has(id)) return false;
  keep(id);
  await show(s, f);
  return true;
}
/**
 * Leave a find somewhere. `at` is a mark, [x, z] (on the ground) or [x, y, z]. Returns the object, or null when the player already has it.
 * It catches the light when you are close. Picking it up never blocks the scene.
 */
export function drop(
  s: Dir,
  id: string,
  at: any,
  o: {
    yaw?: number;
    tilt?: number;
    r?: number;
    label?: string;
    glint?: boolean;
    scale?: number;
    /** what has to be moved out of the way before one can get at it */
    first?: (s: Dir) => Promise<void>;
    then?: () => void;
  } = {},
) {
  const f = FINDS.get(id);
  if (!f) throw new Error('no find called ' + id);
  if (has(id) || s.fast) return null;
  const p = s.pt(at).clone(),
    g = object(f),
    w = s.w;
  g.rotation.set(o.tilt ?? (sheet(f) ? -Math.PI / 2 : 0), o.yaw ?? 0, 0, 'YXZ');
  if (o.scale) g.scale.setScalar(o.scale);
  g.position.copy(p);
  /* what a Builder has made does not notice by itself that it has been moved */
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  g.position.y += p.y - b.min.y + 0.004;
  w.scene.add(g);
  const c = b.getCenter(V());
  c.y += p.y - b.min.y;
  const star = halo('#fff1cf', 0.12, 1);
  star.position.copy(c).setY(c.y + (b.max.y - b.min.y) * 0.4);
  if (o.glint !== false) w.scene.add(star);
  const tick = (_dt: number, t: number) => {
    const d = c.distanceTo(E.player.focus()),
      q = smooth(9, 3.5, d) * Math.pow(Math.max(0, Math.sin(t * 1.9 + c.x)), 14);
    star.scale.setScalar(0.05 + 0.22 * q);
    (star.material as THREE.SpriteMaterial).opacity = q * 0.85;
  };
  w.ups.push(tick);
  w.use(
    'find ' + id,
    c,
    o.label || (f.kind === 'loon' ? 'Is that a loon?' : f.kind === 'note' ? 'Read it' : 'Pick it up'),
    () => {
      w.unuse('find ' + id);
      w.ups = w.ups.filter((u) => u !== tick);
      star.removeFromParent();
      const got = async () => {
        await o.first?.(s);
        g.removeFromParent();
        E.player.a?.do(c.y - E.player.pos.y < 0.55 ? 'low' : 'reach');
        keep(id);
        await show(s, f);
        o.then?.();
      };
      s.bg(got());
    },
    { r: o.r ?? 1.5 },
  );
  return g;
}

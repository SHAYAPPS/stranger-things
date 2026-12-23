// Take something off its place, hold it up to the light, turn it over or open it, and put it back where it was.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { glide } from '../../story/kit';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, damp, lerp, PI } from '../../core/util';
import type { Painter } from './sheet';
export interface Held {
  /** size in metres */
  w: number;
  h: number;
  /** the pictures are painted for this many units and drawn as sharp as they need to be */
  px: [number, number];
  front: Painter;
  /** what is on the other side */
  back?: Painter;
  /** it folds, like a card: what is on the right-hand page inside */
  in_?: Painter;
  /** colour of its edges, and how thick it is */
  edge?: string;
  d?: number;
  /** a frame round the picture */
  frame?: { c: string; w: number };
}
const face = (p: Painter, px: [number, number]) => {
  const k = 640 / Math.max(px[0], px[1]),
    [c, g] = canvas(Math.round(px[0] * k), Math.round(px[1] * k));
  g.scale(k, k);
  p(g, px[0], px[1]);
  return new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.85 });
};
/**
 * Holds the thing in front of the camera. `from` is where it hangs or stands (its middle), `ori` is hidden while it is up.
 * Inside `f` you get `turn()` (the other side), `open()` (a card) and the usual director calls
 */
export async function lift(
  s: Dir,
  what: Held,
  from: THREE.Vector3,
  yaw: number,
  ori: THREE.Object3D | null,
  f: (o: { turn(): Promise<void>; open(): Promise<void> }) => Promise<void>,
) {
  if (s.fast || s.skipping) {
    await f({ turn: async () => {}, open: async () => {} });
    return;
  }
  const g = new THREE.Group(),
    { w, h } = what,
    d = what.d ?? 0.0016,
    edge = new THREE.MeshStandardMaterial({ color: what.edge || '#f2ead6', roughness: 0.8 }),
    mats: THREE.MeshStandardMaterial[] = [edge],
    plane = (p: Painter, z: number, back = false) => {
      const m = face(p, what.px),
        q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      mats.push(m);
      q.position.z = z;
      if (back) q.rotation.y = PI;
      return q;
    },
    slab = (W: number, H: number, D: number, m: THREE.Material = edge) => new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m);
  const cover = new THREE.Group();
  if (what.in_) {
    /* the back page stays, the cover swings at its left edge */
    g.add(slab(w, h, d), plane(what.in_, d / 2 + 0.0004));
    cover.position.set(-w / 2, 0, d);
    const c = new THREE.Group();
    c.position.x = w / 2;
    c.add(slab(w, h, d), plane(what.front, d / 2 + 0.0004));
    cover.add(c);
    g.add(cover);
  } else {
    if (what.frame) {
      const m = new THREE.MeshStandardMaterial({ color: what.frame.c, roughness: 0.6 }),
        q = what.frame.w;
      mats.push(m);
      for (const k of [1, -1]) {
        const a = slab(w + q * 2, q, d, m),
          b = slab(q, h, d, m);
        a.position.y = (k * (h + q)) / 2;
        b.position.x = (k * (w + q)) / 2;
        g.add(a, b);
      }
      g.add(slab(w, h, d * 0.5));
    } else g.add(slab(w, h, d));
    g.add(plane(what.front, d * (what.frame ? 0.25 : 0.5) + 0.0005));
    if (what.back) g.add(plane(what.back, -(d * (what.frame ? 0.25 : 0.5) + 0.0005), true));
  }
  s.w.scene.add(g);
  const home = from.clone(),
    q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    flip = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    aim = new THREE.Vector3(),
    /* so far away that it fills about two thirds of the height, and a little lower than the middle, above the words */
    fov = 32,
    dist = (h * 1.42) / (2 * Math.tan((fov * PI) / 360)) + 0.05;
  let k = 0,
    side = 0,
    lid = 0,
    lidT = 0,
    t = 0;
  const place = (dt: number) => {
    t += dt;
    lid = damp(lid, lidT, 4.2, dt);
    cover.rotation.y = -lid * 2.55;
    aim
      .set(-0.012 + 0.0022 * Math.sin(t * 0.9) - (what.in_ ? -lid * w * 0.42 : 0), 0.012 + 0.002 * Math.sin(t * 1.3), -dist)
      .applyQuaternion(E.cam.quaternion);
    aim.add(E.cam.position);
    flip.setFromAxisAngle(up, side * PI + 0.05 * Math.sin(t * 0.7));
    g.position.lerpVectors(home, aim, k);
    g.quaternion.copy(q0).slerp(E.cam.quaternion.clone().multiply(flip), k);
  };
  place(0);
  if (ori) ori.visible = false;
  const off = s.hook(place),
    eye = E.player.pos.clone();
  eye.y += (E.player.a?.look?.h ?? 1.5) * 0.93;
  try {
    await s.cut(async () => {
      s.shot({ from: eye, look: home, fov, dur: 60, hand: 0.25, dof: 0, glow: 0.5 } as any);
      A.sfx('paper', { v: 0.5, p: home });
      await glide(s, 0.75, (q) => (k = q));
      await f({
        turn: async () => {
          A.sfx('paper', { v: 0.45 });
          await glide(s, 0.7, (q) => (side = q));
        },
        open: async () => {
          A.sfx('paper', { v: 0.55, r: 0.9 });
          lidT = 1;
          await s.wait(0.6);
        },
      });
      A.sfx('paper', { v: 0.35, r: 1.1 });
      lidT = 0;
      const s0 = side;
      await glide(s, 0.6, (q) => {
        k = 1 - q;
        side = lerp(s0, 0, clamp(q * 1.4));
      });
    });
  } finally {
    off();
    if (ori) ori.visible = true;
    g.removeFromParent();
    g.traverse((o: any) => o.geometry?.dispose());
    for (const m of mats) {
      m.map?.dispose();
      m.dispose();
    }
  }
}

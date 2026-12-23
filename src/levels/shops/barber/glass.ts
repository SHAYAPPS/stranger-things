// Two mirrors that look at each other. What one shows is drawn for real, from where your eye would be behind the glass; in it hangs the
// other one, with a picture of its own, and so on, three or four rooms deep, a little greener and a little smaller every time.
//
// The trick is cheap: the camera behind the glass looks through the frame as through a window, so the picture fits the frame exactly and
// needs no special material. Only what is on LAYER is drawn, and the pictures take turns: one or two of them per frame.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import { E } from '../../../core/engine';
import { C, V } from '../../../core/util';
import type { Shop } from '../shell';
/** what the mirrors can see, and what they still see in the second mirror and further down */
export const LAYER = 6,
  DEEP = 7;
/** whoever and whatever stands in the room; nothing smaller than a hat, and further down nothing smaller than a chair */
const show = (o: THREE.Object3D, all = false) =>
  o.traverse((c: any) => {
    let r = 9;
    if (!all && c.isMesh) {
      if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere();
      r = c.geometry.boundingSphere.radius;
    }
    if (r > 0.24) c.layers.enable(LAYER);
    if (r > 0.5) c.layers.enable(DEEP);
  });
export interface Pane {
  /** the plane, in the shop: x, the two ends along z, the two heights. `n` is the way it faces along x */
  x: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  n: 1 | -1;
}
interface Glass {
  m: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  c: THREE.Vector3;
  n: THREE.Vector3;
  r: THREE.Vector3;
  w: number;
  h: number;
  /** its own picture first, then the one in the other glass inside it, and so on */
  chain: THREE.WebGLRenderTarget[];
  stale: boolean;
}
export interface Mirrors {
  /** let the mirrors see these too (people are found by themselves) */
  show(...o: THREE.Object3D[]): void;
  /** things that stand only in the mirrors: the front of the shop, which belongs to the street */
  only(o: THREE.Object3D): void;
  /** draw calls the last frame has cost */
  calls: number;
}
export function mirrors(w: World, S: Shop, a: Pane, b: Pane): Mirrors {
  /* where the row of rooms ends nobody should notice: the colors of one more room, from the chairs up to the ceiling, out of focus */
  const end = new THREE.DataTexture(
    new Uint8Array(
      [
        [104, 106, 100],
        [122, 128, 120],
        [96, 122, 102],
        [100, 126, 104],
        [138, 130, 100],
      ].flatMap((c) => [...c, 255]),
    ),
    1,
    5,
  );
  end.colorSpace = THREE.SRGBColorSpace;
  end.magFilter = end.minFilter = THREE.LinearFilter;
  end.needsUpdate = true;
  w.disposables.push(end);
  const lvl = E.q.msaa ? 2 : E.q.ao ? 1 : 0,
    deep = [2, 3, 4][lvl],
    base = [640, 1024, 1536][lvl];
  const mk = (p: Pane): Glass => {
    const W = Math.abs(p.z1 - p.z0),
      H = p.y1 - p.y0,
      c = S.at(p.x, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2),
      n = S.at(p.n, 0, 0).sub(S.at(0, 0, 0)),
      r = n.clone().cross(V(0, 1, 0));
    const g = new THREE.BufferGeometry(),
      q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        q.flatMap(([i, j]) =>
          c
            .clone()
            .addScaledVector(r, (i * W) / 2)
            .setY(c.y + (j * H) / 2)
            .toArray(),
        ),
        3,
      ),
    );
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        q.flatMap(([i, j]) => [(i + 1) / 2, (j + 1) / 2]),
        2,
      ),
    );
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        q.flatMap(() => n.toArray()),
        3,
      ),
    );
    g.setIndex([0, 2, 1, 0, 3, 2]);
    /* old glass: it keeps a tenth of the light, and more of the red than of the green */
    const mt = new THREE.MeshBasicMaterial({ map: end, color: C('#ffffff').setRGB(0.84, 0.9, 0.86), side: THREE.DoubleSide, fog: false }),
      m = new THREE.Mesh(g, mt);
    S.room.g.add(m);
    w.disposables.push(mt, g);
    const chain = Array.from({ length: deep }, (_, i) => {
      const k = [1, 0.62, 0.42, 0.3][i],
        x = Math.round(base * k),
        t = new THREE.WebGLRenderTarget(x, Math.max(32, Math.round((x * H) / W)), {
          type: THREE.HalfFloatType,
          samples: i || lvl < 2 ? 0 : 4,
          generateMipmaps: false,
        });
      w.disposables.push(t);
      return t;
    });
    return { m, mat: mt, c, n, r, w: W, h: H, chain, stale: true };
  };
  const A = mk(a),
    B = mk(b),
    cam = new THREE.PerspectiveCamera(),
    e = V(),
    d = V(),
    was = V(1e6, 0, 0),
    fr = new THREE.Frustum(),
    pm = new THREE.Matrix4(),
    box = new Map<Glass, THREE.Box3>([
      [A, new THREE.Box3().setFromObject(A.m)],
      [B, new THREE.Box3().setFromObject(B.m)],
    ]);
  cam.matrixAutoUpdate = false;
  cam.matrixWorldAutoUpdate = false;
  const flip = (p: THREE.Vector3, g: Glass) => p.addScaledVector(g.n, -2 * d.subVectors(p, g.c).dot(g.n));
  const Q: Mirrors = {
    show: (...o) => o.forEach((x) => show(x)),
    only: (o) =>
      o.traverse((c) => {
        c.layers.set(LAYER);
        c.layers.enable(DEEP);
      }),
    calls: 0,
  };
  /** picture k of the chain that starts in g: look out of the glass it hangs in, from as far behind it as the eye is away */
  const draw = (g: Glass, k: number) => {
    const o = g === A ? B : A,
      here = k % 2 ? o : g,
      there = k % 2 ? g : o;
    e.copy(E.cam.position);
    for (let i = 0; i <= k; i++) flip(e, i % 2 ? o : g);
    cam.layers.set(k ? DEEP : LAYER);
    const dist = Math.max(0.05, -d.subVectors(e, here.c).dot(here.n)),
      x = d.dot(here.r),
      y = d.y,
      near = dist + 0.004,
      s = near / dist;
    cam.matrixWorld.makeBasis(here.r, d.set(0, 1, 0), here.n.clone().negate()).setPosition(e);
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.makePerspective((-x - here.w / 2) * s, (-x + here.w / 2) * s, (-y + here.h / 2) * s, (-y - here.h / 2) * s, near, near + 40);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    here.m.visible = false;
    there.mat.map = g.chain[k + 1]?.texture ?? end;
    const r = E.r,
      auto = r.shadowMap.autoUpdate,
      mw = w.scene.matrixWorldAutoUpdate,
      back = r.getRenderTarget(),
      bg = w.scene.background;
    r.shadowMap.autoUpdate = false;
    w.scene.matrixWorldAutoUpdate = false;
    w.scene.background = null;
    r.setRenderTarget(g.chain[k]);
    r.clear();
    const c0 = r.info.render.calls;
    r.render(w.scene, cam);
    Q.calls += r.info.render.calls - c0;
    r.setRenderTarget(back);
    r.shadowMap.autoUpdate = auto;
    w.scene.matrixWorldAutoUpdate = mw;
    w.scene.background = bg;
    here.m.visible = true;
  };
  let n = 0,
    look = 0;
  const late = () => {
    if (E.world !== w) return;
    Q.calls = 0;
    if (!S.room.on || !E.draw) {
      A.stale = B.stale = true;
      return;
    }
    const inside = d.subVectors(E.cam.position, A.c).dot(A.n) > 0.02 && d.subVectors(E.cam.position, B.c).dot(B.n) > 0.02;
    if (!inside) return;
    if (--look < 0) {
      look = 20;
      show(E.pool.g, true);
      show(S.room.g);
      for (const p of w.actors) if (p.root && Math.abs(p.pos.x - A.c.x) < 12 && Math.abs(p.pos.z - A.c.z) < 9) show(p.root, true);
    }
    n++;
    E.cam.updateMatrixWorld();
    fr.setFromProjectionMatrix(pm.multiplyMatrices(E.cam.projectionMatrix, E.cam.matrixWorldInverse));
    const jump = was.distanceTo(E.cam.position) > 0.3;
    was.copy(E.cam.position);
    if (jump) {
      A.stale = B.stale = true;
      w.scene.updateMatrixWorld();
    }
    const seen = [A, B].filter((g) => fr.intersectsBox(box.get(g)!) || ((g.stale = true), false));
    for (const g of seen) {
      if (g.stale) {
        /* after a cut everything is drawn at once, the deepest first */
        for (let k = deep - 1; k >= 0; k--) draw(g, k);
        g.stale = false;
      }
    }
    if (seen.length && !jump) {
      const g = seen[(n >> 1) % seen.length],
        rest = 1 + ((n >> 2) % (deep - 1));
      if (lvl === 2) {
        for (const q of seen) if (q === g || seen.length < 2) draw(q, 0);
        if (n % 2) draw(g, rest);
      } else if (n % (lvl ? 1 : 3) === 0) draw(g, (lvl ? n : (n / 3) | 0) % 2 ? rest : 0);
    }
    A.mat.map = A.chain[0].texture;
    B.mat.map = B.chain[0].texture;
  };
  E.late.push(late);
  w.disposables.push({ dispose: () => void (E.late = E.late.filter((f) => f !== late)) });
  Q.show(S.room.g);
  return Q;
}

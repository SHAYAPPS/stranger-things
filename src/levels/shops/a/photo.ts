// What you see in a shop's window from across the street, where the inside is not drawn: a photograph of that very room, taken once, through each pane,
// from the middle of the pavement. It replaces the painted card of the shell. And: only one inside at a time.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Shop } from '../shell';
import { E } from '../../../core/engine';
import { glow } from '../../../gfx/materials';
const queue = new WeakMap<World, number>();
/**
 * `see`: how near the camera has to be to the middle of the room before it is really drawn. `k`: how bright the picture is.
 * While the player is inside another shop this one is switched off altogether
 */
export function photograph(w: World, S: Shop, o: { see?: number; k?: number; eye?: [number, number, number] } = {}) {
  const R = S.room,
    see = o.see ?? R.r,
    n = queue.get(w) || 0;
  queue.set(w, n + 1);
  let t = 0.55 + n * 0.12,
    done = false;
  w.ups.push((dt) => {
    const h = w.here,
      other = !!h?.interior && h.n !== S.id && !h.n.startsWith(S.id + '.');
    R.r = other ? -5 : see;
    if (done || (t -= dt) > 0 || !E.draw || E.world !== w) return;
    done = true;
    take(w, S, o.k ?? 0.8, o.eye || [0, 1.55, 6.5]);
  });
}
function take(w: World, S: Shop, k: number, eye: [number, number, number]) {
  const alt = S.room.alt;
  if (!alt) return;
  const r = E.r,
    sc = w.scene,
    P = E.pool,
    was = sc.children.map((c) => c.visible),
    on = S.room.g.visible,
    lamps = w.lights.filter((l) => l.tag === S.id && l.on && !l.noPool).sort((a, b) => b.i * b.r - a.i * a.r),
    old = P.pts.map((p) => ({ x: p.position.clone(), c: p.color.clone(), i: p.intensity, d: p.distance })),
    sun = P.sun.intensity,
    torch = P.torch.intensity,
    key = P.key.intensity,
    auto = r.shadowMap.autoUpdate,
    to = r.getRenderTarget(),
    bg = sc.background;
  for (const c of sc.children) c.visible = c === S.room.g || c === P.g;
  sc.background = null;
  P.pts.forEach((p, i) => {
    const l = lamps[i];
    p.intensity = l ? l.i : 0;
    if (!l) return;
    p.position.copy(l.p);
    p.color.copy(l.c);
    p.distance = l.r;
  });
  P.sun.intensity = P.torch.intensity = P.key.intensity = 0;
  r.shadowMap.autoUpdate = false;
  const cam = new THREE.PerspectiveCamera(),
    from = S.at(...eye);
  cam.position.copy(from);
  cam.rotation.y = S.yaw(0);
  cam.updateMatrixWorld();
  cam.matrixAutoUpdate = false;
  for (const m of alt.children as THREE.Mesh[]) {
    /* the pane as seen from the pavement: a window cut out of the view, with everything in front of it left out */
    const g = (m.geometry as THREE.PlaneGeometry).parameters,
      c = m.position
        .clone()
        .sub(from)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), -S.yaw(0)),
      d = -c.z,
      W = Math.round(Math.min(768, g.width * 84)),
      H = Math.round(g.height * 84),
      rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    cam.projectionMatrix.makePerspective(c.x - g.width / 2, c.x + g.width / 2, c.y + g.height / 2, c.y - g.height / 2, d, d + S.D + 2);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    r.setRenderTarget(rt);
    r.clear();
    r.render(sc, cam);
    m.material = glow('#ffffff', k, { map: rt.texture });
    w.disposables.push(rt);
  }
  r.setRenderTarget(to);
  r.shadowMap.autoUpdate = auto;
  P.sun.intensity = sun;
  P.torch.intensity = torch;
  P.key.intensity = key;
  P.pts.forEach((p, i) => {
    p.position.copy(old[i].x);
    p.color.copy(old[i].c);
    p.intensity = old[i].i;
    p.distance = old[i].d;
  });
  sc.background = bg;
  sc.children.forEach((c, i) => (c.visible = was[i]));
  S.room.g.visible = on;
}

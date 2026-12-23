// ?lab=<level>:<variant>&at=x,y,z&look=x,y,z&fov=  — stills of a level for checking and for the art book
import * as THREE from 'three';
import { E } from './core/engine';
import { LEVELS } from './levels/index';
import { Actor } from './actors/actor';
export async function lab(app: HTMLElement) {
  const q = new URLSearchParams(location.search);
  await Promise.all(
    ['400 40px Caprasimo', '600 20px Overpass', '800 20px Overpass', '400 20px "Permanent Marker"', '400 20px "Courier Prime"'].map((f) =>
      document.fonts.load(f, 'Aa'),
    ),
  );
  const tI = performance.now();
  E.init(app);
  const [l, v] = (q.get('lab') || 'shore:gold').split(':');
  const t0 = performance.now();
  const w = LEVELS[l](v);
  const t1 = performance.now();
  E.setWorld(w);
  const t2 = performance.now();
  const n3 = (s: string | null, d: number[]) => (s ? s.split(',').map(Number) : d);
  for (const c of (q.get('cast') || '').split(';').filter(Boolean)) {
    const [id, x, z, yaw, mode, y] = c.split(',');
    const a = new Actor(id);
    a.add(w).put(+x, y ? +y : w.phys.ground(+x, +z, n3(q.get('at'), [0, 2, 0])[1]), +z, +yaw || 0);
    if (mode) a.an.mode = mode as any;
  }
  const at = n3(q.get('at'), [4, 2.4, -60]),
    lk = n3(q.get('look'), [0, 1.2, 0]);
  (window as any).E = E;
  E.cine = true;
  E.move({ from: at, look: lk, fov: +(q.get('fov') || 46), dur: 9999, hand: 0, dof: +(q.get('dof') || 0), range: 6 });
  for (let i = 0; i < 40; i++) E.step(1 / 30);
  let k = 0;
  const ts: number[] = [];
  const f = () => {
    const a = performance.now();
    E.tick(1 / 30);
    E.r.getContext().finish();
    ts.push(Math.round(performance.now() - a));
    if (++k === 4) {
      const inf = E.r.info;
      console.log(
        `LAB ${l}:${v} build ${(t1 - t0).toFixed(0)}ms calls ${inf.render.calls} tris ${(inf.render.triangles / 1000).toFixed(0)}k prog ${inf.programs?.length} init ${(t0 - tI).toFixed(0)} set ${(t2 - t1).toFixed(0)} frames ${ts.join(' ')}`,
      );
      (window as any).__ready = true;
    }
    if (k < 6 || q.has('live')) requestAnimationFrame(f);
  };
  f();
  void THREE;
}

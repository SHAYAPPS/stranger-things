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
  const n3 = (s: string | null, d: number[]) => (s ? s.split(',').map(Number) : d);
  let t0 = 0,
    t1 = 0;
  const go = (l: string, v: string, q: URLSearchParams) => {
    t0 = performance.now();
    const w = LEVELS[l](v);
    t1 = performance.now();
    E.setWorld(w);
    for (const c of (q.get('cast') || '').split(';').filter(Boolean)) {
      const [id, x, z, yaw, mode, y] = c.split(',');
      const a = new Actor(id);
      a.add(w).put(+x, y ? +y : w.phys.ground(+x, +z, n3(q.get('at'), [0, 2, 0])[1]), +z, +yaw || 0);
      if (mode) a.an.mode = mode as any;
    }
  };
  go(l, v, q);
  const t2 = performance.now();
  (window as any).E = E;
  E.cine = true;
  /** stand somewhere else in the same level: one page can take many pictures */
  const stand = (p: URLSearchParams) => {
    E.move({
      from: n3(p.get('at'), [4, 2.4, -60]),
      look: n3(p.get('look'), [0, 1.2, 0]),
      fov: +(p.get('fov') || 46),
      dur: 9999,
      hand: 0,
      dof: +(p.get('dof') || 0),
      range: 6,
    });
    for (let i = 0; i < 40; i++) E.step(1 / 30);
  };
  (window as any).__stand = (s: string) => {
    stand(new URLSearchParams(s));
    for (let i = 0; i < 24 && E.world; i++) E.pool.update(E.world, E.cam.position, E.aim, 0.05, E.t);
    E.tick(1 / 30);
    E.tick(1 / 30);
    E.r.getContext().finish();
  };
  /** another level in the same page: surfaces and shaders are there already, so it takes seconds instead of minutes */
  (window as any).__go = (lab: string, s: string) => {
    const [l, v] = lab.split(':');
    go(l, v, new URLSearchParams(s));
    (window as any).__stand(s);
  };
  stand(q);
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

// The sandbox for how the game feels in the hands: ?try=yard. tests/players.mjs plays in it with real keys, a mouse, a pad and thumbs.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { World } from '../core/world';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { mat } from '../gfx/materials';
import { bench, streetLamp } from '../kit/ext';
import { V, PI } from '../core/util';
const q = new URLSearchParams(location.search);
/** a bare yard, 120 m long: a wall with one gap in it, five steps, a doorway, a lamppost, and nothing that moves */
function yard() {
  const w = new World(16),
    b = w.b;
  w.name = 'yard';
  w.env = {
    fog: { c: '#3a4650', d: 0.006, max: 0.9 },
    bg: '#46525c',
    sun: { c: '#ffe2b8', i: 2.2, dir: [0.4, 0.7, -0.3] },
    hemi: { s: '#a8b8c8', g: '#5a5348', i: 1.1 },
    env: 0.6,
    amb: 'shorenight',
    surface: 'road',
    post: { exposure: 1 },
  };
  w.phys.bounds = [-20, -20, 20, 110];
  b.use(mat('asphalt'), '#8a8a88');
  b.box(0, -0.1, 45, 60, 0.1, 150);
  /* metres, to see how fast something goes */
  b.use(mat(null, { rough: 0.9 }), '#d8d0b8');
  for (let z = -10; z < 110; z += 5) b.box(-3, 0, z, z % 10 ? 0.3 : 0.8, 0.012, 0.06);
  b.use(mat('brick'), '#b8785a');
  /* a long wall, 3 m high, with a doorway 0.95 m wide at x = 8.5 */
  b.box(-1, 0, 6, 18, 3, 0.25, { solid: true });
  b.box(13.98, 0, 6, 10, 3, 0.25, { solid: true });
  /* five steps onto a platform */
  b.use(mat('concrete'), '#a8a498');
  for (let i = 0; i < 5; i++) b.box(-14, 0, -6 + i * 0.32, 3, 0.18 * (i + 1), 0.33);
  w.phys.ramp(-14, -5.36, 3, 1.6, 0, 0.9, 0);
  b.box(-14, 0, -2.5, 3, 0.9, 4.1, { solid: true });
  /* two crates with 0.5 m between them: too tight to walk through straight, not too tight for a person */
  b.use(mat('plank'), '#a07848');
  b.box(10.72, 0, -4, 1, 1, 1, { solid: true });
  b.box(12.24, 0, -4, 1, 1, 1, { solid: true });
  bench(b, -6, 0, -10, 0);
  streetLamp(w, 3, 14, PI);
  w.mark('start', 0, -6, 0);
  w.mark('far', 0, 100, PI);
  return w.build();
}
/** the yard. &hold=1 only the bell, &stealth=1 somewhere to hide and nobody to hide from */
async function tryYard(s: Dir) {
  const w = await s.level(yard),
    a = s.actor(q.get('who') || 'june', 'start'),
    done: string[] = [];
  (window as any).__yard = { done, s };
  const mark = (id: string, p: THREE.Vector3, label: string, o: any = {}) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), mat(null, { color: o.must ? '#ffb454' : '#7fb8ae', rough: 0.6, vc: false }));
    b.position.copy(p);
    w.scene.add(b);
    w.use(id, p, label, () => done.push(id), { r: 1.7, ...o });
  };
  s.play(a);
  E.player.canLight = true;
  mark('behind', V(0, 1, 7.1), 'Behind the wall');
  mark('story', V(-4.6, 1, 0), 'Story thing', { must: true });
  mark('side', V(-3.4, 1, 0), 'Small thing');
  mark('bell', V(4, 1, -2), 'Ring the bell', { hold: 1.2 });
  if (q.has('stealth')) {
    s.stealth = true;
    w.hide(14, -8, PI, true);
  }
  s.goal('Walk about');
  await s.fadeIn(0.2);
  await s.until(() => false);
}
export const tries: Record<string, (s: Dir) => Promise<void>> = { yard: tryYard };
void ui;

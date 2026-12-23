// Things to find, without the scenes they lie in:
//   ?try=wall&kind=keep           nine of a kind on a wall, the way they are held up; every two seconds the next nine
//   ?try=places&as=three-dollars  goes from one hidden thing to the next: a second from close by, a second from where a player would see it.
//                                 Without `as` it walks through the whole season, `ep=4` through one episode
//   ?try=find&id=keep-1954        one of them in the hand (src/tries/core.ts)
//   ?try=friday&at=x,z,yaw        the Friday after (`lantern-night-again`) for somebody who has found everything and asked everybody. `have=keep-1962,keep-1964`: only these.
//                                 `level=house:dawn&as=everybodys-home` for the morning at home. It writes into this browser's saved season
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { emptyRoom } from '../levels/empty';
import { LEVELS } from '../levels/index';
import { ui } from '../ui/ui';
import { E } from '../core/engine';
import { V } from '../core/util';
import { FINDS, HIDDEN, object, ofKind, sheet, thirtySix, type Kind } from '../play/finds';
import { season } from '../play/state';
const q = new URLSearchParams(location.search);
/** nine at a time, each as big as the others, so that a picture can show whether they are any good. The next nine come after two seconds */
async function wall(s: Dir) {
  const w = await s.level(() => emptyRoom('wall', '')),
    ids = q.get('id')?.split(','),
    all = ids ? ids.map((i) => FINDS.get(i)!) : ofKind((q.get('kind') || 'keep') as Kind),
    per = +(q.get('per') || 9),
    ry = +(q.get('ry') || 0),
    cols = Math.ceil(Math.sqrt(per * 1.6));
  let g = new THREE.Group(),
    now = -1;
  const put = (n: number) => {
    now = n;
    g.removeFromParent();
    g = new THREE.Group();
    all.slice(n * per, (n + 1) * per).forEach((f, i) => {
      const o = object(f),
        b = new THREE.Box3().setFromObject(o),
        z = b.getSize(new THREE.Vector3()),
        mid = f.grip?.at ? new THREE.Vector3(...f.grip.at) : b.getCenter(new THREE.Vector3()),
        flat = sheet(f),
        k = flat ? Math.min(0.92 / z.y, 1.1 / z.x) : 0.8 / Math.max(f.grip?.tall ?? z.y, f.grip?.tall ? 0 : Math.hypot(z.x, z.z) * 0.7),
        h = new THREE.Group();
      o.scale.setScalar(k);
      o.position.copy(mid).multiplyScalar(-k);
      h.add(o);
      h.rotation.set(f.grip?.rx ?? (!flat && z.y < 0.45 * Math.max(z.x, z.z) ? 0.95 : 0.1), flat ? 0 : (f.grip?.ry ?? -0.5) + ry, 0);
      h.position.set(((i % cols) - (cols - 1) / 2) * 1.2, 1.4 - (Math.floor(i / cols) - (Math.ceil(per / cols) - 1) / 2) * 1.06, -3.2);
      g.add(h);
    });
    w.scene.add(g);
  };
  const key = new THREE.DirectionalLight('#ffe2b8', 2.6);
  key.position.set(-2, 3.4, 3);
  key.target.position.set(0, 1.2, -3.2);
  w.scene.add(key, key.target);
  E.cine = true;
  s.shot({ from: [0, 1.4, 0.2], look: [0, 1.4, -3.2], fov: +(q.get('fov') || 50), dur: 999, hand: 0 });
  const first = +(q.get('n') || 0),
    pages = Math.ceil(all.length / per);
  s.hook(() => {
    const n = (first + Math.floor(s.t / 2)) % pages;
    if (n !== now) put(n);
  });
  await s.fadeIn(0.1);
  await s.until(() => false);
}
/** the level each scene opens first, in the order of the season: only for looking at places, the scenes themselves say it properly */
const SCENES: [ep: number, scene: string, level: string, v: string][] = [
  [1, 'last-goodnight', 'oldtown', 'bell'],
  [1, 'three-dollars', 'town', 'day-mon'],
  [1, 'nobody-move-it', 'loft', 'mon'],
  [1, 'road-into-the-lake', 'shore', 'gold'],
  [1, 'beat-the-lamps', 'town', 'dusk-mon'],
  [1, 'three-plates', 'house', 'evening'],
  [1, 'a-shortcut', 'shore', 'fog'],
  [1, 'twelve-past-three', 'house', 'night'],
  [2, 'fourteen-hours', 'shore', 'grey'],
  [2, 'here', 'school', 'tue'],
  [2, 'toast', 'house', 'day'],
  [2, 'everything-beeps', 'loft', 'tue'],
  [2, 'three-gardens', 'town', 'night-tue'],
  [2, 'midnight-to-six', 'station', 'night'],
  [3, 'have-you-seen-him', 'town', 'day-wed'],
  [3, 'one-coat-hanger', 'station', 'day'],
  [3, 'three-bearings', 'town', 'dusk-wed'],
  [3, 'shoreline-road', 'town', 'night-wed'],
  [3, 'row-f', 'drivein', 'wed'],
  [3, 'on-the-line', 'shore', 'night'],
  [3, 'third-plate', 'house', 'night'],
  [4, 'somebody-elses-house', 'oldtown', 'deep'],
  [4, 'thirty-five-octobers', 'archive', 'four'],
  [4, 'grade-six', 'oldtown', 'deep'],
  [4, 'same-projector', 'cinema', 'lyric'],
  [4, 'please-do-not-touch', 'museum', 'thu'],
  [4, 'you-got-old', 'archive', 'four'],
  [5, 'forty-lanterns', 'whitlock', 'thu'],
  [5, 'key-card', 'dam', 'inside'],
  [5, 'man-with-the-clipboard', 'dam', 'shaft'],
  [6, 'a-small-room', 'police', 'fri'],
  [6, 'one-with-your-name-on-it', 'town', 'fest-fri'],
  [6, 'live-for-once', 'town', 'fest-fri'],
  [6, 'tidy', 'shore', 'night'],
  [6, 'very-small-dog', 'shore', 'dawn'],
  [7, 'normal-amount-of-nice', 'house', 'home'],
  [7, 'twenty-two-cents', 'town', 'day-sat'],
  [7, 'the-last-call', 'station', 'sat'],
  [7, 'saturday-league', 'lanes', 'sat'],
  [7, 'hour-nobody-counts', 'house', 'sat'],
  [7, 'by-the-door', 'house', 'midnight'],
  [8, 'somebody-wrote-sorry', 'station', 'final'],
  [8, 'facing-the-front', 'oldtown', 'hour'],
  [8, 'goodnight-again', 'oldtown', 'hour'],
  [8, 'everybodys-home', 'house', 'dawn'],
  [8, 'lantern-night-again', 'town', 'fest-week'],
];
/** from one hidden thing to the next. `window.__places` says which one it is, for whoever takes the pictures */
async function places(s: Dir) {
  const as = q.get('as')?.split(','),
    ep = +(q.get('ep') || 0),
    G = window as any,
    ray = new THREE.Raycaster();
  for (const [e, id, l, v] of SCENES) {
    if (as ? !as.includes(id) : (ep && e !== ep) || !HIDDEN[id]) continue;
    if (!LEVELS[l]) continue;
    s.id = id;
    const [lev, vv] = q.get('level')?.split(':') || [l, v],
      w = await s.level(() => LEVELS[lev](vv)),
      all = w.inter.filter((i) => /^(find|loon|secret) /.test(i.id));
    await s.fadeIn(0.05);
    for (const n of all)
      for (const [far, up] of [
        [1, 0.5],
        [3.4, 1.15],
      ]) {
        const p = n.obj ? n.obj.getWorldPosition(V()) : n.p.clone(),
          g = w.phys.ground(p.x, p.z, p.y + 0.2);
        /* the freest direction, seen from the thing itself */
        let best = V(p.x, p.y + up, p.z + far),
          most = -1;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2,
            c = V(p.x + Math.sin(a) * far, Math.max(p.y + up, g + (far > 2 ? 1.6 : 0.3)), p.z + Math.cos(a) * far),
            d = c.clone().sub(p),
            L = d.length();
          ray.set(p.clone().addScaledVector(d.normalize(), 0.12), d);
          ray.far = L + 0.6;
          ray.camera = undefined as any;
          const h = ray.intersectObjects(
              w.scene.children.filter((o) => o.type !== 'Sprite'),
              true,
            ),
            k = (h.find((x) => (x.object as THREE.Mesh).isMesh && x.object.visible)?.distance ?? L + 0.6) - 0.02 * i;
          if (k > most) ((most = k), (best = c));
        }
        G.__places = { scene: id, id: n.id, far, at: p.toArray().map((x) => +x.toFixed(2)), free: +most.toFixed(2) };
        ui.note(n.id.replace(/^find /, ''), id);
        s.shot({ from: best, look: p, fov: 42, dur: 999, hand: 0 });
        await s.wait(1);
      }
    if (!all.length) console.log('SAY nothing hidden in ' + id);
  }
  G.__places = null;
  await s.until(() => false);
}
async function friday(s: Dir) {
  const have = q.get('have')?.split(',') ?? [...FINDS.keys()].filter((i) => !i.startsWith('try-'));
  for (const i of have) if (!season.found.includes(i)) season.found.push(i);
  for (const l of thirtySix) if (have.includes(l.id)) season.flags['recall.' + l.year] = true;
  const [l, v] = (q.get('level') || 'town:fest-week').split(':');
  s.id = q.get('as') || 'lantern-night-again';
  const w = await s.level(() => LEVELS[l](v)),
    [x, z, yaw] = (q.get('at') || (l === 'house' ? '0,1,0' : '12,45,0')).split(',').map(Number);
  s.play(s.actor(q.get('who') || (l === 'house' ? 'ray' : 'june'), [x, z], yaw));
  for (const id of q.get('with')?.split(',') ?? []) s.actor(id, w.marks[id] ?? [x + 1.2, z + 1.2], yaw + 2.4);
  E.player.canLight = true;
  await s.fadeIn(0.4);
  await s.until(() => false);
}
export const tries = { wall, places, friday };

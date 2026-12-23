// Things to find, without the scenes they lie in:
//   ?try=wall&kind=keep           nine of a kind on a wall, the way they are held up; every two seconds the next nine
//   ?try=find&id=keep-1954        one of them in the hand (src/tries/core.ts)
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { emptyRoom } from '../levels/empty';
import { FINDS, object, ofKind, sheet, type Kind } from '../play/finds';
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
export const tries = { wall };

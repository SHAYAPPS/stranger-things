// Television in Marrow: five channels, a dial, and a set that hums. The programmes are ours; nothing on it ever existed.
import * as THREE from 'three';
export interface Programme {
  /** 2 to 13 */
  ch: number;
  name: string;
  /** draws one picture, 320 x 240, `t` seconds in */
  draw: (g: CanvasRenderingContext2D, t: number) => void;
  /** what is said on it now and then, for the subtitles when somebody is watching */
  says?: string[];
}
export const PROGRAMMES: Record<string, Programme> = {};
export const programme = (id: string, p: Programme) => (PROGRAMMES[id] = p);
export interface Set_ {
  /** put this on the glass of a set */
  tex: THREE.CanvasTexture;
  /** what is on; null = snow */
  show(id: string | null): void;
  tick(dt: number): void;
}
/** a picture tube. Call `tick` from the level's `ups`, it draws about ten times a second */
export function tube(id: string | null = null): Set_ {
  const c = Object.assign(document.createElement('canvas'), { width: 320, height: 240 }),
    g = c.getContext('2d')!,
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  let on = id,
    t = 0,
    since = 1;
  const S: Set_ = {
    tex,
    show(n) {
      on = n;
      since = 1;
    },
    tick(dt) {
      t += dt;
      since += dt;
      if (since < 0.1) return;
      since = 0;
      const p = on ? PROGRAMMES[on] : null;
      if (p) p.draw(g, t);
      else
        for (let y = 0; y < 240; y += 4)
          for (let x = 0; x < 320; x += 4) {
            const v = (Math.random() * 200) | 0;
            g.fillStyle = `rgb(${v},${v},${v + 10})`;
            g.fillRect(x, y, 4, 4);
          }
      tex.needsUpdate = true;
    },
  };
  return S;
}

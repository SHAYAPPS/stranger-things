// What is on the glass while nobody stands there: the machine shows itself off to the room. For whoever builds the cabinets.
import * as THREE from 'three';
import { Board } from './board';
import { rows } from './champions';
import type { Cart } from './game';
import { Screen } from './screen';
export interface Attract {
  /** goes on the glass: put it in `map` or `emissiveMap`. Upright or lying, see W and H */
  tex: THREE.CanvasTexture;
  W: number;
  H: number;
  /** call it every frame while somebody is near enough to see it: ten pictures a second, and nothing at all in between */
  tick: (dt: number) => void;
  dispose: () => void;
}
let nth = 0;
export function attractOf(c: Cart, late = false): Attract {
  const cv = document.createElement('canvas'),
    g = cv.getContext('2d')!,
    img = g.createImageData(c.W, c.H),
    out = new Uint32Array(img.data.buffer),
    tex = new THREE.CanvasTexture(cv);
  cv.width = c.W;
  cv.height = c.H;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.anisotropy = 4;
  let b: Board | null = null,
    /* they do not all change their picture in the same frame, and they do not all begin with the title */
    acc = (nth++ * 0.037) % 0.1;
  const paint = () => {
    if (c.dead) {
      const s = new Screen(c.W, c.H);
      s.text('GAME OVER', c.W / 2, 84, 1, { mid: true, k: 3 });
      s.text('INSERT COIN', c.W / 2, 150, 1, { mid: true });
      s.paint(
        out,
        new Uint32Array(16).map((_, i) => (i ? 0xff140d0a : 0xff070504)),
      );
    } else {
      const s = b!.draw();
      s.paint(out, b!.pal);
    }
    g.putImageData(img, 0, 0);
    tex.needsUpdate = true;
  };
  return {
    tex,
    W: c.W,
    H: c.H,
    tick(dt) {
      if (c.dead) {
        if (acc >= 0) ((acc = -1), paint());
        return;
      }
      if ((acc += dt) < 0.1) return;
      if (!b) {
        const none = () => {};
        b = new Board(
          c,
          { rows: () => rows(c.id, late), place: () => -1, sign: () => -1, name: '', fx: none, voice: none, ev: none },
          false,
          nth * 13,
        );
        for (let i = 0; i < (nth * 197) % 700; i++) b.tick({ x: 0, y: 0, a: false, b: false });
      }
      acc = Math.min(acc - 0.1, 0.05);
      for (let i = 0; i < 6; i++) b.tick({ x: 0, y: 0, a: false, b: false });
      paint();
    },
    dispose: () => tex.dispose(),
  };
}

// What the projector throws on the wall: "The Dam and You" (1952), the same fourteen frames as in the hands-on filmstrip (src/play/mini/strip.ts).
import * as THREE from 'three';
import { canvas } from '../../core/util';
import { F, fit } from '../../kit/signs';
import { canvasTex } from '../../gfx/textures';
type Film = { slideTex(i: number): THREE.CanvasTexture };
/* found by itself as soon as it is in the tree */
const film = Object.values(import.meta.glob<Film>('../../play/mini/strip.ts', { eager: true }))[0];
export const FRAMES = 14;
/** frame i, 0 to 13, as a texture. Without the film there is only its title */
export function frameTex(i: number): THREE.CanvasTexture {
  if (film?.slideTex) return film.slideTex(i);
  const [c, g] = canvas(512, 384);
  g.fillStyle = '#d3532f';
  g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#1c5157';
  g.fillRect(0, 300, 512, 84);
  g.fillStyle = '#f3e4c0';
  fit(g, 'The Dam and You', 256, 170, 400, 74, F.cap);
  return canvasTex(c);
}

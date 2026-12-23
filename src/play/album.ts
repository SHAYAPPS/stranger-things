// Pictures of the player's own game. Big moments are kept quietly (`s.snap('wren')`), and the camera keeps what the player wants.
// They come back as "previously", in the credits and in the shoebox. Small on purpose: about 12 kB each, in the browser's own storage.
import { E, store } from '../core/engine';
export interface Picture {
  /** "3.wren-at-the-door", or "own.17" for one the player took */
  id: string;
  ep: number;
  /** a JPEG as a data URL */
  src: string;
  cap?: string;
}
const W = 384,
  H = 216,
  OWN = 24;
export const album: Picture[] = store.get('album', { p: [] as Picture[] }).p;
const save = () => store.set('album', { p: album });
let cv: HTMLCanvasElement | null = null;
/** keep the next picture that is drawn. The same id again replaces the old one */
export function take(id: string, ep: number, cap?: string) {
  E.shots.push((from) => {
    cv ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
    const g = cv.getContext('2d')!,
      k = Math.max(W / from.width, H / from.height),
      w = from.width * k,
      h = from.height * k;
    g.drawImage(from, (W - w) / 2, (H - h) / 2, w, h);
    const p: Picture = { id, ep, src: cv.toDataURL('image/jpeg', 0.72), cap },
      i = album.findIndex((q) => q.id === id);
    if (i < 0) album.push(p);
    else album[i] = p;
    /* room for so many of the player's own; the oldest goes first */
    const own = album.filter((q) => q.id.startsWith('own.'));
    if (own.length > OWN) album.splice(album.indexOf(own[0]), 1);
    save();
  });
}
/** the pictures kept from an episode, in the order they happened */
export const from = (ep: number) => album.filter((p) => p.ep === ep && !p.id.startsWith('own.'));

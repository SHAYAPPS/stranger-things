// Everything there is to find. `finds.ts` is how it works; the other files in this folder say what there is and in which scene it lies.
import { Dir } from '../../story/director';
export * from './finds';
/** what is hidden in a scene, by scene id. Called every time that scene opens a level: `s.levels` says which one it is (1 = the first), `s.w` is the level */
export const HIDDEN: Record<string, ((s: Dir) => void)[]> = {};
export const hidden = (scene: string, f: (s: Dir) => void) => (HIDDEN[scene] ??= []).push(f);
Dir.opened.push((s) => HIDDEN[s.id]?.forEach((f) => f(s)));
// ---------- what there is
import './keeps';
export { thirtySix, lost, called, foundOf, pop, type Lost, type Shoe } from './thirtysix';

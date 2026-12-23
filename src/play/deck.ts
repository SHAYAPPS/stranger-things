// June's tape deck as a tool: play a sound you have recorded, from where you stand or thrown a little way ahead, and whoever is listening goes to look.
import type { Dir } from '../story/director';
export interface Clip {
  id: string;
  /** on the label: "Moose, being told no" */
  name: string;
  /** the effect it plays (A.sfx) */
  sfx: string;
  /** who it works on: 'men' go and look, 'lamp' is hurt by it, 'both' */
  on: 'men' | 'lamp' | 'both' | 'nobody';
}
export const CLIPS: Record<string, Clip> = {};
/** give the player the deck for the rest of the scene, with these clips on it */
export function deck(_s: Dir, _clips: string[]) {}

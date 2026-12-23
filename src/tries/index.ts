// The sandbox: ?try=<name> runs one small scene by itself, so a shop, a conversation or a mini-game can be tried without an episode.
// One file per area (src/tries/<area>.ts), each exporting `tries`. Release builds leave all of this out.
import type { Dir } from '../story/director';
export type Try = (s: Dir) => Promise<void>;
const mods = import.meta.glob<{ tries: Record<string, Try> }>(['./*.ts', '!./index.ts'], { eager: true });
export const TRIES: Record<string, Try> = Object.assign({}, ...Object.values(mods).map((m) => m.tries));

import { furnish } from '../core/sound/things';
import { LEVELS } from '../levels/index';
import type { Dir } from '../story/director';
const q = new URLSearchParams(location.search);
/** every level with its versions; the first is the one that is looked at when time is short */
const VERSIONS: Record<string, string> = {
  town: 'dusk day night fest late dawn',
  shore: 'night fog gold dawn grey',
  house: 'evening home day dawn night title',
  loft: 'day',
  school: 'day',
  museum: 'day',
  archive: '',
  station: 'night day final',
  oldtown: 'deep hour bell flood',
  dam: 'inside shaft gate',
  cinema: 'day',
  police: 'day',
  whitlock: 'day',
};
/** ?try=marks: builds every level and says which of the noises in sound/things.ts are looking for a mark that is not there. For tests/sound.mjs marks */
async function marks(s: Dir) {
  const out = ((window as any).__marks = { done: false, levels: {} as Record<string, { n: number; miss: string[] }> });
  for (const [l, vs] of Object.entries(VERSIONS))
    for (const v of q.has('all') ? vs.split(' ') : [vs.split(' ')[0]]) {
      const id = v ? `${l} ${v}` : l;
      try {
        const w = LEVELS[l](v || undefined),
          miss = furnish(w);
        out.levels[id] = { n: w.sounds.length, miss: [...miss] };
        w.dispose?.();
      } catch (e) {
        out.levels[id] = { n: 0, miss: ['cannot be built: ' + e] };
      }
      /* a breath between two levels, or the page looks dead */
      await new Promise((r) => requestAnimationFrame(r));
    }
  out.done = true;
  await s.until(() => s.fast);
}
export const tries = { marks };

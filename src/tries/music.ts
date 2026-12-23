import type { Dir } from '../story/director';
/** nothing at all: a quiet page for the sound tests, without a level to build */
async function silence(s: Dir) {
  await s.p(() => {});
}
export const tries = { silence };

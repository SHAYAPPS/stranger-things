// Things to do with the hands, numbers 8 to 13: ?try=stoveclock, knot, tug, longwinch, telephone, nametag, scales.
// &pace=1 lets the test player play at a person's speed (for pictures). &quiet=1 leaves out the lines people say.
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { V } from '../core/util';
import { Truck } from '../actors/truck';
import { LongWinch, longWinch } from '../play/mini/longwinch';
const q = new URLSearchParams(location.search),
  pace = (m: { warp: number }) => ((m.warp = +(q.get('pace') || m.warp)), m);
/** what came back, on the screen for a moment and in the log */
async function told(s: Dir, r: unknown) {
  const t = JSON.stringify(r);
  console.log('LAB result ' + t);
  ui.note('Gives back', t);
  await s.wait(1.6);
  ui.noteOff();
}
/** the shore at night with the truck backed up to the water, looking over the winch at the lake */
async function shore(s: Dir) {
  const w = await s.level(() => LEVELS.shore('night')),
    g = (x: number, z: number) => w.phys.ground(x, z, 9),
    tr = new Truck().add(w);
  tr.put(-1.2, g(-1.2, -15.4), -15.4, Math.PI);
  tr.lights(true);
  tr.beaconOn = true;
  const ray = s.actor('ray', [-1.2, -11.4], 0);
  s.play(ray);
  s.shot({ from: V(-0.2, g(0, -14) + 2.3, -14.2), to: V(0.1, g(0, -14) + 2.3, -13.8), look: V(0, 0.2, 14), fov: 52, dur: 200, dof: 0 });
  E.cine = true;
  await s.fadeIn(0.4);
}
async function longwinch(s: Dir) {
  await shore(s);
  if (q.has('quiet')) return told(s, await s.mini(pace(new LongWinch({ secs: +(q.get('secs') || 175) })) as LongWinch));
  await told(s, await longWinch(s, { secs: +(q.get('secs') || 175) }));
}
export const tries = { longwinch };

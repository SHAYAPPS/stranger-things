import { Score } from './score';
import { gate } from './sound/gate';
import { Syn } from './sound/syn';
export { BELLS, type Loop } from './sound';
/** the one sound system of the game. No call into it can throw, whatever it is given: see sound/gate.ts */
export const A = gate(new Score(), Syn.prototype);

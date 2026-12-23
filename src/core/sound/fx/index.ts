// All effects by name. Each says how loud it is meant to be; TRIM (written by the test) makes it so. docs/handbook/sound.md has the list.
import { DOORS } from './doors';
import { HOUSE } from './house';
import type { Table } from './make';
import { PLAY } from './play';
import { SHOP } from './shop';
import { SIGNAL } from './signal';
import { STORY } from './story';
import { WILD } from './wild';
export type { Fx, Table } from './make';
/** by the page they are on */
export const TABLES: Record<string, Table> = {
  'doors, switches, lamps': DOORS,
  'kitchen, cloth, hands': HOUSE,
  'shops, paper, tapes, tools': SHOP,
  'clocks, telephones, school, film': SIGNAL,
  'games and wheels': PLAY,
  'animals, weather, harbor': WILD,
  'bells, people, the Lamplighter, buttons': STORY,
};
export const FX: Table = Object.assign({}, ...Object.values(TABLES));

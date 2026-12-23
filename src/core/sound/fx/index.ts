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
export const FX: Table = { ...DOORS, ...HOUSE, ...SHOP, ...SIGNAL, ...PLAY, ...WILD, ...STORY };

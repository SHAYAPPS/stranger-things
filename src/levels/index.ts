import type { World } from '../core/world';
import { shore } from './shore';
import { town } from './town';
import { house } from './house';
import { station } from './station';
import { archive } from './archive';
import { oldtown } from './oldtown';
import { dam } from './dam';
export const LEVELS: Record<string, (v: any) => World> = { shore, town, house, station, archive, oldtown, dam };

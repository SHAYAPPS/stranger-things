import type { World } from '../core/world';
import { shore } from './shore';
import { town } from './town';
import { house } from './house';
export const LEVELS: Record<string, (v: any) => World> = { shore, town, house };

import type { World } from '../core/world';
import { shore } from './shore';
import { town } from './town';
import { house } from './house';
import { station } from './station';
import { archive } from './archive';
import { oldtown } from './oldtown';
import { dam } from './dam';
import { school } from './school';
import { loft } from './loft';
import { cinema } from './cinema';
import { drivein } from './drivein';
import { whitlock } from './whitlock';
import { police } from './police';
import { museum } from './museum';
export const LEVELS: Record<string, (v: any) => World> = {
  shore,
  town,
  house,
  station,
  archive,
  oldtown,
  dam,
  school,
  loft,
  cinema,
  drivein,
  whitlock,
  police,
  museum,
};

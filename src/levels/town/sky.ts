// The light over the town: one table for the hour, and what the day does to it.
import type { Env } from '../../core/world';
import type { Day, TownV } from './plan';
const nightEnv = (o: Partial<Env> = {}): Env => ({
  sky: {
    top: '#0a1024',
    mid: '#1c2440',
    low: '#3a3448',
    stars: 0.6,
    cloud: 0.5,
    cloudCol: '#141a2a',
    cloudLit: '#3a3a50',
    moon: [-0.4, 0.5, 0.7],
    moonI: 0.9,
  },
  fog: { c: '#20263a', sun: '#3a3f58', d: 0.0075, k: 0.045, y: 0, max: 0.93 },
  sun: { c: '#9cb4e4', i: 1.7, dir: [-0.4, 0.62, 0.6] },
  hemi: { s: '#6478a8', g: '#4a4038', i: 1.75 },
  env: 0.95,
  wind: 0.8,
  cold: 0.7,
  wet: 0.35,
  rim: '#30406a',
  amb: 'night',
  post: { stock: 'night', exposure: 1.32, bloom: 0.55, sat: 1.06, contrast: 1.06, shadow: '#70789a', high: '#94846c', vig: 0.5 },
  ...o,
});
/* half past three. The sun is low over the bay and shines up the street: one side of Main Street in the light, the other in the shade */
const MON: Env = {
  sky: {
    top: '#3a6ba6',
    mid: '#8fb2ca',
    low: '#f2dcb2',
    sun: [-0.72, 0.36, 0.56],
    sunCol: '#fff0d0',
    sunSize: 0.35,
    cloud: 0.55,
    high: 0.5,
    cloudCol: '#aab6c2',
    cloudLit: '#fff4e2',
  },
  fog: { c: '#b2c0c8', sun: '#f4dcae', d: 0.0034, k: 0.045, y: 0, max: 0.82 },
  sun: { c: '#ffd9a0', i: 3.7, dir: [-0.68, 0.4, 0.52] },
  hemi: { s: '#a2c0e0', g: '#94785a', i: 1.4 },
  env: 0.85,
  wind: 1,
  wet: 0.25,
  rim: '#7a90a0',
  amb: 'town',
  post: { stock: 'slide', exposure: 0.92, bloom: 0.34, sat: 1.08, contrast: 1.05, shadow: '#7a8294', high: '#8e8474', vig: 0.36 },
};
/* a boy is missing and it has rained since four in the morning. One bright strip far out over the lake */
const WED: Env = {
  sky: {
    top: '#66747f',
    mid: '#93a0a6',
    low: '#d6d6c8',
    sun: [-0.5, 0.2, 0.8],
    sunCol: '#e8e4d0',
    sunSize: 0.2,
    cloud: 0.95,
    cloudCol: '#77838c',
    cloudLit: '#c4cac8',
  },
  fog: { c: '#a2adb2', sun: '#c8c8b8', d: 0.0058, k: 0.045, y: 0, max: 0.88 },
  sun: { c: '#e6e4da', i: 1.25, dir: [-0.42, 0.72, 0.55] },
  hemi: { s: '#b4c4d0', g: '#7c7468', i: 2.15 },
  env: 1,
  wind: 1.7,
  wet: 0.6,
  rim: '#8a98a0',
  amb: 'town',
  post: { stock: 'slide', exposure: 0.95, bloom: 0.3, sat: 0.9, contrast: 1.04, shadow: '#78848e', high: '#88868a', vig: 0.4 },
};
/* he is home. Noon, washed, cold, every edge sharp */
const SAT: Env = {
  sky: {
    top: '#2a62ac',
    mid: '#7fb0d8',
    low: '#dce8ea',
    sun: [0.25, 0.6, 0.62],
    sunCol: '#fff6e4',
    sunSize: 0.3,
    cloud: 0.38,
    high: 0.6,
    cloudCol: '#b8c4d0',
    cloudLit: '#ffffff',
  },
  fog: { c: '#b4c8d6', sun: '#e8e4d4', d: 0.0026, k: 0.045, y: 0, max: 0.78 },
  sun: { c: '#fff0d6', i: 3.9, dir: [0.3, 0.6, 0.62] },
  hemi: { s: '#a6c8f0', g: '#8c7c62', i: 1.35 },
  env: 0.9,
  wind: 0.8,
  rim: '#84a0b4',
  amb: 'town',
  post: { stock: 'slide', exposure: 0.9, bloom: 0.32, sat: 1.1, contrast: 1.06, shadow: '#74829a', high: '#8c8678', vig: 0.34 },
};
/* the sun is down behind the ore dock: blue coming in from the hill, one warm band over the lake, warm windows */
const DUSK: Env = {
  sky: {
    top: '#22335e',
    mid: '#7a6f94',
    low: '#ffb070',
    sun: [-0.96, 0.02, 0.28],
    sunCol: '#ffb070',
    sunSize: 0.5,
    cloud: 0.62,
    high: 0.5,
    cloudCol: '#5c4c74',
    cloudLit: '#ffa67c',
    stars: 0.16,
  },
  fog: { c: '#6f7090', sun: '#eea070', d: 0.0056, k: 0.045, y: 0, max: 0.88 },
  sun: { c: '#ffb880', i: 1.65, dir: [-0.92, 0.2, 0.34] },
  hemi: { s: '#8098cc', g: '#5e565a', i: 1.7 },
  env: 0.85,
  wind: 1,
  cold: 0.3,
  rim: '#5a5a80',
  amb: 'town',
  post: { stock: 'slide', shafts: 0.9, exposure: 1.05, bloom: 0.55, sat: 0.99, contrast: 1.04, shadow: '#6e7e9c', high: '#96846a', vig: 0.42 },
};
const ENV: Record<TownV, Env> = {
  day: MON,
  dusk: DUSK,
  night: nightEnv(),
  late: nightEnv({
    sky: { top: '#141c3e', mid: '#4a3a62', low: '#a8605c', cloud: 0.6, cloudCol: '#2a2444', cloudLit: '#8a4a58', stars: 0.35 },
    hemi: { s: '#5c689a', g: '#3a2e34', i: 1.9 },
    fog: { c: '#3a3450', sun: '#8a5058', d: 0.0066, k: 0.045, y: 0, max: 0.9 },
  }),
  fest: nightEnv({ amb: 'fest', hemi: { s: '#7a78a0', g: '#8a5a38', i: 1.95 } }),
  /* every light is out: the moon is low over the lake, and for once all the stars are there */
  final: nightEnv({
    sky: {
      top: '#060a1c',
      mid: '#131d3a',
      low: '#2c3048',
      stars: 1,
      cloud: 0.16,
      cloudCol: '#10162a',
      cloudLit: '#353c58',
      moon: [-0.3, 0.17, 0.94],
      moonI: 0.9,
    },
    hemi: { s: '#5470a0', g: '#34302c', i: 1.5 },
    sun: { c: '#a4c0f0', i: 2.3, dir: [-0.26, 0.56, 0.72] },
  }),
};
export const envOf = (v: TownV, d: Day): Env =>
  v !== 'day' ? ENV[v] : d === 'tue' || d === 'wed' || d === 'thu' ? WED : d === 'sat' || d === 'sun' ? SAT : MON;
/** the lake under that sky */
export const waterOf = (v: TownV, d: Day) => {
  if (v === 'day') {
    const e = envOf(v, d);
    return e === WED
      ? { deep: '#3c4c52', sky: '#8a9aa0', low: '#d2d4c8', glit: '#e8e6d4', chop: 1.1 }
      : e === SAT
        ? { deep: '#164a72', sky: '#78a8d0', low: '#d4e2e8', glit: '#ffffff', chop: 0.7 }
        : { deep: '#1f4656', sky: '#7fa8bc', low: '#dcd8bc', glit: '#ffeec4', chop: 0.8 };
  }
  return v === 'dusk'
    ? { deep: '#2c3a54', sky: '#a8708a', low: '#ff9a68', glit: '#ffc08a', chop: 0.7 }
    : { deep: '#0a1424', sky: '#1c2840', low: '#3a3a50', glit: '#a8b8e0', chop: 0.7 };
};
/** far things: the wooded hills across the bay, and the high ones behind them */
export const farOf = (v: TownV, d: Day): [near: string, far: string, mist: string, mistK: number] => {
  if (v === 'day') {
    const e = envOf(v, d);
    return e === WED
      ? ['#5c625a', '#7e8a90', '#c4ccce', 0.12]
      : e === SAT
        ? ['#5e6248', '#6f8aa0', '#e4ecf0', 0.03]
        : ['#6a6248', '#7a8a94', '#d8dcd8', 0.05];
  }
  return v === 'dusk' ? ['#4a4258', '#5a4a6a', '#c08a94', 0.1] : ['#10182a', '#141c30', '#5a6a90', 0.1];
};

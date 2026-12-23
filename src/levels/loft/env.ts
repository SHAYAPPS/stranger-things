// Five days, five skies.
import type { Env } from '../../core/world';
import type { LoftV } from './plan';
import { SUN } from './shell';
const base = (o: any): Env => ({ interior: true, amb: 'house', surface: 'wood', env: 0.5, ...o });
export const envOf = (v: LoftV): Env =>
  ({
    /* four o'clock in October: low, yellow, and it comes in through one round hole */
    mon: base({
      sky: {
        top: '#5a86b4',
        mid: '#a8c4d4',
        low: '#f0dcb8',
        cloud: 0.45,
        cloudCol: '#c0c8cc',
        cloudLit: '#fff4e0',
        sun: SUN.mon,
        sunCol: '#ffe2ac',
        sunSize: 0.8,
      },
      fog: { c: '#c8bca4', d: 0.004, max: 0.8 },
      sun: { c: '#ffd49a', i: 8.5, dir: SUN.mon },
      hemi: { s: '#c4bcb0', g: '#a87c54', i: 1.15 },
      env: 0.5,
      rim: '#5a4430',
      post: { exposure: 1.06, bloom: 0.55, sat: 1.06, shadow: '#7c7a88', high: '#98866c', vig: 0.48 },
    }),
    /* the sky is a lid. What color there is comes from one small lamp in the corner */
    tue: base({
      sky: { top: '#8496a4', mid: '#b4c0c6', low: '#ccd2d0', cloud: 1, cloudCol: '#8e999e', cloudLit: '#d4dcdc' },
      fog: { c: '#a4aeb2', d: 0.005, max: 0.8 },
      /* hardly a sun: just enough to say which way the window is */
      sun: { c: '#d4e2ec', i: 1.5, dir: SUN.tue },
      hemi: { s: '#9cb0c0', g: '#70747a', i: 1.06 },
      env: 0.45,
      rim: '#2a343c',
      post: { exposure: 1.12, bloom: 0.42, sat: 0.84, shadow: '#6e7e90', high: '#868886', vig: 0.5 },
    }),
    sat: base({
      sky: { top: '#5a8cc0', mid: '#b4d0dc', low: '#f4e4c8', cloud: 0.4, cloudCol: '#c4ccd0', cloudLit: '#fffaf0' },
      fog: { c: '#c8cac4', d: 0.004, max: 0.8 },
      sun: { c: '#ffe8c0', i: 7.5, dir: SUN.sat },
      hemi: { s: '#c4c8c8', g: '#a4805c', i: 1.2 },
      env: 0.48,
      rim: '#5a4c3c',
      post: { exposure: 1.06, bloom: 0.52, sat: 1.07, shadow: '#7c8088', high: '#948872', vig: 0.42 },
    }),
    week: base({
      sky: { top: '#1a2448', mid: '#5a4668', low: '#c07a58', stars: 0.3, cloud: 0.5, cloudCol: '#2c2848', cloudLit: '#a85f58' },
      fog: { c: '#3a3040', d: 0.005, max: 0.85 },
      /* no sun: it has gone, and the lamps throw the shadows */
      hemi: { s: '#9a94b0', g: '#8c7868', i: 1.3 },
      env: 0.42,
      rim: '#5a4c50',
      post: { exposure: 1.1, bloom: 0.5, sat: 1.0, shadow: '#74768c', high: '#96866e', vig: 0.44 },
    }),
    night: base({
      sky: {
        top: '#0a1228',
        mid: '#182440',
        low: '#2c3450',
        stars: 0.6,
        cloud: 0.35,
        cloudCol: '#141c2e',
        cloudLit: '#343c58',
        moon: SUN.night,
        moonI: 1,
      },
      fog: { c: '#141c2c', d: 0.004, max: 0.9 },
      sun: { c: '#8fb0e8', i: 3.4, dir: SUN.night },
      hemi: { s: '#8a98b8', g: '#5c6274', i: 1.95 },
      env: 0.36,
      rim: '#46587c',
      post: { exposure: 1.32, bloom: 0.6, sat: 0.94, shadow: '#6c7a94', high: '#90826c', vig: 0.5 },
    }),
  })[v];

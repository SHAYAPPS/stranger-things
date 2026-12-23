// Every named place in Old Marrow that does not belong to one building, and forty places where somebody put something down for a minute.
import type * as THREE from 'three';
import { PI, V } from '../../core/util';
import type { Town } from './common';
import { UP } from './lindqvist';
import { HOMES } from './street';
export interface Keep {
  /** the mark: `keep1` ... The y of the mark is the surface itself, so a thing can be put down on it */
  n: string;
  where: string;
  /** what part of the town a player has to be in to see it */
  at: 'lindqvist' | 'upstairs' | 'north' | 'shops' | 'lyric' | 'school' | 'green' | 'church' | 'shore';
  /** the same place as the mark */
  p: THREE.Vector3;
}
export function places(T: Town) {
  const { w } = T;
  w.mark('north', 0.8, -72, 0)
    .mark('hill', 0.5, -58, 0)
    .mark('street', 0, -36, 0)
    .mark('mid', 0, -10, 0)
    .mark('south', 0, 14, 0)
    .mark('green', 0, 22.2, 0)
    .mark('lindgate', -4.8, -26, -PI / 2, 0.1)
    .mark('schoolgate', 5.2, -2, PI / 2, 0.1)
    .mark('yardL', -19.5, -26, PI / 2)
    .mark('sideL', -13, -19, PI / 2)
    .mark('sideR', 13, 3.4, PI)
    .mark('behindS', 20.6, -2, PI);
  if (T.deep) keeps(T);
}
/** Where somebody would put a thing down for a minute and be called away. Only under water: in 1951 nobody was missing yet */
function keeps(T: Town) {
  const { w, y } = T,
    all: Keep[] = (w.obj.keeps = []),
    homes = w.obj.homes as any[],
    g = (x: number, z: number) => w.phys.height(x, z),
    K = (at: Keep['at'], where: string, x: number, h: number, z: number, yaw = 0) => {
      const n = 'keep' + (all.length + 1);
      all.push({ n, where, at, p: V(x, h, z) });
      w.mark(n, x, z, yaw, h);
    },
    // a place on somebody's porch: x along the front from the middle, z out from the wall
    P = (at: Keep['at'], where: string, i: number, lx: number, ly: number, lz: number, yaw = 0) => {
      const [x, z, a] = HOMES[i],
        c = Math.cos(a),
        s = Math.sin(a);
      K(at, where, x + lx * c + lz * s, homes[i].y + ly, z - lx * s + lz * c, a + yaw);
    };
  /* the Lindqvists, downstairs */
  K('lindqvist', 'the rail of the Lindqvists’ porch', -6.45, y + 0.86, -23.3, PI / 2);
  K('lindqvist', 'their top step', -6.2, y - 0.15, -26.62, PI / 2);
  K('lindqvist', 'the parlour table', -12.14, y + 0.5, -28.78, 0.4);
  K('lindqvist', 'the kitchen table, beside the pie', -12.02, y + 0.75, -23.44, 0);
  K('lindqvist', 'the sixth stair', -14.38, y + 6 * ((UP - y) / 14), -27.18, PI / 2);
  K('lindqvist', 'beside the dog’s bowl', -18.5, g(-18.5, -26.8) - 0.022, -26.8, -PI / 2);
  /* upstairs */
  K('upstairs', 'the sill of the landing window', -8.6, UP + 0.5, -25.8, -PI / 2);
  K('upstairs', 'the night table in the children’s room', -10.94, UP + 0.6, -30.08, 0);
  K('upstairs', 'the foot of Inga’s bed', -9.95, UP + 0.548, -28.66, 0);
  K('upstairs', 'the lid in the bathroom', -17.02, UP + 0.43, -30.0, 0.3);
  /* the top of the street */
  K('north', 'the top of the mailbox', -5.12, 1.35, -32.3, PI / 2);
  K('north', 'the foot of the town sign', 4.85, g(4.85, -47.45) - 0.015, -47.45, PI);
  P('north', 'the Virtanens’ porch', 0, homes[0].doorX + 1.25, homes[0].base, 5.0);
  K('north', 'the chest of drawers on the curb', 4.8, 1.05, -24.08, 0.4);
  K('north', 'the crates on the curb', -4.86, 0.82, -14.98, -0.3);
  P('north', 'the Aho sisters’ porch, between the chairs', 1, homes[1].doorX - 0.2, homes[1].base, 5.3);
  K('north', 'the grass by the pram', -5.95, g(-5.95, -8.2) - 0.02, -8.2, PI / 2);
  /* the shops */
  K('shops', 'Halvorsen’s bench, beside the checkers', -8.95, 0.642, 8.88, PI / 2);
  K('shops', 'the lid of the milk can', -8.95, 0.873, 13.0, PI / 2);
  K('shops', 'the bench outside the barber’s', -8.97, 0.642, 19.3, PI / 2);
  K('shops', 'the island of the gas pump', -6.5, 0.17, 9.95, PI / 2);
  K('shops', 'the mattress on the curb', -5.0, 0.57, 11.35, 0.2);
  {
    const a = PI * 0.74,
      q = [0.72, 0.03];
    K(
      'shops',
      'the ledge of the noticeboard',
      -6.5 + q[0] * Math.cos(a) + q[1] * Math.sin(a),
      g(-6.5, 19.3) + 0.83,
      19.3 - q[0] * Math.sin(a) + q[1] * Math.cos(a),
      a,
    );
  }
  /* the Lyric */
  K('lyric', 'the ledge of the ticket window', 8.88, 1.06, -16.52, -PI / 2);
  K('lyric', 'the candy counter', 11.86, 1.03, -14.72, -PI / 2);
  K('lyric', 'the usher’s seat', 11.92, 0.62, -18.6, 0);
  /* the school */
  K('school', 'the school step', 7.6, y - 0.02, -1.22, -PI / 2);
  K('school', 'a desk at the back', 11.1, y + 0.65, 0.92, -PI / 2);
  K('school', 'a desk in the middle', 12.7, y + 0.65, -3.12, -PI / 2);
  K('school', 'a desk at the front', 14.3, y + 0.65, -0.7, -PI / 2);
  K('school', 'Miss Aalto’s desk', 16.8, y + 0.76, -3.2, -PI / 2);
  K('school', 'under the swings', 6.7, g(6.7, -5.6) - 0.02, -5.6, PI / 2);
  /* the green and the houses round it */
  K('green', 'the rim of the trough', 2.6 - 0.56, 0.46, 24.6 - 0.56, -PI * 0.75);
  K('green', 'a bench on the green', -3.57, 0.482, 26.42, PI / 2);
  K('green', 'the other bench', 4.37, 0.482, 26.95, -PI / 2);
  P('green', 'the Saaris’ porch', 2, homes[2].doorX - 1.0, homes[2].base, 5.2);
  P('green', 'the Calloways’ porch', 3, homes[3].doorX + 1.0, homes[3].base, 5.1);
  P('green', 'Eino Koski’s step', 4, homes[4].doorX + 0.5, homes[4].base, 4.6);
  /* the church */
  K('church', 'the church step', 0.95, y + 0.0, 28.55, PI);
  K('church', 'the pew by the door', -2.2, y + 0.47, 36.24, PI);
  K('church', 'a pew half way', 3.3, y + 0.47, 40.74, PI);
  K('church', 'the front pew', -3.3, y + 0.47, 43.74, PI);
  K('church', 'the table, beside the book', 0.46, y + 1.17, 46.42, PI);
  /* and by name, for whoever looks for one of them and does not want to count */
  const same = (n: string, k: number) => {
    const { p } = all[k - 1];
    w.mark(n, p.x, p.z, w.marks['keep' + k][3], p.y);
  };
  same('mailbox.lid', 11);
  same('halvorsen.bench', 18);
  same('barber.bench', 20);
  same('pump.island', 21);
  same('notice.board', 23);
  if (w.obj.koski) w.mark('koski.sill', w.obj.koski.x, w.obj.koski.z, homes[4] ? HOMES[4][2] : 0, w.obj.koski.y);
  w.mark('school.peg', 11.89, 1.8, PI, y + 1.17).mark('lindqvist.stove', -17.02, -23.86, 1.9, y + 0.91);
}

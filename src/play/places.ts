// The map of Marrow on a paper place mat from the Blue Heron, as numbers: what stands where, and what June has drawn on it.
// A house is drawn once you have been there (gone in, or stood still in front of it for a second); a name stands beside it once you have talked
// to whoever lives there. src/ui/map.ts draws it. The same table knows what to write under a photograph: "The pier, Monday".
import { E } from '../core/engine';
import { progress } from '../story/director';
import { TOWN } from './folk/who';
import { saveSeason, season } from './state';
import { clamp, lerp } from '../core/util';
/** how it is drawn: a shop front, a house with a gable, or something of its own */
export type Look =
  | 'shop'
  | 'house'
  | 'cinema'
  | 'hall'
  | 'church'
  | 'station'
  | 'garage'
  | 'police'
  | 'school'
  | 'clinic'
  | 'screen'
  | 'pier'
  | 'band'
  | 'bench'
  | 'tower'
  | 'plow'
  | 'booth'
  | 'boats'
  | 'road'
  | 'dam'
  | 'under';
export interface Place {
  id: string;
  /** what June writes beside it */
  name: string;
  /** the middle of its front, in metres of the town. Places outside the town stand where the mat has room for them */
  x: number;
  z: number;
  look: Look;
  /** crayon: walls, and roof or awning */
  c: [string, string];
  /** how near you have to stand, in metres (3 for a shop, 5 for a house) */
  r?: number;
  /** other levels, and rooms in the town, that are this place */
  is?: string[];
  /** it stands on the south side of the street and turns its back to us */
  back?: boolean;
  /** what a photograph says that was taken there, if not `name` */
  photo?: string;
}
const P = (id: string, name: string, x: number, z: number, look: Look, wall: string, roof: string, o: Partial<Place> = {}): Place => ({
  id,
  name,
  x,
  z,
  look,
  c: [wall, roof],
  ...o,
});
const N = -18.6,
  S = -5.4,
  H = 32,
  up = { back: true };
export const PLACES: Place[] = [
  // ---- under the hill, west to east
  P('drugs', "Lund's Drugs", -54, N, 'shop', '#d8cdb0', '#2f7a5e'),
  P('hardware', "Kivela's", -44.6, N, 'shop', '#c98a5a', '#a03a2a'),
  P('heron', 'Blue Heron', -34.4, N, 'shop', '#b8c8d0', '#2f568a'),
  P('peltier', "Peltier's", -24.2, N, 'shop', '#d9b67a', '#5a6a3a'),
  P('vista', 'The Vista', -7, N, 'cinema', '#c86a4a', '#e0b040', { is: ['cinema'] }),
  P('current', 'Marrow Current', 18, N, 'shop', '#cfc4a8', '#4a4a52'),
  P('arcade', 'Quarter Moon', 34, N, 'shop', '#6a5a9a', '#e0a83a'),
  P('pinestar', 'Pine Star', 45, N, 'shop', '#d8d0b8', '#2f7a4a'),
  P('hall', 'Town Hall', 56, N, 'hall', '#d8b890', '#6a7a72', { is: ['museum', 'archive'] }),
  // ---- the lake side of the street
  P('bank', 'the bank', -54, S, 'shop', '#d4ccb8', '#4a5a72', up),
  P('roses', "Rose's", -44, S, 'shop', '#e0b8b0', '#b84a5a', up),
  P('soundbarn', 'Sound Barn', -35.4, S, 'shop', '#c8783a', '#7a3a2a', up),
  P('cleaners', 'Ideal Cleaners', -26, S, 'shop', '#b8d0cc', '#4a7a7a', up),
  P('lanes', 'Marrow Lanes', -16, S, 'shop', '#d8c090', '#c8502f', up),
  P('barber', "Toivo's", -5.4, S, 'shop', '#e0d8c8', '#b04038', up),
  P('reel', 'Second Reel', 3.4, S, 'shop', '#c0b0d0', '#6a4a7a', up),
  P('hobby', 'Hobby Horse', 12.6, S, 'shop', '#d8c890', '#3a6a9a', up),
  P('bakery', 'Bay Bakery', 22, S, 'shop', '#ecd8a8', '#d08a3a', up),
  P('dentist', 'Dr. Aalto', 31.4, S, 'shop', '#d8dcd0', '#6a9a9a', up),
  P('loan', 'Lake Loan', 41, S, 'shop', '#b0a080', '#4a3a2c', up),
  P('vfw', "the veterans' hall", 50.6, S, 'shop', '#c0ccd4', '#23405a', { ...up, is: ['vets'] }),
  // ---- Shoreline Road
  P('h0', 'the Ahos', -84, H, 'house', '#e0d0a0', '#7a4a3a', { r: 5 }),
  P('h1', 'the Dunns', -48, H, 'house', '#b8ccd0', '#5a6a72', { r: 5 }),
  P('h2', 'us', -30, H, 'house', '#e8c860', '#a04a30', { r: 5, is: ['house'], photo: 'Our house' }),
  P('h3', "Dez's house", -12, H, 'house', '#c8d8b8', '#4a6a4a', { r: 5, is: ['whitlock'] }),
  P('h4', "Peltier's house", 7, H, 'house', '#d8b898', '#6a5a4a', { r: 5 }),
  P('h5', 'Mr. Koski', 26, H, 'house', '#d0c8b8', '#4a5a6a', { r: 5 }),
  P('h6', 'Mr. Brandt', 45, H, 'house', '#b0a898', '#4a4440', { r: 5 }),
  P('h7', 'the Laines', 64, H, 'house', '#e0c0a8', '#8a4a3a', { r: 5 }),
  P('h8', 'the Ruizes', 102, H, 'house', '#d8a888', '#5a4a6a', { r: 5 }),
  P('h9', 'the Hales', 121, H, 'house', '#e8e0d0', '#3a4a5a', { r: 5 }),
  // ---- Third Street, School Street
  P('garage', "Dad's garage", -76, -12, 'garage', '#c8b890', '#a0452c', { r: 5, is: ['loft'] }),
  P('church', 'the church', -80, -29, 'church', '#efe8d8', '#5a6068', { r: 5 }),
  P('station', 'WMRW', -82, -46, 'station', '#d0b888', '#a04a34', { r: 5 }),
  P('police', 'the police', -58, -41, 'police', '#c8bca8', '#3a5470', { r: 5 }),
  P('school', 'school', 95, -12, 'school', '#c87a58', '#4a4a48', { r: 5 }),
  P('clinic', 'the clinic', 95, -47, 'clinic', '#dce0d8', '#6a9aa0', { r: 5 }),
  P('screen', "Pelto's drive-in", 128, -10, 'screen', '#ece8dc', '#5a5a5a', { r: 9, is: ['drivein'], photo: 'The drive-in' }),
  // ---- the hill
  P('overlook', 'the lookout', 0, -88, 'bench', '#b88a5a', '#6a4a2a', { r: 6 }),
  P('tower', 'the water tower', 44, -68, 'tower', '#c0ccd0', '#6a7a80', { r: 7 }),
  P('plow', 'the plow', 58, -62, 'plow', '#e0a030', '#4a4a48', { r: 5 }),
  // ---- the water
  P('booth', 'the phone booth', 60, 45, 'booth', '#b8d0d8', '#a04030', { r: 3 }),
  P('band', 'the bandstand', 31.6, 53, 'band', '#e8e0c8', '#4a7a6a', { r: 5 }),
  P('boats', "Lund's boats", -13.3, 50, 'boats', '#c86a4a', '#3a5a7a', { r: 4, is: ['dock'] }),
  P('pier', 'the pier', 12, 60, 'pier', '#b08a60', '#6a4a30', { r: 16 }),
  // ---- outside the town: not to scale, it says so on the mat
  P('shore', 'County Road 9', -118, 78, 'road', '#8a8a80', '#d8c8a0', { is: ['shore'], photo: 'County Road 9' }),
  P('oldtown', 'Old Marrow', -34, 104, 'under', '#7a9a9a', '#4a6a72', { is: ['oldtown'] }),
  P('dam', 'the dam', -106, 116, 'dam', '#c0b8a8', '#6a6a68', { is: ['dam', 'shaft', 'gate'] }),
];
const byId = new Map<string, Place>();
for (const p of PLACES) for (const k of [p.id, ...(p.is || [])]) byId.set(k, p);
/** a place by its id, by the name of a level (`w.name`) or by a room in the town (`w.here.n`) */
export const place = (id?: string | null) => (id ? (byId.get(id) ?? byId.get(id.split('.')[0])) : undefined);
export const been = (id: string) => (season.been ||= []).includes(id);
/** June draws it on her map. It happens by itself; call it for a place that is only told about */
export function visit(id: string) {
  const p = place(id);
  if (!p || been(p.id)) return false;
  season.been.push(p.id);
  saveSeason();
  return true;
}
/** the family, and everybody else who is not in TOWN */
const HOME: Record<string, string> = {
  june: 'h2',
  toby: 'h2',
  linnea: 'h2',
  ray: 'garage',
  wren: 'oldtown',
  dez: 'h3',
  marcus: 'h3',
  lorraine: 'h3',
  vic: 'station',
  ada: 'police',
  gil: 'police',
  vale: 'dam',
  fern: 'heron',
  tina: 'reel',
};
/** where somebody lives, or can be found */
export function homeOf(who: string): Place | undefined {
  const l = TOWN[who]?.light;
  if (l === 'lightbar') return place('police');
  return (typeof l === 'number' ? place('h' + l) : place(l)) || place(HOME[who]);
}
/** the way June writes a name on a map: "Mrs. Dunn", "Fern", "the Ahos" is on the house already */
export const shortName = (n: string) => (/^(Mr|Mrs|Miss|Dr|Chief|Deputy|Mayor|Captain|Old)\b/.test(n) ? n : n.split(' ')[0]);

// ---------------------------------------------------------------- on paper
/** the mat is 1000 by 640. The hill is pressed together, because nobody draws a hill in its real length */
export const MAT = { w: 1000, h: 640 };
const Z: [number, number][] = [
  [-93, 96],
  [-34, 160],
  [-18.6, 226],
  [-5.4, 254],
  [4, 284],
  [32, 374],
  [36, 396],
  [44, 424],
  [50, 438],
  [77, 500],
  [120, 598],
];
export function onMat(x: number, z: number): [number, number] {
  let i = 0;
  while (i < Z.length - 2 && z > Z[i + 1][0]) i++;
  const [a, b] = [Z[i], Z[i + 1]];
  return [72 + ((x + 106) / 242) * 846, lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0]))];
}

// ---------------------------------------------------------------- where we are
let t = 0,
  still = 0,
  px = 0,
  pz = 0;
/** the place the player stands at, or in */
function at(): Place | undefined {
  const w = E.world;
  if (!w) return;
  if (w.name !== 'town') return place(w.name);
  const h = place(w.here?.n);
  if (h) return h;
  const p = E.player.pos;
  let best: Place | undefined,
    d = 1e9;
  for (const q of PLACES) {
    const k = Math.hypot(p.x - q.x, p.z - q.z) / (q.r ?? 3);
    if (k < 1 && k < d) {
      d = k;
      best = q;
    }
  }
  return best;
}
/** twice a second, while somebody walks about: is this a place to draw? */
export function watchPlaces(dt: number) {
  if ((t -= dt) > 0) return;
  t = 0.5;
  const w = E.world,
    P = E.player;
  if (!w || E.paused || E.ff !== 1 || !E.draw || !P || P.mode === 'none') return;
  const go = Math.hypot(P.pos.x - px, P.pos.z - pz);
  px = P.pos.x;
  pz = P.pos.z;
  still = go < 0.25 ? still + 0.5 : 0;
  const p = at();
  if (p && !been(p.id) && (w.name !== 'town' || w.here || still >= 1)) visit(p.id);
}
const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Thursday night', 'Friday', 'Saturday', 'Sunday'],
  ONCE: Record<string, string> = { 'last-goodnight': '1951', 'under-the-blanket': '1951', 'lantern-night-again': 'Friday' };
/** parts of the town that are no place on the map */
const PARTS: [string, (x: number, z: number) => boolean][] = [
  ['The lookout', (x, z) => z < -80 && Math.abs(x) < 16],
  ['The old ski hill', (x, z) => z < -34 && x > -52 && x < 80],
  ['The pier', (x, z) => z > 49 && x > 8.5 && x < 15.5],
  ['The beach', (_x, z) => z > 51],
  ['The promenade', (_x, z) => z > 44.4],
  ['Shoreline Road', (_x, z) => z > 34],
  ['Third Street', (x) => x < -61],
  ['School Street', (x, z) => x > 78 && z < 20],
  ['The alley', (x, z) => z > 1 && z < 12 && x < 36],
  ['Main Street', (_x, z) => z > -20 && z < -3],
];
/** "The pier, Monday": what June would write under a picture taken now. `id`: the scene that is running */
export function whereAmI(id?: string, scene?: string) {
  const w = E.world,
    day = ONCE[id || ''] || DAYS[clamp(progress.ep || 0, 0, 8)] || '',
    p = at(),
    [x, z] = [E.player?.pos.x ?? 0, E.player?.pos.z ?? 0];
  let s = p ? p.photo || p.name : '';
  if (!s && w?.name === 'town') s = PARTS.find(([, f]) => f(x, z))?.[0] || 'Marrow';
  if (day === '1951') s = 'Marrow';
  s ||= scene || 'Marrow';
  s = s[0].toUpperCase() + s.slice(1);
  return day ? `${s}, ${day}` : s;
}

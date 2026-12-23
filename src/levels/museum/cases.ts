// What stands in the History Room, what the cards say, and what they ought to say. Mrs. Kivela has typed every one of them herself.
import { LONG } from './plan';
export interface Case {
  id: string;
  /** middle of the thing: x, y, z */
  at: [number, number, number];
  /** middle of its card, which way the card looks, and how far it leans back */
  card: [number, number, number];
  yaw: number;
  tilt: number;
  /** where a visitor stands */
  stand: [number, number];
  /** what the card says when the room opens */
  wrong: string[];
  /** what it ought to say */
  right: string[];
  /** one of the four in the long case. Their cards have only changed places: the right one stands in front of this thing */
  swap?: string;
  /** what a girl from 1951 says to it */
  wren: string[];
}
const N = Math.PI;
/** the four in the long case say word for word what they say in the game with the cards (`Labels`), and stand in the same order */
const CARD = {
    washer: ['WASHING MACHINE.', 'Six shirts at a time.', 'Do not leave a child with it.'],
    churn: ['BUTTER CHURN.', 'Up and down for an hour.', 'Then there is butter. Or not.'],
    pail: ["MINER'S LUNCH PAIL.", 'Tea below, pasty above.', 'Down the shaft every day.'],
    pot: ['CHAMBER POT.', 'Kept under the bed.', 'One does not mention it.'],
  },
  slot = (i: number) => LONG.x - LONG.w / 2 + (LONG.w / 4) * (i + 0.5),
  long = (i: number, id: keyof typeof CARD, twin: keyof typeof CARD, y: number, wren: string[]): Case => ({
    id,
    at: [slot(i), y, -3.47],
    card: [slot(i), LONG.y + 0.075, -3.19],
    yaw: 0,
    tilt: 0.55,
    stand: [slot(i), -2.5],
    wrong: CARD[twin],
    right: CARD[id],
    swap: twin,
    wren,
  });
export const CASES: Case[] = [
  long(0, 'churn', 'washer', 0.95, ["If you wash your socks in that, you needn't come to *us* for butter."]),
  long(1, 'pot', 'pail', 0.8, ['Oh, no. No, no.', '*Nobody* had their tea out of that.']),
  long(2, 'washer', 'churn', 0.88, ["That's the washing machine. I've had my thumb in it."]),
  long(3, 'pail', 'pot', 0.86, ["That's Mr. Tervo's. He'd be ever so cross."]),
  // ---- the table with a glass lid
  {
    id: 'egg',
    at: [5.5, 0.92, 1.24],
    card: [5.5, 0.905, 1.5],
    yaw: 0,
    tilt: 1.15,
    stand: [5.5, 2.2],
    wrong: ['EGG, WOODEN.', 'For a hen who would not listen.'],
    right: ['DARNING EGG.', 'It goes inside the sock.'],
    wren: ['It goes in the sock. The hen knows nothing about it.'],
  },
  {
    id: 'hook',
    at: [6.15, 0.92, 1.24],
    card: [6.15, 0.905, 1.5],
    yaw: 0,
    tilt: 1.15,
    stand: [6.15, 2.2],
    wrong: ['FISH HOOK.', 'The fish were bigger then.'],
    right: ['BUTTON HOOK.', 'For boots.'],
    wren: ["It's for boots. Twenty buttons, and you're late for school."],
  },
  {
    id: 'iron',
    at: [6.8, 0.96, 1.24],
    card: [6.8, 0.905, 1.5],
    yaw: 0,
    tilt: 1.15,
    stand: [6.8, 2.2],
    wrong: ['DOORSTOP.', 'Old Marrow was very windy.'],
    right: ['FLAT IRON.', 'There were always two.'],
    wren: ['There were two. One on the stove, one on my collar.'],
  },
  // ---- by the south wall
  {
    id: 'hat',
    at: [5.05, 1.02, 3.46],
    card: [5.05, 0.8, 3.18],
    yaw: N,
    tilt: 0.6,
    stand: [5.05, 2.45],
    wrong: ['BIRTHDAY HAT.', 'You made a wish and went to work.'],
    right: ["MINER'S HAT.", 'The candle is for seeing by.'],
    wren: ['It was never anybody’s birthday down *there*.'],
  },
  {
    id: 'swift',
    at: [6.05, 1.12, 3.46],
    card: [6.05, 0.8, 3.18],
    yaw: N,
    tilt: 0.6,
    stand: [6.05, 2.45],
    wrong: ['UMBRELLA.', 'It was a bad storm.'],
    right: ['YARN SWIFT.', 'You turn it and wind the wool.'],
    wren: ["It's for winding wool. Before we had one, they used *me*."],
  },
  {
    id: 'kantele',
    at: [2.4, 1.52, 3.74],
    card: [2.4, 1.02, 3.78],
    yaw: N,
    tilt: 0,
    stand: [2.45, 2.75],
    wrong: ['CABBAGE CUTTER.', 'Mind your fingers.'],
    right: ['KANTELE.', 'You do not cut anything with it.'],
    wren: ["That's off Ada's wall. Her mother plays it when it *snows*."],
  },
  {
    id: 'board',
    at: [2.72, 1.52, 3.74],
    card: [2.72, 1.02, 3.78],
    yaw: N,
    tilt: 0,
    stand: [2.7, 2.75],
    wrong: ['MUSICAL INSTRUMENT.', 'Played at weddings.'],
    right: ['WASHBOARD.', 'Also played at weddings.'],
    wren: ['...Well. *Yes*. But not only.'],
  },
  // ---- alone on a pillar, where one room becomes the other
  {
    id: 'pasty',
    at: [0.75, 1.13, 0.5],
    card: [0.965, 0.98, 0.5],
    yaw: N / 2,
    tilt: 0.45,
    stand: [1.62, 0.5],
    wrong: ['PASTY, 1949.', 'Found in the bell tower.', 'Still good.'],
    right: ['PASTY, 1949.', 'Found in the bell tower.', 'No.'],
    wren: ["E.C. ...That's my dad's.", 'He looked for that all *day*.'],
  },
  {
    id: 'warmer',
    at: [-7.5, 1.6, -0.62],
    card: [-7.585, 1.0, -0.62],
    yaw: N / 2,
    tilt: 0,
    stand: [-6.7, -0.5],
    wrong: ['FRYING PAN.', 'For cooking from the next room.'],
    right: ['BED WARMER.', 'Coals go in.', 'Then it goes in the bed.'],
    wren: ['It goes in the bed. With coals in it.', '...It sounds odd when I say it.'],
  },
  // ---- in the kitchen
  {
    id: 'toaster',
    at: [2.84, 1.06, -3.5],
    card: [2.84, 0.985, -3.27],
    yaw: 0,
    tilt: 0.6,
    stand: [2.8, -1.7],
    wrong: ['LETTER RACK.', 'Two letters.'],
    right: ['TOASTER.', 'Two slices.'],
    wren: ["That's a toaster. We had the same one.", 'We only ever used the one side.'],
  },
  {
    id: 'peeler',
    at: [1.75, 1.0, -2.5],
    card: [1.75, 0.865, -2.26],
    yaw: 0,
    tilt: 0.6,
    stand: [1.75, -1.55],
    wrong: ['PENCIL SHARPENER.', 'The pencils were bigger then, too.'],
    right: ['APPLE PEELER.', 'You turn it, and there is pie.'],
    wren: ["It's for apples. You could try a pencil. I did."],
  },
];
/** cards that cannot be mixed up with another one */
export const WALL: Record<string, string[]> = {
  welcome: ['THE HISTORY ROOM', 'Old Marrow, 1889 to 1951', 'Open when I am here.', 'Mrs. H. Kivela (from Ohio)'],
  kitchen: ['A KITCHEN, 1951.', 'Life was simple. There was no', 'electricity and nobody complained.'],
  shop: ['THE SHOP.', 'Everything cost a nickel.', 'Even the nickels.'],
  model: ['THE VALLEY.', 'Made by O. Salmela, 1971.', 'One house is missing.', 'He says he forgot.'],
  lake: ['TURN TO MAKE THE LAKE.', 'Turn back when finished.'],
  map: ['MAP OF THE VALLEY, 1950.', 'The blue part is new.'],
  photo: [
    'THE LAST CLASS OF THE OLD SCHOOL, October 1951.',
    'Miss Aalto, standing. Back row: A. Virtanen,',
    'G. Tregear, E. Anttila, D. Harju, M. Collins,',
    'J. Rossetti. Front row: B. Pascoe, P. Jokela,',
    'L. Saari, T. Wuori, C. Beaudry, K. Moen.',
    '(Somebody moved.)',
  ],
  class: [
    '"A schoolroom in Old Marrow,',
    'the spring of 1951. The bell is real.',
    'The children are plaster. Three pupils,',
    'waiting for their teacher."',
  ],
  tap: ['Please do not tap the glass.', 'They face this way to be polite.'],
  button: ['PRESS FOR SCHOOL.'],
  pumpkin: ['THE PUMPKIN, 1974. 200 lbs.', 'The paper says 1957.', 'The paper is wrong.', 'H. Kivela'],
  rope: ['PLEASE', 'DO NOT'],
  mayors: ['OUR MAYORS.', 'Hale, Hale, Lindgren (3 weeks), Hale.'],
  archive: ['ARCHIVE.', 'Down, and then down.', 'I do not do these stairs twice a day.'],
  jar: ['FOR THE ROOF.', 'Since 1968.'],
  seat: ['OUT TO BE MENDED.', 'Since 1979.'],
  chair: ['ANTIQUE. DO NOT SIT.', '(I sat.)'],
  navy: ['NOTICE, 1951.', 'The Navy was very polite', 'about it.'],
  touch: ['PLEASE DO NOT TOUCH'],
  howard: ['HOWARD'],
  doreen: ['DOREEN'],
  other: ['THE OTHER DOREEN'],
  mitten: ["MITTEN, CHILD'S.", 'North shore, October 1951.', 'One of a pair.'],
  pew: ['PEW. From the church.', 'It was hard on purpose.'],
  duster: ['MY DUSTER.', 'Not an exhibit.'],
  ham: ['HAM. It is plaster.', 'Somebody always checks.'],
  bucket: ['BUCKET. In use.'],
  coats: ['COATS, 1951.', 'Please do try one on.', 'Please do take it off.'],
  mirror: ['MIRROR. Broken in 1970.', 'It has been all right', 'since 1977.'],
  switch: ['LIGHTS.', 'Left one works.'],
};
/** the last class: where each face is in the photograph (0 to 1 from the left, 0 to 1 from the top), and who it is */
export const FACES: { n: string | null; u: number; v: number }[] = [
  { n: 'A. Virtanen', u: 0.15, v: 0.33 },
  { n: 'G. Tregear', u: 0.27, v: 0.3 },
  { n: 'E. Anttila', u: 0.39, v: 0.325 },
  { n: 'D. Harju', u: 0.51, v: 0.29 },
  { n: 'M. Collins', u: 0.63, v: 0.33 },
  { n: 'J. Rossetti', u: 0.75, v: 0.305 },
  { n: 'B. Pascoe', u: 0.09, v: 0.57 },
  { n: 'P. Jokela', u: 0.21, v: 0.555 },
  /** nobody has a name for this one. She sneezed */
  { n: null, u: 0.33, v: 0.575 },
  { n: 'L. Saari', u: 0.45, v: 0.55 },
  { n: 'T. Wuori', u: 0.57, v: 0.575 },
  { n: 'C. Beaudry', u: 0.69, v: 0.555 },
  { n: 'K. Moen', u: 0.81, v: 0.565 },
];
/** where in that list the girl without a name is */
export const MOVED = FACES.findIndex((f) => !f.n);
/** the visitors' book, name and remark, oldest first */
export const BOOK: [string, string][] = [
  ['D. Hale, Mayor', 'Very nice. Smaller than I remember.'],
  ['C. Vale, Oct. 24', ''],
  ['Kyle, age 10', 'where is the dinosaur'],
  ['H. Kivela', 'There is no dinosaur.'],
  ['Kyle, age 12', 'then what is it for'],
  ['Karl Moen', 'I am in the class picture. I am the good-looking one.'],
  ['C. Vale, Oct. 23', ''],
  ['A family from Iowa', 'We thought this was the bathroom. Stayed an hour.'],
  ['O. Salmela', 'I will finish the model when I remember how it goes.'],
];

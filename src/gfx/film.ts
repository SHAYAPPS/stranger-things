// Which film each world is shot on. A stock answers to light in its own way: how the three layers mix, how much darker a strong color gets,
// how red the light bleeds round a lamp, how coarse the grain is. A level names one in its numbers: `post: { stock: 'home', ... }`.
export interface Stock {
  /** what the red, green and blue layers make of red, green and blue light. Every row adds up to 1, so that gray stays gray */
  m: number[];
  /** dyes are thick: how much darker a strong color gets, 0 to about 0.25 */
  dens: number;
  /** light that goes through the film, hits the back of the camera and comes home red */
  hal: number;
  /** how strong the grain is, and how large */
  grain: number;
  size: number;
}
const row = (r: number[], g: number[], b: number[]) => [...r, ...g, ...b];
export const STOCKS: Record<string, Stock> = {
  /** the neutral one, for whoever names none */
  plain: { m: row([1, 0, 0], [0, 1, 0], [0, 0, 1]), dens: 0.08, hal: 0.25, grain: 1, size: 1 },
  /** slides: October in full sun. Reds go towards orange, skies towards turquoise, fields towards olive */
  slide: { m: row([1.09, -0.06, -0.03], [0.05, 0.95, 0], [-0.02, 0.1, 0.92]), dens: 0.16, hal: 0.2, grain: 0.8, size: 0.9 },
  /** a fast film for lamps, taken out into the street at night: cold where there is no lamp, orange where there is one */
  night: { m: row([1.07, -0.04, -0.03], [0.01, 0.99, 0], [-0.04, 0.08, 0.96]), dens: 0.12, hal: 0.75, grain: 1.35, size: 1.15 },
  /** snapshots at home: warm, soft, cheeks like cheeks */
  home: { m: row([1.03, 0, -0.03], [0.04, 0.95, 0.01], [0.03, 0.07, 0.9]), dens: 0.1, hal: 0.4, grain: 1, size: 1 },
  /** a film for reports, under tubes and work lamps: a little green, a little hard, red comes late */
  works: { m: row([0.95, 0.06, -0.01], [0.02, 1, -0.02], [0, 0.1, 0.9]), dens: 0.06, hal: 0.35, grain: 1.25, size: 1.1 },
  /** below the lake: hardly any red gets down there, only what a lamp brings along */
  lake: { m: row([0.9, 0.09, 0.01], [0, 1.02, -0.02], [-0.01, 0.07, 0.94]), dens: 0.1, hal: 0.8, grain: 1.5, size: 1.3 },
  /** home movies, and what somebody remembers: faded to amber, dark parts that turned plum */
  old: { m: row([1.02, 0.03, -0.05], [0.09, 0.88, 0.03], [0.07, 0.14, 0.79]), dens: 0.02, hal: 0.6, grain: 1.7, size: 1.5 },
};

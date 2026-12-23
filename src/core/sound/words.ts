// Words for sounds, for whoever cannot hear them: `[a telephone rings]`. Which sounds have words, and when they come, is decided here; where they stand on
// the glass, the arrow, "behind you" and "a long way out" belong to the interface (`A.captions` is its function). Only with `settings.captions`.
// Only what tells a player something: nobody wants to read every step. Works without any sound at all.
import * as THREE from 'three';
import { settings } from '../engine';
import type { Sound } from '../sound';

/** effect: what is written, and 2 if the story or the player's skin depends on it: that one waits for the end of a sentence, the others are let go */
export const WORDS: Record<string, string | [words: string, matters: 2]> = {
  // ---- it
  lampstep: ['a slow, heavy step', 2],
  lampwake: ['the hum climbs', 2],
  lamphunt: ['a shriek of glass', 2],
  lampstun: ['the hum sinks', 2],
  lamptap: ['something taps, and counts', 2],
  lamplose: ['the glass goes quiet. It has lost you', 2],
  trip: ['it falls over the cable', 2],
  // ---- bells, and what is done with five notes
  bell: ['a bell', 2],
  deepbell: ['a deep bell, under the water', 2],
  handbell: 'a hand bell',
  strike: 'a clock strikes',
  hum5: ['somebody hums five notes', 2],
  whistle: ['somebody whistles five notes', 2],
  chime: 'a chime',
  schoolbell: 'the school bell',
  shopbell: 'a shop bell',
  bikebell: 'a bicycle bell',
  gasbell: 'the bell at the gas pump',
  noon: ['the noon siren', 2],
  foghorn: 'a foghorn',
  horn: ['a car horn', 2],
  train: 'a train, on the other side of the hill',
  // ---- somebody wants something
  ring: ['a telephone rings', 2],
  knock: ['a knock', 2],
  radio: ['the walkie-talkie crackles', 2],
  squelch: 'the walkie-talkie clicks',
  static: 'static',
  buzz: 'a buzzer',
  alarm: ['an alarm', 2],
  // ---- doors, when you did not open them
  door: 'a door opens',
  shut: 'a door shuts',
  slam: ['a door slams', 2],
  screendoor: 'a screen door',
  gate: 'a gate',
  creak: 'something creaks',
  latch: 'a latch',
  bolt: 'a bolt',
  cell: 'an iron door',
  hatch: 'a hatch',
  garage: 'a garage door',
  lock: 'a lock turns',
  liftdoor: 'the elevator',
  // ---- animals
  bark: 'a bark',
  growl: ['a dog growls', 2],
  whine: 'a dog whines',
  howl: 'a dog howls',
  moose: 'Moose has an opinion',
  loon: 'a loon',
  owl: 'an owl',
  geese: 'geese',
  // ---- things that go wrong
  glass: ['glass breaks', 2],
  glasscrack: ['a glass cracks', 2],
  bulbping: ['a bulb flickers', 2],
  pop: ['a bulb dies', 2],
  zap: ['a spark', 2],
  crash: ['a crash', 2],
  boom: ['a deep boom', 2],
  rumble: ['the ground hums', 2],
  thunder: 'thunder',
  splash: 'a splash',
  bikefall: 'a bicycle falls over',
  twang: 'a wire snaps',
  strain: 'metal strains',
  powerdown: ['everything runs down', 2],
  powerup: 'the power comes back',
  // ---- small, and part of the story
  flap: ['a card in the spokes: one flap', 2],
  projector: 'a projector',
  type: 'a typewriter',
  heart: 'your heart',
  cheer: 'people cheer',
  laughs: 'laughter',
  clap: 'applause',
  kettle: 'a kettle sings, a little flat',
  toaster: 'the toaster',
  ding: 'a small bell',
};
/** nobody reads that a sound is there when nobody could hear it: LUFS as it arrives */
const FLOOR = -50;
type Said = { t: string; p?: THREE.Vector3; big: boolean; till: number };
export class Words {
  private t = 0;
  private next = 0;
  private wait: Said[] = [];
  private last = new Map<string, number>();
  private quiet = false;
  constructor(private S: Sound) {}
  /** an effect is playing: `lv` is how loud it is where it is */
  heard(n: string, lv: number, v = 1, p?: THREE.Vector3) {
    if (!settings.captions) return;
    const w = WORDS[n];
    if (!w || v < 0.05) return;
    if (p && lv + 20 * Math.log10(v * this.S.reach(p)) < FLOOR) return;
    this.tell(typeof w === 'string' ? w : w[0], p, typeof w !== 'string');
  }
  /** something else that has to be known: `A.words.tell('the crickets have stopped', undefined, true)` */
  tell(t: string, p?: THREE.Vector3, big = false) {
    if (!settings.captions || this.t - (this.last.get(t) ?? -99) < 6 || this.wait.some((x) => x.t === t)) return;
    this.wait.push({ t, p: p?.clone(), big, till: this.t + (big ? 4 : 1.5) });
    if (this.wait.length > 4) this.wait.splice(this.wait[0].big ? 1 : 0, 1);
  }
  frame(dt: number) {
    if (this.S.muted) return;
    this.t += dt;
    if (!settings.captions) return;
    /* the crickets are the first to know, and the first to say that it has gone */
    const h = this.S.lamp.hush;
    if (!this.quiet && h > 0.6) ((this.quiet = true), this.tell('everything goes quiet. A lamp hums', undefined, true));
    else if (this.quiet && h < 0.12) ((this.quiet = false), this.tell('the night begins to sing again', undefined, true));
    this.wait = this.wait.filter((x) => x.till > this.t);
    if (!this.wait.length || this.t < this.next || this.S.talk.loud) return;
    const i = Math.max(
      0,
      this.wait.findIndex((x) => x.big),
    );
    const [x] = this.wait.splice(i, 1);
    this.last.set(x.t, this.t);
    this.next = this.t + 1;
    this.S.captions(x.t, x.p);
  }
}

// The desk. Where every sound goes on its way to the ear, how loud each kind is meant to be, and who makes room for whom.
//
//   effects  -> bus.sfx ----> makes room -> under water -> not too wide -+
//   places   -> bus.amb ----> makes room -> (the same)                   |
//   echo     <- bus.room: sent by effects and voices, comes back here    +-> out -> glue -> ceiling -> stereo or mono -> ear
//   voices   -> bus.voice ----------------> not too wide ----------------+   (at night past the squeeze that everything else goes through)
//   music    -> bus.music, bus.musicRev --> makes room ------------------+
//   buttons  -> bus.ui: past glue and ceiling, open while the game stands still
import { settings } from '../engine';

/** What things should measure, in LUFS over their loudest 0.4 seconds, with the sliders where they are at first. tests/sound.mjs holds everything to this */
export const PLAN = {
  /** somebody speaks. Whispers and radios stay within four of it */ speech: -18,
  /** what a place sounds like while nobody speaks, and while somebody does */ place: -31,
  placeUnder: -36,
  music: -22,
  musicUnder: -30,
  step: -34,
  door: -26,
  /** bells, scares: never above this */ most: -12,
  ui: -30,
};
/** small signals leave the desk this much louder than they came: other people's sounds are written against this number, so it stays */
export const THROUGH = 4.2;
export type Bus = 'sfx' | 'amb' | 'own' | 'voice' | 'music' | 'musicRev' | 'ui' | 'hall' | 'room';
/** makes room: [what is turned down, to this while somebody talks, to that otherwise, how many seconds it waits after the last word, to this after something loud] */
export type Duck = { p: AudioParam; lo: number; up: number; after: number; bang: number; now: number };

export class Desk {
  /** everything ends here */ readonly out: GainNode;
  readonly bus = {} as Record<Bus, GainNode>;
  /** what water does to effects and places */ readonly lp: BiquadFilterNode;
  /** where the echo of a room comes in */ readonly roomBack: GainNode;
  private hallLp: BiquadFilterNode;
  readonly ducks: Duck[] = [];
  private day: GainNode;
  private night: GainNode;
  private squeeze: DynamicsCompressorNode | null = null;
  private glue: DynamicsCompressorNode;
  private wide: GainNode;
  private narrow: GainNode;
  private shut = false;
  constructor(
    private c: BaseAudioContext,
    hall: AudioNode,
  ) {
    const g = (to: AudioNode | null, v = 1) => {
        const n = c.createGain();
        n.gain.value = v;
        if (to) n.connect(to);
        return n;
      },
      comp = (th: number, knee: number, ratio: number, a: number, r: number, to: AudioNode) => {
        const n = c.createDynamicsCompressor();
        n.threshold.value = th;
        n.knee.value = knee;
        n.ratio.value = ratio;
        n.attack.value = a;
        n.release.value = r;
        n.connect(to);
        return n;
      };
    // ---- from the end to the beginning. Compressors in browsers add gain of their own: `post` takes it out again
    const wide = (this.wide = g(c.destination)),
      one = (this.narrow = g(c.destination, 0));
    one.channelCount = 1;
    one.channelCountMode = 'explicit';
    const post = g(wide, 0.9);
    post.connect(one);
    const ceiling = comp(-3, 0, 20, 0.001, 0.09, post),
      glue = (this.glue = comp(-15, 10, 2, 0.008, 0.26, ceiling)),
      hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 30;
    hp.Q.value = 0.6;
    this.day = g(glue);
    this.night = g(null, 0);
    hp.connect(this.day);
    hp.connect(this.night);
    this.out = g(hp, 0.9);
    // ---- the world: effects and places
    const lp = (q: number) => {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 20000;
      f.Q.value = q;
      return f;
    };
    this.lp = lp(0.7);
    this.hallLp = lp(0.7);
    /* nobody hears a thing with one ear only: a third of everything goes to both */
    const notWide = (to: AudioNode) => {
        const both = g(to, 0.36),
          a = g(to, 0.86);
        both.channelCount = 1;
        both.channelCountMode = 'explicit';
        a.connect(both);
        return a;
      },
      world = notWide(this.out);
    this.lp.connect(world);
    for (const k of ['sfx', 'amb'] as const) {
      const d = g(this.lp);
      this.bus[k] = g(d);
      this.duck(d.gain, k === 'amb' ? 0.63 : 0.71, 1, k === 'amb' ? 0.7 : 0.3, k === 'amb' ? 0.5 : 1);
    }
    /* the echo of the place you are in: rooms.ts hangs it between these two */
    this.bus.room = g(null);
    this.roomBack = g(this.lp);
    this.duck(this.roomBack.gain, 0.8, 1, 0.3, 1);
    this.bus.voice = g(notWide(g(glue, 0.9)));
    /* what you hear of yourself, and in the headphones: whatever is between you and the world is not in front of it */
    this.bus.own = g(world);
    /* buttons go past the compressors: these need a third of a second before they let the first sound of all through, and that is the snap of the switch */
    this.bus.ui = g(g(post, Math.pow(10, THROUGH / 20) / 0.9));
    // ---- the big room, which effects and music share
    this.bus.hall = g(this.hallLp);
    this.hallLp.connect(hall);
    // ---- music, dry and through the big room. Most of what it gives up is in the middle, where voices live
    for (const k of ['music', 'musicRev'] as const) {
      const d = g(k === 'music' ? this.out : hall),
        eq = c.createBiquadFilter();
      eq.type = 'peaking';
      eq.frequency.value = 950;
      eq.Q.value = 0.45;
      eq.gain.value = 0;
      eq.connect(d);
      this.bus[k] = g(eq);
      this.duck(eq.gain, -5, 0, 2.5, 0);
      this.duck(d.gain, 0.82, 1, 2.5, 0.5);
    }
  }
  duck(p: AudioParam, lo: number, up: number, after: number, bang: number) {
    this.ducks.push({ p, lo, up, after, bang, now: up });
  }
  /** `said`, `banged`: until when somebody talks, until when something loud rings, on the clock of the context */
  makeRoom(said: number, banged: number) {
    const t = this.c.currentTime;
    for (const d of this.ducks) {
      let v = t < said + (said > 0 ? d.after : 0) ? d.lo : d.up;
      if (t < banged && d.bang !== d.up) v = Math.min(v, d.bang);
      if (v !== d.now) {
        d.p.cancelScheduledValues(t);
        d.p.setTargetAtTime(v, t, v < d.now ? 0.09 : 0.5);
        d.now = v;
      }
    }
  }
  /** the sliders. While the game stands still (`shut`) the world stays closed, whatever is moved */
  levels(shut = this.shut, k = 0.03) {
    this.shut = shut;
    const t = this.c.currentTime,
      s = settings as any,
      to = (p: AudioParam, v: number, q = k) => {
        p.cancelScheduledValues(t);
        p.setTargetAtTime(v, t, q);
      },
      w = shut ? 0 : settings.sfx;
    const far = w * (1 - 0.68 * this.back);
    to(this.bus.sfx.gain, far);
    to(this.bus.amb.gain, far * 0.85);
    to(this.bus.hall.gain, far);
    to(this.bus.room.gain, far);
    to(this.bus.own.gain, w);
    to(this.bus.voice.gain, shut ? 0 : settings.voice * VOICE_UP);
    to(this.bus.ui.gain, settings.sfx);
    const m = settings.music * 0.8 * (shut ? 0.4 : 1);
    to(this.bus.music.gain, m, shut ? 0.12 : 0.05);
    to(this.bus.musicRev.gain, m, shut ? 0.12 : 0.05);
    /* one ear is enough to hear everything */
    to(this.wide.gain, s.mono ? 0 : 1);
    to(this.narrow.gain, s.mono ? 1 : 0);
    /* somebody sleeps next door: speech stays as it is, what is quiet comes a little nearer, what is loud stays behind it, and the deep notes that walk
       through walls go */
    if (s.night && !this.squeeze) {
      const n = (this.squeeze = this.c.createDynamicsCompressor()),
        f = this.c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 95;
      n.threshold.value = -46;
      n.knee.value = 14;
      n.ratio.value = 3.2;
      n.attack.value = 0.012;
      n.release.value = 0.4;
      this.night.connect(f);
      f.connect(n);
      const less = this.c.createGain();
      less.gain.value = 0.58;
      n.connect(less);
      less.connect(this.glue);
    }
    to(this.day.gain, s.night ? 0 : 1);
    to(this.night.gain, s.night ? 1 : 0);
  }
  private back = 0;
  /** 0 to 1: she has her headphones on. The world is ten decibels away, and dull */
  aside(k: number) {
    if (Math.abs(k - this.back) < 0.004) return;
    this.back = k < 0.01 ? 0 : k;
    this.levels(this.shut, 0.05);
  }
  /** 0: in the air, 1: under water, or in a place where sounds do not come through */
  water(k: number) {
    const f = Math.min(20000 * Math.pow(1150 / 20000, Math.sqrt(k)), 20000 * Math.pow(0.06, this.back));
    this.lp.frequency.value = f;
    this.hallLp.frequency.value = f;
  }
}
/** the voice slider stands at 0.7 at first */
const VOICE_UP = 1.46;

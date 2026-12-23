// June's tapes. She records whatever holds still long enough, writes on it what it is, and leaves it lying where she made it. There are twelve of them: songs with
// something in front of them, rooms, a dog, a brother; one that her mother made, and one with a sound on it that she has never noticed.
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { rng, TAU } from '../../core/util';
import { A } from '../../core/audio';
import { words } from '../../core/songs';
import { define, type Find } from './finds';
import { label, other, print, scrawl, type G } from './make';
import { five, ting } from './sounds';
import { recording, type Step, type Tape } from './recorder';
import { if_, lies } from './placed';

// ---------------------------------------------------------------- the thing itself
const W = 640,
  H = 407,
  seedOf = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7) >>> 0 || 7;
/** the whole front: the reels behind their window, and the shell with the sticker, painted by whoever paints it in the shoebox */
function front(g: G, id: string, name: string, mom = false) {
  const seed = seedOf(id) % 997,
    shell = other<(g: G, w: number, h: number, t: string, by: string, seed: number) => void>('desk', 'cassette');
  g.fillStyle = '#1c1512';
  g.fillRect(0, 0, W, H);
  for (const [x, r] of [
    [0.302, 0.2],
    [0.698, 0.135],
  ]) {
    g.fillStyle = '#3a261c';
    g.beginPath();
    g.arc(x * W, 0.452 * H, r * W, 0, TAU);
    g.fill();
    g.fillStyle = '#efe8d8';
    g.beginPath();
    g.arc(x * W, 0.452 * H, 0.059 * W, 0, TAU);
    g.fill();
    g.fillStyle = '#1c1512';
    g.beginPath();
    g.arc(x * W, 0.452 * H, 0.038 * W, 0, TAU);
    g.fill();
    for (let i = 0; i < 6; i++) {
      g.save();
      g.translate(x * W, 0.452 * H);
      g.rotate((i * TAU) / 6 + seed);
      g.fillStyle = '#efe8d8';
      g.fillRect(-3, -0.043 * W, 6, 0.016 * W);
      g.restore();
    }
  }
  if (shell) shell(g, W, H, mom ? '' : name, '', seed);
  else plain(g, mom ? '' : name, seed);
  /* the only one she has not written herself */
  if (mom) scrawl(g, name, W * 0.215, H * 0.205, 34, { col: '#2f4f8a', slant: 0.2, wild: 0.25, seed: 34, w: 3.4, max: W * 0.62 });
}
/** a shell for a checkout without a shoebox */
function plain(g: G, name: string, seed: number) {
  const [c, s] = [
      ['#2c2a2a', '#c8502f'],
      ['#e6ddc6', '#3f6e6a'],
      ['#3b4a54', '#e0a03c'],
    ][seed % 3],
    hole = new Path2D();
  hole.rect(0, 0, W, H);
  hole.roundRect(0.205 * W, 0.32 * H, 0.59 * W, 0.262 * H, 40);
  g.save();
  g.clip(hole, 'evenodd');
  g.fillStyle = c;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#efe5cc';
  g.fillRect(0.075 * W, 0.075 * H, 0.85 * W, 0.62 * H);
  g.fillStyle = s;
  g.fillRect(0.075 * W, 0.62 * H, 0.85 * W, 0.075 * H);
  print(g, 'A', 0.105 * W, 0.25 * H, 58, s, 'left', 400, 'Caprasimo');
  g.fillStyle = '#2b2420';
  g.font = `44px "Permanent Marker"`;
  const w = g.measureText(name).width;
  if (w > 0.66 * W) g.font = `${(44 * 0.66 * W) / w}px "Permanent Marker"`;
  g.fillText(name, 0.205 * W, 0.2 * H);
  g.restore();
}
const COLS = ['#2c2a2a', '#e6ddc6', '#3b4a54', '#d8cdb4', '#262c30', '#cfc3a4'];
/** as big as they are: ten centimetres by six and a half, and thicker along the edge where the tape comes out */
function cassette(b: Builder, id: string, name: string, mom = false) {
  const seed = seedOf(id) % 997,
    skin = label('tape ' + id, W, H, (g) => front(g, id, name, mom), { rough: 0.5 });
  b.use(mat(null, { rough: 0.45, key: 'tape shell' }), COLS[seed % (other('desk', 'cassette') ? 6 : 3)]);
  b.box(0, 0, 0, 0.1004, 0.0638, 0.0086, { r: 0.002 });
  b.box(0, 0, 0, 0.064, 0.0155, 0.0119, { r: 0.0012 });
  b.use(skin);
  b.pic(0, 0.0319, 0.0044, 0.1, 0.0634);
  b.push().ry(Math.PI);
  b.pic(0, 0.0319, 0.0044, 0.1, 0.0634);
  b.pop();
  /* what is under the thick part has to be seen on the thick part */
  b.use(mat(null, { rough: 0.45, key: 'tape shell' }), COLS[seed % (other('desk', 'cassette') ? 6 : 3)]);
}

// ---------------------------------------------------------------- sounds that nobody else needs
/** the first ice of the year: it sings when it cracks, and the high notes arrive first */
const ice = (d: AudioNode, t: number) => {
  const R = rng(29);
  for (const [at, v] of [
    [0.1, 1],
    [0.9, 0.35],
    [1.5, 0.7],
    [2.9, 1],
    [3.1, 0.3],
  ]) {
    const f = 2600 + R() * 1400,
      n = 0.3 + R() * 0.25;
    for (let k = 0; k < 3; k++) A.osc(d, t + at + k * 0.17, f * (1 - k * 0.12), n, 0.11 * v * Math.pow(0.45, k), { to: 170 + R() * 60, a: 0.002 });
    A.nz(d, t + at, 0.03, 0.12 * v, { f: 3200, q: 1.5 });
  }
};
/** a screen door on a spring: out, back, and twice against the frame */
const screen = (n: number) => (d: AudioNode, t: number) => {
  const R = rng(9);
  let T = t;
  for (let i = 0; i < n; i++) {
    A.osc(d, T, 640 + R() * 160, 0.16, 0.02, { to: 980 + R() * 200, w: 'triangle', a: 0.03 });
    for (const [q, v] of [
      [0.2, 1],
      [0.27, 0.45],
      [0.32, 0.2],
    ])
      A.nz(d, T + q, 0.05, 0.34 * v * (0.7 + R() * 0.5), { f: 520 + R() * 200, q: 1.1 });
    T += 0.4 + R() * 0.1;
  }
};
const ratchet = (d: AudioNode, t: number) => {
  for (let i = 0; i < 9; i++) A.nz(d, t + i * 0.047, 0.012, 0.22, { f: 3300 + 40 * i, q: 3 });
};
/** the sum of a big quiet room under a lot of water: sixty cycles and what is stacked on it */
const sixty =
  (n: number): NonNullable<Step['f']> =>
  (d, t) => {
    for (const [k, v] of [
      [1, 0.1],
      [2, 0.12],
      [3, 0.05],
      [4, 0.035],
      [6, 0.012],
    ])
      A.osc(d, t, 60 * k, n, v, { a: 0.3, hold: true, vib: 2, vf: 0.3 });
  };
/** four fingers of the right hand and an elbow */
const slip = (d: AudioNode, t: number) => {
  for (const f of [370, 392, 466.2, 493.9, 740])
    for (const k of [1, 2, 3]) A.osc(d, t, f * k, 1.15, 0.045 / k, { a: 0.02, hold: true, vib: 9, vf: 6.4 });
};
/** a big dog who is somewhere else: one breath in, one out */
const sleeps =
  (n: number): NonNullable<Step['f']> =>
  (d, t) => {
    for (let i = 0; i < n; i++) {
      A.nz(d, t + i * 2.3, 0.9, 0.07, { f: 420, q: 0.9, a: 0.35, to: 620 });
      A.nz(d, t + i * 2.3 + 1.05, 1.0, 0.05, { f: 760, q: 0.8, a: 0.2, to: 300 });
    }
  };
const thumps =
  (n: number): NonNullable<Step['f']> =>
  (d, t) => {
    for (let i = 0; i < n; i++) A.osc(d, t + i * 0.23, 105, 0.13, 0.34 * (1 - i * 0.12), { to: 62 });
  };
const rec: Step = { fx: 'rec', v: 0.5, t: 0.35 },
  cut: Step = { fx: 'stop', v: 0.35, t: 0.3 };
const fork = (r: number): Step => ({ f: (d, t) => (ting(2600 * r, 0.25, 0.05), A.nz(d, t, 0.02, 0.12, { f: 4200, q: 1 })), t: 0 });
/** the words of a song go on the inlay as well, in between what people say */
const sung = (r: NonNullable<Find['rec']>, song: string, at: number, till = 1e9): NonNullable<Find['rec']> => ({
  len: r.len,
  words: [...r.words, ...words(song).flatMap((l: any) => (l.t + at < till ? [{ t: l.t + at, d: l.d, line: l.line }] : []))].sort((a, b) => a.t - b.t),
  play: r.play,
});

// ---------------------------------------------------------------- the twelve
interface Reel {
  id: string;
  ep: number;
  name: string;
  /** in the voice of whoever picks it up */
  text: string;
  where: string;
  hint: string;
  tape: () => Tape;
  song?: string;
  /** seconds until the song begins, for the words */
  at?: number;
  hiss?: number;
  mom?: boolean;
}
export const REELS: Reel[] = [
  {
    id: 'tape-home',
    ep: 1,
    name: 'Sounds of Home. ENTRY. Do NOT tape over!!',
    text: "Ten minutes, ten sounds, no talking. I've got five sounds and one brother.",
    where: 'on the top shelf in the loft, next to the cactus',
    hint: 'The loft. Somewhere a boy of nine has learned not to reach.',
    tape: () => [
      rec,
      { loop: 'fridge', v: 0.9, len: 4.4, t: 4.4, note: 'the refrigerator, at night' },
      cut,
      { f: ice, t: 4.4, note: 'the first ice' },
      cut,
      { loop: 'rainroof', v: 0.8, len: 5.6, note: 'rain on the truck' },
      /* the first of five. She cut it off there, and never asked herself what it was */
      4.3,
      { f: () => five({ n: 1, v: 0.03, up: 0, big: true }), t: 1.3 },
      cut,
      { f: screen(9), t: 4.6, note: 'the screen door, nine times' },
      cut,
      { f: ratchet, t: 0.9, note: 'Dad, not talking' },
      { f: ratchet, t: 0.7 },
      { f: ratchet, t: 1.5 },
      { who: 'toby', say: 'Is it *on?*', t: 1.1 },
      { who: 'june', say: 'It *was*.' },
      cut,
    ],
  },
  {
    id: 'tape-pie',
    ep: 1,
    name: 'Pie All Day, in the actual Blue Heron. You can hear my fork',
    text: "Booth two. Fern turned it up for me. Nobody else stopped talking, so they're on it too.",
    where: 'at the Blue Heron, behind the ketchup',
    hint: 'The Blue Heron. She sat where she could see the jukebox.',
    song: 'pie',
    at: 0.95,
    tape: () => [
      rec,
      { song: 'pie', medium: 'jukebox', v: 0.62, len: 60 },
      { loop: 'murmur', v: 1.1, len: 60 },
      3.4,
      fork(1),
      2.6,
      { who: 'fern', say: 'More coffee, Captain?', v: 0.5 },
      1.2,
      fork(1.1),
      { fx: 'plate', v: 0.35 },
      6,
      { who: 'fern', say: "Don't mind her. She's *working*.", v: 0.5 },
      4,
      fork(0.94),
      8,
      { who: 'toby', say: 'Is that a microphone or a *pie?*', v: 0.8 },
      0.3,
      { who: 'june', say: "It's both. Hush.", how: { whisper: true } },
      7,
      fork(1.2),
      9,
      { fx: 'shopbell', v: 0.3 },
      8,
      fork(1),
      { who: 'toby', say: 'Are you going to *finish* that?' },
      0.5,
      cut,
    ],
  },
  {
    id: 'tape-quiet',
    ep: 2,
    name: 'Toby, being quiet (blank)',
    text: "It isn't blank. It's four minutes of him *trying*.",
    where: "on June's desk, next to the recorder",
    hint: "June's desk, on Tuesday morning. It says it is blank.",
    hiss: 1.5,
    tape: () => [
      rec,
      { who: 'june', say: 'Four minutes. Not one word. Starting... *now*.' },
      4.2,
      { fx: 'chair', v: 0.3 },
      1.4,
      { who: 'toby', say: 'How many is that?', how: { whisper: true } },
      0.5,
      { who: 'june', say: 'Toby.' },
      0.3,
      { who: 'toby', say: 'Sorry.', how: { whisper: true } },
      3.6,
      { song: 'frog', by: 'hum', len: 4.4, v: 0.5, t: 3.9, note: 'humming' },
      { who: 'june', say: "You're humming." },
      0.35,
      { who: 'toby', say: "That's not a *word*." },
      3.2,
      { who: 'toby', body: 'laugh', v: 0.7, t: 2.2, note: 'not laughing' },
      1.6,
      { who: 'toby', say: "June? I think I'm really good at this.", how: { whisper: true } },
      0.8,
      { who: 'june', say: "That's forty seconds." },
      0.4,
      { who: 'toby', say: 'Is that a lot?' },
      0.9,
      { who: 'june', say: 'For you?' },
      1,
      { who: 'june', say: '...Yeah.' },
      1.2,
      cut,
    ],
  },
  {
    id: 'tape-dad',
    ep: 2,
    name: 'Dad, not talking',
    text: "June wants this on the air. It's a ratchet. Then, right at the end, it isn't.",
    where: 'at the station, beside the turntables',
    hint: 'The radio station, at night. Vic has been asked to play it.',
    hiss: 1.2,
    tape: () => [
      rec,
      0.8,
      { f: ratchet, t: 0.8, note: 'a ratchet' },
      { f: ratchet, t: 1.4 },
      { f: ratchet, t: 0.7 },
      { f: ratchet, t: 0.7 },
      { fx: 'clank', v: 0.35, t: 2.2 },
      { who: 'ray', body: 'sigh', v: 0.8, t: 2.4 },
      { f: ratchet, t: 0.8 },
      { f: ratchet, t: 0.8 },
      { f: ratchet, t: 1.9 },
      { song: 'linnea', by: 'whistle', form: 'C', len: 5.6, v: 0.45, t: 5.8, note: 'whistling' },
      2.4,
      { who: 'ray', say: '...How long has that been on?' },
      0.7,
      { who: 'june', say: 'A while.' },
      1.6,
      { f: ratchet, t: 0.8, note: 'a ratchet' },
      { f: ratchet, t: 1.2 },
      cut,
    ],
  },
  {
    id: 'tape-dial',
    ep: 3,
    name: 'Dial by Dark. Vic talks over the start',
    text: "It's June telling a radio to hush. Then it's three minutes of June not singing.",
    where: 'at the station, on the edge of the long table',
    hint: 'The radio station, by day. Dez needs the table. See what is on it.',
    song: 'dial',
    at: 1.05,
    tape: () => [
      rec,
      { song: 'dial', medium: 'am', v: 0.7, len: 52 },
      0.5,
      { who: 'vic', say: "Ten past four, it's raining, and this one is for a boy in a paper hat.", how: { e: 'happy' }, v: 0.9 },
      0.1,
      { who: 'june', say: 'Stop *talking*.' },
      { who: 'vic', say: "He knows who he is. She doesn't.", v: 0.9 },
      { who: 'june', say: '*Vic*.' },
      30,
      { who: 'ray', say: 'June? Phone.', v: 0.4 },
      0.8,
      { who: 'june', say: "I'm *recording!*", v: 1.1 },
      1.4,
      { who: 'ray', say: "...It's Vic.", v: 0.4 },
      1.2,
      cut,
    ],
  },
  {
    id: 'tape-smelt',
    ep: 3,
    name: "Smelt Run, Wally's speakers, Row F",
    text: "That's the Fourth of July. She told me she was at the *library*.",
    where: 'at the drive-in, on the counter of the snack bar',
    hint: "The drive-in. June was there all summer. She just didn't say so.",
    song: 'smelt',
    at: 0.95,
    tape: () => [
      rec,
      { loop: 'crickets', v: 0.7, len: 44 },
      { song: 'smelt', medium: 'drivein', v: 0.6, len: 40 },
      7,
      { fx: 'bottle', v: 0.4 },
      1.6,
      { who: 'toby', say: "Dad thinks we're at the library.", how: { whisper: true } },
      0.4,
      { who: 'june', say: "We're getting out a *book* on the way home.", how: { whisper: true } },
      5,
      { who: 'wally', say: "One hot dog. One hot dog that's had an accident.", v: 0.6 },
      0.3,
      { who: 'toby', say: "I'll have the *accident*." },
      9,
      { who: 'toby', say: "There's a moth on the microphone." },
      0.6,
      { who: 'june', say: 'I know. Leave it.', how: { whisper: true } },
      5,
      cut,
    ],
  },
  {
    id: 'tape-organ',
    ep: 4,
    name: 'Vista organ. She hits a wrong note at 1:04 and looks at me',
    text: 'Mrs. Nyholm says there was no wrong note. There is a *tape*.',
    where: 'on the organ bench at the Vista',
    hint: 'The Vista. Sit where Mrs. Nyholm sits.',
    song: 'hats',
    at: -43.2,
    tape: () => [
      rec,
      { song: 'hats', medium: 'hall', v: 0.7, into: 44, len: 33 },
      { loop: 'murmur', v: 0.4, len: 20 },
      19.9,
      { f: slip, t: 1.2, note: '1:04' },
      0.4,
      { who: 'june', body: 'laugh', v: 0.5, t: 1.6 },
      { who: 'dez', say: "She's looking at you.", how: { whisper: true } },
      0.3,
      { who: 'june', say: 'She *knows*.', how: { whisper: true } },
      3,
      cut,
    ],
  },
  {
    id: 'tape-dam',
    ep: 5,
    name: "Dam, humming. It's a B. (Dez says B flat)",
    text: "Sixty cycles. It's between the two. We were both wrong by the same amount.",
    where: "at the Whitlocks', on top of the loudspeaker",
    hint: "The Whitlocks'. Dez keeps it with his mother's records.",
    tape: () => [
      rec,
      { f: sixty(29), note: 'the dam' },
      { loop: 'turbine', v: 0.4, len: 29 },
      3.4,
      { who: 'june', say: "It's a B." },
      0.4,
      { who: 'dez', say: "It's B *flat*." },
      0.3,
      { who: 'june', say: "I've got ears, Dez." },
      0.3,
      { who: 'dez', say: "I've got a frequency counter." },
      0.8,
      { fx: 'button', v: 0.4 },
      2.4,
      { who: 'dez', say: 'Sixty. *Exactly* sixty.' },
      0.5,
      { who: 'june', say: "So who's right?" },
      1.2,
      { who: 'dez', say: "Nobody. It's in the crack between the two keys." },
      1.4,
      { who: 'june', say: '...I like it in there.' },
      2.6,
      cut,
    ],
  },
  {
    id: 'tape-moose',
    ep: 6,
    name: 'Moose, dreaming',
    text: 'I played this at ten past four once. Nobody called. Nobody changed the station, either.',
    where: 'on the stage, on top of the loudspeaker',
    hint: 'Vic is on the stage on Friday. She keeps something by for a silence.',
    tape: () => [
      rec,
      { f: sleeps(12), note: 'a dog, asleep' },
      4.8,
      { fx: 'claws', v: 0.5, t: 0.5 },
      { fx: 'claws', v: 0.5, t: 0.6 },
      { fx: 'claws', v: 0.6, r: 1.1, t: 1.1 },
      { fx: 'whine', v: 0.25, r: 1.3, t: 1.2 },
      { fx: 'bark', v: 0.12, r: 1.5, t: 0.5 },
      { fx: 'bark', v: 0.1, r: 1.6, t: 0.9 },
      { who: 'toby', say: 'Is it a rabbit?', how: { whisper: true } },
      0.4,
      { who: 'june', say: "It's always a rabbit.", how: { whisper: true } },
      0.6,
      { fx: 'claws', v: 0.7, r: 1.2, t: 0.3 },
      { fx: 'claws', v: 0.7, r: 1.2, t: 0.8 },
      { f: thumps(4), t: 1.6 },
      { who: 'toby', say: 'He *caught* it.', how: { whisper: true } },
      0.7,
      { who: 'june', say: 'No. They made up.', how: { whisper: true } },
      1.4,
      { fx: 'bark', v: 0.8, t: 0.5, note: 'a dog, awake' },
      { fx: 'tag', v: 0.5, t: 0.4 },
      { who: 'toby', body: 'laugh', v: 0.9, t: 0.3 },
      { who: 'june', body: 'laugh', v: 0.8, t: 1.8 },
      cut,
    ],
  },
  {
    id: 'tape-drive',
    ep: 7,
    name: 'For the drive',
    text: "It's Mom's writing. There's a hole in the middle. I counted a hundred and forty-three.",
    where: "in the inside pocket of Mom's coat",
    hint: "Mom's coat. They have all counted the gum. Nobody has tried the other pocket.",
    mom: true,
    tape: () => [
      rec,
      { song: 'pie', v: 0.75, len: 6.5, t: 6.5, note: 'songs, one after the other' },
      cut,
      { song: 'smelt', v: 0.75, len: 6, t: 6 },
      cut,
      { song: 'loyly', v: 0.75, len: 6.5, t: 6.5 },
      cut,
      { t: 9, f: () => 0, note: 'nothing: two minutes and twenty-three seconds of it' },
      { t: 3.4, f: () => 0, note: 'it is exactly as long as a certain record' },
      rec,
      { song: 'harbor', v: 0.75, len: 9, t: 9, note: 'and on it goes' },
      cut,
    ],
  },
  {
    id: 'tape-rain',
    ep: 7,
    name: 'Rain on the truck, Oct. 84',
    text: 'They were all down on the rocks with flashlights. I only ever listened to the beginning.',
    where: "under June's bed, as far back as an arm goes",
    hint: "One of June's tapes is not with the others. She knows where it is.",
    hiss: 1.3,
    tape: () => [
      rec,
      { loop: 'rainroof', v: 0.85, len: 50, note: 'rain on the roof of a truck' },
      { who: 'june', up: 1.12, say: 'October twenty-sixth. Nine at night.' },
      1.4,
      { who: 'june', up: 1.12, say: "Dad said to stay in the truck. So I'm staying." },
      6,
      { fx: 'gust', v: 0.3 },
      { who: 'ray', say: '...not here. Try the *point*.', how: { shout: true }, v: 0.1, note: 'men, a long way off' },
      6.5,
      /* the thing she has never noticed. The last one is wrong, as it is every time until they are home */
      { f: () => five({ v: 0.045, up: 0, gap: 1.15, big: true, off: 1 }), t: 9, note: 'rain' },
      4,
      { who: 'june', up: 1.12, body: 'breathe', v: 0.6, t: 3.2 },
      { who: 'june', up: 1.12, say: "That's enough rain." },
      0.6,
      cut,
    ],
  },
  {
    id: 'tape-toby',
    ep: 8,
    name: 'Toby, talking. Both sides. NOT blank.',
    text: "Ninety minutes. I didn't ask him to stop. He didn't.",
    where: 'on top of the mailbox',
    hint: 'The last tape there is. She nearly mailed the wrong one.',
    tape: () => [
      rec,
      { who: 'toby', say: "...so the frog can't drive. That's the *problem*." },
      0.2,
      { who: 'june', say: 'Uh-huh.' },
      0.2,
      { who: 'toby', say: "But he's got a truck. So the moth reads the map." },
      0.3,
      { who: 'june', say: 'Can moths read?' },
      0.5,
      { who: 'toby', say: 'At *night*.' },
      0.6,
      { who: 'june', say: 'Uh-huh.' },
      0.2,
      { who: 'toby', say: "Then there's nine more parts, and in part four he meets a goalie." },
      0.3,
      { who: 'toby', say: "June? You're not saying to be quiet." },
      1.1,
      { who: 'june', say: 'No.' },
      0.9,
      { who: 'toby', say: 'Is it *broken?*' },
      0.7,
      { who: 'june', body: 'laugh', v: 0.6, t: 1.4 },
      { who: 'june', say: 'Turn it over. Side two.' },
      0.5,
      { who: 'toby', say: 'Okay. So. *Part five*.' },
      0.3,
      cut,
    ],
  },
];
define(...REELS.map((r): Find => {
  let whole: NonNullable<Find['rec']> | undefined;
  const plainOne = recording(r.tape, { hiss: r.hiss }),
    all = () => (whole ??= r.song ? sung(plainOne, r.song, r.at ?? 0, plainOne.len) : plainOne);
  return {
    id: r.id,
    kind: 'tape',
    ep: r.ep,
    name: r.name,
    text: r.text,
    where: r.where,
    hint: r.hint,
    /* worked out when somebody asks for it, not while the game is loading */
    rec: {
      get len() {
        return all().len;
      },
      get words() {
        return all().words;
      },
      play: () => all().play?.() ?? null,
    },
    model: (b) => cassette(b, r.id, r.name, r.mom),
    art: (g, w, h) => {
      g.save();
      g.scale(w / W, h / H);
      front(g, r.id, r.name, r.mom);
      g.restore();
    },
    ratio: W / H,
    grip: { rx: 0.12, ry: -0.35 },
    hear: () => A.sfx('case', { v: 0.6 }),
  };
}));
/** a cassette for a table of one's own, with somebody's writing on it */
export const cassetteModel = cassette;

// ---------------------------------------------------------------- where she left them
/** flat on whatever is there, and the writing is the right way up for somebody who looks that way (0 = towards +z) */
const flat = (looks: number, turn = 0.2) => ({ rest: true, tilt: -Math.PI / 2, yaw: looks + Math.PI + turn });
/** a step to the side of a mark, and how high to look down from */
const by = (mark: string, dx: number, up: number, dz: number) =>
  if_(mark, (s) => [s.w.marks[mark][0] + dx, s.w.marks[mark][1] + up, s.w.marks[mark][2] + dz]);
lies('tape-home', by('shelf', -0.075, 1.98, 0.85), { rest: true, yaw: Math.PI, tilt: 0.12, r: 1.9 }, 'nobody-move-it');
lies(
  'tape-pie',
  if_('heron.seat13', () => [-36.66, 1.3, -21.32]),
  flat(0, 0.35),
  'three-dollars',
);
lies('tape-quiet', by('desk', 0.46, 1.2, -0.38), flat(Math.PI / 2, -0.25), 'toast');
lies(
  'tape-dad',
  if_('log', () => [1.775, 1.1, 1.752]),
  flat(Math.PI / 2, 0.06),
  'midnight-to-six',
);
lies(
  'tape-dial',
  if_('log', () => [5.11, 1.1, 3.025]),
  flat(0, -0.12),
  'one-coat-hanger',
);
lies('tape-smelt', by('bar.counter', -0.45, 1.5, -0.95), flat(-Math.PI / 2, 0.3), 'row-f');
lies('tape-organ', by('vista.organ', 0.12, 0.6, -0.08), flat(0.6, 0.3), 'same-projector');
lies(
  'tape-dam',
  if_('hifi', () => [-1.22, 1, 3.26]),
  flat(0.3, 0.2),
  'forty-lanterns',
);
lies(
  'tape-moose',
  if_('stage.mic', (s) => [s.w.marks['stage.mic'][0] - 0.5, 2.3, s.w.marks['stage.mic'][2] - 2.58]),
  flat(Math.PI, 0.2),
  'live-for-once',
);
/* one corner of it looks out between the buttons */
lies('tape-drive', by('pegs', -0.523, 1.13, 0.175), { yaw: 0.95, tilt: 0, r: 1.3, label: 'Try the inside pocket' }, 'normal-amount-of-nice');
lies('tape-rain', by('junebed', -0.42, 0.12, -0.55), { ...flat(-Math.PI / 2, 0.5), r: 1.4, label: 'Reach under the bed' }, [
  'hour-nobody-counts',
  'by-the-door',
]);
lies(
  'tape-toby',
  if_('postbox', () => [26.33, 1.9, -17.2]),
  { ...flat(0, 0.25), rest: 1.4 },
  'lantern-night-again',
);

// THE RUIZ FAMILY of the Vista: INES, 38, on the sidewalk with a pole and a box of letters; MARISOL, 16, behind the glass of the ticket window with
// her algebra; TOMÁS, 70, up in the booth since 1952. They will not say that the projector runs by itself some nights. Not until Saturday.
import { plain, shirt, stripes } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { neighbours, type Ctx } from './who';
import { goesUp, oneLine, overheard, remembers, said, type Lines } from './telling';
import { can, give, hookPole, instead, looks, openBook } from './carried';
export const INES: Lines = {
  mon: ['Seven people last night. One was asleep. I let him sleep.', "~I'm short an E."],
  wed: ['~Up there. Where the stars go.'],
  fri: {
    wren: [
      [
        ['ines', 'You like pictures?'],
        ['me', "I've seen the one with the horse. Nine times."],
        ['ines', '...Which one with the horse?'],
      ],
      '~The horse. I will think of it.',
    ],
    any: ["I closed. Nobody came by to see that I'd closed.", '~Closed.'],
  },
  sat: ['The projector ran by itself Thursday. I said thank you. What else do you say?', "~You're welcome, I suppose."],
  week: ['!Standing room!', "I've never gotten to say that before. ...Standing *room!*", '~Standing room.'],
};
export const MARISOL: Lines = {
  mon: ['If a train leaves Detroit at nine, how come it never gets here?', '~Carry the one. Carry it *where?*'],
  wed: ['Tape one to the popcorn machine. People read that while they wait.', '~By the butter.'],
  fri: {
    wren: [
      [
        ['me', 'How much is the popcorn?'],
        ['marisol', 'Free, tonight. ...Is that real money?'],
        ['me', 'It was this morning.'],
      ],
      '~Take two. Put that away.',
    ],
    any: ["I'm off the clock. I'm still handing out popcorn. I don't even *like* popcorn.", '~Take some. Please.'],
  },
  sat: ["I passed algebra and you came back. My mother's crying about both.", '~Mostly you.'],
  week: ['Sold out. I did all the change in my head. Turns out that is algebra.', '~X was popcorn.'],
};
export const TOMAS: Lines = {
  fri: {
    wren: [
      [
        ['tomas', "That's my old machine up there. It came from the other town."],
        ['me', 'Does it still jump when somebody shuts the door?'],
        ['tomas', '...Every time. Who told you that?'],
      ],
      '~Every time.',
    ],
    any: [
      [
        ['me', 'How does the movie end?'],
        ['tomas', "There's no last reel. Everybody tells me how it ends. I let them."],
      ],
      "He's a hair out of focus. I'm not saying anything.",
      '~A hair.',
    ],
  },
  sat: ["Thirty-four years I've sat with that machine. It never once asked to go first.", '~It was very polite about it.'],
  week: ["I threaded it. Then I came down here. I've never seen one from the front.", "~So that's what they look like."],
};
/** what the Vista had made for eight ushers in 1953. One still fits */
const usher =
  (sleeve = false): Painter =>
  (g, w, h, r) => {
    plain('#6e2430', 0.16)(g, w, h, r);
    g.fillStyle = '#d2a552';
    if (sleeve) return g.fillRect(0, h * 0.86, w, h * 0.025);
    for (const x of [0.03, 0.97])
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(w * x, h * (0.14 + i * 0.16), 7, 0, 7);
        g.fill();
      }
    g.fillRect(w * 0.12, h * 0.26, w * 0.09, h * 0.014);
    g.fillRect(w * 0.79, h * 0.26, w * 0.09, h * 0.014);
  };
/** the gray coat of somebody who works with oil and dust, with a rag in the pocket and a grease pencil, for the marks on the reels */
const coat: Painter = (g, w, h, r) => {
  plain('#8b8f8c', 0.16)(g, w, h, r);
  g.fillStyle = 'rgba(20,22,20,.28)';
  for (const x of [0.17, 0.7]) g.fillRect(w * x, h * 0.6, w * 0.13, 4);
  g.fillRect(w * 0.7, h * 0.24, w * 0.1, 3);
  g.fillStyle = '#c98b2c';
  g.fillRect(w * 0.73, h * 0.17, 6, h * 0.075);
  g.fillStyle = '#b04a34';
  g.beginPath();
  g.moveTo(w * 0.19, h * 0.6);
  g.lineTo(w * 0.29, h * 0.605);
  g.lineTo(w * 0.27, h * 0.69);
  g.lineTo(w * 0.215, h * 0.66);
  g.fill();
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(34,32,28,${0.04 + r() * 0.1})`;
    g.beginPath();
    g.ellipse(r() * w, h * (0.4 + r() * 0.6), 4 + r() * 20, 3 + r() * 10, r() * 3, 0, 7);
    g.fill();
  }
};
const family = { skin: '#b9815a', blush: '#a8604a', brow: '#1c1410', eye: '#33200f' };
neighbours(
  {
    id: 'ines',
    name: 'Ines Ruiz',
    job: 'Runs the Vista. Is short an E.',
    c: '#e0a8a0',
    p: 1.06,
    who: 'from the theater',
    light: 8,
    look: looks({
      name: 'Ines Ruiz',
      h: 1.62,
      age: 38,
      fem: 0.95,
      build: 1.04,
      ...family,
      nose: 1.05,
      lips: '#a8443f',
      hair: { s: 'bun', c: '#1c1410', c2: '#2e2218' },
      top: { p: shirt('#ece6d6', '#c9c0ac', true), fit: 0.3, collar: 'shirt', collarC: '#ece6d6' },
      tie: '#1c1410',
      jacket: { p: usher(), sp: usher(true), fit: 0.45, open: 0.26, collar: 'stand', collarC: '#6e2430', hem: 0.06, edge: '#d2a552' },
      pants: { p: plain('#23201f'), fit: 0.4 },
      shoes: { c: '#1a1614', t: 'shoe' },
      lod: 0.62,
      seed: 3808,
      /* all three have his nose */
      face: {
        jaw: 0.97,
        chin: 0.2,
        cheek: 0.45,
        bone: 0.5,
        ridge: 0.35,
        nose: 1.1,
        noseW: 1,
        noseL: 0.3,
        tip: -0.1,
        bridge: 0.75,
        bump: 0,
        eyeR: 1.06,
        tilt: 0.06,
        hood: 0.06,
        bag: 0.2,
        tired: 0.3,
        mouth: 1.1,
        upLip: 1.1,
        loLip: 1.15,
        browT: 1,
        browA: -0.05,
        browL: 1.1,
        lines: 0.15,
        liner: 0.5,
        mole: [0.13, -0.3],
      },
      rest: { bi: 0.05, bo: 0.2, up: [0.15, 0.1] },
      manner: { hands: 0.9, head: 1, side: 'both', habit: ['cuffs', 'heels'], stance: 'behind' },
    }),
    days: {
      mon: { at: 'marquee', or: [-7, -17.2], yaw: Math.PI, do: 'pole' },
      wed: { at: [-9.6, -17.8], yaw: 0.2, do: 'stand' },
      fri: { at: [46.8, -14.6], yaw: 0.9, do: 'eat' },
      sat: { at: [-10.4, -17.6], yaw: 0.3, do: 'stand' },
      week: { at: 'vista.door', or: [-7.8, -18.2], yaw: 0, do: 'wave' },
    },
    dress: ({ s, a, day }) => {
      if (day !== 'mon') return;
      if (can('pole')) instead(s, a, 'pole', hookPole('E'));
      else give(a, 'R', hookPole('E'), { up: 1.4, carry: 'lantern', far: 60 });
    },
    here: (c) => {
      if (c.day === 'fri') overheard(c, 'ines tomas', [['ines', 'Papá. Come and eat.'], ['tomas', "I'm watching him work."]], 5); // prettier-ignore
    },
    talk: (c: Ctx) => {
      const l = said(INES, c);
      return { ...l, talks: [...(l?.talks || []), ...goesUp(c, 'vista', [['ines', "Put him where the stars go. Nobody's using it."]])] };
    },
  },
  {
    id: 'marisol',
    name: 'Marisol',
    job: 'Sells the popcorn. Has algebra.',
    c: '#f0b0c8',
    p: 1.18,
    who: 'with the popcorn',
    light: 8,
    look: looks({
      name: 'Marisol',
      h: 1.6,
      age: 16,
      fem: 0.85,
      build: 0.94,
      ...family,
      nose: 0.96,
      lips: '#b04a48',
      hair: { s: 'big', c: '#241a14', c2: '#3a2a20' },
      top: { p: stripes('#2f7a78', '#e8dfc8', 6, 0.34), sp: stripes('#2f7a78', '#e8dfc8', 7, 0.34), fit: 1.7, collar: 'crew', collarC: '#2f7a78', hem: -0.1, flare: 0.015 }, // prettier-ignore
      pants: { p: plain('#1f1d24'), fit: 0.05 },
      shoes: { c: '#e8e0d0', sole: '#c8407a', t: 'sneaker' },
      lod: 0.62,
      seed: 1608,
      face: {
        jaw: 0.96,
        chin: 0.1,
        cheek: 0.7,
        bone: 0.15,
        ridge: 0.25,
        nose: 1.02,
        noseW: 0.98,
        noseL: 0.05,
        tip: 0.1,
        bridge: 0.6,
        bump: 0,
        eyeR: 1.1,
        tilt: 0.06,
        hood: 0,
        bag: 0,
        mouth: 1.06,
        upLip: 1.15,
        loLip: 1.25,
        browT: 1,
        browA: -0.03,
        browL: 1.08,
        liner: 0.8,
        shadow: '#5f9a96',
        ruddy: 0.35,
        mole: null,
      },
      rest: { bi: -0.05, up: [-0.04, 0.1], lid: 0.15 },
      manner: { hands: 0.5, head: 0.9, side: 'L', habit: ['strand', 'yawn'], stance: 'hip' },
    }),
    days: {
      mon: { at: 'vista.window', or: [-4.6, -18.3], yaw: 0, do: 'write' },
      wed: { at: 'vista.window', or: [-4.6, -18.3], yaw: 0, do: 'write' },
      fri: { at: [44.2, -15.2], yaw: 0.4, do: 'stand' },
      sat: { at: [-6.2, -17.4], yaw: 0.1, do: 'stand' },
      week: { at: 'vista.window', or: [-4.6, -18.3], yaw: 0, do: 'write' },
    },
    dress: ({ s, a, day }) => {
      if (day !== 'fri' && day !== 'sat') instead(s, a, 'pad', openBook('#8c3a3a', 0.13, 0.19));
    },
    talk: oneLine(MARISOL),
  },
  {
    id: 'tomas',
    name: 'Tomás Ruiz',
    job: 'Projectionist since 1952.',
    c: '#c8b090',
    p: 0.66,
    who: 'the projectionist',
    pace: 0.9,
    light: 'vista',
    look: looks({
      name: 'Tomás Ruiz',
      h: 1.63,
      age: 70,
      fem: 0,
      build: 0.98,
      belly: 0.025,
      ...family,
      brow: '#c9c2b4',
      browT: 1.4,
      nose: 1.24,
      jaw: 1.02,
      lips: '#8c4f40',
      hair: { s: 'crop', c: '#a8a49a', c2: '#8c887e' },
      stache: '#6a655c',
      top: { p: shirt('#d9d2c0', '#8a8478', false), fit: 0.4, collar: 'shirt', collarC: '#d9d2c0' },
      jacket: { p: coat, sp: plain('#8b8f8c', 0.16), fit: 0.85, open: 0.2, collar: 'flat', collarC: '#7a7e7b', hem: -0.3 },
      pants: { p: plain('#3a3632'), fit: 0.6 },
      shoes: { c: '#3a261a', t: 'shoe' },
      lod: 0.6,
      seed: 7008,
      face: {
        jaw: 1,
        chin: 0.3,
        cheek: 0.1,
        bone: 0.7,
        ridge: 0.8,
        nose: 1.2,
        noseW: 1.08,
        noseL: 0.6,
        tip: -0.5,
        bridge: 0.9,
        bump: 0.3,
        hood: 0.22,
        bag: 0.7,
        tired: 0.3,
        mouth: 1,
        upLip: 0.7,
        loLip: 0.9,
        ear: 1.25,
        earOut: 0.4,
        browT: 1.5,
        browA: 0.08,
        lines: 0.95,
        stubble: 0,
        ruddy: 0.15,
        mole: null,
      },
      rest: { bi: 0.3, bo: -0.05, up: 0.1, lid: 0.15 },
      manner: { hands: 0.5, head: 0.7, side: 'R', habit: ['watch', 'stretch'], stance: 'behind' },
    }),
    days: {
      fri: { at: [48.6, -13.9], yaw: 0.7, do: 'watch' },
      sat: { at: [-11.6, -17.1], yaw: 0.6, do: 'stand' },
      week: { at: [-3.0, -16.8], yaw: Math.PI, do: 'watch' },
    },
    talk: (c: Ctx) => said(TOMAS, c),
  },
);
remembers('tomas', 1972, ['tomas', 'I wrote that company four letters. I called them thieves.'], ['tomas', 'In two languages.', { after: 1 }]);

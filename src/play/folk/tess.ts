// TESS ABAD, 36, came from Manila for two years, nine years ago, and runs the X-ray machine at the clinic. She has a return ticket in a drawer. She
// will not say which drawer.
import { plain, stripes } from '../../actors/cast';
import { neighbours } from './who';
import { oneLine, remembers, type Lines } from './telling';
import { looks } from './carried';
export const TESS: Lines = {
  mon: ["I came for two years. That was nine years ago. It's the pie.", "~It's the pie."],
  wed: ["Hold still, I tell people. They're very good at it here.", '~Very good at it.'],
  fri: {
    wren: [
      [
        ['tess', "You're new."],
        ['me', "I'm not, actually."],
        ['tess', "That's what I say. Nobody believes me either."],
      ],
      '~Nine years.',
    ],
    any: ['My first one, I thought it was for me. I waved.', '~I waved at everybody.'],
  },
  sat: ['Nothing broken. I looked twice. Once for your father.', '~Nothing broken.'],
  week: ["My mother asked what's new. I said, how long have you got?", '~She had an hour.'],
};
neighbours({
  id: 'tess',
  name: 'Tess Abad',
  job: 'Runs the X-ray machine. Came for two years.',
  c: '#a8c8c0',
  p: 1.12,
  who: 'from the clinic',
  light: 'clinic',
  look: looks({
    name: 'Tess Abad',
    h: 1.55,
    age: 36,
    fem: 0.9,
    build: 0.92,
    skin: '#c08d62',
    blush: '#b06c52',
    eye: '#2e1e12',
    brow: '#1c1512',
    nose: 0.92,
    jaw: 0.96,
    lips: '#b04e4a',
    hair: { s: 'bob', c: '#1a1412', c2: '#2e2420' },
    top: { p: plain('#eef0ee', 0.1), fit: 0.4, collar: 'shirt', collarC: '#eef0ee', hem: -0.14 },
    jacket: { p: stripes('#b8402f', '#9c3326', 9, 0.16), sp: plain('#dfe6e4'), fit: 1.2, open: 0.3, collar: 'stand', collarC: '#b8402f', hem: 0.04 },
    pants: { p: plain('#dfe6e4', 0.12), fit: 0.45 },
    shoes: { c: '#e8e4da', sole: '#c4beb0', t: 'sneaker' },
    lod: 0.62,
    seed: 3616,
    /* she has been warm once, and remembers it */
    face: {
      jaw: 0.95,
      chin: -0.05,
      cheek: 0.65,
      bone: 0.3,
      ridge: 0.2,
      nose: 0.86,
      noseW: 1.12,
      noseL: -0.2,
      tip: 0.2,
      bridge: 0,
      bump: 0,
      eyeR: 1.04,
      tilt: 0.07,
      hood: 0.05,
      bag: 0.3,
      tired: 0.4,
      mouth: 1.06,
      upLip: 1.15,
      loLip: 1.15,
      browT: 0.9,
      browL: 1.02,
      lines: 0.08,
      ruddy: 0.1,
      mole: [-0.14, -0.22],
    },
    rest: { bi: 0.05, bo: 0.1, up: 0.2, low: 0.15 },
    manner: { hands: 0.6, head: 0.9, side: 'R', habit: ['shiver', 'heels'], stance: 'folded' },
  }),
  days: {
    mon: { at: 'heron.seat1', or: [-27.2, -17.6], yaw: 0, do: 'drink' },
    wed: { at: 'heron.seat3', or: [-27.2, -17.6], yaw: 0, do: 'drink' },
    fri: { at: [-26.4, -15.0], yaw: 0.9, do: 'eat' },
    sat: { at: 'drugs.door', or: [-50.8, -17.8], yaw: 0.3, do: 'stand' },
    week: { at: [-26.4, -15.0], yaw: 0.9, do: 'eat' },
  },
  talk: oneLine(TESS),
});
remembers('tess', 1978, ['tess', 'He ran for my machine.', { after: 0.7 }], ['tess', 'I still owe him two dollars and seventy cents.']);

// WALLY PELTO, 61, owns the drive-in. TINA, 31, his daughter, opened Second Reel in June, and since then they talk through other people.
// Each has half of twelve minutes that he filmed in Old Marrow in 1951. What he will not say: that nobody has asked him to open again in the spring.
// What she will not say: that she has the only bulb that fits his projector.
//
// fav('pelto')    1  Monday: somebody asked why there is a movie holding the door
//                 2  Wednesday: Tina has given June her half
//                 3  the two halves are one film again (Thursday, in the booth of the Vista: `splice`), or both of them have seen it on the wall
// pelto.can       June has Tina's half
// pelto.half      Ray took Wally's half along when he pulled him out of the ditch (`ditch`)
// wally.mon       June and Toby have found him behind his wagon
// pelto.wren      Wren has seen her father wave
// pelto.said      Saturday, what Toby told Tina: 'customer' (her speaker hums) | 'dad' (he has been standing there since nine)
// poster.reel     she has said where he goes
// saw.wally       he has told the Chief about his light
// On Lantern Night the film is shown whenever `pelto.can` is set. Without it there is one slide on the wall, and he stands beside it alone.
// A frame that was left over is a find: `pelto-frame`.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { denim, plaid, plain, stripes } from '../../actors/cast';
import { glow, mat } from '../../gfx/materials';
import { A } from '../../core/audio';
import { canvas, PI, V } from '../../core/util';
import { E } from '../../core/engine';
import { thing } from '../../story/kit';
import { F, fit } from '../../kit/signs';
import { advance, fav, flag, setFlag } from '../state';
import { define } from '../finds';
import { seat } from '../folk';
import { LIGHTS, neighbours, type Ctx } from './who';
import type { Line, Talk } from '../talk';
import { asker, gain, hang, headOf, hold, once, remembers, saw, scene, task, walkingOff, wear } from './kit-a';
import { cord } from './cloth-a';
import * as T from './things-a';

// ---------- the film, on Lantern Night
type Reel51 = {
  film(g: CanvasRenderingContext2D, id: string, t: number, o?: any): void;
  slide(text: string, sub?: string, o?: any): HTMLCanvasElement;
};
/** the pictures themselves are drawn by the picture houses */
const CINEMA = Object.values(import.meta.glob<Reel51>('../../levels/cinema/film.ts', { eager: true }))[0] as Reel51 | undefined;
/** seconds into the film: he sees the camera and begins to lift his hand; his girl runs into the picture; it is over */
export const WAVE = 15.4,
  GIRL = 18.9,
  END = 34;
export interface Movie {
  /** where the film is. Set it to go somewhere else in it */
  t: number;
  /** 1: it runs. -3: it is being run back */
  way: number;
  /** the middle of the picture, on the wall */
  at: THREE.Vector3;
  mesh: THREE.Mesh;
}
/** Old Marrow, 1951, on the wall of the town hall: the whole film if June has brought Tina's half, otherwise one slide. Asking twice gives the same one */
export function movie(s: Dir): Movie {
  const w = s.w,
    had = w.obj.homeMovie as Movie | undefined;
  if (had) return had;
  const [c, g] = canvas(512, 384),
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  let mesh = w.obj.film?.mesh as THREE.Mesh | undefined;
  if (mesh) {
    /* the sheets, the cart and the light are the festival's: only the picture is ours */
    w.obj.film.run = false;
    const m = (mesh.material as THREE.MeshBasicMaterial).clone();
    m.map = tex;
    mesh.material = m;
    mesh.scale.x = 0.9;
  } else {
    thing(w, [50.6, 0, -20.9], (b) => {
      b.use(mat('fabric', { rough: 0.95 }), '#e8e4d8');
      b.box(0, 1.5, 0, 5, 3.5, 0.02);
    });
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.05), glow('#ffe8c4', 1.05, { map: tex }));
    mesh.position.set(50.6, 3.28, -20.86);
    w.scene.add(mesh);
  }
  w.disposables.push(tex);
  const M: Movie = { t: 0, way: 1, at: mesh.position.clone(), mesh },
    still = () => {
      const p = CINEMA?.slide('Closed for\nthe season', "Pelto's Drive-In");
      if (p) return g.drawImage(p, 0, 0, 512, 384);
      g.fillStyle = '#1f4a50';
      g.fillRect(0, 0, 512, 384);
      g.fillStyle = '#f6ecd0';
      fit(g, 'Closed for the season', 256, 172, 420, 60, F.cap);
      fit(g, "Pelto's Drive-In", 256, 270, 380, 30, F.ov, 700);
    };
  let wait = 0,
    was = '';
  w.ups.push((dt) => {
    const run = flag('pelto.can') && CINEMA;
    M.t += dt * M.way;
    if (M.t < 0) ((M.t = 0), (M.way = 1));
    if (M.t > END) M.t = 0;
    /* eighteen pictures a second, as it was; nobody draws it for somebody at the other end of the street */
    if ((wait -= dt) > 0 || (was && E.cam.position.distanceTo(M.at) > 60)) return;
    wait = 1 / 18;
    if (run) CINEMA.film(g, 'home', M.t);
    else if (was !== 'still') still();
    else return;
    was = run ? 'film' : 'still';
    tex.needsUpdate = true;
  });
  return (w.obj.homeMovie = M);
}

define({
  id: 'pelto-frame',
  kind: 'note',
  ep: 5,
  name: 'One frame, left over',
  text: 'Two people cut it in the middle of a man waving. There was one of him to spare.',
  hint: 'Half a film holds a door open. The other half is parked.',
  ratio: 1.34,
  art: (g, w, h) => {
    /* sixteen millimeters wide, with a bit of the frame before and of the one after */
    g.fillStyle = '#1d130c';
    g.fillRect(0, 0, w, h);
    const [c, q] = canvas(512, 384);
    if (CINEMA) CINEMA.film(q, 'home', 16.5);
    else {
      q.fillStyle = '#c8ac7a';
      q.fillRect(0, 0, 512, 384);
      q.fillStyle = '#4a3420';
      q.fillRect(150, 40, 212, 344);
      q.fillStyle = '#d9c08c';
      q.beginPath();
      q.arc(256, 150, 30, 0, 7);
      q.fill();
      q.fillStyle = '#2a1f18';
      q.fillRect(214, 180, 84, 204);
      q.save();
      q.translate(292, 200);
      q.rotate(-2.3);
      q.fillRect(-12, 0, 24, 96);
      q.restore();
    }
    for (const [y, a] of [
      [-0.86, 0.45],
      [0.07, 1],
      [1, 0.45],
    ]) {
      g.globalAlpha = a;
      g.drawImage(c, w * 0.14, h * y, w * 0.72, h * 0.86);
    }
    g.globalAlpha = 1;
    g.fillStyle = '#efe6d2';
    for (const x of [0.045, 0.875])
      for (const y of [-0.05, 0.42, 0.89]) {
        g.beginPath();
        g.roundRect(w * x, h * y, w * 0.08, h * 0.16, w * 0.014);
        g.fill();
      }
  },
});

// ---------- Monday
interface Shop {
  prop?(on: boolean): void;
  can?: THREE.Object3D;
  poster?: THREE.Object3D;
  ladder?(on: boolean): void;
  chair?(on: boolean): void;
}
/** what Second Reel has for its story, if one can walk into it */
const shop = (s: Dir) => (s.w.obj.reel?.obj || {}) as Shop;
/** half a film, flat on the floor against the door. In a street without open shops it lies on the sidewalk */
function propped(s: Dir, on: boolean) {
  const S = shop(s);
  if (S.prop) S.prop(on);
  else if (on) s.w.obj.reelCan ??= thing(s.w, [1.9, 0.14, -4.5], (b) => T.filmCan(b, 2), 2.7);
  else {
    (s.w.obj.reelCan as THREE.Object3D | undefined)?.removeFromParent();
    s.w.obj.reelCan = undefined;
  }
}
const canAt = (s: Dir) => {
  const o = shop(s).can || (s.w.obj.reelCan as THREE.Object3D | undefined);
  return o?.getWorldPosition(V());
};
const door = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const kid = t.or('toby'),
        p = canAt(c.s);
      if (p) t.see(p, PI + 0.5, { d: 0.75, h: 0.62, fov: 40, on: 2 });
      await t.say(
        [kid, 'Why is there a movie holding the door?'],
        ['tina', "It's half a movie. It's got a job. That's more than most of them.", { to: kid }],
        ['me', 'What is it?'],
        ['tina', "My dad's. 'Old Marrow.' Twelve minutes of people waving."],
        ['me', "Where's the other half?"],
        ['tina', 'Across the street. Pretending to be parked.', { after: 0.5 }],
        ['tina', 'We each took one. It seemed fair at the time.', { after: 0.4 }],
      );
      advance('pelto', 1);
    },
    ['toby'],
  );
const parked = (c: Ctx) =>
  once(
    c,
    'wally.mon',
    async (t) => {
      const kid = t.or('toby');
      await t.say(['wally', "I'm not looking in her window. I'm parked."]);
      if (fav('pelto'))
        await t.say(
          [kid, "Your movie's holding her door."],
          ['wally', 'Flat, or on its edge?', { to: kid }],
          [kid, 'Flat.'],
          ['wally', '...Good. You keep them flat. She remembered.', { after: 0.7 }],
          ['me', 'You could go in.'],
          ['wally', "I'm parked."],
        );
      else
        await t.say(
          [kid, 'Since when?'],
          ['wally', 'June.', { to: kid }],
          ['me', 'What?'],
          ['wally', 'The month. Is she busy in there? The posters are in the way.'],
          ['me', "There's one customer."],
          ['wally', "One. Good. That's one up on me."],
        );
    },
    ['toby'],
  );

// ---------- Wednesday
const half = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c;
      setFlag('poster.reel');
      await t.say(['tina', 'On top of the TV. They all stand there and stare at it anyhow.']);
      await hang(s, 'reel', t);
      await t.say(['me', 'Thank you.'], ['tina', 'Wait.', { after: 0.2 }]);
      propped(s, false);
      A.sfx('door', { v: 0.3 });
      await s.wait(0.5);
      hold(a, 'R', (b) => T.filmCan(b, 2), { rx: 0.5, y: -0.05, z: 0.1 });
      await t.say(
        ['tina', "I don't know what you bring people. I've got this.", { g: 'offer' }],
        [t.or('dez'), "That's holding your door."],
        ['tina', "A brick can do that. It's half. He's got the other half."],
        ['me', 'Your dad?'],
      );
      a.drop('R');
      hold(E.player.a!, 'R', (b) => T.filmCan(b, 2), { rx: 0.5, y: -0.05, z: 0.1 });
      setFlag('pelto.can');
      advance('pelto', 2);
      await t.say(['tina', "Ask him. I'm not.", { after: 0.5 }]);
      E.player.a!.drop('R');
      walkingOff(s, a, 4.6, ['dez', "Half a film. That's like half a plug."], ['me', "It's a very heavy half a plug."]);
    },
    ['dez'],
  );
/** Wednesday night, for `shoreline-road`: what they say while the wagon is still in the ditch */
export const DITCH: Line[] = [
  ['wally', "I'm all right. I'm parked."],
  ['ray', "You're in the ditch, Wally."],
  ['wally', "There was a street lamp. It wasn't there Monday.", { after: 0.5 }],
];
/** and once it is out: the key, and his half of the film if June has hers. Plays the lines where everybody stands; the camera is the scene's */
export async function ditch(s: Dir) {
  const say = async (...l: Line[]) => {
    for (const [id, text, how] of l) await s.say(id, text, how);
  };
  await say(
    ['wally', "Here. The key to my drive-in. If he's hiding anywhere, he's in the booth.", { g: 'offer' }],
    ['wally', 'Mine always was.', { after: 0.9 }],
  );
  if (!flag('pelto.can') || flag('pelto.half')) return;
  await say(
    ['ray', 'What have you got on the back seat? My girl came home with one of those.'],
    ['wally', 'Did she.', { after: 1 }],
    ['wally', 'Take it along, then. They ought to be in the same house.'],
  );
  setFlag('pelto.half');
}
/** Thursday, for `same-projector`: does June have both halves with her? */
export const bothHalves = () => !!(flag('pelto.can') && flag('pelto.half')) && fav('pelto') < 3;
/** they are joined in the booth of the Vista, and one frame is left over. False when there is nothing to join. The camera is the scene's */
export async function splice(s: Dir) {
  if (!bothHalves()) return false;
  for (const [id, text, how] of [
    ['ines', 'Who cut this?'],
    [E.player.a!.id, 'Two people.'],
    ['ines', "In the middle of a man waving. His arm's in one can and his hand's in the other.", { after: 0.6 }],
    ['ines', "There's always one left over. You keep him."],
  ] as Line[])
    await s.say(id, text, how);
  advance('pelto', 3);
  await gain(s, 'pelto-frame');
  return true;
}

// ---------- Lantern Night
const wall = (c: Ctx): Talk =>
  scene(c, async (t) => {
    const { s } = c,
      M = movie(s),
      me = E.player.a!,
      /* from here not one of the festival's lanterns hangs in front of the picture */
      look = (on: number, d = 3.94) => t.see(M.at, -0.418, { d, h: 0.132 * d, fov: 50, on, push: 0.1, dof: 0 }),
      all = ['me', 'wally', 'tina', 'june'].map((i) => t.here(i)).filter((x) => x),
      /* changes only while the camera is somewhere else */
      turn = (to: THREE.Vector3, at = me.pos.clone()) => {
        me.put(at.x, me.pos.y, at.z, Math.atan2(to.x - at.x, to.z - at.z));
        for (const o of all) o!.lookAt(to === M.at ? to : null);
      };
    if (!flag('pelto.half') && fav('pelto') < 3) await t.say(['wally', 'I found the rest of it on my back seat. I must have been carrying it.']);
    await t.say(['wally', "Ask her if that's in focus."], ['tina', 'Tell him it never was.', { to: 'me' }]);
    M.t = WAVE - 1.2;
    M.way = 1;
    look(1);
    turn(M.at);
    await s.wait(2.6);
    await t.say(['me', "Who's he waving at?", { after: 0.2 }]);
    /* she comes into the picture as he says so */
    M.t = Math.min(M.t, GIRL - 1.5);
    look(1, 3.3);
    await t.say(['wally', 'His girl. Watch. Here she comes.', { after: 1.9 }]);
    turn(c.a.pos);
    await t.hold('wally', 1.7, { push: 0.1 });
    await t.say(
      ['wally', "...You've got the same coat.", { to: 'me' }],
      ['me', "It's a very good coat.", { after: 0.5 }],
      ['wally', 'They made good coats.', { to: 'me', after: 0.9 }],
    );
    await t.say(['tina', 'Run it back.', { to: t.or('wally'), after: 0.5 }], ['tina', 'Go on, Dad. Run it back.', { to: t.or('wally'), after: 0.3 }]);
    M.way = -3;
    A.sfx('whoosh', { v: 0.12 });
    /* she has gone as near as one can: between the chairs and the wall */
    turn(M.at, V(M.at.x - 0.55, 0, M.at.z + 4.35));
    await t.hold('me', 2.2, { e: 'neutral', d: 1.2 });
    M.t = WAVE - 0.5;
    M.way = 1;
    /* once more, from behind all of them. He waves, and somebody waves back */
    s.bg(s.shot({ from: V(M.at.x, 2.3, M.at.z + 11.2), to: V(M.at.x, 2.26, M.at.z + 10.6), look: V(M.at.x, 2.45, M.at.z), fov: 33, dur: 9, dof: 0 }));
    await s.wait(2.4);
    me.do('wave');
    await s.wait(3.2);
    for (const o of all) o!.lookAt(null);
    setFlag('pelto.wren');
    advance('pelto', 3);
  });

// ---------- Saturday: he holds her ladder
const hums = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s } = c,
        S = shop(s),
        W = (t.here('wally') || c.a) as Actor,
        me = E.player.a!,
        out = W.yaw + PI / 2,
        /* `x` metres on along the front from him, `z` out into the street */
        at = (x: number, z: number, y = 0) =>
          V(W.pos.x + Math.sin(W.yaw) * x + Math.sin(out) * z, W.pos.y + y, W.pos.z + Math.cos(W.yaw) * x + Math.cos(out) * z),
        put = (o: Actor | undefined, p: THREE.Vector3) => o?.put(p.x, p.y, p.z, Math.atan2(W.pos.x - p.x, W.pos.z - p.z)),
        /* her face, from under the ladder on the side to which she looks down */
        up = (on: number) => t.here('tina') && t.see(t.here('tina')!.headPos(), out + 1.2, { d: 1.5, h: -0.55, fov: 30, on, push: 0.05 });
      /* on his free side: a ladder with somebody on it stands between nobody and nobody */
      put(me, at(-0.15, 1.3));
      put(t.here('june'), at(-0.85, 1.5));
      t.see(at(0.25, 0, 1.8), out + 0.4, { d: 3.4, h: -0.4, fov: 44, on: 3, push: 0.05, dof: 0 });
      await t.say(['wally', 'Tell her the left speaker in there hums.'], ['me', "She's right there."], ['wally', 'Say a customer said.']);
      await t.hold('me', 0, { on: 1 });
      await t.say(['me', 'Am I a customer?', { after: 0.4 }]);
      const k = await t.ask(['A customer says your speaker hums.', "Your dad's been standing there since nine."], 'Tell Tina');
      setFlag('pelto.said', k ? 'dad' : 'customer');
      if (!k) {
        up(1);
        await t.say(['tina', 'Tell the customer I know it hums. He wired it.', { after: 0.5 }]);
        await t.hold('wally', 0, { on: 1 });
        await t.say(['wally', 'I could look at it.']);
        await t.hold('me', 0, { on: 1 });
        await t.say(['me', 'He could look at it.']);
        up(1);
        await t.say(['tina', 'I *heard* him.', { after: 0.7 }]);
        return;
      }
      up(1);
      await s.wait(1.2);
      await t.say(['tina', '...Has he eaten?']);
      await t.hold('me', 0, { on: 1 });
      await t.say(['me', "I've got nine pies."]);
      if (S.chair) S.chair(true);
      else chairOut(s);
      A.sfx('thud', { v: 0.35 });
      await s.wait(0.4);
      up(1);
      await t.say(['tina', "Tell him that's a chair."]);
      await t.hold('wally', 0, { on: 1 });
      await t.say(['wally', "I can see it's a chair.", { to: t.or('tina'), after: 0.6 }]);
      if (t.here('wally')) {
        const p = chairAt(s);
        W.put(p.x, p.y, p.z, PI);
        seat(W, 0.45);
        await t.hold('wally', 1.4, { d: 1.5 });
      }
    },
    ['june'],
  );
const chairAt = (s: Dir) => (s.w.marks['reel.out'] ? s.w.at('reel.out') : V(5.4, 0.14, -5.0)),
  chairOut = (s: Dir) => {
    const p = chairAt(s);
    s.w.obj.reelChair ??= thing(s.w, [p.x, p.y, p.z + 0.05], (b) => T.chair(b), PI);
  };
/**
 * She is up under her own sign and he stands beside her with a hand on each rail. The ladder comes with the job. `x`: along the front of the shop, as
 * somebody inside sees it, `z`: out onto the sidewalk
 */
function atTheLadder(a: Actor, job: string, x: number, z: number, yaw: number) {
  const R = a.w.obj.reel,
    p = R?.at ? R.at(x, 0, z) : V(3.4 - x, 0.14, -4.6 - z);
  a.put(p.x, a.w.phys.ground(p.x, p.z, 0.4), p.z, yaw);
  a.ground = false;
  task(a, job, 'watch');
}

neighbours(
  {
    id: 'wally',
    name: 'Wally Pelto',
    who: 'from the drive-in',
    job: 'Has one screen, two hundred speakers, and a daughter with a shop.',
    look: {
      name: 'Wally Pelto',
      age: 61,
      h: 1.85,
      lod: 0.9,
      skin: '#d9a385',
      eye: '#5a6a4a',
      brow: '#7a7064',
      browT: 1.3,
      build: 1.22,
      belly: 0.05,
      sh: 1.06,
      nose: 1.22,
      jaw: 1.12,
      seed: 5101,
      hair: { s: 'short', c: '#8c857a' },
      top: { p: plaid('#7a3a2a', '#2c2a28', '#c8a86a', 8, 6), fit: 0.5, collar: 'shirt', collarC: '#7a3a2a', hem: 0 },
      jacket: { p: cord('#6e4c30'), sp: cord('#6e4c30', 11), fit: 0.95, open: 0.5, collar: 'fur', collarC: '#e4d8bc', hem: -0.12 },
      pants: { p: plain('#4a4a44'), fit: 0.6 },
      shoes: { c: '#5a3a22', sole: '#1c1814', t: 'boot' },
      hat: { s: 'cap', c: '#b8862e', c2: '#7a5a1e' },
    },
    c: '#d0b088',
    p: 0.7,
    pace: 0.95,
    light: 'screen',
    days: {
      mon: { at: [8.7, -17.35], yaw: -0.39, do: 'read' },
      tue: { at: [9.4, -9.2], yaw: 0.2 },
      fri: { at: 'projector.keep', or: [51.4, -14.1], yaw: PI, do: 'watch' },
      sat: { at: 'reel.ladder', or: [2.5, -5.2], yaw: PI / 2, do: 'watch' },
      satdusk: { at: 'lanes.seat3', do: 'sit' },
      week: { at: 'reel.out', or: [5.4, -5.0], yaw: PI, do: 'sit', sits: 0.45 },
    },
    /* he has keys to everything he has ever owned, and to a few things he has not */
    dress({ s, a }) {
      const J = a.B.J.hips,
        x = -0.175,
        y = J.y + 0.045,
        z = 0.085;
      wear(s, a, 'hips', 'keys', (b) => {
        b.use(T.M.tin(), '#c0beb4');
        b.push().t(x, y, z).ry(-0.9);
        b.tube(
          Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * PI * 2) * 0.028, -0.03 + Math.cos((i / 12) * PI * 2) * 0.028, 0]),
          0.0022,
          5,
        );
        for (let i = 0; i < 6; i++) {
          const q = (i - 2.5) * 0.24;
          b.push()
            .t(Math.sin(q) * 0.028, -0.03 - Math.cos(q) * 0.028, 0.002 * i)
            .rz(q * 0.7);
          b.col(i % 3 ? '#c8c6ba' : '#c8a24a');
          b.cyl(0, -0.012, -0.001, 0.0095, 0.0095, 0.002, 10);
          b.box(0, -0.052, 0, 0.0065, 0.04, 0.002);
          b.box(0.005, -0.05, 0, 0.006, 0.006, 0.002);
          b.pop();
        }
        b.pop();
      });
    },
    here(c) {
      const { s, day, a } = c;
      if (day === 'fri') movie(s);
      if (day === 'week' && !shop(s).chair) chairOut(s);
      if (day === 'week') shop(s).chair?.(true);
      if (day === 'sat' && flag('pelto.said') === 'dad') {
        shop(s).chair ? shop(s).chair!(true) : chairOut(s);
        const p = chairAt(s);
        a.put(p.x, p.y, p.z, PI);
        a.busy('sit');
        seat(a, 0.45);
      } else if (day === 'sat') atTheLadder(a, 'ladder:hold', 0.94, 0.64, PI / 2);
    },
    talk(c) {
      const dad = flag('pelto.said') === 'dad',
        me = asker(c);
      switch (c.day) {
        case 'mon':
          return {
            talks: parked(c),
            after: [
              "Nice night for a drive-in. It's closed. I'm only saying.",
              "I've had the letters down since Labor Day. I haven't decided what goes up.",
            ],
            again: "I'm parked.",
          };
        case 'tue':
          return {
            talks: saw(
              c,
              ['me', 'What did you see, Wally?'],
              ['wally', 'My box office. Lit up. I drove all the way out there.'],
              ['me', 'And?'],
              ['wally', 'It was dark.', { after: 0.6 }],
              ['me', 'So you went home.'],
              ['wally', 'I sat there awhile. In case somebody came.'],
            ),
            after: "I've looked behind the screen twice. I'll look again.",
            again: "I'll look again.",
          };
        case 'fri':
          if (me === 'vic') return { after: "It's about getting it in focus.", again: 'Nearly had it.' };
          if (!flag('pelto.can')) return { after: "It's only the one slide. It's in focus, though.", again: "It's in focus." };
          return {
            talks: me === 'wren' && !flag('pelto.wren') ? [wall(c)] : [],
            after: "We've run that bit nine times now. Nobody's asked for their money back.",
            again: 'It never cost anything.',
          };
        case 'sat':
          return {
            talks: flag('pelto.said') ? [] : [hums(c)],
            after: dad ? "It's a good chair. It's got her name on the bottom. I put it there." : "It's one wire. I could be done by Christmas.",
            again: dad ? "It's a good chair." : 'Christmas.',
          };
        case 'satdusk':
          return { after: "If it's light you need, I've got a very big one. All it's missing is the bulb.", again: "It's a special bulb." };
        case 'week':
          return { after: 'Full house, Sunday. Fourteen cars and a tractor.', again: 'He stayed for both reels. The tractor.' };
      }
      return null;
    },
  },
  {
    id: 'tina',
    name: 'Tina Pelto',
    who: "Wally's daughter",
    job: 'Second Reel. Likes films better than customers, and some customers better than she lets on.',
    look: {
      name: 'Tina Pelto',
      age: 31,
      h: 1.65,
      lod: 0.9,
      skin: '#e6b896',
      eye: '#5a6a4a',
      lips: '#c2405a',
      build: 1.02,
      fem: 0.9,
      nose: 1.08,
      seed: 5102,
      hair: { s: 'big', c: '#4a2a1a', c2: '#8a5230' },
      top: { p: stripes('#e8e0d0', '#c23a5a', 9, 0.45), fit: 0.45, collar: 'crew', collarC: '#c23a5a', hem: 0.02 },
      jacket: { p: denim('#86a0bc'), sp: denim('#86a0bc'), fit: 0.8, open: 0.6, collar: 'flat', collarC: '#7690ac', hem: 0.12, sleeve: 0.66 },
      pants: { p: plain('#3a3348'), fit: 0.2 },
      shoes: { c: '#c23a5a', sole: '#efe8d8', t: 'sneaker' },
    },
    c: '#f0a8b4',
    p: 1.04,
    pace: 1.2,
    light: 'reel',
    days: {
      mon: { at: 'reel.counter', or: [2.6, 0.14, -5.1, PI], do: 'write' },
      wed: { at: 'reel.work', or: [2.6, 0.14, -5.1, PI], do: 'tinker' },
      fri: { at: 'projector.plug', or: [49.3, -14.4], yaw: PI, do: 'tinker' },
      sat: { at: 'reel.door', or: [3.4, -4.9], yaw: 0, do: 'ladder' },
      satdusk: { at: 'lanes.seat5', do: 'sit' },
      week: { at: 'reel.door', or: [3.9, -5.2], yaw: PI, do: 'lean' },
    },
    /* three pens: one that writes, one that nearly does, and the red one */
    dress({ s, a }) {
      const H = headOf(a);
      wear(s, a, 'head', 'pens', (b) => {
        b.use(T.M.gloss(), '#fff');
        for (const [i, [c, x, y, z, rz, rx]] of (
          [
            ['#1f3a8a', 0.045, 0.62, -0.06, -0.9, 0.3],
            ['#1c1c1c', 0.01, 0.7, -0.075, -0.45, 0.5],
            ['#b3261e', -0.03, 0.66, -0.07, 0.5, 0.35],
          ] as [string, number, number, number, number, number][]
        ).entries()) {
          b.push()
            .t(x, H.y + H.hh * (y - 0.12), z)
            .rx(rx)
            .rz(rz);
          b.col(i ? c : '#e8c23a').cyl(0, -0.06, 0, 0.0042, 0.0042, 0.13, 7);
          b.col(c).cyl(0, 0.05, 0, 0.005, 0.005, 0.034, 7);
          b.box(0.006, 0.052, 0, 0.002, 0.03, 0.004);
          b.pop();
        }
      });
    },
    here(c) {
      const { s, day, a } = c;
      if (day === 'mon') propped(s, true);
      if (day === 'wed') propped(s, !flag('pelto.can'));
      if (day === 'fri' && !flag('pelto.can')) a.put(41.5, a.w.phys.ground(41.5, -7.6, 0.6), -7.6, 2.4);
      if (day === 'fri' && flag('pelto.can')) {
        /* one half in each hand, held together in front of her */
        hold(a, 'L', (b) => plug(b, true), { rx: 1.4 });
        hold(a, 'R', plug, { rx: 1.4 });
      }
      if (day === 'sat') atTheLadder(a, 'ladder', 0.35, 1.04, 0);
    },
    talk(c) {
      const n = fav('pelto');
      switch (c.day) {
        case 'mon':
          return {
            talks: n < 1 ? [door(c)] : [],
            after: [
              "Due back Thursday. My dad would let it slide. That's why he's broke.",
              "That's a ticket punch. It's not for sale. It doesn't even work.",
            ],
            again: 'Thursday.',
          };
        case 'wed':
          return { talks: flag('pelto.can') ? [] : [half(c)], after: 'If he asks, I was busy.', again: 'Busy.' };
        case 'fri':
          if (asker(c) === 'vic') return { after: "It's about him not talking to me. Ask anybody.", again: 'Ask anybody.' };
          if (!flag('pelto.can'))
            return { after: ["It's one slide. It's been one slide since six o'clock.", "It's in focus. I'll give him that."], again: 'One slide.' };
          return flag('pelto.wren')
            ? { after: "He's only talking to the projector. But he's talking.", again: "Shh. He's nearly at the good part." }
            : { after: "If I let go of this, it all goes dark. That's my whole job tonight.", again: "I'm not letting go." };
        case 'sat':
          if (flag('pelto.said') === 'dad') return { after: "Don't look at him. He'll get up.", again: "Don't look." };
          if (flag('pelto.said')) return { after: "It's a five-minute job. He's going to make it last.", again: 'Five minutes.' };
          return { after: "I'm fixing my sign. He's holding my ladder. We're not together.", again: "I'm busy. He's holding." };
        case 'satdusk':
          return { after: "It's in my drawer. The bulb. He never asked me where it went.", again: 'He could *ask*.' };
        case 'week':
          return { after: "He's put all my movies in order. By how sad they are.", again: "I can't find anything. I love it." };
      }
      return null;
    },
  },
);
/** the end of an extension cord: the plug, or the half it goes into */
function plug(b: import('../../gfx/builder').Builder, socket = false) {
  b.use(T.M.paint(), socket ? '#2a2622' : '#c8502f');
  b.box(0, -0.02, 0, socket ? 0.04 : 0.034, 0.05, 0.026, { r: 0.006 });
  b.tube(
    [
      [0, -0.02, 0],
      [0.01, -0.12, 0.02],
      [0.04, -0.34, 0.03],
      [0.02, -0.66, 0],
      [0.1, -0.86, -0.1],
    ],
    0.0055,
    6,
  );
}
remembers('wally', 1971, ['wally', 'She sold me a doorbell. For a *drive-in*.', { after: 0.6 }]);
LIGHTS.wally = {
  order: 24,
  light: 'screen',
  story: 'pelto',
  full: 3,
  line: (n = fav('pelto')) =>
    n >= 3 ? "Pelto's. Screen one. We've only got the one." : "It's the drive-in. There's no picture on. It's only light.",
  then: (n = fav('pelto')) => (n >= 3 ? [['tina', 'Dad. Turn it on.']] : []),
};
LIGHTS.tina = {
  order: 25,
  story: 'pelto',
  full: 3,
  line: (n = fav('pelto')) =>
    n >= 3 ? "Second Reel. I'm not there. I left everything on." : "Second Reel. I've put all the sets on. Nobody's watching them.",
};

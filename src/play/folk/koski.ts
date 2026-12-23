// MR. KOSKI, Tauno, 74, drove the last train out of Marrow, and has not slept since. In the shoebox beside him is his mother's lamp.
// His father went back for it in 1953. It was in Tauno's own suitcase, and he has never told anybody.
//
// fav('koski')   1  Monday: somebody asked what is in the box
//                2  Wednesday: the burner from Kivela's has got to him
//                3  Saturday: Toby carried the box back over the road to him, and told him about a man who looks in all the windows
// pie.mon        'taken': June has Fern's pie for him. 'given': he has it. pie.slid: she ran, and it is all on one side
// koski.asked    Dez has looked into the box and knows what is missing: from now on Arvo can be asked for it
// koski.part     the burner is in Dez's pocket
// koski.burner   'in': Dez put it in for him. 'hand': he got it in his hand, and said thank you, and did not do it
// koski.wren     he has talked to Wren on Lantern Night
// koski.eino     Toby has brought him his father's burner (the belonging of 1953, if somebody has found it), and he has understood something
// Every step can be somebody's first. On Saturday the box stands on the bench whatever happened before.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { folk, plain } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { rise, seat } from '../folk';
import { thing } from '../../story/kit';
import type { Talk } from '../talk';
import { advance, fav, flag, has, setFlag } from '../state';
import { FINDS } from '../finds';
import { LIGHTS, neighbours, type Ctx } from './who';
import { asker, carry, carrying, hold, offer, once, scene, task, walkingOff } from './kit-a';
import * as T from './things-a';
/**
 * his bench is the one furthest west, and on Lantern Night the one beside the cider. `at(left, up, out)`: metres from the middle of it, seen by somebody
 * who sits there. On Monday the pie has room on his right; on Friday the box stands in the middle, and there is a place left on the other side of it
 */
export function bench(s: Dir) {
  const m = s.w.marks['cider.bench'],
    p = m ? s.w.at('cider.bench') : V(-47, 0.14, -18.5),
    yaw = m ? m[3] : 0;
  return {
    p,
    yaw,
    at: (left = 0, up = 0, out = 0) =>
      V(p.x + Math.cos(yaw) * left + Math.sin(yaw) * out, p.y + up, p.z - Math.sin(yaw) * left + Math.cos(yaw) * out),
  };
}
/** how high the seat is, and where he and the box are on it: Monday, Lantern Night */
const SEAT = 0.484,
  SITS = { mon: [-0.05, 0.38], fri: [-0.48, -0.05] };
/** what the lake took from his father, if somebody has found it: a burner with E. K. on it, and his matches with it */
const eino = () => [...FINDS.values()].find((f) => f.kind === 'keep' && /1953|eino/i.test(f.id + f.name + f.text) && has(f.id)),
  matches = () => /match/i.test((eino()?.name || '') + eino()?.text);

// ---------- Monday
const pie = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const kid = t.or('toby'),
        slid = flag('pie.slid');
      await t.say(['me', 'Fern sent you a pie.'], ['koski', 'What did I do?', { e: 'worried' }], ['me', "I think it's just pie."]);
      carrying(c.s, 'pie')?.put(bench(c.s).at(-0.55, SEAT, -0.03), 0.4);
      A.sfx('tap', { v: 0.3 });
      await c.s.wait(0.5);
      if (slid)
        await t.say(['koski', "It's all on one side."], [kid, 'We went around a corner.'], ['koski', "That'll do it.", { g: 'nod', after: 0.5 }]);
      else
        await t.say(
          [kid, "She's watching. She's pretending to wipe the window.", { g: kid === 'toby' ? 'point' : '' }],
          ['koski', "Then I'm hungry.", { after: 0.5 }],
        );
      setFlag('pie.mon', 'given');
      task(c.a, 'eat', 'sit:box');
    },
    ['toby'],
  );
const what = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const kid = t.or('toby');
      await t.say(
        [kid, "What's in the box?"],
        ['koski', 'A lamp.', { to: kid }],
        [kid, 'Is it broken?'],
        ['koski', "It isn't broken. It just doesn't work.", { to: kid, after: 0.4 }],
        [kid, 'I had a flashlight like that.'],
        ['koski', '...Then you know.', { to: kid, g: 'nod', after: 0.6 }],
      );
      advance('koski', 1);
    },
    ['toby'],
  );

// ---------- Wednesday, in Toivo's chair. The cap stays on
const inside = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s } = c,
        dez = t.or('dez'),
        shut = box(s);
      await t.say(
        [
          'koski',
          fav('koski') ? 'Your brother asked me if it was broken. Nobody asks.' : 'Your brother says good morning to it. The box. Not to me.',
        ],
        [dez, 'Can I see?'],
        ['koski', 'With your eyes.', { to: dez }],
      );
      let open: THREE.Object3D | null = null;
      if (shut) {
        open = thing(s.w, shut.position, (b) => T.shoebox(b, { open: true }), shut.rotation.y);
        shut.visible = false;
        A.sfx('paper', { v: 0.3 });
        t.see(shut.position.clone().setY(shut.position.y + 0.05), shut.rotation.y + 0.45, { d: 0.46, h: 0.42, fov: 34, on: true });
        await s.wait(0.9);
      }
      await t.say([dez, "The wick's good. It's the burner that's gone.", { after: 0.5 }]);
      if (shut) shut.visible = true;
      open?.removeFromParent();
      await t.say(
        ['koski', "She trimmed it Saturdays. I wasn't to go near it.", { after: 0.5 }],
        [dez, 'Mr. Kivela might have one.'],
        ['koski', 'He might. I never asked him.', { to: dez }],
        ['me', 'Why not?'],
        ['koski', 'He might have had one.', { after: 0.9 }],
      );
      setFlag('koski.asked');
      walkingOff(s, c.a, 5, ['dez', "It's a number two. I know which drawer. I know all his drawers."]);
    },
    ['dez'],
  );
const part = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s } = c,
        dez = t.or('dez'),
        D = t.here(dez)!;
      hold(D, 'R', T.burner, { rx: 0.4 });
      await t.say(
        ['me', 'Mr. Kivela says your order came in.'],
        ['koski', "I didn't order anything."],
        [dez, "It's a burner. It fits. I measured with my eyes."],
      );
      await t.hold('koski', 1.4);
      const k = await t.ask(
        dez === 'me' ? ['I could put it in for you.', "Here. It's yours."] : ['Dez could put it in for you.', "Dez, give it to him. It's his."],
      );
      D.drop('R');
      setFlag('koski.burner', k ? 'hand' : 'in');
      if (k) {
        await t.say(['koski', "Thank you. I'll do it later.", { to: dez, g: 'nod', after: 0.7 }]);
        walkingOff(s, c.a, 4.4, ['dez', "He won't."], ['me', 'How do you know?'], ['dez', 'He thanked me first.']);
      } else {
        const b = box(s);
        if (b) t.see(b.position.clone().setY(b.position.y + 0.08), b.rotation.y + 0.5, { d: 0.6, h: 0.4, on: true });
        A.sfx('paper', { v: 0.25 });
        await s.wait(0.7);
        A.sfx('click', { v: 0.4 });
        await s.wait(0.5);
        await t.say([dez, "That's it. All it needs is a match."], ['koski', 'Not in here.', { after: 1.7 }], ['koski', 'Not yet.', { after: 0.8 }]);
      }
      advance('koski', 2);
    },
    ['dez'],
  );

// ---------- Lantern Night
/** he knows her. The first three lines belong to the season (`one-with-your-name-on-it`) */
const elias = (c: Ctx): Talk =>
  scene(c, async (t) => {
    await t.hold('koski', 2.6, { d: 1.15, push: 0.2 });
    await t.say(
      ['koski', "You're Elias's girl."],
      ['me', '...Yes.'],
      ['koski', 'I thought you were on the *truck*.', { after: 0.7 }],
      ['me', 'I expect everybody did.', { after: 0.9 }],
      ['koski', "You broke my mother's window. With a potato."],
      ['me', 'It was a turnip, Mr. Koski.', { after: 1.1 }],
      ['koski', '...Sit down. You must be tired.', { after: 0.9 }],
    );
    /* two people from the same street, and a shoebox. There has always been room for one more on that bench */
    const { s, a } = c,
      m = E.player.a!,
      B = bench(s),
      was = m.pos.clone(),
      yaw = m.yaw,
      p = B.at(0.42);
    m.put(p.x, p.y, p.z, B.yaw);
    seat(m);
    m.lookAt(null);
    a.lookAt(null);
    s.bg(s.shot({ from: B.at(0.25, 1.02, 3.1), to: B.at(0.15, 0.98, 2.6), look: B.at(0, 0.78), fov: 36, dur: 7, dof: 1, range: 2 }));
    await s.wait(4.2);
    rise(m);
    m.put(was.x, was.y, was.z, yaw);
    setFlag('koski.wren');
  });
/** the late show at the Vista: the print stops before the end, nobody has ever seen it, and everybody can tell you how it goes */
const ENDING = 'That picture at the Vista stops before the end. He leaves the lamp on.';
const vic = (c: Ctx) =>
  once(c, 'koski.vic', (t) =>
    t.say(
      ['koski', 'How far does it go? The radio.'],
      ['me', 'Past the county line, on a clear night.'],
      ['koski', 'Does it go down?', { after: 0.8 }],
      ['me', '...Yeah. It goes down.', { after: 0.4 }],
    ),
  );

// ---------- Saturday: he is on one side of the road, and the box is on the other
const across = (c: Ctx) =>
  once(c, 'koski.across', (t) =>
    t.say(
      ['me', 'You forgot your box.'],
      ['koski', 'I know where it is.'],
      ['me', 'Do you want me to get it?'],
      ['koski', "In my family we don't go back for things."],
      ['me', "I'm not in your family."],
      ['koski', "...No. That's right. You're not.", { after: 0.5 }],
    ),
  );
const back = (c: Ctx): Talk =>
  scene(c, async (t) => {
    const b = carrying(c.s, 'box');
    await t.say(['me', "Here. I didn't look in it."]);
    b?.to(c.a);
    A.sfx('paper', { v: 0.25 });
    await c.s.wait(0.8);
    if (fav('koski') < 1) await t.say(['koski', "It's a lamp. My mother's."]);
    if (flag('koski.part') && !flag('koski.burner')) {
      await t.say(['me', 'Dez says this goes in it.'], ['koski', '...So it does.']);
      setFlag('koski.burner', 'hand');
    }
    await t.say(['koski', 'My father went back for it. And it was in my suitcase.', { after: 1.4 }]);
    if (eino()) {
      /* he has thought about it every night for thirty-three years, and it was the wrong way round */
      hold(E.player.a!, 'R', T.burner1953, { rx: 0.4 });
      await t.say(['me', 'This was on a windowsill down there. It says E. K. on it.', { g: 'offer' }]);
      await t.hold('koski', 2.2, { d: 0.95 });
      E.player.a!.drop('R');
      hold(c.a, 'R', T.burner1953, { rx: 0.4 });
      await t.say(
        ['koski', "That's the burner."],
        ['koski', '...Then he knew. He knew I had the rest.', { after: 1.3 }],
        ['koski', 'He only went back for this.', { after: 1.5 }],
      );
      c.a.drop('R');
      setFlag('koski.eino');
    }
    await t.say(
      ['me', "There's a man down there. He looks in all the windows."],
      ['me', 'He says excuse me first.', { after: 0.5 }],
      ['koski', 'Has he got a hat?'],
      ['me', 'He was holding it.', { after: 0.3 }],
    );
    /* he does not ask anything else */
    await t.hold('koski', 3.6, { d: 1, push: 0.18 });
    await t.say(['me', "Are you hungry? I've got a lot of pie."], ['koski', '...Yes. I believe I am.', { after: 0.8 }]);
    advance('koski', 3);
  });
/** the box alone on his bench: for `quarter-moon`, once he has run with everybody else, and for the morning after. Asking twice gives the same one */
export function boxOnBench(s: Dir, left = SITS[s.w.marks['cider.bench'] ? 'fri' : 'mon'][1]) {
  const B = bench(s);
  return (s.w.obj.koskiBox ??= thing(s.w, B.at(left, SEAT, -0.04), (b) => T.shoebox(b), B.yaw + 0.05)) as THREE.Object3D;
}
/** the box, wherever it stands in the level that is open */
export const box = (s: Dir) => s.w.obj.koskiBox as THREE.Object3D | undefined;

/** `saturday-league`: what he says when he stands up. He can say all of it if Toby has brought him his box at noon */
export const LEAGUE = {
  who: 'koski',
  get text() {
    return fav('koski') >= 3
      ? 'He went back for a lamp. I had it in my suitcase. You can write that down, too.'
      : 'He went back for something. I never told anybody what.';
  },
};

const cardigan: Painter = (g, w, h, r) => {
  plain('#85847e', 0.24)(g, w, h, r);
  g.fillStyle = 'rgba(20,20,24,.16)';
  for (let i = 0; i < w; i += 9) g.fillRect(i, 0, 3.4, h);
  /* two pockets, both full */
  g.fillStyle = 'rgba(30,30,32,.4)';
  for (const x of [0.13, 0.87]) g.fillRect(w * (x - 0.055), h * 0.68, w * 0.11, 5);
  g.fillStyle = '#6c6b66';
  g.fillRect(0, h * 0.945, w, h * 0.055);
};
neighbours({
  id: 'koski',
  name: 'Mr. Koski',
  who: 'down the road',
  job: 'Drove the last train out of Marrow. Sits on the first bench with a shoebox and is not waiting for anything.',
  look: {
    ...folk(5020),
    name: 'Mr. Koski',
    age: 74,
    h: 1.7,
    lod: 0.7,
    skin: '#dcaa8a',
    eye: '#5a7288',
    fem: 0,
    build: 1.08,
    belly: 0.03,
    seed: 5020,
    nose: 1.18,
    hair: { s: 'side', c: '#d8d4ca' },
    beard: undefined,
    stache: '#d8d4ca',
    glasses: { c: '#3a3028', round: false },
    scarf: undefined,
    skirt: undefined,
    top: { p: plain('#d9d2c0', 0.12), fit: 0.35, collar: 'shirt', collarC: '#d9d2c0', hem: 0.03 },
    jacket: { p: cardigan, sp: cardigan, fit: 0.75, open: 0.34, collar: 'none', hem: -0.1, edge: '#5e5d58' },
    pants: { p: plain('#4a4640'), fit: 0.5 },
    shoes: { c: '#4a2f1c', sole: '#201812', t: 'shoe' },
    hat: { s: 'cap', c: '#4a4438', c2: '#3a342a' },
  },
  c: '#b9c4b0',
  p: 0.64,
  pace: 0.85,
  light: 5,
  days: {
    mon: { at: 'bench1', or: [-47.08, 0.14, -18.5], yaw: 0, do: 'sit' },
    tue: { at: [-3.4, -9.6], yaw: 0.2 },
    wed: { at: 'barber.chair1', or: [-6.7, 0.14, -4.75], do: 'sit' },
    fri: { at: 'cider.bench', or: [-47.5, 0.14, -18.5], do: 'sit' },
    /* at the curb, between two parked cars, and from there one sees the bench */
    sat: { at: [-49.2, -6.7], yaw: 2.95 },
    satdusk: { at: 'lanes.seat1', do: 'sit' },
    week: { at: 'cider.bench', or: [-47.08, 0.14, -18.5], do: 'sit' },
  },
  here(c) {
    const { s, day, a } = c;
    if (day === 'mon' || day === 'fri' || day === 'week') {
      const B = bench(s),
        p = B.at(SITS[day === 'fri' ? 'fri' : 'mon'][0]);
      a.put(p.x, p.y, p.z, B.yaw);
      seat(a);
    }
    /* one hand stays on the lid, as if it might open by itself */
    if (day === 'mon' || day === 'fri') (boxOnBench(s), a.busy('sit:box'));
    if (day === 'mon') offer(s, a, 'Give Mr. Koski the pie', pie(c), { on: () => carrying(s, 'pie') });
    if (day === 'wed') {
      /* as long as there is no barber's shop round him, Toivo has put a chair out */
      if (!s.w.marks['barber.chair1']) {
        a.put(a.pos.x, a.pos.y, a.pos.z, Math.PI);
        thing(s.w, a.pos, T.chair, Math.PI);
      }
      /* on his knees, both hands on it */
      const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)),
        x = V(f.z, 0, -f.x).multiplyScalar(0.175),
        p = a.pos
          .clone()
          .addScaledVector(f, 0.33)
          .setY(a.pos.y + (a.an.seat || 0.52) + 0.1),
        b = thing(s.w, p, (q) => T.shoebox(q), a.yaw);
      s.w.obj.koskiBox = b;
      a.an.reach = {
        L: p
          .clone()
          .add(x)
          .setY(p.y + 0.06),
        R: p
          .clone()
          .sub(x)
          .setY(p.y + 0.06),
      };
      offer(s, a, 'Give Mr. Koski the burner', part(c), { on: () => flag('koski.part') && !flag('koski.burner') });
    }
    if (day === 'sat' && fav('koski') < 3) {
      const b = boxOnBench(s);
      s.side(b.position.clone().add(V(0, 0.15, 0)), 'Pick up the shoebox', () => {
        b.removeFromParent();
        s.w.obj.koskiBox = undefined;
        A.sfx('paper', { v: 0.25 });
        carry(s, E.player.a!, 'box', (q) => T.shoebox(q), { y: -0.04, z: 0.08 });
      });
      offer(s, a, 'Give Mr. Koski his box', back(c), { on: () => carrying(s, 'box')?.who === E.player.a });
    }
  },
  talk(c) {
    const { s, day } = c,
      n = fav('koski'),
      me = asker(c);
    switch (day) {
      case 'mon':
        return {
          talks: n < 1 ? [what(c)] : [],
          ...(flag('pie.mon') === 'given'
            ? { after: "It's good pie. Don't tell her. She'll send another.", again: "Don't tell her." }
            : {
                after: ["There's no train coming. I know that. I drove the last one.", 'The bench is for everybody. The box is mine.'],
                again: 'No train.',
              }),
        };
      case 'tue':
        return { after: "I was up. All night. You'd think that would be good for something.", again: 'I saw nothing. I looked the whole time.' };
      case 'wed':
        if (flag('koski.burner') === 'in') return { after: 'I had forgotten the little wheel on the side.', again: 'The little wheel.' };
        if (flag('koski.burner')) return { after: "It's a good burner. It's a very good burner.", again: 'Very good.' };
        return { talks: flag('koski.asked') ? [] : [inside(c)], after: 'He only ever charges me for the sides.', again: 'Just the sides.' };
      case 'fri':
        if (me === 'vic') return { talks: vic(c), after: ['Good. Then talk slowly.', ENDING], again: 'Slowly.' };
        if (me !== 'wren') return { after: ['It gets dark whether you watch it or not.', ENDING], again: 'I like to watch it.' };
        return {
          talks: flag('koski.wren') ? [] : [elias(c)],
          after: ['Your father paid for that window. I see he never told you.', ENDING],
          again: 'A turnip.',
        };
      case 'sat':
        if (n >= 3) return { after: "Go on home. It's going to be a clear night.", again: 'Clear all the way down.' };
        return { talks: carrying(s, 'box') ? [] : across(c), after: "I'm only looking at it.", again: 'It looks smaller from here.' };
      case 'satdusk':
        return { after: "I don't bowl. I was told there'd be chairs.", again: "It's a good chair." };
      case 'week':
        return { after: 'I slept till ten. I missed the whole morning. Wonderful.', again: 'Till ten.' };
    }
    return null;
  },
});
LIGHTS.koski = {
  order: 10,
  story: 'koski',
  full: 3,
  line: (n = fav('koski')) =>
    n < 3
      ? 'My mother kept one in the window. I have found her lamp. It still has the *wick*.'
      : matches()
        ? "It's lit. I used his matches. They were dry."
        : flag('koski.eino')
          ? "It's lit. That's his burner in it. He can stop looking."
          : flag('koski.burner') === 'in'
            ? "It's lit. All it needed was a match."
            : flag('koski.burner')
              ? "It's lit. I put it in myself. It only takes a minute."
              : "It's lit. Arvo opened up the store for me.",
  then: (n = fav('koski')) =>
    n < 3
      ? []
      : [
          ['koski', "There's a moth on it already.", { after: 1.2 }],
          ['koski', '...Evening, Isä.'],
        ],
};

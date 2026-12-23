// ARMAND PELTIER, 71, watches and clocks. Ninety-four of them on the walls, all right but one. The sign says "& Son"; LUC, 28, went to Green Bay in the spring,
// to sell the kind that beep. What the old man will not say: that somebody ought to come and do the top shelf with him on Sunday night.
//
// fav('peltier')   1  Monday: June has been up the ladder and has started the clock on the top shelf
//                  2  Wednesday: a letter from Green Bay lies on the counter, and he has not opened it
//                  3  Saturday: Toby got four watches for Dez, and something was done about the telephone number on the envelope
// peltier.mon      they have been told about the ninety-four
// peltier.letter   'open': June asked whether he would open it. 'read': she offered to read it to him
// peltier.four     Toby has the four watches in his pocket. Dez wears them on Sunday: `fourOn`
// peltier.called   'toby': he dialled the number himself, and Luc answered (`luc.talked`). 'self': he left it to Mr. Peltier, who called after midnight
// peltier.wren     he has told Wren that she is late
// poster.peltier   he has said where Toby goes
// With 3 the son is on the ladder on Sunday, and still in town the Friday after (`luc`, only on 'week').
import type * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { plain } from '../../actors/cast';
import { mat } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { V } from '../../core/util';
import { thing } from '../../story/kit';
import { advance, fav, flag, setFlag } from '../state';
import { listed, phone } from '../phone';
import { LIGHTS, neighbours, type Ctx } from './who';
import { converse, type Talk } from '../talk';
import { asker, follow, hang, headOf, hold, offer, once, remembers, scene, walkingOff, wear, words } from './kit-a';
import { blocks, garter, waistcoat } from './cloth-a';
import * as T from './things-a';
/** Quartz Corner, Green Bay */
export const LUC = '555-0164';

// ---------- Monday
const tick = async (s: Dir, n: number, v = 0.2) => {
  for (let i = 0; i < n; i++) {
    A.sfx('click', { v, r: i % 2 ? 0.62 : 0.74 });
    await s.wait(0.5);
  }
};
const ninety = (c: Ctx) =>
  once(
    c,
    'peltier.mon',
    async (t) => {
      const kid = t.or('toby');
      await t.say(
        ['peltier', 'Sunday I turn ninety-four of them back. By hand. It takes me the hour.'],
        [kid, "That one's wrong.", { g: 'point' }],
        ['peltier', 'That one is early. Sunday it will be right. I told it to wait.', { to: kid }],
        [kid, 'The top one stopped.', { g: 'point' }],
        ['peltier', "I know. I'm not to go up the ladder.", { to: kid }],
        ['me', 'Who says?'],
        ['peltier', 'The ladder.', { after: 0.5 }],
      );
    },
    ['toby'],
  );
/** the shop round him, once it is there (src/levels/shops/peltier.ts) */
const room = (s: Dir) => s.w.obj.peltier?.obj as Record<string, any> | undefined;
/** in the shop there is a real ladder, and one climbs it oneself. He hears the clock start; the rest is said while she is still on her way down */
const heard = ({ s }: Ctx) => {
  const w = s.w,
    off = s.hook(() => {
      if (s.w !== w || fav('peltier')) return off();
      if (!flag('peltier.top') || E.cine || s.line) return;
      off();
      advance('peltier', 1);
      s.bg(
        words(
          s,
          ['peltier', 'There.', { after: 0.9, g: 'nod' }],
          ['peltier', '...He used to do the top shelf.', { after: 0.4 }],
          ['me', 'Who did?', { after: 0.5 }],
          ['peltier', 'Mind the third step.'],
        ),
      );
    });
};
/** without a shop the camera stays with the one who is not to go up */
const up = (c: Ctx): Talk =>
  scene(c, async (t) => {
    const { s, a } = c,
      top = V(a.pos.x + 1.4, a.pos.y + 2.9, a.pos.z + 0.3);
    s.close(a, { ang: 0.35, d: 1.25, dur: 30, push: 0.3 });
    a.lookAt(top);
    for (let i = 0; i < 5; i++) {
      A.sfx('creak', { v: i === 2 ? 0.4 : 0.16, r: i === 2 ? 0.8 : 1.2 + i * 0.07 });
      if (i === 1) await s.say('peltier', 'Mind the third step.', { after: 0 });
      else await s.wait(0.55);
    }
    await s.wait(0.5);
    await tick(s, 5, 0.14);
    s.bg(tick(s, 16, 0.14));
    a.expr('happy');
    await s.wait(0.9);
    await s.say('peltier', 'There.', { after: 0.9, g: 'nod' });
    await s.say('peltier', '...He used to do the top shelf.', { after: 0.5 });
    await s.say(E.player.a!.id, 'Who did?', { to: a, after: 0.4 });
    await s.say('peltier', 'Mind the third step.', { after: 0.7 });
    a.lookAt(null);
    a.expr('neutral');
    advance('peltier', 1);
    void t;
  });

// ---------- Wednesday
const green = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c,
        dez = t.or('dez');
      setFlag('poster.peltier');
      await t.say(['peltier', "Under the one that's right. I'll find out which.", { after: 0.4 }]);
      await hang(s, 'peltier', t);
      const p = envelope(s, a);
      t.see(p, a.yaw + 0.35, { d: 0.5, h: 0.46, fov: 34, on: 1 });
      await t.say([dez, "You've got a letter. From Green Bay."], ['peltier', "I can see where it's from.", { to: dez, after: 0.4 }]);
      const k = await t.ask(["Aren't you going to open it?", 'I could read it to you.']);
      setFlag('peltier.letter', k ? 'read' : 'open');
      if (k) await t.say(['peltier', "It isn't the reading.", { after: 1 }]);
      else await t.say(['peltier', 'When I have the time.', { after: 1 }]);
      await tick(s, 4, 0.12);
      await t.say([dez, "Who's in Green Bay?"], ['peltier', 'My son. He sells the kind that beep. I raised him.', { to: dez, after: 0.6 }]);
      advance('peltier', 2);
      if (k) walkingOff(s, a, 4.4, ['dez', "He's got six magnifying glasses in there. He can *read*."], ['me', 'I know he can.']);
      else walkingOff(s, a, 4.4, ['dez', 'He had ninety-four clocks and he said *when I have the time*.'], ['me', 'I heard him.']);
    },
    ['dez'],
  );
/** on the counter in front of him, or, where there is no counter, in his hand */
function envelope(s: Dir, a: Actor) {
  const l = room(s)?.letter;
  if (l) {
    l.show(true);
    return l.p.clone() as THREE.Vector3;
  }
  const y = a.pos.y + 1.0,
    p = V(a.pos.x + Math.sin(a.yaw) * 0.62, y, a.pos.z + Math.cos(a.yaw) * 0.62);
  if (!s.w.obj.peltier?.room) {
    hold(a, 'R', T.letter, { rx: 1.2 });
    return V(a.pos.x + Math.sin(a.yaw) * 0.2, y, a.pos.z + Math.cos(a.yaw) * 0.2);
  }
  s.w.obj.greenBay ??= thing(s.w, p, T.letter, a.yaw + Math.PI + 0.2);
  return p;
}

// ---------- Saturday
const four = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c;
      await t.say(
        ['me', 'Dez needs to know *exactly* what time it is. On Sunday.'],
        ['peltier', "Then he needs four. They won't agree. They never have."],
        ['me', 'What does he do then?'],
      );
      hold(a, 'R', T.watches, { rx: 1.1, y: -0.02, z: 0.06 });
      await t.say(['peltier', "He waits until one of them is right. That's the trade.", { g: 'offer', after: 0.5 }]);
      a.drop('R');
      setFlag('peltier.four');
      room(s)?.four?.show(false);
      if (flag('peltier.letter'))
        await t.say(
          ['peltier', 'I opened it. It was a photograph of a parking lot. With an arrow.', { after: 0.7 }],
          ['me', "What's the arrow?"],
          ['peltier', 'His window.', { after: 0.6 }],
        );
      await t.say(['me', "There's a number on the envelope."], ['peltier', "That's long distance.", { after: 0.3 }]);
      const k = await t.ask([flag('tierney.name') ? 'I know how. I did it already today.' : 'I know how. You dial a one.', 'You should call him.']);
      advance('peltier', 3);
      if (!k) {
        setFlag('peltier.called', 'toby');
        await t.say(['peltier', "The telephone's by the door. I'll be here. I'll be looking at the clocks."]);
        return follow(s, () => call(c));
      }
      setFlag('peltier.called', 'self');
      await t.say(
        ['peltier', 'And say what?'],
        ['me', 'What time it is.'],
        ['peltier', "He knows what time it is. It's all he does.", { after: 0.9 }],
        ['peltier', "...It's cheaper after midnight.", { after: 0.6 }],
      );
    },
    ['june'],
  );
const call = async (c: Ctx) => {
  await phone(c.s, { until: LUC, kind: 'desk', note: { text: 'Luc, Quartz Corner', number: LUC } } as any);
  await converse(
    c.s,
    c.a,
    scene(
      c,
      async (t) => {
        await t.hold('peltier', 1, { d: 1.15 });
        if (flag('luc.talked'))
          await t.say(['peltier', 'What did he say?'], ['me', 'He said you would.'], ['peltier', '...I would.', { g: 'nod', after: 0.7 }]);
        else {
          setFlag('peltier.called', 'self');
          await t.say(
            ['me', 'It was busy.'],
            ['peltier', "It's always busy. I wouldn't know.", { after: 0.9 }],
            ['peltier', "...It's cheaper after midnight."],
          );
        }
      },
      ['june'],
    ),
  );
};
type Say = (...l: [string, string, any?][]) => Promise<void>;
/** Luc, on a Saturday, in a shop full of things that beep. Nobody promises anything */
async function quartz(s: Dir, c?: { say?: Say; wait?: (n: number) => Promise<void> }) {
  const m = E.player.a!.id,
    say: Say =
      c?.say ||
      (async (...l) => {
        for (const [id, text, how] of l) await s.say(id === 'me' ? m : id, text, id === 'me' ? how : { radio: true, ...how });
      });
  A.sfx('beep', { v: 0.12 });
  await say(
    ['luc', 'Quartz Corner, this is Luc. Right to the second.'],
    ['me', m === 'toby' ? "Hello. My name is Toby Maki. I'm at your dad's." : "Hello. I'm at your dad's."],
    ['luc', '...Is he on the ladder?', { after: 0.3 }],
    ['me', "He's looking at it."],
    ['me', "There's ninety-four of them."],
    ['luc', 'He told me.'],
    ['me', 'He tells everybody.', { after: 0.6 }],
    ['luc', 'What time does he start?'],
    ['me', 'Two in the morning.'],
    ['luc', 'He would.', { after: 0.6 }],
  );
  setFlag('luc.talked');
}
listed(LUC, async (s: Dir, ...c: any[]) => {
  if (!flag('luc.talked')) return quartz(s, c[0]);
  const say: Say = c[0]?.say || (async (...l: any[]) => { for (const [id, t] of l) await s.say(id, t, { radio: true }); }); // prettier-ignore
  await say(['luc', 'Quartz Corner. ...Tell him I heard about the third step.']);
});
/** Sunday: four of them on one arm. `fourOn(s, s.get('dez'))` */
export function fourOn(s: Dir, a: Actor) {
  const e = a.B.J.loL,
    h = a.B.J.haL,
    r = 0.021 * a.look.h;
  wear(s, a, 'loL', 'four', (b) => {
    for (let i = 0; i < 4; i++) {
      const p = h.clone().lerp(e, 0.1 + i * 0.115);
      b.use(T.M.paint(), ['#3a2418', '#1c1c1e', '#7a4a2a', '#4a4a4a'][i]);
      b.cyl(p.x, p.y - 0.006, p.z, r + i * 0.0012, r + i * 0.0012, 0.012, 14);
      b.push()
        .t(p.x + r + 0.002, p.y, p.z)
        .rz(-Math.PI / 2);
      b.use(T.M.brass(), '#d8b45c').cyl(0, -0.002, 0, 0.0145, 0.0145, 0.006, 16);
      b.use(T.M.paint(), ['#f2ead6', '#e8ecec', '#e8d8a8', '#1f2a3a'][i]).cyl(0, 0.004, 0, 0.0122, 0.0122, 0.001, 16);
      b.pop();
    }
  });
}

neighbours(
  {
    id: 'peltier',
    name: 'Mr. Peltier',
    who: 'the watchmaker',
    job: 'Watches, clocks, repairs. The sign says "& Son." Nobody has painted over it.',
    look: {
      name: 'Armand Peltier',
      age: 71,
      h: 1.67,
      lod: 0.9,
      skin: '#e2b79c',
      eye: '#6b7a86',
      brow: '#d8d4ca',
      browT: 1.35,
      build: 0.94,
      belly: 0.012,
      sh: 0.94,
      nose: 1.24,
      jaw: 0.94,
      seed: 5111,
      hair: { s: 'bald', c: '#dcd8ce' },
      stache: '#dcd8ce',
      top: {
        p: waistcoat('#3a3234', '#2c2628', '#6a2430'),
        sp: garter('#efe9dc', '#4a1f28'),
        fit: 0.22,
        collar: 'shirt',
        collarC: '#f4efe4',
        hem: 0.03,
      },
      pants: { p: plain('#3a3634'), fit: 0.35 },
      shoes: { c: '#1f1815', t: 'shoe' },
    },
    c: '#c9b48a',
    p: 0.58,
    pace: 0.8,
    light: 'peltier',
    days: {
      mon: { at: 'peltier.counter', or: [-24.2, -19.1], yaw: 0, do: 'tinker' },
      wed: { at: 'peltier.counter', or: [-24.2, -19.1], yaw: 0, do: 'tinker' },
      fri: { at: [54.2, -17.4], yaw: 0.5, do: 'watch' },
      sat: { at: [-22.6, -18.4], yaw: 0.2, do: 'watch' },
      satdusk: { at: 'lanes.seat10', do: 'sit' },
      week: { at: 'peltier.door', or: [-25.4, -18.7], yaw: 0, do: 'watch' },
    },
    /* the glass he works with, pushed up on his forehead. He looks for it every morning */
    dress({ s, a }) {
      const H = headOf(a),
        r = H.hh * 0.4,
        y = H.y + H.hh * 0.3;
      wear(s, a, 'head', 'glass', (b) => {
        b.use(T.M.paint(), '#241c18');
        b.tube(
          Array.from({ length: 25 }, (_, i) => {
            const q = (i / 24) * Math.PI * 2;
            return [Math.sin(q) * r * 0.86, y - 0.03 * (1 - Math.cos(q)) * 0.5, Math.cos(q) * r * 1.02 + H.hh * 0.03];
          }),
          0.0035,
          5,
        );
        b.push()
          .t(H.hh * 0.13, y + 0.006, r * 1.06 + H.hh * 0.02)
          .rx(Math.PI / 2 - 0.35);
        b.use(T.M.paint(), '#1a1614').cyl(0, 0, 0, 0.017, 0.013, 0.03, 16);
        b.use(T.M.brass(), '#c8a24a').cyl(0, 0.028, 0, 0.0178, 0.0178, 0.005, 16);
        b.use(mat(null, { rough: 0.08 }), '#9fc0c8').sphere(0, 0.0325, 0, 0.0145, 0.004, 0.0145, 12, 6);
        b.pop();
      });
    },
    here(c) {
      const { s, day, a } = c;
      if (day === 'mon' && room(s)?.top) heard(c);
      else if (day === 'mon') offer(s, a, 'Go up the ladder', up(c), { on: () => flag('peltier.mon') && fav('peltier') < 1 });
      if (day === 'wed' && flag('peltier.letter') === undefined) envelope(s, a);
    },
    talk(c) {
      const n = fav('peltier'),
        me = asker(c);
      switch (c.day) {
        case 'mon':
          return n
            ? { after: 'Ninety-four. You can hear the difference.', again: 'You can hear it.' }
            : { talks: ninety(c), after: "It's only the one. Ninety-three is plenty. I tell myself.", again: 'Ninety-three.' };
        case 'wed':
          return {
            talks: n < 2 ? [green(c)] : [],
            after: 'They all say the same thing. Late. Late. Late.',
            again: flag('peltier.letter') === 'read' ? "It isn't the reading." : 'When I have the time.',
          };
        case 'fri':
          if (me === 'vic') return { after: 'About two hours and ten minutes.', again: 'Two hours and nine.' };
          return {
            talks:
              me === 'wren'
                ? once(c, 'peltier.wren', async (t) => {
                    await t.say(['peltier', "You're late.", { after: 0.3 }], ['me', 'Yes. A bit.', { after: 0.5 }]);
                    await t.hold('peltier', 1.3);
                    await t.say(['peltier', "...I beg your pardon, miss. I don't know why I said that.", { e: 'worried' }]);
                  })
                : [],
            after: "That one up there's four minutes slow. I've written to them.",
            again: 'Twice, I wrote.',
          };
        case 'sat':
          return {
            talks: n < 3 ? [four(c)] : [],
            after: "Sunday. Two in the morning. I'll have the kettle on. For the hour.",
            again: 'Two in the morning.',
          };
        case 'satdusk':
          return { after: "Seven o'clock, the card said. I've got three watches on. Which seven?", again: 'Which seven?' };
        case 'week':
          return n >= 3
            ? { after: 'Ninety-three. One of them was right already.', again: 'It took no time at all.' }
            : { after: 'Ninety-four. By hand. It took me the hour.', again: 'The whole hour.' };
      }
      return null;
    },
  },
  {
    id: 'luc',
    name: 'Luc Peltier',
    who: 'the son',
    job: 'Son.',
    look: {
      name: 'Luc Peltier',
      age: 28,
      h: 1.79,
      lod: 0.8,
      skin: '#e2b79c',
      eye: '#6b7a86',
      browT: 1.25,
      build: 0.98,
      nose: 1.2,
      seed: 5112,
      hair: { s: 'side', c: '#4a3222' },
      top: { p: plain('#e8e4da'), fit: 0.35, collar: 'crew', collarC: '#e8e4da', hem: 0.02 },
      jacket: {
        p: blocks('#2a7a78', '#5a3a7a', '#e8b23a'),
        sp: plain('#2a7a78'),
        fit: 0.9,
        open: 0.4,
        collar: 'stand',
        collarC: '#5a3a7a',
        hem: 0.02,
      },
      pants: { p: plain('#8a8478'), fit: 0.4 },
      shoes: { c: '#e8e4da', sole: '#c8c4ba', t: 'sneaker' },
    },
    c: '#b8d0c8',
    p: 0.76,
    /* at the second bench, which has been his all along */
    days: { week: { at: 'peltier.luc', or: [-23.0, -18.8], do: 'tinker' } },
    here({ s, a }) {
      if (fav('peltier') < 3) return a.remove();
      /* his lamp is on, and his apron is off its hook */
      room(s)?.home?.(true);
    },
    talk: () =>
      fav('peltier') < 3
        ? null
        : {
            after: [
              flag('luc.talked')
                ? 'Some kid called me up. He said ninety-four, as if I could forget.'
                : 'He called me at ten past midnight. He asked me what time it was.',
              "He gave me the one off his own wrist. It's slow.",
            ],
            again: "It's four minutes slow. I'm keeping it.",
          },
  },
);
remembers('peltier', 1976, ['peltier', 'He did the "& Son" for nothing.'], ['peltier', 'Luc was two days old.', { after: 0.6 }]);
LIGHTS.peltier = {
  order: 37,
  story: 'peltier',
  full: 3,
  line: (n = fav('peltier')) => (n >= 3 ? 'Peltier and Son.' : "Peltier's. The window's lit. What time have you got?"),
  then: (n = fav('peltier')) => (n >= 3 ? [['peltier', '...Yes. Both.']] : []),
};

// What you can touch under the town hall. Any scene may call `archiveLife(s)` once the level is open.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { inspect } from '../../story/kit';
import { A } from '../../core/audio';
import { BELLS, hz } from '../../core/sound';
import { E } from '../../core/engine';
import { halo } from '../../gfx/fx';
import { clamp, damp, V } from '../../core/util';
import { remarks, tinyMoth, touch } from '../works/kit';
import type { ArchiveV } from './paper';
type Says = [string, string, any?][];
/** what each of them says over an open box */
const IN: Record<number, Record<string, Says>> = {
  1963: {
    ada: [
      ['ada', 'Nobody ever found out a name.'],
      ['ada', 'A pair of boots, and *anywhere*.'],
    ],
    june: [
      ['june', 'She was hitchhiking.'],
      ['june', "They're the same size as *mine*."],
    ],
    dez: [['dez', '"Anywhere." She wrote over it twice, so people could read it in the dark.']],
    wren: [['wren', 'She put them side by side. They do that when they think they are *home*.']],
    '*': [['*', 'Boots, and a sign. Nothing else.']],
  },
  1971: {
    ada: [
      ['ada', '...There is no battery in that.'],
      ['ada', "There hasn't been a battery in that for *fifteen years*."],
    ],
    june: [['june', "...It's not hooked up to *anything*."]],
    dez: [
      ['dez', 'No battery. No antenna. No car.'],
      ['dez', "I'm going to close the lid now."],
    ],
    wren: [['wren', 'It only wanted to finish the song.']],
    '*': [['*', 'It was playing when they found the car.']],
  },
  1976: {
    ada: [
      ['ada', "My first one. I'd had the badge nine days."],
      ['ada', "Side by side. Like outside somebody's *door*."],
    ],
    june: [['june', 'The laces are tied. You take them off *before* you go in.']],
    dez: [
      ['dez', 'If you fall in, your shoes are *on*.'],
      ['dez', 'Nobody ever wrote that down?'],
    ],
    wren: [['wren', "My mother would say, not on my clean floor. So you'd take them off."]],
    '*': [['*', 'One pair of sneakers. There is red paint on the toes.']],
  },
};
const LAST: Record<string, Says> = {
  ada: [
    ['ada', 'Shoes, white.'],
    ['ada', "That one stays shut. Ray asked me. I'd have asked me too."],
  ],
  june: [
    ['june', '"Shoes, white."'],
    ['june', '...Not that one. Not *today*.'],
  ],
  dez: [['dez', "That's June's mom. I'm not touching that."]],
  wren: [['wren', 'June looked at this one. Then she looked at the floor for a while.']],
  '*': [['*', '1984. Shoes, white.']],
};
const mine = (l: Record<string, Says>, id: string): Says => (l[id] || l['*']).map(([i, t, q]) => [i === '*' ? id : i, t, q]);
/** Things to do here that never block a scene. Returns a function that puts them all away. */
export function archiveLife(s: Dir) {
  const w = s.w,
    O = w.obj,
    v = O.v as ArchiveV,
    { add, l: off, off: away } = touch(s),
    me = () => E.player.a?.id || 'ada',
    open = () => O.gateDoor.k > 0.5;
  // ---- the town they drowned, by night
  {
    const moth = tinyMoth(w, O.modelLamp.clone(), 0.055, 0.0105),
      talk = remarks(s, {
        ada: ['Still works. Goodnight, everybody.', "...There's a moth in there. That glass has been shut since '61."],
        june: ['Somebody made *lights* for them. For all of them.', "There's a moth in there. How did it get *in*?"],
        dez: [
          'One switch, forty houses. Whoever did this soldered for a *year*.',
          'There is a moth inside the sealed glass. ...I counted the screws.',
        ],
        wren: ["That's my window. The one that's last.", 'A moth. Then that one is a *real* lamp.'],
        toby: ['Is there a train?', 'There should be a train.'],
        '*': ['Would you look at that.', 'There is a moth in there.'],
      });
    let on = false,
      k = 0;
    const wire = s.hook((dt) => {
      const t = E.t;
      k = damp(k, on ? 1 : 0, on ? 1.4 : 5, dt);
      /* old wiring thinks about it for a moment */
      O.leds.set(5, k * (k < 0.8 && Math.sin(t * 47) * Math.sin(t * 19) > 0.55 ? 0.35 : 1));
      moth.on(k > 0.8);
    });
    off.push(() => (wire(), O.leds.set(5, 0), moth.on(false)));
    add(
      O.townBtn,
      () => (on ? 'Let them sleep' : 'Press the button'),
      async () => {
        A.sfx('button', { v: 0.6, p: O.townBtn });
        on = !on;
        if (!on) return;
        A.sfx('relay', { v: 0.25, p: O.townBtn });
        await s.wait(1.8);
        await talk();
      },
      { id: 'archive town', r: 1.35 },
    );
  }
  // ---- thirty-six boxes. Three open
  if (v !== 'after') {
    for (const y of [1963, 1971, 1976]) {
      const B = O.boxes[y];
      add(
        B.p,
        `Open the ${y} box`,
        async () => {
          B.open();
          await s.wait(0.85);
          let song: any = null;
          if (y === 1971) {
            await s.wait(0.5);
            A.sfx('static', { v: 0.14, p: B.p });
            song = A.song('harbor', { p: B.p, v: 0.5, small: true });
            await s.wait(2.3);
            song.stop(0.03);
            A.sfx('click', { v: 0.3, p: B.p });
            await s.wait(0.6);
          }
          const p = B.p.clone().add(V(0, 0.04, -0.06));
          await inspect(s, p, mine(IN[y], me()), { d: 0.78, h: 0.42, ang: 0.12, fov: 40 });
          B.close();
          await s.wait(0.5);
        },
        { id: 'archive box ' + y, r: 1.0 },
      );
    }
    add(
      V(6.545, 0.6, -4.62),
      'Open the 1984 box',
      () => inspect(s, V(6.545, 0.55, -4.75), mine(LAST, me()), { d: 0.8, h: 0.3, ang: 0.05, fov: 36 }),
      { id: 'archive box 1984', r: 1.0 },
    );
    add(
      V(4.95, 0.62, -4.1),
      'Look at the flat box',
      () =>
        inspect(
          s,
          V(4.78, 0.56, -4.25),
          mine(
            {
              ada: [
                ['ada', 'Mrs. Kivela orders one every September.'],
                ['ada', 'I never told her what for. She never asked.'],
              ],
              june: [['june', "It's new. There's nothing on the label *yet*."]],
              dez: [['dez', 'Thirty-six boxes on a shelf for forty-eight. Somebody planned ahead.']],
              wren: [['wren', "This one's empty. Can it stay that way?"]],
              '*': [['*', 'A new box, still flat. And a red pen.']],
            },
            me(),
          ),
          { d: 0.85, h: 0.35, ang: 0.2, fov: 40 },
        ),
      { id: 'archive flat', r: 0.95 },
    );
  }
  // ---- please sign in
  add(
    O.signin,
    'Read the sign-in sheet',
    async () => {
      await s.doc({
        kind: 'hand',
        title: 'Please sign in',
        body: [
          'Oct 83. A. Virtanen. *Same.*',
          'Mar 84. E. Kivela. *Dusting.*',
          'Oct 84. A. Virtanen.',
          'Oct 84. A. Virtanen.',
          'Oct 84. A. Virtanen.',
          'Oct 85. A. Virtanen. *Same.*',
          'Jun 86. Toby Maki, 9. *Washroom?*',
          'Jun 86. E. Kivela. *Upstairs, dear.*',
          v === 'four' ? 'Oct 86. A. Virtanen.' : 'Oct 86. A. Virtanen. *Same.*',
          ...(v === 'four' ? [] : ['Oct 86. W. Calloway. *Ada.*']),
        ],
      });
      await remarks(s, {
        ada: ['Seven years, and I am the only one with a *hobby*.'],
        june: ["She came down three times that October. She didn't write what for."],
        dez: ['It is ninety percent the Chief and one kid who needed the washroom.'],
        wren: v === 'four' ? ["There's a pencil on a string. In case somebody *comes*."] : ["That's me. It says who I came for."],
      })();
    },
    { id: 'archive signin', r: 1.2 },
  );
  // ---- the bucket. It says not to
  add(
    O.bucket.p,
    'Move the bucket',
    async () => {
      O.bucket.move();
      await s.wait(3.4);
      A.sfx('drip', { v: 0.4, r: 0.6, p: O.bucket.p });
      await bucket();
    },
    { id: 'archive bucket', r: 1.15 },
  );
  const bucket = remarks(s, {
    ada: ["It says don't. Every year I do it anyway.", 'It *follows* the bucket.', 'Fine. You win.'],
    june: ['The drip moved. It *moved*.', 'Okay. That is just rude.', 'Dad would love this pipe.'],
    dez: ['Water finds the lowest point. This water finds the *bucket*.', 'I want it noted that I tried.'],
    wren: ['Maybe it likes the sound.'],
    '*': ['It did say not to.'],
  });
  // ---- there is a shape under a sheet, taller than a child
  add(
    O.sheet.p,
    () => (O.sheet.lifted ? 'Cover it up again' : 'Lift the sheet'),
    async () => {
      if (O.sheet.lifted) return O.sheet.cover();
      O.sheet.lift();
      await s.wait(0.6);
      await inspect(
        s,
        O.fishP,
        mine(
          {
            ada: [
              ['ada', 'I was *inside* that. Smelt Days, 1962. I was twenty-two.'],
              ['ada', 'It was ninety degrees. I won.', { e: 'smirk' }],
            ],
            june: [
              ['june', "It's a fish. It's a fish with a *crown*."],
              ['june', 'There are arm holes. Somebody wore that. On *purpose*.'],
            ],
            dez: [['dez', 'I have a lot of questions, and I am going to ask none of them.']],
            wren: [['wren', 'We had a smelt queen too. She was a *girl*, though.']],
            toby: [['toby', 'Can I have it?']],
            '*': [['*', 'Well. That is a fish.']],
          },
          me(),
        ),
        { d: 1.7, h: 0.12, ang: 0.25, fov: 44 },
      );
    },
    { id: 'archive sheet', r: 1.35 },
  );
  // ---- along the street side: what the town cannot throw away
  add(
    O.boothAt,
    'Look behind the curtain',
    async () => {
      O.booth.open();
      await s.wait(0.55);
      await inspect(
        s,
        V(6.7, 1.12, 0.33),
        mine(
          {
            ada: [['ada', "Take your time, ma'am."]],
            june: [['june', "There's a *cow* in there. She's been in there a while."]],
            dez: [['dez', "It's a secret ballot. I saw *nothing*."]],
            wren: [['wren', 'Oh! I beg your pardon.', { e: 'surprised' }]],
            toby: [['toby', '*Moo.*']],
            '*': [['*', 'There is a cow in there.']],
          },
          me(),
        ),
        { d: 1.35, h: 0.1, ang: 0.12, fov: 40 },
      );
      O.booth.close();
      await s.wait(0.3);
      A.sfx('clank', { v: 0.25, r: 1.6, p: O.boothAt });
    },
    { id: 'archive booth', r: 1.05 },
  );
  add(
    O.mayors,
    'Look at the mayors',
    remarks(s, {
      ada: ['That one hung over my desk until 1977. He *watched*.', 'The one on his head is there because I put him there.'],
      june: ["One of them's upside down. I don't think that's an *accident*."],
      dez: ['Four mayors and one mustache. They must have passed it *down*.'],
      wren: ['I know him! He gave me a spelling prize. He spelled my name wrong.'],
      '*': ['No wall wants them. Poor men.'],
    }),
    { id: 'archive mayors', r: 1.3 },
  );
  {
    const talk = remarks(s, {
      ada: ['First ticket I ever wrote was for this one. It was to my *mother*.', 'She paid it, too. She made me *watch*.'],
      june: ['It took my penny. It took my penny and *nothing happened*.', 'So it still works.'],
      dez: ['Expired. Since 1968. That is one *big* ticket.'],
      wren: ['What is it for?', 'You had to pay for standing *still?*'],
      '*': ['It took the penny. Of course it did.'],
    });
    add(
      O.meter,
      'Put in a penny',
      async () => {
        A.sfx('coin', { v: 0.5, p: O.meter });
        await s.wait(0.5);
        A.sfx('ratchet', { v: 0.45, r: 0.8, p: O.meter });
        await s.wait(0.9);
        A.sfx('clunk', { v: 0.3, r: 1.3, p: O.meter });
        await talk();
      },
      { id: 'archive meter', r: 1.05 },
    );
  }
  add(
    O.seal,
    'Look at the town seal',
    () =>
      inspect(
        s,
        O.seal,
        mine(
          {
            ada: [
              ['ada', '"Michagan."'],
              ['ada', 'Forty dollars, and he would not take it back.'],
            ],
            june: [['june', 'Wait. *Wait*. They spelled it wrong.', { e: 'smirk' }]],
            dez: [['dez', '"To higher ground." In the great state of *Michagan*.']],
            wren: [['wren', 'There is an A in it that does not belong. I know how that *feels*.']],
            '*': [['*', 'Somebody should have read that before they painted it.']],
          },
          me(),
        ),
        { d: 1.35, h: 0.03, ang: 0.1, fov: 40 },
      ),
    { id: 'archive seal', r: 1.25 },
  );
  add(
    O.pavement.clone().setY(1.6),
    'Look out of the window',
    remarks(s, {
      ada: ["You only get shoes. After a while that's *enough*."],
      june: ['Feet. The whole town is just *feet* from here.'],
      dez: ['One good rain and this is an aquarium.'],
      wren: ['Everybody has got new *shoes*.'],
      '*': ['Leaves. And somebody going home.'],
    }),
    { id: 'archive window', r: 1.25 },
  );
  // ---- the lamp over the map has a chain, and the heater has a temper
  add(
    O.mapSw,
    'Pull the chain',
    () => {
      A.sfx('pull', { v: 0.5, p: O.mapSw });
      O.mapL.on = !O.mapL.on;
    },
    { id: 'archive chain', r: 1.1 },
  );
  add(
    O.heater.p.clone().setY(0.4),
    () => (O.heater.on ? 'Turn the heater down' : 'Kick the heater'),
    async () => {
      const on = (O.heater.on = !O.heater.on);
      A.sfx(on ? 'thud' : 'click', { v: on ? 0.35 : 0.4, r: 1.5, p: O.heater.p });
      if (on) await remarks(s, { ada: ['It only listens to *boots*.'], '*': [] })();
    },
    { id: 'archive heater', r: 0.95 },
  );
  off.push(
    s.hook(() => {
      /* nothing in the cage can be reached through the wire */
      const k = open();
      for (const i of w.inter) if (i.id.startsWith('archive box') || i.id === 'archive flat') i.r = k ? 1.0 : 0;
    }),
  );
  return away;
}
/** The statement goes back where it came from: drawer out, the sheet in, drawer shut. About three seconds. */
export async function fileStatement(s: Dir) {
  const D = s.w.obj.drawer;
  D.open();
  await s.wait(1.1);
  A.sfx('paper', { v: 0.5, p: D.p });
  D.file(true);
  await s.wait(1.1);
  D.close();
  await s.wait(0.7);
}
/**
 * The bare bulb begins to sing the five notes, and swells with each of them. It goes on until you call what comes back.
 * answer: first the bells, very deep and very far away, and then the bulb. n: only so many times.
 */
export function bulbSings(s: Dir, o: { v?: number; answer?: boolean; n?: number; gap?: number } = {}) {
  const w = s.w,
    l = w.obj.bulb,
    p = w.obj.bulbP as THREE.Vector3,
    AT = [0, 0.72, 1.08, 1.8, 2.16],
    lead = o.answer ? 2.9 : 0.15,
    len = lead + 2.16 + (o.gap ?? 2.6),
    i0 = l.i,
    h = halo('#ffd8a0', 0.75, 0);
  h.position.copy(p);
  w.scene.add(h);
  let T = 0,
    was = -1,
    n = 0,
    up = 0;
  const note = (k: number, far: boolean) => {
    if (!A.c) return;
    const t = A.c.currentTime + 0.01,
      f = hz(BELLS[k]);
    if (far) return void A.osc(A.node({ v: 0.5 * (o.v ?? 1), rev: 0.9 } as any), t, f / 4, 1.7, 0.32, { a: 0.03, to: f / 4.02 });
    const d = A.node({ p, v: 0.55 * (o.v ?? 1), rev: 0.35 } as any),
      L = k === 4 ? 2.2 : 0.95;
    A.osc(d, t, f, L, 0.16, { a: 0.09, vib: 9, vf: 5.2 });
    A.osc(d, t, f * 2.003, L * 0.8, 0.045, { a: 0.12, vib: 14, vf: 6.1 });
    A.osc(d, t, f * 3.01, L * 0.4, 0.014, { a: 0.05 });
  };
  const off = s.hook((dt) => {
    const a = T;
    T += dt;
    for (let k = 0; k < 5; k++) {
      const b = lead + AT[k],
        q = AT[k] + 0.1;
      if (o.answer && a < q && T >= q) note(k, true);
      if (a < b && T >= b) {
        note(k, false);
        was = T;
      }
    }
    if (T > len) {
      T = 0;
      was = -9;
      if (o.n && ++n >= o.n) return stop();
    }
    up = damp(up, clamp(1 - (T - was) / 0.75), 9, dt);
    l.i = i0 * (1 + 0.55 * up);
    h.material.opacity = 0.5 * up * l.v;
  });
  const stop = () => {
    off();
    l.i = i0;
    h.removeFromParent();
  };
  return stop;
}

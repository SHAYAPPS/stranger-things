// What you can do in the History Room and never have to. Any scene that plays here calls museumLife(s) once; museumCards(s) lets you read the cards.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI } from '../../core/util';
import type { Actor } from '../../actors/actor';
import { knit, LOCALS, plain, VOICE } from '../../actors/cast';
import { WORK } from '../../actors/work';
import type { Dir } from '../../story/director';
import { sides } from '../school/side';
import { BOOK, type Case, CASES, MOVED } from './cases';
/** the names of everything here, for `not` */
export type MuseumThing = 'school' | 'rope' | 'lake' | 'book' | 'type' | 'till' | 'photo' | 'map' | 'ham';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/* what she looks and sounds like until src/play/folk says so itself */
LOCALS.kivela ??= {
  name: 'Mrs. Kivela',
  age: 79,
  seed: 7913,
  h: 1.48,
  lod: 0.7,
  fem: 0.75,
  build: 0.98,
  sh: 0.9,
  skin: '#ecc8b2',
  blush: '#d08a7a',
  eye: '#6a8a96',
  brow: '#d8d4ca',
  nose: 1.12,
  jaw: 0.92,
  lips: '#b8605a',
  hair: { s: 'bun', c: '#eceae4', c2: '#d8d5cc' },
  glasses: { c: '#8a5a3a' },
  top: { p: plain('#33405a'), fit: 0.35, collar: 'crew', collarC: '#e8e0cc', hem: -0.05 },
  jacket: { p: knit('#6e5a3c', '#54432c', '#6e5a3c'), sp: plain('#6e5a3c'), fit: 1.25, open: 0.44, collar: 'none', hem: -0.22, edge: '#54432c' },
  skirt: { p: plain('#33405a'), len: 0.27, flare: 0.05 },
  pants: { p: plain('#b8a890', 0.1), fit: 0.05 },
  shoes: { c: '#4a3428', t: 'shoe' },
};
VOICE.kivela ??= { n: 'Mrs. Kivela', c: '#d8c8d8', p: 0.86 };
/** Mrs. Kivela, at her typewriter */
export function museumStaff(s: Dir, o: { not?: string[]; at?: string } = {}) {
  const r: Record<string, Actor> = {};
  if (!o.not?.includes('kivela')) {
    const a = (r.kivela = s.actor('kivela', o.at || 'kivela'));
    if (!o.at) {
      a.busy(WORK.type ? 'type' : 'write');
      a.an.mode = 'sit';
      a.an.seat = 0.5;
      a.ground = false;
    }
  }
  return r;
}
/** a close look at one card, and what the one who is played says to it */
export async function readCard(s: Dir, id: string, lines?: string[]) {
  const w = s.w,
    k = CASES.find((q) => q.id === id)!,
    a = E.player.a,
    c = V(...k.card),
    t = V(...k.at),
    n = V(Math.sin(k.yaw), 0, Math.cos(k.yaw)),
    /* cards that lie down are read from above */ up = k.tilt > 1 ? 0.42 : 0.16 + 0.1 * k.tilt,
    d = k.tilt > 1 ? 0.3 : 0.62,
    from = c
      .clone()
      .addScaledVector(n, d)
      .setY(c.y + up),
    ls = lines || (a?.id === 'wren' && w.obj.cards.ok(id) ? [] : a?.id === 'wren' ? k.wren : []);
  a?.face(Math.atan2(t.x - a.pos.x, t.z - a.pos.z));
  await s.cut(async () => {
    s.shot({
      from,
      to: from
        .clone()
        .addScaledVector(n, 0.1)
        .setY(from.y + 0.04),
      look: c.clone().lerp(t, 0.16),
      lookTo: c.clone().lerp(t, 0.5),
      fov: 30,
      fovTo: 40,
      dur: 6,
      dof: 0.35,
      range: 1.2,
      glow: 0.35,
    });
    await s.wait(1.5 + w.obj.cards.get(id).join(' ').length * 0.03);
    for (const l of ls) await s.say(a!.id, l);
    await s.wait(0.2);
  });
}
/** every card in the room can be read once. `not`: cases the scene uses itself; `on` hears which one it was and how many there have been */
export function museumCards(s: Dir, o: { not?: string[]; on?: (k: Case, n: number) => void } = {}) {
  const { add, off } = sides<string>(s, 'card', o.not);
  let n = 0;
  for (const k of CASES)
    add(
      k.id,
      [k.card[0], k.card[1] + 0.05, k.card[2]],
      'Read the card',
      async () => {
        await readCard(s, k.id);
        o.on?.(k, ++n);
      },
      1,
      { r: 1.45 },
    );
  return off;
}
export function museumLife(
  s: Dir,
  o: {
    /** leave these out, because the scene uses them itself */ not?: MuseumThing[];
    /** false: the second shoe stays where it is, until the scene calls `w.obj.rope.other()` */ shoe?: boolean;
  } = {},
) {
  const w = s.w,
    q = w.obj,
    { add, say, who, turn, keep, off } = sides<MuseumThing>(s, 'museum', o.not),
    /** a shot of something, for as long as it takes */
    look = (from: number[], at: THREE.Vector3 | number[], f: () => Promise<void>, e: any = {}) =>
      s.cut(async () => {
        s.shot({ from, look: at, fov: 34, dur: 12, dof: 0.5, range: 1, ...e });
        await f();
      });
  // ---- press for school
  add(
    'school',
    [q.school.at.x, q.school.at.y, q.school.at.z],
    'Press for school',
    async (n) => {
      turn(PI);
      A.sfx('button');
      await s.wait(0.25);
      q.school.press(n ? 26 : 34);
      A.sfx('tubeon', { p: q.school.at, v: 0.6 });
      const hum = s.loop('whir', { p: q.school.heads[0], v: 0.28 });
      if (q.school.solved) {
        await s.wait(1.6);
        await say({
          wren: ["He's got nothing to say. He *looks* pleased, though."],
          june: ['Good work, Howard.'],
          dez: ['He is satisfied.'],
          toby: ['Hi, Howard.'],
        });
        return hum.stop(0.6);
      }
      await s.wait(2.6);
      if (!n)
        await say({
          wren: ["Howard's got his hand up."],
          june: ["He's been asking since 1968."],
          dez: ['He would like to say something.'],
          toby: ['He needs the bathroom.'],
        });
      else {
        await say({
          wren: ['Fifty-*six*, Howard.'],
          june: ['Fifty-six. Put your hand down, Howard.'],
          dez: ['Seven times eight is fifty-six. ...*Thank* you, Howard.'],
          toby: ['You can go, Howard.'],
        });
        await s.wait(0.7);
        q.school.howard(0);
        await s.wait(1.6);
        await say({ wren: ['...He only wanted somebody to *say* it.'] });
      }
      hum.stop(0.8);
    },
    2,
  );
  // ---- please do not
  if (!o.not?.includes('rope')) {
    q.rope.onShoe = (i: number, k: number) => A.sfx('thud', { p: q.rope.shoes[i].position, v: 0.8 * k });
    keep(() => (q.rope.onShoe = null));
  }
  add(
    'rope',
    [q.rope.at.x, 1.15, q.rope.at.z],
    'Pull the rope',
    async (n) => {
      const a = E.player.a!,
        hold = (y: number) => (a.an.reach.R = V(q.rope.at.x, y, q.rope.at.z));
      a.face(Math.atan2(q.rope.at.x - a.pos.x, q.rope.at.z - a.pos.z));
      hold(1.35);
      await s.wait(0.45);
      A.sfx('rope', { p: q.rope.at });
      q.rope.pull();
      hold(1.05);
      await s.wait(0.35);
      a.an.reach = {};
      await s.wait(0.55);
      A.sfx(n ? 'creak' : 'clunk', { p: V(q.rope.at.x, 4, q.rope.at.z), v: 0.8 });
      if (n)
        return say({ wren: ["That's all it does."], june: ['Nothing. ...Good.'], dez: ['Once was enough. It is *empty* now.'], toby: ['Come on.'] });
      a.lookAt(V(q.rope.at.x, 3.1, q.rope.at.z));
      await s.until(() => q.rope.shoes[0].visible);
      await s.wait(0.9);
      a.lookAt(q.rope.shoes[0].position);
      await s.wait(0.9);
      await say({ wren: ['...I only *touched* it.'], june: ['It said *please*, too.'], dez: ['That is a shoe.'], toby: ['Can I keep it?'] });
      a.lookAt(null);
      if (o.shoe === false) return;
      /* everybody waits for the other one, and then nobody does */
      let t = 21;
      const stop = s.hook((dt) => {
        if (s.modal || (t -= dt) > 0) return;
        stop();
        q.rope.other();
        s.bg(
          (async () => {
            await s.wait(1.5);
            await say({
              wren: ["That's the pair, then."],
              june: ['*There* it is.'],
              dez: ['I had been wondering.'],
              toby: ['Now I can *wear* them.'],
            });
          })(),
        );
      });
      keep(stop);
    },
    2,
    { r: 1.3 },
  );
  // ---- turn to make the lake
  add(
    'lake',
    [q.lake.at.x + 0.05, q.lake.at.y, q.lake.at.z],
    'Turn the wheel',
    async (n) => {
      const a = E.player.a!,
        T = q.lake.town as THREE.Vector3;
      a.face(-PI / 2);
      if (q.lake.down) {
        q.lake.turn(false);
        A.sfx('crank', { p: q.lake.at });
        await s.wait(1.1);
        await say(
          { wren: ['Up you come.'], june: ['Everybody out.'], dez: ['Dry again. That took thirty-five years.'], toby: ['*Unlake*.'] },
          n >> 1,
        );
        await s.until(() => !q.lake.moving);
        return;
      }
      q.lake.turn(true);
      await s.cut(async () => {
        s.shot({ from: [5.35, 1.62, 1.5], to: [4.5, 1.5, 1.75], look: [3.2, 1.2, 0.3], lookTo: T, fov: 46, fovTo: 32, dur: 9, dof: 0.35, range: 2 });
        const cr = s.hook(
          ((t) => (dt: number) => {
            if ((t -= dt) < 0 && q.lake.moving) {
              t = 0.62;
              A.sfx('crank', { p: q.lake.at, v: 0.5 });
            }
          })(0),
        );
        await s.until(() => !q.lake.moving);
        cr();
        A.sfx('pat', { p: T, v: 0.4 });
        await s.until(() => q.lake.lights >= 1);
        if (n || q.day === 'after') {
          await s.wait(1.4);
          return;
        }
        await s.wait(0.5);
        await say({
          wren: ["That's not how it went. ...It was *louder*."],
          june: ['It has lights. He put *lights* in.'],
          dez: ['The lights are not on the card.'],
          toby: ['Do it again.'],
        });
        s.shot({ from: [3.35, 1.32, 1.05], to: [3.12, 1.17, 0.72], look: q.lake.missing, fov: 30, fovTo: 24, dur: 6, dof: 0.6, range: 0.6 });
        await s.until(() => q.lake.odd);
        await s.wait(1.2);
        await say({
          wren: ["That's our gate."],
          june: ["There's a light where there isn't a house."],
          dez: ['One lamp too many. Or one house too few.'],
          toby: ['Somebody forgot a house.'],
        });
        await say({ wren: ["Where's the *rest* of it?"] });
        await s.wait(0.8);
      });
    },
    4,
  );
  // ---- the visitors' book
  add('book', [q.book.at.x, 0.85, q.book.at.z], "Read the visitors' book", async () => {
    turn(0);
    A.sfx('page');
    await s.doc({ kind: 'hand', title: 'Visitors', date: '1985 and 1986', body: BOOK.map(([a, b]) => (b ? `*${a}:* ${b}` : `*${a}*`)) });
    const me = ({ wren: 'W. Calloway', dez: 'D. Whitlock', june: 'J. Maki', toby: 'TOBY' } as Record<string, string>)[who()];
    if (!me) return;
    await look(
      [q.book.at.x + 0.14, 1.2, q.book.at.z - 0.42],
      [q.book.at.x - 0.02, q.book.at.y, q.book.at.z + 0.02],
      async () => {
        await s.wait(0.5);
        A.sfx('write', { p: q.book.at });
        await s.wait(0.8);
        q.book.sign(me);
        await s.wait(0.6);
        await say({
          wren: ['What do they want for the last bit? ...*Some of it is mine.*'],
          june: ["*I only came in to get warm.* It's true."],
          dez: ['*Nine out of ten labels need work.*'],
          toby: ['*There is a shoe.*'],
        });
        await s.wait(0.4);
      },
      { to: [q.book.at.x + 0.08, 1.12, q.book.at.z - 0.34], range: 0.5 },
    );
  });
  // ---- the machine with the jumping e
  add('type', [7.94, 0.95, 3.3], 'Type a card', async () => {
    const a = E.player.a!,
      t = (
        {
          wren: ['GIRL, 12.', 'Not for sale.', 'Please do not dust.'],
          dez: ['BOY, 12.', 'He has read', 'every one of these.'],
          june: ['PLEASE DO NOT', 'write PLEASE DO NOT.'],
          toby: ['THE HAM IS FAKE.', 'I checked.'],
        } as Record<string, string[]>
      )[who()] || ['TEST.'];
    a.face(PI);
    await look(
      [8.14, 1.3, 3.36],
      [7.92, 1.0, 2.82],
      async () => {
        q.type.set(t, 0);
        A.sfx('carriage', { p: q.type.at });
        await s.wait(0.5);
        for (const l of t) {
          for (const c of l) {
            q.type.step();
            if (c !== ' ') A.sfx('type', { p: q.type.at, v: 0.7 });
            await s.wait(c === ' ' ? 0.05 : 0.075);
          }
          A.sfx('typebell', { p: q.type.at, v: 0.6 });
          await s.wait(0.22);
        }
        await s.wait(0.5);
        await say({
          wren: ['The *e* jumps. ...I like it.'],
          june: ['There.'],
          dez: ['The *e* is a millimeter high. All of them. She must know.'],
          toby: ['That should be *up*.'],
        });
        await s.wait(0.5);
      },
      { to: [8.08, 1.2, 3.22], range: 0.45, fov: 32 },
    );
  });
  // ---- everything cost a nickel
  add('till', [q.till.at.x, 1.15, q.till.at.z + 0.12], 'Open the till', async () => {
    turn(PI);
    A.sfx('till', { p: q.till.at });
    q.till.open();
    await s.wait(1.0);
    const n = q.till.note as THREE.Vector3;
    await look(
      [n.x - 0.06, n.y + 0.42, n.z + 0.3],
      n,
      async () => {
        await s.wait(1.4);
        await say({
          wren: ['...I was *going* to.'],
          june: ['*W. Calloway.* She owed them a licorice whip.'],
          dez: ['With interest that would be about nine whips.'],
          toby: ['One whip. Thirty-five years. *Wow*.'],
        });
        await s.wait(0.4);
      },
      { to: [n.x - 0.04, n.y + 0.34, n.z + 0.22], range: 0.4, fov: 30 },
    );
    A.sfx('tillshut', { p: q.till.at });
    q.till.open(false);
  });
  // ---- thirteen faces, twelve names
  add('photo', [0.12, 1.25, q.photo.at.z], 'Look at the class', async () => {
    turn(-PI / 2);
    const f = (i: number) => q.photo.face(i) as THREE.Vector3,
      go = (i: number, d = 0.36) => {
        const p = f(i);
        s.shot({ from: [p.x + d, p.y + 0.02, p.z], to: [p.x + d * 0.9, p.y, p.z], look: p, fov: 26, dur: 6, dof: 0.25, range: 0.4 });
      };
    await s.cut(async () => {
      s.shot({ from: [1.5, 1.56, q.photo.at.z + 0.1], to: [1.2, 1.55, q.photo.at.z], look: q.photo.at, fov: 38, dur: 7, dof: 0.2 });
      await s.wait(1.1);
      if (who() === 'wren') {
        go(0);
        await s.wait(0.6);
        await s.say('wren', "There's Ada. She'd just been *told* about the ribbon.");
        go(3);
        await s.wait(0.5);
        await s.say('wren', 'Donny Harju. You can tell by the nose. You could tell from *Canada*.');
        go(MOVED, 0.42);
        await s.wait(1.0);
        await s.say('wren', '...I sneezed.');
        await s.wait(0.5);
        const c = q.photo.card as THREE.Vector3;
        s.shot({ from: [0.62, c.y + 0.06, c.z], to: [0.55, c.y + 0.03, c.z], look: c, fov: 34, dur: 6, dof: 0.2, range: 0.4 });
        await s.wait(1.9);
        await s.say('wren', 'Somebody *moved*. ...Well. I did.');
      } else {
        await say({
          june: ['Twelve names. Count them.'],
          dez: ['Twelve names. Thirteen faces. I have counted twice.'],
          toby: ['That one is blurry.'],
        });
        go(MOVED, 0.42);
        await s.wait(1.2);
        await say({ june: ['...Hi, Wren.'], dez: ['She moved.'], toby: ['She *sneezed*.'] });
      }
      await s.wait(0.5);
    });
  });
  // ---- the valley, before the blue pencil
  add('map', [q.mapAt.x, 1.3, q.mapAt.z], 'Look for a name', async () => {
    turn(0);
    const h = q.mapHome as THREE.Vector3;
    await look(
      [h.x + 0.1, h.y + 0.05, h.z - 1.0],
      h,
      async () => {
        await s.wait(1.3);
        await say({
          wren: ["There we are. *Calloway*. They've spelled it right."],
          june: ['The whole town. I can cover it with my hand.'],
          dez: ['The blue is not on the key. Somebody added a lake.'],
          toby: ['Why is the lake in *pencil?*'],
        });
        await s.wait(0.5);
      },
      { to: [h.x + 0.04, h.y + 0.02, h.z - 0.42], fovTo: 28, dur: 6, range: 0.5 },
    );
  });
  // ---- it is plaster
  add(
    'ham',
    [1.27, 0.98, -2.2],
    'Check the ham',
    async (n) => {
      turn(PI);
      E.player.a?.do('reach');
      await s.wait(0.5);
      A.sfx('knock', { v: 0.4 });
      await s.wait(0.5);
      await say(
        {
          wren: ["It's *plaster*.", "It's still plaster."],
          june: ["It's plaster.", 'I knew that. I just wanted to be *sure*.'],
          dez: ['It is plaster. As stated.', 'Consistently plaster.'],
          toby: ["It's plaster!", "It's plaster on *this* side, too."],
        },
        n,
      );
    },
    2,
    { r: 1.5 },
  );
  return off;
}
/**
 * Mrs. Kivela and her duster, from her desk past everything to the children behind the glass. `say`: what she tells the exhibits on the way,
 * by mark; `to`: how far she goes. She stops when the function it gives back is called
 */
export function museumRound(s: Dir, a: Actor, o: { from?: number; to?: number; say?: Record<number, string>; pace?: number } = {}) {
  let on = true;
  const w = s.w,
    words: Record<number, string> = o.say ?? {
      2: 'There. You look nearly new.',
      4: 'Who has been at the lake?',
      5: 'Still good, are we?',
      7: 'Howard. Doreen. *Other* Doreen.',
    },
    run = (async () => {
      /* it comes off its nail, and goes back on it */
      const h = w.obj.duster as THREE.Group,
        nail = { p: h.position.clone(), r: h.rotation.clone(), up: h.parent! },
        H = a.look.h;
      a.busy(null);
      a.ground = true;
      a.an.mode = 'loco';
      /* the stick in her fist, the feathers in front of it */
      a.drop('R');
      a.B.bones.haR.add(h);
      h.quaternion.setFromUnitVectors(V(0, -1, 0), V(0, -0.8, 0.6).normalize());
      h.position.set(0.009 * H + 0.011, -0.04 * H, 0).sub(V(0, -0.05, 0.03).applyQuaternion(h.quaternion));
      for (let i = o.from ?? 1; on && i <= (o.to ?? 8); i++) {
        const m = 'dust-' + i;
        if (!w.marks[m]) break;
        /* all the way: her arm is not longer than anybody else's */
        const q = w.phys.path(a.pos, w.at(m), 0.26, 12000);
        await s.walk(a, [...(q ?? []).slice(1), w.at(m)], o.pace ?? 0.62);
        if (!on) break;
        const p = w.at(m),
          y = w.marks[m][3],
          c = V(p.x + Math.sin(y) * 0.4, p.y + 0.68 * H, p.z + Math.cos(y) * 0.4);
        a.face(y);
        let t = 0;
        const stop = s.hook((dt) => {
          t += dt;
          a.an.reach.R = V(c.x + Math.cos(y) * 0.2 * Math.sin(t * 5.2), c.y + 0.05 * Math.sin(t * 10.4), c.z - Math.sin(y) * 0.2 * Math.sin(t * 5.2));
        });
        if (words[i]) s.bark(a.id, words[i], { pri: 0 });
        for (let k = 0; on && k < 4; k++) {
          A.sfx('cloth', { p: c, v: 0.3 });
          await s.wait(0.6);
        }
        stop();
        a.an.reach = {};
      }
      nail.up.add(h);
      h.position.copy(nail.p);
      h.rotation.copy(nail.r);
    })();
  s.bg(run);
  return { done: run, stop: () => void (on = false) };
}

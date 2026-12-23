// Everything in the loft and in the garage that can be touched when nobody is in a hurry. `loftLife(s)` after `s.level(() => loft(...))`; a scene that wants
// quiet does not call it, and one that needs a thing for itself leaves it out: `loftLife(s, { skip: ['window', 'jar'] })`.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI, V } from '../../core/util';
import type { Dog } from '../../actors/creatures';
import type { Dir } from '../../story/director';
import { flag, season, setFlag } from '../../play/state';
import { ofKind } from '../../play/finds';
import { phone } from '../../play/phone';
import { pick } from '../../play/talk';
import { ui } from '../../ui/ui';
import { paint } from '../../kit/signs';
import { mat } from '../../gfx/materials';
import type { Attic } from './attic';
import type { Domino } from './domino';
import type { Garage } from './garage';
import { hold } from './hold';
import { hand } from './paper';
import { F, HOLE, LoftV, Z } from './plan';
import type { Shelf } from './shelf';
import type { Things } from './things';
import { here, type Line, lookOut, me, measure, playTape, ride, spyDown, tell, trick, tuneIn, type Who } from './toys';
export type Toy =
  | 'rules' | 'board' | 'drawer' | 'can' | 'jar' | 'crystal' | 'tapes' | 'dominoes' | 'dress' | 'maps' | 'window' | 'spy' | 'lamp' | 'bulb' | 'armchair'
  | 'moose' | 'shelf' | 'cards' | 'telephone' | 'phone' | 'radio' | 'calendar' | 'keys' | 'frog' | 'cooler' | 'photo' | 'basin' | 'stove' | 'periscope' | 'horn' | 'can2'; // prettier-ignore
export interface Life {
  /** take one of them away, or (without a name) all */
  off(t?: Toy): void;
  /** what has been touched so far */
  used: Set<Toy>;
  /** which ones there are on this day */
  toys: Toy[];
  /** touch it now, from wherever they stand. Resolves when it is over */
  touch(t: Toy): Promise<void>;
}
/** the tenth rule: three to choose from, and the one that was chosen is on the board ever after */
export const TENTH = ['10. Say so when you leave.', '10. Moose has a vote.', '10. No running over the truck.'];
/** a croak: two short descending rasps */
export const croak = (p: THREE.Vector3, v = 0.5) => {
  const c = (A as any).c;
  if (!c || c.state !== 'running') return;
  const d = A.node({ p, v, rev: 0.25, ref: 2 });
  for (const [t, f] of [
    [0, 210],
    [0.17, 185],
  ]) {
    A.osc(d, c.currentTime + t, f, 0.13, 0.3, { w: 'sawtooth', to: f * 0.62, vib: 900, vf: 34 });
    A.nz(d, c.currentTime + t, 0.1, 0.12, { f: 900, q: 3 });
  }
};
export function loftLife(s: Dir, o: { skip?: Toy[]; dog?: Dog } = {}): Life {
  const w = s.w,
    day = w.obj.day as LoftV,
    T: Attic = w.obj.attic,
    G: Garage = w.obj.garage,
    D: Domino = w.obj.domino,
    Q: Things = w.obj.things,
    S: Shelf = w.obj.shelf,
    skip = new Set(o.skip || []),
    offs = new Map<Toy, () => void>(),
    acts = new Map<Toy, () => Promise<void>>(),
    used = new Set<Toy>(),
    n: Partial<Record<Toy, number>> = {};
  const toy = (
    id: Toy,
    at: THREE.Vector3 | number[],
    label: string,
    f: (n: number) => Promise<void> | void,
    q: { r?: number; hold?: number; once?: boolean } = {},
  ) => {
    if (skip.has(id)) return;
    const go = async () => {
      used.add(id);
      n[id] = (n[id] ?? 0) + 1;
      await f(n[id]! - 1);
    };
    acts.set(id, go);
    offs.set(id, s.side(at as any, label, go, { id: 'loft.' + id, r: q.r ?? 1.2, hold: q.hold, again: !q.once }));
  };
  /** a different line each time, then only the thing itself */
  const say = (k: number, by: Partial<Record<Who, Line[][]>>) => {
    const l = by[me() as Who]?.[k];
    return l ? tell(s, { [me()]: l }) : Promise.resolve();
  };
  /** bend over something for as long as you like */
  const look = (p: number[], a: number[], fov = 34, bot = 2) => hold(s, { view: (t) => ({ p: V(p[0] + 0.012 * Math.sin(t * 0.5), p[1] + 0.008 * Math.sin(t * 0.7), p[2]), a: V(a[0], a[1], a[2]), fov, dof: 0.45 }), hint: [['use', 'Enough']], bot }); // prettier-ignore
  const up = (y: number) => F + y;
  // ---------- up: the rules
  toy(
    'rules',
    [0.98, up(0.62), -2.0],
    'Read the rules',
    async (k) => {
      await look([-0.28, up(1.22), -3.05], [HOLE.x1 + 0.0, up(0.5), -2.57], 36, 3);
      if (!k && day !== 'week' && flag('loft.rule') === undefined && ['june', 'toby', 'dez'].includes(me())) {
        const c = await pick(s, [...TENTH.map((t) => t.slice(4)), 'Nine is enough'], { ask: 'There is room for a tenth', bot: 3 });
        if (c < TENTH.length) {
          setFlag('loft.rule', c);
          tenth();
          A.sfx('paper', { p: V(HOLE.x1, up(0.3), -2.6), v: 0.35 });
          E.player.a?.do('low');
          await s.wait(0.6);
          await look([0.12, up(0.72), -2.86], [HOLE.x1, up(0.12), -2.4], 32, 1.5);
        }
        return;
      }
      await say(k, {
        june: [["I was ten when I wrote those. They hold up."], [['toby', 'I have one vote. I gave it to Moose.']]],
        toby: [[['june', "You've got *one*. You used it."]], ['The green one is mine.']],
        dez: [["Rule four has never come up. Statistically, it will."]],
        wren: day === 'week' ? [['"Never has to knock." I did, though. I liked to.']] : [[`"No grown ups." I'm forty-seven. I shan't mention it.`]],
      }); // prettier-ignore
    },
    { r: 1.35 },
  );
  function tenth() {
    const c = flag('loft.rule');
    if (typeof c !== 'number' || !TENTH[c]) return;
    const t = paint('loft-tenth-' + c, 512, 72, (g) => {
        g.fillStyle = '#efe6cc';
        g.fillRect(0, 0, 512, 72);
        g.fillStyle = 'rgba(200,190,150,.7)';
        g.fillRect(0, 0, 40, 72);
        g.fillRect(472, 0, 40, 72);
        hand(g, c === 1 ? 'toby' : c === 2 ? 'dez' : 'june', TENTH[c], 52, 37, c === 2 ? 26 : 34, { w: 410 });
      }),
      m = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.0815), mat(null, { map: t, rough: 0.9, key: 'loft-tenth' + c }));
    /* on the trapdoor, over the one under the last line */
    m.position.set(HOLE.x1 + 0.013, up(0.085), -2.53);
    m.rotation.set(0, -PI / 2, 0);
    m.rotateX(-0.1);
    m.receiveShadow = true;
    w.scene.add(m);
  }
  tenth();
  // ---------- the board in the kitchen that is not in the kitchen
  toy(
    'board',
    [1.3, up(1.12), -1.36],
    me() === 'wren' && day !== 'week' ? 'Look at the board' : 'Stand against the board',
    async (k) => {
      if (me() === 'wren' && day !== 'week') {
        await look([1.16, up(1.2), -0.52], [1.3, up(1.12), -1.42], 44, 2);
        return say(k, { wren: [["No, thank you. I know what it'll say."]] });
      }
      await measure(s);
      await say(k, {
        june: day === 'week' ? [["Same. It's been six *days*."]] : day === 'sat' ? [['Same.', ['toby', 'I was gone five days.'], 'I know. I counted.']] : [['Same as Friday.', ['toby', 'I was on my toes on Friday.']]],
        toby: day === 'sat' ? [["Nothing. I thought I'd be taller."]] : day === 'week' ? [["A *bit*. June says it's the hat."]] : [['One. I grew. Two. You just can\'t see it from there.']],
        dez: [["Subtract the hair. I want that on the record.", ['june', "It's *on* the record."]]],
        wren: [['The same line twice.', "Ask me again next year."]],
      }); // prettier-ignore
    },
    { r: 1.05 },
  );
  // ---------- the drawer that needs a kick
  toy('drawer', T.drawer.p, 'Kick it', async (k) => {
    const a = E.player.a,
      kick = async (hard: number) => {
        a?.do('low');
        await s.wait(0.22);
        A.sfx('thud', { p: T.drawer.p, v: 0.5 * hard, r: 0.8 });
        A.sfx('glass', { p: T.drawer.p, v: 0.05, r: 0.5 });
      };
    if (T.drawer.k > 0.5) return;
    if (day === 'week') {
      /* it has been planed */
      await kick(1);
      T.drawer.open(1.25);
      A.sfx('slam', { p: T.drawer.p, v: 0.4, r: 1.3 });
      await s.wait(0.7);
      await say(k, { june: [["Dad fixed it.", ['toby', 'Now nobody knows how it *works*.']]], toby: [['Dad *fixed* it. Now nobody knows how it works.']], dez: [['He planed it. Why would he plane it.']], wren: [['Oh dear. It only needed to be asked.']] }); // prettier-ignore
    } else {
      await kick(0.9);
      const q = nearest(D, V(1.7, F, -0.2));
      D.wobble(q, 0.8);
      for (let i = 1; i < 5; i++) D.wobble(q + i * 3, 0.6 / i);
      await s.wait(0.9);
      if (!k)
        await tell(s, { june: ['Softer.'], toby: ['Sorry. *Sorry.* Everybody stay up.'], dez: ['They felt that.'], wren: ['I beg your pardon.'] });
      await kick(0.5);
      T.drawer.open(1);
      A.sfx('creak', { p: T.drawer.p, v: 0.4, r: 1.5 });
      await s.wait(0.8);
      const half = flag('loft.pasty');
      if (me() === 'wren' && day === 'tue' && !half) {
        await s.say('wren', '"Monday. For emergencies." It smells of home.');
        const c = await pick(s, ['Eat half of it', 'Leave it for him'], { ask: "It's a pasty", bot: 1 });
        if (!c) {
          setFlag('loft.pasty');
          A.sfx('paper', { p: T.drawer.p, v: 0.4 });
          a?.do('low');
          await s.wait(1.6);
          await s.say('wren', "I've wrapped the other half up again. I did the corners.");
        }
      } else if (me() === 'toby' && day === 'sat') await tell(s, { toby: half ? ['Somebody ate half of my emergency.', '...They did the *corners*.'] : ['Five days old. Still an emergency pasty.'] });
      else if (!k)
        await tell(s, {
          june: ['Chalk, string, and a pasty with a date on it.', ['toby', "It's for emergencies."]],
          toby: ['One pasty. One flashlight. One string. That is a kit.'],
          dez: ["The flashlight works if you shake it. So does the pasty."],
        }); // prettier-ignore
    }
    await s.wait(1.6);
    T.drawer.open(0);
    A.sfx('shut', { p: T.drawer.p, v: 0.25, r: 0.8 });
  });
  // ---------- two cans and a string
  const can = async (k: number, below: boolean) => {
    const a = E.player.a!,
      p = below ? G.p.can : Q.tin,
      ray = s.w.actors.find((q: any) => q.id === 'ray') as any,
      dad = !below && (ray ? ray.pos.y < 1.5 : day !== 'tue' && day !== 'night');
    a.do('hold');
    A.sfx('switch', { p, v: 0.2, r: 1.4 });
    await s.wait(0.35);
    const T0 = (id: string, t: string, far = false, e?: any) =>
      s.say(id, t, { radio: far, name: far && id === 'ray' ? 'The can' : undefined, ...(e || {}) });
    if (dad && day !== 'night') {
      const talks: Record<string, [string, string][]> =
        day === 'sat'
          ? { toby: [['toby', "Garage? It's the loft."], ['ray', "Who's this."], ['toby', "It's *Toby*."], ['ray', '...Good.']], june: [['june', 'Garage.'], ['ray', 'Is he eating?'], ['june', "He's on his fourth."], ['ray', 'Good.']] } // prettier-ignore
          : day === 'week'
            ? { june: [['june', 'Garage?'], ['ray', "There's pie."]], toby: [['toby', 'Garage? What kind?'], ['ray', 'Who told you?'], ['toby', 'I can *smell* it, over.']], wren: [['wren', 'Good evening. Is that the garage?'], ['ray', "It's the pie."]], dez: [['dez', 'Loft to garage. Status.'], ['ray', 'Pie.']] } // prettier-ignore
            : { june: [['june', 'Garage, this is the loft.'], ['ray', 'This is the garage.'], ['june', "That's all."], ['ray', 'Copy.']], toby: [['toby', 'Garage, do you want anything?'], ['ray', 'Quiet.'], ['toby', "We're out of that, over."]], dez: [['dez', 'Mr. Maki? Radio check.'], ['ray', "It's a can, Dez."]] }; // prettier-ignore
      const l = talks[me()];
      if (l && !k) for (const [id, t] of l) await T0(id, t, id === 'ray', id === 'ray' ? {} : { to: p });
      else {
        await T0(me(), 'Hello?');
        await T0('ray', 'Still here.', true);
      }
    } else if (below) {
      const up = ['toby', 'june', 'dez'].find((id) => id !== me() && (w.actors.find((q: any) => q.id === id) as any)?.pos.y > F - 0.3);
      const N = { name: 'The can' };
      if (up === 'toby') {
        if (k < 2) await T0(me(), 'Loft?');
        if (k < 2) await T0('toby', k ? 'It changed.' : 'Password.', true, N);
        if (k === 1) {
          await T0(me(), 'To what?');
          await T0('toby', "There *still* isn't one.", true, N);
        } else {
          await T0(me(), "There isn't one.");
          await T0('toby', 'Correct.', true, N);
        }
      } else if (up) {
        await T0(me(), 'Loft?');
        const l =
          up === 'dez' ? ['Receiving. Barely.', 'Better. Were you holding it upside down?', 'Receiving.'] : ["We're *busy*.", 'Busier.', 'Guess.'];
        await T0(up, l[Math.min(k, 2)], true, N);
      } else await tell(s, { june: ['Loft? ...Nobody home.'], toby: ["It's me. I'm down here. Is it me up there too?"], wren: ['Hello, upstairs.'] });
    } else if (me() === 'wren')
      await say(k, { wren: [['We had one of these. Da said "over" after everything. Even goodnight.'], ['Goodnight. Over.']] }); // prettier-ignore
    else if (day === 'night') {
      await T0(me(), 'Hello?', false, { whisper: true });
      await s.wait(1.4);
      A.sfx('knock', { p: Q.tin, v: 0.12, r: 1.8 });
      await s.wait(1.2);
      A.sfx('knock', { p: Q.tin, v: 0.1, r: 1.8 });
    } else await tell(s, { june: ['Garage?'], toby: ['Garage?'], dez: ['Garage?'] });
    a.do('low');
    A.sfx('switch', { p, v: 0.16, r: 1.1 });
  };
  toy('can', [0.0, up(0.9), -2.95], 'Talk into the can', (k) => can(k, false), { r: 1.05 });
  toy('can2', G.p.can, 'Talk into the can', (k) => can(k, true), { r: 1.0 });
  // ---------- THE LAKE, in a jar
  toy(
    'jar',
    T.hum,
    'Hold your ear to it',
    async (k) => {
      const a = E.player.a!,
        l = A.loop('hum', { p: T.hum, v: 0 }),
        q = nearest(D, V(T.hum.x, F, T.hum.z - 0.5)),
        loud = { mon: 0.5, tue: 0.95, sat: 0.62, week: 0, night: 1 }[day];
      a.lookAt(T.hum);
      a.an.lean = 0.3;
      l.rate(day === 'sat' ? 0.84 : 1);
      l.vol(loud, 0.9);
      /* what stands near it stands less still */
      let t = 0;
      const off = s.hook((dt) => {
        t += dt;
        if (loud > 0.4 && t > 1 && Math.random() < dt * 5 * loud) D.wobble(q + Math.floor(Math.random() * 14) - 7, 0.35 * loud);
      });
      await s.wait(2.6);
      await say(k, {
        june: day === 'week' ? [['Nothing. Just water.']] : [["It's an A. It was an A when we filled it.", ['toby', "It's a little bit of lake. It doesn't know it's not in the lake."]]],
        toby: day === 'week' ? [["It stopped on Sunday. I'm going to put it back."]] : day === 'sat' ? [["It's lower than it was. I'm not going to think about that."]] : [["It's a little bit of lake. It doesn't know it's not in the lake."]],
        dez: day === 'week' ? [["Statistically, jars don't hum. This is a normal jar now."]] : [["I tested nine jars. It's not the jar."]],
        wren: day === 'week' ? [['There. It has let go.']] : [['I know that note.']],
      }); // prettier-ignore
      await s.wait(0.6);
      off();
      l.stop(0.8);
      a.an.lean = 0;
      a.lookAt(null);
    },
    { r: 1.25 },
  );
  w.obj.jarHum ??= jarHum(w, T.hum, day);
  // ---------- the crystal set
  toy(
    'crystal',
    Q.crystal.p,
    'Listen to the crystal set',
    async (k) => {
      const h = await tuneIn(s);
      if (h.has('note') && day !== 'week' && !(n as any).note) {
        (n as any).note = 1;
        await tell(s, { june: ["That last one isn't on the dial."], toby: ['The jar does that one too.'], dez: ["Nobody's *licensed* for that."], wren: ['...No. Turn it back.'] }); // prettier-ignore
      } else if (h.has('far') && !(n as any).far) {
        (n as any).far = 1;
        await tell(s, { june: ["It's knitting. In French."], toby: ["She's counting. I like her."], dez: ["That's Canada. It comes *over* the lake."], wren: ['We used to get Canada. Da said it was the good one.'] }); // prettier-ignore
      } else if (!k) await tell(s, { june: ['No battery. It just listens.'], dez: ["A rock, a wire, and somebody else's electricity."] });
    },
    { r: 1.15 },
  );
  toy('tapes', [3.72, up(0.52), 2.32], 'Play a tape', () => playTape(s), { r: 1.15 });
  // ---------- one line of dominoes
  toy(
    'dominoes',
    [-1.32, up(0.25), 3.52],
    "Look, don't touch",
    async (k) => {
      await ride(s);
      await say(k, {
        june: day === 'tue' ? [] : day === 'week' ? [[['toby', 'This one goes over the *canoe*.'], 'Of course it does.']] : day === 'sat' ? [here(s, 'toby') ? [['toby', 'Nobody moved it.'], 'There was a rule.'] : ['Five days. Nobody moved it.']] : [[['toby', 'Three weeks.'], ['toby', 'It fell down twice. Once was a cough.']]],
        toby: day === 'week' ? [['This one goes over the *canoe*.']] : day === 'sat' ? [['Nobody moved it.', ['june', 'There was a rule.']]] : [['Three weeks. It fell down twice. Once was a cough.']],
        dez: day === 'week' ? [["This one goes over the canoe. I've seen the drawings."]] : day === 'sat' ? [['Five days and one dog, and nobody moved it.']] : [['Three hundred and seventy, and a space.']],
        wren: day === 'week' ? [['I did four of these. He let me.']] : [["It wants one more. Doesn't it?"]],
      }); // prettier-ignore
    },
    { r: 1.2 },
  );
  // ---------- a dress in a bag. Nobody says anything. A week later it hangs there without the bag, and there is a moth on the collar
  if (day === 'week')
    toy(
      'dress',
      [-1.52, up(1.4), -3.95],
      'Look',
      async (k) => {
        w.obj.moth?.stir();
        await look([-1.34, up(1.63), -3.5], [-1.5, up(1.6), -4.05], 34, 2.5);
        await say(k, {
          june: [['Dad took the bag off.', 'He says if a moth wants it, it can *have* it.']],
          toby: [["It's allowed out of the bag now. It was *good*."]],
          dez: [['I never asked. On Monday Mr. Maki told me anyway. It took an hour.']],
          wren: [['I straightened it, once. I hope that was all right.']],
        }); // prettier-ignore
      },
      { r: 1.1 },
    );
  else
    toy(
      'dress',
      [-1.52, up(1.2), -3.95],
      'Straighten it',
      async () => {
        const a = E.player.a!;
        a.lookAt(V(-1.52, up(1.35), -4.1));
        a.do('reach');
        await s.wait(0.5);
        A.sfx('paper', { p: V(-1.52, up(1.2), -4.1), v: 0.28, r: 0.7 });
        await s.wait(0.8);
        A.sfx('paper', { p: V(-1.52, up(0.9), -4.1), v: 0.18, r: 0.6 });
        A.sfx('glass', { p: V(-1.9, up(1.2), -4.2), v: 0.03, r: 0.6 });
        await s.wait(1.5);
        a.lookAt(null);
      },
      { r: 1.1 },
    );
  toy(
    'maps',
    [2.42, up(1.35), -2.72],
    'Look at the map',
    async (k) => {
      await look([1.42, up(1.42), -2.62], [2.72, up(1.36), -2.74], 40, 3);
      await say(k, {
        june: [['He did the puddles in *pen*.']],
        toby: [["The red one's us."], ["He did all the drains. I held the other end."]],
        dez: [["It's not finished. A town is never finished."]],
        wren: day === 'tue' ? [["It's very good. You've left out the rest, though.", "...The bit in the blue."]] : [["He's drawn in the rest. In pencil, he says, until he's seen it."]],
      }); // prettier-ignore
    },
    { r: 1.25 },
  );
  // ---------- the window
  toy(
    'window',
    [0, up(1.45), Z - 0.2],
    'Look out',
    async (k) => {
      if (day === 'night') w.obj.window.extra(true, 0.12);
      const c = await lookOut(s);
      if (day === 'week' && c.n >= 10) await tell(s, { toby: ['Ten.'], june: ['Ten.', ['toby', 'Ten.']], dez: ['Ten. For the record.'], wren: ['Ten. All with moths.'] });
      else if (c.one && day === 'mon')
        await tell(s, {
          june: ['Ten.', ['toby', '*And one.*'], "There's ten, Toby."],
          toby: ['Ten and one.', ['june', "There's ten."], 'And *one*.'],
          dez: ['Ten. The county says ten.', ['toby', 'And one.']],
        });
      else if (c.one && day === 'tue')
        await tell(s, { wren: ['Ten, all asleep. And one that was not.'], june: ['One of them is on. It is four in the *afternoon*.'], dez: ['One is on. In daylight. Somebody is paying for that.'] });
      else if (day !== 'night')
        await say(k, {
          june: day === 'mon' ? [["The sun's behind us. That's Mom's mirror, on the old gas pole.", ['dez', 'Nine minutes a day. I timed it.']]] : [],
          toby: day === 'sat' ? [["It's all still there. I checked."]] : day === 'mon' ? [["That's Mom's mirror. It works for us now."]] : [],
          dez: day === 'mon' ? [['Nine minutes a day, off a dresser mirror. The angle took me a week.']] : [],
          wren: day === 'tue' ? [["It's the same shops. They've put them back in the wrong order."]] : [],
        }); // prettier-ignore
    },
    { r: 1.15 },
  );
  toy(
    'spy',
    [Q.spy.p.x, up(0.12), Q.spy.p.z],
    'Slide the lid',
    async (k) => {
      await spyDown(s);
      if (day === 'mon') await say(k, { june: [['It was a knot. Dez only helped it.']], dez: [['It was a knot. I helped it along.']], toby: [["That's how you know if it's pie."]] }); // prettier-ignore
    },
    { r: 0.95 },
  );
  // ---------- light
  toy(
    'lamp',
    [2.72, up(0.06), 0.8],
    'Lamp',
    () => {
      const l = T.lamps.head;
      l.on = !l.on;
      A.sfx('switch', { p: V(2.72, F, 0.8), v: 0.6, r: 0.6 });
      E.player.a?.do('low');
    },
    { r: 0.95 },
  );
  toy(
    'bulb',
    [0.14, up(1.5), -1.0],
    'Pull the string',
    () => {
      const l = T.lamps.bulb;
      l.on = !l.on;
      A.sfx('click', { p: V(0.14, up(1.9), -1), v: 0.7, r: 0.6 });
      E.player.a?.do('reach');
    },
    { r: 0.85 },
  );
  toy(
    'armchair',
    [-1.4, up(0.45), 2.5],
    'Fall into it',
    async () => {
      const a = E.player.a!,
        P = E.player,
        c = w.at('armchair'),
        back = a.pos.clone(),
        y0 = a.yaw;
      a.put(c.x, F - 0.12, c.z, 1.15);
      a.an.mode = 'sit';
      A.sfx('thud', { p: a.pos, v: 0.35, r: 0.6 });
      A.sfx('creak', { p: a.pos, v: 0.3, r: 0.6 });
      try {
        await hold(s, {
          hint: [['use', 'Get up']],
          bot: 3,
          view: (t) => ({ p: V(0.32, up(0.92 + 0.02 * Math.sin(t * 0.4)), 3.55), a: V(-1.32, up(0.58), 2.45), fov: 40, dof: 0.35 }),
          step: (_dt, _x, y) => Math.abs(y) > 0.05,
        });
      } finally {
        a.an.mode = 'loco';
        a.put(back.x, F, back.z, y0);
        P.vel.set(0, 0, 0);
      }
    },
    { r: 1.0 },
  );
  // ---------- what has been found
  if (S.n.keep + S.n.loon > 0) toy('shelf', [-1.5, up(1.42), Z - 0.2], 'Look along the shelf', () => along(s), { r: 1.3 });
  if (S.n.card > 0) toy('cards', [2.82, up(1.6), 0.35], 'Look at the cards', () => along(s, 'cards'), { r: 1.2 });
  // ---------- Moose does what he is told, in his own time
  if (o.dog && !skip.has('moose')) {
    const d = o.dog,
      go = async () => {
        const first = !used.has('moose');
        it.on = false;
        used.add('moose');
        await tell(s, {
          june: ['Moose. Bridge.'],
          toby: ['Moose, sir. The bridge, please.'],
          dez: ['Moose. Execute.'],
          wren: ['Go on, then. Show me.'],
        });
        await trick(s, d);
        if (first) await tell(s, { june: [['toby', 'He has never knocked it over. Write that down.']], toby: ['He has never knocked it over. I have. Twice.'], dez: ['One pass. No contact.'], wren: ['Well. Good boy.'] }); // prettier-ignore
        await s.wait(1);
        it.on = true;
      },
      it = w.use('loft.moose', d.pos, 'Moose, bridge', () => s.bg(go()), { obj: d.head, r: 1.3 });
    acts.set('moose', go);
    offs.set('moose', () => w.unuse('loft.moose'));
  }
  // ---------- down
  const ring = async () => void (await phone(s));
  toy('telephone', [1.45, up(1.16), -1.5], 'Pick up', ring, { r: 0.85 });
  toy('phone', G.p.phone, 'Telephone', ring, { r: 1.05 });
  let song: any = null;
  w.disposables.push({ dispose: () => song?.stop(0.1) });
  toy(
    'radio',
    G.p.radio,
    'Radio',
    async (k) => {
      A.sfx('click', { p: G.p.radio, v: 0.6 });
      E.player.a?.do('reach');
      if (song) {
        song.stop(0.2);
        song = null;
        return;
      }
      A.sfx('radio', { p: G.p.radio, v: 0.4 });
      song = A.song('harbor', { p: G.p.radio, small: true, again: true, v: 0.6 });
      const l = AIRS[day]?.[k % 2];
      if (l) {
        await s.wait(2.2);
        if (song) await s.say(day === 'night' ? 'vic' : 'radio', l, { radio: true, name: 'The radio' });
      }
    },
    { r: 1.0 },
  );
  toy(
    'calendar',
    G.p.calendar,
    'Look at the calendar',
    async (k) => {
      await look([2.95, 1.62, -3.45], [3.1, 1.58, -Z], 42, 2);
      await say(k, {
        june: [["A line for every night the porch light was on.", "It's every night."]],
        toby: [["I'm allowed to do Sundays."]],
        dez: [[day === 'sat' ? 'Seven hundred and thirty.' : day === 'week' ? 'He stopped on Sunday.' : 'Seven hundred and twenty-five. I counted while he was on the phone.']],
      }); // prettier-ignore
    },
    { r: 1.3 },
  );
  toy(
    'keys',
    G.p.keys,
    'Take a key',
    async (k) => {
      const p = G.p.keys;
      E.player.a?.do('reach');
      A.sfx('coin', { p, v: 0.18, r: 0.8 });
      await s.wait(0.5);
      const mine = [...(me() === 'toby' && (day === 'sat' || day === 'week') ? [FOUND] : []), ...(KEYS[me() as Who] || KEYS.june!)];
      await s.say(me(), mine[k % mine.length]);
      A.sfx('coin', { p, v: 0.12, r: 0.7 });
    },
    { r: 1.05 },
  );
  toy(
    'photo',
    G.p.photo,
    'Look at the photograph',
    async (k) => {
      await look([3.92, 1.6, -3.72], [3.96, 1.57, -Z], 36, 2);
      await say(k, { june: [["Dad says he fixed it. She's the one with the wrench."]], toby: [["That's me. I'm not in it yet."]], dez: [['May 1977. Compression looks good.']] }); // prettier-ignore
    },
    { r: 0.8 },
  );
  toy(
    'basin',
    G.basin.p,
    'Wash your hands',
    async (k) => {
      const p = G.basin.p,
        a = E.player.a!;
      a.do('low');
      A.sfx('ring', { p, v: 0 });
      A.sfx('creak', { p, v: 0.16, r: 1.9 });
      await s.wait(0.4);
      G.basin.run(true);
      const l = A.loop('static', { p, v: 0, ref: 0.8 } as any);
      l.rate(1.5);
      l.vol(0.16, 0.2);
      a.an.reach.L = V(p.x - 0.02, 0.9, p.z - 0.06);
      a.an.reach.R = V(p.x - 0.02, 0.9, p.z + 0.06);
      try {
        await s.wait(1.5);
      } finally {
        a.an.reach.L = a.an.reach.R = null;
        G.basin.run(false);
        l.stop(0.12);
      }
      A.sfx('creak', { p, v: 0.12, r: 2.1 });
      A.sfx('drip', { p, v: 0.3 });
      await say(k, {
        june: [['Hot is cold. Cold is also cold.'], ['"Hands, Ray." He still does.']],
        toby: [['I did both sides.'], ['It says Ray. It means everybody.']],
        dez: [['This soap has gravel in it. On purpose.']],
        wren: [['Da had soap like this. It took the skin off, and then the oil.']],
      }); // prettier-ignore
    },
    { r: 1.0 },
  );
  toy(
    'cooler',
    G.p.cooler,
    'Take one',
    async (k) => {
      const p = G.p.cooler;
      A.sfx('ring', { p, v: 0.0 });
      A.sfx('shut', { p, v: 0.3, r: 0.7 });
      E.player.a?.do('low');
      await s.wait(0.7);
      A.sfx('glass', { p, v: 0.25, r: 1.2 });
      await s.wait(0.3);
      A.sfx('pop', { p, v: 0.5, r: 0.8 });
      A.sfx('bubble', { p, v: 0.25, r: 1.6 });
      await s.wait(0.6);
      await say(k, {
        june: [['It says "Loon". Nobody knows what kind of fruit that is.']],
        toby: [['It tastes like blue.'], ['Two is the limit. Dad says it was one.']],
        dez: [["The bottle's worth ten cents. That's most of it."]],
        wren: [['We had birch beer. It was angrier.']],
      }); // prettier-ignore
    },
    { r: 1.1 },
  );
  toy(
    'frog',
    G.p.frog,
    'Say hello',
    async (k) => {
      await say(k, { june: [['Hi.']], toby: [['Good afternoon. How is the water?'], ['It *is* a bit dark, sir. We could get you a lamp.']], dez: [["He's on the map."]], wren: [['How do you do.']] }); // prettier-ignore
      await s.wait(0.5);
      croak(G.p.frog);
      G.frog.hop();
      await s.wait(1.2);
    },
    { r: 1.25 },
  );
  if (day === 'mon' || day === 'sat' || day === 'week')
    toy(
      'stove',
      V(G.p.stove.x, G.p.stove.y, G.p.stove.z + 0.35),
      'Put a log in',
      async () => {
        const p = G.p.stove;
        E.player.a?.do('low');
        A.sfx('gate', { p, v: 0.2, r: 1.4 });
        await s.wait(0.6);
        A.sfx('thud', { p, v: 0.35, r: 0.8 });
        const l = A.loop('fire', { p, v: 0 }),
          f = w.lights.filter((q) => q.tag === 'stove'),
          i0 = f.map((q) => q.i);
        l.vol(0.7, 0.8);
        let t = 0;
        const off = s.hook((dt) => {
          t += dt;
          const e = Math.min(1, t / 0.7) * Math.max(0, 1 - Math.max(0, t - 5) / 8);
          f.forEach((q, j) => (q.i = i0[j] * (1 + 1.5 * e)));
          if (t > 13.2) {
            off();
            l.stop(1.5);
          }
        });
        await s.wait(1);
        A.sfx('gate', { p, v: 0.16, r: 1.2 });
      },
      { r: 1.0 },
    );
  toy(
    'periscope',
    [G.den.p.x + 0.35, 0.78, G.den.p.z + 0.35],
    'Up periscope',
    async (k) => {
      let yaw = 0.95;
      await hold(s, {
        cut: true,
        hint: [['A D', 'Turn it'], ['use', 'Down periscope']], // prettier-ignore
        bot: 3,
        view: () => {
          const p = V(-3.3, 1.62, -3.05);
          return { p, a: p.clone().add(V(Math.sin(yaw), -0.16, Math.cos(yaw))), fov: 34, dof: 0.2 };
        },
        step(_dt, x) {
          yaw = Math.max(-0.1, Math.min(1.75, yaw - x * 0.7));
        },
      });
      await say(k, { toby: [["If you see boots, they're Dad's. Those are friendly."]], june: [["It's two milk cartons and a mirror. It works."]], dez: [['Two mirrors at forty-five degrees. Everything else is milk.']], wren: [['Nobody about. Oh, that is *satisfying*.']] }); // prettier-ignore
    },
    { r: 1.1 },
  );
  if (G.truck)
    toy(
      'horn',
      [G.truck.p.x + 1.05, 1.15, G.truck.p.z + 0.75],
      'Honk',
      async (k) => {
        E.player.a?.do('reach');
        await s.wait(0.25);
        A.sfx('horn', { p: G.truck!.p, v: 0.8 });
        const n0 = D.n;
        for (let i = 0; i < 9; i++) D.wobble(Math.floor((i / 9) * n0), 0.7);
        await s.wait(0.9);
        const t = w.actors.find((q: any) => q.id === 'toby' && q.pos.y > 2) as any;
        if (t && me() !== 'toby' && !k) await s.say('toby', 'NOBODY MOVE IT!', { name: 'Upstairs' });
        else if (here(s, 'ray')) await s.say('ray', k ? '*No.*' : 'No.');
      },
      { r: 1.05 },
    );
  return {
    used,
    toys: [...acts.keys()],
    touch: (t) => acts.get(t)?.() ?? Promise.resolve(),
    off(t) {
      if (t) offs.get(t)?.();
      else for (const f of offs.values()) f();
    },
  };
}
/** what is on the tags, and what whoever holds one thinks of it. Everybody comes to the last nail, and nobody explains it */
const KEYS: Partial<Record<Who, string[]>> = {
  june: [
    '"Green one." Crossed out. "*Other* green one."',
    '"Church, side door." That is a lot of trust.',
    '"*Not* the boat." Now I want to know about the boat.',
    '"Aho, H." and "Aho, L." Two nails. As far apart as they go.',
    '"L., house."',
  ],
  toby: [
    '"Church, side door." I know where that goes.',
    '"Bus 2, spare." It says that on four of them.',
    '"L., house." That one is Mom\'s. It still works. I checked.',
  ],
  dez: [
    '"Bus 2, spare." Four of those. There is no bus one.',
    '"*Not* the boat." That rules out one thing.',
    '"Green one." Crossed out. "Other green one." There are three.',
    '"L., house." I didn\'t touch that one.',
  ],
  wren: [
    '"Church, side door." I expect it still sticks.',
    '"Found. Do not lose again." I should like one of those.',
    '"L., house." I\'ll hang that one back.',
  ],
};
/** for somebody who came home on Saturday */
const FOUND = '"Found. Do not lose again." He should hang *me* on that nail.';
const AIRS: Partial<Record<LoftV, string[]>> = {
  mon: ['Four oh nine at WMRW, and the lake is still down nine feet.', "That was the Pelicans. They're from two towns over, and it shows."],
  tue: ["If you've got a shed, folks, go and look in it. Then look in your neighbor's.", 'He is nine. Green hat, hockey sweater, number fourteen.'],
  sat: ["He's home, everybody. Go to bed.", 'And you turn those clocks back tonight. One hour. No refunds.'],
  week: ['Lantern Night, second try. Seven sharp. More pie.', "It's thirty-eight degrees, and every one of them is coming."],
  night: ["This is Dead Air. If you're awake, that makes two of us.", 'Slow one. Dance with a lamp.'],
};
const nearest = (D: Domino, p: THREE.Vector3) => {
  let i = 0,
    b = 1e9;
  D.pts.forEach((q, j) => {
    const e = q.distanceToSquared(p);
    if (e < b) {
      b = e;
      i = j;
    }
  });
  return i;
};
/** the jar can be heard from the armchair when it is quiet. On the last day it cannot */
function jarHum(w: any, p: THREE.Vector3, day: LoftV) {
  const v = { mon: 0.045, tue: 0.09, sat: 0.055, week: 0, night: 0.12 }[day];
  if (!v) return null;
  const l = A.loop('hum', { p, v: 0, ref: 0.8 } as any);
  l.rate(day === 'sat' ? 0.84 : 1);
  l.vol(v, 1.5);
  w.disposables.push({ dispose: () => l.stop(0.3) });
  return l;
}
/** from one found thing to the next, left to right, and whose it was */
export async function along(s: Dir, what: 'shelf' | 'cards' = 'shelf') {
  const S: Shelf = s.w.obj.shelf,
    kinds = what === 'cards' ? ofKind('card') : [...ofKind('keep'), ...ofKind('loon').slice(0, 1)],
    all = kinds.filter((f) => season.found.includes(f.id) && S.at(f.id));
  if (!all.length) return;
  let i = 0,
    shown = -1,
    cd = 0;
  const p = V().copy(S.at(all[0].id)!),
    /* belongings stand on the front wall and look at the yard, cards hang along the slope and look across the room */
    [from, up] = what === 'cards' ? [V(-0.27, 0.01, 0.02), 0] : [V(0.05, 0.16, -0.62), 0.08];
  try {
    await hold(s, {
      hint: [['A D', 'Next'], ['use', 'Enough']], // prettier-ignore
      bot: 4,
      view: () => ({ p: p.clone().add(from), a: V(p.x, p.y + up, p.z), fov: 34, dof: 0.6 }),
      step(dt) {
        const m = E.input.mx;
        cd -= dt;
        if (Math.abs(m) > 0.5 && cd <= 0) {
          i = (i + Math.sign(m) + all.length) % all.length;
          cd = 0.32;
          A.sfx(what === 'cards' ? 'paper' : 'type', { v: 0.12, r: what === 'cards' ? 1.4 : 0.8 });
        }
        if (Math.abs(m) < 0.2) cd = 0;
        const f = all[i];
        p.lerp(S.at(f.id)!, 1 - Math.exp(-7 * dt));
        if (shown !== i) {
          shown = i;
          ui.sub(f.name, '#e8c98a', f.text);
        }
      },
    });
  } finally {
    ui.subOff();
  }
}

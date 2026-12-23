// Seven things to do with your hands, each by itself: ?try=lantern, ledger, ringtoss, photobooth, penciltape, scoresheet, tablecloth.
// `watch=1&bot=1` lets the test player show them at a person's pace. docs/handbook/hands/hands-3.md says how scenes use them.
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { V } from '../core/util';
import { Ledger } from '../play/mini/ledger';
import { RingToss, ringStand } from '../play/mini/ringtoss';
import { PhotoBooth, keepStrip, photoBooth, type FaceId } from '../play/mini/photobooth';
import { PencilTape } from '../play/mini/penciltape';
import { ScoreSheet, scoreWall, type Named } from '../play/mini/scoresheet';
import { Tablecloth, judgeIt } from '../play/mini/tablecloth';
import * as N from '../kit/int';
import { Builder } from '../gfx/builder';
import { folk } from '../actors/cast';
import { sit, stand } from '../story/kit';
import { Lantern, keepLantern, keptLantern, lanternArt, swapLantern } from '../play/mini/lantern';
const q = new URLSearchParams(location.search);
/** the last thing a game gave back, for the tests */
const gave = (name: string, v: any) => ((window as any).__gave = { name, v });
/** the game that is being played, for the tests */
const play = <T extends { run(): Promise<any> }>(m: T): T => (((window as any).__mini = m), m);
/** paint one in the kitchen on Thursday, see it over Main Street on Friday. &name= another name, or nothing at all; &only=street */
async function lantern(s: Dir) {
  const name = q.get('name') ?? 'Calloway';
  if (q.get('only') !== 'street') {
    await s.level(() => LEVELS.house('evening'));
    s.play(s.actor('dez', 'dining'));
    await s.fadeIn(0.3);
    const p = await s.mini(
      play(
        new Lantern({
          name: name || undefined,
          sketch: name ? 'bell' : null,
          onBlot: () => s.bark('dez', '...That was going to be a star anyway.', { e: 'worried' }),
          onNamed: () => s.bark('dez', "There. That's how it's spelled.", {}),
          onMoth: () => s.bark('dez', 'Hey. One of the good ones.', { e: 'happy' }),
        }),
      ),
    );
    gave('lantern', { ...p, art: p.art.width + 'x' + p.art.height });
    keepLantern('try', p);
    await s.wait(0.4);
    await s.fadeOut(0.4);
  }
  const w = await s.level(() => LEVELS.town('fest'));
  const at = w.obj.lanternPos as import('three').Vector3[];
  let k = 0;
  at.forEach((p, i) => {
    if (p.distanceTo(V(-8, 4, -11)) < at[k].distanceTo(V(-8, 4, -11))) k = i;
  });
  const p = at[k];
  s.play(s.actor('wren', [p.x, p.z - 3.2], 0));
  swapLantern(w, k, keptLantern('try', { name: name || 'Calloway', sketch: 'bell' }), { side: Math.PI, light: 4 });
  /* and the neighbors', each in its own hand */
  const near = at.map((_, i) => i).filter((i) => i !== k && at[i].distanceTo(p) < 7);
  ['Aho', 'Pelto', 'Kivela', 'Dunn', 'Maki', 'Aho'].forEach((n, i) => {
    if (near[i] !== undefined)
      swapLantern(w, near[i], lanternArt({ name: n, seed: i + 3, sketch: i % 2 ? ['pine', 'boat', 'fish'][i % 3] : null }), { side: Math.PI });
  });
  await s.cut(async () => {
    s.shot({
      from: [p.x - 0.7, p.y - 0.5, p.z - 2.1],
      to: [p.x + 0.4, p.y - 0.25, p.z - 1.5],
      look: p.clone().add(V(0, 0.02, 0)),
      fov: 40,
      dur: 6,
      dof: 0.6,
      range: 1.4,
    });
    await s.fadeIn(0.4);
    await s.wait(5);
  });
}
/** the small room: four things, an old man, and the door. &things=pipe,mitten,cup,chime plays with others */
async function ledger(s: Dir) {
  await s.level(() => {
    const w = LEVELS.police('fri');
    w.env.hemi.i = 0.35;
    return w;
  });
  s.play(s.actor('ada', [0, 1.05], Math.PI));
  const vale = sit(s, s.actor('vale', [0, -0.62], 0), [0, -0.62], 0),
    ada = E.player.a!,
    ids = q.get('things')?.split(',');
  vale.lookAt(ada);
  await s.fadeIn(0.3);
  const r = await s.mini(
    play(
      new Ledger({
        things: ids,
        push: true,
        hide: [ada],
        onLay: (t, l) => s.say('vale', l.weather, {}),
        onWrong: () => s.bark('vale', 'No.', {}),
        onPencil: () => s.bark('vale', 'That year has not finished, Chief.', {}),
        onPush: () => s.bark('ada', 'Start with the trapper.', {}),
      }),
    ),
  );
  gave('ledger', r);
  await s.wait(1);
}
/** Dot's stall on Lantern Night. &ease=2 for somebody small */
async function ringtoss(s: Dir) {
  const w = await s.level(() => LEVELS.town('fest')),
    stand = ringStand(w);
  s.play(s.actor('wren', [-14, -12.6], Math.PI));
  const wren = E.player.a!,
    dez = s.actor('dez', [-12.7, -12.9], Math.PI + 0.5);
  dez.lookAt(stand.g.position.clone().setY(1.2));
  await s.fadeIn(0.3);
  const said = new Set<string>(),
    once = (id: string, who: string, t: string) => !said.has(id) && (said.add(id), s.bark(who, t, {}));
  const r = await s.mini(
    play(
      new RingToss({
        stand,
        ease: +(q.get('ease') ?? 1),
        hide: [wren],
        onRing: (_n, _left, tape) => tape && once('tape', 'dez', "That one's got tape on it. That's an *advantage*. For somebody."),
        onNear: () => once('near', 'dez', 'It kissed it! Does that count? It should count.'),
        onBack: () => once('back', 'dez', 'It came *back*.'),
        onGoose: () => once('goose', 'dez', "You got the goose. I don't think you're supposed to get the goose."),
        onLast: (house) => once('last', 'dez', house ? "One more. That one's on the house." : 'Last one. No pressure. Some pressure.'),
      }),
    ),
  );
  gave('ringtoss', r);
  await s.wait(1);
}
/** the booth, with three on one stool. &n=2: only two of them */
async function photobooth(s: Dir) {
  const w = await s.level(() => LEVELS.town('fest')),
    b = photoBooth(w, [-7.4, 0.03, -15.3], 0),
    wren = s.actor('wren', [b.front.x, b.front.z + 0.9], b.into);
  s.play(wren);
  const june = s.actor('june', [b.front.x - 0.9, b.front.z + 0.5], 2.4),
    dez = s.actor('dez', [b.front.x + 0.9, b.front.z + 0.6], -2.4),
    all: FaceId[] = [];
  await s.fadeIn(0.3);
  if (q.get('only') === 'outside') {
    await s.cut(async () => {
      s.shot({ from: [b.front.x - 1.7, 1.55, b.front.z + 2.6], look: [-7.4, 1.15, -15.3], fov: 38, dur: 6 });
      await s.wait(6);
    });
    return;
  }
  const r = await s.mini(
    play(
      new PhotoBooth({
        who: q.get('n') === '2' ? [wren, dez] : [wren, { a: june, habit: 'copy' }, { a: dez, habit: 'late' }],
        booth: b,
        onFlash: (_n, f) => all.push(f[0]),
        onEarly: () => s.bark('dez', "That wasn't four! That was *not* four!", { e: 'surprised' }),
      }),
    ),
  );
  keepStrip('try.booth', 6, r);
  gave('photobooth', { ...r, strip: r.strip.width + 'x' + r.strip.height, card: r.card.width + 'x' + r.card.height, shots: r.shots.length });
  await s.wait(1);
}
/** at the station, in the afternoon. &parts=find plays only the last of the three; &twists=2 */
async function penciltape(s: Dir) {
  await s.level(() => LEVELS.station('day'));
  s.play(s.actor('vic', 'table'));
  const ray = s.actor('ray', 'tableR');
  ray.lookAt(E.player.a!);
  await s.fadeIn(0.3);
  const said = new Set<string>(),
    once = (id: string, who: string, t: string) => !said.has(id) && (said.add(id), s.bark(who, t, {}));
  const r = await s.mini(
    play(
      new PencilTape({
        parts: (q.get('parts')?.split(',') as any) || undefined,
        twists: +(q.get('twists') ?? 1),
        onVoice: () => once('voice', 'ray', '...Go slow.'),
        onCrease: () => once('crease', 'vic', "That's a crease. That's a *forever* crease."),
        onTwist: () => once('twist', 'vic', 'Twist. Get it flat or she comes out backwards.'),
        onWound: () => once('in', 'vic', "And you said I don't need pencils."),
        onFound: () => once('found', 'ray', "That's her."),
      }),
    ),
  );
  gave('penciltape', r);
  await s.wait(1);
}
/** names on a wall: the thirty-six, as in src/play/finds/thirtysix.ts (1963 has no name and gets a line). &hand=36: all by hand */
async function scoresheet(s: Dir) {
  const list = [
      'Elias Calloway,Walter Tunstall,Eino Koski,Mabel Trudeau,Harold Lindstrom,Elma Aalto,Irene Wojcik,Joseph Beaudry,George Nadeau',
      'Betty Salo,Arvo Hautala,Ruth Ann Pell,,Francis Deschenes,Peggy Sundberg,Gus Perotti,Marvin Teague,Hazel Quist',
      'Dale Kemppainen,Janet Moberg,Dorothy Voss,Vernon Stroud,Marlene Lutz,Leonard Maskey,Frances Oyama,Raymond Tull,Gloria Hedman',
      'Pete Dombrowski,Marguerite Gagnon,Nancy Ojala,Earl Stubbs,Thomas Achterberg,Yvonne Carter,Linnea Maki,Danny Pruett,Wren Calloway',
    ]
      .join()
      .split(','),
    mine = [0, 2, 7, 12, 20, 33, 34, 35],
    all = +(q.get('hand') ?? 8),
    names: Named[] = list.map((name, i) => ({ name, year: i === 35 ? 1951 : 1951 + i, hand: all > 8 || mine.includes(i) })),
    w = await s.level(() => {
      const r = LEVELS.cinema('above'),
        b = new Builder();
      r.env.hemi.i = 0.3;
      for (const l of r.lights) l.i *= 0.12;
      const was = r.b;
      r.b = b;
      for (let z = 0; z < 3; z++) for (let x = 0; x < 5; x++) N.chair(r, [-2 + x * 0.86 + (z % 2) * 0.3, 0, -0.9 + z * 1.05, Math.PI], '#c8602f');
      r.b = was;
      b.build(r.scene);
      return r;
    }),
    wall = scoreWall(w, V(0.1, 1.58, -3.88), 0, 3.4);
  s.play(s.actor('ada', V(2.6, 0, -2.5), -2.4));
  const crowd = Array.from({ length: 15 }, (_, i) => {
    const x = -2 + (i % 5) * 0.86 + (Math.floor(i / 5) % 2) * 0.3,
      z = -0.9 + Math.floor(i / 5) * 1.05,
      id = ['gil', '', 'koski', '', 'dunn', '', 'dez', '', 'june', '', '', 'vic', '', 'ray', ''][i],
      at = V(x, 0, z),
      a = id ? s.actor(id, at, Math.PI) : s.actor('sat' + i, at, Math.PI, folk(i + 3, 86, 0.6));
    sit(s, a, at, Math.PI);
    a.lookAt(V(0.1, 1.5, -4));
    return a;
  });
  await s.fadeIn(0.3);
  let up = 0;
  const r = await s.mini(
    play(
      new ScoreSheet({
        names,
        wall,
        wide: { from: V(2.3, 2.15, 3.3), look: V(-0.15, 1.35, -3.9), fov: 41 },
        hide: [E.player.a!],
        onName: (i, _n, hand) => {
          if (!hand && i % 2) return;
          const a = crowd[(i * 7 + 2) % crowd.length];
          if (a.an.mode === 'sit') (stand(a), up++);
          return hand ? s.wait(1.6) : undefined;
        },
      }),
    ),
  );
  gave('scoresheet', { ...r, sheet: r.sheet.width + 'x' + r.sheet.height, up });
  /* under the last line, and not with a grease pencil */
  await s.cut(async () => {
    s.shot({ from: V(-1.2, 1.35, -1.6), look: wall.spot(300, 1180), fov: 36, dur: 5 });
    await wall.write(36, { name: 'Toby Maki', year: '' }, { tool: 'pencil', secs: 2.4 });
    await s.wait(2.4);
  });
}
/** the kitchen on Saturday night: where everybody has to be at one o'clock. &judge=0: nobody objects to anything */
async function tablecloth(s: Dir) {
  const w = await s.level(() => LEVELS.house('night')),
    at = w.obj.table as import('three').Vector3;
  s.play(s.actor('june', 'dining'));
  const june = E.player.a!,
    vic = sit(s, s.actor('vic', 'chairC'), 'chairC'),
    ray = sit(s, s.actor('ray', 'chairD'), 'chairD'),
    ada = s.actor('ada', V(at.x - 1.12, 0, at.z - 0.1), Math.PI / 2),
    dez = s.actor('dez', V(at.x + 1.14, 0, at.z + 0.05), -Math.PI / 2),
    vale = s.actor('vale', V(at.x - 0.95, 0, at.z - 0.85), 0.9);
  await s.fadeIn(0.3);
  const said = new Set<string>(),
    once = (id: string, who: string, t: string, o = {}) => !said.has(id) && (said.add(id), s.bark(who, t, o)),
    /* what each of them says to a place that is not theirs */
    no: Record<string, string> = {
      ada: "I'm the one who goes down. We voted.",
      dez: "I'm where the plug is. I'm always where the plug is.",
      vic: 'Not without my board.',
      ray: "My winch is on the landing. So's my truck.",
      vale: 'At my age, Miss Calloway, one is asked first.',
    };
  const r = await s.mini(
    play(
      new Tablecloth({
        at: V(at.x, 0.757, at.z),
        yaw: Math.PI,
        people: { june, vic, ray, ada, dez, vale },
        hide: [june],
        judge:
          q.get('judge') === '0'
            ? () => null
            : (p, a, n) => (p.id === 'june' && a.id === 'church' && n === 1 ? { by: 'ray', to: 'home' } : judgeIt(p, a)),
        onHill: (a) => a.id === 'radio' && once('hill', 'vic', "That's my hill. You made it too *pretty*."),
        onObject: (p, a, v) => {
          if (p.id === 'june' && v.to) void s.say('ray', 'June stays *here*.', {}).then(() => s.say('june', 'Dad.', {}));
          else if (no[p.id]) once(p.id, p.id, no[p.id]);
        },
        onBite: () => once('bite', 'june', "Dad. That's the *dam*."),
        onPut: (p) => said.has('bite') && p.id !== 'ray' && once('dam', 'ray', '...It was a good dam.'),
        onAll: () => once('all', 'vic', "Six hundred feet. Don't be stingy."),
      }),
    ),
  );
  gave('tablecloth', { ...r, table: r.table?.children.length ?? 0 });
  await s.cut(async () => {
    s.shot({ from: V(at.x + 1.5, 1.62, at.z + 1.35), look: V(at.x, 0.85, at.z), fov: 42, dur: 5 });
    await s.wait(4);
  });
}
export const tries = { lantern, ledger, ringtoss, photobooth, penciltape, scoresheet, tablecloth };

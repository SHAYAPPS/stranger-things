import * as THREE from 'three';
import { A } from '../core/audio';
import { E, settings } from '../core/engine';
import { PLACES } from '../core/sound/air';
import { DOORKINDS, type DoorWhat } from '../core/sound/doors';
import type { Dev } from '../core/sound/device';
import type { Take } from '../core/sound/ears';
import { TABLES } from '../core/sound/fx';
import { FLOORS, type Shoe } from '../core/sound/steps';
import { furnish } from '../core/sound/things';
import { CAST } from '../actors/cast';
import { Lamplighter } from '../actors/creatures';
import { LEVELS } from '../levels/index';
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
const q = new URLSearchParams(location.search),
  V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** every level with its versions; the first is the one that is looked at when time is short */
const VERSIONS: Record<string, string> = {
  town: 'dusk day night fest late dawn',
  shore: 'night fog gold dawn grey',
  house: 'evening home day dawn night title',
  loft: 'day',
  school: 'day',
  museum: 'day',
  archive: '',
  station: 'night day final',
  oldtown: 'deep hour bell flood',
  dam: 'inside shaft gate',
  cinema: 'both',
  police: 'fri sat',
  whitlock: 'thu dark',
  lanes: 'league open',
  drivein: 'wed sun day',
};
/** ?try=marks: builds every level and says which of the noises in sound/things.ts are looking for a mark that is not there. For tests/sound.mjs marks */
async function marks(s: Dir) {
  const out = ((window as any).__marks = { done: false, levels: {} as Record<string, { n: number; miss: string[] }> });
  for (const l of Object.keys(LEVELS)) {
    const vs = VERSIONS[l] ?? '';
    for (const v of q.has('all') ? vs.split(' ') : [vs.split(' ')[0]]) {
      const id = v ? `${l} ${v}` : l;
      try {
        const w = LEVELS[l](v || undefined),
          miss = furnish(w);
        out.levels[id] = { n: w.sounds.length, miss: [...miss] };
        w.dispose?.();
      } catch (e) {
        out.levels[id] = { n: 0, miss: ['cannot be built: ' + e] };
      }
      /* a breath between two levels, or the page looks dead */
      await new Promise((r) => requestAnimationFrame(r));
    }
  }
  out.done = true;
  await s.until(() => s.fast);
}

/** ?try=sounds: everything there is, on buttons, for a person with ears. The music has its own board: ?try=listen */
async function sounds(s: Dir) {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:0;overflow:auto;background:#141a20;color:#d8d2c4;font:14px/1.5 system-ui,sans-serif;padding:20px 26px;z-index:99;pointer-events:auto';
  const row = (name: string) => {
      const d = document.createElement('div');
      d.innerHTML = `<div style="margin:14px 0 4px;color:#f3b562">${name}</div>`;
      box.append(d);
      return d;
    },
    key = (to: HTMLElement, name: string, f: (b: HTMLButtonElement) => void) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.style.cssText =
        'margin:2px 4px 2px 0;padding:4px 10px;background:#232c35;color:inherit;border:1px solid #3a4652;border-radius:4px;cursor:pointer';
      b.onclick = () => (A.unlock(), f(b));
      to.append(b);
      return b;
    },
    lit = (b: HTMLButtonElement, on: boolean) => (b.style.background = on ? '#6b5023' : '#232c35'),
    head = document.createElement('div');
  head.style.cssText = 'position:sticky;top:-20px;background:#141a20;padding:8px 0;min-height:30px;white-space:pre-line';
  box.append(head);
  const near = V(0, 1.6, -1.6);
  let pitch = 1,
    far = 0;
  const p = () => (far ? V(far, 1.6, 0) : undefined);

  const how = row('How: pitch, distance to the right, who sleeps next door, one ear');
  for (const x of [0.5, 0.75, 1, 1.5, 2]) key(how, `pitch ${x}`, () => (pitch = x));
  for (const x of [0, 4, 12, 30]) key(how, x ? `${x} m away` : 'here', () => (far = x));
  key(how, 'night mode', (b) => ((settings.night = !settings.night), A.levels(), lit(b, settings.night)));
  key(how, 'both ears the same', (b) => ((settings.mono = !settings.mono), A.levels(), lit(b, settings.mono)));

  const place = row('Places. One small thing every 10 to 40 seconds');
  key(place, 'silence', () => A.amb('silence'));
  for (const n of Object.keys(PLACES)) key(place, n, () => A.amb(n));

  const LINE = "It's not a light, Dez. It's *looking* for one.";
  const people = row('Voices');
  for (const id of Object.keys(CAST)) key(people, id, () => A.say(1, LINE, 3.4, { who: id }));
  const moods = row('June: how she says it, what it comes out of');
  for (const e of ['happy', 'sad', 'scared', 'angry', 'curious']) key(moods, e, () => A.say(1, LINE, 3.4, { who: 'june', e }));
  key(moods, 'whispered', () => A.say(1, LINE, 3.4, { who: 'june', whisper: true }));
  key(moods, 'borrowed by something', () => A.say(1, LINE, 3.4, { who: 'june', borrowed: true } as any));
  for (const dev of ['radio', 'phone', 'pa', 'tape', 'tv', 'car', 'wall', 'water', 'can', 'drivein'] as Dev[])
    key(moods, dev, () => A.say(1, LINE, 3.4, { who: 'june', dev }));
  key(moods, 'walkie-talkie, almost too far', () => A.say(1, LINE, 3.4, { who: 'june', radio: true, far: 0.8 }));

  const small = row('Somebody small, who counts');
  let c: ReturnType<typeof A.counting> | null = null;
  const count = (from: number, o = {}) => (c?.stop(), (c = A.counting(from, { p: near, ...o })));
  key(small, 'through a speaker on a post, from 4006', () => count(4006));
  key(small, 'under water, and wrong on purpose', () => count(207, { dev: 'water', loses: true }));
  key(small, 'he is here', () => count(1, { dev: '' }));
  key(small, 'stops in the middle of a number', () => c?.breakOff());
  key(small, 'stop', () => c?.stop());

  const goes = row('Things that go on. Press again to stop');
  const on = new Map<string, ReturnType<typeof A.loop>>();
  for (const n of Object.keys(A.names.loops))
    key(goes, n, (b) => {
      const l = on.get(n);
      if (l) (l.stop(0.3), on.delete(n));
      else on.set(n, A.loop(n, { v: 1, r: pitch, p: p() }));
      lit(b, !l);
    });

  for (const [name, t] of Object.entries(TABLES)) {
    const r = row(`Once: ${name}`);
    for (const n of Object.keys(t)) key(r, n, () => A.sfx(n, { r: pitch, p: p() }));
  }
  const doors = row('Doors: open, shut, tried, somebody behind it, broken in');
  for (const k of DOORKINDS)
    for (const w of ['open', 'shut', 'rattle', 'thump', 'burst'] as DoorWhat[]) key(doors, w === 'open' ? `${k}: open` : w, () => A.door(k, w, p()));
  const floors = row('Floors. Shoes first');
  let shoe: Shoe = 'sneaker';
  for (const k of ['sneaker', 'boot', 'shoe', 'heels', 'socks', 'bare', 'wet', 'paws', 'cane'] as Shoe[]) key(floors, k, () => (shoe = k));
  let walk = { f: '', run: 0, n: 0, t: 0 };
  for (const f of Object.keys(FLOORS)) key(floors, f, () => (walk = { f, run: walk.f === f ? 1 - walk.run : 0, n: 9, t: 0 }));

  const deck = row("June's recorder");
  let tape: ReturnType<typeof A.playback> | null = null;
  const play = (t: Partial<Take>) => (tape?.stop(), (tape = A.playback({ id: '', label: '', clear: 0.9, sec: 8, ...t }, { p: near })));
  key(deck, 'the kettle, well aimed', () => play({ loop: 'kettle' }));
  key(deck, 'the kettle, badly aimed', () => play({ loop: 'kettle', clear: 0.15 }));
  key(deck, 'loons', () => play({ name: 'loon', every: [4, 7] }));
  key(deck, 'the town hall steps', () => play({ name: 'hallsteps', every: [14, 18] }));
  key(deck, 'stop', () => tape?.stop());

  const more = row('With a life of their own');
  let ring: ReturnType<typeof A.phone> | null = null,
    g: ReturnType<typeof A.glass> | null = null;
  key(more, 'a telephone', () => (ring?.stop(), (ring = A.phone(near))));
  key(more, 'somebody answers', () => ring?.pick());
  key(more, 'a clean note, and a glass', () => {
    g?.stop();
    g = A.glass({ p: near });
    g.sing(1);
  });
  key(more, 'a note a little beside it', () => g?.sing(1, 0.5));

  document.body.append(box);
  s.hook((dt) => {
    if (walk.n && (walk.t -= dt) < 0) {
      walk.t = walk.run ? 0.31 : 0.52;
      walk.n--;
      A.step(walk.f, walk.run, p(), 0.8, { shoe });
    }
    head.textContent = `${A.spot || '-'}   pitch ${pitch}   ${far ? far + ' m' : 'here'}   ${c && !c.dead ? c.text || '(a crackle)' : ''}   ${g && !g.dead ? `glass ${g.k.toFixed(2)}` : ''}`;
  });
  await s.until(() => s.fast);
  box.remove();
}

/** ?try=lamps: a dark street with five lamps. Four have moths. Find the other one with your eyes shut; and something stands like a lamp and is none */
async function lamps(s: Dir) {
  const w = await s.level(() => LEVELS.town('night'));
  s.play(s.actor('june', [-8, -12], 1.6));
  E.player.canLight = true;
  const L = ((w.obj as any).lamp = new Lamplighter(w));
  w.ups.push((dt) => L.update(dt));
  L.safe = true;
  L.pos.set(24, 0, -12);
  let k = 0;
  s.hook((dt) => {
    /* it goes up and down the street, very slowly, and stands still for a long time */
    k += dt;
    L.pos.x = 24 + 22 * Math.sin(k * 0.06);
    ui.sub('', '#cfc8ba', `the lamp that is none: ${A.lamp.d.toFixed(0)} m. Everything that lives is ${A.lamp.hush > 0.5 ? 'quiet' : 'singing'}`);
  });
  await s.fadeIn(0.4);
  await s.until(() => s.fast);
}

/** ?try=ears: June's kitchen with her headphones on. Point at things; the needle and the label say what the microphone has */
async function ears(s: Dir) {
  await s.level(() => LEVELS.house('evening'));
  s.play(s.actor('june', s.w.marks.start ? 'start' : [0, 0], 0));
  const h = A.headphones(true);
  s.loops.push({ stop: () => A.headphones(false) } as any);
  await s.fadeIn(0.4);
  s.hook(() => {
    const n = Math.round(h.needle * 24);
    ui.sub(
      '',
      '#cfc8ba',
      `${'|'.repeat(n)}${'.'.repeat(24 - n)}   ${h.label || 'nothing in particular'}   ${h.focus > 0.75 ? 'clear' : h.focus > 0.3 ? 'nearly' : ''}`,
    );
  });
  await s.until(() => s.fast);
}
export const tries = { marks, sounds, lamps, ears };

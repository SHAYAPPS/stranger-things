// The first screen: the Makis' porch at night, and one thing to press. Before that the same porch drawn on the page
// (index.html) while the game is still being built, and after it the name, the menu and a few things nobody mentions.
import * as THREE from 'three';
import './front.css';
import { LOGO, NAME } from '../name';
import { E, settings, store } from '../core/engine';
import { A } from '../core/audio';
import { V, clamp, damp, isTouch, lerp, smooth } from '../core/util';
import type { World } from '../core/world';
import { Builder } from '../gfx/builder';
import { Moths, halo } from '../gfx/fx';
import { glow, mat } from '../gfx/materials';
import { Bike } from '../actors/bike';
import { VOICE } from '../actors/cast';
import { loon } from '../kit/landmarks';
import { paint, fit, F } from '../kit/signs';
import { house } from '../levels/house';
import { h, fmt } from './dom';
import { bell, four, pair, plate } from './comfort';
import { whole } from './touch';
import { ui } from './ui';
import { WORDS, knocked, twelvePastThree, type Stage, type Word } from './words';

// ---- until the porch is there: the one drawn in index.html, almost black, with a moth looking for the lamp
/** `set` from 0 to 1: the moth comes closer. `done` lets the picture through */
export function loading() {
  const d = document.getElementById('dark'),
    far = d?.querySelector<HTMLElement>('.far');
  return {
    set(k: number) {
      far?.style.setProperty('transform', `translateX(${(46 - 37 * clamp(k)).toFixed(1)}vmin)`);
    },
    done() {
      if (!d) return;
      d.classList.add('bye');
      setTimeout(() => d.remove(), 950);
    },
  };
}

/**
 * Until the picture can really be seen: two frames have been drawn, and the graphics card is done with them. The very first one keeps a slow card
 * busy for seconds, and nobody should look at nothing in the meantime. At most `max` seconds
 */
async function seen(max: number) {
  const end = performance.now() + max * 1000,
    on = () => performance.now() < end && !document.hidden,
    wait = (ms: number) => new Promise((r) => setTimeout(r, ms)),
    g = E.r.getContext() as WebGL2RenderingContext;
  for (const n = E.frame + 2; E.frame < n && on();) await wait(16);
  const done = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!done) return;
  g.flush();
  while (on() && g.clientWaitSync(done, 0, 0) === g.TIMEOUT_EXPIRED) await wait(30);
  g.deleteSync(done);
}
// ---- what time it is where the player is
/** `?clock=2026-10-26T01:26` for a look at another hour */
export const clock = () => {
  const q = new URLSearchParams(location.search).get('clock');
  return q ? new Date(q) : new Date();
};
const hour = (d: Date) => (d.getHours() >= 20 || d.getHours() < 6 ? 'night' : d.getHours() >= 16 ? 'dusk' : 'morning');
/** the hour that happens twice, on the night the clocks go back */
const twice = (d: Date) => d.getMonth() === 9 && d.getDate() === 26 && d.getHours() === 1;
const AIR: Record<string, any> = {
  dusk: {
    sky: { top: '#141d3c', mid: '#4a3a5c', low: '#94584e', stars: 0.35, cloud: 0.55, cloudCol: '#241f3c', cloudLit: '#7a4650' },
    fog: { c: '#2f2a44', d: 0.008, max: 0.9 },
    sun: { c: '#8a80c0', i: 0.55, dir: [-0.6, 0.5, 0.7] },
    hemi: { s: '#7c6f82', g: '#5a4636', i: 0.85 },
    post: { exposure: 1.1, bloom: 0.55, sat: 1.05, shadow: '#76788c', high: '#94846c', vig: 0.46 },
  },
  morning: {
    sky: { top: '#7f8f9a', mid: '#a8b2b4', low: '#c4c6ba', cloud: 1, cloudCol: '#8a9494', cloudLit: '#ccd0c8' },
    fog: { c: '#a4aeb0', d: 0.011, max: 0.92 },
    sun: { c: '#dfe5e6', i: 1.9, dir: [-0.55, 0.62, 0.72] },
    hemi: { s: '#b0bac0', g: '#77695a', i: 1.0 },
    env: 0.5,
    rim: '#2a3034',
    post: { exposure: 0.92, bloom: 0.5, sat: 0.9, shadow: '#7a8488', high: '#8c8474', vig: 0.45 },
  },
};

// ---- the camera: on the road, the mailbox in front, the lamp always at the same place on the glass
const EYE = V(2.4, 0.7, 18.2),
  FOV = 30,
  LAMP = V(1.36, 2.0, 4.42),
  BOX = V(2.6, 0.62, 12.3);
/** the lamp stands here on the glass, from the top left */
const spot = () => (innerWidth < innerHeight ? [0.5, 0.26] : [0.68, 0.36]);
/** where to look from `c` so that `p` lands on (u, v) of the picture */
function aim(c: THREE.Vector3, p: THREE.Vector3, [u, v]: number[], o: THREE.Vector3) {
  const asp = innerWidth / innerHeight,
    tv = Math.tan((FOV * (asp < 1 ? clamp(1.25 / asp, 1, 1.9) : 1) * Math.PI) / 360),
    ax = Math.atan((u * 2 - 1) * tv * asp),
    ay = Math.atan((1 - v * 2) * tv),
    d = p.clone().sub(c),
    f = V(),
    r = V(),
    up = V();
  let yaw = Math.atan2(d.x, -d.z) - ax,
    pt = Math.asin(d.y / d.length()) - ay;
  for (let i = 0; i < 4; i++) {
    f.set(Math.sin(yaw) * Math.cos(pt), Math.sin(pt), -Math.cos(yaw) * Math.cos(pt));
    r.set(Math.cos(yaw), 0, Math.sin(yaw));
    up.crossVectors(r, f);
    const z = d.dot(f);
    yaw += Math.atan(d.dot(r) / z) - ax;
    pt += Math.atan(d.dot(up) / z) - ay;
  }
  return o
    .set(Math.sin(yaw) * Math.cos(pt), Math.sin(pt), -Math.cos(yaw) * Math.cos(pt))
    .multiplyScalar(13)
    .add(c);
}
/** where something stands on the glass, in pixels */
const onGlass = (p: THREE.Vector3) => {
  const v = p.clone().project(E.cam);
  return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight];
};

// ---- sound: nothing may be heard before the first press
let woken = false;
/**
 * The light has been switched on. The first time on a page the sound does all of it by itself (`A.wake`: the switch, the bulb, a moth, the night,
 * the theme with the name); later, and until it can, the switch is ours and the theme is started below. `heard`: can anything be heard?
 */
function wake(): { ours: boolean; heard: Promise<boolean> } {
  const a = A as any,
    ours = !a.wake || woken;
  woken = true;
  if (!ours) return { ours, heard: a.wake().then((v: any) => v !== false) };
  A.unlock();
  ui.apply();
  ui.snd('switch', { v: 0.7 });
  return { ours, heard: new Promise((r) => setTimeout(() => r(a.c?.state === 'running'), 700)) };
}
/** words and surprises that belong to the finds (`src/play/finds/porch.ts`), as soon as there are any */
const extra = async (): Promise<{ words?: Record<string, Word>; visit?: (s: Stage) => void }> => {
  const f = Object.values(import.meta.glob('../play/finds/porch.ts'))[0];
  try {
    return f ? ((await f()) as any) : {};
  } catch (e) {
    console.error(e);
    return {};
  }
};
/** the share of these moths that is exactly one */
const alone = (m: Moths) => {
  const a = m.mesh.geometry.getAttribute('aR').array as Float32Array,
    l: number[] = [];
  for (let i = 0; i < a.length; i += 4) l.push(a[i]);
  l.sort((x, y) => x - y);
  return (l[0] + l[1]) / 2;
};

/** what the first screen has to know about whoever is sitting there. main.ts tells it */
export interface Host {
  /** false as soon as something else is on the screen */
  alive: () => boolean;
  /** nobody has played on this tape yet */
  fresh: boolean;
  /** the light is off, and somebody has to turn it on */
  dark: boolean;
  /** how many of the thirty-six have been found. As many moths fly there, and never fewer than twelve */
  found: number;
  /** Duane has been noticed somewhere */
  loon: boolean;
  /** the season is over, and everybody is where they belong */
  home: boolean;
  switchText: string;
  greeting: string;
  lines: () => (HTMLElement | null | false)[];
  /** a picture from their own game */
  picture?: { src: string; cap?: string } | null;
  /** this browser keeps nothing: they should know before they have played for an hour */
  forgetful: boolean;
  /** how long an episode takes */
  minutes: number;
  start: () => void;
  howto: () => void;
  settings: () => void;
}
/** the four things have been set on this computer */
const comforted = () => !!store.get('comfort', { v: 0 }).v;
export async function porch(o: Host, L?: { done(): void; set(k: number): void }) {
  const now = clock(),
    when = hour(now),
    eerie = twice(now) && when === 'night',
    w = house('title');
  if (AIR[when]) Object.assign(w.env, AIR[when]);
  w.setLights('street', false);
  board(w);
  E.setWorld(w);
  A.amb(when === 'morning' ? 'shore' : 'shorenight');
  if (!o.dark) A.music('title', 2);

  // ---- light: K is how bright the lamp is, and everything follows it
  const X = w.obj.porch,
    full = (w.env.post as any).exposure as number,
    low = when === 'night' ? 0.62 : when === 'dusk' ? 0.76 : 0.96,
    color = E.post.p.sat,
    own = w.obj.moths as Moths,
    near = new Moths(12 + Math.min(36, o.found), {
      path: [V(-0.2, 0.9, 17.4), V(0.2, 1.5, 14.2), V(0.4, 1.1, 10.6), V(0.9, 2.2, 7.4), V(1.3, 2.25, 5.5), V(1.36, 2.02, 4.8)],
      size: 0.058,
      glow: 0.5,
      c: '#ffe2b0',
    });
  own.mesh.visible = true;
  own.m.uniforms.uSz.value = 0.075;
  near.m.uniforms.uWd.value = 0.75;
  w.scene.add(near.mesh);
  const one = alone(own);
  let on = !o.dark,
    swarm = on ? 1 : 0,
    /** how many moths there can be at this hour */
    most = when === 'morning' ? 0.14 : 1,
    flick: [number, boolean][] = [],
    T = 0,
    tl = 0,
    wide = 0;
  X.on = on;
  X.k = on ? 1 : 0;
  const light = (v: boolean) => {
    on = v;
    if (v && settings.flash)
      /* an old bulb thinks about it */
      flick = [
        [T, true],
        [T + 0.07, false],
        [T + 0.2, true],
        [T + 0.27, false],
        [T + 0.36, true],
      ];
    else X.on = v;
    el.classList.toggle('off', !v);
  };

  // ---- the glass
  const step = o.fresh && !comforted(),
    long = `About ${o.minutes} minutes an episode. `,
    less = h(
      'div',
      { class: 'less' },
      ui.btn('How to play', () => o.howto()),
      ui.btn('Settings', () => o.settings()),
      pair(),
    ),
    small =
      o.fresh || o.forgetful
        ? h(
            'p',
            { class: 'long' },
            o.forgetful
              ? long + 'This page can’t remember your place: open it in a window of its own, or play an episode in one go.'
              : long + 'It remembers where you are.',
          )
        : null,
    body = step
      ? h(
          'div',
          { class: 'comfort' },
          plate('four', ...four(() => void stage.say('june', 'This is how big we talk.', 3.2))),
          h('button', { type: 'button', class: 'begin', 'data-first': true, onclick: () => start() }, 'Start episode one'),
          small,
          less,
        )
      : h('div', {}, h('div', { class: 'list' }, ...o.lines()), small, less);
  body.querySelectorAll<HTMLElement>('.frow, .begin, .list button, .long, .less').forEach((e, i) => e.style.setProperty('--i', String(i)));
  const tag = h('p', { class: 'tag', html: fmt(eerie ? `It’s ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}. Again.` : o.greeting) }),
    sw = h(
      'button',
      { type: 'button', class: 'wall', 'data-first': true, onclick: () => press() },
      h('span', { class: 'plate', 'aria-hidden': 'true' }, h('i')),
      h('span', {}, o.switchText),
    ),
    col = h('div', { class: 'col' }, h('div', { class: 'logo', html: LOGO.replace(' ', ' <br>'), 'aria-label': NAME, role: 'heading' }), tag, body),
    side = isTouch()
      ? null
      : o.picture
        ? h('figure', { class: 'snap' }, h('img', { src: o.picture.src, alt: '' }), o.picture.cap ? h('figcaption', {}, o.picture.cap) : null)
        : o.fresh && !step
          ? h('div', { class: 'legend' })
          : null,
    el = h(
      'div',
      { class: 'front ' + when + (step ? ' step' : '') + (o.dark ? ' off' : ' named here') },
      h('div', { class: 'shade' }),
      col,
      side,
      sw,
      h('p', { class: 'phones' }, 'Best with headphones'),
    );
  if (!o.dark) sw.remove();
  else body.hidden = true;
  const legend = () => {
    const k = ui.root && (el.querySelector('.legend') as HTMLElement | null);
    if (k)
      k.innerHTML = (
        [
          ['W A S D', 'Walk'],
          ['Mouse', 'Look'],
          ['use', 'Use, talk, hide'],
          ['run', 'Run'],
          ['crouch', 'Duck'],
          ['alt', 'Lost? Send a moth'],
        ] as [string, string][]
      )
        .map(([a, t]) => `${ui.keycap(a)}<span>${t}</span>`)
        .join('');
  };
  legend();

  // ---- the first press, and the two seconds after it
  let at = -1,
    seq: [number, () => void][] = [];
  const press = () => {
    if (at >= 0) {
      /* pressed again: straight to the end */
      el.classList.add('quick');
      at = 99;
      return;
    }
    at = 0;
    sw.classList.add('up');
    if (isTouch()) void whole();
    store.set('here', { t: Date.now() });
    const { ours, heard } = wake();
    heard.then((v) => {
      if (v) return;
      settings.captions = true;
      hush.textContent = 'No sound here. The words for sounds are on.';
      hush.hidden = false;
    });
    seq = [
      [0.15, () => light(true)],
      [0.5, () => el.classList.add('come')],
      [0.6, () => sw.classList.add('gone')],
      [0.9, () => ours && A.music('title', 0.2)],
      [1.4, () => el.classList.add('named')],
      [
        1.9,
        () => {
          body.hidden = false;
          sw.remove();
          void el.offsetWidth;
          el.classList.add('here');
          if (!isTouch()) el.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
          if (step) ring = 0.8;
        },
      ],
    ];
  };
  const hush = h('p', { class: 'hush', hidden: true });
  col.insertBefore(hush, body);
  const start = () => {
    store.set('comfort', { v: 1 });
    ui.snd('uiok');
    o.start();
  };
  /** seconds until the bell the loudness is set by */
  let ring = step && !o.dark ? 2 : 0;

  // ---- things nobody mentions: a word typed here, or a finger on the right spot (words.ts)
  let word = '',
    follow = 0,
    gain = 1,
    knocks: number[] = [];
  const mid = V(),
    ptr = { x: 0, y: 0 };
  let extras: ((dt: number) => boolean)[] = [];
  const bye: (() => void)[] = [];
  /** something on the glass for a while */
  const put = (p: HTMLElement, sec: number) => {
    el.append(p);
    let k = sec;
    extras.push((dt) => {
      k -= dt;
      if (k < 0.45) p.classList.add('bye');
      if (k < 0) p.remove();
      return k > 0;
    });
  };
  const stage: Stage = {
    w,
    until: (sec, f) =>
      new Promise<void>((res) => {
        let t = 0;
        extras.push((dt) => {
          t += dt;
          f?.(Math.min(1, t / sec), dt);
          if (t >= sec) res();
          return t < sec;
        });
      }),
    say(who, text, sec = 4) {
      const v = VOICE[who];
      el.querySelectorAll('.aside').forEach((x) => x.remove());
      put(h('p', { class: 'aside', html: (v ? `<b style="color:${v.c}">${v.n}</b>` : '') + fmt(text) }), sec);
      if (v) A.say(v.p, text, Math.min(sec, 0.5 + text.length * 0.05), { who } as any);
    },
    pop(text, x, y, sec = 1.4) {
      put(h('p', { class: 'pop', style: `left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%`, html: fmt(text) }), sec);
    },
    light,
    lit: () => on,
    async dark(sec) {
      if (!on) return;
      X.on = false;
      await stage.until(sec);
      X.on = on;
    },
    bright: (k) => (gain = k),
    follow: (sec) => (follow = sec),
    spread: (k) => (wide = k),
    leave: (f) => bye.push(f),
    at: {
      lamp: LAMP,
      box: V(BOX.x, 0.7, BOX.z),
      door: V(0.6, 1, 4.25),
      step: V(0.6, -0.02, 6.1),
      rail: V(2.55, 0.8, 6.36),
      road: V(0.6, -0.55, 15.5),
    },
  };
  const busy = new Set<string>(),
    more = await extra(),
    all: Record<string, Word> = { ...WORDS, ...more.words };
  const spell = (k: string) => {
    if (busy.has(k)) return;
    busy.add(k);
    Promise.resolve()
      .then(() => all[k](stage))
      .catch((e) => console.error(k, e))
      .finally(() => busy.delete(k));
  };
  /** the switch is the bulb itself. Whoever is inside has an opinion about that */
  const flip = () => {
    A.sfx('switch', { v: 0.7 });
    light(!on);
    if (!on) stage.until(0.9).then(() => !on && stage.say('ray', 'Leave it *on*.', 2.6));
  };
  let last = -9,
    strokes = 0,
    run = '';
  const typed = (e: KeyboardEvent) => {
    if (!o.alive()) return removeEventListener('keydown', typed);
    if (e.key.length !== 1 || e.repeat || body.hidden || el.offsetParent === null) return;
    const i = E.input,
      c = e.key.toUpperCase(),
      n = ++strokes;
    run = T - last > 1.5 ? c : run + c;
    last = T;
    /* the letters that walk through a menu and press its lines are letters of many words, too: once somebody is spelling they are only that */
    const spelling = /[^WASDE]/.test(run);
    if (spelling) for (const a of ['up', 'down', 'left', 'right'] as const) i.hit.delete(a);
    if (/^Key/.test(e.code) && i.hit.delete('use')) {
      i.down.delete('use');
      if (!spelling) stage.until(0.35).then(() => n === strokes && i.hit.add('use'));
    }
    word = (word + c).slice(-12);
    const k = Object.keys(all).find((x) => word.endsWith(x));
    if (k) {
      word = '';
      spell(k);
    } else if (/(LAMP|LIGHT)$/.test(word)) {
      /* LAMP is the switch, LAMPS is somebody counting */
      stage.until(0.45).then(() => n === strokes && flip());
    }
  };
  addEventListener('keydown', typed);
  el.addEventListener('pointermove', (e) => ((ptr.x = e.clientX), (ptr.y = e.clientY)));
  el.addEventListener('click', (e) => {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    const t = e.target as Element;
    if (t.closest('button:not(.wall),input,.facia')) return;
    if (at >= 0 && at < 98 && body.hidden) return press();
    if (o.dark && at < 0) return press();
    if (body.hidden) return;
    const by = (p: THREE.Vector3, r: number) => {
      const [x, y] = onGlass(p);
      return Math.hypot(x - e.clientX, y - e.clientY) < r;
    };
    if (t.closest('.logo i') || by(LAMP, 46)) return flip();
    if (by(BOX, 44)) return spell('TOAST');
    const [x0, y0] = onGlass(V(0.1, 2.1, 4.25)),
      [x1, y1] = onGlass(V(1.1, 0, 4.25));
    if (e.clientX > x0 - 12 && e.clientX < x1 + 12 && e.clientY > y0 - 12 && e.clientY < y1 + 12) {
      A.sfx('knock', { v: 0.6, p: stage.at.door });
      knocks = [...knocks.filter((q) => T - q < 2.6), T];
      if (knocks.length > 2) {
        knocks = [];
        spell(knocked());
      }
    }
  });
  if (eerie) wrong(w, () => ui.menu?.el !== el);
  /* somebody has seen the light */
  else if (now.getHours() === 3 && now.getMinutes() === 12) void twelvePastThree(stage);
  if (o.loon) {
    const g = new THREE.Group(),
      q = new Builder();
    loon(q, 0, 0, 0, 0.6 + (now.getDate() % 5) * 0.3);
    q.build(g);
    g.position.set([-3.6, -5.2, 4.9, -1.9][now.getDate() % 4], -0.55, 9.4 + (now.getDate() % 3) * 0.6);
    w.scene.add(g);
  }
  if (o.home) {
    /* what rusted in one night leans where it always leaned */
    const b = new Bike('#c8402c', { rust: true }).put(-1.2, -0.55, 6.8, Math.PI / 2);
    b.g.rotation.order = 'YXZ';
    b.g.rotation.z = -0.2;
    w.scene.add(b.g);
  }
  try {
    more.visit?.(stage);
  } catch (e) {
    console.error(e);
  }

  // ---- every frame
  const from = EYE.clone(),
    look = V();
  E.cine = true;
  E.move({ from: EYE, look: aim(EYE, LAMP, spot(), look), fov: FOV, dur: 1e7, ease: 'lin' as any, hand: 0.35, dof: 0.16, range: 12 });
  const shot = E.shot!;
  let dev = '';
  const tick = (dt: number) => {
    if (!o.alive()) {
      E.hooks = E.hooks.filter((x) => x !== tick);
      bye.forEach((f) => f());
      return;
    }
    T += dt;
    tl += dt * settings.sway;
    if (at >= 0) {
      at += dt;
      while (seq.length && at >= seq[0][0]) seq.shift()![1]();
    }
    while (flick.length && T >= flick[0][0]) X.on = flick.shift()![1];
    swarm = damp(swarm, on ? 1 : 0, on ? 0.55 : 1.4, dt);
    const k = X.k;
    E.pool.key.intensity = (w.key?.i || 17) * k * gain;
    /* eyes that are used to the dark see less color, and the sky is not ink */
    E.post.p.exposure = lerp(low * full, full, smooth(0, 1, k));
    E.post.p.sat = color * lerp(when === 'morning' ? 0.9 : 0.55, 1, smooth(0, 1, k));
    const n = clamp((swarm - 0.06) * 1.2) * most;
    /* before the light comes on there is only one, and it keeps looking */
    own.m.uniforms.uOn.value = Math.max(n, one);
    near.m.uniforms.uOn.value = n;
    near.m.uniforms.uWd.value = 0.75 + wide * 5;
    /* the path of the camera is as slow as breathing, and the lamp never moves on the glass */
    from.set(EYE.x + 0.45 * Math.sin(tl * 0.09), EYE.y + 0.05 * Math.sin(tl * 0.13), EYE.z);
    shot.from.copy(from);
    shot.to.copy(from);
    aim(from, LAMP, spot(), look);
    shot.a.copy(look);
    shot.b.copy(look);
    if (follow > 0) {
      follow -= dt;
      const p = V((ptr.x / innerWidth) * 2 - 1, 1 - (ptr.y / innerHeight) * 2, 0.5)
        .unproject(E.cam)
        .sub(E.cam.position)
        .normalize()
        .multiplyScalar(4.4)
        .add(E.cam.position);
      if (!mid.lengthSq()) mid.copy(LAMP);
      mid.lerp(follow > 1.2 ? p : LAMP, 1 - Math.exp(-dt * 3.2));
      own.centres([mid], 999);
      if (follow <= 0) {
        own.centres([LAMP], 999);
        mid.set(0, 0, 0);
      }
    }
    for (const f of [...extras]) if (!f(dt)) extras = extras.filter((x) => x !== f);
    if (dev !== E.input.dev) {
      dev = E.input.dev;
      legend();
    }
    if (step && !body.hidden) {
      ring -= dt;
      if (ring <= 0) {
        /* it rings once when the plate comes, and goes on for as long as somebody stays on that row */
        const f = document.activeElement?.closest('.frow');
        if (ring > -1 || f === body.querySelector('.frow')) bell();
        ring = 5;
      }
    }
  };
  E.hooks.push(tick);
  L?.set(0.92);
  await seen(L ? 20 : 4);
  if (!o.alive()) return;
  L?.set(1);
  ui.open({ el }, true);
  ui.fade(0, L ? 0 : 1.6);
  L?.done();
}

/** a name under the mailbox, so dark that it shows whether the picture is too dark */
function board(w: World) {
  const t = paint('front-maki', 512, 176, (g, a, b) => {
    g.fillStyle = '#0d0f10';
    g.fillRect(0, 0, a, b);
    g.strokeStyle = '#191b1b';
    g.lineWidth = 8;
    g.strokeRect(10, 10, a - 20, b - 20);
    g.fillStyle = '#3d3d38';
    fit(g, 'The Makis', a / 2, b / 2 + 8, a * 0.84, 104, F.mk);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.19), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(BOX.x, 0.22, BOX.z + 0.06);
  w.scene.add(m);
  /* a frame that takes the light like the railing behind it, or the board is a hole in the picture */
  const b = new Builder();
  b.use(mat('wood', { rough: 0.8 }), '#c9c2b0');
  for (const y of [0.089, -0.111]) b.box(0, y, 0.004, 0.6, 0.022, 0.03);
  for (const x of [0.289, -0.289]) b.box(x, -0.1, 0.004, 0.022, 0.2, 0.03);
  b.build(m);
}
/** once a year, for an hour: a lamp where none stood. Nothing flies round it. It is never seen moving */
function wrong(w: World, away: () => boolean) {
  const g = new THREE.Group(),
    post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 3.3, 10), mat('metal', { rough: 0.7 }) as THREE.Material),
    bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), glow('#e4efe0', 7)),
    q = halo('#dcebd8', 2.6, 0.5);
  post.position.y = 1.65;
  bulb.position.y = q.position.y = 3.35;
  g.add(post, bulb, q);
  w.scene.add(g);
  const l = w.light(0, 0, 0, '#dfeedd', 26, 10, { mesh: bulb, halo: q, pri: 1.5 }),
    AT = [
      [-9.5, 3],
      [-7.6, 6.6],
      [-5.6, 9.2],
      [-3.2, 11.4],
    ];
  let i = 0,
    t = 0,
    was = false;
  const put = () => {
    g.position.set(AT[i][0], -0.55, AT[i][1]);
    l.p.set(AT[i][0], 2.6, AT[i][1]);
  };
  put();
  w.ups.push((dt) => {
    t += dt;
    const a = away() || document.hidden;
    /* it only moves while you are looking at something else */
    if (a && !was && t > 6 && i < AT.length - 1) {
      i++;
      put();
      t = 0;
    }
    was = a;
  });
}

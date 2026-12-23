// The first screen: the Makis' porch at night, and one thing to press. Before that the same porch drawn on the page
// (index.html) while the game is still being built, and after it the name, the menu and a few things nobody mentions.
import * as THREE from 'three';
import './front.css';
import { LOGO, NAME } from '../name';
import { E, settings, store } from '../core/engine';
import { A } from '../core/audio';
import { C, V, clamp, damp, isTouch, lerp, nextFrame, smooth } from '../core/util';
import type { World } from '../core/world';
import { Moths, halo } from '../gfx/fx';
import { glow, mat } from '../gfx/materials';
import { Dog } from '../actors/creatures';
import { paint, fit, F } from '../kit/signs';
import { house } from '../levels/house';
import { h, fmt } from './dom';
import { bell, four, pair, plate } from './comfort';
import { ui } from './ui';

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
/** the first press on this page. True if anything can be heard */
export async function wake(): Promise<boolean> {
  const a = A as any,
    first = !woken;
  woken = true;
  if (a.wake) return (await a.wake()) !== false;
  A.unlock();
  ui.apply();
  if (first) ui.snd('switch', { v: 0.7 });
  await new Promise((r) => setTimeout(r, 700));
  return a.c?.state === 'running';
}
/** a phone that is allowed to: the whole screen, lying on its side */
const whole = () => {
  const d: any = document.documentElement;
  if (!isTouch() || document.fullscreenElement) return;
  try {
    d.requestFullscreen?.({ navigationUI: 'hide' })
      ?.then(() => (screen.orientation as any)?.lock?.('landscape'))
      ?.catch(() => 0);
  } catch {
    /* it can be played without */
  }
};

/** what the first screen has to know about whoever is sitting there. main.ts tells it */
export interface Host {
  /** false as soon as something else is on the screen */
  alive: () => boolean;
  /** nobody has played on this tape yet */
  fresh: boolean;
  /** the light is off, and somebody has to turn it on */
  dark: boolean;
  /** 0 to 1: how much of the season has been seen. More moths */
  far: number;
  /** Duane has been noticed somewhere */
  loon: boolean;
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
    low = when === 'night' ? 0.5 : when === 'dusk' ? 0.72 : 0.96,
    own = w.obj.moths as Moths,
    near = new Moths(26 + Math.round(34 * o.far), {
      path: [V(-0.2, 0.9, 17.4), V(0.2, 1.5, 14.2), V(0.4, 1.1, 10.6), V(0.9, 2.2, 7.4), V(1.3, 2.25, 5.5), V(1.36, 2.02, 4.8)],
      size: 0.058,
      glow: 0.5,
      c: '#ffe2b0',
    });
  own.mesh.visible = true;
  own.m.uniforms.uSz.value = 0.075;
  near.m.uniforms.uWd.value = 0.75;
  w.scene.add(near.mesh);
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
          plate('four', ...four(true)),
          h('button', { type: 'button', class: 'go', 'data-first': true, onclick: () => start() }, 'Start episode one'),
          small,
          less,
        )
      : h('div', {}, h('div', { class: 'list' }, ...o.lines()), small, less);
  body.querySelectorAll<HTMLElement>('.row, .go, .list button, .long, .less').forEach((e, i) => e.style.setProperty('--i', String(i)));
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
        : o.fresh
          ? h('div', { class: 'keys' })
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
    const k = ui.root && (el.querySelector('.keys') as HTMLElement | null);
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
    whole();
    store.set('here', { t: Date.now() });
    wake().then((heard) => {
      if (heard) return;
      settings.captions = true;
      hush.textContent = 'No sound here. The words for sounds are on.';
      hush.hidden = false;
    });
    const alone = !(A as any).wake;
    seq = [
      [0.15, () => light(true)],
      [0.5, () => el.classList.add('come')],
      [0.6, () => sw.classList.add('gone')],
      [0.9, () => alone && A.music('title', 0.2)],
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

  // ---- things nobody mentions: a word typed here, or a finger on the right spot
  let word = '',
    follow = 0;
  const mid = V(),
    ptr = { x: 0, y: 0 };
  let extras: ((dt: number) => boolean)[] = [];
  const say = (t: string, sec = 4) => {
    const p = h('p', { class: 'aside', html: fmt(t) });
    el.querySelectorAll('.aside').forEach((x) => x.remove());
    el.append(p);
    let k = sec;
    extras.push((dt) => {
      k -= dt;
      if (k < 0.5) p.classList.add('bye');
      if (k < 0) p.remove();
      return k > 0;
    });
  };
  let busy: Record<string, boolean> = {};
  const once = (k: string, f: () => Promise<void> | void) => {
    if (busy[k]) return;
    busy[k] = true;
    Promise.resolve(f()).finally(() => (busy[k] = false));
  };
  const until = (sec: number, f?: (k: number, dt: number) => void) =>
    new Promise<void>((res) => {
      let t = 0;
      extras.push((dt) => {
        t += dt;
        f?.(Math.min(1, t / sec), dt);
        if (t >= sec) res();
        return t < sec;
      });
    });
  const WORDS: Record<string, () => void> = {
    /* they come to you instead */
    MOTH: () => {
      follow = 12;
      A.sfx('moth', { v: 0.7 });
    },
    TOAST: () => once('toast', () => toast(w, until)),
    LOON: () => once('loon', () => duane(w, until)),
    DUANE: () => once('loon', () => duane(w, until)),
    BISCUIT: () => once('dog', () => moose(w, until)),
    MOOSE: () => once('dog', () => moose(w, until)),
    BELL: () =>
      once('bell', async () => {
        A.sfx('handbell', { v: 0.8 });
        await until(3.4, (k) => (wide = Math.sin(Math.min(1, k * 1.25) * Math.PI)));
        wide = 0;
      }),
    LAMP: () => light(!on),
    LIGHT: () => light(!on),
    DEZ: () => {
      A.sfx('radio', { v: 0.6 });
      say('**Statistics here.** You are not on my list of people who have this channel. Over.', 6);
    },
    PASTY: () => say('There were four. There are always four.', 5),
    WREN: () =>
      once('wren', async () => {
        A.sfx('hum5', { v: 0.5 });
        say('Somebody hums five notes, and stops, as if that were the end.', 6);
        await until(6);
      }),
  };
  const typed = (e: KeyboardEvent) => {
    if (!o.alive()) return removeEventListener('keydown', typed);
    if (e.key.length !== 1 || !on || el.offsetParent === null) return;
    word = (word + e.key.toUpperCase()).slice(-12);
    const k = Object.keys(WORDS).find((x) => word.endsWith(x));
    if (k) {
      word = '';
      WORDS[k]();
    }
  };
  addEventListener('keydown', typed);
  el.addEventListener('pointermove', (e) => ((ptr.x = e.clientX), (ptr.y = e.clientY)));
  el.addEventListener('click', (e) => {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    if ((e.target as Element).closest('button:not(.wall),input,.deck')) return;
    if (at >= 0 && at < 98 && body.hidden) return press();
    if (o.dark && at < 0) return press();
    if (!body.hidden) {
      const by = (p: THREE.Vector3, r: number) => {
        const [x, y] = onGlass(p);
        return Math.hypot(x - e.clientX, y - e.clientY) < r;
      };
      if (by(LAMP, 46)) light(!on);
      else if (by(BOX, 44)) WORDS.TOAST();
    }
  });
  if (eerie) wrong(w, () => ui.menu?.el !== el);
  if (o.loon) {
    const g = loon();
    g.position.set([-3.6, -5.2, 4.9, -1.9][now.getDate() % 4], -0.55, 9.4 + (now.getDate() % 3) * 0.6);
    g.rotation.y = 0.6 + (now.getDate() % 5) * 0.3;
    w.scene.add(g);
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
    E.pool.key.intensity = (w.key?.i || 17) * k;
    E.post.p.exposure = lerp(low * full, full, smooth(0, 1, k));
    const n = clamp((swarm - 0.06) * 1.2) * most;
    own.m.uniforms.uOn.value = n;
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
        const f = document.activeElement?.closest('.row');
        if (ring > -1 || f === body.querySelector('.row')) bell();
        ring = 5;
      }
    }
  };
  E.hooks.push(tick);
  L?.set(0.92);
  await nextFrame();
  await nextFrame();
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
}
type Until = (sec: number, f?: (k: number, dt: number) => void) => Promise<void>;
/** TOAST: out of the mailbox, both sides done */
async function toast(w: World, until: Until) {
  const s = new THREE.Shape();
  s.moveTo(-0.09, -0.09);
  s.lineTo(0.09, -0.09);
  s.lineTo(0.09, 0.03);
  s.bezierCurveTo(0.13, 0.05, 0.12, 0.11, 0.06, 0.1);
  s.lineTo(-0.06, 0.1);
  s.bezierCurveTo(-0.12, 0.11, -0.13, 0.05, -0.09, 0.03);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }),
    m = [glow('#c98a45', 0.55), glow('#6e4220', 0.6)],
    two = [-0.05, 0.05].map((x) => {
      const q = new THREE.Mesh(g, m);
      q.position.set(BOX.x + x, BOX.y - 0.05, BOX.z + 0.05);
      w.scene.add(q);
      return q;
    });
  A.sfx('toaster', { v: 0.8 });
  A.sfx('ding', { v: 0.7 });
  const v = [V(-0.55, 4.5, 0.2), V(0.4, 4.9, 0.35)];
  await until(2.6, (k, dt) =>
    two.forEach((q, i) => {
      if (q.position.y < -0.5 && v[i].y < 0) return;
      v[i].y -= 9.8 * dt * 0.8;
      q.position.addScaledVector(v[i], dt);
      q.rotation.x += dt * (5 + i * 2);
      q.rotation.z += dt * (i ? -3 : 2.4);
      if (q.position.y < -0.5) {
        q.position.y = -0.52;
        q.rotation.set(-Math.PI / 2, 0, i * 0.7);
        A.sfx('cards', { v: 0.4 });
      }
      void k;
    }),
  );
  await until(9);
  for (const q of two) q.removeFromParent();
  g.dispose();
}
/** a plastic lawn loon */
function loon() {
  const g = new THREE.Group(),
    black = mat(null, { rough: 0.35 }),
    add = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, s = [1, 1, 1], r = 0) => {
      const m = new THREE.Mesh(geo, (black as THREE.Material).clone());
      (m.material as any).color = C(c);
      m.position.set(x, y, z);
      m.scale.fromArray(s);
      m.rotation.x = r;
      m.castShadow = true;
      g.add(m);
    },
    ball = new THREE.SphereGeometry(1, 18, 14);
  add(ball, '#15181a', 0, 0.36, 0, [0.12, 0.1, 0.25]);
  add(ball, '#e8e6da', 0, 0.33, 0.06, [0.1, 0.085, 0.2]);
  add(new THREE.CylinderGeometry(0.035, 0.055, 0.17, 12), '#15181a', 0, 0.48, 0.2, [1, 1, 1], 0.25);
  add(new THREE.CylinderGeometry(0.04, 0.045, 0.03, 12), '#e8e6da', 0, 0.47, 0.2, [1, 1, 1], 0.25);
  add(ball, '#15181a', 0, 0.58, 0.24, [0.05, 0.047, 0.07]);
  add(new THREE.ConeGeometry(0.017, 0.12, 8), '#23282a', 0, 0.575, 0.35, [1, 1, 1], Math.PI / 2);
  for (const s of [1, -1]) {
    add(ball, '#c8402c', s * 0.044, 0.595, 0.265, [0.009, 0.009, 0.009]);
    for (let i = 0; i < 9; i++)
      add(
        ball,
        '#f0eee2',
        s * (0.05 + 0.02 * (i % 3)),
        0.445 - 0.02 * (i % 3) ** 1.3,
        -0.16 + 0.05 * Math.floor(i / 3) * 1.6 + 0.02 * (i % 2),
        [0.011, 0.006, 0.011],
      );
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), '#9aa09c', s * 0.04, 0.14, 0);
  }
  return g;
}
/** LOON: Duane belongs on somebody else's lawn */
async function duane(w: World, until: Until) {
  const g = loon();
  g.scale.setScalar(1.15);
  g.rotation.y = Math.PI / 2;
  g.position.set(-9, -0.55, 11.4);
  w.scene.add(g);
  A.sfx('loon', { v: 0.7, rev: 0.8 });
  const hop = (a: number, b: number, sec: number) =>
    until(sec, (k) => {
      g.position.x = lerp(a, b, k);
      const q = Math.abs(Math.sin(k * sec * 7));
      g.position.y = -0.55 + 0.07 * q;
      g.rotation.z = 0.07 * Math.sin(k * sec * 7);
    });
  await hop(-9, 0.7, 5.2);
  await until(0.5);
  await until(0.35, (k) => (g.rotation.y = Math.PI / 2 - (Math.PI / 2 - 0.1) * k));
  await until(2.2);
  await until(0.3, (k) => (g.rotation.y = 0.1 + (Math.PI / 2 - 0.1) * k));
  await hop(0.7, 10, 4.6);
  g.removeFromParent();
}
/** BISCUIT: who said biscuit? */
async function moose(w: World, until: Until) {
  const d = new Dog().add(w),
    y = (x: number, z: number) => w.phys.ground(x, z, 3),
    to = (x: number, z: number, v: number) => Promise.race([d.walk(V(x, y(x, z), z), v), until(9)]);
  A.sfx('bark', { v: 0.6 });
  d.put(-9, y(-9, 10.6), 10.6, Math.PI / 2);
  d.wag = 1;
  await to(1.5, 14.2, 4.6);
  d.sitT = 1;
  d.yaw = 0.15;
  await until(0.7);
  A.sfx('bark', { v: 0.8 });
  d.bark = 1;
  await until(2.6);
  d.sitT = 0;
  await to(10, 11.6, 4.4);
  d.remove();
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

// Things nobody mentions: what a word typed at the title does, and a finger on the right spot. Harmless, short, each a different one.
// Whoever wants to add one: a line in WORDS here, or a file of their own, `src/play/finds/porch.ts`, with `export const words` (the same kind
// of table) and `export function visit(s: Stage)`, which is called once every time the porch comes up.
import * as THREE from 'three';
import { A } from '../core/audio';
import { V, lerp } from '../core/util';
import type { World } from '../core/world';
import { Builder } from '../gfx/builder';
import { Moths, halo } from '../gfx/fx';
import { glow, mat } from '../gfx/materials';
import { Actor } from '../actors/actor';
import { Dog } from '../actors/creatures';
import { fit, F, paint } from '../kit/signs';
import { loon } from '../kit/landmarks';
/** the porch, for whoever wants to do something on it */
export interface Stage {
  w: World;
  /** wait. `f` runs every frame with 0 to 1, and with the seconds since the last one. It never comes back once the porch is gone */
  until: (sec: number, f?: (k: number, dt: number) => void) => Promise<void>;
  /** a line on the glass. `who` is an id from VOICE (then it is heard as well), or '' for something that nobody says */
  say: (who: string, text: string, sec?: number) => void;
  /** a word at a place on the glass, 0 to 1 from the top left */
  pop: (text: string, x: number, y: number, sec?: number) => void;
  /** the porch light */
  light: (on: boolean) => void;
  lit: () => boolean;
  /** off for a moment, and on again */
  dark: (sec: number) => Promise<void>;
  /** how bright the lamp is, times the usual, until the porch comes up again */
  bright: (k: number) => void;
  /** the moths come to the pointer for so many seconds */
  follow: (sec: number) => void;
  /** 0: round the lamp as always, 1: all over the garden */
  spread: (k: number) => void;
  /** somebody starts to play: whatever still makes a sound here has to stop */
  leave: (f: () => void) => void;
  /** what one can see from the road */
  at: Record<'lamp' | 'box' | 'door' | 'step' | 'rail' | 'road', THREE.Vector3>;
}
export type Word = (s: Stage) => void | Promise<void>;
/** build something small and put it there. Gives back the group; `gone(g)` takes it away */
const made = (s: Stage, p: THREE.Vector3, f: (b: Builder) => void) => {
  const g = new THREE.Group(),
    b = new Builder();
  f(b);
  b.build(g);
  g.position.copy(p);
  s.w.scene.add(g);
  return g;
};
const gone = (g: THREE.Object3D) => {
  g.removeFromParent();
  g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
};
/** a second light on the porch that nobody has to switch */
const lamp = (s: Stage, p: THREE.Vector3, c: string, i: number, r: number) => {
  const l = s.w.light(0, 0, 0, c, i, r, { pri: 1.6 });
  l.p.copy(p);
  l.on = false;
  return l;
};

let loons = 0;
/** where the loon stands the next time somebody looks. The last place is much too close */
const LOON: [THREE.Vector3, number][] = [
  [V(2.55, 0.8, 6.36), 0.15],
  [V(2.6, 0.7, 12.3), 0.05],
  [V(1.2, -0.55, 14.4), 0.5],
  [V(2.62, 0.17, 17.15), -0.16],
];
let bird: THREE.Group | null = null;
/** porch lights on the far side, left of the house: where they are and what kind of bulb somebody has bought */
const SHORE: [number, number, string][] = [
  [-59.4, -1.7, '#ffb45c'],
  [-42.6, -1.5, '#ffc47c'],
  [-51.8, -1.8, '#ffa84e'],
  [-46.2, -1.6, '#ffd08c'],
  [-56.3, -1.4, '#ffbc68'],
  [-49.9, -1.6, '#ffb45c'],
  [-53.6, -1.5, '#ffdca8'],
  [-44.6, -1.9, '#ffae54'],
];
let town: THREE.Group | null = null;

export const WORDS: Record<string, Word> = {
  /* they come to you instead */
  MOTH(s) {
    A.sfx('moth', { v: 0.7 });
    s.follow(12);
  },
  /* out of the mailbox, both sides done */
  async TOAST(s) {
    const k = new THREE.Shape();
    k.moveTo(-0.09, -0.09);
    k.lineTo(0.09, -0.09);
    k.lineTo(0.09, 0.03);
    k.bezierCurveTo(0.13, 0.05, 0.12, 0.11, 0.06, 0.1);
    k.lineTo(-0.06, 0.1);
    k.bezierCurveTo(-0.12, 0.11, -0.13, 0.05, -0.09, 0.03);
    const g = new THREE.ExtrudeGeometry(k, { depth: 0.022, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }),
      m = [glow('#c98a45', 0.55), glow('#6e4220', 0.6)],
      two = [-0.05, 0.05].map((x) => {
        const q = new THREE.Mesh(g, m);
        q.position.copy(s.at.box).add(V(x, 0, 0.05));
        s.w.scene.add(q);
        return q;
      }),
      v = [V(-0.55, 4.5, 0.2), V(0.4, 4.9, 0.35)];
    A.sfx('toaster', { v: 0.8 });
    A.sfx('ding', { v: 0.7 });
    await s.until(2.6, (_, dt) =>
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
      }),
    );
    await s.until(9);
    two.forEach((q) => q.removeFromParent());
    g.dispose();
  },
  /* somebody has been here, a moment ago */
  async PASTY(s) {
    const g = made(s, s.at.box.clone().add(V(0, 0.005, 0.02)), (b) => {
      b.use(mat('kraft', { rough: 1 }), '#c79a62');
      b.box(0, 0, 0, 0.2, 0.19, 0.14, { r: 0.012 });
      b.push().t(0, 0.18, 0).rx(0.12);
      b.box(0, 0, 0, 0.196, 0.045, 0.05, { r: 0.01 });
      b.pop();
    });
    const t = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.13),
      new THREE.MeshBasicMaterial({
        transparent: true,
        map: paint('front-four', 128, 128, (c, a, h) => {
          c.clearRect(0, 0, a, h);
          c.fillStyle = '#4a2413';
          fit(c, '4', a / 2, h / 2 + 6, a, 112, F.mk);
        }),
      }),
    );
    t.position.set(0, 0.095, 0.0735);
    const steam = [0, 1, 2, 3].map(() => {
      const h = halo('#cfd4d2', 0.2, 0);
      g.add(h);
      return h;
    });
    g.add(t);
    g.rotation.y = -0.12;
    A.sfx('paper', { v: 0.6 });
    await s.dark(0.1);
    let n = 0;
    await s.until(14, (_, dt) => {
      n += dt;
      steam.forEach((h, i) => {
        const k = (n * 0.32 + i / 4) % 1;
        h.position.set(0.03 * Math.sin(n * 1.7 + i * 2), 0.22 + k * 0.42, 0.02);
        h.scale.setScalar(0.12 + 0.22 * k);
        h.material.opacity = 0.2 * Math.sin(Math.PI * k);
      });
    });
    await s.dark(0.1);
    gone(g);
  },
  /* he is never seen moving */
  async LOON(s) {
    if (bird && bird.parent !== s.w.scene) {
      bird = null;
      loons = 0;
    }
    A.sfx('loon', { v: 0.7, rev: 0.8 });
    await s.until(0.9);
    await s.dark(0.16);
    if (bird) gone(bird);
    bird = null;
    const p = LOON[loons++ % (LOON.length + 1)];
    if (!p) return;
    bird = made(s, p[0], (b) => loon(b, 0, 0, 0, p[1], 1.12));
  },
  /* the oldest joke of every playground */
  async DUANE(s) {
    A.sfx('knock', { v: 0.8, p: s.at.door });
    await s.until(1.1);
    s.say('june', 'Who’s there?', 1.6);
    await s.until(1.8);
    s.say('toby', 'Duane.', 1.3);
    await s.until(1.5);
    s.say('june', '...Duane who?', 1.6);
    await s.until(1.9);
    s.say('toby', 'Duane the lake, I’m *dwowning*.', 3);
    await s.until(3.4);
    s.say('june', 'Go to bed.', 2);
    await s.until(2);
  },
  /* he never said much */
  async BISCUIT(s) {
    const g = made(s, s.at.box.clone().add(V(0.01, 0, 0.1)), (b) => {
        b.use(mat(null, { rough: 0.35, env: 1.2, key: 'frog' }), '#6f9a3c');
        b.sphere(0, 0.045, 0, 0.06, 0.043, 0.07, 14, 10);
        b.sphere(0, 0.075, 0.045, 0.046, 0.03, 0.045, 12, 8);
        for (const k of [1, -1]) {
          b.sphere(k * 0.054, 0.024, -0.03, 0.028, 0.022, 0.05, 8, 6);
          b.sphere(k * 0.04, 0.014, 0.062, 0.014, 0.012, 0.03, 8, 6);
          b.sphere(k * 0.028, 0.104, 0.05, 0.015, 0.015, 0.015, 10, 8);
        }
        b.col('#d8d79a').sphere(0, 0.048, 0.062, 0.036, 0.02, 0.032, 10, 8);
        b.col('#171a10');
        for (const k of [1, -1]) b.sphere(k * 0.031, 0.105, 0.061, 0.009, 0.007, 0.007, 8, 6);
      }),
      q = s.at.box.clone();
    g.scale.setScalar(1.35);
    const x0 = q.x - 1.6,
      hop = (a: THREE.Vector3, b: THREE.Vector3, h: number, sec: number) =>
        s.until(sec, (k) => {
          g.position.lerpVectors(a, b, k);
          g.position.y += Math.sin(k * Math.PI) * h;
          g.scale.set(1.35, 1.35 * (1 + 0.25 * Math.sin(k * Math.PI)), 1.35);
        }),
      grass = (x: number) => V(x, -0.53, q.z + 0.5),
      top = V(q.x + 0.01, q.y, q.z + 0.1);
    await hop(grass(x0), grass(x0 + 0.8), 0.35, 0.45);
    A.sfx('cards', { v: 0.12 });
    await s.until(0.5);
    await hop(grass(x0 + 0.8), top, 0.7, 0.6);
    A.sfx('cards', { v: 0.2 });
    await s.until(1.2);
    s.say('', 'He never said much.', 4);
    await s.until(4.4, (k) => {
      const b = 1 + 0.05 * Math.sin(k * 34);
      g.scale.set(1.35 * b, 1.35, 1.35 * b);
    });
    await hop(top, grass(q.x + 1.1), 0.5, 0.6);
    await s.until(0.4);
    await hop(grass(q.x + 1.1), grass(q.x + 2.6), 0.4, 0.6);
    gone(g);
  },
  /* his own song, out of the kitchen. The theme lets him */
  async FROG(s) {
    A.music(null, 0.7);
    await s.until(0.6);
    const t = A.song('frog', { medium: 'am', from: 'V', to: 'V', v: 0.9, p: V(-2.5, 1.4, 2) });
    s.leave(() => t.stop(0.5));
    await s.until(10.5);
    t.stop(1.2);
    A.music('title', 3);
  },
  /* he heard that */
  async MOOSE(s) {
    const d = new Dog().add(s.w),
      y = (x: number, z: number) => s.w.phys.ground(x, z, 3),
      to = (x: number, z: number, v: number) => Promise.race([d.walk(V(x, y(x, z), z), v), s.until(9)]),
      up = lamp(s, V(-3, 4.3, 3.2), '#ffd9a0', 16, 6);
    A.sfx('bark', { v: 0.6 });
    d.put(-9, y(-9, 10.6), 10.6, Math.PI / 2);
    d.wag = 1;
    await to(1.5, 14.2, 4.6);
    d.sitT = 1;
    d.yaw = 0.15;
    await s.until(0.7);
    A.sfx('bark', { v: 0.8 });
    d.bark = 1;
    await s.until(0.8);
    up.on = true;
    A.sfx('click', { v: 0.4 });
    s.say('ray', '*Moose.*', 1.6);
    await s.until(2);
    d.sitT = 0;
    up.on = false;
    await to(10, 11.6, 4.4);
    d.remove();
  },
  async BELL(s) {
    A.sfx('handbell', { v: 0.8 });
    await s.until(3.4, (k) => s.spread(Math.sin(Math.min(1, k * 1.25) * Math.PI)));
    s.spread(0);
  },
  /* Toby is right */
  async LAMPS(s) {
    const g = made(s, V(6.2, -0.55, 8.6), (b) => {
        b.use(mat('metal', { rough: 0.7 }), '#3a4240');
        b.cyl(0, 0, 0, 0.07, 0.045, 3.3, 10);
        b.cyl(0, 3.24, 0, 0.12, 0.05, 0.1, 10);
      }),
      ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), glow('#e4efe0', 7)),
      h = halo('#dcebd8', 2.6, 0.5),
      l = lamp(s, V(6.2, 2.6, 8.6), '#dfeedd', 24, 9);
    ball.position.y = h.position.y = 3.4;
    g.add(ball, h);
    const on = (v: boolean) => ((ball.visible = h.visible = v), (l.on = v));
    on(false);
    s.say('toby', 'Eight. Nine. Ten. *And one.*', 2.6);
    await s.until(2.1);
    A.sfx('bulbin', { v: 0.6 });
    on(true);
    await s.until(1.4);
    s.say('june', 'There’s ten, Toby.', 2.2);
    await s.until(3);
    await s.dark(0.2);
    on(false);
    gone(g);
  },
  /* the whole class, one after the other */
  async HERE(s) {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const p = 1.15 + ((i * 7) % 12) * 0.045;
      A.say(p, 'Here.', 0.5, { who: 'crowd', pace: 1.1, v: 0.7 } as any);
      s.pop('Here.', 0.53 + ((i * 5) % 12) * 0.036, 0.7 + ((i * 7) % 5) * 0.045, 1.5);
      await s.until(i === n - 2 ? 1.5 : 0.3 + ((i * 3) % 4) * 0.05);
    }
    await s.until(1.5);
  },
  /* the plow goes by behind you. You only see its light, and who flies with it */
  async WINDROW(s) {
    const l = lamp(s, V(-15, 2.4, 16), '#ffa438', 60, 13),
      m = new Moths(18, { size: 0.05, glow: 0.8, c: '#ffd9a0' }),
      p = V();
    s.w.scene.add(m.mesh);
    m.m.uniforms.uWd.value = 1.4;
    l.on = true;
    const go = A.loop('engine', { v: 0 });
    s.leave(() => go.stop(0.5));
    go.vol(0.5, 1.6);
    let t = 0;
    await s.until(6.5, (k, dt) => {
      t += dt;
      const x = lerp(-15, 19, k);
      l.p.set(x, 2.4, 15.6);
      l.i = 60 * (0.25 + 0.75 * Math.max(0, Math.sin(t * 7.5)));
      m.centres([p.set(x, 1.35, 15.2)], 18);
      if (k > 0.55) go.vol(0.5 * (1 - (k - 0.55) / 0.45), 0.2);
    });
    go.stop(0.8);
    l.on = false;
    gone(m.mesh);
  },
  async OFF(s) {
    if (!s.lit()) return;
    A.sfx('switch', { v: 0.7 });
    s.light(false);
    await s.until(3);
    s.say('ray', 'Leave it *on*.', 2.4);
    await s.until(0.7);
    A.sfx('switch', { v: 0.7 });
    s.light(true);
  },
  /* nothing happens. It only gets a little brighter */
  LINNEA(s) {
    s.bright(1.45);
  },
  /* the window over the porch: hers */
  async GOODNIGHT(s) {
    const desk = (on: boolean) => {
      A.sfx('click', { v: 0.4 });
      s.w.setLights('desk', on);
    };
    await s.until(0.5);
    desk(true);
    await s.until(1.5);
    s.say('june', 'I’m *asleep*.', 2.2);
    await s.until(1.7);
    desk(false);
    await s.until(1);
  },
  /* everybody along the shore, one after the other. They stay on */
  async MARROW(s) {
    if (town?.parent === s.w.scene) return;
    town = new THREE.Group();
    s.w.scene.add(town);
    for (const [x, y, c] of SHORE) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(c, 5)),
        q = halo(c, 2.1, 0.42),
        /* and once more in the water */
        r = halo(c, 1, 0.16);
      p.position.set(x, y, -60);
      q.position.copy(p.position);
      r.position.set(x, y - 2.1, -60);
      r.scale.set(0.5, 2.6, 1);
      town.add(p, q, r);
      A.sfx('click', { v: 0.12, r: 0.8 + town.children.length * 0.012 });
      await s.until(0.3 + ((x * -7) % 3) * 0.12);
    }
  },
  async WREN(s) {
    A.sfx('hum5', { v: 0.5 });
    s.say('', 'Somebody hums five notes, and stops, as if that were the end.', 6);
    await s.until(6);
  },
  /* people who are at home */
  JUNE: (s) => s.say('june', 'I heard *typing*. Say something, so I have a level.', 4.5),
  TOBY: (s) => s.say('toby', 'I’m *hungry*.', 2.5),
  DEZ(s) {
    A.sfx('radio', { v: 0.6 });
    s.say('dez', 'Statistics here. You are not on my list of people who have this channel. Over.', 6);
  },
  VIC(s) {
    A.sfx('radio', { v: 0.5 });
    s.say('vic', 'You’re listening to WMRW. Somebody has to.', 4.5);
  },
  FERN: (s) => s.say('fern', 'Kitchen’s closed. There’s pie.', 4),
  ADA: (s) => s.say('ada', 'It’s late, and you’re standing in the road. I’m not asking *why*.', 5),
  RAY: (s) => s.say('ray', 'It’s open. It’s always been open.', 4),
  GIL: (s) => s.say('gil', 'Evening. Uh. As you were.', 4),
  VALE(s) {
    s.say('vale', 'You are off by one.', 3.4);
  },
};
/** the same for a thumb: three knocks at the door bring one after the other */
const ROUND = ['TOAST', 'LOON', 'BISCUIT', 'MOOSE', 'PASTY', 'DUANE', 'LAMPS', 'BELL', 'HERE', 'FROG', 'WINDROW', 'WREN'];
let round = 0;
export const knocked = () => ROUND[round++ % ROUND.length];

/** at twelve past three in the morning, where the player is, somebody stands on the step */
export async function twelvePastThree(s: Stage) {
  await s.until(5);
  for (let i = 0; i < 3; i++) {
    A.sfx('knock', { v: 0.8, p: s.at.door });
    await s.until(0.55);
  }
  await s.until(1.4);
  await s.dark(0.25);
  const a = new Actor('wren').add(s.w);
  a.put(0.62, -0.02, 5.75, 0.12);
  for (const m of a.B.meshes) m.userData.soak = 1;
  await s.until(2.6);
  s.say('wren', 'Your light was on.', 4);
}

// What the hands can do up here when nobody is in a hurry. Each of these is one call and leaves everything as it was; `life.ts` hangs them on their places.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, lerp, PI, rng, smooth, TAU, V, canvas } from '../../core/util';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import type { Dog } from '../../actors/creatures';
import { Builder } from '../../gfx/builder';
import { canvasTex } from '../../gfx/textures';
import { pick } from '../../play/talk';
import type { Dir } from '../../story/director';
import { glide } from '../../story/kit';
import { hold } from './hold';
import { M } from './mats';
import { F, ROUND, Z } from './plan';
import type { Domino } from './domino';
import type { Outside } from './outside';
import type { Things } from './things';
import type { Garage } from './garage';
export type Who = 'june' | 'toby' | 'dez' | 'wren' | 'ada' | 'vic' | 'ray' | 'gil';
/** a line by whoever is being played, or [who, line] for somebody else, who only says it when they are here */
export type Line = string | [string, string, any?];
export const me = () => E.player.a?.id ?? '';
const quiet = (s: Dir) =>
  s.p<void>((res) => {
    let t = 0;
    return s.hook((dt) => {
      t += dt;
      if (t > 6 || !s.w.actors.some((a: any) => a.an?.talk)) res();
    });
  });
/** somebody who is on the same floor and near enough to answer */
export const here = (s: Dir, id: string): Actor | null => {
  const a = s.w.actors.find((q: any) => q.id === id) as any,
    p = E.player.pos;
  return a?.pos && Math.abs(a.pos.y - p.y) < 1.2 && a.pos.distanceTo(p) < 9 ? a : null;
};
/** each person has something else to say about it, or nothing */
export async function tell(s: Dir, by: Partial<Record<Who, Line[]>>) {
  const ls = by[me() as Who];
  if (!ls) return;
  await quiet(s);
  for (const l of ls) {
    const [id, t, o] = typeof l === 'string' ? [me(), l, {}] : l;
    if (id !== me() && !(o as any)?.far && !here(s, id)) continue;
    const to = id === me() ? undefined : E.player.a;
    await s.say(id, t, { to, ...(o as any) });
  }
}
/** black with a hole in it, right in front of the camera. 1: a knot-hole. 2: binoculars, of which one half is fog */
function mask(w: World, holes: 1 | 2) {
  const [cv, g] = canvas(1024, 512),
    r = rng(4);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  const cut = (x: number, R: number) => {
    const q = g.createRadialGradient(x, 256, R * 0.86, x, 256, R);
    q.addColorStop(0, 'rgba(0,0,0,1)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, 256, R, 0, TAU);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  };
  if (holes === 1) cut(512, 236);
  else {
    cut(392, 224);
    cut(640, 224);
    /* the other side is fog */
    g.save();
    g.beginPath();
    g.arc(640, 256, 212, 0, TAU);
    g.clip();
    g.globalCompositeOperation = 'destination-over';
    for (let i = 0; i < 26; i++) {
      const x = 560 + r() * 280,
        y = 60 + r() * 400,
        R = r.r(60, 150),
        q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, 'rgba(206,212,208,.34)');
      q.addColorStop(1, 'rgba(206,212,208,0)');
      g.fillStyle = q;
      if (x > 610) g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    g.restore();
  }
  const tex = canvasTex(cv),
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 }),
    );
  m.renderOrder = 90;
  m.frustumCulled = false;
  m.visible = false;
  w.scene.add(m);
  let k = 0;
  const late = (dt: number) => {
    const c = E.cam,
      d = 0.12,
      h = 2 * d * Math.tan((c.fov * PI) / 360),
      /* always wider than the picture */
      W = Math.max(h, (h * c.aspect) / 2) * 1.02,
      n = m.material as THREE.MeshBasicMaterial;
    n.opacity = damp(n.opacity, k, 14, dt);
    m.visible = n.opacity > 0.01 && !E.cine;
    m.scale.set(W, W, 1);
    m.quaternion.copy(c.quaternion);
    m.position.copy(c.position).add(V(0, 0, -d).applyQuaternion(c.quaternion));
    m.updateMatrixWorld();
  };
  E.late.push(late);
  return {
    set: (v: number) => void (k = v),
    off() {
      E.late = E.late.filter((h) => h !== late);
      m.removeFromParent();
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      tex.dispose();
    },
  };
}
const NUM = ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'Six.', 'Seven.', 'Eight.', 'Nine.', 'Ten.', 'And one.'];
/** out of the round window, with the binoculars if you lean closer. Lamps get counted. Answers how many it were, and whether the one too many was seen */
export async function lookOut(s: Dir): Promise<{ n: number; one: boolean }> {
  const O: Outside = s.w.obj.window,
    gl = mask(s.w, 2),
    all = [...O.lamps],
    seen = new Set<number>(),
    P = E.player;
  let yaw = 0,
    pitch = -0.1,
    z = 0,
    n = 0,
    cd = 0,
    stare = 0,
    shy = false;
  const dir = () => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)),
    eye = () => V(ROUND.x + yaw * 0.12, F + ROUND.y + 0.02, lerp(Z - 0.42, Z + 0.2, smooth(0, 0.6, z)));
  try {
    await hold(s, {
      hint: [['Mouse', 'Look'], ['W S', 'Binoculars'], ['use', 'Enough']], // prettier-ignore
      bot: 4,
      view: () => {
        const p = eye();
        return { p, a: p.clone().addScaledVector(dir(), 20), fov: lerp(54, 12, smooth(0.1, 1, z)) };
      },
      step(dt, _x, _y, t) {
        const i = E.input,
          k = lerp(1, 0.22, z);
        yaw = clamp(yaw - (i.lx + i.mx * dt * 0.9) * k, -0.62, 0.62);
        pitch = clamp(pitch - i.ly * k, -0.42, 0.28);
        z = clamp(z + i.my * dt * 1.2 + (s.fast ? 0 : 0));
        gl.set(z > 0.3 ? 1 : 0);
        cd -= dt;
        if (P.a) P.a.an.reach.R = z > 0.3 ? V(P.pos.x - 0.03, P.pos.y + P.a.look.h * 0.9, P.pos.z + 0.17) : null;
        if (z < 0.45 || t < 0.5) return;
        const d = dir(),
          p = eye(),
          one = O.one;
        const on = (q: THREE.Vector3, deg: number) => q.clone().sub(p).normalize().dot(d) > Math.cos((deg * PI) / 180);
        all.forEach((q, j) => {
          if (seen.has(j) || cd > 0 || !on(q, 1.7)) return;
          seen.add(j);
          cd = 0.55;
          if (n < 10) s.bark(me(), NUM[n++], { whisper: true, dur: 0.9 });
        });
        /* one more than there should be. It gets no number, and it does not care for being looked at */
        if (one && n >= 4 && on(one, 1.5)) {
          if (!seen.has(99) && cd <= 0) {
            seen.add(99);
            cd = 0.9;
            s.bark(me(), NUM[10], { whisper: true, dur: 1.2 });
          }
          stare += dt;
          if (stare > (O.oneLit ? 1.6 : 2.6) && !shy) {
            shy = true;
            A.sfx('powerdown', { v: O.oneLit ? 0.05 : 0.025, r: O.oneLit ? 1.6 : 2.3 });
            O.caught();
          }
        }
      },
    });
  } finally {
    gl.off();
    if (P.a) P.a.an.reach = {};
  }
  return { n, one: seen.has(99) };
}
/** down through the hole in the floor. If nobody is there, there is always the frog */
export async function spyDown(s: Dir) {
  const T: Things = s.w.obj.things,
    G: Garage = s.w.obj.garage,
    gl = mask(s.w, 1),
    p = V(T.spy.p.x, F - 0.09, T.spy.p.z);
  let yaw = 0.35,
    pitch = -1.02,
    hop = 1.4;
  T.spy.open(1);
  A.sfx('switch', { p: T.spy.p, v: 0.25, r: 0.7 });
  E.player.a?.do('low');
  await s.wait(0.35);
  gl.set(1);
  try {
    await hold(s, {
      cut: true,
      hint: [['Mouse', 'Look round'], ['use', 'Enough']], // prettier-ignore
      bot: 3,
      view: () => ({ p, a: p.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))), fov: 74 }),
      step(dt, x, y) {
        yaw = clamp(yaw - x * 1.2, -2.9, 2.9);
        pitch = clamp(pitch + y * 0.9, -1.45, -0.3);
        hop -= dt;
        if (hop < 0) {
          hop = 4 + Math.random() * 5;
          G.frog.hop();
        }
      },
    });
  } finally {
    gl.off();
    T.spy.open(0);
  }
  A.sfx('switch', { p: T.spy.p, v: 0.2, r: 0.55 });
}
/** what is in the air over Marrow, for somebody with a coil, a stone and no battery */
const AIR: Record<string, string[]> = {
  mon: [
    "...the lake is down nine feet. If you find an anchor out there, it's green and it's mine.",
    'Church supper Thursday. Bring a dish. Not the one from last time.',
    "Four oh nine. Forty-six degrees. That's all the degrees we've got today.",
  ],
  tue: [
    '...meeting at the firehouse at four. Bring a flashlight and a thermos.',
    'He is nine. Green hat, hockey sweater, number fourteen. He answers to Toby.',
    "If you own a shed, folks, go and look in it. Then look in your neighbor's.",
  ],
  sat: [
    "He's home. I am told he has had three breakfasts. Thank you, everybody.",
    'The coffee at the firehouse goes on until it is gone.',
    'Sunday you turn your clocks back. One hour. It goes to a good home.',
  ],
  week: [
    'Lantern Night, second try, seven sharp. Same lanterns. More pie.',
    'To whoever left nine casserole dishes on the firehouse steps: they are clean.',
    "The lake's up four inches. She's thinking about it.",
  ],
  night: [
    "This is Dead Air. It's one twenty-five. If you're awake, that makes two of us.",
    'I had a call from somebody who only wanted to know if I was still here. I am.',
    'Here is a slow one. Dance with a lamp.',
  ],
};
const FAR = ["...une maille à l'endroit, deux à l'envers...", '...et on recommence. Une maille...', '...bon. Maintenant, la manche gauche.'];
/** the crystal set: a slider on a coil, three places where somebody is there. Answers which ones were heard: 'town', 'far', 'note' */
export async function tuneIn(s: Dir): Promise<Set<string>> {
  const T: Things = s.w.obj.things,
    day = s.w.obj.day as string,
    c = T.crystal,
    heard = new Set<string>(),
    ST = [
      { id: 'town', u: 0.24, ls: AIR[day] },
      { id: 'far', u: 0.55, ls: FAR },
      { id: 'note', u: 0.87, ls: [] as string[] },
    ],
    st = A.loop('static', { v: 0 }),
    note = A.loop('hum', { v: 0 }),
    tone = A.loop('carrier', { v: 0 });
  let u = 0.4,
    n = 0,
    on = 0,
    wait = 0,
    last = 0.4;
  st.vol(0.09, 0.2);
  try {
    await hold(s, {
      hint: [['A D', 'Slide along the coil'], ['use', 'Put the earphone down']], // prettier-ignore
      bot: 5,
      view: (t) => ({
        p: V(c.p.x - 0.36 + 0.01 * Math.sin(t * 0.7), c.p.y + 0.24, c.p.z - 0.2),
        a: V(c.p.x + 0.01, c.p.y + 0.0, c.p.z - 0.01),
        fov: 32,
        dof: 0.8,
      }),
      step(dt, x) {
        /* the far end of the coil is on the right hand side for whoever sits in front of it */
        u = clamp(u + x * 0.34);
        if (s.fast) u = 0.24;
        c.set(u);
        if (Math.abs(u - last) > 0.012) {
          last = u;
          A.sfx('type', { v: 0.05, r: 1.7 });
        }
        let near = 0,
          best = ST[0];
        for (const q of ST) {
          const k = 1 - smooth(0.012, 0.06, Math.abs(u - q.u));
          if (k > near) {
            near = k;
            best = q;
          }
        }
        st.vol(lerp(0.1, 0.018, near), 0.08);
        tone.vol(near > 0.05 && best.id !== 'note' ? 0.014 * near : 0, 0.1);
        note.vol(best.id === 'note' && day !== 'week' ? 0.3 * near : 0, 0.15);
        on = near > 0.72 ? on + dt : 0;
        wait -= dt;
        if (on > 0.5) {
          heard.add(best.id);
          if (best.ls.length && wait <= 0) {
            const l = best.ls[n++ % best.ls.length];
            wait = 1.6 + l.length * 0.06;
            s.bark(best.id === 'town' && day === 'night' ? 'vic' : 'radio', l, { radio: true, name: 'The earphone' });
          }
        } else if (near < 0.3 && wait > 0) {
          /* off the station, in the middle of a word */
          wait = 0;
          A.hush();
          (s as any).lineDone?.();
        }
      },
    });
  } finally {
    for (const l of [st, note, tone]) l.stop(0.25);
    c.set(0.4);
  }
  return heard;
}
/** along the whole line at the height of the dots, from the first one to the bell */
export async function ride(s: Dir) {
  const D: Domino = s.w.obj.domino,
    q = D.pts,
    n = q.length;
  /* a rail for the camera: the line, with its corners taken off */
  const soft = (i: number, w: number) => {
    const o = V();
    let k = 0;
    for (let j = -w; j <= w; j++) {
      const p = q[clamp(i + j, 0, n - 1)];
      o.add(p);
      k++;
    }
    return o.multiplyScalar(1 / k);
  };
  const rail = Array.from({ length: Math.ceil(n / 4) + 1 }, (_, i) => soft(Math.min(n - 1, i * 4), 7)),
    at = (u: number) => {
      const f = clamp(u, 0, rail.length - 1.001),
        i = Math.floor(f);
      return rail[i].clone().lerp(rail[i + 1], f - i);
    };
  let u = 0,
    v = 0;
  const end = rail.length - 1;
  await hold(s, {
    hint: [['W S', 'Faster, slower'], ['use', 'Enough']], // prettier-ignore
    bot: 4,
    view: () => {
      const p = at(u - 2.6),
        a = at(u + 2.4),
        k = smooth(0, 5, u);
      return { p: p.add(V(0, lerp(0.34, 0.17, k), 0)), a: a.add(V(0, 0.05, 0)), fov: 56, dof: 0.55 };
    },
    step(dt, _x, y) {
      v = clamp(damp(v, 5.2, 1.2, dt) + y * 9, 0.6, 15);
      u += v * dt;
      return u > end + 1.5;
    },
  });
}
/** back against the board, a book on the head, a pencil. `grow` lifts the line a little (a year from now) */
export async function measure(s: Dir, o: { grow?: number } = {}) {
  const w = s.w,
    a = E.player.a!,
    h = a.look.h + (o.grow ?? 0),
    z = -1.5 + 0.0665 + 0.018;
  const book = new THREE.Group(),
    q = new Builder();
  q.use(M.paint(), '#7a2f2a');
  q.box(0, 0, 0, 0.15, 0.03, 0.21, { r: 0.004 });
  q.use(M.paint(), '#efe6cf');
  q.box(0.004, 0.004, 0, 0.146, 0.022, 0.2);
  q.build(book).traverse((m: any) => m.isMesh && (m.matrixAutoUpdate = true));
  await s.cut(
    async () => {
      a.put(1.3, F, z + 0.15, 0);
      a.lookAt(V(1.1, F + h, 4));
      const y = F + h;
      s.shot({
        from: V(2.28, F + h * 0.93, -0.35),
        to: V(2.16, F + h * 0.95, -0.42),
        look: V(1.27, F + h * 0.93, z + 0.06),
        fov: 32,
        dur: 9,
        dof: 0.6,
        range: 0.9,
      });
      w.scene.add(book);
      book.position.set(1.3, y + 0.3, z + 0.12);
      await glide(s, 0.9, (k) => book.position.set(1.3, lerp(y + 0.3, y + 0.005, k), z + 0.12));
      A.sfx('paper', { p: book.position, v: 0.3, r: 0.8 });
      await s.wait(0.35);
      A.sfx('type', { p: book.position, v: 0.18, r: 0.5 });
      A.sfx('paper', { p: book.position, v: 0.16, r: 1.9 });
      await s.wait(0.9);
      await glide(s, 0.5, (k) => (book.position.y = lerp(y + 0.005, y + 0.24, k)));
      book.removeFromParent();
      a.put(1.05, F, -0.72, 2.75);
      a.lookAt(V(1.3, y, z));
      s.shot({
        from: V(1.02, F + h * 0.97, -0.62),
        look: V(1.3, F + h * 0.95, z),
        to: V(1.08, F + h * 0.97, -0.72),
        fov: 36,
        dur: 6,
        dof: 0.5,
        range: 0.6,
      });
      await s.wait(1.4);
    },
    { bars: false },
  );
  a.lookAt(null);
  E.player.yaw = E.player.cy = a.yaw;
}
/** the shoe box. Sounds that somebody once thought were worth the tape */
export const TAPE: { name: string; play(s: Dir, p: THREE.Vector3): Promise<void>; say?: Partial<Record<Who, Line[]>> }[] = [
  {
    name: 'Refrigerator, night',
    async play(s, p) {
      const l = A.loop('fridge', { p, v: 0 });
      l.vol(0.5, 0.3);
      await s.wait(3.2);
      l.stop(0.12);
      A.sfx('thud', { p, v: 0.25, r: 0.7 });
      A.sfx('gate', { p, v: 0.1, r: 1.5 });
      await s.wait(1.6);
    },
    say: { june: ["When it stops. That's the good part."], wren: ['It goes a little flat, just before.', ['june', '...It *does*.']], toby: ['Ours.'], dez: ["That compressor has a year left in it."] }, // prettier-ignore
  },
  {
    name: 'Dad, not talking',
    async play(s, p) {
      const l = A.loop('engine', { p, v: 0 });
      l.vol(0.12, 0.6);
      await s.wait(2.4);
      A.sfx('switch', { p, v: 0.16, r: 0.8 });
      await s.wait(2.2);
      A.sfx('breath', { p, v: 0.35, r: 0.62 });
      await s.wait(1.5);
      l.stop(0.5);
      await s.wait(0.5);
    },
    say: { june: ['He nearly says something at the end.'], toby: ['I like how he does it.'], wren: ['Da did that, as well.'] },
  },
  {
    name: 'Moose, dreaming',
    async play(s, p) {
      for (const [n, v, r, t] of [
        ['sniff', 0.3, 0.9, 0.7],
        ['whine', 0.16, 1.5, 0.8],
        ['bark', 0.1, 1.7, 0.25],
        ['bark', 0.12, 1.75, 0.3],
        ['bark', 0.09, 1.65, 0.9],
        ['sniff', 0.35, 0.7, 1.1],
      ] as [string, number, number, number][]) {
        // prettier-ignore
        A.sfx(n, { p, v, r });
        await s.wait(t);
      }
    },
    say: { june: ["He's winning."], toby: ["It's the goose. It's *always* the goose."], wren: ['I hope he catches it.'], dez: ["His legs were going, too. I've got a chart."] }, // prettier-ignore
  },
  {
    name: 'Screen door x9',
    async play(s, p) {
      for (let i = 0; i < 9; i++) {
        A.sfx('creak', { p, v: 0.12, r: 1.5 + 0.06 * (i % 3) });
        await s.wait(0.2);
        A.sfx(i === 6 ? 'slam' : 'shut', { p, v: i === 6 ? 0.4 : 0.26, r: 1.2 + 0.05 * Math.sin(i * 2.4) });
        await s.wait(0.36);
      }
    },
    say: { june: ['Seven.'], toby: ['Seven was me.'], dez: ['Seven. Obviously.'], wren: ['The seventh one, I should think.'] },
  },
  {
    name: 'Toby, being quiet (blank)',
    async play(s, p) {
      const l = A.loop('static', { p, v: 0 });
      l.vol(0.05, 0.4);
      await s.wait(4.6);
      /* on the day he is missing nobody turns this one off */
      if (gone(s)) {
        left = l;
        s.w.disposables.push({ dispose: () => l.stop(0.1) } as any);
      } else l.stop(0.4);
    },
    say: { june: [['toby', "That's me!"], ['toby', "I'm doing it *right now*, on there."]], toby: ["I'm very good on this one."], wren: ['I can hear him.', ['june', 'Leave it on.']] }, // prettier-ignore
  },
];
const gone = (s: Dir) => s.w.obj.day === 'tue' && !here(s, 'toby');
/** a tape somebody wanted left on */
let left: { stop(t?: number): void } | null = null;
/** the shoe box. With a number it plays that tape without asking */
export async function playTape(s: Dir, n?: number) {
  const k = n ?? (await pick(s, [...TAPE.map((t) => t.name), 'Leave them'], { ask: 'White, 7 1/2', bot: TAPE.length })),
    t = TAPE[k];
  if (!t) return;
  const p = V(4.03, F + 0.5, 2.72);
  left?.stop(0.2);
  left = null;
  A.sfx('button', { p, v: 0.5, r: 0.8 });
  E.player.a?.do('reach');
  await s.wait(0.6);
  await t.play(s, p);
  if (!left) A.sfx('button', { p, v: 0.4, r: 1.1 });
  if (t.say) await tell(s, t.say);
}
/** the dog goes exactly there. His own `walk` ends a step short of the place, and never ends at all when he is nearly there already */
const trot = (s: Dir, d: Dog, x: number, z: number, v: number) => {
  const to = V(x, F, z),
    near = Math.hypot(d.pos.x - x, d.pos.z - z) < 1.1;
  d.path = near ? [to] : [...(s.w.phys.path(d.pos, to, 0.18, 12000) || []).slice(1), to];
  d.pspeed = v;
  let t = 0;
  return s.p<void>((res) =>
    s.hook((dt) => {
      if (!d.path.length || (t += dt) > 9) res();
    }),
  );
};
/** Moose crosses the bridge. Nobody breathes */
export async function trick(s: Dir, d: Dog) {
  const D: Domino = s.w.obj.domino,
    B: { p: THREE.Vector3 } = s.w.obj.attic.basket,
    was = d.follow,
    go = (x: number, z: number, v: number) => trot(s, d, x, z, v),
    w0 = d.wag;
  d.follow = null;
  d.sitT = 0;
  const near = () => {
    let i = 0,
      b = 9;
    D.pts.forEach((q, j) => {
      const e = Math.hypot(q.x - d.pos.x, q.z - d.pos.z) + Math.abs(q.y - d.pos.y);
      if (e < b) {
        b = e;
        i = j;
      }
    });
    return i;
  };
  await go(0, -0.1, 1.7);
  d.wag = 0.25;
  await go(0, 0.62, 0.55);
  /* the middle of the bridge is where he always thinks of something */
  d.sitT = 1;
  await s.wait(0.9);
  D.wobble(near(), 1);
  A.sfx('type', { p: d.pos, v: 0.14, r: 0.6 });
  await s.wait(0.7);
  const kid = here(s, 'june') || here(s, 'toby') || E.player.a;
  if (kid) await s.say(kid.id, '*Moose.*', { whisper: true, dur: 1.2 });
  await s.wait(0.6);
  d.sitT = 0;
  await go(0, 1.5, 0.8);
  d.wag = 1.6;
  A.sfx('bark', { p: d.pos, v: 0.5, r: 1.25 });
  d.bark = 1;
  await s.wait(1.1);
  if (was) d.follow = was;
  else {
    await go(0, 0.7, 1.5);
    await go(B.p.x, B.p.z - 0.5, 1.7);
    await go(B.p.x, B.p.z, 0.9);
    d.sitT = 1;
  }
  d.wag = w0;
}

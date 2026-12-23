// The telescope on the overlook. It takes a dime, it opens, and you can look at the whole town for a minute: every place on the brass plate, every
// roof you know, and whatever is standing down there that nobody put up.
//
//     const seen = await lookThrough(s);          // what somebody looked at, by name: ['home', 'pier'...]
//     await lookThrough(s, { secs: 0 });          // no shutter: for the last night
//     if (seen.includes('extra')) ...
//
// By the way: at night there is a light far out, under the water, where Old Marrow is. It is only on while somebody is looking, and not for long.
import * as THREE from 'three';
import { U } from '../../gfx/materials';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import type { LightDef, World } from '../../core/world';
import { clamp, damp, lerp, smooth, V, wrapA } from '../../core/util';
import type { Dir } from '../../story/director';
import { ui } from '../../ui/ui';
import { glowsOf } from '../../kit/glows';
import type { Day } from '../../kit/current';
import { HOUSES, TOWER } from './plan';
/** Monday, while Toby is missing (Tuesday to Friday), from Saturday on */
export const mood = (d: Day) => (d === 'mon' ? 'mon' : d === 'sat' || d === 'sun' || d === 'week' ? 'back' : 'gone');
/** what somebody has to say on that day: 'june.wed' before 'june.gone' before 'june'. `m` goes behind the key */
export const words = <T>(t: Record<string, T> | undefined, who: string, d: Day, m = ''): T | undefined =>
  t && (t[`${who}.${d}${m}`] ?? t[`${who}.${mood(d)}${m}`] ?? t[who + m]);
export interface Sight {
  id: string;
  p: THREE.Vector3;
  /** how wide it is, in meters */
  s: number;
  name: string;
  say?: Record<string, string>;
}
interface Scope {
  head: THREE.Group;
  eye: THREE.Vector3;
  /** everything anybody has had in the lens in this level */
  seen: Set<string>;
  low?: { l: LightDef; p: THREE.Vector3 };
}
const PICKY = 1.5;
/** what there is to see from up there */
export function sights(w: World): Sight[] {
  const o = w.obj,
    fin = o.asleep as boolean,
    at = (x: number, y: number, z: number) => V(x, y, z),
    all: (Sight | null)[] = [
      {
        id: 'pier',
        p: at(12, 0.9, 75),
        s: 9,
        name: 'The pier',
        say: {
          june: 'You can almost hear it from here. Almost doesn’t record.',
          'june.gone': 'Nobody on it. There’s never *nobody* on it.',
          'toby.back': 'I’m not going on it. I’m only looking.',
          toby: 'I’ve jumped off that. In my *head*.',
          dez: 'One more foot down and they’ll have to call it a bridge.',
          wren: 'We never had one. We had a rock.',
        },
      },
      {
        id: 'oredock',
        p: at(-140, 8, 74),
        s: 26,
        name: 'The ore dock',
        say: {
          june: 'Dad says it used to be loud.',
          'june.gone': 'They’ve done the ore dock. They did it twice.',
          toby: 'That’s where the big boats come. *Came*.',
          dez: 'Four hundred feet of nobody needing it.',
          wren: 'It’s still up? They said it’d be down by *Christmas*.',
        },
      },
      o.belfry && {
        id: 'church',
        p: o.belfry.clone(),
        s: 6,
        name: 'The church (no bell)',
        say: {
          june: 'There’s the hole where a bell goes.',
          toby: 'If you’re really quiet, nothing rings.',
          dez: 'Great acoustics. Nothing in them.',
          wren: 'That’s not the right church.',
        },
      },
      o.loftwindow && {
        id: 'garage',
        p: o.loftwindow.clone(),
        s: 7,
        name: 'Maki Towing',
        say: {
          june: 'The round window’s ours. You can’t see in. I checked from here.',
          'june.gone': 'Dad hasn’t moved the truck. He’s walking. Everybody’s walking.',
          toby: 'Hi, Dad!',
          dez: 'If I’d left the iron on, there’d be smoke. No smoke.',
        },
      },
      {
        id: 'home',
        p: at(HOUSES[2], 5, 26),
        s: 9,
        name: '114 Shoreline Road',
        say: fin
          ? {}
          : {
              june: 'The porch light’s around the other side. It’s on.',
              'june.gone': 'It’s on. It’s always on. He *knows* that.',
              'toby.back': 'It’s on.',
              toby: 'That’s our house. I could put it in my pocket.',
              dez: 'You can’t see the light from up here. You just know.',
              wren: 'It looked bigger from below.',
            },
      },
      {
        id: 'antenna',
        p: at(HOUSES[3] - 5, 6, 26),
        s: 7,
        name: 'The Whitlocks’',
        say: {
          june: 'Dez’s antenna. His mother hangs towels on it.',
          toby: 'That’s Dez’s. It can hear *Wisconsin*.',
          dez: 'That’s mine. It’s pointing at nothing. On purpose.',
        },
      },
      o.tug && {
        id: 'tug',
        p: o.tug.clone(),
        s: 7,
        name: 'Captain Lund’s tug',
        say: {
          june: 'He says it’s resting. I think he means both of them.',
          toby: 'He let me hold the wheel. It’s a *lot* of wheel.',
          dez: 'That boat has the best radio in the county, and he listens to weather.',
        },
      },
      o.bandstand && {
        id: 'bandstand',
        p: o.bandstand.clone().add(at(0, 2.6, 0)),
        s: 7,
        name: 'The bandstand',
        say: {
          june: 'Three concerts a year. Two of them are rain.',
          toby: 'I sang there once. Everybody clapped when it was over.',
          dez: 'Dead spot, left of the stairs. I’ve walked it with a meter.',
        },
      },
      o.schoolclock && {
        id: 'school',
        p: o.schoolclock.clone(),
        s: 9,
        name: 'The school',
        say: {
          june: 'The clock’s four minutes fast. You’re late before you start.',
          toby: 'That’s my window. No. That’s the *bathroom*.',
          dez: 'Four minutes fast. I reported it. In writing.',
        },
      },
      {
        id: 'watertower',
        p: at(TOWER.x, 27, TOWER.z),
        s: 9,
        name: 'The water tower',
        say: {
          june: '“Still here.” Nobody’s ever said who wrote it.',
          toby: 'It’s too close! It’s *all tower*!',
          dez: 'Too close to focus. That’s what I say about most people.',
        },
      },
      o.screen && {
        id: 'drivein',
        p: o.screen.clone(),
        s: 15,
        name: 'The drive-in',
        say: {
          june: 'Closed till May. It’s always closed till May.',
          'june.gone': 'Nobody’s looked in there. There’s a chain on it.',
          toby: 'It’s the biggest nothing in the county.',
          dez: 'Mr. Pelto paints it every spring. White. Then he stands back.',
        },
      },
      {
        id: 'yellow',
        p: at(HOUSES[8], 4.5, 26),
        s: 9,
        name: 'The Ruizes’',
        say: {
          june: 'Half of it’s yellow. The other half is next year.',
          toby: 'They ran out of *ladder*.',
          dez: 'He mixed the color himself. There is no more of it.',
        },
      },
      o.mast && {
        id: 'station',
        p: o.mast.clone(),
        s: 10,
        name: 'WMRW',
        say: {
          june: 'Vic’s asleep now. He’s on at midnight.',
          toby: 'That’s where the voice lives.',
          dez: 'If you hold your fillings right, you don’t need a radio up here.',
        },
      },
      {
        id: 'vista',
        p: at(-7, 5.4, -33),
        s: 6,
        name: 'The back of the Vista',
        say: {
          june: '“Lime, mostly.” It’s the *mostly* that sells it.',
          toby: 'I had one of those. I burped till Thursday.',
          dez: 'They stopped making it. Then they made it again. Nobody asked them to.',
        },
      },
      {
        id: 'oldmarrow',
        p: at(230, -1, 218),
        s: 34,
        name: 'Old Marrow, straight down',
        say: {
          june: 'Just water. It’s always just water.',
          'june.gone': 'It’s just water. It’s *got* to be just water.',
          'toby.back': 'I can see where I was.',
          toby: 'I can’t see it. So it can’t see *me*.',
          dez: 'Nine feet less of it than last month. Still too much.',
          wren: 'Left a bit. There. That’s us.',
        },
      },
      {
        id: 'farshore',
        p: at(-40, 6, 440),
        s: 60,
        name: 'The far shore',
        say: {
          june: 'Nobody lives over there. I’ve asked.',
          'june.gone': 'Nobody lives over there. I looked anyway.',
          toby: 'There’s a hill with a kid on it. No. There’s a hill.',
          dez: 'I listened to it all of August. It’s very good at nothing.',
          wren: 'That used to be *up*. You had to walk all morning.',
        },
      },
      o.lights?.ids?.().includes('road9') && {
        id: 'road9',
        p: o.lights.where('road9').clone(),
        s: 3,
        name: 'A street lamp, end of Old Road 9',
        say: { june: 'That one’s real. It’s got one.', toby: 'It’s so nobody walks *in*.' },
      },
      /* nobody says a word about this one */
      o.extraLamp && { id: 'extra', p: o.extraLamp.top.clone(), s: 3, name: 'A street lamp' },
    ],
    eye = (o.telescope as Scope).eye;
  return all.filter((q): q is Sight => {
    if (!q) return false;
    if (q.id !== 'extra') return true;
    /* only where nothing stands in the way */
    const d = q.p.clone().sub(eye),
      n = d.length();
    return w.phys.ray(eye, d.normalize(), n - PICKY) >= n - PICKY - 0.01;
  });
}
const css = (e: HTMLElement, c: string) => ((e.style.cssText = c), e);
const div = (c: string, ...kids: HTMLElement[]) => {
  const e = css(document.createElement('div'), c);
  e.append(...kids);
  return e;
};
/** put an eye to it. Ends when the shutter drops or somebody steps back; gives the ids of everything that was in the lens */
export async function lookThrough(s: Dir, o: { secs?: number; first?: string } = {}): Promise<string[]> {
  const w = E.world!,
    T = w.obj.telescope as Scope,
    P = E.player,
    who = P.a?.id || '',
    day = (w.obj.day as Day) ?? 'mon',
    S = sights(w),
    secs = o.secs ?? 60,
    got: string[] = [],
    cap = div(
      'position:absolute;left:0;right:0;top:calc(50% + 34vmin);text-align:center;font-weight:600;letter-spacing:.02em;opacity:0;transition:opacity .35s;text-shadow:0 1px 4px #000,0 0 10px #000',
    ),
    lid = div('position:absolute;inset:0;background:#050607'),
    el = div(
      'position:absolute;inset:0;overflow:hidden;pointer-events:none',
      div(
        'position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(20,30,34,0) 0 34vmin,rgba(8,12,14,.5) 39vmin,#050607 42.5vmin)',
      ),
      lid,
      cap,
    );
  T.seen ??= new Set();
  let yaw = clamp(wrapA(P.cy), -0.5, 0.5),
    pitch = -0.2,
    fov = 11,
    t = -0.75,
    open = 0,
    cur: Sight | null = null,
    held = 0,
    last = '',
    auto = false,
    done = false,
    low = 0,
    res: (v: string[]) => void = () => {};
  const first = o.first && S.find((q) => q.id === o.first),
    dir = V(0, 0, 1),
    q = V(0, 0, 0),
    fog = U.uFogA.value.x,
    fov0 = E.cam.fov,
    aim = (p: THREE.Vector3) => {
      q.copy(p).sub(T.eye);
      return [Math.atan2(q.x, q.z), Math.atan2(q.y, Math.hypot(q.x, q.z))];
    };
  if (first) [yaw, pitch] = aim(first.p);
  const end = () => {
    if (done) return;
    done = true;
    A.sfx('wood', { v: 0.6, r: 0.75 });
    /* the lid falls in a tenth of a second, and you go on looking at it for a moment */
    t = 0;
  };
  const step = (dt: number) => {
    if (E.paused) return;
    t += dt;
    const i = E.input;
    if (done) {
      open = Math.max(0, open - dt * 11);
      lid.style.transform = `translateY(${(-101 * open).toFixed(1)}%)`;
      if (t > (auto ? 0 : 0.55)) res(got);
      return;
    }
    if (t > 0 && open === 0) A.sfx('switch', { v: 0.4, r: 0.7 });
    if (t > 0) open = Math.min(1, open + dt * 5);
    lid.style.transform = `translateY(${(-101 * smooth(0, 1, open)).toFixed(1)}%)`;
    const close = i.down.has('run'),
      k = fov / 60;
    fov = damp(fov, close ? 5.2 : 11, 6, dt);
    yaw = clamp(yaw - i.lx * k * 1.2 - i.mx * dt * k * 1.5, -1.34, 1.34);
    pitch = clamp(pitch - i.ly * k * 1.2 + i.my * dt * k * 1.1, -0.42, 0.42);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    /* what is in the middle: the nearest of what is close enough to it */
    let best: Sight | null = null,
      b = 1e9;
    for (const z of S) {
      q.copy(z.p).sub(T.eye);
      const n = q.length(),
        a = Math.acos(clamp(q.dot(dir) / n, -1, 1)),
        r = clamp(Math.atan(z.s / 2 / n), 0.012, 0.075);
      /* a lamp nobody put up wins over the house behind it */
      if (a < r && a / (z.id === 'extra' ? 3 : 1) < b) ((b = a / (z.id === 'extra' ? 3 : 1)), (best = z));
    }
    held = best && best === cur ? held + dt : 0;
    cur = best;
    if (cur && held > 0.35 && last !== cur.id) {
      last = cur.id;
      cap.textContent = cur.name;
      cap.style.opacity = '1';
      if (!got.includes(cur.id)) got.push(cur.id);
      if (!T.seen.has(cur.id)) {
        T.seen.add(cur.id);
        const line = words(cur.say, who, day);
        if (line && !auto) s.bark(who, line, { pri: 1 });
      }
    } else if (!cur && last) {
      last = '';
      cap.style.opacity = '0';
    }
    /* the one that is only there while you look. It knows when you have found it */
    if (T.low) {
      q.copy(T.low.p).sub(T.eye).normalize();
      const a = Math.acos(clamp(q.dot(dir), -1, 1));
      if (low >= 0) {
        T.low.l.on = a < 0.16;
        if (a < 0.022) low += dt;
        if (low > 1.3) {
          low = -1;
          T.low.l.on = false;
        }
      }
    }
    if ((secs && t > secs) || (auto && t > (s.fast ? 0 : 1.6)) || (t > 0.4 && (i.hit.has('use') || i.hit.has('crouch')))) end();
  };
  const late = () => {
    if (E.cine) return;
    const c = E.cam;
    c.position.copy(T.eye);
    c.quaternion.setFromEuler(new THREE.Euler(pitch, yaw + Math.PI, 0, 'YXZ'));
    /* an old thing on a post, and a heart beats next to it */
    c.rotateZ(Math.sin(E.t * 1.1) * 0.002);
    c.fov = fov * (c.aspect < 1 ? 1 / c.aspect : 1);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    E.post.p.dof = 0;
    /* there is less weather in a lens */
    U.uFogA.value.x = fog * lerp(0.62, 0.5, clamp((11 - fov) / 6));
    T.head.rotation.set(-pitch, yaw, 0);
  };
  try {
    return await s.mini<string[]>({
      run: () =>
        new Promise((r) => {
          res = r;
          T.head.visible = false;
          if (P.a) P.a.root.visible = false;
          A.sfx('coin', { v: 0.7 });
          A.sfx('crank', { v: 0.45, r: 1.3 });
          ui.mini(el, [
            ['Mouse', 'Look'],
            ['run', 'Closer'],
            ['use', 'Step back'],
          ]);
          E.hooks.push(step);
          E.late.push(late);
        }),
      auto: () => void (auto = true),
      stop: () => {
        E.hooks = E.hooks.filter((h) => h !== step);
        E.late = E.late.filter((h) => h !== late);
        U.uFogA.value.x = fog;
        E.cam.fov = fov0;
        E.cam.updateProjectionMatrix();
        T.head.visible = true;
        if (P.a) P.a.root.visible = true;
        if (T.low) T.low.l.on = false;
        ui.mini(null);
      },
    });
  } finally {
    P.cy = yaw;
  }
}
/** the light under the water. Never lit by itself, never any moths */
export function lowLight(w: World) {
  const p = V(230, -1.0, 218),
    G = glowsOf(w),
    l = w.light(0, 0, 0, '#ffb060', 0, 1, { tag: 'low', noPool: true });
  l.p.copy(p);
  l.on = false;
  G.halo(l, p.clone().setY(-0.6), 7, '#ffae5c', 0.75);
  G.halo(l, p.clone().add(V(-3, -0.2, -9)), 15, '#c87a38', 0.28);
  (w.obj.telescope as Scope).low = { l, p };
}

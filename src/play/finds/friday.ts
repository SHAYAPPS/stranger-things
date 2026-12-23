// The Friday after (`lantern-night-again`): what has become of the things that were found. Nothing here is announced. Whoever carried something home
// sees it again a week later: a lamp in a window, a word on the board at the Blue Heron, thirty-six chairs that have come after fourteen years.
// The writer of that scene need not do anything. Two things can be asked for: `mittens(wren)` (chains.ts) and `w.obj.chairs` (take it away if in the way)
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E, settings } from '../../core/engine';
import { PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import { glow, mat } from '../../gfx/materials';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import { flag, has, setFlag } from '../state';
import { alsoSays, mittens } from './chains';
import { FINDS, object, show, type Find } from './finds';
import { calm, everywhere, hidden } from './hide';
import { label, print, scrawl, type G } from './make';
import { recalled, surely } from './remember';
import { reed } from './sounds';
import { lost } from './thirtysix';

const AFTER = 'lantern-night-again';
const brass = () => mat(null, { rough: 0.34, metal: 0.9, env: 1.1, key: 'du brass' }),
  steel = () => mat(null, { rough: 0.22, metal: 0.95, env: 1.4, key: 'fr steel' }),
  china = () => mat(null, { rough: 0.25, key: 'fr china' });
/** somebody who may be standing here because the scene has put them here, or may not */
const about = (s: Dir, id: string) => {
  const a = s.get(id) as Actor | undefined;
  return a?.root?.visible && s.w.actors.includes(a) ? a : null;
};
/** something that can be done with somebody, as long as they are about and nothing else is going on */
function withSomebody(s: Dir, id: string, o: { key: string; label: string; when?: () => boolean; r?: number; act: (a: Actor) => Promise<void> }) {
  const w = s.w,
    ID = 'friday ' + o.key;
  let on = false;
  s.hook(() => {
    if (s.w !== w) return;
    const a = about(s, id),
      want = !!a && a !== E.player.a && calm(s) && (!o.when || o.when());
    if (want === on) return;
    on = want;
    if (!on) return w.unuse(ID);
    w.use(ID, a!.pos, o.label, () => (w.unuse(ID), s.bg(s.cut(() => o.act(a!), { bars: false }))), { r: o.r ?? 1.7 });
  });
}
/** a moth that has sat down. It opens its wings now and then. `s` metres from tip to tip */
export function sitting(w: World, p: THREE.Vector3 | number[], yaw = 0, size = 0.045) {
  const g = new THREE.Group(),
    wing = [1, -1].map((side) => {
      const b = new Builder(),
        q = new THREE.Group();
      b.use(mat(null, { rough: 1, side: THREE.DoubleSide, key: 'fr moth' }), side > 0 ? '#d8c7a4' : '#cdbb96');
      /* the front edge, the tip, the hem */
      b.surf(3, 4, (u, v) => [side * size * (0.04 + 0.5 * v * (1 - 0.28 * u)), 0.0012 * Math.sin(v * PI), size * (0.2 - 0.62 * u * (0.4 + 0.6 * v) - 0.12 * v)], { flip: side < 0 }); // prettier-ignore
      b.col('#8f7a56').surf(3, 1, (u, v) => [side * size * (0.2 + 0.09 * v), 0.0022, size * (0.02 - 0.12 * u)], { flip: side < 0 });
      b.build(q);
      g.add(q);
      return q;
    }),
    b = new Builder();
  b.use(mat(null, { rough: 1, key: 'fr moth body' }), '#7a6648');
  b.sphere(0, size * 0.05, -size * 0.04, size * 0.07, size * 0.06, size * 0.17, 8, 6);
  for (const s of [1, -1]) b.bar(s * size * 0.03, size * 0.05, size * 0.12, s * size * 0.12, size * 0.1, size * 0.28, size * 0.006, 4);
  b.build(g);
  if (Array.isArray(p)) g.position.set(p[0], p[1], p[2]);
  else g.position.copy(p);
  g.rotation.y = yaw;
  w.scene.add(g);
  const at = g.position.x * 3.1 + g.position.z;
  w.ups.push((_dt, t) => {
    /* mostly flat. Every six seconds or so it thinks about flying, and stays */
    const k = Math.pow(Math.max(0, Math.sin(t * 1.02 + at)), 26),
      a = 0.12 + 1.05 * k + 0.05 * Math.sin(t * 23) * k;
    wing[0].rotation.z = a;
    wing[1].rotation.z = -a;
  });
  return g;
}

// ---------------------------------------------------------------- 1962, 1964: booth four is taken
hidden(AFTER, (s) => {
  const w = s.w,
    m = w.marks['heron.seat22'],
    n = w.marks['heron.seat24'];
  if (!m || !n || !(has('keep-1962') && has('keep-1964'))) return;
  const x = -39.02,
    z = (m[2] + n[2]) / 2,
    y = 0.887;
  w.room(x, z, 16, (b) => {
    b.use(china(), '#ece6d6').lathe(x, y, z, [[0.001, 0], [0.07, 0.003], [0.108, 0.0165], [0.113, 0.0205], [0.108, 0.019], [0.066, 0.008], [0.058, 0.004], [0.001, 0.004]], 32); // prettier-ignore
    b.use(china(), '#8c2f28').lathe(x, y, z, [[0.1045, 0.0188], [0.1015, 0.018]], 32); // prettier-ignore
    /* one piece, cut a little too big */
    const crust = () => mat(null, { rough: 0.8, side: THREE.DoubleSide, key: 'fr crust' }),
      A0 = 0.95,
      wedge = (r: number, y0: number, y1: number, a: number) => {
        b.push()
          .t(x - 0.055, y, z - 0.012)
          .ry(0.5);
        const p: [number, number][] = [[0, 0]];
        for (let i = 0; i <= 6; i++) p.push([Math.sin(-a / 2 + (i / 6) * a) * r, Math.cos(-a / 2 + (i / 6) * a) * r]);
        const N = p.length;
        b.surf(N, 1, (u, v) => {
          const q = p[Math.round(u * N) % N];
          return [q[0], y0 + (y1 - y0) * v, q[1]];
        });
        for (let i = 1; i < N - 1; i++) b.quad([0, y1, 0], [p[i][0], y1, p[i][1]], [p[i + 1][0], y1, p[i + 1][1]], [p[i + 1][0], y1, p[i + 1][1]]);
        b.pop();
      };
    b.use(crust(), '#c98f4c');
    wedge(0.112, 0.006, 0.012, A0);
    b.use(mat(null, { rough: 0.3, side: THREE.DoubleSide, key: 'fr berry' }), '#5a1c28');
    wedge(0.104, 0.012, 0.034, A0 * 0.97);
    b.use(crust(), '#d8a45c');
    wedge(0.112, 0.034, 0.041, A0);
    /* two napkins, two cups. Both full */
    for (const k of [1, -1]) {
      b.use(mat('fabric', { rough: 1, key: 'fr napkin' }), '#e8e2d2').box(x + 0.17 * k, y, z + 0.2 * k, 0.1, 0.004, 0.15, { r: 0.002 });
      b.use(china(), '#ece6d6').lathe(x - 0.2 * k, y, z + 0.18 * k, [[0.001, 0.003], [0.028, 0.003], [0.036, 0.03], [0.04, 0.072], [0.0375, 0.072], [0.034, 0.03], [0.026, 0.008], [0.001, 0.008]], 20); // prettier-ignore
      b.use(mat(null, { rough: 0.1, key: 'fr coffee' }), '#2a1710').cyl(x - 0.2 * k, y + 0.058, z + 0.18 * k, 0.0365, 0.0365, 0.001, 20);
    }
    /* a card, folded like a roof */
    b.use(
      label('fr taken', 300, 200, (g, W, H) => {
        g.fillStyle = '#f2ead6';
        g.fillRect(0, 0, W, H);
        scrawl(g, 'TAKEN.', W / 2, 112, 62, { col: '#23304a', align: 'center', seed: 9, w: 6 });
        scrawl(g, 'F.', W - 60, 172, 34, { col: '#23304a', seed: 9 });
      }),
      '#ffffff',
    );
    b.push().t(x + 0.33, y, z - 0.02).ry(PI / 2 + 0.2); // prettier-ignore
    b.push().t(0, 0.033, 0.021).rx(-0.55).pic(0, 0, 0, 0.115, 0.077).pop();
    b.use(mat(null, { rough: 0.9, key: 'fr card' }), '#e8dfc8');
    b.push().t(0, 0.033, -0.021).ry(PI).rx(-0.55).pic(0, 0, 0, 0.115, 0.077).pop();
    b.pop();
  });
  /* his fork is the one that was in the Lyric. Hers has hung over the stove for twenty-four years */
  const f = FINDS.get('keep-1964');
  for (const [k, yaw] of [
    [1, 0.35],
    [-1, PI + 0.3],
  ]) {
    // prettier-ignore
    if (!f) break;
    const g = object(f);
    g.rotation.set(-PI / 2, yaw, 0, 'YXZ');
    g.position.set(x + 0.165 * k, y + 0.012, z + 0.13 * k);
    w.scene.add(g);
  }
  sitting(w, [x + 0.06, y + 0.021, z + 0.088], 0.6);
  sitting(w, [x + 0.012, y + 0.021, z + 0.106], 0.2, 0.041);
  w.light(x, y + 0.9, z, '#ffd9a0', 2.2, 2.4, { pri: 0.6 });
  s.side(
    [x + 0.2, y + 0.12, z],
    'Sit down',
    async () => {
      const m = E.player.a!;
      m.lookAt(V(x + 0.3, y, z));
      await s.wait(0.5);
      await surely(s, m.id, 'It says *taken*.', { after: 1.1 });
      m.lookAt(V(x, y, z));
      await surely(s, m.id, "There's nobody there.", { whisper: true, after: 0.8 });
      setFlag('booth.four');
    },
    { r: 1.7, id: 'friday booth' },
  );
});
alsoSays(
  'fern',
  'booth.told',
  (c) => c.day === 'week' && !!flag('booth.four'),
  ['me', 'Who has booth four?', { after: 0.4 }],
  ['fern', "Booth four's taken, hon.", { after: 0.3 }],
  ['me', "There's nobody there.", { after: 0.9 }],
  ['fern', "It's been taken since sixty-four."],
);

// ---------------------------------------------------------------- 1954: whose gravy
hidden(AFTER, (s) => {
  const w = s.w;
  if (!w.marks['heron.counter'] || !has('keep-1954')) return;
  w.room(-31, -29, 20, (b) => {
    /* over the line that used to say .25 AND AN EXPLANATION. That is the explanation */
    b.use(
      label('fr gravy', 900, 92, (g: G, W, H) => {
        const r = rng(54);
        g.fillStyle = '#ece2c6';
        g.beginPath();
        g.moveTo(0, 5);
        for (let i = 0; i <= 30; i++) g.lineTo((i / 30) * W, 2 + r() * 3);
        for (let i = 30; i >= 0; i--) g.lineTo((i / 30) * W, H - 2 - r() * 3);
        g.fill();
        scrawl(g, "MABEL'S GRAVY", 26, 68, 48, { col: '#8c2318', seed: 12, w: 6.5, wild: 0.2, max: 610 });
        scrawl(g, '.25', W - 30, 68, 44, { col: '#23304a', seed: 12, w: 5.5, wild: 0.2, align: 'right' });
      }, { cut: true }), // prettier-ignore
      '#ffffff',
    );
    b.pic(-31.015, 2.455, -29.464, 0.92, 0.094);
  });
});

// ---------------------------------------------------------------- 1953: a lamp in a window
hidden(AFTER, (s) => {
  const w = s.w,
    h = w.obj.houses?.[5];
  if (!h || !has('keep-1953')) return;
  const x = 26 - 3.65 - 0.25,
    y = 1.43,
    z = 30.1;
  w.room(x, z, 60, (b) => {
    b.push().t(x, y, z).s(1.5, 1.5, 0.4);
    b.use(brass(), '#a8803c').lathe(0, 0, 0, [[0.001, 0], [0.062, 0], [0.066, 0.008], [0.03, 0.02], [0.022, 0.034], [0.05, 0.052], [0.058, 0.078], [0.046, 0.1], [0.02, 0.108], [0.026, 0.116], [0.028, 0.13]], 22); // prettier-ignore
    b.use(glow('#ffb45a', 0.75, { key: 'fr chimney' } as any)).lathe(0, 0, 0, [[0.027, 0.13], [0.04, 0.165], [0.041, 0.19], [0.026, 0.235], [0.021, 0.31]], 22); // prettier-ignore
    b.use(glow('#fff0c0', 3.4, { key: 'fr flame' } as any)).lathe(0, 0, 0.06, [[0.001, 0.14], [0.012, 0.15], [0.013, 0.166], [0.006, 0.19], [0.001, 0.212]], 10); // prettier-ignore
    b.pop();
  });
  const f = halo('#ffb860', 1.5, 0.55);
  f.position.set(x, y + 0.21, z + 0.14);
  w.scene.add(f);
  const l = w.light(x, y + 0.24, z + 0.5, '#ffb055', 3.2, 4.4, { pri: 0.9 });
  w.ups.push((_dt, t) => {
    /* a flame, not a bulb */
    const k = 0.9 + 0.07 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 13.7);
    l.v = k;
    (f.material as THREE.SpriteMaterial).opacity = 0.55 * k;
  });
});

// ---------------------------------------------------------------- 1960: closer
hidden(AFTER, (s) => {
  if (!has('keep-1960') || flag('sisters.flash')) return;
  withSomebody(s, 'helmi', {
    key: 'sisters',
    label: 'Hold up the bulb',
    when: () => !!about(s, 'lempi') && !flag('sisters.flash'),
    r: 2.1,
    async act(helmi) {
      const lempi = about(s, 'lempi')!,
        m = E.player.a!,
        mid = V((helmi.pos.x + lempi.pos.x) / 2, helmi.pos.y + 1.08, (helmi.pos.z + lempi.pos.z) / 2),
        d = V(m.pos.x - mid.x, 0, m.pos.z - mid.z).normalize(),
        cam = V(mid.x + d.x * 2.3, mid.y + 0.24, mid.z + d.z * 2.3);
      s.shot({ from: cam, to: cam.clone().addScaledVector(d, -0.25), look: mid, fov: 34, dur: 30, hand: 0.4 });
      for (const a of [helmi, lempi]) a.lookAt(m);
      await surely(s, m.id, 'It only works once.', { after: 0.3 });
      await surely(s, 'helmi', 'Then do it properly.', { after: 0.2 });
      await surely(s, 'lempi', '*Closer*, she said.', { after: 0.5 });
      /* a hand's breadth each. It has taken them twenty-six years */
      const x0 = helmi.pos.x,
        x1 = lempi.pos.x,
        k = Math.sign(x1 - x0) || 1;
      let t = 0;
      const off = s.hook((dt) => {
        t = Math.min(1, t + dt / 1.1);
        const q = 0.085 * k * t * t * (3 - 2 * t);
        helmi.pos.x = x0 + q;
        lempi.pos.x = x1 - q;
      });
      await s.wait(1.9);
      off();
      A.sfx('flash', { v: 0.7 });
      const F = settings.flash ? 1 : 0.35;
      const fade = s.hook((dt) => {
        E.post.p.flash = Math.max(0, E.post.p.flash - dt * 1.7);
        if (E.post.p.flash <= 0) fade();
      });
      E.post.p.flash = F;
      setFlag('sisters.flash');
      await s.wait(1.5);
      await surely(s, 'helmi', 'Did it come out?', { after: 0.3 });
      await surely(s, m.id, "There isn't a camera.", { after: 1.0 });
      await surely(s, 'lempi', 'Good. She blinked.', { after: 0.9 });
      /* and they stay where they are */
    },
  });
});

// ---------------------------------------------------------------- 1951: an A
hidden(AFTER, (s) => {
  if (has('keep-wren')) {
    const w = s.w;
    const off = s.hook(() => {
      if (s.w !== w) return off();
      const a = about(s, 'wren');
      if (a) (mittens(a), off());
    });
  }
  if (has('keep-1951'))
    withSomebody(s, 'wren', {
      key: 'pipe',
      label: 'Ask for an A',
      when: () => !flag('pipe.friday'),
      async act(wren) {
        const m = E.player.a!;
        s.close(wren, { ang: 0.4, d: 1.05, dur: 14, push: 0.14 });
        wren.lookAt(m);
        m.lookAt(wren);
        await surely(s, m.id, 'Can I have an A?', { after: 0.5 });
        wren.do('reach');
        await s.wait(0.5);
        reed(440, 1.9, 1);
        await s.wait(2.6);
        setFlag('pipe.friday');
        await surely(s, 'wren', 'Still an A.', { after: 0.6 });
      },
    });
});

// ---------------------------------------------------------------- 1966: the last waltz is crossed off
const SET: Find = {
  ...({ id: 'fr set', kind: 'note', ep: 8, name: 'The set list', text: 'All crossed off. Even the last waltz.', where: '', hint: '' } as Find),
};
hidden(AFTER, (s) => {
  const w = s.w,
    m = w.marks['stage.stool'],
    f = FINDS.get('keep-1966');
  if (!m || !f?.art || !has('keep-1966')) return;
  const art = (g: G, W: number, H: number) => {
      f.art!(g, W, H);
      /* the same line through it as through all the others, and one more for the whole evening */
      g.save();
      g.strokeStyle = '#2a2620';
      g.lineCap = 'round';
      for (const [y, h] of [
        [0.893, 0.008],
        [0.905, -0.006],
      ]) {
        g.lineWidth = W * 0.012;
        g.beginPath();
        g.moveTo(W * 0.08, H * (y + h));
        g.quadraticCurveTo(W * 0.5, H * (y - 0.012), W * 0.94, H * (y - h));
        g.stroke();
      }
      g.restore();
    },
    list: Find = { ...SET, art, ratio: f.ratio };
  w.room(m[0], m[2], 24, (b) => {
    /* taped to the front of the platform, where an accordion player can read it over his knees */
    const T = 0.24,
      R = (f.ratio ?? 0.7) * T;
    b.push().t(m[0] - 0.75, m[1] + 0.006, m[2] + 0.1).ry(-PI / 2 - 0.2).rx(-PI / 2); // prettier-ignore
    b.use(label('fr set', 360, Math.round(360 / (f.ratio ?? 0.7)), art, { cut: true }), '#ffffff').pic(0, 0, 0.002, R, T);
    b.use(mat(null, { rough: 0.6, key: 'fr tape' }), '#c9c2a8');
    for (const q of [1, -1]) b.push().t(0, (q * T) / 2, 0.003).rz(0.1 * q).pic(0, 0, 0, 0.07, 0.022).pop(); // prettier-ignore
    b.pop();
  });
  s.side([m[0] - 0.75, m[1] + 0.2, m[2] + 0.1], 'Look at the list', () => void s.bg(show(s, list, false)), {
    r: 2.2,
    again: true,
    id: 'friday list',
  });
});

// ---------------------------------------------------------------- 1968: a blue ribbon
/** first prize, from behind the glass of the History Room. It hangs where people buy apples */
hidden(AFTER, (s) => {
  const w = s.w,
    m = w.marks['cider.keep'];
  if (!m || !recalled(lost(1968)!)) return;
  const x = m[0] - 1.62,
    z = m[2] + 0.72;
  void import('./loon').then(async ({ lanternFor }) => {
    if (s.w !== w) return;
    await lanternFor(s, 'Hazel', V(x, 1.92, z), { side: 0, size: 0.34, light: 4 });
  });
  w.room(x, z, 30, (b) => {
    b.use(mat('fabric', { rough: 0.8, side: THREE.DoubleSide, key: 'fr ribbon' }), '#2c4f9c');
    b.push().t(x, 1.56, z + 0.17);
    for (const [k, a] of [[0.014, 0.16], [-0.014, -0.12]]) b.push().t(k, -0.02, 0).rz(a).box(0, -0.15, 0, 0.026, 0.15, 0.0016).pop(); // prettier-ignore
    b.surf(72, 1, (u, v) => {
      const a = u * TAU,
        r = 0.024 + 0.026 * v;
      return [Math.sin(a) * r, Math.cos(a) * r, 0.004 + (Math.round(u * 72) % 2 ? 0.004 : 0) * v];
    }, { flip: true }); // prettier-ignore
    b.use(
      label('fr first', 160, 160, (g, W, H) => {
        g.fillStyle = '#f4efdf';
        g.beginPath();
        g.arc(W / 2, H / 2, W / 2 - 2, 0, TAU);
        g.fill();
        print(g, 'FIRST', W / 2, H / 2 + 14, 42, '#2c4f9c', 'center', 800);
      }),
      '#ffffff',
    ).pic(0, 0, 0.011, 0.05, 0.05);
    b.pop();
  });
  s.side(
    [x, 1.6, z + 0.2],
    'Look at the ribbon',
    async () => {
      const m = E.player.a!;
      m.lookAt(V(x, 1.6, z));
      await surely(s, m.id, "It's the one from the museum.", { after: 0.8 });
      await surely(s, m.id, 'Hazel Quist. *First.*', { after: 0.4 });
    },
    { r: 1.9, id: 'friday ribbon' },
  );
});

// ---------------------------------------------------------------- 1972: they have come
/** thirty-six folding chairs, eighteen on each side of the pier, all of them turned to the water. A lantern on each */
hidden(AFTER, (s) => {
  const w = s.w,
    p = w.marks.pier;
  if (!p || !has('keep-1972')) return;
  const y = 0.114,
    chair = new Builder(),
    light = new Builder(),
    wood = () => mat('plank', { rough: 0.6, key: 'fr chair' });
  /* seen from its own seat: the back is at -z */
  chair.use(wood(), '#a97c48');
  for (const x of [0.19, -0.19]) {
    chair.bar(x, 0, 0.2, x, 0.83, -0.2, 0.011, 6);
    chair.bar(x * 0.86, 0, -0.2, x * 0.86, 0.45, 0.17, 0.011, 6);
  }
  chair.box(0, 0.435, 0.0, 0.36, 0.02, 0.37, { r: 0.008 });
  chair.push().t(0, 0.71, -0.142).rx(0.45);
  for (const q of [0, 0.075]) chair.box(0, q, 0, 0.37, 0.055, 0.014, { r: 0.005 });
  chair.pop();
  for (const [z, h] of [[0.14, 0.12], [-0.12, 0.18]]) chair.bar(-0.18, h, z, 0.18, h, z, 0.008, 5); // prettier-ignore
  light.use(glow('#ffc070', 1.25, { key: 'fr paper' } as any)).lathe(0, 0.455, 0.045, [[0.05, 0.012], [0.086, 0.05], [0.094, 0.1], [0.082, 0.155], [0.05, 0.188]], 16); // prettier-ignore
  const g = new THREE.Group(),
    src = [chair, light].map((b) => b.build(new THREE.Group()) as THREE.Object3D),
    r = rng(36),
    M = new THREE.Matrix4(),
    at: [number, number, number][] = [];
  for (let i = 0; i < 18; i++)
    for (const k of [1, -1]) at.push([p[0] + k * 0.86 + r.r(-0.02, 0.02), 49.6 + i * 1.34 + r.r(-0.05, 0.05), (k * PI) / 2 + r.r(-0.07, 0.07)]);
  src.forEach((o) =>
    o.traverse((q) => {
      const m = q as THREE.Mesh;
      if (!m.isMesh) return;
      const I = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, at.length);
      at.forEach(([x, z, a], i) => I.setMatrixAt(i, M.makeRotationY(a).setPosition(x, y, z)));
      I.castShadow = m.castShadow;
      I.receiveShadow = m.receiveShadow;
      I.computeBoundingSphere();
      g.add(I);
    }),
  );
  w.scene.add(g);
  w.obj.chairs = g;
  for (const i of [2, 7, 12, 17]) w.light(p[0], y + 0.75, 49.6 + i * 1.34, '#ffb768', 3.4, 4.6, { pri: 0.7 });
  s.side(
    [p[0] + 0.6, y + 0.8, 50.2],
    'Look at the chairs',
    async () => {
      const m = E.player.a!;
      await surely(s, m.id, 'Thirty-six. Oak. *Stacked*, it said.', { after: 0.9 });
      await surely(s, m.id, "They're all facing the water.", { after: 0.3 });
    },
    { r: 2.4, id: 'friday chairs' },
  );
});
alsoSays(
  'tomas',
  'chairs.told',
  (c) => c.day === 'week' && has('keep-1972') && recalled(lost(1972)!),
  ['tomas', 'I wrote the company a fifth letter.', { after: 0.5 }],
  ['me', 'What does it say?', { after: 0.3 }],
  ['tomas', '“Received with thanks.”'],
);

// ---------------------------------------------------------------- 1975: number seven
alsoSays(
  'marcus',
  'seven.told',
  (c) => c.day === 'week' && has('keep-1975') && recalled(lost(1975)!),
  ['me', "Number seven's in our loft. In a jar.", { after: 0.3 }],
  ['marcus', 'What does it say on the jar?', { after: 0.4 }],
  ['me', 'Best rocks.', { after: 0.7 }],
  ['marcus', "...She'd have liked that."],
);

// ---------------------------------------------------------------- 1979: from Saturday on he wears it
/** Moose has a collar with a brass tag, from the Makis. The other one hangs beside it, and it is older */
export function tagged(dog: any) {
  if (!dog?.head || dog.head.getObjectByName?.('tag')) return;
  const g = new THREE.Group(),
    b = new Builder();
  b.use(steel(), '#d8d4c8');
  b.push()
    .t(0.0125, -0.058, 0.034)
    .rx(PI / 2 - 0.35)
    .rz(0.35)
    .cyl(0, 0, 0, 0.0135, 0.0135, 0.0018, 20)
    .pop();
  b.tube(
    Array.from({ length: 9 }, (_, i) => [0.0095 + Math.sin((i / 8) * TAU) * 0.0032, -0.0425 + Math.cos((i / 8) * TAU) * 0.0032, 0.0325]),
    0.0007,
    4,
    false,
  );
  b.build(g);
  g.name = 'tag';
  dog.head.add(g);
}
everywhere((s) => {
  if (!has('keep-1979')) return;
  const w = s.w;
  let t = 0;
  const off = s.hook((dt) => {
    if (s.w !== w) return off();
    if ((t += dt) < 0.4) return;
    t = 0;
    const d = s.get('moose') as any;
    if (d?.head) (tagged(d), off());
  });
});

// ---------------------------------------------------------------- at home, the first morning
hidden('everybodys-home', (s) => {
  const w = s.w;
  if (w.name !== 'house' || !w.marks.pegs) return;
  /* 1984: on the hook by the front door, where she would look for it */
  const badge = FINDS.get('keep-1984');
  if (has('keep-1984') && badge) {
    const g = object(badge),
      m = w.marks.pegs;
    g.position.set(m[0] - 0.605, 1.5, m[2] + 0.31);
    g.rotation.set(0, PI / 2, 0.05);
    w.scene.add(g);
    if (!s.fast)
      s.side(
        [m[0] - 0.55, 1.5, m[2] + 0.31],
        'Look at the hook',
        async () => {
          const me = E.player.a!;
          me.lookAt(g.position.clone());
          await s.wait(1.4);
          await surely(s, me.id, me.id === 'ray' ? 'There you are, Lin.' : 'Hi, Mom.', { whisper: true, after: 0.5 });
        },
        { r: 1.2, id: 'friday hook' },
      );
  }
  /* 1951: on the sill of the window on the lake side */
  const pipe = FINDS.get('keep-1951');
  if (has('keep-1951') && pipe && w.marks.window) {
    const g = object(pipe);
    g.position.set(-2.12, 3.722, 4.075);
    g.rotation.y = 0.5;
    w.scene.add(g);
  }
});

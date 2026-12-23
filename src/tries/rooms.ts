import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { folk } from '../actors/cast';
import { Crew, member } from '../levels/school/crew';
import { E } from '../core/engine';
async function measure(s: Dir) {
  const w = await s.level(() => LEVELS.town('dusk'));
  for (const lod of [0.12, 0.3, 0.42, 0.62]) {
    const t = performance.now(),
      l: any[] = [];
    for (let i = 0; i < 8; i++) l.push(member(w, 'k' + i, { ...folk(100 + i, 86, lod), age: 11, h: 1.45 } as any));
    const d = performance.now() - t,
      n: Record<string, number> = {};
    for (const a of l)
      for (const m of a.B.meshes) n[a.B.mats.indexOf(m.material)] = (n[a.B.mats.indexOf(m.material)] || 0) + m.geometry.index.count / 3 / 8;
    console.warn('MEASURE lod', lod, (d / 8).toFixed(1) + 'ms each', JSON.stringify(n));
  }
}
async function crewtest(s: Dir) {
  const w = await s.level(() => LEVELS.town('day'));
  const th = +(new URLSearchParams(location.search).get('thin') || 1);
  const mk = (o: number, x: number) => {
    const l: any[] = [];
    for (let i = 0; i < 6; i++)
      l.push(
        member(w, 'k' + o + i, { ...folk(100 + i, 86, 0.3), hat: undefined, scarf: undefined, age: 11, h: 1.45 } as any).put(
          x + (i % 3) * 0.75,
          0.02,
          -12 - Math.floor(i / 3) * 0.9,
          0,
        ),
      );
    return l;
  };
  const a = mk(0, -10),
    b = mk(1, -7.2);
  const n0 = a.reduce((q, x) => q + x.B.meshes.reduce((r: number, m: any) => r + m.geometry.index.count / 3, 0), 0) / 6;
  const t = performance.now();
  const c = new Crew(w, b, { thin: th });
  console.warn(
    'CREW',
    (performance.now() - t).toFixed(0) + 'ms',
    n0,
    c.meshes.reduce((r: number, m: any) => r + m.geometry.index.count / 3, 0) / 6,
    c.meshes.length,
  );
  s.play(s.actor('dez', [-14, -8], 0));
  await s.fadeIn(0.1);
  E.cine = true;
  E.move({ from: [-7.5, 1.4, -9.6], look: [-7.5, 0.95, -12.4], fov: 40, dur: 999, hand: 0, dof: 0 });
  await s.wait(2);
  E.move({ from: [-6.1, 1.35, -10.9], look: [-6.5, 1.15, -12.4], fov: 40, dur: 999, hand: 0, dof: 0 });
  await s.wait(2);
  E.move({ from: [-8.9, 1.35, -10.9], look: [-9.3, 1.15, -12.4], fov: 40, dur: 999, hand: 0, dof: 0 });
  await s.wait(2);
}
export const tries = { measure, crewtest };

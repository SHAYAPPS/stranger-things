// What Star Pike knows about the room it stands in. All of it is read from the level, so it stays true when somebody moves a table or a dog lies down.
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import type { Look } from '../../actors/character';
import { ROOM, type Body, type Floor } from './games/starpike';
/** Main Street, east end, open to the south: x and z of the inside. See docs/handbook/places-inside.md */
const BOX: Floor['box'] = [28.2, -33.2, 39.8, -20.2];
/** cloth is painted, so what somebody wears has to be said once more, in a word: coat, what is under it, trousers, shoes */
const WEAR: Record<string, Partial<Body>> = {
  june: { coat: '#2f4a4f', trim: ['yoke', '#e9dfc8'], legs: '#3c5478', shoes: '#b8412f' },
  toby: { coat: '#e9e3d2', trim: ['rings', '#1f5c46'], legs: '#5b4c3a', shoes: '#34506e', long: true, back: '14' },
  dez: { coat: '#8a7a3a', trim: ['open', '#e6d7b0'], legs: '#4c4438', shoes: '#e8e2d2', back: '#3f5d3a' },
  vic: { coat: '#4e6d93', trim: ['open', '#efe8da'], legs: '#26252c', shoes: '#6d1f24', streak: '#e6b84f' },
  ray: { coat: '#a8322a', trim: ['open', '#8c8577'], legs: '#5a5040' },
  ada: { coat: '#5a4a34', trim: ['open', '#b9aa86'], legs: '#3b3a34' },
  gil: { coat: '#5a4a34', trim: ['open', '#b9aa86'], legs: '#3b3a34' },
  wren: { coat: '#d8c8a8', trim: ['edge', '#b83038'], ribbon: '#b83038', legs: '#5f5146', shoes: '#3a2418', long: true },
  posy: { coat: '#c8502f', legs: '#3c5478' },
};
function bodyOf(a: any): Body {
  const l = (a.look ?? {}) as Look & Record<string, any>,
    p = a.root.position,
    c = l.jacket?.collarC ?? l.jacket?.edge ?? l.top?.collarC ?? '#8a7a9a';
  return {
    id: a.id,
    x: p.x,
    z: p.z,
    yaw: a.yaw ?? a.root.rotation.y,
    h: l.h ?? 0.3,
    me: a === E.player.a,
    dog: a.id === 'moose' || !l.hair,
    skin: l.skin ?? '#e0b090',
    hair: l.hair?.c ?? '#5a3d24',
    cut: l.hair?.s ?? 'short',
    ribbon: l.ribbon,
    hat: l.hat ? [l.hat.s, l.hat.c, l.hat.c2 ?? l.hat.c] : undefined,
    coat: c,
    legs: '#4a4640',
    long: !!l.skirt,
    ...WEAR[a.id],
  };
}
export function roomOf(s: Dir, id = 'starpike'): Floor {
  const w = s.w,
    cabs: any[] = w?.obj?.arc?.cabs ?? [],
    me = cabs.find((c) => c.id === id) ?? cabs[cabs.length - 1];
  if (!me) return { ...ROOM, who: () => [E.player.a ? { ...bodyOf(E.player.a), x: 9.8, z: 3.1, yaw: Math.PI / 2 } : ROOM.who()[0]] };
  const box: Floor['box'] = w.obj.arc.box ?? BOX,
    [x0, z0, x1, z1] = box,
    inside = (x: number, z: number, m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m,
    /* what one bumps into: no floors, no ceilings, no walls */
    solid = (w.phys.cols as any[]).filter(
      (c) => !c.off && c.k !== 2 && inside(c.x, c.z) && c.y0 < 1 && c.y1 - Math.max(0, c.y0) > 0.35 && c.y1 < 3 && c.hw < 4 && c.hd < 4,
    ),
    used = new Set<any>(),
    size = (c: any) => {
      const a = Math.abs(c.c) > 0.7;
      return a ? [c.hw * 2, c.hd * 2] : [c.hd * 2, c.hw * 2];
    };
  const list = cabs.map((c) => {
    /* `p` is in front of the glass. The cabinet is the nearest thing big enough */
    const near = solid
        .filter((q) => !used.has(q) && q.y1 > 1.4 && Math.hypot(q.x - c.p.x, q.z - c.p.z) < 1.5)
        .sort((a, b) => Math.hypot(a.x - c.p.x, a.z - c.p.z) - Math.hypot(b.x - c.p.x, b.z - c.p.z))[0],
      x = near?.x ?? c.p.x,
      z = near?.z ?? c.p.z,
      dx = near ? c.p.x - x : (x0 + x1) / 2 - x,
      dz = near ? c.p.z - z : 0;
    if (near) used.add(near);
    const n: [number, number] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
    return { x, z, n, c: '#' + (c.l?.c?.getHexString?.() ?? '58e0c8'), me: c === me };
  });
  const door = w.marks.arcin ?? w.marks.arcdoor;
  return {
    box,
    cabs: list,
    things: solid.filter((c) => !used.has(c)).map((c) => ({ x: c.x, z: c.z, w: size(c)[0], d: size(c)[1], h: c.y1 - Math.max(0, c.y0) })),
    door: [door?.[0] ?? (x0 + x1) / 2, z1],
    who: () => w.actors.filter((a: any) => a.root?.visible && inside(a.root.position.x, a.root.position.z, 0.4)).map(bodyOf),
  };
}

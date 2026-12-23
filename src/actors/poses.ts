// Poses and faces by name: for the camera (photo mode), for posters and still pictures, for anybody who has to choose from a list.
// The world may stand still meanwhile: `strike` works a pose out at once, and `relax` puts somebody back exactly as they were.
import * as THREE from 'three';
import type { Actor } from './actor';
import type { Expr } from './anim';
import type { BoneName } from './character';

export interface Pose {
  id: string;
  /** what it says on the button */ name: string;
  /** a gesture (gestures.ts) and the moment at which it looks best */ do?: [string, number];
  /** a job (work.ts), or a way to stand */ busy?: string;
  /** it takes two: the other one is whoever stands closest */ two?: boolean;
  /** the face that goes with it, if nobody asks for another one */ mood?: Expr;
}
export const POSES: Pose[] = [
  { id: 'wave', name: 'Wave', do: ['wave', 0.62], mood: 'happy' },
  { id: 'thumb', name: 'Thumbs up', do: ['thumb', 0.7], mood: 'happy' },
  { id: 'cheer', name: 'Hooray', do: ['cheer', 0.6], mood: 'happy' },
  { id: 'point', name: 'Look at that', do: ['point', 0.8], mood: 'surprised' },
  { id: 'hips', name: 'Hands on hips', busy: 'stand:hip', mood: 'proud' },
  { id: 'folded', name: 'Arms folded', busy: 'stand:folded', mood: 'smirk' },
  { id: 'pockets', name: 'Hands in pockets', busy: 'stand:pockets' },
  { id: 'back', name: 'Hands behind the back', busy: 'stand:behind', mood: 'polite' },
  { id: 'think', name: 'Thinking', do: ['chin', 0.8], mood: 'focused' },
  { id: 'shrug', name: 'No idea', do: ['shrug', 0.6], mood: 'doubtful' },
  { id: 'hush', name: 'Shh', do: ['hush', 0.8], mood: 'worried' },
  { id: 'listen', name: 'Listen', do: ['listen', 0.8], mood: 'focused' },
  { id: 'shade', name: 'Far away', do: ['shade', 0.8] },
  { id: 'cover', name: "Don't look", do: ['cover', 0.8], mood: 'scared' },
  { id: 'flinch', name: 'Aah', do: ['flinch', 0.45], mood: 'scared' },
  { id: 'heart', name: 'Hand on heart', do: ['heart', 0.8], mood: 'tender' },
  { id: 'bow', name: 'Take a bow', do: ['bow', 0.9], mood: 'proud' },
  { id: 'hug', name: 'Hug', do: ['hug', 1.6], two: true, mood: 'tender' },
  { id: 'arm', name: 'Arm round a friend', do: ['arm', 1.4], two: true, mood: 'happy' },
];
/** faces, with what it says on the button */
export const MOODS: [Expr, string][] = [
  ['happy', 'Happy'],
  ['smirk', 'I know something'],
  ['proud', 'Proud'],
  ['tender', 'Fond'],
  ['relieved', 'Relieved'],
  ['surprised', 'Surprised'],
  ['worried', 'Worried'],
  ['doubtful', 'Not sure'],
  ['focused', 'Busy'],
  ['sad', 'Sad'],
  ['tears', 'Crying'],
  ['scared', 'Scared'],
  ['angry', 'Cross'],
  ['sour', 'Lemon'],
  ['polite', 'For a photograph'],
  ['asleep', 'Asleep'],
  ['neutral', 'Nothing at all'],
];
interface Was {
  gesture: string;
  gt: number;
  goal: THREE.Vector3 | null;
  busy: string | null;
  job: string | null;
  mode: Actor['an']['mode'];
  expr: Expr;
  look: Actor['lookTgt'];
  p: THREE.Vector3;
  yaw: number;
  bones: [BoneName, THREE.Quaternion, THREE.Vector3][];
}
const was = new Map<Actor, Was>();
const keep = (a: Actor) => {
  if (was.has(a)) return;
  const n = a.an;
  was.set(a, {
    gesture: n.gesture,
    gt: n.gt,
    goal: n.goal,
    busy: n.busy,
    job: n.job,
    mode: n.mode,
    expr: n.expr,
    look: a.lookTgt,
    p: a.pos.clone(),
    yaw: a.yaw,
    bones: (Object.keys(a.B.bones) as BoneName[]).map((b) => [b, a.B.bones[b].quaternion.clone(), a.B.bones[b].position.clone()]),
  });
};
/** somebody takes a pose (its `id`, or null: as they were standing), makes a face, and looks at `eyes` (the camera). All at once: nobody else moves. Also says who else is in it */
export function strike(a: Actor, id: string | null, mood: Expr | null = null, eyes: THREE.Vector3 | null = null): Actor[] {
  const P = POSES.find((p) => p.id === id),
    in_ = [a];
  relax(a, false);
  keep(a);
  const n = a.an,
    w = was.get(a)!;
  n.expr = mood || P?.mood || w.expr;
  if (eyes) a.lookTgt = eyes;
  if (P?.two) {
    a.do(P.do![0]);
    const o = a.pair && (a.pair.a === a ? a.pair.b : a.pair.a);
    if (o) {
      const q = o.an.expr;
      in_.push(o);
      keep(o);
      was.get(o)!.expr = q;
      if (eyes) o.lookTgt = eyes;
      if (mood || P.mood) o.an.expr = mood || P.mood!;
    }
  } else if (P?.busy) {
    n.gesture = '';
    if (n.mode === 'loco') n.busy = P.busy;
  } else if (P?.do) n.play(P.do[0]);
  const dt = 1 / 30;
  for (let i = 0; i < 60; i++) {
    for (const x of in_) {
      x.an.speed = 0;
      x.an.blinkT = 9;
      if (P?.do && !P.two) x.an.gt = Math.min(x.an.gt, P.do[1] - dt);
      x.update(dt, true);
    }
  }
  for (const x of in_) x.root.updateMatrixWorld(true);
  return in_;
}
/** everybody who was asked to pose stands again as they stood */
export function relax(a?: Actor, all = true) {
  for (const x of a && !all ? [a] : [...was.keys()]) {
    const w = was.get(x);
    if (!w) continue;
    was.delete(x);
    const n = x.an,
      o = x.pair && (x.pair.a === x ? x.pair.b : x.pair.a);
    x.pair?.end();
    if (o && was.has(o)) relax(o, false);
    n.gesture = w.gesture;
    n.gt = w.gt;
    n.goal = w.goal;
    n.busy = w.busy;
    n.mode = w.mode;
    n.expr = w.expr;
    x.lookTgt = w.look;
    x.pos.copy(w.p);
    x.yaw = x.root.rotation.y = w.yaw;
    for (const [b, q, p] of w.bones) {
      x.B.bones[b].quaternion.copy(q);
      x.B.bones[b].position.copy(p);
    }
    x.root.updateMatrixWorld(true);
  }
}

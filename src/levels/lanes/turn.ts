// The player's turn. Ten pins, a boy with opinions, and a woman who writes everything down.
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { PI, rng } from '../../core/util';
import { flag, setFlag } from '../../play/state';
import { VOICE } from '../../actors/cast';
import { here, ME } from '../whitlock/look';
import { Z0 } from './arm';
import { Sheet10, type Alley } from './bowl';
import { LX } from './oil';
import { Roll, type Ball, type Rolled } from './roll';
import './people';
/** the boy who puts them up again has opinions, and he has them loudly */
const KYLE: Record<string, string[]> = {
  strike: ["That's ten. That's ten for *me*, too.", 'I felt that one in my teeth.', 'Okay. Show-off.', 'I had just put *down* my sandwich.'],
  spare: ['Fine. I was getting up anyway.', 'Tidy. Thank you.', 'They went over like they were asked.'],
  gutter: ['Nothing. I love it when it’s nothing.', "You missed all ten. I'm not complaining.", 'Can you do that every time?'],
  one: ['One. You woke up *one*.'],
  nine: ["There's always one. Ask my teachers.", 'That one likes it here.'],
  split: ["That's a split. My condolences."],
  some: ['Careful. I live here.', "I'll get it.", 'Watch the shins.'],
};
/** two of them with a hole between them, and nobody in front */
const split = (up: number[]) => {
  if (up.length < 2 || up.includes(1)) return false;
  const row = (n: number) => (n < 2 ? 0 : n < 4 ? 1 : n < 7 ? 2 : 3),
    x = (n: number) => n - (row(n) * (row(n) + 1)) / 2 - row(n) / 2,
    c = up.map(x).sort((a, b) => a - b);
  return c.some((q, i) => i && q - c[i - 1] > 1.1);
};
/** what Dot says when a whole game is over */
const verdict = (n: number) =>
  n < 50
    ? "That's a shoe size."
    : n < 80
      ? "Everybody's first one is seventy. Mine was forty. I own the place."
      : n < 130
        ? "That's respectable. Don't tell anybody, they'll put you on a team."
        : n < 200
          ? 'Who *are* you?'
          : "I'm going to need you to sign something.";
/**
 * Whoever the player is rolls some balls, on lane four if nobody says otherwise. Ten frames, or until they have had enough; the sheet is
 * kept until the game is over, so one can walk away and come back. The test player rolls one frame and is done
 */
export async function rollSome(s: Dir, o: { lane?: number; frames?: number } = {}): Promise<Rolled> {
  const O = s.w.obj,
    L = O.alley(o.lane ?? 4) as Alley,
    me = ME(),
    P = E.player,
    r = rng(((performance.now() * 7) | 0) + 1),
    dot = () => here(s, 'dot', 20);
  if (!O.sheet || O.sheet.over) O.sheet = new Sheet10();
  const S = O.sheet as Sheet10;
  O.kyle.work?.();
  if (!O.shod && dot() && !s.fast) {
    O.shod = true;
    s.bark('dot', 'In your socks, then. Nobody tell the insurance.');
  }
  const used: Record<string, number> = {};
  let last = -9,
    talks = 0;
  const kyle = (k: string, always: boolean) => {
    const l = KYLE[k],
      n = used[k] ?? 0;
    if (n >= l.length || (!always && (talks - last < 2 || r() < 0.35))) return;
    used[k] = n + 1;
    last = talks;
    s.bg(
      (async () => {
        await s.wait(0.35);
        await s.say('kyle', l[n]);
      })(),
    );
  };
  const onBall = (b: Ball) => {
    talks++;
    if (O.wall.on > 0.5 && O.wall.what === 'scores') O.wall.scores({ name: VOICE[me]?.n || 'You', row: S.rows });
    if (s.fast) return;
    if (b.strike) kyle('strike', true);
    else if (b.spare) kyle('spare', true);
    else if (b.gutter) kyle('gutter', b.n < 3);
    else if (b.hit === 1 && b.left === 9) kyle('one', true);
    else if (split(b.up)) kyle('split', true);
    else if (b.left === 1) kyle('nine', false);
    else kyle('some', b.n === 1);
  };
  P.a!.put(LX[L.l] - 0.08, 0, Z0, PI);
  const R = await s.mini(new Roll({ alley: L, sheet: S, frames: o.frames, onBall }));
  P.a!.put(LX[L.l], 0, Z0 + 0.5, PI);
  P.pos = P.a!.root.position;
  P.yaw = P.cy = PI;
  if (S.over) {
    const best = +flag('lanes.best') || 0;
    if (S.total > best) setFlag('lanes.best', S.total);
    await s.wait(0.6);
    if (dot()) {
      await s.say('dot', `${S.total}. ${verdict(S.total)}`);
      if (best && S.total > best) await s.say('dot', `You had ${best}. I write everything down.`);
    } else await s.say('kyle', `${S.total}! I counted!`);
  }
  return R;
}

// What schoolLife and museumLife have in common: small things you may do and never have to, and what each of the four says to them.
import { E } from '../../core/engine';
import type { Dir } from '../../story/director';
export type Who = 'dez' | 'june' | 'toby' | 'wren';
/** what each of them says the first time, the second time and so on. null: nothing */
export type Lines = Partial<Record<Who, (string | null)[]>>;
export function sides<T extends string>(s: Dir, place: string, not: T[] = []) {
  const off: (() => void)[] = [],
    who = () => (E.player.a?.id || '') as Who;
  return {
    who,
    /** what the one who is played says the n-th time. After the last line: nothing */
    async say(l: Lines, n = 0) {
      const t = l[who()]?.[n];
      if (t) await s.say(who(), t, { pri: 1 });
    },
    /** one thing. `times`: how often you can do it before it has nothing more to give */
    add(n: T, at: number[], label: string, f: (k: number) => Promise<void> | void, times = 1, e: { r?: number; hold?: number } = {}) {
      if (not.includes(n)) return;
      let k = 0;
      const stop = s.side(
        at,
        label,
        async () => {
          await f(k++);
          if (k >= times) stop();
        },
        { again: times > 1, id: place + '.' + n, ...e },
      );
      off.push(stop);
    },
    turn: (yaw: number) => E.player.a?.face(yaw),
    /** something else to clear away */
    keep: (f: () => void) => void off.push(f),
    /** take everything away again */
    off: () => off.splice(0).forEach((f) => f()),
  };
}

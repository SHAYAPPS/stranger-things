// The walkie-talkie: press it and a friend tells you what they would do, then what they are really thinking about.
import type { Dir } from '../story/director';
import { VOICE } from '../actors/cast';
import { A } from '../core/audio';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import type { Line } from './talk';
export interface Channel {
  /** who answers (a voice id) */
  who: string;
  /** what helps right now, from a nudge to plain directions. A function is asked every time, so it can follow the goal */
  hints: string[] | (() => string[]);
  /** small talk for when there is nothing left to say about the goal */
  banter?: Line[][];
  /** nobody answers: what you hear instead */
  dead?: boolean;
}
/** open a channel for the rest of the scene; give null to switch the set off */
export function channel(s: Dir, c: Channel | null) {
  const w = s as any;
  w.walkOff?.();
  w.walkOff = null;
  ui.walkie(null);
  if (!c) return;
  let n = 0,
    g = '',
    k = 0,
    busy = false;
  ui.walkie(VOICE[c.who]?.n || 'Radio');
  const off = s.hook(() => {
    if (g !== s.goalText) {
      g = s.goalText;
      n = 0;
    }
    if (E.cine || s.modal || busy || !E.input.hit.has('talk')) return;
    busy = true;
    s.bg(
      (async () => {
        try {
          A.sfx('radio', { v: 0.35 });
          await s.wait(0.35);
          if (c.dead) return void (await s.wait(1.2));
          const h = typeof c.hints === 'function' ? c.hints() : c.hints;
          if (n < h.length) await s.say(c.who, h[n++], { radio: true });
          else if (c.banter?.length) {
            const b = c.banter[k++ % c.banter.length];
            for (const [id, t, o] of b) await s.say(id === 'me' ? E.player.a!.id : id, t, { radio: id !== 'me', ...o });
          } else if (h.length) await s.say(c.who, h[h.length - 1], { radio: true });
          A.sfx('radio', { v: 0.2 });
        } finally {
          await s.wait(0.4).catch(() => 0);
          busy = false;
        }
      })(),
    );
  });
  w.walkOff = off;
}

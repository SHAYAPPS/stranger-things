// The walkie-talkie: press it and a friend tells you what they would do, then what they are really thinking about.
import type { Dir } from '../story/director';
import { VOICE } from '../actors/cast';
import { ui } from '../ui/ui';
import type { Line } from './talk';
export interface Channel {
  /** who answers (a voice id) */
  who: string;
  /** what helps right now, from a nudge to plain directions. A function is asked every time, so it can follow the goal */
  hints: string[] | (() => string[]);
  /** small talk for when there is nothing left to say about the goal */
  banter?: Line[][];
  /** nobody answers. `true`: only hissing, and then a thought. Lines: what is on the air instead, the first time somebody presses the button */
  dead?: boolean | Line[];
}
/** open a channel for the rest of the scene; give null to switch the set off. What is said when is up to `Help` in src/story/help.ts */
export function channel(s: Dir, c: Channel | null) {
  s.help.chan = c;
  ui.walkie(c ? VOICE[c.who]?.n || 'Radio' : null);
}

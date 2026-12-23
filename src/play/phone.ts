// Any telephone in the game that can be dialled by hand: pick up, press seven numbers, and see who answers.
import type { Dir } from '../story/director';
/** a number and what happens when somebody rings it. Lines are said through the receiver */
export type Answer = (s: Dir) => Promise<void>;
export const NUMBERS: Record<string, Answer> = {};
/** "555-0136" and "5550136" are the same number */
export const listed = (n: string, f: Answer) => (NUMBERS[n.replace(/\D/g, '')] = f);
/** pick up and dial. Resolves when the receiver goes back, with the last number that was dialled ('' for none) */
export async function phone(s: Dir, _o: { bot?: string } = {}): Promise<string> {
  await s.wait(0.1);
  return '';
}

// What a sentence asks of whoever says it: the word they lean on, the question at the end, the breath between two halves.
// The times come out of the voice itself (sound/voice.ts), so that a nod falls on the word that is heard. src/story/act.ts plays them.
import type { Plan } from './sound/voice';

export type CueKind =
  /** a word written *like this* */
  | 'loud'
  /** the last word with any weight in a clause */
  | 'word'
  | 'no'
  | 'yes'
  /** the end of a clause: , . ? ! … — */
  | 'comma'
  | 'end'
  | 'ask'
  | 'cry'
  | 'dots'
  | 'cut';
export interface Cue {
  /** seconds from the beginning of the line */ t: number;
  k: CueKind;
  /** how long it lasts: a word, or the silence after a clause */ d: number;
  /** it is all there is in the clause: "No." */ alone?: boolean;
}
const NO = /^(no|nope|not|never|nobody|nothing|none|(is|was|are|were|do|does|did|ca|wo|would|could|should|have|has|ai)n't)$/,
  YES = /^(yes|yeah|yep|yup|okay|ok|sure|agreed|exactly|right)$/,
  END: Record<string, CueKind> = { ',': 'comma', '.': 'end', '?': 'ask', '!': 'cry', '…': 'dots', '—': 'cut' };
/** everything in a line that a body answers to, in the order of time */
export function speech(p: Plan): Cue[] {
  const out: Cue[] = [];
  if (p.dead) return out;
  p.clauses.forEach(([a, b, end], i) => {
    const W = p.words.filter((w) => w[0] >= a - 0.02 && w[0] < b),
      next = p.clauses[i + 1]?.[0] ?? b + 0.6;
    let leaned = false;
    W.forEach(([t, w, loud], j) => {
      const d = (W[j + 1]?.[0] ?? b) - t,
        alone = W.length < 3;
      if (NO.test(w)) out.push({ t: Math.max(0, t - 0.06), k: 'no', d, alone });
      /* "right there" is no answer: only a clause that begins with it, and little else */ else if (YES.test(w) && !j && alone)
        out.push({ t, k: 'yes', d, alone });
      if (loud) {
        out.push({ t: Math.max(0, t - 0.05), k: 'loud', d });
        leaned = true;
      }
    });
    if (!leaned) {
      const t = p.beats.filter((x) => x >= a - 0.02 && x < b).pop();
      if (t !== undefined) out.push({ t: Math.max(0, t - 0.04), k: 'word', d: b - t });
    }
    const k = END[end];
    /* a question is in the face before it is over */
    if (k) out.push({ t: k === 'ask' ? Math.max(a, b - 0.55) : b, k, d: next - b });
  });
  return out.sort((x, y) => x.t - y.t);
}

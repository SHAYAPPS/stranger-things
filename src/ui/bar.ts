// The bar under every panel: what the keys do in the middle, "Help" on the left, "Step away" on the right. Always there, always the same.
// Help comes in three steps: a sentence, then the next right piece glows for three seconds, then "Shall I?". Nothing is lost by any of it.
import './bar.css';
import { E } from '../core/engine';
import { h, fmt } from './dom';
import type { ui as UI } from './ui';
export interface BarO {
  /** the plate in the corner above the panel: "Splice block" */
  name?: string;
  /** what helps, in the words of whoever stands there: one sentence for every press */
  hints?: string[];
  /** lets the next right piece glow for three seconds */
  show?: () => void;
  /** does it, slowly enough to watch. Every panel has it (`Mini.auto`), and without another word the bar finds it by itself */
  auto?: () => void;
  /** the panel goes away and can be tried again later. Without it there is no "Step away" */
  away?: () => void;
}
export class Bar {
  el: HTMLElement;
  private mid = h('div', { class: 'mid' });
  private words = h('p', { class: 'say', role: 'status', hidden: true });
  private n = 0;
  private t = 0;
  private asked = false;
  private keys: HTMLButtonElement[] = [];
  private dev = '';
  constructor(
    private ui: typeof UI,
    private legend: [string, string][],
    private o: BarO,
  ) {
    const btn = (label: string, f: () => void) => {
      const b: HTMLButtonElement = h(
        'button',
        { type: 'button', onclick: () => f(), onpointerdown: (e: Event) => e.stopPropagation() },
        h('i'),
        h('span', {}, label),
      );
      this.keys.push(b);
      return b;
    };
    this.el = h(
      'div',
      { class: 'pbar' },
      o.auto || o.hints?.length || o.show ? btn('Help', () => this.help()) : h('span'),
      h('div', { class: 'cen' }, this.words, this.mid),
      o.away ? btn('Step away', () => this.leave()) : h('span'),
    );
    this.draw();
  }
  private draw() {
    const u = this.ui;
    this.dev = E.input.dev + E.input.label('talk');
    this.mid.innerHTML = this.legend
      .map(
        ([k, l]) =>
          `<span>${k
            .split('+')
            .map((x) => u.keycap(x))
            .join('')} ${l}</span>`,
      )
      .join('');
    const caps = ['talk', 'crouch'].map((a) => (E.input.dev === 'touch' ? '' : u.keycap(a)));
    for (const b of this.keys) b.firstElementChild!.innerHTML = b.textContent!.endsWith('Help') ? caps[0] : caps[1];
  }
  private say(html: string, sec: number) {
    this.words.innerHTML = html;
    this.words.hidden = false;
    this.t = sec;
  }
  help() {
    const { hints = [], show, auto } = this.o,
      n = this.n++;
    this.ui.snd('uiok');
    if (this.asked) return this.yes();
    if (n < hints.length) return this.say(fmt(hints[n]), 5 + hints[n].length * 0.05);
    if (show && n === hints.length) {
      show();
      return this.say('Look for what glows.', 4);
    }
    if (!auto) {
      this.n = 0;
      return this.help();
    }
    this.asked = true;
    this.say('Shall I do it for you?', 12);
    const b = (t: string, f: () => void) => h('button', { type: 'button', onclick: f, onpointerdown: (e: Event) => e.stopPropagation() }, t);
    this.words.append(
      b('Yes, please', () => this.yes()),
      b('No, I will', () => this.no()),
    );
  }
  private yes() {
    this.no();
    this.o.auto?.();
  }
  private no() {
    this.asked = false;
    this.words.hidden = true;
    this.t = 0;
  }
  private leave() {
    this.ui.snd('uiback');
    this.o.away?.();
  }
  step(dt: number) {
    const i = E.input;
    if (this.dev !== i.dev + i.label('talk')) this.draw();
    if (this.t > 0 && (this.t -= dt) <= 0) this.no();
    if (i.hit.has('talk') && this.keys.some((b) => b.textContent!.endsWith('Help'))) {
      i.hit.delete('talk');
      this.help();
    } else if (i.hit.has('crouch') && (this.asked || this.o.away)) {
      i.hit.delete('crouch');
      if (this.asked) this.no();
      else this.leave();
    }
  }
}

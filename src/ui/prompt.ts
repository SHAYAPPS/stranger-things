// The words beside a thing you can use, the small lights on things a few steps away, and the ring of a key that has to stay down.
// What the key is for right now is decided in the director; this only draws it. `ui.prompt`, `ui.dots` and `ui.stay` lead here.
import * as THREE from 'three';
import './prompt.css';
import { E } from '../core/engine';
import type { Act } from '../core/input';
import { clamp } from '../core/util';
import { h, fmt } from './dom';
import type { ui as UI } from './ui';
export interface PromptO {
  act?: Act;
  /** 0 to 1: this key has to stay down, and how far it is */
  hold?: number;
  /** 'story': the scene waits for it. 'side': nobody has to */
  kind?: 'story' | 'side';
}
export interface Dot {
  p: THREE.Vector3;
  /** how clearly, 0 to 1 */
  k: number;
  kind: 'story' | 'side' | 'hide';
}
/** somebody who can be talked to: where their head is, and whether they have something new to say */
export interface Whom {
  at: THREE.Vector3;
  fresh: boolean;
}
export class PromptView {
  el = h('div', { class: 'prompt' });
  two = h('div', { class: 'stay' });
  private dot: HTMLElement[] = [];
  private v = new THREE.Vector3();
  private key = '';
  private size = [0, 0];
  /** the ring on the glass: it falls back by itself when the key has been let go too early */
  private ring = 0;
  private at = 0;
  private t = 0;
  on = false;
  /** main.ts knows who the words belong to; null for things */
  whom: () => Whom | null = () => null;
  constructor(
    private ui: typeof UI,
    private root: HTMLElement,
  ) {}
  /** what the words depend on: the thing in the player's hands, and what is printed on it */
  get hands() {
    const i = E.input as any;
    return i.dev + (i.refused || '') + i.label('use');
  }
  show(p: THREE.Vector3 | null, label = '', o: PromptO = {}) {
    const el = this.el,
      { act = 'use', hold, kind = 'story' } = o,
      now = E.t;
    this.on = false;
    const who = p && label ? this.whom() : null;
    if (who) p = who.at;
    const v = p && this.v.copy(p).project(E.cam);
    if (!v || v.z > 1) {
      el.classList.remove('v');
      this.ring = 0;
      return;
    }
    const held = hold !== undefined,
      key = act + label + this.hands + held;
    if (this.key !== key) {
      this.key = key;
      this.ring = this.at = 0;
      const cap =
        E.input.dev === 'touch'
          ? /* on a phone the cap would say "Tap", which is the one thing that does not work here */
            held
            ? '<kbd>Hold</kbd>'
            : this.ui.keycap(act)
          : this.ui.keycap(act);
      el.innerHTML = (held && E.input.dev !== 'touch' ? '<em>Hold</em>' : '') + `<i class="cap">${cap}</i><span>${fmt(label)}</span>`;
      el.classList.toggle('held', held);
      el.classList.remove('l', 'new');
      this.size = [el.offsetWidth, el.offsetHeight];
      void el.offsetWidth;
      el.classList.add('new');
    }
    if (held) {
      const dt = clamp(now - this.t, 0, 0.1);
      /* a short press fills a fifth, so that you see what is wanted; let go, and it runs back */
      if (E.input.down.has(act)) this.ring = Math.max(hold, Math.min(0.2, this.ring + dt * 2.4));
      else {
        if (this.at > 0.02 && this.ring > 0.02 && this.ring < 0.95) this.ui.snd('click', { v: 0.25, r: 0.8 });
        this.ring = Math.max(hold, this.ring - dt * 1.6);
      }
      this.at = E.input.down.has(act) ? this.ring : 0;
      el.style.setProperty('--h', (this.ring * 360).toFixed(1) + 'deg');
    }
    this.t = now;
    el.dataset.kind = kind;
    const w = innerWidth,
      hh = innerHeight,
      [pw, ph] = this.size,
      m = this.ui.margin,
      px = (v.x * 0.5 + 0.5) * w,
      py = (-v.y * 0.5 + 0.5) * hh,
      /* never on top of what somebody is saying, and above the thumbs */
      low = Math.min(hh - 12 - m.b - (this.ui.touchOn ? 118 : 60), this.ui.talk.top ? this.ui.talk.top - 10 : 1e9),
      l0 = 12 + m.l,
      r0 = w - 12 - m.r;
    /* it opens to the right of its point, and to the left where there is no room */
    let left = px - 24 + pw > r0 && px > w / 2,
      x = left ? px + 24 - pw : px - 24,
      y = py;
    if (who) {
      /* beside the head it belongs to, a hand above it, on the side with more room, and never on whoever you are */
      const me = E.player.a,
        gap = clamp(150 / Math.max(1, E.cam.position.distanceTo(who.at)), 26, 64),
        rx = px + gap,
        lx = px - gap - pw,
        mx = me ? (this.v.copy(me.pos).project(E.cam).x * 0.5 + 0.5) * w : -1e4,
        bad = (q: number) =>
          Math.max(0, q + pw - r0) * 4 +
          Math.max(0, l0 - q) * 4 +
          Math.max(0, Math.min(q + pw, mx + 90) - Math.max(q, mx - 90)) -
          (q > px ? r0 - q : q + pw - l0) * 0.05;
      left = bad(lx) < bad(rx);
      x = left ? lx : rx;
      y = py - gap * 0.55;
    }
    x = clamp(x, l0, Math.max(l0, r0 - pw));
    y = clamp(y, 12 + m.t + ph / 2, low - ph / 2);
    el.classList.toggle('who', !!who);
    el.classList.toggle('heard1', !!who && !who.fresh);
    el.classList.toggle('l', left);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(0,-50%)`;
    el.classList.add('v');
    this.on = true;
  }
  /** small lights on things that can be used and are not in reach yet */
  dots(l: Dot[]) {
    for (let i = 0; i < Math.max(l.length, this.dot.length); i++) {
      const e = (this.dot[i] ??= this.root.insertBefore(h('div', { class: 'dot' }), this.el)),
        q = l[i],
        v = q && this.v.copy(q.p).project(E.cam);
      if (!q || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) {
        e.style.opacity = '0';
        continue;
      }
      e.dataset.kind = q.kind;
      e.style.opacity = (q.k * 0.95).toFixed(2);
      e.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) scale(${(0.6 + 0.4 * q.k).toFixed(2)})`;
    }
  }
  private twoKey = '';
  /** a second key that stays on the glass for as long as something goes on ("Let go"). null takes it away */
  stay(label: string | null, act: Act = 'use') {
    const key = label === null ? '' : act + label + this.hands;
    if (key === this.twoKey) return;
    this.twoKey = key;
    if (label !== null) this.two.innerHTML = this.ui.keycap(act) + `<span>${fmt(label)}</span>`;
    this.two.classList.toggle('v', label !== null);
  }
}

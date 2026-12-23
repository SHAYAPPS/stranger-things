import { NAME } from '../name';
import * as THREE from 'three';
import './style.css';
import { E, settings, saveSettings } from '../core/engine';
import { A } from '../core/audio';
import { clamp, damp, isTouch } from '../core/util';
import type { Act } from '../core/input';
import type { Find } from '../play/finds';
import { h, fmt, plain, MOTH } from './dom';
import { PromptView, type Dot, type PromptO } from './prompt';
import { Teach, type Row } from './teach';
import { Thumbs } from './touch';
export { h };
/** a line on the slip of paper of a free afternoon: crossed out when it is done, counted when there are several */
export interface Slip {
  t: string;
  done?: boolean;
  n?: number;
  of?: number;
}
const ACTS = ['use', 'run', 'crouch', 'light', 'act', 'alt', 'talk', 'pause', 'skip'];
/** what an old hint calls "W A S D" and "Mouse", on a phone */
const THUMB: Record<string, string> = { Mouse: 'Right thumb' };
export type Menu = { el: HTMLElement; back?: () => void; /** which line had the focus when another page was opened on top */ at?: number };
class UI {
  root!: HTMLElement;
  private q: Record<string, HTMLElement> = {};
  /** the words beside things, the small lights, the ring (prompt.ts) */
  prompts!: PromptView;
  /** the first lessons (teach.ts) */
  lessons!: Teach;
  private thumbs: Thumbs | null = null;
  menu: Menu | null = null;
  private stack: Menu[] = [];
  private docRes: (() => void) | null = null;
  onPause: (() => void) | null = null;
  blockPause = true;
  private goalText = '';
  edge = 0;
  edgeT = 0;
  touchOn = false;
  private saveT = 0;
  private povT = 0;
  fadeV = 0;
  /** words that hang in the air where they were said */
  private air: { el: HTMLElement; at: THREE.Vector3 | (() => THREE.Vector3); n: number; t: number }[] = [];
  private pv = new THREE.Vector3();
  /** what the notch and the home bar of a phone take away on each side, in pixels */
  margin = { l: 0, t: 0, r: 0, b: 0 };
  init(app: HTMLElement) {
    const mk = (n: string, c = n) => (this.q[n] = h('div', { class: c }));
    this.root = h('div', { class: 'ui' });
    app.append(this.root);
    this.prompts = new PromptView(this, this.root);
    this.lessons = new Teach(this);
    this.q.lesson = this.lessons.el;
    this.root.append(
      mk('edge'),
      mk('bt', 'bar t'),
      mk('bb', 'bar b'),
      mk('goal'),
      this.prompts.el,
      this.prompts.two,
      this.lessons.el,
      mk('ask'),
      mk('pov'),
      mk('sub'),
      mk('ring'),
      mk('save'),
      mk('ept'),
      mk('mini'),
      mk('walk'),
      mk('found'),
      mk('pick'),
      mk('doc'),
      mk('menu', 'menu'),
      mk('fade'),
      mk('note'),
      mk('cred'),
    );
    this.q.save.innerHTML = MOTH;
    this.q.ring.innerHTML = (isTouch() ? 'Keep holding' : 'Hold <kbd>Space</kbd> to skip') + ' <s></s>';
    this.q.ask.textContent = 'Click to look around';
    this.q.menu.hidden = true;
    this.q.cred.hidden = true;
    this.q.sub.setAttribute('aria-live', 'polite');
    this.q.sub.setAttribute('role', 'status');
    this.apply();
    if (isTouch()) {
      this.touchOn = true;
      this.thumbs = new Thumbs(this);
      this.q.touch = this.thumbs.el;
      this.root.append(this.thumbs.el);
    }
    const measure = () => {
      const p = h('div', { class: 'notch' });
      this.root.append(p);
      const c = getComputedStyle(p);
      this.margin = {
        l: parseFloat(c.paddingLeft) || 0,
        t: parseFloat(c.paddingTop) || 0,
        r: parseFloat(c.paddingRight) || 0,
        b: parseFloat(c.paddingBottom) || 0,
      };
      p.remove();
    };
    measure();
    addEventListener('resize', measure);
    this.q.doc.addEventListener('click', () => this.closeDoc());
    E.hooks.push((dt) => this.step(dt));
  }
  private loud = -1;
  /** the loudness of everything. The sound has its own faders behind this one, and may be opened long after the settings are read */
  private volume() {
    const g = (A as any).out?.gain as AudioParam | undefined;
    if (!g || this.loud === settings.loud) return;
    this.loud = settings.loud;
    g.value = 0.9 * settings.loud;
  }
  /** put what `settings` says into effect */
  apply() {
    const root = document.documentElement;
    root.style.setProperty('--sub', String(settings.subs));
    root.dataset.plate = settings.plate;
    root.classList.toggle('pattern', settings.pattern);
    E.input && ((E.input.sens = settings.sens), (E.input.invY = settings.invY));
    if (E.pool) E.pool.steady = !settings.flash;
    A.levels();
    this.loud = -1;
    /* a slider moved in the pause menu must not wake the world */
    if (E.paused) A.mute(true);
    A.sysVoice = (settings as any).spoken === true;
    if (E.post) {
      E.post.p.grain = settings.grain ? 0.05 : 0;
      E.post.bright = settings.bright;
    }
  }
  /** the sounds of the glass itself: the pause menu closes every other bus */
  snd(n: string, o: any = {}) {
    A.sfx(n, { bus: (A as any).bus?.ui ? undefined : 'music', ...o });
  }
  private set(n: string, v: boolean) {
    this.q[n].classList.toggle('v', v);
  }
  /** hide the goal, prompts and radio while people talk without the wide-screen bars */
  quiet(on: boolean) {
    this.root.classList.toggle('quiet', on);
  }
  bars(on: boolean) {
    this.root.classList.toggle('cine', on);
  }
  fade(v: number, dur = 0.6, color = '#020506') {
    /* somebody who wants no flashes gets no cut to white, and nothing quicker than this */
    if (!settings.flash) {
      if (dur) dur = Math.max(0.6, dur);
      if (new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.4) color = '#020506';
    }
    this.fadeV = v;
    const f = this.q.fade;
    f.style.background = color;
    f.style.transitionDuration = dur + 's';
    f.style.opacity = String(v);
  }
  sub(name: string, color: string, text: string) {
    this.q.sub.innerHTML = `<span>${name ? `<b style="color:${color}">${name}</b>` : ''}${fmt(text)}</span>`;
    this.set('sub', true);
  }
  subOff() {
    this.set('sub', false);
  }
  /** is somebody saying something on the glass? */
  get speaking() {
    return this.q.sub.classList.contains('v');
  }
  private slips: Record<string, Slip[]> = {};
  /**
   * What to do now, one line. With a list it is a slip of paper with things to cross out ("Dad's list"): call it again with the same title
   * whenever something on it has changed
   */
  goal(t: string, list?: Slip[]) {
    const g = this.q.goal;
    if (list) this.slips[t] = list;
    if (t === this.goalText) {
      if (list && g.classList.contains('slip')) this.slip(list);
      return;
    }
    this.goalText = t;
    this.set('goal', false);
    if (!t) return;
    setTimeout(() => {
      if (this.goalText !== t) return;
      const l = list || this.slips[t];
      g.classList.toggle('slip', !!l);
      g.innerHTML = `<span>${fmt(t)}</span>`;
      if (l) {
        g.append(...l.map(() => h('p')));
        this.slip(l, true);
      }
      this.set('goal', true);
    }, 260);
  }
  /** pencil on paper. `fresh`: what is already done was crossed out before */
  private slip(l: Slip[], fresh = false) {
    const g = this.q.goal;
    while (g.querySelectorAll('p').length < l.length) g.append(h('p'));
    g.querySelectorAll('p').forEach((p, i) => {
      const o = l[i];
      if (!o) return p.remove();
      const t = fmt(o.t) + (o.of ? ` <em>${o.n || 0} of ${o.of}</em>` : ''),
        done = o.done || (!!o.of && (o.n || 0) >= o.of);
      if (p.dataset.t !== t) p.innerHTML = `<span>${(p.dataset.t = t)}</span>`;
      if (done && !p.classList.contains('x') && !fresh) this.snd('pencil', { v: 0.4 });
      p.classList.toggle('old', fresh);
      p.classList.toggle('x', done);
    });
  }
  /** an action ('use'), or a key spelled out ('W A S D', 'Mouse'), as it is called on whatever the player has in their hands */
  keycap(a: Act | string) {
    const i = E.input as any,
      l = i.word ? i.word(a) : ACTS.includes(a) ? i.label(a) : i.dev === 'touch' ? THUMB[a] || (/^[WASD]( |$)/.test(a) ? 'Left thumb' : a) : a;
    return `<kbd>${l || '●'}</kbd>`;
  }
  /** a lesson that stays until it has been done once (teach.ts): `ui.teach('duck')`, or rows and a test of your own */
  teach(id: string, rows?: Row[], done?: (dt: number) => boolean, max?: number) {
    return this.lessons.teach(id, rows, done, max);
  }
  /** keys and what they do. The usual ones are lessons and never come back once they are known; anything else stays until it has been used */
  hint(rows: Row[], t = 7) {
    this.lessons.rows(rows, t);
  }
  hintOff() {
    this.lessons.off();
  }
  povOff() {
    this.povT = 0;
    this.set('pov', false);
  }
  pov(name: string, color: string, line: string, t = 4.6) {
    this.q.pov.innerHTML = `<h2>${name}</h2><p>${fmt(line)}</p>`;
    this.q.pov.style.setProperty('--c', color);
    this.set('pov', true);
    this.povT = t;
  }
  ept(title: string, line: string) {
    this.q.ept.innerHTML = `<h1>${title}</h1><p>${line}</p>`;
    this.set('ept', true);
  }
  eptOff() {
    this.set('ept', false);
  }
  note(t: string, s = '') {
    this.q.note.innerHTML = fmt(t) + (s ? `<small>${fmt(s)}</small>` : '');
    this.set('note', !!t);
  }
  noteOff() {
    this.set('note', false);
  }
  private skipK = 0;
  private skipT = 0;
  skipRing(k: number) {
    this.skipK = k;
    this.set('ring', k > 0 || this.skipT > 0);
    const kb = this.q.ring.querySelector('kbd');
    if (kb && k > 0) kb.textContent = E.input.label('skip');
    this.thumbs?.ring(k);
    (this.q.ring.querySelector('s') as HTMLElement).style.setProperty('--k', k * 100 + '%');
  }
  /** somebody presses something while people are talking: say how to get past it */
  private skipHint(dt: number) {
    const i = E.input;
    if (!E.cine || !this.root.classList.contains('quiet') || this.blockPause) this.skipT = 0;
    else if (i.hit.size || i.mouse.down) this.skipT = 2.5;
    else this.skipT = Math.max(0, this.skipT - dt);
    this.set('ring', this.skipK > 0 || this.skipT > 0);
  }
  saved() {
    this.set('save', true);
    this.saveT = 2.2;
  }
  threat(v: number, hot: number, x = 0.5, y = 0.5) {
    this.edgeT = v;
    const e = this.q.edge.style;
    e.setProperty('--ec', hot > 0.5 ? 'rgba(214,232,255,.75)' : 'rgba(255,164,60,.6)');
    e.setProperty('--ex', (1 - x) * 100 + '%');
    e.setProperty('--ey', y * 100 + '%');
  }
  private said = { label: '', hold: undefined as number | undefined };
  /**
   * The words beside a thing. `o`: the action, or `{ act, hold, kind }`: `hold` from 0 to 1 means that the key has to stay down, and how far it is;
   * `kind` 'side' that nobody has to. null takes the words away
   */
  prompt(p: THREE.Vector3 | null, label = '', o: Act | PromptO = 'use', hold?: number | { hold?: number }) {
    const q: PromptO = typeof o === 'string' ? { act: o, hold: typeof hold === 'object' ? hold.hold : hold } : o;
    this.said = { label, hold: q.hold };
    this.prompts.show(p, label, q);
  }
  /** small lights on things that can be used and are not in reach yet */
  dots(l: Dot[]) {
    this.prompts.dots(l);
  }
  /** a second key that stays on the glass while something goes on ("Let go"); null takes it away */
  stay(label: string | null, act: Act = 'use') {
    this.prompts.stay(label, act);
  }
  /**
   * Words that hang in the air where somebody said them: what you overhear in passing, what is called from a porch. Never anything the player needs.
   * `hand` is handwriting (a name beside a lamp). Call the result to let them go early.
   */
  heard(text: string, at: THREE.Vector3 | (() => THREE.Vector3), o: { dur?: number; hand?: boolean } = {}) {
    const a = {
      el: h('div', { class: 'heard' + (o.hand ? ' hand' : ''), html: fmt(text) }),
      at,
      n: 0,
      t: o.dur ?? clamp(0.9 + text.length * 0.05, 1.5, 5),
    };
    a.el.style.opacity = '0';
    this.root.append(a.el);
    this.air.push(a);
    return () => {
      a.t = Math.min(a.t, a.n + 0.4);
    };
  }
  private hang(dt: number) {
    for (const a of this.air) {
      const p = typeof a.at === 'function' ? a.at() : a.at,
        k = clamp(6 / p.distanceTo(E.cam.position), 0.76, 1.08),
        v = this.pv.copy(p).project(E.cam),
        out = v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02;
      a.n += dt;
      a.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;
      a.el.style.opacity = out ? '0' : clamp(Math.min(a.n / 0.18, (a.t - a.n) / 0.4)).toFixed(2);
      if (a.n >= a.t) a.el.remove();
    }
    if (this.air.length) this.air = this.air.filter((a) => a.n < a.t);
  }
  /** a paper to read. `date` stands on top (in a newspaper: beside its name), `sign` at the bottom right */
  doc(o: { kind: 'typed' | 'news' | 'hand' | 'chalk'; title?: string; date?: string; sign?: string; body: string[] }): Promise<void> {
    const d = this.q.doc;
    d.innerHTML = '';
    const a = h('article', { class: o.kind });
    if (o.kind === 'news') a.append(h('h5', {}, 'Marrow Current', h('span', {}, o.date || '')));
    else if (o.date) a.append(h('time', { html: fmt(o.date) }));
    if (o.title) a.append(h('h4', { html: fmt(o.title) }));
    for (const b of o.body) a.append(h('p', { html: fmt(b) }));
    if (o.sign) a.append(h('p', { class: 'sign', html: fmt(o.sign) }));
    d.append(a, h('div', { class: 'close', html: this.keycap('use') + ' Put it down' }));
    this.set('doc', true);
    d.classList.add('on');
    A.sfx('paper');
    return new Promise((r) => (this.docRes = r));
  }
  get docOpen() {
    return !!this.docRes;
  }
  closeDoc() {
    const r = this.docRes;
    if (!r) return;
    this.docRes = null;
    this.set('doc', false);
    this.q.doc.classList.remove('on');
    A.sfx('paper', { v: 0.6 });
    r();
  }
  mini(el: HTMLElement | null, help: [string, string][] = [], cls = '') {
    const m = this.q.mini;
    m.innerHTML = '';
    m.className = 'mini ' + cls + (el ? ' v' : '');
    this.root.classList.toggle('mining', !!el);
    if (el) {
      m.append(el);
      if (help.length)
        m.append(
          h('p', {
            html: help
              .map(
                ([k, l]) =>
                  `<span>${k
                    .split('+')
                    .map((x) => this.keycap(x))
                    .join('')} ${l}</span>`,
              )
              .join(''),
          }),
        );
    }
  }
  // ---- small choices in a conversation
  /** answers with this number; the test player uses it */
  chosen: ((i: number) => void) | null = null;
  /** offer a few answers. Call with null to take them away */
  choose(opts: string[] | null, ask = ''): Promise<number> {
    const d = this.q.pick;
    d.innerHTML = '';
    this.chosen = null;
    this.set('pick', !!opts);
    d.classList.toggle('on', !!opts);
    if (!opts) return Promise.resolve(-1);
    this.pickN = 0;
    if (ask) d.append(h('p', { html: fmt(ask) }));
    return new Promise((res) => {
      this.chosen = (i) => {
        this.choose(null);
        this.relock();
        res(i);
      };
      opts.forEach((o, i) =>
        d.append(
          h(
            'button',
            { type: 'button', onclick: () => this.chosen?.(i), onpointerenter: () => this.pickAt(i) },
            h('kbd', {}, String(i + 1)),
            h('span', { html: fmt(o) }),
          ),
        ),
      );
      E.input.unlock();
      this.pickAt(0);
    });
  }
  private pickN = 0;
  private pickAt(i: number) {
    const b = [...this.q.pick.querySelectorAll('button')];
    this.pickN = (i + b.length) % b.length;
    b.forEach((x, k) => x.classList.toggle('at', k === this.pickN));
  }
  // ---- something found
  private foundRes: (() => void) | null = null;
  /** the words beside something you are holding up; call with null to put it away */
  found(o: { f: Find; first: boolean; n: number; of: number } | null): Promise<void> {
    const d = this.q.found,
      r = this.foundRes;
    this.foundRes = null;
    this.set('found', !!o);
    d.classList.toggle('on', !!o);
    this.root.classList.toggle('holding', !!o);
    r?.();
    if (!o) return Promise.resolve();
    const kinds: Record<string, string> = {
      tape: 'cassettes',
      card: 'cards',
      keep: 'keepsakes',
      loon: 'loons',
      lamp: 'lamps with no moths',
      note: 'things to read',
    };
    d.innerHTML = '';
    d.append(
      h(
        'div',
        {},
        h('h2', {}, o.f.name),
        h('p', { html: fmt(o.f.text) }),
        o.first ? h('p', { class: 'n' }, `${o.n} of ${o.of} ${kinds[o.f.kind]}`) : null,
        h('p', { class: 'k', html: this.keycap('use') + (o.first ? ' Into the shoebox' : ' Put it back') }),
      ),
    );
    return new Promise((res) => {
      this.foundRes = res;
      d.onclick = () => this.found(null);
    });
  }
  get holding() {
    return !!this.foundRes;
  }
  /** who is on the other end of the walkie-talkie; null when it is off */
  walkie(name: string | null) {
    this.onAir = !!name;
    this.q.walk.innerHTML = name ? `${this.keycap('talk')}<span>${name}</span>` : '';
    this.q.walk.dataset.n = name || '';
    this.set('walk', !!name);
  }
  onAir = false;
  private wdev = '';
  // ---- menus
  open(m: Menu, replace = false) {
    if (this.menu && !replace) {
      this.menu.at = this.items().indexOf(document.activeElement as HTMLElement);
      this.stack.push(this.menu);
    }
    this.menu = m;
    const q = this.q.menu;
    q.innerHTML = '';
    q.append(m.el);
    q.hidden = false;
    q.classList.remove('bye');
    q.classList.add('on');
    this.root.classList.add('menued');
    E.input.unlock();
    const f = this.items()[m.at ?? -1] || m.el.querySelector<HTMLElement>('[data-first]') || m.el.querySelector<HTMLElement>('button');
    if (!isTouch()) f?.focus({ preventScroll: true });
  }
  /** back to the game: the mouse belongs to the view again */
  relock() {
    const i = E.input as any;
    if (i.relock) i.relock();
    else if (!isTouch() && this.root && !location.search.includes('bot')) {
      i.wantLock = true;
      if (!i.locked) i.lock();
    }
  }
  /** everything in the open menu that can have the focus, from top to bottom */
  private items() {
    return this.menu ? [...this.menu.el.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter((e) => e.offsetParent !== null) : [];
  }
  back() {
    const m = this.menu;
    if (this.stack.length) {
      this.snd('ui', { r: 0.8 });
      this.menu = null;
      this.open(this.stack.pop()!);
    } else m?.back?.();
  }
  /** `slow`: seconds it takes to fade away */
  close(slow = 0) {
    this.menu = null;
    this.stack = [];
    const q = this.q.menu;
    q.classList.remove('on');
    this.root.classList.remove('menued');
    if (slow && !q.hidden) {
      q.style.setProperty('--bye', slow + 's');
      q.classList.add('bye');
      return;
    }
    q.hidden = true;
    q.innerHTML = '';
  }
  btn(label: string, f: () => void, o: any = {}) {
    return h(
      'button',
      {
        type: 'button',
        onclick: () => {
          A.unlock();
          this.snd('uiok');
          f();
        },
        onpointerenter: () => this.snd('ui'),
        ...o,
      },
      o.small ? h('span', {}, label, h('small', { html: o.small })) : label,
    );
  }
  private step(dt: number) {
    const i = E.input;
    this.volume();
    if (!this.menu && !E.paused) {
      if (!E.cine && !this.root.classList.contains('quiet') && !this.chosen && !this.docOpen && !this.holding) this.lessons.step(dt);
      if (this.povT > 0 && (this.povT -= dt) <= 0) this.set('pov', false);
      if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.set('save', false);
      this.skipHint(dt);
    }
    this.set('ask', !!(i as any).ask && !this.menu);
    this.thumbs?.step(dt, {
      menu: !!this.menu,
      busy: !!this.chosen || this.docOpen || this.holding || this.root.classList.contains('mining'),
      on: this.prompts.on,
      label: this.said.label,
      hold: this.prompts.on ? this.said.hold : undefined,
      bell: this.hasBell,
      radio: this.onAir,
    });
    this.edge = damp(this.edge, this.edgeT, 5, dt);
    this.q.edge.style.opacity = this.edge.toFixed(3);
    this.edgeT = 0;
    if (this.menu) {
      const fs = this.items();
      const a = document.activeElement as HTMLElement;
      const k = fs.indexOf(a);
      const mv = (d: number) => {
        if (!fs.length) return;
        const n = fs[(k + d + fs.length) % fs.length];
        n.focus();
        n.scrollIntoView({ block: 'nearest' });
        this.snd('ui');
      };
      const rg = a?.tagName === 'INPUT',
        /* what a button of the menu presses in turn ("Show me the way") is for the game and stays */
        hit = new Set(i.hit);
      i.hit.clear();
      if (hit.has('down') || (hit.has('right') && !rg)) mv(1);
      if (hit.has('up') || (hit.has('left') && !rg)) mv(-1);
      if (rg && (hit.has('left') || hit.has('right'))) {
        const r = a as HTMLInputElement;
        r.value = String(+r.value + (hit.has('right') ? 1 : -1) * (+r.step || 1));
        r.dispatchEvent(new Event('input'));
      }
      if (hit.has('use') && k >= 0) a.click();
      else if (hit.has('pause')) this.back();
      return;
    }
    this.hang(dt);
    if (this.chosen) {
      const n = this.q.pick.querySelectorAll('button').length;
      if (i.hit.has('up') || i.hit.has('left')) this.pickAt(this.pickN - 1);
      if (i.hit.has('down') || i.hit.has('right')) this.pickAt(this.pickN + 1);
      let at = i.hit.has('use') ? this.pickN : -1;
      (['n1', 'n2', 'n3', 'n4'] as Act[]).forEach((a, k) => {
        if (i.hit.has(a) && k < n) at = k;
      });
      if (at >= 0) this.chosen(at);
      if (!i.hit.has('pause')) {
        i.hit.clear();
        return;
      }
    }
    if (this.foundRes && (i.hit.has('use') || i.hit.has('skip'))) {
      this.found(null);
      i.hit.clear();
    }
    if (this.onAir && this.wdev !== i.dev) {
      this.wdev = i.dev;
      this.walkie(this.q.walk.dataset.n || null);
    }
    if (this.docRes && (i.hit.has('use') || i.hit.has('pause') || i.hit.has('skip'))) {
      this.closeDoc();
      i.hit.clear();
    } else if (i.hit.has('pause') && !this.blockPause) {
      i.hit.clear();
      this.onPause?.();
    }
  }
  settingsMenu(): Menu {
    const el = h('div', { class: 'panel' }),
      s: any = settings;
    const rows: HTMLElement[] = [];
    const put = () => {
      saveSettings();
      this.apply();
    };
    const range = (k: string, l: string, a: number, b: number, st: number, n = '') =>
      rows.push(
        h(
          'div',
          { class: 'row' },
          h('label', { for: 's' + k }, l, n ? h('small', {}, n) : null),
          h('input', {
            id: 's' + k,
            type: 'range',
            min: a,
            max: b,
            step: st,
            value: s[k],
            oninput: (e: any) => {
              s[k] = +e.target.value;
              put();
            },
          }),
        ),
      );
    const seg = (k: string, l: string, o: [any, string][], n = '', f?: () => void) => {
      const d = h('div', { class: 'seg', role: 'group', 'aria-label': l });
      for (const [v, t] of o)
        d.append(
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': s[k] === v || (v === false && !s[k]) ? 'true' : 'false',
              onclick: (e: any) => {
                s[k] = v;
                for (const b of d.children) b.setAttribute('aria-pressed', 'false');
                e.target.setAttribute('aria-pressed', 'true');
                A.unlock();
                A.sfx('ui');
                put();
                f?.();
              },
            },
            t,
          ),
        );
      rows.push(h('div', { class: 'row' }, h('label', {}, l, n ? h('small', {}, n) : null), d));
    };
    seg(
      'story',
      'Difficulty',
      [
        [false, 'Normal'],
        [true, 'Story'],
      ],
      'Story: the Lamplighter can scare you but never catch you.',
    );
    range('bright', 'Brightness', 0.7, 1.5, 0.05);
    range('sens', 'Look speed', 0.3, 2.5, 0.05);
    seg('invY', 'Look up/down', [
      [false, 'Normal'],
      [true, 'Inverted'],
    ]);
    range('music', 'Music', 0, 1, 0.05);
    range('sfx', 'World sound', 0, 1, 0.05);
    range('voice', 'Voices', 0, 1, 0.05);
    seg(
      'spoken',
      'Voice style',
      [
        [false, 'Murmured'],
        [true, 'Read aloud'],
      ],
      'Read aloud uses the voices installed on this device.',
    );
    seg('subs', 'Subtitle size', [
      [1, 'Regular'],
      [1.25, 'Large'],
      [1.55, 'Huge'],
    ]);
    seg('flash', 'Flashing lights', [
      [true, 'On'],
      [false, 'Reduced'],
    ]);
    range('shake', 'Camera shake', 0, 1, 0.1);
    seg(
      'quality',
      'Picture',
      [
        ['auto', 'Auto'],
        ['low', 'Low'],
        ['medium', 'Medium'],
        ['high', 'High'],
        ['ultra', 'Ultra'],
      ],
      'Takes effect the next time the game loads.',
    );
    seg('unlock', 'Episodes', [
      [false, 'As you reach them'],
      [true, 'All unlocked'],
    ]);
    el.append(
      h(
        'div',
        { class: 'set' },
        h('h2', {}, 'Settings'),
        ...rows,
        h(
          'div',
          { class: 'list' },
          this.btn('Done', () => this.back(), { 'data-first': true }),
        ),
      ),
    );
    return { el };
  }
  /** the scene has a bell for the button */
  hasBell = false;
  credits(rows: [string, string[]][], dur: number): Promise<void> {
    const c = this.q.cred;
    c.hidden = false;
    c.innerHTML = '';
    const d = h('div', {}, h('h1', {}, NAME), ...rows.flatMap(([t, l]) => [h('h3', {}, t), ...l.map((x) => h('p', {}, x))]));
    let held = false;
    c.onpointerdown = () => (held = true);
    c.onpointerup = c.onpointercancel = c.onpointerleave = () => (held = false);
    c.append(d, h('p', { class: 'hurry' }, isTouch() ? 'Hold the screen to hurry' : 'Hold Space to hurry'));
    this.set('cred', true);
    return new Promise((res) => {
      let t = 0;
      const H = d.offsetHeight + innerHeight;
      const f = (dt: number) => {
        if (E.paused) return;
        t += dt * (held || E.input.down.has('use') || E.input.down.has('skip') ? 5 : 1);
        d.style.transform = `translateY(${(-H * t) / dur}px)`;
        if (t >= dur) {
          E.hooks = E.hooks.filter((x) => x !== f);
          this.set('cred', false);
          setTimeout(() => (c.hidden = true), 1500);
          res();
        }
      };
      E.hooks.push(f);
    });
  }
  clear() {
    this.hasBell = false;
    this.choose(null);
    this.found(null);
    this.walkie(null);
    this.subOff();
    this.goal('');
    this.slips = {};
    this.lessons.clear();
    this.prompt(null);
    this.dots([]);
    this.stay(null);
    for (const a of this.air) a.el.remove();
    this.air = [];
    this.eptOff();
    this.noteOff();
    this.mini(null);
    this.set('pov', false);
    this.bars(false);
    this.quiet(false);
    this.skipRing(0);
    const r = this.docRes;
    this.docRes = null;
    this.set('doc', false);
    this.q.doc.classList.remove('on');
    r?.();
    this.threat(0, 0);
    this.q.cred.hidden = true;
    this.set('cred', false);
  }
}
export const ui = new UI();

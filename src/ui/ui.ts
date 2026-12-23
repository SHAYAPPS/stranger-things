import { NAME } from '../name';
import * as THREE from 'three';
import './style.css';
import { E, saveSettings, settings } from '../core/engine';
import { A } from '../core/audio';
import { clamp, damp, isTouch } from '../core/util';
import type { Act } from '../core/input';
import type { Find } from '../play/finds';
import { h, fmt, plain, MOTH } from './dom';
import { PromptView, type Dot, type PromptO } from './prompt';
import { Teach, type Row } from './teach';
import { Thumbs } from './touch';
import { guess } from './comfort';
import { settingsMenu } from './settings';
import { Bar, type BarO } from './bar';
import { Talk, listen, type SubO } from './talk';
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
export type Menu = {
  el: HTMLElement;
  back?: () => void;
  /** which line had the focus when another page was opened on top */
  at?: number;
  /** the shoulder buttons of a pad: the page before, the page after */
  turn?: (d: 1 | -1) => void;
};
class UI {
  root!: HTMLElement;
  private q: Record<string, HTMLElement> = {};
  /** the words beside things, the small lights, the ring (prompt.ts) */
  prompts!: PromptView;
  /** the first lessons (teach.ts) */
  lessons!: Teach;
  private thumbs: Thumbs | null = null;
  /** everything somebody says (talk.ts) */
  talk!: Talk;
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
  /** what the notch and the home bar of a phone take away on each side, in pixels */
  margin = { l: 0, t: 0, r: 0, b: 0 };
  init(app: HTMLElement) {
    const mk = (n: string, c = n) => (this.q[n] = h('div', { class: c }));
    this.root = h('div', { class: 'ui' });
    app.append(this.root);
    this.prompts = new PromptView(this, this.root);
    this.lessons = new Teach(this);
    this.q.lesson = this.lessons.el;
    this.talk = new Talk(this);
    listen(this.talk);
    this.root.append(
      mk('edge'),
      mk('bt', 'bar t'),
      mk('bb', 'bar b'),
      mk('goal'),
      this.prompts.el,
      this.prompts.two,
      this.lessons.el,
      mk('grab'),
      mk('pov'),
      this.talk.caps,
      this.talk.sub,
      mk('skipbar'),
      mk('saving'),
      mk('ept'),
      mk('mini'),
      this.talk.walk,
      mk('found'),
      this.talk.pick,
      mk('doc'),
      mk('menu', 'menu'),
      mk('fade'),
      mk('note'),
      mk('cred'),
    );
    this.q.saving.innerHTML = MOTH;
    this.q.skipbar.innerHTML = (isTouch() ? 'Keep holding' : 'Hold <kbd>Space</kbd> to skip') + ' <s></s>';
    this.q.grab.textContent = 'Click to look around';
    this.q.menu.hidden = true;
    this.q.cred.hidden = true;
    guess();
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
    const i = E.input as any;
    if (i) {
      i.sens = settings.sens;
      i.invY = settings.invY;
      /* how to run, the knocks in the hand and the keys: as soon as the input knows about them */
      if (i.load) {
        i.runs = settings.run;
        i.buzzes = settings.buzz;
        i.load(settings.keys);
      }
    }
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
  /** what somebody says. `dur`: seconds it stands there. The director calls this, a scene says `s.say` */
  sub(name: string, color: string, text: string, o: SubO = {}) {
    this.talk.say(name, color, text, o);
  }
  subOff() {
    this.talk.off();
  }
  /** is somebody saying something on the glass? */
  get speaking() {
    return this.talk.sub.classList.contains('v');
  }
  /** a word for a sound that matters, for whoever cannot hear it: `ui.caption('a bell', p)` gives [a bell, behind you] */
  caption(text: string, p?: THREE.Vector3 | null) {
    this.talk.caption(text, p);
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
  /** "look here": once, when nobody has got any further for a while */
  breathe() {
    const g = this.q.goal;
    g.classList.remove('breathe');
    void g.offsetWidth;
    g.classList.add('breathe');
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
  private mild = false;
  /**
   * Caught again and again in the same place: one key, and until the scene is over nothing here can catch them. `n`: how often it has happened.
   * It says nothing to somebody who has the easy way already
   */
  tooHard(n = 2) {
    if (settings.story) return;
    const rows: Row[] = [['talk', 'Make it only scare me']];
    if (n > 2) rows.push(['pause', 'Skip this scene']);
    this.lessons.teach(
      '',
      rows,
      () => {
        if (!E.input.hit.has('talk')) return false;
        E.input.hit.delete('talk');
        this.mild = settings.story = true;
        return true;
      },
      14,
      'talk',
    );
  }
  /** "We are two": the story waits until the computer has changed hands */
  private pass(name: string, color: string, line: string) {
    const on = () => {
      this.close();
      E.paused = false;
      A.mute(false);
      this.relock();
    };
    E.paused = true;
    A.mute(true);
    this.open({
      el: h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'pause' },
          h('h2', { style: `color:${color}` }, `Now you are ${name}`),
          h('p', { class: 'aim', html: fmt(line) }),
          h('p', { class: 'where' }, 'Hand it over.'),
          h('div', { class: 'list' }, this.btn('I have it', on, { 'data-first': true })),
        ),
      ),
      back: on,
    });
  }
  povOff() {
    this.povT = 0;
    this.set('pov', false);
  }
  /** whoever is being played; '' when somebody has just sat down */
  hand = '';
  pov(name: string, color: string, line: string, t = 4.6) {
    const other = this.hand && this.hand !== name;
    this.hand = name;
    if (settings.two && other && !this.menu) return this.pass(name, color, line);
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
    this.set('skipbar', k > 0 || this.skipT > 0);
    const kb = this.q.skipbar.querySelector('kbd');
    if (kb && k > 0) kb.textContent = E.input.label('skip');
    this.thumbs?.ring(k);
    (this.q.skipbar.querySelector('s') as HTMLElement).style.setProperty('--k', k * 100 + '%');
  }
  /** somebody presses something while people are talking: say how to get past it */
  private skipHint(dt: number) {
    const i = E.input;
    if (!E.cine || !this.root.classList.contains('quiet') || this.blockPause) this.skipT = 0;
    else if (i.hit.size || i.mouse.down) this.skipT = 2.5;
    else this.skipT = Math.max(0, this.skipT - dt);
    this.set('skipbar', this.skipK > 0 || this.skipT > 0);
  }
  saved() {
    this.set('saving', true);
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
    return this.talk.heard(text, at, o);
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
  /** what can do the panel that is on by itself (`Mini.auto`); main.ts asks the director */
  solver: () => (() => void) | null = () => null;
  private bar: Bar | null = null;
  /** put a panel on the screen, or take it away (null). `help`: what the keys do. `o`: the bar below it (bar.ts) */
  mini(el: HTMLElement | null, help: [string, string][] = [], cls = '', o: BarO = {}) {
    const m = this.q.mini;
    m.innerHTML = '';
    m.className = 'mini ' + cls + (el ? ' v' : '');
    this.root.classList.toggle('mining', !!el);
    this.bar = null;
    if (!el) return;
    this.bar = new Bar(this, help, { auto: this.solver() || undefined, ...o });
    m.append(h('div', { class: 'pan' }, el, o.name ? h('b', { class: 'plate' }, o.name) : null), this.bar.el);
  }
  // ---- small choices in a conversation
  /** answers with this number; the test player uses it */
  get chosen() {
    return this.talk.chosen;
  }
  /** offer a few answers. Call with null to take them away */
  choose(opts: string[] | null, ask = ''): Promise<number> {
    return this.talk.choose(opts, ask);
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
    this.talk.walkie(name);
  }
  get onAir() {
    return this.talk.onAir;
  }
  /** whoever is on the radio has something new to say: it lights up and crackles, at most every forty seconds */
  news() {
    this.talk.news();
  }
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
    if (!isTouch()) (this.items()[m.at ?? -1] || this.first())?.focus({ preventScroll: true });
  }
  /** the line the light stands on when nobody has chosen one yet */
  private first() {
    const l = this.items();
    return l.find((e) => e.hasAttribute('data-first')) || l[0];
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
    return this.menu
      ? [...this.menu.el.querySelectorAll<HTMLElement>('button:not(:disabled),input,[data-scroll]')].filter((e) => e.offsetParent !== null)
      : [];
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
      if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.set('saving', false);
      this.skipHint(dt);
    }
    this.set('grab', !!(i as any).ask && !this.menu);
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
    if (this.menu) return this.nav(dt);
    if (E.paused) return;
    if (this.talk.step(dt)) return;
    this.bar?.step(dt);
    if (this.foundRes && (i.hit.has('use') || i.hit.has('skip'))) {
      this.found(null);
      i.hit.clear();
    }
    if (this.docRes && (i.hit.has('use') || i.hit.has('pause') || i.hit.has('skip'))) {
      this.closeDoc();
      i.hit.clear();
    } else if (i.hit.has('pause') && !this.blockPause) {
      i.hit.clear();
      this.onPause?.();
    }
  }
  private way = '';
  private wait = 0;
  /** keys, a pad, or both: up and down go from line to line, left and right along a line, and what is held goes on by itself */
  private nav(dt: number) {
    const i = E.input,
      /* what a button of the menu presses in turn ("Show me the way") is for the game and stays */
      hit = new Set(i.hit),
      a = document.activeElement as HTMLElement | null;
    i.hit.clear();
    if (a?.matches('input[type=text],textarea')) return;
    const all = this.items(),
      cur = a && all.includes(a) ? a : null,
      stick = Math.hypot(i.mx, i.my) > 0.55 ? (Math.abs(i.my) > Math.abs(i.mx) ? (i.my > 0 ? 'up' : 'down') : i.mx > 0 ? 'right' : 'left') : '',
      DIR = ['up', 'down', 'left', 'right'] as const,
      now = DIR.find((d) => hit.has(d)) || DIR.find((d) => i.down.has(d)) || stick;
    let go = '';
    if (now !== this.way || DIR.some((d) => hit.has(d))) {
      go = now;
      this.wait = 0.35;
    } else if (now && (this.wait -= dt) <= 0) {
      go = now;
      /* a fader runs, the light on the lines walks */
      this.wait = cur?.tagName === 'INPUT' && (now === 'left' || now === 'right') ? 0.06 : 0.12;
    }
    this.way = now;
    if (go) this.move(cur, all, go);
    if (hit.has('use') || hit.has('skip')) {
      if (cur?.tagName === 'BUTTON') cur.click();
      else if (!cur) {
        /* somebody has clicked beside everything: the light comes back, and where there is one thing to press, that is what they mean */
        if (all.length === 1) all[0].click();
        else this.first()?.focus({ preventScroll: true });
      }
    } else if (hit.has('pause') || (hit.has('crouch') && i.dev === 'pad')) this.back();
    else if (this.menu?.turn && i.dev === 'pad' && (hit.has('alt') || hit.has('run'))) this.menu.turn(hit.has('alt') ? -1 : 1);
  }
  private move(cur: HTMLElement | null, all: HTMLElement[], way: string) {
    if (!all.length) return;
    const y = way === 'up' ? -1 : way === 'down' ? 1 : 0,
      x = way === 'left' ? -1 : way === 'right' ? 1 : 0;
    if (cur?.dataset.scroll && y) {
      const was = cur.scrollTop;
      cur.scrollTop += y * 90;
      if (cur.scrollTop !== was) return;
    }
    if (cur?.tagName === 'INPUT' && x) {
      const r = cur as HTMLInputElement;
      r.value = String(+r.value + x * (+r.step || 1));
      r.dispatchEvent(new Event('input'));
      return;
    }
    let to: HTMLElement | null = null;
    if (!cur) to = all[0];
    else {
      const c = cur.getBoundingClientRect(),
        cx = c.left + c.width / 2,
        cy = c.top + c.height / 2;
      let best = 1e9;
      for (const e of all) {
        if (e === cur) continue;
        const r = e.getBoundingClientRect(),
          ex = r.left + r.width / 2,
          ey = r.top + r.height / 2,
          along = y ? (ey - cy) * y : (ex - cx) * x,
          /* how far beside the way it is: nothing when the two overlap */
          off = y
            ? Math.max(0, Math.max(r.left, c.left) - Math.min(r.right, c.right))
            : Math.max(0, Math.max(r.top, c.top) - Math.min(r.bottom, c.bottom));
        if (along < (y ? 9 : 6)) continue;
        const q = along + off * (y ? 1.6 : 6) + (y ? Math.abs(ex - cx) * 0.05 : 0);
        if (q < best) {
          best = q;
          to = e;
        }
      }
      /* over the end: round to the other one, but only up and down */
      if (!to && y) to = y > 0 ? all[0] : all[all.length - 1];
    }
    if (!to) return;
    const set = to.closest('.pno');
    if (set) {
      /* along a row of piano keys the next one goes down; coming from another line you land on the one that is down */
      if (cur?.closest('.pno') === set) to.click();
      else to = set.querySelector<HTMLElement>('[aria-checked=true]') || to;
    }
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest' });
    this.snd('ui');
  }
  settingsMenu(): Menu {
    return settingsMenu();
  }
  /** "What did they say?" */
  saidMenu(): Menu {
    return this.talk.menu();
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
    if (this.mild) {
      this.mild = settings.story = false;
      saveSettings();
    }
    this.talk.clear();
    this.found(null);
    this.goal('');
    this.slips = {};
    this.lessons.clear();
    this.prompt(null);
    this.dots([]);
    this.stay(null);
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

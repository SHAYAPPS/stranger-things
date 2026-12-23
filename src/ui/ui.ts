import { NAME } from '../name';
import * as THREE from 'three';
import './style.css';
import { E, settings, saveSettings } from '../core/engine';
import { A } from '../core/audio';
import { clamp, damp, isTouch } from '../core/util';
import type { Act } from '../core/input';
import type { Find } from '../play/finds';
import { h, fmt, plain, MOTH } from './dom';
export { h };
export type Menu = { el: HTMLElement; back?: () => void; /** which line had the focus when another page was opened on top */ at?: number };
/** the sounds of the glass itself: the pause menu closes every other bus */
const snd = (n: string, o: any = {}) => A.sfx(n, { bus: (A as any).bus?.ui ? undefined : 'music', ...o });
class UI {
  root!: HTMLElement;
  private q: Record<string, HTMLElement> = {};
  private pv = new THREE.Vector3();
  private subT = 0;
  private hintT = 0;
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
  private touchEls: Record<string, HTMLElement> = {};
  private air: { el: HTMLElement; at: THREE.Vector3 | (() => THREE.Vector3); n: number; t: number }[] = [];
  init(app: HTMLElement) {
    const mk = (n: string, c = n) => (this.q[n] = h('div', { class: c }));
    this.root = h('div', { class: 'ui' });
    app.append(this.root);
    this.root.append(
      mk('edge'),
      mk('bt', 'bar t'),
      mk('bb', 'bar b'),
      mk('goal'),
      mk('hint'),
      mk('prompt'),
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
    this.q.ask.textContent = 'Click to look around';
    this.q.ring.innerHTML = (isTouch() ? 'Keep holding' : 'Hold <kbd>Space</kbd> to skip') + ' <s></s>';
    this.q.menu.hidden = true;
    this.q.cred.hidden = true;
    this.q.sub.setAttribute('aria-live', 'polite');
    this.q.sub.setAttribute('role', 'status');
    this.apply();
    if (isTouch()) this.touch();
    this.q.doc.addEventListener('click', () => this.closeDoc());
    E.hooks.push((dt) => this.step(dt));
  }
  /** put what `settings` says into effect */
  apply() {
    const root = document.documentElement;
    root.style.setProperty('--sub', String(settings.subs));
    root.dataset.plate = settings.plate;
    root.classList.toggle('pattern', settings.pattern);
    E.input &&
      ((E.input.sens = settings.sens),
      (E.input.invY = settings.invY),
      (E.input.runs = settings.run),
      (E.input.buzzes = settings.buzz),
      E.input.load(settings.keys));
    if (E.pool) E.pool.steady = !settings.flash;
    A.levels();
    /* a slider moved in the pause menu must not wake the world */
    if (E.paused) A.mute(true);
    A.sysVoice = (settings as any).spoken === true;
    if (E.post) {
      E.post.p.grain = settings.grain ? 0.05 : 0;
      E.post.bright = settings.bright;
    }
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
  /** are there words on the glass that somebody is saying? */
  get speaking() {
    return this.q.sub.classList.contains('v');
  }
  goal(t: string) {
    if (t === this.goalText) return;
    this.goalText = t;
    const g = this.q.goal;
    if (!t) {
      this.set('goal', false);
      return;
    }
    this.set('goal', false);
    setTimeout(() => {
      if (this.goalText === t) {
        g.innerHTML = `<span>${fmt(t)}</span>`;
        this.set('goal', true);
      }
    }, 260);
  }
  /** an action ('use') or a key a hint has spelled out ('W A S D', 'Mouse'), as it is called on whatever the player has in their hands */
  keycap(a: Act | string) {
    return `<kbd>${E.input.word(a) || '●'}</kbd>`;
  }
  private rows: [string, string][] = [];
  private rowsOn = '';
  /** what the words on the glass depend on: the thing in the player's hands */
  private get hands() {
    return E.input.dev + E.input.refused + E.input.label('use');
  }
  hint(rows: [string, string][], t = 7) {
    this.rows = rows;
    this.rowsOn = this.hands;
    this.q.hint.innerHTML = rows
      .map(
        ([k, l]) =>
          `<span>${fmt(l)} ${k
            .split('+')
            .filter((x) => E.input.word(x))
            .map((x) => this.keycap(x))
            .join('')}</span>`,
      )
      .join('');
    this.set('hint', rows.length > 0);
    this.hintT = t;
  }
  hintOff() {
    this.set('hint', false);
    this.hintT = 0;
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
  /** how wide and high the words of the prompt really are */
  private pw = [0, 0];
  /**
   * The words beside a thing. `o`: the action, or `{ act, hold, kind }`: `hold` from 0 to 1 means that the key has to stay down, and how far it is;
   * `kind` 'side' that nobody has to. null takes the words away
   */
  prompt(p: THREE.Vector3 | null, label = '', o: Act | { act?: Act; hold?: number; kind?: 'story' | 'side' } = 'use') {
    const el = this.q.prompt,
      { act = 'use', hold, kind = 'story' } = typeof o === 'string' ? { act: o } : (o as { act?: Act; hold?: number; kind?: string });
    if (!p) {
      this.set('prompt', false);
      return;
    }
    const v = this.pv.copy(p).project(E.cam);
    if (v.z > 1) {
      this.set('prompt', false);
      return;
    }
    const key = act + label + this.hands + (hold !== undefined);
    if (el.dataset.k !== key) {
      el.dataset.k = key;
      el.innerHTML =
        hold === undefined
          ? this.keycap(act) + `<span>${fmt(label)}</span>`
          : /* on a phone the cap would say "Tap", which is the one thing that does not work here */
            (E.input.dev === 'touch' ? '<i class="cap"><kbd>Hold</kbd></i>' : `<em>Hold</em><i class="cap">${this.keycap(act)}</i>`) +
            `<span>${fmt(label)}</span>`;
      el.classList.remove('l');
      this.pw = [el.offsetWidth, el.offsetHeight];
    }
    el.dataset.kind = kind;
    el.style.setProperty('--h', ((hold || 0) * 360).toFixed(1) + 'deg');
    const w = innerWidth,
      hh = innerHeight,
      [pw, ph] = this.pw,
      px = (v.x * 0.5 + 0.5) * w,
      /* it opens to the right of its point, and to the left where there is no room */
      left = px - 24 + pw > w - 12 && px > w / 2,
      x = clamp(left ? px + 24 - pw : px - 24, 12, Math.max(12, w - 12 - pw)),
      y = clamp((-v.y * 0.5 + 0.5) * hh, 12 + ph / 2, hh - 12 - ph / 2 - (this.touchOn ? 118 : 60));
    el.classList.toggle('l', left);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(0,-50%)`;
    this.set('prompt', true);
  }
  private dot: HTMLElement[] = [];
  /** small lights on things that can be used and are not in reach yet. `k` is how clearly, `kind` what it is: 'story', 'side' or 'hide' */
  dots(l: { p: THREE.Vector3; k: number; kind: string }[]) {
    for (let i = 0; i < Math.max(l.length, this.dot.length); i++) {
      const e = (this.dot[i] ??= this.root.appendChild(h('div', { class: 'dot' }))),
        q = l[i],
        v = q && this.pv.copy(q.p).project(E.cam);
      if (!q || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) {
        e.style.opacity = '0';
        continue;
      }
      e.dataset.kind = q.kind;
      e.style.opacity = (q.k * 0.95).toFixed(2);
      e.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) scale(${(0.6 + 0.4 * q.k).toFixed(2)})`;
    }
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
      snd('ui', { r: 0.8 });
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
          snd('uiok');
          f();
        },
        onpointerenter: () => snd('ui'),
        ...o,
      },
      label,
      o.small ? h('small', {}, o.small) : null,
    );
  }
  private step(dt: number) {
    const i = E.input;
    if (!this.menu && !E.paused) {
      if (this.hintT > 0 && (this.hintT -= dt) <= 0) this.set('hint', false);
      if (this.povT > 0 && (this.povT -= dt) <= 0) this.set('pov', false);
      if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.set('save', false);
      this.skipHint(dt);
      if (this.hintT > 0 && this.rowsOn !== this.hands) this.hint(this.rows, this.hintT);
    }
    this.set('ask', i.ask && !this.menu);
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
        snd('ui');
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
    if (this.touchOn) this.touchState();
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
  // ---- touch
  private touch() {
    this.touchOn = true;
    const i = E.input;
    const t = h('div', { class: 'touch' }),
      L = h('div', { class: 'z l' }),
      R = h('div', { class: 'z r' }),
      nub = h('div', { class: 'nub' });
    L.append(nub);
    let id = -1,
      sx = 0,
      sy = 0;
    L.onpointerdown = (e) => {
      i.dev = 'touch';
      id = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      nub.style.left = sx + 'px';
      nub.style.top = sy + 'px';
      nub.style.opacity = '1';
      L.setPointerCapture(id);
      A.unlock();
    };
    L.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      let x = (e.clientX - sx) / 52,
        y = (e.clientY - sy) / 52;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      nub.style.setProperty('--x', x * 34 + 'px');
      nub.style.setProperty('--y', y * 34 + 'px');
      i.thumb(x, -y, l);
      nub.classList.toggle('run', i.runOn);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      i.thumb(0, 0);
      nub.classList.remove('run');
      nub.style.opacity = '0';
      nub.style.setProperty('--x', '0px');
      nub.style.setProperty('--y', '0px');
    };
    L.onpointerup = up;
    L.onpointercancel = up;
    let rid = -1,
      rx = 0,
      ry = 0;
    R.onpointerdown = (e) => {
      i.dev = 'touch';
      rid = e.pointerId;
      rx = e.clientX;
      ry = e.clientY;
      i.touch();
      R.setPointerCapture(rid);
      A.unlock();
    };
    R.onpointermove = (e) => {
      if (e.pointerId !== rid) return;
      i.touchLook(e.clientX - rx, e.clientY - ry);
      rx = e.clientX;
      ry = e.clientY;
    };
    R.onpointerup = R.onpointercancel = (e) => {
      if (e.pointerId !== rid) return;
      rid = -1;
      i.lift(e.type === 'pointerup');
    };
    const tb = h('div', { class: 'tb' });
    for (const [a, l, c] of [
      ['light', 'Light', ''],
      ['act', 'Bell', ''],
      ['talk', 'Radio', ''],
      ['crouch', 'Duck', ''],
      ['use', 'Use', 'big'],
    ] as [Act, string, string][]) {
      const b = h('button', { type: 'button', class: c }, l);
      b.onpointerdown = (e) => {
        e.stopPropagation();
        i.dev = 'touch';
        b.setPointerCapture(e.pointerId);
        i.press(a);
        b.classList.add('held');
        A.unlock();
      };
      b.onpointerup = b.onpointercancel = () => {
        i.release(a);
        b.classList.remove('held');
      };
      this.touchEls[a] = b;
      tb.append(b);
    }
    const p = h('button', { type: 'button', class: 'tp', 'aria-label': 'Pause' }, 'II');
    p.onclick = () => i.press('pause');
    const mo = h('button', { type: 'button', class: 'tp mo', 'aria-label': 'Send a moth to show the way', html: MOTH });
    mo.onclick = () => {
      i.dev = 'touch';
      i.press('alt');
      setTimeout(() => i.release('alt'), 60);
    };
    const sk = h('button', { type: 'button', class: 'tskip' }, 'Hold to skip');
    sk.onpointerdown = (e) => {
      e.stopPropagation();
      i.dev = 'touch';
      sk.setPointerCapture(e.pointerId);
      i.press('skip');
      A.unlock();
    };
    sk.onpointerup = sk.onpointercancel = () => i.release('skip');
    this.touchEls.moth = mo;
    this.touchEls.skip = sk;
    this.touchEls.pads = tb;
    t.append(L, R, tb, p, mo, sk);
    this.root.append(t);
    this.q.touch = t;
  }
  /** what the bell button should offer, if anything */ hasBell = false;
  private touchState() {
    const P = E.player,
      free = !E.cine && P.mode !== 'none';
    this.q.touch.hidden = !!this.menu;
    this.touchEls.pads.hidden = !free;
    this.touchEls.moth.hidden = !free;
    this.touchEls.skip.hidden = !E.cine;
    this.touchEls.act.hidden = !this.hasBell;
    this.touchEls.talk.hidden = !this.onAir;
    this.touchEls.light.hidden = !P.canLight;
    this.touchEls.crouch.hidden = P.mode !== 'foot' || !P.canCrouch;
  }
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
  load() {
    const s = h('span', {}, NAME),
      b = h('b', {}, NAME, s),
      p = h('p', {}, 'Warming up');
    const d = h('div', { class: 'load' }, b, p);
    this.root.append(d);
    return {
      set: (k: number, t?: string) => {
        s.style.setProperty('--k', k * 100 + '%');
        b.style.setProperty('--k', k * 100 + '%');
        if (t) p.textContent = t;
      },
      done: () => {
        d.style.opacity = '0';
        setTimeout(() => d.remove(), 900);
      },
    };
  }
  clear() {
    this.hasBell = false;
    this.choose(null);
    this.found(null);
    this.walkie(null);
    this.subOff();
    this.goal('');
    this.hintOff();
    this.prompt(null);
    this.dots([]);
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

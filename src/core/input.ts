import { clamp, damp, isTouch } from './util';
export type Act =
  'use' | 'run' | 'crouch' | 'light' | 'act' | 'alt' | 'talk' | 'pause' | 'skip' | 'up' | 'down' | 'left' | 'right' | 'n1' | 'n2' | 'n3' | 'n4';
/** everything that has keys of its own: the legs, the head, and what the hands do */
export type Bind =
  'forward' | 'back' | 'stepL' | 'stepR' | 'turnL' | 'turnR' | 'use' | 'run' | 'crouch' | 'light' | 'act' | 'alt' | 'talk' | 'pause' | 'skip';
export type Keys = Record<Bind, [string, string]>;
/**
 * What the keys do, two for each. `settings.keys` holds whatever the player has changed (see `bind`).
 * Ctrl is nobody's key: held together with W it closes the browser tab
 */
export const KEYS: Keys = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  stepL: ['KeyA', ''],
  stepR: ['KeyD', ''],
  turnL: ['ArrowLeft', ''],
  turnR: ['ArrowRight', ''],
  use: ['KeyE', 'Enter'],
  run: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyC', 'KeyX'],
  light: ['KeyF', ''],
  act: ['KeyR', ''],
  alt: ['KeyQ', ''],
  talk: ['KeyT', ''],
  skip: ['Space', ''],
  pause: ['Escape', 'KeyP'],
};
/** these mean the same in every menu, whatever the player has changed */
const FIXED: Record<string, Act> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Digit1: 'n1',
  Digit2: 'n2',
  Digit3: 'n3',
  Digit4: 'n4',
};
const LEGS: Bind[] = ['forward', 'back', 'stepL', 'stepR', 'turnL', 'turnR'];
const NAMED: Record<string, string> = {
  Space: 'Space',
  Enter: 'Enter',
  Escape: 'Esc',
  Tab: 'Tab',
  Backspace: 'Back',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  AltLeft: 'Alt',
  AltRight: 'Alt',
  CapsLock: 'Caps',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};
/** what is printed on the buttons of a pad: letters, our own drawing of four shapes, or letters the other way round */
const PADS = {
  letters: { use: 'A', crouch: 'B', act: 'X', light: 'Y', alt: 'LB', run: 'RB', pause: 'Menu', skip: 'View' },
  shapes: { use: '✕', crouch: '○', act: '□', light: '△', alt: 'L1', run: 'R1', pause: 'Options', skip: 'Share' },
  turned: { use: 'B', crouch: 'A', act: 'Y', light: 'X', alt: 'L', run: 'R', pause: '+', skip: '−' },
} as const;
const BUTTONS: [number, Act][] = [
  [0, 'use'],
  [1, 'crouch'],
  [2, 'act'],
  [3, 'light'],
  [4, 'alt'],
  [5, 'run'],
  [7, 'run'],
  [10, 'run'],
  [6, 'act'],
  [9, 'pause'],
  [8, 'skip'],
  [12, 'up'],
  [12, 'talk'],
  [13, 'down'],
  [14, 'left'],
  [15, 'right'],
];
const now = () => performance.now();
/** a stick has slack in the middle and never quite reaches its rim */
const slack = (x: number, y: number, a = 0.17, b = 0.96): [number, number] => {
  const l = Math.hypot(x, y);
  if (l < a) return [0, 0];
  const k = clamp((l - a) / (b - a)) / l;
  return [x * k, y * k];
};
/** keyboard + mouse (pointer lock or drag), gamepad, touch — all reduced to actions, a move stick and a look delta */
export class Input {
  down = new Set<Act>();
  hit = new Set<Act>();
  mx = 0;
  my = 0;
  lx = 0;
  ly = 0;
  locked = false;
  dev: 'kb' | 'pad' | 'touch' = 'kb';
  sens = 1;
  invY = false;
  wheel = 0;
  private k = new Set<string>();
  /** what each key that is down is doing: Space may change its meaning while it is held */
  private doing = new Map<string, Act>();
  private rawx = 0;
  private rawy = 0;
  stick = { x: 0, y: 0 };
  private pad: Record<string, boolean> = {};
  mouse = { x: 0, y: 0, down: false };
  el: HTMLElement;
  enabled = true;
  lookIdle = 9;
  /** how long nobody has touched anything at all */
  idle = 0;
  private drag = false;
  wantLock = false;
  virt: { x: number; y: number } | null = null;
  keys: Keys = { ...KEYS };
  /** 'both': hold to run, or tap to keep running. 'hold' and 'tap' for people who want only one of them */
  runs: 'both' | 'hold' | 'tap' = 'both';
  /** still running although the key has been let go */
  runOn = false;
  /** small knocks in the hand (`settings.buzz`) */
  buzzes = true;
  private runT = 0;
  /** for how long the key has been down, by the game's own clock */
  private runH = 0;
  private runFree = 0;
  // ---- what is going on, told by the game every frame
  /** a cutscene: Space skips. At any other time it is one more key for "use" */
  cut = false;
  /** what is in reach wants a key that stays down: a finger that lies still counts */
  holds = false;
  /** what the arrows (and, for 'all', the letters too) do: turn the head, or the same as W A S D */
  arrows: 'turn' | 'steer' | 'all' = 'steer';
  /** a panel has the pointer */
  panel = false;
  // ---- the mouse, when the browser keeps it
  /** the browser will not lend us the mouse: dragging looks around, a click that stays where it is means "use" */
  refused = false;
  /** the mouse was wanted, has not come and is being moved: "Click to look around" */
  ask = false;
  /** there are buttons for thumbs on the glass */
  thumbs = false;
  private lost = -1e5;
  private hand = -1e5;
  private touched = -1e5;
  private roam = 0;
  private free = 0;
  private turn = 0;
  private rim = 0;
  /** a finger or a mouse button that has been put down: short and still is a click, long and still is holding */
  private rest: { t: number; d: number; on: boolean } | null = null;
  private map: { get(k: string): string | undefined } | null = null;
  private gp: Gamepad | null = null;
  private print: keyof typeof PADS = 'letters';
  constructor(el: HTMLElement) {
    this.el = el;
    const d = document;
    this.thumbs = isTouch();
    if (this.thumbs) this.dev = 'touch';
    /* what is really printed on this keyboard: on a French one W A S D are Z Q S D */
    (navigator as any).keyboard
      ?.getLayoutMap?.()
      .then((m: any) => (this.map = m))
      .catch(() => 0);
    addEventListener('keydown', (e) => {
      const mine = Object.values(this.keys).some((q) => q.includes(e.code)) || e.code in FIXED;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (mine && e.code !== 'Escape') e.preventDefault();
      if (e.repeat) return;
      this.dev = 'kb';
      this.idle = 0;
      this.k.add(e.code);
      const f = FIXED[e.code];
      if (f) this.press(f);
      const b = this.what(e.code);
      if (!b || LEGS.includes(b)) return;
      const a: Act = b === 'skip' && !this.cut ? 'use' : (b as Act);
      this.doing.set(e.code, a);
      this.press(a);
    });
    addEventListener('keyup', (e) => {
      this.k.delete(e.code);
      if (FIXED[e.code]) this.release(FIXED[e.code]);
      const a = this.doing.get(e.code);
      this.doing.delete(e.code);
      if (a && ![...this.doing.values()].includes(a)) this.release(a);
    });
    addEventListener('blur', () => this.letGo());
    addEventListener(
      'pointerdown',
      (e) => {
        this.idle = 0;
        if (e.pointerType === 'mouse') return;
        this.touched = now();
        if (this.thumbs) this.dev = 'touch';
      },
      true,
    );
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e: any) => e.pointerType !== 'mouse' && (this.touched = now()), true);
    d.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = d.pointerLockElement === el;
      if (this.locked) {
        this.refused = this.ask = false;
        /* the click that has fetched the mouse is not a click on anything */
        this.rest = null;
        this.drag = false;
      } else if (was) {
        this.lost = now();
        this.roam = this.free = 0;
        if (this.wantLock) this.hit.add('pause');
      }
    });
    d.addEventListener('pointerlockerror', () => {
      this.locked = false;
      this.no();
    });
    /* on the picture itself, not on a paper or a button that lies over it */
    const pic = (e: Event) => e.target === el || (e.target as Element)?.classList?.contains('gl');
    el.addEventListener('mousedown', (e) => {
      /* browsers send one of these after every tap */
      if (this.thumbs && now() - this.touched < 800) return;
      this.dev = 'kb';
      this.idle = 0;
      this.mouse.down = true;
      if (e.button === 2) this.press('act');
      if (e.button === 0) {
        if (this.locked) this.press('use');
        else {
          this.drag = true;
          if (pic(e)) this.touch();
          if (this.wantLock) this.lock(true);
        }
      }
    });
    addEventListener('mouseup', (e) => {
      this.mouse.down = false;
      this.drag = false;
      if (e.button === 2) this.release('act');
      if (e.button === 0) {
        this.lift(this.refused && this.wantLock && !this.panel);
        this.release('use');
      }
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.thumbs && now() - this.touched < 800) return;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      const n = Math.abs(e.movementX) + Math.abs(e.movementY);
      if (n > 2) this.idle = 0;
      if (this.locked || this.drag) {
        this.stir(n);
        this.rawx += clamp(e.movementX, -160, 160);
        this.rawy += clamp(e.movementY, -160, 160);
      } else this.roam += Math.min(n, 60);
    });
    el.addEventListener(
      'wheel',
      (e) => {
        this.wheel += Math.sign(e.deltaY);
      },
      { passive: true },
    );
  }
  /** which action a key belongs to */
  what(code: string): Bind | null {
    for (const b in this.keys) if (this.keys[b as Bind].includes(code)) return b as Bind;
    return null;
  }
  private on(b: Bind) {
    const q = this.keys[b];
    return this.k.has(q[0]) || (!!q[1] && this.k.has(q[1]));
  }
  /** take over what the player has changed (`settings.keys`) */
  load(q?: Partial<Record<string, string[]>>) {
    this.keys = {} as Keys;
    for (const b in KEYS) {
      const own = q?.[b];
      this.keys[b as Bind] = Array.isArray(own) ? [String(own[0] || ''), String(own[1] || '')] : [...KEYS[b as Bind]];
    }
    /* nobody may lose the way into the menu, or the key everything is done with */
    if (!this.keys.pause.includes('Escape')) this.keys.pause[0] = 'Escape';
    if (!this.keys.use[0] && !this.keys.use[1]) this.keys.use = [...KEYS.use];
  }
  /**
   * Give an action another key: `i` is 0 or 1. If the key belongs to somebody else the two change places, and that somebody is the answer.
   * False: this key cannot be had. Save `keys` in `settings.keys` afterwards
   */
  bind(b: Bind, i: 0 | 1, code: string): Bind | null | false {
    if (/^(Escape|Control|Meta|OS|F\d|Digit|PrintScreen|ContextMenu)/.test(code)) return false;
    const was = this.what(code),
      old = this.keys[b][i];
    if (old === 'Escape') return false;
    if (was && was !== b) this.keys[was] = this.keys[was].map((c) => (c === code ? old : c)) as [string, string];
    else if (was) this.keys[b][1 - i] = old;
    this.keys[b][i] = code;
    this.letGo();
    return was === b ? null : was;
  }
  /** the name on a key, as it is printed on this keyboard */
  cap(code: string) {
    if (!code) return '';
    const m = NAMED[code] || this.map?.get(code);
    if (m) return m.length === 1 ? m.toUpperCase() : m;
    return code.replace(/^(Key|Digit|Numpad)/, '');
  }
  /** nothing is held any more */
  letGo() {
    this.k.clear();
    this.doing.clear();
    this.down.clear();
    this.runOn = this.drag = this.mouse.down = false;
    this.rest = null;
  }
  private no(why?: any) {
    /* without a click they may all say no, and right after Esc for a second or so: that means nothing yet */
    if (now() - this.lost > 1700 && (now() - this.hand < 1500 || why?.name === 'SecurityError')) this.refused = true;
  }
  /** ask for the mouse. `byHand`: the player has just clicked, so a no is a no */
  lock(byHand = false) {
    if (byHand) this.hand = now();
    if (!this.el.requestPointerLock) {
      this.refused = true;
      return;
    }
    try {
      const p: any = this.el.requestPointerLock();
      p?.catch?.((e: any) => this.no(e));
    } catch (e) {
      /* sandboxed frame: drag to look instead */
      this.no(e);
    }
  }
  unlock() {
    this.wantLock = false;
    this.ask = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  /** back to the game: after every menu and every choice */
  relock() {
    if (this.thumbs) return;
    this.wantLock = true;
    this.roam = this.free = 0;
    if (!this.locked && !this.refused) this.lock();
  }
  press(a: Act) {
    if (a === 'run') {
      if (this.runOn) {
        this.runOn = false;
        this.runT = 0;
      } else {
        this.runT = now();
        this.runH = this.runFree = 0;
      }
    }
    if (a === 'crouch') this.calm();
    this.down.add(a);
    this.hit.add(a);
  }
  release(a: Act) {
    if (a === 'run' && this.runT) {
      if (this.runs !== 'hold' && (this.runs === 'tap' || (now() - this.runT < 280 && this.runH < 0.28))) this.runOn = true;
      this.runT = 0;
    }
    this.down.delete(a);
  }
  // ---- fingers. A layout for thumbs calls these; so does a mouse that the browser has kept
  touchLook(x: number, y: number) {
    this.rawx += x * 1.7;
    this.rawy += y * 1.7;
    this.stir(Math.abs(x) + Math.abs(y));
  }
  /** a finger has been put down on the picture */
  touch() {
    this.idle = 0;
    this.rest = { t: 0, d: 0, on: false };
  }
  private stir(n: number) {
    if (this.rest) this.rest.d += n;
  }
  /** ... and lifted: short and still means "use" */
  lift(click = true) {
    const r = this.rest;
    this.rest = null;
    if (!r) return;
    if (r.on) this.release('use');
    else if (click && r.d < 8 && r.t < 0.45) this.hit.add('use');
  }
  /** the left thumb: x and y from -1 to 1, `far` how far it really is from the middle. Pushed right over the rim once, it keeps running until it comes back */
  thumb(x: number, y: number, far = Math.hypot(x, y)) {
    this.idle = 0;
    this.stick.x = x;
    this.stick.y = y;
    if (far > 1.5) this.runOn = true;
    else if (far < 0.75) this.calm();
  }
  private calm() {
    if (!this.runOn) return;
    this.runOn = false;
    this.down.delete('run');
  }
  /** a small knock in the hand, where the machine can do that */
  buzz(ms = 14, k = 0.5) {
    if (!this.buzzes) return;
    try {
      if (this.dev === 'touch') navigator.vibrate?.(ms);
      else if (this.dev === 'pad')
        (this.gp as any)?.vibrationActuator
          ?.playEffect?.('dual-rumble', { duration: Math.max(40, ms * 3), weakMagnitude: clamp(k), strongMagnitude: clamp(k * 0.6) })
          ?.catch?.(() => 0);
    } catch {
      /* not every pad can */
    }
  }
  private pads(dt: number) {
    const g = (this.gp = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q && q.connected && q.axes.length >= 4) || null : null);
    if (!g) return [0, 0, 0, 0];
    const id = g.id.toLowerCase();
    this.print = /054c|dualshock|dualsense|wireless controller/.test(id) ? 'shapes' : /057e|pro controller|joy-con/.test(id) ? 'turned' : 'letters';
    const [ax, ay] = slack(g.axes[0], g.axes[1]),
      [rx, ry] = slack(g.axes[2], g.axes[3], 0.13);
    if (ax || ay || rx || ry) {
      this.dev = 'pad';
      this.idle = 0;
    }
    for (const [i, a] of BUTTONS) {
      const p = !!g.buttons[i]?.pressed,
        n = 'b' + i + a;
      if (p && !this.pad[n]) {
        this.dev = 'pad';
        this.idle = 0;
        this.press(a);
      }
      if (!p && this.pad[n]) this.release(a);
      this.pad[n] = p;
    }
    /* slow near the middle, for aiming; quicker once the stick has been at the rim for a moment, for turning round */
    const l = Math.hypot(rx, ry);
    this.rim = l > 0.92 ? Math.min(1, this.rim + dt * 2.2) : 0;
    const q = l ** 0.9 * this.sens * dt;
    return [ax, ay, rx * q * (2.7 + 1.3 * this.rim), ry * q * 1.9];
  }
  poll(dt: number) {
    let x = 0,
      y = 0,
      turn = 0,
      tilt = 0;
    if (this.on('stepL')) x--;
    if (this.on('stepR')) x++;
    if (this.on('forward')) y++;
    if (this.on('back')) y--;
    if (this.on('turnL')) turn--;
    if (this.on('turnR')) turn++;
    if (this.arrows === 'steer') {
      x = clamp(x + turn, -1, 1);
      turn = 0;
    } else if (this.arrows === 'all') {
      turn = clamp(turn + x, -1, 1);
      tilt = -y;
      x = y = 0;
    }
    if (x || y) {
      const l = Math.hypot(x, y);
      x /= l;
      y /= l;
    }
    x += this.stick.x;
    y += this.stick.y;
    const s = 0.0023 * this.sens;
    let lx = this.rawx * s,
      ly = this.rawy * s;
    this.rawx = this.rawy = 0;
    const [ax, ay, rx, ry] = this.pads(dt);
    x += ax;
    y -= ay;
    lx += rx;
    ly += ry;
    /* keys start slowly, so that one tap is a small correction */
    this.turn = turn ? damp(this.turn, turn, 6, dt) : 0;
    const kt = this.arrows === 'all' ? 0.85 : 2.3;
    lx += this.turn * kt * this.sens * dt;
    ly += tilt * 0.6 * this.sens * dt;
    if (this.virt) {
      x = this.virt.x;
      y = this.virt.y;
    }
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    this.mx = x;
    this.my = y;
    this.lx = lx;
    this.ly = this.invY ? -ly : ly;
    this.lookIdle = lx || ly ? 0 : this.lookIdle + dt;
    this.idle = l > 0.05 || lx || ly ? 0 : this.idle + dt;
    this.runH += dt;
    /* still running: until you stop, and that includes standing about for a moment */
    if (this.runOn) {
      this.runFree = l > 0.25 ? 0 : this.runFree + dt;
      if (this.runFree > (this.thumbs ? 0.15 : 0.6) || this.cut) this.calm();
      else this.down.add('run');
    }
    const r = this.rest;
    if (r) {
      r.t += dt;
      if (this.holds && !r.on && r.t > 0.25 && r.d < 8 && (this.thumbs || this.refused)) {
        r.on = true;
        this.press('use');
      }
    }
    this.free = this.wantLock && !this.locked && !this.cut ? this.free + dt : 0;
    this.ask = this.free > 0.5 && this.roam > 80 && !this.refused && !this.thumbs && this.dev === 'kb' && !this.panel;
  }
  end() {
    this.hit.clear();
    this.wheel = 0;
  }
  /** what to call whatever does this, on the thing the player has in their hands */
  label(a: Act): string {
    if (this.dev === 'pad') return (PADS[this.print] as any)[a] || ({ talk: 'Up' } as any)[a] || a;
    if (this.dev === 'touch')
      return (
        (
          {
            use: 'Tap',
            run: 'Push further',
            crouch: 'Duck',
            light: 'Light',
            act: 'Bell',
            alt: 'Moth',
            talk: 'Radio',
            pause: 'II',
            skip: 'Skip',
          } as any
        )[a] || ''
      );
    const q = this.keys[a as Bind];
    return q ? this.cap(q[0] || q[1]) : a;
  }
  /** the same for a key a hint has spelled out ('W A S D', 'A D', 'Mouse'): sticks for a pad, thumbs for a phone, and the right letters for this keyboard */
  word(k: string): string {
    if (k in this.keys) return this.label(k as Act);
    const legs = /^[WASD]( [WASD])*$/.test(k),
      head = k === 'Mouse';
    /* arrow keys, next to the mouse: there are none on a pad and none on a phone */
    if (/^[←→↑↓]( [←→↑↓])*$/.test(k)) return this.dev === 'kb' ? k : '';
    if (this.dev === 'touch') return legs ? 'Left thumb' : head ? 'Right thumb' : k;
    if (this.dev === 'pad') return legs ? 'Left stick' : head ? 'Right stick' : k;
    if (head) return this.refused ? 'Drag' : 'Mouse';
    if (!legs) return k;
    const m: Record<string, Bind> = { W: 'forward', A: 'stepL', S: 'back', D: 'stepR' };
    return k
      .split(' ')
      .map((c) => this.cap(this.keys[m[c]][0] || this.keys[m[c]][1]))
      .join(' ');
  }
}

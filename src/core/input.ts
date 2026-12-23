import { clamp, isTouch } from './util';
export type Act =
  'use' | 'run' | 'crouch' | 'light' | 'act' | 'alt' | 'talk' | 'pause' | 'skip' | 'up' | 'down' | 'left' | 'right' | 'n1' | 'n2' | 'n3' | 'n4';
const KEYS: Record<string, Act> = {
  KeyE: 'use',
  Enter: 'use',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  KeyC: 'crouch',
  ControlLeft: 'crouch',
  KeyF: 'light',
  KeyR: 'act',
  KeyQ: 'alt',
  KeyT: 'talk',
  Escape: 'pause',
  KeyP: 'pause',
  Space: 'skip',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Digit1: 'n1',
  Digit2: 'n2',
  Digit3: 'n3',
  Digit4: 'n4',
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
  private rawx = 0;
  private rawy = 0;
  stick = { x: 0, y: 0 };
  private pad: Record<string, boolean> = {};
  mouse = { x: 0, y: 0, down: false };
  el: HTMLElement;
  enabled = true;
  lookIdle = 9;
  private drag = false;
  wantLock = false;
  virt: { x: number; y: number } | null = null;
  constructor(el: HTMLElement) {
    this.el = el;
    const d = document;
    if (isTouch()) this.dev = 'touch';
    addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        return;
      }
      this.dev = 'kb';
      this.k.add(e.code);
      const a = KEYS[e.code];
      if (a) {
        this.press(a);
        if (e.code !== 'Escape') e.preventDefault();
      }
    });
    addEventListener('keyup', (e) => {
      this.k.delete(e.code);
      const a = KEYS[e.code];
      if (a) this.release(a);
    });
    addEventListener('blur', () => {
      this.k.clear();
      this.down.clear();
    });
    d.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = d.pointerLockElement === el;
      if (was && !this.locked && this.wantLock) this.hit.add('pause');
    });
    d.addEventListener('pointerlockerror', () => {
      this.locked = false;
    });
    let touched = -1e4;
    addEventListener('touchstart', () => (touched = performance.now()), { passive: true, capture: true });
    addEventListener('touchend', () => (touched = performance.now()), { passive: true, capture: true });
    el.addEventListener('mousedown', (e) => {
      if (performance.now() - touched < 800) return;
      this.dev = 'kb';
      this.mouse.down = true;
      if (e.button === 2) this.press('act');
      if (e.button === 0) {
        if (this.locked) this.press('use');
        else {
          this.drag = true;
          if (this.wantLock) this.lock();
        }
      }
    });
    addEventListener('mouseup', (e) => {
      this.mouse.down = false;
      this.drag = false;
      if (e.button === 2) this.release('act');
      if (e.button === 0) this.release('use');
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      if (this.locked || this.drag) {
        this.rawx += clamp(e.movementX, -160, 160);
        this.rawy += clamp(e.movementY, -160, 160);
      }
    });
    el.addEventListener(
      'wheel',
      (e) => {
        this.wheel += Math.sign(e.deltaY);
      },
      { passive: true },
    );
  }
  lock() {
    try {
      const p: any = this.el.requestPointerLock?.();
      p?.catch?.(() => {});
    } catch {
      /* sandboxed frame: drag to look instead */
    }
  }
  unlock() {
    this.wantLock = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  press(a: Act) {
    this.down.add(a);
    this.hit.add(a);
  }
  release(a: Act) {
    this.down.delete(a);
  }
  touchLook(x: number, y: number) {
    this.rawx += x * 1.7;
    this.rawy += y * 1.7;
  }
  poll(dt: number) {
    let x = 0,
      y = 0;
    const k = this.k;
    if (k.has('KeyA') || k.has('ArrowLeft')) x--;
    if (k.has('KeyD') || k.has('ArrowRight')) x++;
    if (k.has('KeyW') || k.has('ArrowUp')) y++;
    if (k.has('KeyS') || k.has('ArrowDown')) y--;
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
    const g = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q && q.connected && q.axes.length >= 4) : null;
    if (g) {
      const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
      const ax = dz(g.axes[0]),
        ay = dz(g.axes[1]),
        rx = dz(g.axes[2]),
        ry = dz(g.axes[3]);
      if (ax || ay || rx || ry) this.dev = 'pad';
      x += ax;
      y -= ay;
      lx += rx * Math.abs(rx) * dt * 3.1 * this.sens;
      ly += ry * Math.abs(ry) * dt * 2.1 * this.sens;
      const m: [number, Act][] = [
        [0, 'use'],
        [1, 'crouch'],
        [2, 'act'],
        [3, 'light'],
        [4, 'alt'],
        [5, 'run'],
        [7, 'run'],
        [6, 'act'],
        [9, 'pause'],
        [8, 'skip'],
        [12, 'up'],
        [12, 'talk'],
        [13, 'down'],
        [14, 'left'],
        [15, 'right'],
      ];
      for (const [i, a] of m) {
        const p = !!g.buttons[i]?.pressed,
          id = 'b' + i + a;
        if (p && !this.pad[id]) {
          this.dev = 'pad';
          this.press(a);
        }
        if (!p && this.pad[id]) this.release(a);
        this.pad[id] = p;
      }
    }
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
  }
  end() {
    this.hit.clear();
    this.wheel = 0;
  }
  label(a: Act): string {
    if (this.dev === 'pad')
      return ({ use: 'A', run: 'RB', crouch: 'B', light: 'Y', act: 'X', alt: 'LB', talk: 'Up', pause: 'Start', skip: 'Select' } as any)[a] || a;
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
    return ({ use: 'E', run: 'Shift', crouch: 'C', light: 'F', act: 'R', alt: 'Q', talk: 'T', pause: 'Esc', skip: 'Space' } as any)[a] || a;
  }
}

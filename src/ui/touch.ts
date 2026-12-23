// Two thumbs. On the left a stick wherever the thumb comes down; on the right the picture to look around with, and one big button that
// says what it would do. Everything else only stands there when the scene has it. What the fingers do goes through `E.input`.
import './touch.css';
import { E, settings, store } from '../core/engine';
import { A } from '../core/audio';
import type { Act } from '../core/input';
import { clamp } from '../core/util';
import { h, MOTH } from './dom';
import type { ui as UI } from './ui';
/** first words of labels that say enough on a button */
const VERBS =
  /^(Take|Open|Close|Shut|Read|Look|Talk|Knock|Ring|Hide|Put|Turn|Climb|Sit|Get|Record|Listen|Push|Pull|Ask|Give|Leave|Call|Play|Buy|Light|Go|Pick|Try|Press|Lift|Drop|Wave|Wind|Feed|Pet|Sniff|Help|Show|Pay|Order|Eat|Drink|Hold|Lock|Unlock|Cut|Plug|Dial|Say|Tell|Answer|Follow|Jump|Swim|Row|Step|Lean|Start|Stop|Touch|Move|Hang|Tie|Untie|Pour|Write|Draw|Swing|Throw|Catch|Wait|Stand|Wake)$/;
/** what stands on the button: the whole label if it is short, its first word if that is a verb, or "Use" */
export const verb = (label: string) => {
  const t = label.replace(/\*/g, '').trim();
  if (t.length <= 9) return t;
  const w = t.split(/[\s,.]/)[0];
  return VERBS.test(w) ? w : 'Use';
};
/** a small knock in the hand: a ring is full, somebody has been caught */
export const knock = (ms = 12) => {
  if (!settings.buzz) return;
  const i = E.input as any;
  if (i.buzz) return void i.buzz(ms);
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* it can be played without */
  }
};
export class Thumbs {
  el = h('div', { class: 'touch' });
  private b: Record<string, HTMLElement> = {};
  private stick = h('div', { class: 'stick' }, h('i'), h('b', {}, 'Run'));
  private main!: HTMLElement;
  private pads!: HTMLElement;
  private top!: HTMLElement;
  private skip!: HTMLElement;
  /** seconds for which the way out of a cutscene is shown: somebody has touched the glass */
  private seen = 0;
  private full = false;
  constructor(private ui: typeof UI) {
    const i = E.input as any,
      L = h('div', { class: 'z l' }),
      R = h('div', { class: 'z r' });
    L.append(this.stick);
    // ---- the left thumb
    let id = -1,
      sx = 0,
      sy = 0,
      rim = 0,
      t0 = 0,
      ran = false;
    const thumb = (x: number, y: number, far: number) => {
      if (i.thumb) i.thumb(x, y, far);
      else {
        i.stick.x = x;
        i.stick.y = y;
        if (far > 1.5) i.down.add('run');
        else if (far < 0.75) i.down.delete('run');
      }
      const r = far >= 0.75 && (i.thumb ? i.runOn : i.down.has('run'));
      this.stick.classList.toggle('run', r);
      if (r && !ran) knock();
      ran = r;
    };
    L.onpointerdown = (e) => {
      if (id >= 0) return;
      i.dev = 'touch';
      this.seen = 3;
      id = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      rim = 0;
      t0 = e.timeStamp;
      this.stick.style.setProperty('--l', sx + 'px');
      this.stick.style.setProperty('--t', sy + 'px');
      this.stick.classList.add('on');
      try {
        L.setPointerCapture(id);
      } catch {
        /* the finger has already gone */
      }
      A.unlock();
    };
    L.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      const x = (e.clientX - sx) / 48,
        y = (e.clientY - sy) / 48,
        l = Math.hypot(x, y),
        k = l > 1 ? 1 / l : 1,
        dt = Math.min(0.1, (e.timeStamp - t0) / 1000);
      t0 = e.timeStamp;
      /* a thumb that stays at the rim for a moment, or goes well past it, wants to run */
      rim = l > 0.96 ? rim + dt : 0;
      this.stick.style.setProperty('--x', x * k * 38 + 'px');
      this.stick.style.setProperty('--y', y * k * 38 + 'px');
      this.held = [x * k, -y * k, l > 1.5 || rim > 0.4 ? 1.6 : Math.min(l, 1.4)];
      this.rim = l > 0.96;
      thumb(this.held[0], this.held[1], this.held[2]);
    };
    this.push = () => {
      /* a thumb that does not move sends nothing */
      if (id < 0 || !this.rim) return;
      const now = performance.now(),
        dt = Math.min(0.1, (now - t0) / 1000);
      t0 = now;
      if ((rim += dt) > 0.4 && this.held[2] < 1.5) {
        this.held[2] = 1.6;
        thumb(this.held[0], this.held[1], 1.6);
      }
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      this.let();
      id = -1;
    };
    this.let = () => {
      id = -1;
      this.rim = false;
      thumb(0, 0, 0);
      this.stick.classList.remove('on', 'run');
      this.stick.style.setProperty('--x', '0px');
      this.stick.style.setProperty('--y', '0px');
    };
    L.onpointerup = up;
    L.onpointercancel = up;
    // ---- the right thumb: looking, and a tap for "use"
    let rid = -1,
      rx = 0,
      ry = 0,
      far = 0,
      still = 0;
    const down = () => {
      if (i.touch) return i.touch();
      clearTimeout(still);
      still = window.setTimeout(() => rid >= 0 && far < 8 && this.held_ && ((far = 99), i.press('use')), 250);
    };
    const lift = (tap: boolean) => {
      if (i.lift) return i.lift(tap);
      clearTimeout(still);
      if (tap && far < 8) i.press('use');
      setTimeout(() => i.release('use'), 60);
    };
    R.onpointerdown = (e) => {
      if (rid >= 0) return;
      i.dev = 'touch';
      this.seen = 3;
      rid = e.pointerId;
      rx = e.clientX;
      ry = e.clientY;
      far = 0;
      down();
      try {
        R.setPointerCapture(rid);
      } catch {
        /* the finger has already gone */
      }
      A.unlock();
    };
    R.onpointermove = (e) => {
      if (e.pointerId !== rid) return;
      i.touchLook(e.clientX - rx, e.clientY - ry);
      far += Math.abs(e.clientX - rx) + Math.abs(e.clientY - ry);
      rx = e.clientX;
      ry = e.clientY;
    };
    R.onpointerup = R.onpointercancel = (e) => {
      if (e.pointerId !== rid) return;
      rid = -1;
      lift(e.type === 'pointerup');
    };
    // ---- buttons
    const hold = (a: Act, cls: string, ...k: any[]) => {
      const b = h('button', { type: 'button', class: cls }, ...k);
      b.onpointerdown = (e) => {
        e.stopPropagation();
        i.dev = 'touch';
        try {
          b.setPointerCapture(e.pointerId);
        } catch {
          /* the finger has already gone */
        }
        i.press(a);
        b.classList.add('dn');
        A.unlock();
      };
      b.onpointerup = b.onpointercancel = () => {
        i.release(a);
        b.classList.remove('dn');
      };
      this.b[a] = b;
      return b;
    };
    this.main = hold('use', 'main', h('span', {}, 'Use'));
    this.pads = h(
      'div',
      { class: 'pads' },
      this.main,
      hold('crouch', 'p1', 'Duck'),
      hold('light', 'p2', 'Light'),
      hold('act', 'p3', 'Bell'),
      hold('talk', 'p4', h('small', {}, 'Radio'), h('b')),
    );
    const pause = h('button', { type: 'button', 'aria-label': 'Pause' }, h('i', { class: 'ii' }));
    pause.onclick = () => i.press('pause');
    const moth = h(
      'button',
      { type: 'button', class: 'guide', 'aria-label': 'Lost? Send a moth' },
      h('span', { html: MOTH }),
      h('small', {}, 'Lost?'),
    );
    moth.onclick = () => {
      i.dev = 'touch';
      i.press('alt');
      setTimeout(() => i.release('alt'), 60);
    };
    this.b.alt = moth;
    this.top = h('div', { class: 'top' }, moth, pause);
    this.skip = hold('skip', 'skip', 'Hold to skip', h('s'));
    this.el.append(L, R, this.pads, this.top, this.skip);
    /* no zooming, no page that can be pulled about: fingers here belong to the game */
    for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
    document.addEventListener(
      'touchmove',
      (e) => {
        if (!(e.target as Element)?.closest?.('.menu, .mini, .doc, .pick, .shoebox')) e.preventDefault();
      },
      { passive: false },
    );
  }
  private held = [0, 0, 0];
  private rim = false;
  private held_ = false;
  private push = () => {};
  /** the left thumb lets go, whatever it is doing: a cut, a panel, a menu */
  let = () => {};
  /** `held`: the prompt in reach wants a finger that stays. `on`: is there one at all, and what does it say */
  step(dt: number, o: { menu: boolean; busy: boolean; on: boolean; label: string; hold?: number; bell: boolean; radio: boolean }) {
    const P = E.player,
      cut = E.cine,
      free = !cut && P.mode !== 'none' && !o.busy;
    this.held_ = o.hold !== undefined;
    this.el.hidden = o.menu;
    this.pads.hidden = this.top.hidden = !free;
    this.stick.hidden = !free;
    if (!free) this.let();
    this.push();
    this.b.act.hidden = !o.bell;
    this.b.talk.hidden = !o.radio;
    if (o.radio) {
      const T = this.ui.talk;
      if (this.b.talk.lastChild!.textContent !== T.who) this.b.talk.lastChild!.textContent = T.who;
      this.b.talk.classList.toggle('on', T.lit);
    }
    this.b.light.hidden = !P.canLight;
    this.b.crouch.hidden = P.mode !== 'foot' || !P.canCrouch;
    this.b.crouch.classList.toggle('on', !!P.crouch);
    /* the way out of a cutscene comes when you touch the glass, and goes again */
    this.seen = E.input.down.has('skip') ? 3 : Math.max(0, this.seen - dt);
    this.skip.classList.toggle('v', cut && this.seen > 0);
    const m = this.main,
      t = o.on ? verb(o.label) : 'Use';
    if (m.dataset.t !== t) {
      m.dataset.t = t;
      m.firstElementChild!.textContent = t;
      m.classList.toggle('long', t.length > 6);
    }
    m.classList.toggle('lit', o.on);
    m.style.setProperty('--h', clamp(o.hold || 0) * 360 + 'deg');
    const full = (o.hold || 0) > 0.97;
    if (full && !this.full) knock();
    this.full = full;
  }
  ring(k: number) {
    this.skip.style.setProperty('--k', String(k));
  }
}

/** the whole screen, lying on its side, where the phone lets us. Only from inside a click */
export async function whole(): Promise<boolean> {
  const d = document.documentElement as any;
  try {
    if (!document.fullscreenElement) await d.requestFullscreen?.({ navigationUI: 'hide' });
    await (screen.orientation as any)?.lock?.('landscape');
  } catch {
    /* it can be played without */
  }
  return innerWidth > innerHeight;
}
/** once, on a phone held upright, before somebody starts: it can be played like that, and it is better the other way round */
export function sideways(ui: typeof UI): Promise<void> {
  if (E.input.dev !== 'touch' || innerWidth > innerHeight || store.get('side', { v: 0 }).v) return Promise.resolve();
  return new Promise((res) => {
    const text = h('p', { class: 'where' }, 'The picture is bigger that way, and your thumbs have more room.'),
      go = () => {
        removeEventListener('resize', turned);
        store.set('side', { v: 1 });
        res();
      },
      turned = () => {
        if (innerWidth > innerHeight) go();
      };
    addEventListener('resize', turned);
    ui.open({
      el: h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'pause turn' },
          h('div', { class: 'phone', 'aria-hidden': 'true' }, h('i')),
          h('h2', {}, 'Better on its side'),
          text,
          h(
            'div',
            { class: 'list' },
            ui.btn(
              'Turn it',
              async () => {
                if (!(await whole())) text.textContent = 'Turn the phone now. It follows.';
              },
              { 'data-first': true },
            ),
            ui.btn('Stay like this', go),
          ),
        ),
      ),
      back: () => removeEventListener('resize', turned),
    });
  });
}

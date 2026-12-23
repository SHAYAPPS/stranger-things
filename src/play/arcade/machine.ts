// Standing at a machine: the glass, the stick, the buttons, a quarter, a way out. What happens on the glass is in board.ts and in the games; what the cabinet looks like is in front.ts.
import { Mini } from '../../story/mini';
import { E, settings, store } from '../../core/engine';
import { A } from '../../core/audio';
import { SONGS } from '../../core/songs';
import { Board, type House, type Works } from './board';
import { place, rows, sign } from './champions';
import { Speaker } from './chip';
import { Tube } from './crt';
import { elbow, layout, moth, paintButton, paintFront, paintStick, promised, quarter, type Box, type Layout } from './front';
import { clamp, dice, lerp, pad, type Cart, type Pad } from './game';
type G = CanvasRenderingContext2D;
export interface Visit {
  /** one quarter, one life, and then it is somebody else's turn */
  short?: boolean;
  /** whose initials are there already. Without it: whoever is being played */
  who?: string;
  /** everything that happens on the machine, by name. `m` is the machine itself */
  on?: (n: string, k: number, m: Machine) => void;
  /** it is the Friday after everything (one table has one line more) */
  late?: boolean;
  /** a pretend player plays, for good or for bad (0 to 1), and takes the time it takes. For looking at it */
  skill?: number;
}
/** first letters of whoever you can be */
const LETTERS: Record<string, string> = { june: 'JUN', toby: 'TOB', dez: 'DEZ', vic: 'VIC', ada: 'ADA', wren: 'WRE', ray: 'RAY', moose: 'MOO' };
const FRAME = 1 / 60,
  /** machines whose page of rules has been read since the game was opened */
  known = new Set<string>();
const damp = (a: number, b: number, k: number, dt: number) => lerp(b, a, Math.exp(-k * dt));
/** nobody is watching, or a test is */
const TEST = /[?&](test|bot|watch)\b/.test(location.search);
export class Machine extends Mini<number> {
  works: Works;
  /** somebody leans on it: how far his elbow is in the picture (0 to 1), and whether he points at something */
  lean = -1;
  point = 0;
  private rig = document.createElement('div');
  private fc = document.createElement('canvas');
  private tc = document.createElement('canvas');
  private tg: G;
  private way = document.createElement('button');
  private tube: Tube | null = null;
  private spk: Speaker;
  private L!: Layout;
  private vw = 0;
  private vh = 0;
  private vt = false;
  private d = 1;
  private acc = 0;
  private last = 0;
  private latch = pad();
  private p = pad();
  private sx = 0;
  private sy = 0;
  private ka = 0;
  private kb = 0;
  /** seconds since the quarter left the ledge, -1: none on its way */
  private drop = -1;
  private wait = 0;
  private left = 6;
  private bye = 0;
  private dirty: Box[] = [];
  /** where people speak while somebody plays. It goes away with the machine */
  private css = document.createElement('style');
  private fingers = new Map<number, { k: 'stick' | 'a' | 'b'; x0: number; y0: number; x: number; y: number }>();
  private mouse = { a: false, b: false };
  private tune: any = null;
  private slow = 0;
  /** the room behind stands still, because this computer has enough to do */
  private frozen = false;
  private thaw = 0;
  private r = dice(7);
  constructor(
    public cart: Cart,
    public o: Visit = {},
    make?: (h: House) => Works,
  ) {
    super(8, 8);
    const me = LETTERS[o.who ?? E.player?.a?.id ?? ''] ?? 'JUN',
      id = cart.id;
    this.spk = new Speaker(id);
    this.left = cart.shut ? 0 : o.short ? 1 : 6;
    const house: House = {
      rows: () => rows(id, o.late),
      place: (n) => place(id, n),
      sign: (n, k) => {
        /* somebody who has once signed with letters of their own gets them again */
        if (n !== me) store.set('initials', n);
        return sign(id, n, k);
      },
      name: store.get('initials', '') || me,
      fx: (n, r, v) => this.spk.play(n, r, v),
      voice: (i, f, v) => this.spk.voice(i, f, v),
      ev: (n, k = 0) => o.on?.(n, k, this),
      pay: o.short || cart.shut ? undefined : () => this.pay(),
      known: known.has(id),
      calm: settings.shake < 0.1,
    };
    this.works = make ? make(house) : new Board(cart, house, !!o.short, TEST ? 1 : Date.now() % 9973);
    const root = document.createElement('div');
    root.style.cssText =
      'position:absolute;inset:0;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overflow:hidden';
    this.rig.style.cssText =
      'position:absolute;inset:0;transform-origin:50% 40%;transform:scale(.92);transition:transform .5s cubic-bezier(.2,.75,.25,1)';
    for (const c of [this.fc, this.tc])
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;max-height:none;filter:none;pointer-events:none';
    this.tg = this.tc.getContext('2d')!;
    this.rig.append(this.fc, this.tc);
    const b = this.way;
    b.textContent = 'Step back';
    b.style.cssText =
      'position:absolute;pointer-events:auto;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(255,255,255,.25);background:rgba(8,10,16,.72);color:#f3e9d2;font:600 15px Overpass,sans-serif;cursor:pointer';
    b.onclick = (e) => {
      e.stopPropagation();
      this.go();
    };
    b.onpointerdown = (e) => e.stopPropagation();
    root.append(this.css, this.rig, b);
    this.hands(root);
    (this as any).cv = root;
    const touch = E.input.dev === 'touch';
    if (!touch) {
      const two = !!cart.button2,
        pd = E.input.dev === 'pad';
      this.help = two
        ? [
            [pd ? 'use' : 'A', cart.button],
            [pd ? 'act' : 'D', cart.button2!],
          ]
        : [
            ['W A S D', cart.stick],
            ['use', cart.button],
          ];
      this.help.push(['crouch', 'Step back']);
    }
  }
  start() {
    if (!this.cart.shut) this.wait = 0.55;
    this.o.on?.('page:' + this.works.page, 0, this);
  }
  stop() {
    this.tune?.stop(0.4);
    this.tune = null;
    this.spk.stop();
    this.tube?.stop();
    if (this.frozen) E.draw = true;
    this.frozen = false;
    super.stop();
  }
  auto() {
    if (this.o.skill === undefined) this.bot = 1;
  }
  /** take another quarter from the ledge */
  pay() {
    if (this.drop >= 0 || this.wait > 0) return;
    if (this.left < 1) this.left = 6;
    this.left--;
    this.drop = 0;
  }
  /** one step away from the machine. Any button brings you back */
  go() {
    if (!this.bye) this.bye = 0.001;
  }
  // ---- hands
  private hands(el: HTMLElement) {
    const at = (e: PointerEvent) => [e.clientX, e.clientY] as const,
      up = (e: PointerEvent) => {
        this.fingers.delete(e.pointerId);
        if (e.pointerType === 'mouse') this.mouse.a = this.mouse.b = false;
      };
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      A.unlock();
      const [x, y] = at(e);
      if (e.pointerType === 'mouse') {
        if (e.button === 2) this.mouse.b = this.latch.b = true;
        else this.mouse.a = this.latch.a = true;
        return;
      }
      E.input.dev = 'touch';
      const w = innerWidth,
        W = this.works,
        busy = [...this.fingers.values()].some((f) => f.k === 'stick');
      let k: 'stick' | 'a' | 'b' = 'a';
      if (W.page === 'play' && this.cart.button2) k = x < w / 2 ? 'a' : 'b';
      else if ((W.page === 'play' || W.page === 'sign') && x < w * 0.5 && !busy) k = 'stick';
      this.fingers.set(e.pointerId, { k, x0: x, y0: y, x, y });
      if (k !== 'stick') this.latch[k] = true;
    };
    el.onpointermove = (e) => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      [f.x, f.y] = at(e);
      /* the middle of the stick follows a thumb that has gone too far, so that turning back is quick */
      const R = 38,
        dx = f.x - f.x0,
        dy = f.y - f.y0,
        l = Math.hypot(dx, dy);
      if (l > R) ((f.x0 = f.x - (dx / l) * R), (f.y0 = f.y - (dy / l) * R));
    };
    el.onpointerup = el.onpointercancel = up;
  }
  private read(): Pad {
    const i = E.input,
      p = pad(),
      D = i.down,
      H = i.hit;
    p.x = i.mx;
    p.y = -i.my;
    if (D.has('left')) p.x = -1;
    if (D.has('right')) p.x = 1;
    if (D.has('up')) p.y = -1;
    if (D.has('down')) p.y = 1;
    p.a = D.has('use') || D.has('skip') || this.mouse.a;
    p.b = D.has('run') || D.has('act') || this.mouse.b;
    if (H.has('use') || H.has('skip')) this.latch.a = true;
    if (H.has('run') || H.has('act')) this.latch.b = true;
    for (const f of this.fingers.values())
      if (f.k === 'stick') {
        const q = (v: number) => (Math.abs(v) < 0.24 ? 0 : clamp(v * 1.25, -1, 1));
        p.x = q((f.x - f.x0) / 38);
        p.y = q((f.y - f.y0) / 38);
      } else p[f.k] = true;
    return p;
  }
  // ---- sixty times a second
  step(dt: number) {
    const now = performance.now(),
      ms = this.last ? now - this.last : 0,
      W = this.works,
      I = E.input;
    this.last = now;
    if (this.bot && !this.ended) return this.cart.shut ? this.win(0, 0) : this.quick();
    if (this.ended) return this.paint(dt, ms);
    /* out? */
    if (I.hit.has('crouch')) {
      I.hit.delete('crouch');
      this.go();
    }
    const p = this.o.skill === undefined ? this.read() : W.think(this.o.skill);
    if (this.bye) {
      if (this.latch.a || this.latch.b) this.bye = 0;
      else if ((this.bye += dt * (W.page === 'play' ? 1 : 3)) > 0.9) {
        W.hurry();
        this.rig.style.transform = 'scale(.92)';
        return this.win(W.top, 0.12);
      }
    }
    /* the quarter */
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.pay();
    if (this.drop >= 0) {
      const was = this.drop;
      this.drop += dt;
      if (was < 0.3 && this.drop >= 0.3) W.coin();
      if (this.drop >= 0.95) {
        this.drop = -1;
        W.begin();
      }
    }
    /* a screen that is nearly at sixty is at sixty */
    this.acc += Math.abs(dt - FRAME) < 0.0022 ? FRAME : Math.min(dt, 0.07);
    for (let n = 0; this.acc >= FRAME - 1e-6 && n < 5; n++) {
      this.acc -= FRAME;
      p.a ||= this.latch.a;
      p.b ||= this.latch.b;
      this.latch.a = this.latch.b = false;
      const from = W.page;
      W.tick(p);
      this.p = p;
      if (W.page !== from) this.turned(from);
    }
    if (W.done) this.win(W.top, 0.2);
    this.sing(dt);
    this.paint(dt, ms);
  }
  /** a page has been turned */
  private turned(from: string) {
    const W = this.works;
    if (from === 'read') known.add(this.cart.id);
    if (W.page === 'over') {
      this.spk.hush();
      this.tune?.lose?.();
      this.tune = null;
    }
    this.o.on?.('page:' + W.page, 0, this);
  }
  /** the tune, if there is one yet */
  private sing(dt: number) {
    const W = this.works,
      want = W.page === 'play' || W.page === 'sign' ? W.music : 0;
    if (!this.tune && want > 0.05 && this.cart.id in SONGS) {
      this.tune = A.song(this.cart.id, { v: 0, small: true });
      this.tv = 0;
    }
    if (!this.tune) return;
    /* the tune is under everything you have to hear. A machine whose own voice is a tune (the saw) has none */
    this.tv = damp(this.tv, want * 0.26, 3, dt);
    if (Math.abs(this.tv - this.sv) > 0.01) this.tune.vol?.((this.sv = this.tv), 0.1);
    if (Math.abs(W.pace - this.sp) > 0.02) this.tune.speed?.((this.sp = W.pace));
  }
  private tv = 0;
  private sv = -1;
  private sp = 1;
  /** the test player: one game with everything that belongs to it, as fast as it goes */
  private quick() {
    const W = this.works;
    if (!this.n) W.coin();
    for (let i = 0; i < 900 && this.n < 5400; i++, this.n++) {
      if (W.done || (W.page === 'after' && this.n > 60)) this.n = 5400;
      else W.tick(W.think(0.3));
    }
    if (this.n < 5400) return;
    W.hurry();
    this.win(W.top, 0);
  }
  private n = 0;
  // ---- to be looked at
  /** everything is painted in `step`: the frame of this class would stop when the room behind stands still */
  draw() {}
  private paint(dt: number, ms: number) {
    if (!E.draw && !this.frozen) return;
    const w = innerWidth,
      h = innerHeight,
      touch = E.input.dev === 'touch';
    if (!TEST) {
      /* a picture of the room is enough, if a moving one costs too much */
      this.slow = ms > 21 ? this.slow + 1 : Math.max(0, this.slow - 1.5);
      if (!this.frozen && this.slow > 24 && this.t > 0.8) {
        this.frozen = true;
        this.slow = 0;
        this.thaw = 0;
      }
      if (this.frozen) E.draw = --this.thaw > 0;
    }
    if (!this.tube) {
      this.tube = new Tube(this.cart.W, this.cart.H);
      this.rig.insertBefore(this.tube.el, this.tc);
    }
    if (w !== this.vw || h !== this.vh || touch !== this.vt) {
      const first = !this.vw;
      this.vw = w;
      this.vh = h;
      this.vt = touch;
      this.lay();
      if (first) requestAnimationFrame(() => (this.rig.style.transform = this.ended ? 'scale(.92)' : 'none'));
      else if (this.frozen) this.thaw = 3;
    }
    const W = this.works,
      s = W.draw(),
      T = this.tube;
    T.show((o) => s.paint(o, W.pal), dt, this.frozen || TEST ? ms : 0);
    if (T.el.parentNode !== this.rig) this.rig.insertBefore(T.el, this.tc);
    this.move(dt);
    const k = clamp(this.bye / 0.9);
    this.rig.style.opacity = String(1 - k * 0.45);
    if (this.bye) this.rig.style.transform = `scale(${(1 - 0.06 * k).toFixed(4)})`;
    else if (this.wasBye) this.rig.style.transform = 'none';
    this.wasBye = this.bye > 0;
  }
  private wasBye = false;
  private lay() {
    const d = (this.d = Math.min(2, Math.max(1, devicePixelRatio || 1))),
      w = this.vw,
      h = this.vh,
      L = (this.L = layout(w, h, this.cart, this.vt)),
      T = L.tube,
      b = this.way.style;
    for (const c of [this.fc, this.tc]) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
    }
    paintFront(this.fc.getContext('2d')!, L, this.cart, d, this.cart.dead);
    this.tube!.place(T.x, T.y, T.w, T.h, Math.min(d, 1500 / T.h));
    this.tg.setTransform(d, 0, 0, d, 0, 0);
    this.dirty = [];
    /* what somebody says hides nothing that has to be seen: over the sign, or beside the tube on a phone that lies on its side. Where there is no room for that, over score and sky */
    const col = Math.round(T.x - 30),
      beside = `top:64px;left:calc(12px + env(safe-area-inset-left));width:calc(${col}px - env(safe-area-inset-left));transform:none;text-align:left`;
    this.css.textContent =
      L.kind === 'flat'
        ? `.mining .sub.sub{${col > 140 ? beside : `top:4px;width:${Math.round(T.w)}px`};font-size:calc(15px*var(--sub));line-height:calc(1.264em + 7px)}.mining .sub.sub span{padding:3px 8px}`
        : '.mining .sub.sub{top:4px}';
    /* the way out: where a thumb finds it and nothing is hidden */
    b.display = this.vt || !E.input.wantLock ? '' : 'none';
    b.left = L.kind === 'flat' || !this.vt ? 'calc(12px + env(safe-area-inset-left))' : '50%';
    b.top = L.kind === 'flat' || !this.vt ? '12px' : 'auto';
    b.bottom = L.kind === 'flat' || !this.vt ? 'auto' : 'calc(14px + env(safe-area-inset-bottom))';
    b.transform = L.kind === 'flat' || !this.vt ? '' : 'translateX(-50%)';
  }
  private spot(x: number, y: number, w: number, h: number) {
    this.dirty.push({ x, y, w, h });
  }
  /** only what moves */
  private move(dt: number) {
    const g = this.tg,
      L = this.L,
      p = this.p,
      id = this.cart.id,
      t = this.t;
    for (const b of this.dirty) g.clearRect(b.x, b.y, b.w, b.h);
    this.dirty.length = 0;
    this.sx = damp(this.sx, clamp(p.x, -1, 1), 30, dt);
    this.sy = damp(this.sy, clamp(p.y, -1, 1), 30, dt);
    this.ka = damp(this.ka, +p.a, 45, dt);
    this.kb = damp(this.kb, +p.b, 45, dt);
    const S = L.stick;
    /* quarters with nail polish on them belong to the house */
    const q = L.ledge,
      n = this.left;
    this.spot(q.x - q.r * 16, q.y - q.r * 3, q.r * 34, q.r * 6);
    for (let i = 0; i < n; i++) quarter(g, q.x + (i - 3) * q.r * 2.25, q.y, q.r, 0, !this.o.short);
    if (this.cart.shut === 'quarter') {
      promised(g, L);
      this.spot(L.tube.x, L.tube.y + L.tube.h - L.h * 0.06, L.tube.w * 0.25, L.h * 0.08);
    }
    if (this.drop >= 0 && this.drop < 0.34) {
      const k = this.drop / 0.32,
        x = lerp(q.x + (n - 3) * q.r * 2.25, L.w * 0.5 + (q.x - L.w * 0.5) * 0.7, k),
        y = lerp(q.y, L.h + q.r * 4, k * k) - Math.sin(Math.min(1, k * 1.4) * Math.PI) * q.r * 5,
        r = q.r * lerp(1, 2.4, k);
      quarter(g, x, y, r, this.drop * 22, !this.o.short);
      this.spot(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
    }
    if (this.cart.shut !== 'stick') paintStick(g, S, id, this.sx, this.sy);
    this.spot(S.x - S.r * 3.2, S.y - S.r * 3.2, S.r * 7, S.r * 6.4);
    L.buttons.forEach((b, i) => {
      paintButton(g, b, id, i ? this.kb : this.ka, i > 0);
      this.spot(b.x - b.r * 1.6, b.y - b.r * 1.6, b.r * 3.2, b.r * 3.2);
    });
    /* a thumb, where it is */
    for (const f of this.fingers.values()) {
      if (f.k !== 'stick') continue;
      g.strokeStyle = 'rgba(255,255,255,.22)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(f.x0, f.y0, 38, 0, 7);
      g.stroke();
      this.spot(f.x0 - 42, f.y0 - 42, 84, 84);
    }
    /* a sign that is lit has moths, indoors as well: the door is open all day */
    if (L.sign.w && !this.cart.dead) {
      const s = L.sign;
      for (let i = 0; i < 3; i++) {
        const a = t * (0.5 + i * 0.13) + i * 2.4 + Math.sin(t * 1.7 + i) * 0.7,
          x = s.x + s.w * (0.5 + 0.44 * Math.sin(a * 0.7 + i * 1.9)),
          y = s.y + s.h * (0.62 + 0.5 * Math.sin(a * 1.9 + i)),
          r = s.h * (0.075 + 0.02 * i),
          f = 0.35 + 0.65 * Math.abs(Math.sin(t * 24 + i * 2));
        g.save();
        g.translate(x, y);
        g.scale(f, 1);
        moth(g, 0, 0, r, Math.sin(a) * 1.2, y > s.y + s.h ? 'rgba(222,198,150,.85)' : 'rgba(58,38,24,.82)', y > s.y + s.h ? '#6a4c30' : '#1c110a');
        g.restore();
        this.spot(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
      }
    }
    if (this.lean >= 0) {
      const T = L.tube,
        r = Math.min(T.h * 0.075, T.w * 0.11),
        x = T.x + T.w + r * lerp(2.6, 1.1, this.lean),
        y = T.y + T.h * 0.9;
      elbow(g, x, y, r, this.lean, t, this.point);
      this.spot(x - r * 9, y - r * 9, r * 20, Math.max(r * 15, L.h - y + r * 9));
    }
  }
}

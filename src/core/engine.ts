import * as THREE from 'three';
import { Input } from './input';
import { Post } from './post';
import { World, LightPool, applyEnv } from './world';
import { initTextures } from '../gfx/textures';
import { U } from '../gfx/materials';
import { Sky } from '../gfx/sky';
import { focus } from '../gfx/lens';
import { Player } from './player';
import { ONCE, Warmer } from './warm';
import { A } from './audio';
import { clamp, damp, isTouch, lerp, ease as E_, nextFrame } from './util';
export const store = {
  /** false while this browser keeps nothing for us: a private window, a frame without storage, or no room at all */
  ok: true,
  /** makes room when there is none left; true if something could be thrown away (src/play/tapes.ts: old quiet pictures go, never the place) */
  room: null as (() => boolean) | null,
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem('porchlight.' + k);
      return v ? { ...(d as any), ...JSON.parse(v) } : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: any): boolean {
    const s = JSON.stringify(v);
    for (;;)
      try {
        localStorage.setItem('porchlight.' + k, s);
        return (store.ok = true);
      } catch (e: any) {
        /* private mode: progress lasts for this visit */
        if (!/quota/i.test(e?.name + e?.message) || !store.room?.()) return (store.ok = false);
      }
  },
};
export const settings = store.get('settings', {
  quality: 'auto',
  sens: 1,
  invY: false,
  music: 0.8,
  sfx: 1,
  voice: 0.7,
  story: false,
  shake: 1,
  flash: true,
  subs: 1,
  unlock: false,
  grain: true,
  /** 0.7 (darker) to 1.5 (brighter) */
  bright: 1,
  /** the picture as an old video tape would show it */
  tape: false,
  /** the keys the player has changed (see `KEYS` and `bind` in input.ts) */
  keys: {} as Record<string, string[]>,
  /** running: 'both' (hold it, or tap it to keep running), 'hold', 'tap' */
  run: 'both' as 'both' | 'hold' | 'tap',
  /** prompts that want a key held down take one press instead */
  press: false,
  /** small knocks in the hand, on phones and pads */
  buzz: true,
  /** what stands behind words on the glass: a dark plate you can see through, a solid one, or nothing */
  plate: 'soft' as 'soft' | 'solid' | 'none',
  /** how long spoken words stay, times the usual */
  stay: 1,
  /** words for the sounds that matter: [a bell, behind you] */
  captions: false,
  /** how much the camera breathes, 0 to 1 */
  sway: 1,
  /** danger is shown by a pattern as well as by colour */
  pattern: false,
  /** width of view while you play, 45 to 75 degrees */
  fov: 52,
});
export const saveSettings = () => store.set('settings', settings);
type Shot = {
  from: THREE.Vector3;
  to: THREE.Vector3;
  a: THREE.Vector3;
  b: THREE.Vector3;
  f0: number;
  f1: number;
  dur: number;
  t: number;
  ease: (t: number) => number;
  hand: number;
  dof: number;
  range: number;
  roll: number;
  track?: () => THREE.Vector3;
  ride?: () => THREE.Vector3;
  done: () => void;
};
class Engine {
  r!: THREE.WebGLRenderer;
  post!: Post;
  sky!: Sky;
  cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.06, 600);
  input!: Input;
  pool!: LightPool;
  world: World | null = null;
  player!: Player;
  t = 0;
  dt = 0;
  paused = false;
  scale = 1;
  ff = 1;
  /** the picture as if recorded off a television, 0 to 1: for "previously" and "next time". The player can also have it all the time */
  tape = 0;
  draw = true;
  frame = 0;
  shot: Shot | null = null;
  cine = false;
  shake = 0;
  hooks: ((dt: number) => void)[] = [];
  late: ((dt: number) => void)[] = [];
  /** wanted: a look at the next picture, straight after it has been drawn */
  shots: ((from: HTMLCanvasElement) => void)[] = [];
  /** something went wrong three frames in a row and has been taken out, or ('picture') the graphics are gone (src/main.ts) */
  broken: ((e: any, what: 'hook' | 'world' | 'picture') => void) | null = null;
  private bad = new Map<any, number>();
  private told = new Set<any>();
  q = { px: 1.5, ao: true, msaa: 4, pts: 6, sh: 2048, dens: 1 };
  dyn = 1;
  private ft: number[] = [];
  aim = new THREE.Vector3();
  fovBase = 52;
  private fa = 0;
  /** degrees on top of the player's view, for a scene. What the player has chosen in the settings is already in it */
  get fovAdd() {
    return this.fa + settings.fov - 52;
  }
  set fovAdd(v: number) {
    this.fa = v;
  }
  uiEl!: HTMLElement;
  focusOverride: number | null = null;
  ready = false;
  test = false;
  dofK = 0;
  /** gets a level ready behind the black (warm.ts) */
  warmer!: Warmer;
  /** bodies that will be wanted later in this level (`soon` in the director). They are in it, and nobody sees them */
  spare = new THREE.Group();
  /** nothing is drawn, and no time passes, until everything in the level is on the graphics chip */
  private cold = false;
  /** the black is closed (`ui.fade` says so): whatever is made now can be made ready without anybody waiting for it */
  shut = false;
  /** the black wants to open, and does when the picture is ready */
  private opening: (() => void) | null = null;
  private calm = { n: 0, last: 0, long: 0, from: 0 };
  private zoneE = 1;
  onFrame: (() => void) | null = null;
  init(el: HTMLElement) {
    const qs = new URLSearchParams(location.search),
      ql = qs.get('q') || settings.quality;
    this.test = qs.has('test');
    const touch = isTouch();
    const lvl = ql === 'auto' ? (touch ? 'low' : 'high') : ql;
    this.q =
      (
        {
          low: { px: 1, ao: false, msaa: 0, pts: 4, sh: 1024, dens: 0.45 },
          medium: { px: 1.15, ao: true, msaa: 0, pts: 5, sh: 2048, dens: 0.75 },
          high: { px: 1.6, ao: true, msaa: 4, pts: 6, sh: 2048, dens: 1 },
          ultra: { px: 2, ao: true, msaa: 4, pts: 8, sh: 4096, dens: 1.25 },
        } as any
      )[lvl] || this.q;
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
    this.r.toneMapping = THREE.NoToneMapping;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.info.autoReset = false;
    this.r.setPixelRatio(1);
    el.append(this.r.domElement);
    this.r.domElement.className = 'gl';
    this.r.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.draw = false;
      this.broken?.(new Error('the graphics context was lost'), 'picture');
    });
    initTextures(this.r, lvl === 'low' ? 512 : 1024);
    this.post = new Post(this.r);
    this.post.useAO = this.q.ao;
    this.post.msaa = this.q.msaa;
    this.post.rays = lvl !== 'low';
    this.sky = new Sky(this.r);
    this.input = new Input(el);
    this.input.sens = settings.sens;
    this.input.invY = settings.invY;
    this.pool = new LightPool(this.q.pts, this.q.sh);
    this.pool.g.traverse((o: any) => o.isLight && o.layers.enable(ONCE));
    this.warmer = new Warmer(this.r, this.post, this.pool.sun, [this.pool.torch, this.pool.key]);
    this.spare.visible = false;
    this.player = new Player();
    addEventListener('resize', () => this.size());
    this.size();
    this.ready = true;
  }
  size() {
    const w = innerWidth || 1280,
      h = innerHeight || 720;
    const p = Math.min(devicePixelRatio || 1, this.q.px) * this.dyn;
    this.r.setSize(Math.max(2, (w * p) | 0), Math.max(2, (h * p) | 0), false);
    this.r.domElement.style.width = w + 'px';
    this.r.domElement.style.height = h + 'px';
    this.post.size(w * p, h * p);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  setWorld(w: World | null) {
    const o = this.world;
    if (o && o !== w) {
      this.pool.g.removeFromParent();
      this.sky.mesh.removeFromParent();
      this.spare.removeFromParent();
      this.spare.clear();
      for (const a of [...o.actors]) a.root?.removeFromParent();
      o.dispose();
    }
    this.world = w;
    this.warmer.reset();
    if (!w) return;
    w.scene.add(this.spare);
    applyEnv(w);
    w.here = null;
    this.zoneE = 1;
    const e = w.env;
    if (e.sky) {
      w.scene.environment = this.sky.set(e.sky);
      w.scene.add(this.sky.mesh);
    } else w.scene.environment = this.sky.set({ top: e.hemi.s, mid: e.hemi.s, low: e.hemi.g });
    w.scene.environmentIntensity = e.env ?? 0.5;
    if (e.bg !== undefined) w.scene.background = new THREE.Color(e.bg);
    /* a lamp that is not in the pool costs a second or two: every shader in the level counts its lamps */
    w.scene.traverse((o: any) => {
      if (o.isLight) console.error(`${w.name || 'level'}: a ${o.type} of its own. Use w.light(...), or w.beams for headlights`);
    });
    this.pool.apply(w);
    this.grade(e.post || {});
    if (this.shut) this.prepare();
  }
  /** a level's numbers for the lens and the film */
  grade(p: any) {
    this.post.grade(p, settings.grain);
  }
  /** cinematic camera move; resolves when finished */
  move(o: {
    from: number[] | THREE.Vector3;
    to?: number[] | THREE.Vector3;
    look: number[] | THREE.Vector3;
    lookTo?: number[] | THREE.Vector3;
    fov?: number;
    fovTo?: number;
    dur?: number;
    ease?: keyof typeof E_;
    hand?: number;
    dof?: number;
    range?: number;
    roll?: number;
    track?: () => THREE.Vector3;
    ride?: () => THREE.Vector3;
  }): Promise<void> {
    const v = (x: any) => (Array.isArray(x) ? new THREE.Vector3(x[0], x[1], x[2]) : x.clone());
    this.shot?.done();
    return new Promise((res) => {
      this.shot = {
        from: v(o.from),
        to: v(o.to || o.from),
        a: v(o.look),
        b: v(o.lookTo || o.look),
        f0: o.fov ?? 38,
        f1: o.fovTo ?? o.fov ?? 38,
        dur: o.dur ?? 4,
        t: 0,
        ease: E_[o.ease || 'io'],
        hand: o.hand ?? 0.5,
        dof: o.dof ?? 0.7,
        range: o.range ?? 4,
        roll: o.roll ?? 0,
        track: o.track,
        ride: o.ride,
        done: res,
      };
    });
  }
  private last: Shot | null = null;
  private camera(dt: number) {
    const c = this.cam,
      s = this.shot,
      /* a cut, not a camera that goes on from where it was: the lens is set before the picture is seen */
      cut = s && s !== this.last && s.from.distanceToSquared(c.position) > 0.04 ? 1e4 : 1;
    this.last = s;
    if (s && this.cine) {
      /* a paused shot stands still, or you would come back into the middle of it */
      if (!this.paused) s.t += dt;
      const k = s.ease(clamp(s.t / s.dur));
      c.position.lerpVectors(s.from, s.to, k);
      if (s.ride) c.position.add(s.ride());
      this.aim.lerpVectors(s.a, s.b, k);
      if (s.track) this.aim.add(s.track());
      const h = s.hand * settings.sway,
        t = this.t;
      c.position.x += h * 0.012 * Math.sin(t * 0.9) + h * 0.005 * Math.sin(t * 2.3);
      c.position.y += h * 0.01 * Math.sin(t * 1.1 + 1);
      c.up.set(Math.sin(s.roll), Math.cos(s.roll), 0);
      c.lookAt(this.aim);
      c.up.set(0, 1, 0);
      c.rotateZ(h * 0.0025 * Math.sin(t * 0.7));
      const f = lerp(s.f0, s.f1, k);
      const asp = c.aspect < 1 ? clamp(1.25 / c.aspect, 1, 1.9) : 1;
      c.fov = f * asp;
      this.post.p.dof = damp(this.post.p.dof, s.dof, 8 * cut, dt);
      this.post.p.focus = damp(this.post.p.focus, focus(this.world, c, c.position.distanceTo(this.aim), s.range), 9 * cut, dt);
      this.post.p.range = s.range;
      if (s.t >= s.dur) {
        const d = s.done;
        s.done = () => {};
        d();
      }
    } else {
      this.player.camera(dt, c);
      this.post.p.dof = damp(this.post.p.dof, 0, 6, dt);
    }
    const sh = this.shake * settings.shake;
    if (sh > 0.001) {
      const t = this.t * 31;
      c.rotateX(sh * 0.02 * Math.sin(t));
      c.rotateY(sh * 0.02 * Math.sin(t * 1.3 + 2));
      c.rotateZ(sh * 0.015 * Math.sin(t * 0.8 + 4));
      this.shake = damp(this.shake, 0, 2.6, dt);
    }
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  /** which part of the level you are standing in: its air, its sound, how close the camera sits */
  private zone(w: World, dt: number) {
    if (w.zones.length && this.player.mode !== 'none') {
      const z = w.zoneAt(this.player.pos);
      if (z !== w.here) {
        w.here = z;
        w.onZone?.(z);
        A.amb(z?.amb || w.env.amb || 'night');
      }
    }
    this.zoneE = damp(this.zoneE, w.here?.exposure ?? 1, 2.5, dt);
    this.post.zone = this.zoneE;
  }
  /** insides of things are only drawn while the camera is near them */
  private rooms(w: World) {
    for (const r of w.rooms) {
      const d = Math.hypot(this.cam.position.x - r.p.x, this.cam.position.z - r.p.z);
      if (r.on ? d > r.r + 2 : d < r.r) {
        r.on = !r.on;
        r.g.visible = r.on;
        if (r.alt) r.alt.visible = !r.on;
      }
    }
  }
  /** an error in one place must not stop the rest. Three in a row: false, and somebody is told */
  private guard(key: any, f: () => void, what: 'hook' | 'world') {
    try {
      f();
      if (this.bad.size) this.bad.delete(key);
      return true;
    } catch (e) {
      const n = (this.bad.get(key) || 0) + 1;
      this.bad.set(key, n);
      if (!this.told.has(key)) console.error(e);
      this.told.add(key);
      if (n < 3) return true;
      this.bad.delete(key);
      this.broken?.(e, what);
      return false;
    }
  }
  /** a level has just been built: hold everything until it is on the chip. Without this its first pictures would take a second each */
  prepare() {
    this.cold = this.draw;
  }
  /**
   * May the black open? Otherwise `f` is called when it may: when all that is new has been made ready and three pictures in a row took no longer than usual.
   * Until then the game stands still, so nobody misses the beginning of a scene. null: the black stays after all
   */
  open(f: (() => void) | null): boolean {
    this.opening = null;
    if (!f || !this.draw || !this.world || (!this.cold && !this.warmer.due(this.world))) return true;
    this.opening = f;
    this.calm.from = 0;
    return false;
  }
  /** behind the black: true when the game may go on */
  private still(w: World): boolean {
    const c = this.calm,
      t = performance.now(),
      long = t - c.last;
    c.last = t;
    if (!this.warmer.work(w, this.cam)) {
      c.from = 0;
      return false;
    }
    this.cold = false;
    if (!this.opening) return true;
    /* the picture that will be seen first: where the camera will be, and with the lamps already on */
    this.guard('camera', () => this.camera(0.001), 'world');
    if (!c.from) {
      c.from = t;
      c.n = 0;
      for (let i = 0; i < 20; i++) this.pool.update(w, this.cam.position, this.eyes(), 0.05, this.t);
    }
    this.picture(w, 0.001);
    c.n = long < 40 || Math.abs(long - c.long) < c.long * 0.3 ? c.n + 1 : 0;
    c.long = long;
    if (c.n < 3 && t - c.from < 2000) return false;
    const f = this.opening;
    this.opening = null;
    f();
    return true;
  }
  /** where whoever plays, or the camera of a scene, is looking */
  private eyes() {
    return this.shot && this.cine ? this.aim : this.player.focus();
  }
  step(dt: number) {
    this.dt = dt;
    this.t += dt;
    U.uTime.value = this.t;
    this.input.poll(dt);
    const w = this.world;
    for (const h of [...this.hooks]) if (!this.guard(h, () => h(dt), 'hook')) this.hooks = this.hooks.filter((x) => x !== h);
    if (w && !this.paused)
      this.guard(
        'world',
        () => {
          this.player.update(dt);
          for (const a of [...w.actors]) if (a !== this.player.a) a.update(dt);
          for (const u of w.ups) u(dt, this.t);
          this.zone(w, dt);
        },
        'world',
      );
    this.guard('camera', () => this.camera(dt), 'world');
    for (const h of [...this.late]) if (!this.guard(h, () => h(dt), 'hook')) this.late = this.late.filter((x) => x !== h);
    this.input.end();
  }
  private picture(w: World, dt: number) {
    this.pool.update(w, this.cam.position, this.eyes(), dt, this.t);
    this.sky.mesh.position.copy(this.cam.position);
    this.rooms(w);
    this.r.info.reset();
    this.post.tape = settings.tape ? 1 : this.tape;
    this.post.weave = Math.min(1, settings.shake);
    this.post.render(w.scene, this.cam, this.t);
  }
  tick(dt: number) {
    const now = this.world;
    /* nobody is looking (tests): nothing to wait for */
    if (!this.draw && (this.cold || this.opening)) {
      const f = this.opening;
      this.cold = false;
      this.opening = null;
      f?.();
    }
    if (!now || (!this.cold && !this.opening) || this.still(now)) {
      for (let i = 0; i < this.ff; i++) this.step(this.ff > 1 ? 1 / 30 : dt);
      const w = this.world;
      /* a scene may have opened its next level in this very moment */
      if (w && this.draw && !this.cold) {
        this.picture(w, dt * this.ff);
        for (const f of this.shots.splice(0)) f(this.r.domElement);
      }
    }
    this.frame++;
    this.onFrame?.();
  }
  run() {
    let last = performance.now();
    const loop = (now: number) => {
      requestAnimationFrame(loop);
      const raw = (now - last) / 1000;
      last = now;
      if (document.hidden) return;
      this.tick(clamp(raw, 0.001, 0.05) * this.scale);
      if (!this.test && settings.quality === 'auto') {
        this.ft.push(raw);
        if (this.ft.length >= 50) {
          const m = this.ft.sort((a, b) => a - b)[25];
          this.ft = [];
          const o = this.dyn;
          if (m > 1 / 38) this.dyn = Math.max(0.55, this.dyn - 0.12);
          else if (m < 1 / 56) this.dyn = Math.min(1, this.dyn + 0.06);
          if (this.dyn <= 0.56 && m > 1 / 30 && this.post.useAO) this.post.useAO = false;
          if (Math.abs(o - this.dyn) > 0.01) this.size();
        }
      }
    };
    requestAnimationFrame(loop);
  }
}
export const E = new Engine();

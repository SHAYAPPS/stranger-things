// A stage for looking at people: index.html?view=cast. Not part of the game.
//   who=june,posy,f12     anybody: the cast, every neighbour in src/play/folk/, or f<number> for a stranger
//   do=sweep,read         a long job for each of them       g=wave,point   a gesture       hold=torch,mug   something in the right hand
//   pose=mode:sit;seat:.5 anything Anim has                 say=words      they talk       speed=1.4        walking on the spot
//   film=8&dt=.12         the first one eight times, a moment apart                        t=2              how long they have been at it
//   ry=.4 gap=.7 cx= cy= cd= px= fov=                       where they turn, where the camera stands and looks
//   lod=2                 the lighter bodies (1-4)          night=1, fog=1 lantern light, a grey shape in fog
//   beast=1               the Lamplighter and Moose
// One page can take many pictures: window.__stand("who=...&cy=...") starts again with other people.
import * as THREE from 'three';
import { initTextures } from './gfx/textures';
import { mat, U } from './gfx/materials';
import { Sky } from './gfx/sky';
import { Post } from './core/post';
import { Builder } from './gfx/builder';
import { World } from './core/world';
import { A } from './core/audio';
import { CAST, folk, LOCALS } from './actors/cast';
import { Actor, Bike } from './actors/actor';
import { Dog, Lamplighter } from './actors/creatures';
import { Street } from './actors/street';
import './play/folk';
import.meta.glob('./play/folk/*.ts', { eager: true });
export async function view(q0: URLSearchParams) {
  const r = new THREE.WebGLRenderer({ antialias: false });
  r.setPixelRatio(1);
  const W = innerWidth,
    H = innerHeight;
  r.setSize(W, H);
  document.getElementById('app')!.append(r.domElement);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NoToneMapping;
  r.info.autoReset = false;
  initTextures(r, 512);
  const sky = new Sky(r),
    post = new Post(r),
    day = sky.set({
      top: '#27406b',
      mid: '#b98f7a',
      low: '#f0b27a',
      sun: [0.4, 0.35, 0.6],
      sunCol: '#ffb070',
      cloud: 0.4,
      cloudCol: '#7a6a80',
      cloudLit: '#ffc890',
    });
  post.size(W, H);
  post.p.vig = 0.2;
  let w: World | null = null;
  const stand = (q: URLSearchParams) => {
    if (w) {
      for (const a of w.actors) a.root.removeFromParent();
      w.dispose();
    }
    w = new World();
    const s = w.scene,
      n3 = (k: string, d: number) => (q.has(k) ? +q.get(k)! : d),
      night = q.has('night'),
      fog = q.has('fog'),
      each = (k: string, i: number) => {
        const l = (q.get(k) || '').split(',');
        return l.length === 1 ? l[0] : l[i] || '';
      };
    w.env = { fog: { c: '#000', d: 0 }, hemi: { s: '#fff', g: '#fff', i: 0 } };
    s.environment = day;
    if (!fog) s.add(sky.mesh);
    else s.background = new THREE.Color('#8d9299');
    s.environmentIntensity = night ? 0.09 : fog ? 0.12 : 0.55;
    U.uFogA.value.set(fog ? 0.1 : 0.004, 0.1, 0, 1);
    U.uFogCol.value.set(fog ? '#8d9299' : night ? '#11151d' : '#b98f7a');
    const sun = new THREE.DirectionalLight(night ? '#ffb468' : '#ffd0a0', fog ? 0.2 : night ? 1.5 : 3);
    sun.position.set(3, 4.5, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -2 });
    sun.shadow.normalBias = 0.02;
    s.add(sun);
    const rim = new THREE.PointLight('#7fa0ff', fog ? 0 : 14);
    rim.position.set(-3, 2.6, -2.4);
    s.add(rim);
    const b = new Builder();
    b.use(mat('leaves'));
    b.box(0, -0.1, 0, 24, 0.1, 24);
    b.build(s);
    const film = n3('film', 0),
      names = q.has('beast') ? [] : (q.get('who') || 'june,toby,dez,wren,ada,vic,ray,vale').split(','),
      l = film ? Array.from({ length: film }, () => names[0]) : names,
      gap = n3('gap', 0.72);
    l.forEach((n, i) => {
      const L = /^f\d+$/.test(n) ? folk(+n.slice(1), n3('era', 86)) : CAST[n] || LOCALS[n];
      if (!L) throw new Error('nobody called ' + n);
      const a = new Actor(n, L),
        an = a.an as any,
        c = each('pose', i);
      a.add(w!).put((i - (l.length - 1) / 2) * gap, 0, 0, n3('ry', 0));
      for (const kv of c.split(';')) {
        const [k, v] = kv.split(':');
        if (k) an[k] = isNaN(+v) ? v : +v;
      }
      an.ph = 0.9;
      an.blinkT = 99;
      if (each('hold', i)) a.hold(each('hold', i), 'R', each('carry', i) || undefined);
      if (each('do', i)) a.busy(each('do', i));
      const sp = +each('speed', i) || 0,
        T = n3('t', 2) + (film ? i * n3('dt', 0.12) : 0),
        g = each('g', i),
        gt = n3('gt', 0.7);
      let t = 0,
        done = false;
      /* `say=...`: they say it, and the picture is taken in the middle of the line */
      const words = q.get('say') || (q.has('say') ? 'You left the light on. All of it, the whole *night*?' : '');
      if (words) {
        const d = Math.max(1.6, words.length * 0.06);
        a.an.talk = 1;
        A.say(1, words, d + T, { who: n });
      }
      for (; t < T - 1e-6; t += 1 / 30) {
        an.speed = sp;
        if (g && t >= T - gt - 1e-6 && !done) {
          a.do(g);
          done = true;
        }
        if (words) A.talk.frame(1 / 30);
        a.update(1 / 30, true);
      }
    });
    if (q.has('beast')) {
      const L1 = new Lamplighter(w).put(-2.6, 0, 0.4),
        L2 = new Lamplighter(w).put(-0.6, 0, 0.5);
      L2.set('hunt');
      L2.state = 'script';
      L2.openT = 1;
      L2.hotT = n3('hot', 0);
      L2.speed = 1.2;
      for (let i = 0; i < 90; i++) {
        L1.update(1 / 30);
        L2.update(1 / 30);
      }
      for (const L of [L2, L1]) {
        const pl = new THREE.PointLight('#ffae5a', 40, 15, 1.8);
        pl.position.copy(L.light.p);
        s.add(pl);
      }
      const d = new Dog().add(w).put(2.0, 0, 0.9, 0.7),
        d2 = new Dog().add(w).put(2.55, 0, 1.1, -0.4);
      d2.sitT = 1;
      for (let i = 0; i < 40; i++) {
        d.speed = 2;
        d.update(1 / 30);
        d2.update(1 / 30);
      }
      const bk = new Bike().put(1.1, 0, -0.2, 1.0);
      s.add(bk.g);
      const jn = new Actor('june').add(w);
      bk.mount(jn);
      for (let i = 0; i < 30; i++) {
        bk.sync(1 / 30);
        jn.an.update(1 / 30, jn.root);
      }
    }
    const cam = new THREE.PerspectiveCamera(n3('fov', 24), W / H, 0.05, 100),
      cy = n3('cy', 0.9),
      cd = n3('cd', 9.4),
      cx = n3('cx', 0);
    cam.position.set(cx + n3('px', 0), cy + n3('py', 0.1), cd);
    cam.lookAt(cx, cy, 0);
    cam.updateMatrixWorld(true);
    Street.of(w).force = q.has('lod') ? n3('lod', 0) : null;
    r.info.reset();
    post.render(s, cam, 1);
    (window as any).__redraw = () => post.render(s, cam, 1);
    (window as any).__view = { w, cam, street: Street.of(w) };
    return JSON.stringify({ tris: r.info.render.triangles, calls: r.info.render.calls, ...Street.of(w).count() });
  };
  (window as any).__stand = (s: string) => console.log('LAB', stand(new URLSearchParams(s)));
  (window as any).__ready = stand(q0);
  console.log('LAB', (window as any).__ready);
}

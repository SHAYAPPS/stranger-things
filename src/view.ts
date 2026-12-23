// Turntable for checking models. Not shipped in the game flow: index.html?view=cast
import * as THREE from 'three';
import { initTextures } from './gfx/textures';
import { mat, U } from './gfx/materials';
import { Sky } from './gfx/sky';
import { Post } from './core/post';
import { Builder } from './gfx/builder';
import { buildCharacter } from './actors/character';
import { CAST, folk } from './actors/cast';
import { Anim } from './actors/anim';
export async function view(q: URLSearchParams) {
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
  const s = new THREE.Scene(),
    sky = new Sky(r);
  s.environment = sky.set({
    top: '#27406b',
    mid: '#b98f7a',
    low: '#f0b27a',
    sun: [0.4, 0.35, 0.6],
    sunCol: '#ffb070',
    cloud: 0.4,
    cloudCol: '#7a6a80',
    cloudLit: '#ffc890',
  });
  s.add(sky.mesh);
  s.environmentIntensity = 0.55;
  U.uFogA.value.set(0.004, 0.1, 0, 1);
  U.uFogCol.value.set('#b98f7a');
  const sun = new THREE.DirectionalLight('#ffd0a0', 3);
  sun.position.set(3, 4.5, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -4;
  sc.right = 4;
  sc.top = 3;
  sc.bottom = -1;
  sun.shadow.normalBias = 0.02;
  s.add(sun);
  const rim = new THREE.PointLight('#7fa0ff', 14);
  rim.position.set(-3, 2.6, -2.4);
  s.add(rim);
  const b = new Builder();
  b.use(mat('leaves'));
  b.box(0, -0.1, 0, 14, 0.1, 14);
  b.build(s);
  const post = new Post(r);
  post.size(W, H);
  const names = q.has('beast') ? [] : (q.get('who') || 'june,toby,dez,wren,ada,vic,ray,vale').split(','),
    gap = +(q.get('gap') || 0.72);
  names.forEach((n, i) => {
    const c = buildCharacter(n.startsWith('f') && !isNaN(+n.slice(1)) ? folk(+n.slice(1), +(q.get('era') || 86)) : CAST[n]);
    c.root.position.x = (i - (names.length - 1) / 2) * gap;
    c.root.rotation.y = +(q.get('ry') || 0);
    s.add(c.root);
    const a = new Anim(c);
    const pz = (q.get('pose') || '').split(',')[i] || q.get('pose')?.split(',')[0] || '';
    for (const kv of pz.split(';')) {
      const [k, v] = kv.split(':');
      if (k) (a as any)[k] = isNaN(+v) ? v : +v;
    }
    a.ph = 0.9;
    a.blinkT = 9;
    for (let n2 = 0; n2 < 60; n2++) {
      if (a.gesture) a.gt = 0.7;
      a.update(1 / 30, c.root);
    }
  });
  if (q.has('beast')) {
    const { World } = await import('./core/world');
    const { Lamplighter, Dog } = await import('./actors/creatures');
    const { Bike, Actor } = await import('./actors/actor');
    const w = new World();
    w.scene = s;
    const L1 = new Lamplighter(w).put(-2.6, 0, 0.4);
    const L2 = new Lamplighter(w).put(-0.6, 0, 0.5);
    L2.set('hunt');
    L2.state = 'script';
    L2.openT = 1;
    L2.hotT = +(q.get('hot') || 0);
    L2.speed = 1.2;
    for (let i = 0; i < 90; i++) {
      L1.update(1 / 30);
      L2.update(1 / 30);
    }
    const pl = new THREE.PointLight('#ffae5a', 40, 15, 1.8);
    pl.position.copy(L2.light.p);
    s.add(pl);
    const pl2 = pl.clone();
    pl2.position.copy(L1.light.p);
    s.add(pl2);
    const d = new Dog();
    d.w = w;
    d.put(2.0, 0, 0.9, 0.7);
    s.add(d.root);
    const d2 = new Dog();
    d2.w = w;
    d2.put(2.55, 0, 1.1, -0.4);
    d2.sitT = 1;
    s.add(d2.root);
    for (let i = 0; i < 40; i++) {
      d.update(1 / 30);
      d.speed = 2;
      d2.update(1 / 30);
    }
    const bk = new Bike().put(1.1, 0, -0.2, 1.0);
    s.add(bk.g);
    const jn = new Actor('june');
    jn.w = w;
    s.add(jn.root);
    bk.mount(jn);
    for (let i = 0; i < 30; i++) {
      bk.sync(1 / 30);
      jn.an.update(1 / 30, jn.root);
    }
  }
  const cam = new THREE.PerspectiveCamera(+(q.get('fov') || 24), W / H, 0.05, 100);
  const cy = +(q.get('cy') || 0.9),
    cd = +(q.get('cd') || 9.4),
    cx = +(q.get('cx') || 0);
  cam.position.set(cx + +(q.get('px') || 0), cy + 0.1, cd);
  cam.lookAt(cx, cy, 0);
  post.p.vig = 0.2;
  r.info.reset();
  post.render(s, cam, 1);
  (window as any).__ready = JSON.stringify({ tris: r.info.render.triangles, calls: r.info.render.calls });
  (window as any).__redraw = () => post.render(s, cam, 1);
}

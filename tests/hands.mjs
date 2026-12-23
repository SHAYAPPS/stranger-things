// The controls, tried the way people use them: real keys, a mouse the browser keeps, a pad, two thumbs. Everything happens in the sandbox yard.
// node tests/hands.mjs [part]     parts: keys mouse pad thumbs
import { finish, open } from './lib.mjs';
const only = process.argv[2];
let bad = 0;
const say = (ok, what, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more === '' ? '' : `  (${more})`}`);
};
/** the yard, standing still between two steps. `st(sec)` lets that much time pass */
async function yard(o = {}, q = '') {
  const p = await open('q=low&try=yard' + q, { view: { viewport: { width: 640, height: 360 } }, log: 'hands', ...o });
  await p.waitForFunction(() => window.__yard, null, { timeout: 90000 });
  await p.evaluate(() => {
    const E = window.__g.E,
      P = E.player;
    E.draw = false;
    E.ff = 0;
    window.__st = async (sec) => {
      for (let i = 0; i < Math.round(sec * 60); i++) {
        E.step(1 / 60);
        for (let k = 0; k < 6; k++) await null;
      }
    };
    window.__go = (x, z, look = 0) => {
      P.pos.set(x, 0, z);
      P.vel.set(0, 0, 0);
      P.yaw = P.cy = look;
      P.crouch = false;
    };
    window.__see = () => ({
      x: P.pos.x,
      z: P.pos.z,
      cy: P.cy,
      cp: P.cp,
      v: P.a.speed,
      crouch: P.crouch,
      near: window.__yard.s.near?.id || '',
      hold: window.__yard.s.hold,
      done: [...window.__yard.done],
      prompt: document.querySelector('.prompt').classList.contains('v') ? document.querySelector('.prompt').textContent : '',
      ask: document.querySelector('.ask').classList.contains('v'),
      dots: [...document.querySelectorAll('.dot')].filter((d) => +d.style.opacity > 0.3).map((d) => d.dataset.kind),
      dev: E.input.dev,
      refused: E.input.refused,
      runOn: E.input.runOn,
      down: [...E.input.down],
    });
  });
  p.st = (sec) => p.evaluate((sec) => window.__st(sec), sec);
  p.go = async (x, z, look) => (await p.evaluate(([x, z, l]) => window.__go(x, z, l), [x, z, look]), p.st(0.5));
  p.see = () => p.evaluate(() => window.__see());
  p.fresh = () => p.evaluate(() => (window.__yard.done.length = 0));
  await p.st(1);
  return p;
}
const hits = (s, id) => s.done.filter((x) => x === id).length;
async function keys() {
  const p = await yard(),
    k = p.keyboard;
  let s;
  // what is offered
  await p.go(0, 5.4);
  s = await p.see();
  say(s.near === '' && !s.dots.length, 'nothing is offered through a wall', s.near || s.dots.join());
  await p.go(0, 8.4, Math.PI);
  s = await p.see();
  say(s.near === 'behind', 'the same thing is offered on its own side of the wall', s.near);
  await p.go(-3.3, -0.9, 0);
  s = await p.see();
  say(s.near === 'story', 'what the story waits for comes first', s.near);
  await p.go(0, -1, -Math.PI / 2);
  s = await p.see();
  say(s.near === '' && s.dots.length === 2, 'from afar both are only lights', s.dots.join());
  // use
  await p.fresh();
  await p.go(-3.3, -0.9, 0);
  await k.press('KeyE');
  await p.st(0.1);
  say(hits(await p.see(), 'story') === 1, 'E uses it once');
  await k.press('Space');
  await p.st(0.1);
  say(hits(await p.see(), 'story') === 2, 'Space uses it when no cutscene runs');
  await k.press('Enter');
  await p.st(0.1);
  say(hits(await p.see(), 'story') === 3, 'Enter uses it as well');
  // hold
  await p.fresh();
  await p.go(4, -3, 0);
  s = await p.see();
  say(/^Hold/.test(s.prompt), 'a held prompt says so', s.prompt);
  await k.press('KeyE');
  await p.st(0.02);
  s = await p.see();
  say(!s.done.length && s.hold > 0.15, 'a short press starts the ring and does nothing', s.hold.toFixed(2));
  await p.st(0.6);
  s = await p.see();
  say(s.hold === 0, '... and the ring falls back', s.hold);
  await k.down('KeyE');
  await p.st(0.8);
  s = await p.see();
  say(!s.done.length && s.hold > 0.7, 'held for 0.8 s it is on its way', s.hold.toFixed(2));
  await p.st(1.6);
  await k.up('KeyE');
  await p.st(0.2);
  say(hits(await p.see(), 'bell') === 1, 'held it happens, and only once');
  // walking, running
  await p.go(-3, 10, 0);
  let z0 = (await p.see()).z;
  await k.down('KeyW');
  await p.st(0.6);
  z0 = (await p.see()).z;
  await p.st(2);
  s = await p.see();
  say(Math.abs((s.z - z0) / 2 - 3.4) < 0.12, 'W alone is a jog outdoors', ((s.z - z0) / 2).toFixed(2) + ' m/s');
  await k.press('ShiftLeft');
  await p.st(0.6);
  z0 = (await p.see()).z;
  await p.st(2);
  s = await p.see();
  say((s.z - z0) / 2 > 4.2 && s.runOn, 'one tap on Shift keeps you running', ((s.z - z0) / 2).toFixed(2) + ' m/s');
  await k.press('ShiftLeft');
  await p.st(0.6);
  s = await p.see();
  say(!s.runOn && s.v < 3.6, 'a second tap ends it', s.v.toFixed(2));
  await k.press('ShiftLeft');
  await p.st(0.3);
  await k.up('KeyW');
  await p.st(1.2);
  s = await p.see();
  say(!s.runOn && s.v < 0.05, 'standing still ends it too');
  await k.down('KeyW');
  await k.down('ShiftLeft');
  await p.st(1);
  s = await p.see();
  say(s.v > 4.1, 'held it runs', s.v.toFixed(2));
  await k.up('ShiftLeft');
  await p.st(0.6);
  s = await p.see();
  say(s.v < 3.6 && !s.runOn, 'let go it does not', s.v.toFixed(2));
  await k.up('KeyW');
  // arrows
  await p.go(-3, 20, 0);
  await k.down('ArrowRight');
  await p.st(0.7);
  await k.up('ArrowRight');
  s = await p.see();
  say(s.cy < -0.6 && Math.hypot(s.x + 3, s.z - 20) < 0.05, 'right arrow turns the view and nothing else', s.cy.toFixed(2) + ' rad');
  await p.go(-3, 20, 0);
  await k.down('ArrowUp');
  await p.st(1);
  await k.up('ArrowUp');
  s = await p.see();
  say(s.z > 22, 'up arrow walks', (s.z - 20).toFixed(1) + ' m');
  await k.down('ControlLeft');
  await k.press('KeyW');
  await k.up('ControlLeft');
  await p.st(0.2);
  say(!(await p.see()).crouch, 'Ctrl is nobody');
  await k.press('KeyC');
  await p.st(0.2);
  say((await p.see()).crouch, 'C crouches');
  await k.press('KeyC');
  // other keys
  const b = await p.evaluate(() => {
    const i = window.__g.E.input,
      r = { swap: i.bind('use', 0, 'KeyF'), light: i.keys.light[0], no: i.bind('use', 0, 'Escape'), label: i.label('use') };
    i.bind('forward', 0, 'KeyI');
    r.words = i.word('W A S D');
    return r;
  });
  say(b.swap === 'light' && b.light === 'KeyE' && b.no === false && b.label === 'F', 'keys change places', JSON.stringify(b));
  await p.fresh();
  await p.go(-3.3, -0.9, 0);
  await k.press('KeyF');
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'story') === 1 && /^F/.test(s.prompt), 'the new key works and is what the prompt says', s.prompt);
  // blur
  await p.go(-3, 20, 0);
  await k.down('KeyI');
  await p.st(0.4);
  await p.evaluate(() => window.dispatchEvent(new Event('blur')));
  await p.st(0.8);
  s = await p.see();
  say(s.v < 0.05, 'nobody walks on when the window loses the keyboard', s.v.toFixed(2));
  await k.up('KeyI');
  return p;
}
async function mouse() {
  /* a browser that says no, as it does inside many frames */
  const p = await yard({
      init: () => {
        Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no', 'SecurityError'));
      },
    }),
    m = p.mouse;
  let s;
  await p.go(-3.3, -0.9, 0);
  await m.move(300, 200);
  await p.fresh();
  /* the first click asks for the mouse and finds out */
  await m.down();
  await m.up();
  await p.st(0.1);
  await p.evaluate(() => new Promise((r) => setTimeout(r, 50)));
  s = await p.see();
  say(s.refused, 'the browser says no and we notice');
  await p.fresh();
  await m.down();
  await p.st(0.1);
  await m.up();
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'story') === 1, 'a click still means "use"', s.done.join());
  await p.fresh();
  const c0 = (await p.see()).cy;
  await m.down();
  await m.move(420, 220, { steps: 6 });
  await p.st(0.1);
  await m.up();
  await p.st(0.1);
  s = await p.see();
  say(!s.done.length && Math.abs(s.cy - c0) > 0.15, 'dragging looks around and uses nothing', (s.cy - c0).toFixed(2) + ' rad');
  await p.go(4, -3, 0);
  await m.down();
  await p.st(1.7);
  await m.up();
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'bell') === 1, 'a button that stays down rings the bell', s.done.join());
  const w = await p.evaluate(() => window.__g.E.input.word('Mouse'));
  say(w === 'Drag', 'hints say Drag', w);
  await p.close();
  /* a browser that will lend it, but has not been asked by a click yet */
  const r = await yard({ init: () => (Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('later', 'NotAllowedError'))) });
  await r.st(0.7);
  for (let i = 0; i < 6; i++) await r.mouse.move(200 + i * 30, 150 + (i % 2) * 20);
  await r.st(0.3);
  s = await r.see();
  say(s.ask, 'a mouse that is not ours yet: "Click to look around"');
  return r;
}
async function pad() {
  const p = await yard({
    init: () => {
      window.__pad = {
        connected: true,
        id: 'Test pad (Vendor: 045e Product: 0b13)',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      };
      navigator.getGamepads = () => [window.__pad];
    },
  });
  const ax = (a) => p.evaluate((a) => (window.__pad.axes = a), a),
    b = (i, on) => p.evaluate(([i, on]) => (window.__pad.buttons[i].pressed = on), [i, on]);
  let s;
  await p.go(-3, 20, 0);
  await ax([0.12, -0.1, 0.09, 0]);
  await p.st(1);
  s = await p.see();
  say(Math.hypot(s.x + 3, s.z - 20) < 0.02 && Math.abs(s.cy) < 0.001, 'a worn stick does not walk by itself');
  await ax([0, -1, 0, 0]);
  await p.st(1);
  s = await p.see();
  say(s.z > 22 && s.dev === 'pad', 'left stick walks', (s.z - 20).toFixed(1) + ' m');
  await ax([0, -0.4, 0, 0]);
  await p.st(1);
  s = await p.see();
  say(s.v > 0.5 && s.v < 2, 'halfway is slowly', s.v.toFixed(2) + ' m/s');
  await ax([0, 0, 0.4, 0]);
  const c0 = s.cy;
  await p.st(1);
  const half = c0 - (await p.see()).cy;
  await ax([0, 0, 1, 0]);
  await p.st(1);
  const full = c0 - half - (await p.see()).cy;
  say(half > 0.2 && full > half * 3, 'right stick: fine in the middle, quick at the rim', `${half.toFixed(2)} and ${full.toFixed(2)} rad/s`);
  await ax([0, 0, 0, 0]);
  await p.fresh();
  await p.go(-3.3, -0.9, 0);
  await b(0, true);
  await p.st(0.1);
  await b(0, false);
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'story') === 1 && /^A/.test(s.prompt), 'the lower button uses, and is called A here', s.prompt);
  await b(10, true);
  await p.st(0.1);
  await b(10, false);
  await p.st(0.05);
  say((await p.see()).runOn, 'pressing the stick in keeps running');
  const n = await p.evaluate(() => {
    const i = window.__g.E.input,
      f = (id) => {
        window.__pad.id = id;
        i.poll(0.001);
        return i.label('use') + i.label('act');
      };
    return [f('Wireless Controller (Vendor: 054c)'), f('Pro Controller (Vendor: 057e)'), f('Other pad'), i.word('W A S D'), i.word('Mouse')];
  });
  say(
    n[0] === '✕□' && n[1] === 'BY' && n[2] === 'AX' && n[3] === 'Left stick' && n[4] === 'Right stick',
    'buttons are called what is printed on them',
    n.join(' '),
  );
  return p;
}
async function thumbs() {
  const p = await yard({ view: { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
  const c = await p.context().newCDPSession(p),
    T = (type, ...l) => c.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([id, x, y]) => ({ id, x, y })) });
  let s;
  s = await p.see();
  say(s.dev === 'touch', 'a phone is a phone', s.dev);
  await p.go(-3.3, -0.9, 0);
  await p.fresh();
  await T('touchStart', [1, 480, 180]);
  await p.st(0.05);
  await T('touchEnd');
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'story') === 1, 'a tap uses it once', s.done.join());
  await p.evaluate(() => new Promise((r) => setTimeout(r, 400)));
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'story') === 1 && s.dev === 'touch', 'the mouse click a browser invents after it does nothing', s.done.join());
  await p.go(4, -3, 0);
  s = await p.see();
  say(/^Hold/.test(s.prompt), 'the prompt says Hold', s.prompt);
  await p.fresh();
  await T('touchStart', [1, 480, 180]);
  await p.st(1.7);
  await T('touchEnd');
  await p.st(0.1);
  s = await p.see();
  say(hits(s, 'bell') === 1, 'a finger that lies still holds', s.done.join());
  const c0 = s.cy;
  await T('touchStart', [1, 480, 180]);
  for (let i = 1; i < 7; i++) await T('touchMove', [1, 480 + i * 12, 180]);
  await p.st(0.1);
  await T('touchEnd');
  s = await p.see();
  say(Math.abs(s.cy - c0) > 0.12, 'a finger that moves looks', (s.cy - c0).toFixed(2) + ' rad');
  await p.go(-3, 20, 0);
  await T('touchStart', [2, 110, 260]);
  await T('touchMove', [2, 110, 215]);
  await p.st(1);
  s = await p.see();
  const jog = s.v;
  await T('touchMove', [2, 110, 120]);
  await p.st(0.4);
  await T('touchMove', [2, 110, 210]);
  await p.st(0.8);
  s = await p.see();
  say(
    jog > 2.8 && jog < 3.6 && s.v > 4 && s.runOn,
    'the left thumb jogs; once over the rim it keeps running',
    `${jog.toFixed(1)}, then ${s.v.toFixed(1)} m/s`,
  );
  await T('touchMove', [2, 110, 245]);
  await p.st(0.8);
  s = await p.see();
  say(!s.runOn && s.v < 3, '... until it comes back', s.v.toFixed(1) + ' m/s');
  await T('touchEnd');
  await p.st(0.6);
  s = await p.see();
  say(s.v < 0.05, 'lifted, it stops');
  return p;
}
for (const [n, f] of Object.entries({ keys, mouse, pad, thumbs })) {
  if (only && only !== n) continue;
  console.log('-- ' + n);
  const p = await f().catch((e) => (say(false, n, String(e).slice(0, 300)), null));
  if (p) {
    for (const e of new Set(p.errs)) say(false, 'error', e);
    await p.close();
  }
}
console.log(bad ? `${bad} thing(s) wrong` : 'The controls do what they should.');
await finish(bad ? 1 : 0);

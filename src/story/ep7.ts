import * as THREE from 'three';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { V, PI, lerp, clamp } from '../core/util';
import type { Dir, Episode } from './director';
import { CAST, folk } from '../actors/cast';
import type { Actor } from '../actors/actor';
import { mat, glow } from '../gfx/materials';
import { house } from '../levels/house';
import { oldtown } from '../levels/oldtown';
import { car, chat, glide, lampAt, near, sit, stand, tag, thing, when } from './kit';
import { Crayon, tobyMap } from './mini';
/** Dr. Vale in 1951: thirty-three, and quite sure about everything */
const YOUNG = { ...CAST.vale, age: 33, hair: { s: 'side', c: '#4a3626' }, beard: undefined, stache: undefined, brow: '#3a2a1c' } as any;
export const ELIAS = {
  ...folk(1951, 51, 0.8),
  name: 'Elias',
  age: 41,
  h: 1.82,
  fem: 0,
  belly: 0,
  build: 1.05,
  seed: 1951,
  skin: '#e6c2ad',
  eye: '#7c8a92',
  hair: { s: 'side', c: '#2a1e18' },
  beard: '#2a1e18',
  stache: '#2a1e18',
  glasses: undefined,
  skirt: undefined,
  hat: { s: 'cap', c: '#3a3a34', c2: '#2a2a26' },
} as any;

const note = (g: number) => A.sfx('deepbell', { v: g, r: 1, rev: 1 });
export const EP7: Episode = {
  n: 7,
  title: 'The Boy Who Came Back',
  date: 'Saturday 25 October 1986',
  blurb: "Toby is home. He'd like everybody to stop being so nice about it.",
  scenes: [
    {
      id: 'normal-amount-of-nice',
      who: 'Toby',
      name: 'A normal amount of nice',
      run: async (s) => {
        let w = await s.level(() => house('home'));
        const U = w.obj.U as number,
          toby = s.actor('toby', [-3.2, U, -2.5], PI / 2),
          T = (t: string, o: any = {}) => s.say('toby', t, o);
        const ray = s.actor('ray', 'stove', PI),
          june = s.actor('june', [-3.6, 0, -1.32], PI),
          vic = s.actor('vic', [-1.55, 0, -2.3], -PI / 2),
          dez = s.actor('dez', [-3.57, 0, -2.7], 0);
        sit(s, june, 'chairA');
        sit(s, dez, 'chairC');
        toby.an.mode = 'sit';
        toby.an.seat = 0.6;
        toby.an.hunch = 0.5;
        A.music('town', 2);
        await s.cut(async () => {
          s.shot({ from: [-1.5, U + 1.15, -1.3], to: [-1.75, U + 1.1, -1.45], look: [-3.3, U + 0.95, -2.5], fov: 40, dur: 13 });
          await s.fadeIn(1.8);
          await s.title(EP7);
          toby.expr('worried');
          await T("They put me to bed at seven o'clock in the *morning*.");
          await T("Dad says it's okay to lie down now. I said I'd think about it.", { after: 0.5 });
        });
        stand(toby);
        toby.an.hunch = 0;
        toby.put(-2.7, U, -2.1, PI / 2);
        s.play(toby);
        s.pov('toby', 'Nine. Home. *Technically*.');
        chat(
          s,
          [
            ['vic', "...hasn't said a word about it. Not one.", { radio: true, whisper: true, name: 'Downstairs' }],
            ['ray', 'So nobody ask him. We just act normal. Everybody be *normal*.', { radio: true, whisper: true, name: 'Downstairs' }],
            ['june', "Shh. Shh! He's up.", { radio: true, whisper: true, name: 'Downstairs' }],
          ],
          0.4,
        );
        await s.go('Go downstairs', [0.2, 0, 0.8], 1.3);
        await s.go('Go downstairs', [-2.6, 0, -0.75], 1.3);
        await s.cut(async () => {
          toby.put(-2.45, 0, -0.5, PI);
          for (const a of [ray, vic]) a.face(toby);
          for (const a of [ray, june, vic, dez]) {
            a.expr('happy');
            a.lookAt(toby);
          }
          A.music(null, 0.2);
          s.shot({ from: [-2.1, 1.35, 0.9], to: [-2.2, 1.32, 0.7], look: [-3.0, 1.0, -2.2], fov: 48, dur: 6, dof: 0.2, range: 3 });
          await s.wait(1.8);
          s.close(toby, { ang: 0.3, d: 1, dur: 5 });
          await s.wait(1);
          await T("Why's everybody *smiling?*");
          s.close(ray, { ang: 0.3, d: 1.1, dur: 4 });
          await s.say('ray', 'Toast?', { to: toby });
          s.close(june, { ang: -0.35, d: 1.05, dur: 3 });
          await s.say('june', '*Toast!*', { to: toby });
          s.close(vic, { ang: 0.35, d: 1.05, dur: 4 });
          await s.say('vic', 'We love toast.', { to: toby });
          s.close(toby, { ang: 0.3, d: 0.98, dur: 5 });
          toby.expr('worried');
          await T("You're all being really *nice*.");
          await s.say('june', "It's a normal amount of nice.", { after: 0.3 });
          s.close(dez, { ang: 0.35, d: 1.02, dur: 5 });
          dez.expr('smirk');
          await s.say('dez', 'You owe me a quarter.', { to: toby });
          s.close(toby, { ang: 0.3, d: 0.95, dur: 6 });
          toby.expr('happy');
          await T('*Thank* you.', { to: dez, after: 0.4 });
          s.two(ray, toby, { side: 1, d: 2, dur: 6 });
          await s.say('ray', 'You can sit down, bud.', { to: toby });
          toby.expr('neutral');
          await T('No thanks.', { after: 0.9 });
          note(0.5);
          toby.lookAt(V(-3, 1.4, 6));
          toby.expr('surprised');
          s.close(toby, { ang: -0.35, d: 0.95, dur: 12, push: 0.3 });
          A.music('wonder', 3);
          await s.wait(2.4);
          await T('Did you hear that?', { after: 0.8 });
          await s.say('june', 'Hear what?', { to: toby, e: 'worried', after: 0.4 });
          await T("It's been going since I woke up. I think it's *her*. I think she's at the church.", { after: 0.4 });
          await T('I need some paper. And *all* the crayons.');
        });
        s.play(toby);
        await s.use([-3.15, 0.85, -1.05], 'Draw it', { goal: 'Show them', r: 2, g: 'low' });
        s.goal('Rub the crayon over the paper');
        A.music('deep', 3);
        const M: Record<string, [string, string, any?][]> = {
          road: [['toby', "That's our road. It just keeps *going*."]],
          lind: [['toby', "That's the Lindqvists'. You can use their phone. Don't eat the pie."]],
          school: [['toby', "Wren did the blackboard. She's got rules for *everything*."]],
          church: [['toby', "That's where they all go. They face the front, like it's going to start."]],
          them: [['toby', "Those are the people. They don't breathe. They're not *mean*, though."]],
          it: [['toby', "I don't want to draw that one.", { e: 'worried' }]],
        };
        const q = (k: string) => () => chat(s, M[k], 0);
        await s.mini(
          new Crayon(
            [
              { x: 394, y: 250, r: 62, f: q('road') },
              { x: 204, y: 228, r: 72, f: q('lind') },
              { x: 584, y: 236, r: 76, f: q('school') },
              { x: 394, y: 452, r: 76, f: q('church') },
              { x: 604, y: 430, r: 92, f: q('them') },
              { x: 706, y: 210, r: 66, f: q('it') },
              { x: 205, y: 440, r: 80 },
            ],
            tobyMap,
          ),
        );
        await s.cut(async () => {
          A.music(null, 1);
          toby.put(-2.62, 0, -0.62, PI + 0.3);
          s.close(toby, { ang: 0.4, d: 0.95, dur: 6 });
          toby.expr('neutral');
          await s.wait(0.6);
          await T("And that one's Mom.", { after: 1.4 });
          ray.lookAt(toby);
          ray.expr('still');
          s.close(ray, { ang: 0.25, d: 1.05, dur: 8, push: 0.2 });
          await s.wait(1.8);
          await s.say('ray', 'What did you say?', { whisper: true, after: 0.6 });
          A.music('sad', 3);
          s.close(toby, { ang: 0.35, d: 0.92, dur: 14, push: 0.25 });
          await T("She's got her work shoes on. She can't talk. But she *moved*, Dad. None of the others ever move.", {
            to: ray,
            sad: true,
            after: 0.3,
          });
          await T('She pointed. She told me to hide.', { sad: true, after: 0.8 });
          s.close(june, { ang: -0.3, d: 0.98, dur: 6 });
          june.expr('sad');
          await s.say('june', "She's been down there this whole *time?*", { to: toby, sad: true, after: 0.5 });
          s.two(ray, toby, { side: 1, d: 1.9, dur: 14, slide: 0.25 });
          ray.put(-3.35, 0, -0.62, PI / 2);
          ray.an.mode = 'kneel';
          ray.lookAt(toby);
          toby.face(ray);
          ray.expr('sad');
          await s.wait(0.7);
          await T("She wasn't lost. She was looking for *our light*.", { to: ray, sad: true, after: 0.4 });
          await T("You just can't see it from down there.", { sad: true, after: 1 });
          ray.do('hug');
          toby.do('hug');
          await s.wait(2.8);
          await s.fadeOut(1.6);
        });
        w = await s.level(() => house('sundown'));
        const t2 = s.actor('toby', [0.2, 0, 1.4], 0),
          r2 = s.actor('ray', [0.4, 0, 9.2], PI);
        A.music('invest', 4);
        await s.note('Saturday, sundown', '', 2);
        await s.fadeIn(1.2);
        s.play(t2);
        t2.expr('worried');
        r2.lookAt(t2);
        chat(s, [['toby', "It's on. It's always on. It's *looking* at me.", { whisper: true }]]);
        await s.use(w.obj.switchP.clone(), 'Turn off the porch light', { goal: 'Turn it off', r: 1.5 });
        await s.cut(async () => {
          const P = w.obj.switchP as THREE.Vector3;
          t2.put(P.x - 0.32, 0, P.z - 0.62, 0.35);
          r2.put(0.6, 0, 3.4, PI * 0.8);
          w.obj.front.snap(1.5);
          t2.an.reach = { R: P.clone() };
          s.close(t2, { ang: -0.5, d: 0.95, dur: 6 });
          await s.wait(1.2);
          await s.say('ray', "You can. If you want to. It's only a switch.", { to: t2, after: 0.5 });
          t2.an.reach = {};
          t2.lookAt(r2);
          await s.say('toby', 'There was one just like it. I *knocked*.', { to: r2, sad: true, after: 0.5 });
          w.obj.front.snap(1.5);
          t2.put(0.25, 0, 5.3, 0.2);
          r2.put(0.95, 0, 5.35, -0.3);
          r2.lookAt(w.obj.bulb);
          s.two(r2, t2, { side: 1, d: 2.1, dur: 8 });
          await s.wait(0.5);
          await s.say('ray', "See these guys? Fussiest animals in Michigan. They won't go near a light that isn't *real*.", { to: w.obj.bulb });
          t2.lookAt(w.obj.bulb);
          const B = w.obj.bulb as THREE.Vector3;
          s.shot({ from: V(B.x + 0.5, B.y - 0.7, B.z + 1.3), to: V(B.x + 0.4, B.y - 0.55, B.z + 1.0), look: B, fov: 34, dur: 7, range: 1 });
          await s.wait(0.6);
          await s.say('ray', "So if there's moths on it, it's mine. And if it's mine, you just come on in.", { after: 0.5 });
          s.close(t2, { ang: 0.3, d: 0.95, dur: 9 });
          await s.say('toby', "What if there's no moths?", { to: r2 });
          await s.say('ray', "Then you stay put and *holler*, and I'll come and get you.", { after: 0.7 });
          t2.expr('neutral');
          await s.wait(0.6);
          await s.say('toby', '...Leave it on.', { to: w.obj.bulb, after: 0.4 });
          await s.say('toby', 'Somebody might still need it.', { sad: true, after: 0.8 });
          s.shot({ from: [3.2, 1.5, 9.8], to: [3.6, 1.6, 10.6], look: [0.6, 1.6, 4.8], fov: 40, dur: 9, dof: 0.2, range: 5 });
          r2.do('hug');
          await s.wait(3.4);
          note(0.4);
          await s.wait(1.4);
          await s.fadeOut(1.8);
        });
        void sit;
        void stand;
      },
    },
    {
      id: 'under-the-blanket',
      who: 'Ada, age 11',
      name: 'Under the blanket',
      run: async (s) => {
        const w = await s.level(() => oldtown('flood'));
        w.obj.pop(214);
        const f = w.obj.flood as THREE.Object3D;
        f.position.y = -1.2;
        const g = (x: number, z: number) => w.phys.ground(x, z, 40),
          k = s.actor('adakid', [0.6, -57], 0),
          K = (t: string, o: any = {}) => s.say('adakid', t, o);
        A.music('sad', 4);
        const TX = -2.2,
          TZ = -62,
          ty = w.phys.height(TX, TZ);
        car(w, 'pickup', '#4a5240', TX, TZ, PI, {});
        car(w, 'pickup', '#4a5240', TX + 0.6, TZ - 8, PI, {});
        const fam: Actor[] = [];
        for (const [i, x, z, y] of [
          [71, TX - 0.45, TZ + 1.5, PI / 2],
          [72, TX + 0.45, TZ + 1.9, -PI / 2],
        ] as const) {
          const a = s.actor('fm' + i, [x, ty + 0.62, z], y, folk(i, 51, 0.5));
          a.an.mode = 'sit';
          a.an.seat = 0.24;
          a.an.hunch = 0.5;
          a.fixedY = ty + 0.62;
          a.expr('sad');
          fam.push(a);
        }
        const nav = s.actor('navy', [0.9, -60.2], 0.1, YOUNG);
        nav.hold('book', 'L');
        for (const [x, z] of [
          [TX - 0.7, TZ - 2.6],
          [TX + 0.7, TZ - 2.6],
        ])
          lampAt(w, [x, ty + 0.8, z], '#ff6a50', 5, 6, 0.5, 1.5);
        const lan = lampAt(w, [1.9, g(1.9, -58.6) + 2.0, -58.4], '#ffdca8', 11, 9, 0.4, 2);
        // the Navy's road flares: the water puts them out one at a time
        const fl = [
          [2.9, -54],
          [-2.9, -47],
          [2.9, -40],
          [-2.9, -33],
          [2.9, -26],
          [-2.9, -19],
          [2.9, -12],
        ].map(([x, z], i) => {
          const y = g(x, z);
          thing(
            w,
            [x, y, z],
            (b) => {
              b.use(mat(null, { rough: 0.7 }), '#a8302a');
              b.push().rz(PI / 2 - 0.12);
              b.cyl(0, -0.14, 0, 0.02, 0.02, 0.24, 8);
              b.pop();
            },
            i * 1.3,
          );
          const l = lampAt(w, [x + 0.12, y + 0.16, z], '#ff5848', 17, 12, 0.85, 1.2);
          return { l, y, i };
        });
        let fy = -9;
        s.hook(() => {
          const t = E.t;
          for (const q of fl)
            if (q.l.on) {
              q.l.i = 15 + 5 * Math.sin(t * 17 + q.i * 2) * Math.sin(t * 7.3 + q.i);
              if (f.position.y > q.y + 0.02 && f.position.y > fy) {
                q.l.on = false;
                (q.l.h.material as any).opacity = 0;
                fy = f.position.y + 0.012;
                A.sfx('splash', { p: q.l.p, v: 0.35 });
                A.sfx('zap', { p: q.l.p, v: 0.2 });
              }
            }
        });
        await s.note('Old Marrow', '28 October 1951, a quarter to twelve', 3);
        await s.cut(async () => {
          s.shot({
            from: V(5.4, g(5.4, -54) + 2.6, -53),
            to: V(4.6, g(4.6, -54) + 2.3, -54),
            look: V(-0.6, ty + 1.2, -61),
            fov: 44,
            dur: 10,
            dof: 0.1,
          });
          await s.fadeIn(1.8);
          await s.say('navy', "Last truck! If you're *leaving*, be on it!", { name: 'Navy man', e: 'neutral', g: 'yell' });
          await s.wait(0.5);
          s.close(k, { ang: 0.35, d: 1, dur: 7 });
          k.expr('worried');
          await s.say('ada', "I've told this story once. I was twelve, and I got it wrong on *purpose*.", { name: 'Ada', after: 0.5 });
          s.shot({
            from: V(1.4, g(1.4, -59.4) + 1.7, -59.6),
            to: V(1.2, g(1.2, -58.9) + 1.6, -59.0),
            look: V(0, 3.2, 10),
            fov: 34,
            dur: 7,
            dof: 0.2,
            range: 5,
          });
          k.do('yell');
          await K("Wren! They're starting the *trucks!*");
          await s.wait(0.5);
          await s.say('wren', "Tell them I'm already in the back!", { radio: true, name: 'Down the hill' });
          await K("But you're *not!*", { g: 'yell' });
          await s.say('wren', 'I will be! Go on, Ada!', { radio: true, name: 'Down the hill', after: 0.6 });
          s.close(k, { ang: -0.3, d: 0.95, dur: 6 });
          await s.say('ada', "That's the part I put in the statement. This is the part I *didn't*.", { after: 0.4 });
          await K("...I'll just go and get her.", { whisper: true });
        });
        s.play(k);
        s.pov('adakid', 'Cold. Good at running.');
        E.player.canCrouch = false;
        ui.hint([['run', 'Run']], 5);
        let rise = false;
        when(
          s,
          () => E.player.pos.z > -40,
          () => {
            rise = true;
            A.sfx('rumble', { v: 0.6 });
            chat(s, [['adakid', "It's *early*. They said midnight.", { e: 'worried' }]]);
            w.surf = () => 'water';
          },
        );
        s.hook((dt) => {
          if (rise) f.position.y = Math.min(0.05, f.position.y + dt * 0.12);
        });
        when(
          s,
          () => E.player.pos.z > -32,
          () => A.sfx('bell', { v: 0.7, r: 0.5, rev: 1 }),
        );
        await s.go('Fetch Wren', [0.4, -30], 3);
        const wren = s.actor('wren', [-0.6, -17.4], PI),
          lit = w.obj.lind;
        s.lights('lind', true);
        A.sfx('switch', { v: 0.5, rev: 0.6 });
        await s.cut(async () => {
          k.put(0.7, 0.03, -34.6, 0);
          s.shot({ from: [1.6, 1.5, -37.2], to: [1.4, 1.45, -36.6], look: [-3.4, 1.7, -24], fov: 38, dur: 7, dof: 0.2, range: 6 });
          await s.wait(1);
          s.bg(s.walk(wren, [-3.6, -24.6], 1.25, false));
          await s.say('adakid', 'There she is.', { e: 'happy', after: 0.3 });
          await s.say('adakid', '...Whose light is that?', { e: 'neutral', after: 0.6 });
        });
        s.play(k);
        s.goal('Call her');
        await s.use([0.4, 1.2, -32.4], 'Call her name', { goal: 'Call her', r: 3.4, g: 'yell' });
        const L = s.hunter({ at: [-5.7, -28.0], yaw: 1.2, state: 'script' });
        L.target = null;
        s.stealth = false;
        L.show(false);
        await s.cut(async () => {
          await K('WREN!', { g: 'yell', e: 'worried' });
          wren.finish();
          wren.put(-3.6, 0.03, -25.0, -PI / 2);
          wren.lookAt(V(-5.7, 2.4, -26.8));
          s.lights('lind', false);
          A.sfx('switch', { v: 0.6 });
          A.music(null, 0.6);
          s.shot({ from: [0.3, 1.35, -30.2], to: [0.0, 1.35, -29.8], look: [-4.9, 1.9, -26.2], fov: 34, dur: 9, dof: 0.2, range: 5 });
          L.show(true);
          L.put(-5.6, -27.6, 1.0, 0.05);
          L.openT = 0;
          L.open = 0;
          L.hotT = 0;
          await s.wait(1.6);
          s.bg(
            glide(s, 3, (q) => {
              L.openT = q;
            }),
          );
          A.sfx('creak', { v: 0.7, r: 0.5 });
          await s.wait(1.7);
          s.close(k, { ang: 0.3, d: 0.95, dur: 6, push: 0.25 });
          k.expr('scared');
          await s.wait(1);
          await K("Wren, that's not a *lamp*.", { whisper: true, after: 0.6 });
          A.sfx('lampwake', { v: 1 });
          s.shot({ from: [-0.8, 1.0, -28.2], to: [-1.1, 1.0, -27.9], look: [-4.6, 1.7, -26.2], fov: 38, dur: 5, dof: 0.3, range: 4 });
          L.hotT = 1;
          await s.wait(1.2);
          A.sfx('bell', { v: 1, r: 0.5, rev: 1 });
          wren.remove();
          L.show(false);
          ui.fade(1, 0.05);
          await s.wait(0.5);
          ui.fade(0, 0.2);
          await s.wait(0.4);
          k.put(0.4, 0.03, -31.8, 0.3);
          s.shot({ from: [1.3, 1.3, -33.6], to: [1.2, 1.3, -33.2], look: [-3, 1.0, -26], fov: 40, dur: 5 });
          await s.wait(1.8);
          await s.say('ada', 'I could have gone and looked. It was *thirty yards*.', { sad: true, after: 0.7 });
        });
        k.expr('scared');
        s.play(k);
        E.player.cy = PI;
        E.player.canCrouch = false;
        A.music('chase', 1);
        let bk = 0;
        L.show(true);
        L.put(0.6, -14, PI, 0.03);
        L.openT = 0;
        L.open = 0;
        L.hotT = 0;
        L.state = 'script';
        const back = s.hook((dt) => {
          const d = V(L.pos.x - E.cam.position.x, 0, L.pos.z - E.cam.position.z).normalize(),
            fw = E.cam.getWorldDirection(V());
          if (fw.x * d.x + fw.z * d.z > 0.2) return;
          bk += dt;
          if (bk > 0.7) {
            bk = 0;
            const t = Math.min(E.player.pos.z + 9, 20);
            if (t < L.pos.z) L.put(0.6 + Math.sin(E.t) * 1.5, Math.max(t, L.pos.z - 6), PI, 0.03);
            A.sfx('lampstep', { p: L.pos, v: 0.8 });
          }
        });
        s.bark('adakid', "I'll tell them. I'll tell them and they'll *stop* it.", { whisper: true });
        await s.go('Run', [0.6, -56.4], 2.4);
        back();
        L.show(false);
        await s.cut(async () => {
          A.music('sad', 3);
          k.put(0.75, g(0.75, -58.7), -58.7, PI);
          nav.face(k);
          nav.lookAt(k);
          s.two(nav, k, { side: 1, d: 2.2, dur: 8 });
          await s.wait(0.5);
          await s.say('navy', 'There you are. Name?', { name: 'Navy man', to: k });
          await K('Ada Virtanen.', { to: nav });
          await s.say('navy', 'Age?', { name: 'Navy man' });
          await K('Twelve.', { after: 0.3 });
          s.close(nav, { ang: 0.35, d: 1.05, dur: 6 });
          await s.say('navy', "And that's everybody?", { name: 'Navy man', to: k, after: 0.4 });
          s.close(k, { ang: -0.25, d: 0.92, dur: 7, push: 0.2 });
          await s.wait(1.6);
        });
        s.play(k);
        s.goal('');
        E.player.frozen = true;
        E.player.lookOnly = true;
        await s.use(
          nav
            .headPos()
            .clone()
            .add(V(0, -0.35, 0)),
          'Say yes',
          { goal: '', r: 4, hold: 1.2, g: '', id: 'yes' },
        );
        await s.cut(async () => {
          s.close(k, { ang: -0.3, d: 0.95, dur: 6 });
          await K('...Yes.', { whisper: true, after: 0.7 });
          s.close(nav, { ang: 0.3, d: 1.0, dur: 6 });
          await s.say('navy', "I'm missing the bell-ringer's girl. *Calloway*.", { name: 'Navy man', to: k, after: 0.6 });
          s.close(k, { ang: -0.2, d: 0.9, dur: 5 });
          await s.wait(1);
        });
        E.player.frozen = true;
        E.player.lookOnly = true;
        await s.use(
          nav
            .headPos()
            .clone()
            .add(V(0, -0.35, 0)),
          "She's in the back",
          { goal: '', r: 4, hold: 1.8, g: '', id: 'lie' },
        );
        await s.cut(async () => {
          s.close(k, { ang: -0.25, d: 0.9, dur: 12, push: 0.2 });
          await K("She's in the back. She's under the *blanket*.", { sad: true, after: 0.8 });
          A.sfx('type', { v: 0.6 });
          s.close(nav, { ang: 0.35, d: 1.05, dur: 5 });
          nav.lookAt(null);
          await s.say('navy', 'Good girl.', { name: 'Navy man', after: 0.7 });
          const el = s.actor('elias', [3.4, -57.6], -1.3, ELIAS);
          el.hold('lantern', 'R', 'lantern');
          el.expr('worried');
          s.bg(s.walk(el, [1.7, -58.3], 1.8, false));
          s.shot({
            from: V(-0.4, g(-0.4, -56.9) + 1.35, -56.9),
            to: V(-0.5, g(-0.4, -56.9) + 1.35, -57.0),
            look: V(1.4, g(1.4, -58.5) + 1.3, -58.5),
            fov: 40,
            dur: 9,
          });
          await s.wait(1);
          await s.say('elias', "Has anybody seen my Wren? She's got her good coat on.", { name: 'Elias Calloway' });
          k.lookAt(el);
          await s.say('elias', 'Ada? Ada, love. Did she get *on?*', { to: k, name: 'Elias Calloway', after: 0.5 });
          s.close(k, { ang: 0.2, d: 0.9, dur: 8, push: 0.2 });
          k.expr('sad');
          await s.wait(2.6);
          s.close(el, { ang: -0.25, d: 1.05, dur: 6 });
          el.expr('neutral');
          await s.wait(1.2);
          await s.say('elias', "All right. That's all right, sweetheart. I'll just go and *look*.", { to: k, name: 'Elias Calloway', after: 0.4 });
          s.shot({
            from: V(1.6, g(1.6, -59.6) + 1.75, -60.2),
            to: V(1.5, g(1.6, -59.6) + 1.75, -60.4),
            look: V(0.4, 2.6, -20),
            fov: 34,
            dur: 12,
            dof: 0.2,
            range: 7,
          });
          s.bg(s.walk(el, [0.6, -30], 2.2, false));
          const lt = lampAt(w, el.pos.clone().setY(el.pos.y + 0.9), '#ffc070', 16, 8, 0.7, 3);
          s.hook(() => lt.to(V(el.pos.x - 0.3, el.pos.y + 0.85, el.pos.z + 0.2)));
          await s.wait(4);
          A.sfx('start', { v: 0.6 });
          await s.say('ada', 'He was the thirty-sixth. Nobody *counted* him, because nobody had to ask me.', { sad: true, after: 0.8 });
          lan.on = false;
          await s.wait(1.4);
          lt.on = false;
          (lt.h.material as any).opacity = 0;
          A.sfx('bell', { v: 0.8, r: 0.5, rev: 1 });
          await s.wait(1.6);
          await s.fadeOut(2);
        });
        void clamp;
        void lerp;
        void near;
        void lit;
        void ty;
        void fam;
      },
    },
    {
      id: 'hour-nobody-counts',
      who: 'June',
      name: 'The hour nobody counts',
      run: async (s) => {
        const w = await s.level(() => house('sat'));
        const U = w.obj.U as number,
          june = s.actor('june', 'chairA'),
          ada = s.actor('ada', 'chairC'),
          dez = s.actor('dez', 'chairB'),
          vic = s.actor('vic', [-4.3, 0, -1.6], PI / 2),
          ray = s.actor('ray', [-1.55, 0, -3.1], -PI / 2),
          vale = s.actor('vale', [-1.5, 0, -1.6], -PI / 2),
          J = (t: string, o: any = {}) => s.say('june', t, o);
        sit(s, june, 'chairA');
        sit(s, dez, 'chairB');
        sit(s, ada, 'chairC');
        A.music('sad', 3);
        await s.note('114 Shoreline Road', 'Saturday, ten at night', 2.4);
        await s.cut(async () => {
          ada.expr('sad');
          s.close(ada, { ang: 0.35, d: 1.05, dur: 9, push: 0.2 });
          await s.fadeIn(1.2);
          await s.say('ada', "So that's what happened. I've been a policeman ten years, and I never once closed that case.", { after: 0.5 });
          s.close(vale, { ang: 0.35, d: 1.1, dur: 6 });
          vale.expr('sad');
          await s.say('vale', 'I ticked the *box*, Chief. You were a child. I had a pencil.', { to: ada, sad: true, after: 0.5 });
          s.shot({ from: [-1.9, 1.5, 1.0], to: [-2.0, 1.48, 0.8], look: [-3.0, 1.05, -2.2], fov: 48, dur: 7, dof: 0.2, range: 3 });
          await J('Can we please talk about how we get her *back?*');
          await s.say('vale', "You can't. Thirty-six. If she leaves, it takes another. If they all leave, it takes *all* of us.", { to: june });
          ray.put(-4.0, 0, -2.75, -PI / 2);
          ray.do('reach');
          A.sfx('dial', { v: 0.5, r: 0.7 });
          s.close(dez, { ang: -0.3, d: 1.05, dur: 6 });
          dez.lookAt(ray);
          await s.say('dez', 'Mr. Maki? What are you doing to the *stove?*', { e: 'neutral' });
          w.obj.stoveClock.set(9, 4);
          ray.put(-4.0, 0, -2.75, PI * 0.23);
          s.close(ray, { ang: -0.25, d: 1.15, dur: 6 });
          await s.say('ray', 'Clocks go back tonight. I always do it before bed, or I forget till Easter.', { to: dez, after: 0.4 });
          A.music(null, 1.4);
          s.close(dez, { ang: -0.25, d: 1, dur: 9, push: 0.25 });
          dez.lookAt(null);
          await s.wait(1.1);
          await s.say('dez', "So at two in the morning it's one in the morning *again*.", { after: 0.5 });
          dez.expr('surprised');
          await s.say('dez', "One o'clock happens *twice*.", { after: 0.7 });
          s.close(vale, { ang: 0.3, d: 0.98, dur: 10, push: 0.3 });
          A.music('hope', 3);
          vale.expr('surprised');
          await s.wait(0.9);
          await s.say('vale', 'There is an hour missing from my readings. Every October. Thirty-five years. I thought it was the *instruments*.', {
            to: dez,
            after: 0.4,
          });
          await s.say('vale', "It counts by the hour, you see. It's very exact. It has twenty-four.", { after: 0.3 });
          s.close(june, { ang: 0.3, d: 0.98, dur: 6 });
          june.expr('surprised');
          await J("And tomorrow's got twenty-*five*.", { to: vale, after: 0.6 });
          s.close(vale, { ang: 0.3, d: 0.95, dur: 7 });
          await s.say('vale', 'For one hour, Miss Maki, nobody is being *counted*.', { to: june, e: 'happy', after: 0.9 });
          stand(june);
          june.put(-3.15, 0, -0.75, PI);
          s.shot({ from: [-3.3, 1.75, -3.7], to: [-3.0, 1.7, -3.75], look: [-2.9, 1.1, -1.0], fov: 54, dur: 20, dof: 0.1, range: 3 });
          await J('Then *everybody* can leave. All of them. We wake them up, and we walk them out.');
          await s.say('vale', 'The church bell would wake them. The real one. It wants two on the rope.', { to: june });
          await s.say(
            'dez',
            "They'll need lights to walk by. *Real* ones. I can feed Old Marrow off the station's generator. The cables never got pulled up.",
            { to: june },
          );
          await s.say('ada', "Somebody's got to go down there and take her hand.", { after: 0.4 });
          await s.say('ada', "That's me. That's been me for a *while*.", { sad: true });
          s.close(vic, { ang: 0.35, d: 1.08, dur: 8 });
          await s.say('vic', "Toby said you can't see your light from down there.", { to: ray });
          await s.say('vic', "What if it isn't just *yours?*", { e: 'smirk', after: 0.6 });
          s.close(ray, { ang: 0.35, d: 1.1, dur: 6 });
          ray.expr('worried');
          await s.say('ray', "I've got six hundred feet of cable. Ada goes on the end of it. June stays *here*.", { to: june, after: 0.3 });
          s.close(june, { ang: 0.3, d: 1, dur: 7 });
          june.expr('angry');
          await J('Dad.', { to: ray, after: 0.4 });
          await J("I sent him home by himself. You left a light on. We both just *waited*. I'm not waiting any more.", {
            to: ray,
            sad: true,
            after: 0.8,
          });
          s.close(ray, { ang: 0.3, d: 1.02, dur: 8, push: 0.2 });
          ray.expr('sad');
          await s.wait(1.8);
          await s.say('ray', '...Get your coat.', { sad: true, after: 0.6 });
          await s.fadeOut(0.9);
        });
        for (const a of [ada, dez, vic, vale]) a.remove();
        ray.put(0.7, 0, 1.6, 0.2);
        stand(june);
        june.put(0, 0, 0.8, 0);
        june.expr('neutral');
        /* he has done the stove. The one in the hall he does when he comes past it */
        w.obj.hallClock.set(0, 30);
        w.obj.stoveClock.set(11, 30);
        await s.note('Half past midnight', '', 1.8);
        await s.fadeIn(0.9);
        const toby = s.actor('toby', [-3.75, U + 0.5, -2.35], PI / 2);
        toby.an.mode = 'lie';
        ray.lookAt(w.obj.switchP);
        s.play(june);
        s.pov('june', 'Twelve. Not waiting.');
        A.music('invest', 4);
        await s.all(
          [
            {
              at: 'desk',
              label: "Take Wren's tape",
              r: 1.7,
              h: 0.85,
              f: () => {
                june.hold('deck', 'L', 'deck');
                A.sfx('button', { v: 0.6 });
                chat(s, [['june', "I recorded this whole town. She's the only one who said *thank you*.", { sad: true }]]);
              },
            },
            {
              at: 'tobybed',
              label: 'Say goodnight',
              r: 1.9,
              h: 0.7,
              f: () =>
                s.cut(async () => {
                  june.put(-2.75, U, -2.2, -PI / 2);
                  june.an.mode = 'kneel';
                  toby.lookAt(june);
                  s.shot({ from: V(-2.2, U + 1.25, -1.1), to: V(-2.35, U + 1.2, -1.2), look: V(-3.3, U + 0.8, -2.3), fov: 40, dur: 14 });
                  await s.say('june', "You're lying down.", { to: toby, whisper: true });
                  await s.say('toby', "I'm *trying* it.", { whisper: true, after: 0.4 });
                  await s.say('toby', 'Are you going to get her?', { to: june, whisper: true });
                  await s.say('june', 'Yeah.', { whisper: true, after: 0.3 });
                  s.close(toby, { ang: 0.5, d: 0.95, h: 0.3, dur: 9 });
                  await s.say('toby', "Take the bell. It's in my sweater. And if you get tired?", { whisper: true });
                  await s.say('june', "Don't sit down.", { whisper: true });
                  await s.say('toby', "And if there's a light?", { whisper: true });
                  await s.say('june', 'Check for moths.', { whisper: true, after: 0.5 });
                  s.close(june, { ang: -0.35, d: 0.98, dur: 9 });
                  june.expr('sad');
                  await s.say('june', "I shouldn't have told you to go home by yourself.", { to: toby, whisper: true, sad: true, after: 0.6 });
                  await s.say('toby', "You said I couldn't *miss* it.", { whisper: true, after: 0.5 });
                  await s.say('toby', "I didn't.", { whisper: true, sad: true, after: 0.9 });
                  A.sfx('handbell', { v: 0.25 });
                  stand(june);
                }),
            },
          ],
          (n) => (n === 2 ? 'Get ready' : 'One more thing'),
        );
        await s.use(w.obj.switchP.clone(), 'Check the porch light', { goal: "Dad's by the door", r: 1.7 });
        await s.cut(async () => {
          june.put(0.35, 0, 2.7, 0.9);
          ray.put(1.0, 0, 2.5, -1.0);
          w.obj.front.snap(1.5);
          s.two(june, ray, { side: 1, d: 2, dur: 12 });
          await s.wait(0.5);
          await s.say('ray', "Seven hundred and thirty-one nights. I've changed that bulb *nine times*.", { to: w.obj.bulb });
          await s.say('june', 'It got Wren out.', { to: ray });
          s.close(ray, { ang: 0.3, d: 1.05, dur: 9, push: 0.2 });
          ray.expr('sad');
          await s.say('ray', 'I thought she was your mother. That first night. I heard the door, and I thought...', { sad: true, after: 0.8 });
          s.close(june, { ang: -0.3, d: 1, dur: 5 });
          june.expr('sad');
          await s.say('june', 'Me too.', { to: ray, sad: true, after: 0.8 });
          s.two(june, ray, { side: 1, d: 1.9, dur: 8 });
          await s.say('ray', "It stays on till everybody's home.", { to: june, after: 0.4 });
          await s.say('june', '*Everybody*.', { to: ray, after: 0.4 });
          june.do('hug');
          ray.do('hug');
          await s.wait(2.2);
          A.sfx('horn', { v: 0.35 });
          s.shot({ from: [-0.2, 1.6, 1.6], to: [0.1, 1.6, 2.2], look: [0.6, 1.4, 12], fov: 42, dur: 7, dof: 0.2, range: 6 });
          june.do('');
          s.bg(s.walk(june, [0.6, -0.5, 13.5] as any, 1.7, false));
          await s.wait(3.4);
          await s.fadeOut(1.4);
        });
        await s.note("It was one o'clock on Sunday morning", "In an hour, it would be one o'clock again", 3.6);
        void tag;
        void thing;
        void mat;
        void glow;
        void when;
        void near;
        void (0 as any as Dir);
      },
    },
  ],
};

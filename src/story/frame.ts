// What stands round an episode, as data: what was said ("previously"), what will be said ("next time") with a picture for each line,
// and what June writes on the inlay of the tape. Nothing in "next" gives away a turn of the story.
// An episode's own `before` and `next` (src/story/director.ts) win over the lines in here; the pictures stay.
import type { World } from '../core/world';
import type { Actor } from '../actors/actor';
import type { Dir } from './director';
import { PI, V } from '../core/util';
import { shore } from '../levels/shore';
import { house } from '../levels/house';
import { town } from '../levels/town';
import { station } from '../levels/station';
import { oldtown } from '../levels/oldtown';
import { archive } from '../levels/archive';
import { dam } from '../levels/dam';
import { flag, has } from '../play/state';
import { ofEpisode } from '../play/finds/finds';
import { cable, car, sit } from './kit';
import { prop } from '../actors/props';
import { clock } from '../kit/int';
import { hats, pole } from '../ui/season/painted';

/** a line somebody really said */
export interface Said {
  who: string;
  text: string;
  /** the scene it was said in: somebody who comes back in the middle of an episode only hears what they have played */
  at: string;
  /** a picture of this name in the album (`s.snap('name')`) goes with it. Without one: any picture from the same scene, then from the same episode */
  pic?: string;
}
/** a picture for "next time", taken in the real level just before it is shown */
export interface Shot {
  /** the scene it belongs to */
  scene: string;
  level?: () => World;
  /** instead of a level: a picture that is painted, for what no camera in the game can see. If the words are on it, they are not written under it again */
  paint?: (w: number, h: number) => HTMLCanvasElement;
  /** who is in it: id, where (a mark, or metres), which way */
  cast?: [id: string, at: string | number[], yaw?: number][];
  /** the camera: where from, what it looks at, width of view in degrees. Or leave it out and place it in `set` (`s.two`, `s.close`) */
  cam?: [from: number[], look: number[], fov: number];
  /** whatever else is needed: props, faces, who looks at whom */
  set?: (s: Dir, w: World, a: Record<string, Actor>) => void;
  /** seconds of life before the picture is taken */
  wait?: number;
}
export interface Next extends Shot {
  who: string;
  text: string;
}
/** a question for whoever sent the link. Only somebody who has played it can answer, and it tells nothing to anybody who has not */
export interface Ask {
  q: string;
  /** only for somebody who has played this scene */
  sc?: string;
  /** only for somebody who has done, found or chosen something */
  if?: () => any;
}
export interface Frame {
  /** the scene the opening titles stand in front of */
  titles: string;
  /** the last line of the closing card. The first question that fits is taken, so the last one in the list has no conditions */
  ask: Ask[];
  /** what was said in this episode */
  said: Said[];
  /** what June writes at the bottom of the inlay */
  note: string;
  /** three lines and three pictures from the episode after this one */
  next: Next[];
}

const seat = (s: Dir, a: Actor, at: string) => sit(s, a, at);
/** the lamp of an episode that has no moths: did they see it? */
const lamp = (e: number) => ofEpisode(e).some((f) => f.kind === 'lamp' && has(f.id));
export const FRAME: Record<number, Frame> = {
  1: {
    titles: 'three-dollars',
    ask: [
      { q: 'Did you give him the scarf?', if: () => flag('scarf') },
      { q: 'How many lamps did you count on Main Street?', sc: 'three-dollars', if: () => lamp(1) },
      { q: 'Which card did you pick?', sc: 'three-dollars' },
      { q: 'How many street lamps did you count?' },
    ],
    said: [
      { at: 'last-goodnight', who: 'wren', text: 'Nobody takes the dog and forgets the light.' },
      { at: 'road-into-the-lake', who: 'june', text: 'Just go home. Okay? Go home, and be there before the lights come on.' },
      { at: 'three-plates', who: 'toby', text: "I found a shortcut. There's a light on." },
      { at: 'twelve-past-three', who: 'wren', text: 'It was the only one with moths.' },
    ],
    note: 'Lake. Flagpole. Sign. Bell. Not in that order.',
    next: [
      {
        who: 'ada',
        text: "Then we've got till noon to find him somewhere *dry*.",
        scene: 'fourteen-hours',
        level: () => shore('grey'),
        cast: [
          ['ada', [0.6, -5.4], 0],
          ['gil', [-1.2, -4.6], 0.2],
        ],
        set: (s, w, a) => {
          car(w, 'cruiser', '#22312c', -3.4, -11.4, PI * 0.8);
          a.ada.lookAt(V(-0.6, 0.4, 14));
          a.gil.lookAt(a.ada);
          s.shot({ from: s.up(2.3, -2.3, 1.45), look: s.up(-0.75, -6.6, 1.3), fov: 38, dur: 60, hand: 0 });
        },
      },
      {
        who: 'wren',
        text: "Who's the fourth one for?",
        scene: 'toast',
        level: () => house('day'),
        cast: [
          ['wren', 'chairA'],
          ['june', [-3.75, 0, -2.6], 0.3],
        ],
        set: (s, _w, a) => {
          seat(s, a.wren, 'chairA');
          a.wren.lookAt(a.june);
          a.june.lookAt(a.wren);
          s.two(a.june, a.wren, { side: 1, dur: 60 });
        },
      },
      {
        who: 'wren',
        text: 'Somebody else is listening too.',
        scene: 'midnight-to-six',
        level: () => station('night'),
        cast: [
          ['vic', 'chair'],
          ['june', 'window'],
        ],
        cam: [[0.9, 1.55, 5.0], [0.1, 1.25, 2.6], 40],
        set: (s, w, a) => {
          seat(s, a.vic, 'chair');
          a.june.put(-1.15, 0, 3.55, 2.4);
          a.june.lookAt(a.vic);
          w.obj.vuL = 0.7;
          if (w.obj.onair) w.obj.onair.on = true;
        },
      },
    ],
  },
  2: {
    titles: 'fourteen-hours',
    ask: [{ q: 'Did anybody see you in the backyards?' }],
    said: [
      { at: 'fourteen-hours', who: 'ada', text: 'Straight down the middle of the road and into the lake. No skid. No wobble.' },
      { at: 'toast', who: 'wren', text: "It counts us, you see. It doesn't like to be one short." },
      { at: 'three-gardens', who: 'wren', text: 'There are moths on all the *others*.' },
      { at: 'midnight-to-six', who: 'toby', text: 'I can see your lights.' },
    ],
    note: 'Wren eats more than Toby. Nobody tell Toby.',
    next: [
      {
        who: 'vic',
        text: 'That was a forty-dollar *jacket*.',
        scene: 'one-coat-hanger',
        level: () => station('day'),
        cast: [
          ['vic', [3.5, 0, 1.75], 0.7],
          ['dez', 'tableL'],
          ['wren', 'tableR'],
        ],
        cam: [[5.05, 1.6, 4.1], [3.55, 1.22, 1.9], 48],
        set: (_s, _w, a) => {
          a.vic.lookAt(a.dez);
          a.dez.lookAt(V(4.4, 0.8, 2.6));
          a.wren.lookAt(a.vic);
          a.vic.do('hips');
        },
      },
      {
        who: 'ray',
        text: "There's nobody *out* there.",
        scene: 'shoreline-road',
        level: () => shore('night'),
        cast: [['ray', [0.3, -6.0], 0]],
        set: (s, _w, a) => {
          a.ray.lookAt(V(-2, 0.6, 40));
          s.shot({ from: s.up(-2.3, -5.6, 1.5), look: s.up(0.85, -4.85, 1.5), fov: 38, dur: 60, hand: 0 });
        },
      },
      {
        who: 'dez',
        text: "What's four?",
        scene: 'one-coat-hanger',
        level: () => station('day'),
        cast: [
          ['wren', 'tableR'],
          ['dez', 'tableL'],
        ],
        set: (s, _w, a) => {
          a.dez.lookAt(a.wren);
          a.wren.lookAt(a.dez);
          s.two(a.dez, a.wren, { side: 1, dur: 60 });
        },
      },
    ],
  },
  3: {
    titles: 'have-you-seen-him',
    ask: [
      { q: 'Did you put his coat over him?', if: () => flag('gil.coat') === 'coat' },
      { q: 'Which windows did you leave out?', sc: 'have-you-seen-him' },
      { q: 'Did you pull out the third chair?' },
    ],
    said: [
      { at: 'one-coat-hanger', who: 'wren', text: 'Two. Warm lights lie.' },
      { at: 'three-bearings', who: 'june', text: "Ninety feet. It's right on top of the old church." },
      { at: 'on-the-line', who: 'ray', text: 'Where are the *moths*, Lin?' },
      { at: 'third-plate', who: 'ray', text: "And I think it *wasn't* her. And that's how it got her, too." },
    ],
    note: 'One antenna, sixty cents. One jacket, forty dollars. It works great.',
    next: [
      {
        who: 'toby',
        text: "I'm *not* going to eat the pie.",
        scene: 'somebody-elses-house',
        level: () => oldtown('deep'),
        cast: [['toby', 'lindkit']],
        set: (s, w, a) => {
          const y = w.at('lindkit').y,
            pie = prop('pie');
          pie.position.set(-12.45, y + 0.757, -23.32);
          w.scene.add(pie);
          a.toby.lookAt(pie.position);
          s.shot({ from: V(-11.72, y + 1.2, -22.3), look: V(-12.98, y + 0.98, -23.88), fov: 40, dur: 60, hand: 0 });
        },
      },
      { who: 'The screen', text: 'PLEASE REMOVE YOUR HATS', scene: 'same-projector', paint: hats },
      {
        who: 'ada',
        text: 'They all point the same way. *Down the road*.',
        scene: 'thirty-five-octobers',
        level: () => archive(),
        cast: [['ada', 'map']],
        set: (s, w, a) => {
          a.ada.lookAt(V(-7.4, 1.5, 1.2));
          const p = w.at('map');
          s.shot({ from: [p.x + 0.9, 1.6, p.z + 2.1], look: [p.x - 0.85, 1.45, p.z - 0.1], fov: 44, dur: 60, hand: 0 });
        },
      },
    ],
  },
  4: {
    titles: 'somebody-elses-house',
    ask: [{ q: 'Did you sit down?' }],
    said: [
      { at: 'somebody-elses-house', who: 'toby', text: "These people look nice. They all look like they're waiting for something." },
      { at: 'thirty-five-octobers', who: 'ada', text: "Every place somebody left their boots. I've been putting the pins in since 1976." },
      { at: 'grade-six', who: 'linnea', text: 'Hide, baby.' },
      { at: 'you-got-old', who: 'wren', text: 'I was so *worried* about you.' },
    ],
    note: 'Nobody at the archive was crying. It is dusty down there.',
    next: [
      {
        who: 'marcus',
        text: 'Did you check your grounds?',
        scene: 'forty-lanterns',
        level: () => house('evening'),
        cast: [
          ['dez', 'chairB'],
          ['marcus', 'chairC'],
        ],
        set: (s, _w, a) => {
          seat(s, a.dez, 'chairB');
          s.two(a.marcus, a.dez, { side: 1, dur: 60 });
        },
      },
      {
        who: 'dez',
        text: "He's going to be *so* mad.",
        scene: 'key-card',
        level: () => dam('inside'),
        cast: [['dez', 'entry']],
        cam: [[-17.1, 1.4, 0.85], [-19.5, 1.32, -0.12], 38],
        set: (_s, _w, a) => {
          a.dez.expr('worried');
          a.dez.do('torch');
        },
      },
      {
        who: 'dez',
        text: "That's not a bell. That's a *building*.",
        scene: 'man-with-the-clipboard',
        level: () => dam('shaft'),
        cast: [
          ['wren', [0.1, -8.6], 0],
          ['june', [-0.9, -9.4], 0],
          ['dez', [1.0, -9.6], 0],
        ],
        cam: [[0.35, 0.8, -13.6], [0, 2.5, 0], 50],
      },
    ],
  },
  5: {
    titles: 'forty-lanterns',
    ask: [{ q: 'How did you find out his mom’s birthday?', sc: 'forty-lanterns' }, { q: 'Did you ever let go of her hand?' }],
    said: [
      { at: 'key-card', who: 'dez', text: "He moved us seven hundred miles for this job, June. He's going to be *so* mad." },
      { at: 'man-with-the-clipboard', who: 'wren', text: "You're the man with the clipboard." },
      { at: 'the-sum', who: 'june', text: 'I sent *one* person off on their own this week.' },
      { at: 'seventy-yards', who: 'ada', text: "And I'm going to read you thirty-six *names*." },
    ],
    note: "Dad's truck has a heater. It has had one this whole time.",
    next: [
      {
        who: 'fern',
        text: 'Pie, honey.',
        scene: 'one-with-your-name-on-it',
        level: () => town('fest'),
        cast: [['fern', [-25.4, -13], -PI / 2]],
        set: (s, _w, a) => {
          a.fern.hold('pie', 'R');
          a.fern.do('offer');
          a.fern.expr('happy');
          a.fern.lookAt(s.up(-28, -12.6, 1.4));
          s.shot({ from: s.up(-27.5, -13.7, 1.48), look: s.up(-25.1, -12.8, 1.34), fov: 38, dur: 60, hand: 0 });
        },
      },
      {
        who: 'wren',
        text: "It's for *us*, isn't it? All this.",
        scene: 'live-for-once',
        level: () => town('fest'),
        cast: [
          ['wren', [-24, -12.4], PI / 2],
          ['june', [-24.4, -11.4], PI / 2],
        ],
        cam: [[-29.6, 1.9, -13.8], [8, 3.6, -11.8], 44],
      },
      {
        who: 'vic',
        text: "If you're standing under a lantern, look *up*.",
        scene: 'live-for-once',
        level: () => town('fest'),
        cast: [['vic', 'remote']],
        set: (s, _w, a) => {
          a.vic.hold('mic', 'R');
          a.vic.lookAt(V(a.vic.pos.x + 3, 4.6, a.vic.pos.z + 1));
          s.close(a.vic, { ang: 0.55, d: 1.25, dur: 60, fov: 38 });
        },
      },
    ],
  },
  6: {
    titles: 'a-small-room',
    ask: [{ q: 'What was the first thing you did as a dog?' }],
    said: [
      { at: 'live-for-once', who: 'posy', text: 'Not *that* one. The one that says my name.' },
      { at: 'quarter-moon', who: 'june', text: 'It hates a clean note. This place is *eight* of them.' },
      { at: 'tidy', who: 'wren', text: "I'm coming because I can *count*." },
      { at: 'very-small-dog', who: 'toby', text: "I didn't sit down, June." },
    ],
    note: 'Moose gets whatever he wants. From now on. Forever.',
    next: [
      {
        who: 'june',
        text: "It's a normal amount of nice.",
        scene: 'normal-amount-of-nice',
        level: () => house('home'),
        cast: [
          ['ray', 'stove', PI * 0.2],
          ['june', [-3.6, 0, -1.32], 0.6],
          ['vic', [-1.55, 0, -2.3], -0.4],
          ['dez', [-3.57, 0, -2.7], 0.3],
        ],
        cam: [[-1.75, 1.42, 0.75], [-2.85, 1.16, -2.3], 50],
        set: (_s, _w, a) => {
          const at = V(-1.75, 1.3, 0.9);
          for (const x of Object.values(a)) {
            x.lookAt(at);
            x.expr('happy');
          }
        },
      },
      {
        who: 'toby',
        text: "That's not even a good one of *me*.",
        scene: 'twenty-two-cents',
        level: () => town('day'),
        cast: [['toby', [-30.88, -16.35], -PI / 2]],
        set: (s, w, a) => {
          const p = s.up(-31.6, -16.3);
          pole(w, p, 0.62);
          a.toby.lookAt(V(p.x + 0.1, p.y + 1.3, p.z + 0.12));
          a.toby.do('hips');
          s.shot({ from: V(p.x + 1.0, p.y + 1.24, p.z + 2.3), look: V(p.x + 0.26, p.y + 1.2, p.z), fov: 40, dur: 60, hand: 0, dof: 0.4 });
        },
      },
      {
        who: 'ray',
        text: 'Clocks go back tonight.',
        scene: 'hour-nobody-counts',
        level: () => house('evening'),
        cast: [['ray', 'chairA']],
        /* every clock of the house on the kitchen table, and no two of them agree */
        set: (s, w, a) => {
          seat(s, a.ray, 'chairA');
          clock(w, [-3.3, 0.915, -1.92, 2.75], 8, 10, 0.145);
          clock(w, [-2.98, 0.83, -2.05, 2.3], 8, 13, 0.065, '#a8402c');
          clock(w, [-3.62, 0.84, -2.02, 3.3], 8, 4, 0.075, '#3f6a5c');
          a.ray.lookAt(V(-3.3, 0.9, -1.92));
          s.shot({ from: V(-2.75, 1.3, -3.15), look: V(-3.42, 1.05, -1.5), fov: 40, dur: 60, hand: 0 });
        },
      },
    ],
  },
  7: {
    titles: 'normal-amount-of-nice',
    ask: [{ q: 'How long did you wait before you said yes?' }],
    said: [
      { at: 'normal-amount-of-nice', who: 'toby', text: "She wasn't lost. She was looking for *our light*." },
      { at: 'under-the-blanket', who: 'ada', text: 'I could have gone and looked. It was *thirty yards*.' },
      { at: 'hour-nobody-counts', who: 'vale', text: 'For one hour, Miss Maki, nobody is being *counted*.' },
      { at: 'by-the-door', who: 'ray', text: "It stays on till everybody's home." },
    ],
    note: 'Dad set the clocks back. Then he set the oven back. Then he sat down.',
    next: [
      {
        who: 'ray',
        text: "Four's a *fish*.",
        scene: 'thirty-yards',
        level: () => shore('night'),
        cast: [
          ['ada', [1.05, -9.3], -0.7],
          ['june', [-1.15, -9.0], 0.95],
          ['ray', [0.1, -8.1], PI],
        ],
        set: (s, _w, a) => {
          a.ray.lookAt(a.june);
          a.ada.lookAt(a.ray);
          a.june.lookAt(a.ray);
          a.ray.do('pull');
          cable(
            s,
            () => V(0.1, a.ray.pos.y + 1.0, -8.3),
            () => V(0.6, 0.02, 9),
            { r: 0.013, sag: 0.7, c: '#b9a67e' },
          );
          s.shot({ from: s.up(-1.75, -11.9, 1.62), look: s.up(0.05, -8.6, 1.34), fov: 38, dur: 60, hand: 0 });
        },
      },
      {
        who: 'dez',
        text: 'Nobody has turned this on since 1951.',
        scene: 'somebody-wrote-sorry',
        level: () => station('final'),
        cast: [['dez', 'parts', PI / 2]],
        cam: [[1.5, 1.62, -3.9], [2.95, 1.25, -1.6], 46],
        set: (_s, w, a) => {
          a.dez.put(3.0, 0, -2.45, 0);
          a.dez.hold('torch', 'R', 'torch');
          a.dez.lookAt(w.at('breaker').setY(1.4));
        },
      },
      {
        who: 'vic',
        text: 'It is one o’clock in the morning. *Again*.',
        scene: 'if-you-can-hear-this',
        level: () => station('final'),
        cast: [['vic', 'chair', 0]],
        cam: [[0.6, 1.5, 5.3], [0.05, 1.25, 3.1], 38],
        set: (s, w, a) => {
          seat(s, a.vic, 'chair');
          if (w.obj.onair) w.obj.onair.on = true;
        },
      },
    ],
  },
  8: {
    titles: 'thirty-yards',
    ask: [{ q: 'Did you let go?', sc: 'on-the-rope' }, { q: 'How long did you leave the light on?' }],
    said: [
      { at: 'thirty-yards', who: 'vic', text: 'It is one o’clock in the morning. *Again*.' },
      { at: 'somebody-wrote-sorry', who: 'marcus', text: 'I am *so* mad. Nine. Eight. Did you check your grounds?' },
      { at: 'if-you-can-hear-this', who: 'dez', text: "That's everybody. That's the whole *shoreline*." },
      { at: 'goodnight-again', who: 'wren', text: 'I was in the back the *whole* time.' },
    ],
    note: 'Both sides full. I need another tape.',
    /* there is no next time after the last one. These stand under "Any time": the town goes on without you, and would like to see you */
    next: [
      {
        who: 'toby',
        text: 'Is it on? Is it on *now?*',
        scene: 'road-into-the-lake',
        level: () => shore('gold'),
        cast: [
          ['toby', [0.3, -7.2], 0.5],
          ['june', [1.5, -6.4], -1.2],
        ],
        set: (s, _w, a) => {
          a.toby.lookAt(a.june);
          a.june.lookAt(a.toby);
          s.two(a.toby, a.june, { side: -1, dur: 60 });
        },
      },
      {
        who: 'fern',
        text: 'I kept you one.',
        scene: 'three-dollars',
        level: () => town('day'),
        cast: [['fern', [-34.4, -16.6], 0]],
        set: (s, _w, a) => {
          a.fern.hold('pie', 'R');
          a.fern.do('offer');
          s.close(a.fern, { ang: 0.4, d: 1.7, dur: 60, fov: 38 });
        },
      },
      {
        who: 'ray',
        text: 'You can come in, you know.',
        scene: 'everybodys-home',
        level: () => house('dawn'),
        cast: [['ray', [0.6, 0, 4.7], 0]],
        cam: [[1.55, 1.5, 7.5], [0.72, 1.46, 4.6], 38],
      },
    ],
  },
};
/** names of the side stories (`advance('koski', 1)` in src/play/state.ts), as June would write them after "You helped" */
export const HELPED: Record<string, string> = {
  koski: 'Mr. Koski',
  fern: 'Fern',
  pelto: 'Wally and Tina',
  gil: 'Deputy Gil',
  dunn: 'Posy and her mom',
  vic: "Vic's insomniacs",
  brandt: 'Mr. Brandt',
  aho: 'the Aho sisters',
  peltier: 'Mr. Peltier',
  whitlock: 'the Whitlocks',
  tierney: 'Della with the red coat',
};

// ---- the credits
/** Somebody in the credits: id (src/play/folk), name, one thing about them a week later, and what it says instead if the player has helped them */
export type Credit = [id: string, name: string, now: string, helped?: string];
/** everybody one can meet in Marrow, by the picture they stand beside. One thing each, and it is small and good */
export const TOWNSPEOPLE: Record<'shore' | 'air' | 'dam' | 'main', { head: string; who: Credit[] }> = {
  shore: {
    head: 'Shoreline Road',
    who: [
      ['brandt', 'Otto Brandt', 'Left a light on. All of them, in fact', 'Twelve cents a night. Says it is worth it'],
      ['koski', 'Tauno Koski', 'Sleeps through', 'Has a lamp in his window'],
      ['helmi', 'Helmi Aho', 'Said it'],
      ['lempi', 'Lempi Aho', 'Said it first'],
      ['peltier', 'Armand Peltier', 'Turned back forty clocks', 'Kept the sign'],
      ['luc', 'Luc Peltier', 'Son'],
      ['children', 'Bea, Carla, Denny, Eino, Ruthie and Sam', 'Allowed out after dark again'],
      ['dunn', 'Mrs. Dunn', 'Nurse. Up at three, off at seven', 'Found the right hands for that bag'],
      ['posy', 'Posy Dunn', 'Waved. Somebody waved back'],
      ['nora', 'Nora Laine', 'Wrote the front page twice'],
      ['arlo', 'Arlo Laine', 'Sold out by seven'],
      ['lund', 'Captain Lund', 'Four rowboats. All four are back'],
      ['rose', 'Rose Tervo', 'Took the wreath down'],
    ],
  },
  air: {
    head: 'Midnight to six',
    who: [
      ['lou', 'Luisa “Lou” Zanetti', 'Ask about her knee'],
      ['vera', 'Vera Niemi', 'Crossing guard. Also Windrow'],
      ['gil', 'Deputy Gil Arsenault', "The other half of Marrow's police", 'Went camping'],
      ['reino', 'Reino Aho', 'The mail, in shorts. In November'],
      ['ostrander', 'Mr. Ostrander', 'Says it was a very good diorama'],
      ['mayor', 'Mayor Dwight Hale', 'Had a speech. Did not give it'],
    ],
  },
  dam: {
    head: 'Up at the dam',
    who: [
      ['marcus', 'Marcus Whitlock', 'Checked it twice. It is fine', 'Checked it twice. It is fine'],
      ['lorraine', 'Lorraine Whitlock', 'Forty lanterns, one jacket'],
      ['vale', 'Dr. Conrad Vale', 'Has stopped counting'],
      ['ochoa', 'Pete Ochoa', 'Half the Navy'],
      ['krug', 'Lyle Krug', 'The other half'],
      ['swede', 'Swede Moen', 'Is Norwegian'],
    ],
  },
  main: {
    head: 'Main Street',
    who: [
      ['fern', 'Fern', 'Packs four', 'Packs four. It comes out right'],
      ['wally', 'Wally Pelto', 'One big screen, lit', 'Lit the big screen. Tina brought the film'],
      ['tina', 'Tina Pelto', 'Has forgiven one customer'],
      ['ines', 'Ines Ruiz', 'Found the E'],
      ['marisol', 'Marisol Ruiz', 'Passed algebra'],
      ['tomas', 'Tomás Ruiz', 'In focus since 1952'],
      ['toivo', 'Toivo Rautio', 'Two chairs, both taken'],
      ['urho', 'Urho Rinne', 'Won the argument. Nobody knows which'],
      ['della', 'Della Savela', "Has a drawer of other people's keys", 'One red coat went home'],
      ['kivela', 'Hilda Kivela', 'The pumpkin took second'],
      ['arvo', 'Arvo Kivela', 'Sold the last light bulb'],
      ['onni', 'Onni Salmela', 'Tried the new one. It works'],
      ['corinne', 'Corinne Gagnon', 'Bought an accordion. Will not discuss it'],
      ['dot', 'Dot Beaudry', 'Six lanes. The seventh is a joke'],
      ['curtis', 'Curtis Beaudry', 'Change for a dollar'],
      ['kyle', 'Kyle', 'Turns out he has a face'],
      ['connie', 'Connie Lund', 'Asked him'],
      ['nettie', 'Nettie Pascoe', 'Gets the change wrong, on purpose'],
      ['tess', 'Tess Abad', 'Came for two years. Is staying'],
      ['aalto', 'Dr. Saimi Aalto', 'Can still hear taffy'],
      ['duane', 'Duane', 'Loon. Was on the lawn the whole time'],
    ],
  },
};
/** the seven who were played, and the one who was followed */
export const PLAYED: Credit[] = [
  ['june', 'June Maki', ''],
  ['toby', 'Toby Maki', ''],
  ['dez', 'Dez Whitlock', ''],
  ['vic', 'Vic Sorensen', ''],
  ['ada', 'Chief Ada Virtanen', ''],
  ['wren', 'Wren Calloway', ''],
  ['ray', 'Ray Maki', ''],
  ['moose', 'and Moose', ''],
];
/** what it is made of. Nobody is named here who is not real */
export const MADE = [
  'An original story. Town, people, songs, voices and moths were made for this game, from nothing.',
  'Built on three.js. Lettered in Caprasimo, Overpass, Permanent Marker and Courier Prime.',
];
export const LAST = 'For anybody who ever left one on.';

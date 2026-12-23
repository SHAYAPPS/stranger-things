// The knobs on the front of June's tape deck: faders and piano keys. The settings are made of them (settings.ts), and so is
// the plate on the first screen with the four things that decide whether somebody can play at all.
import './comfort.css';
import { settings, saveSettings, store } from '../core/engine';
import { A } from '../core/audio';
import { h, fmt } from './dom';
import { ui } from './ui';
const s: any = settings;
/** remember it and put it into effect */
export const put = (k: string, v: any) => {
  s[k] = v;
  saveSettings();
  ui.apply();
};
/** somebody who has never been here: what their computer already knows about them is a better guess than ours. Every one can be changed */
export function guess() {
  if (Object.keys(store.get('settings', {})).length) return;
  const wants = (q: string) => matchMedia(q).matches;
  if (wants('(prefers-reduced-motion: reduce)')) Object.assign(settings, { shake: 0.3, sway: 0, flash: false });
  if (wants('(prefers-contrast: more)')) settings.plate = 'solid';
}
interface RowO {
  /** a small line under the name */
  note?: string;
  /** called after every change */
  then?: (v: any) => void;
  cls?: string;
}
/** "We are two", a small switch: every change of the person you play waits until the computer has changed hands */
export const pair = () => {
  const b: HTMLButtonElement = h(
    'button',
    {
      type: 'button',
      class: 'two',
      role: 'switch',
      'aria-checked': s.two ? 'true' : 'false',
      title: 'Whenever you become somebody else, it waits until the other one has the keys',
      onclick: () => {
        put('two', !s.two);
        b.setAttribute('aria-checked', s.two ? 'true' : 'false');
        A.unlock();
        ui.snd(s.two ? 'uiok' : 'uiback');
      },
    },
    h('i', { 'aria-hidden': 'true' }),
    'We are two',
  );
  return b;
};
let n = 0;
const row = (name: HTMLElement, o: RowO, ctl: HTMLElement) => h('div', { class: 'frow ' + (o.cls || '') }, name, ctl);
const words = (tag: 'label' | 'span', a: any, label: string, note?: string) =>
  h(tag, { class: 'nm', ...a }, label, note ? h('small', { html: fmt(note) }) : null);
/** a fader for a number in the settings */
export function fader(k: string, label: string, a: number, b: number, st: number, o: RowO = {}) {
  const id = `set-${k}-${++n}`,
    I = h('input', { id, type: 'range', min: a, max: b, step: st, value: s[k] }) as HTMLInputElement,
    show = () => I.style.setProperty('--at', String((+I.value - a) / (b - a)));
  I.oninput = () => {
    show();
    put(k, +I.value);
    o.then?.(+I.value);
  };
  show();
  return row(words('label', { for: id }, label, o.note), o, h('span', { class: 'fad' }, I));
}
/** piano keys: one of them stays down */
export function keys(k: string, label: string, opts: [any, string][], o: RowO = {}) {
  const id = `set-${k}-${++n}`,
    d = h('div', { class: 'pno', role: 'radiogroup', 'aria-labelledby': id }),
    is = (v: any) => s[k] === v || (v === false && !s[k]);
  for (const [v, t] of opts)
    d.append(
      h(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': is(v) ? 'true' : 'false',
          onclick: () => {
            [...d.children].forEach((b, i) => b.setAttribute('aria-checked', opts[i][0] === v ? 'true' : 'false'));
            A.unlock();
            ui.snd('uiok');
            put(k, v);
            o.then?.(v);
          },
        },
        t,
      ),
    );
  return row(words('span', { id }, label, o.note), o, d);
}
/** the plate everything is screwed to */
export const plate = (cls: string, ...k: (HTMLElement | null)[]) =>
  h('div', { class: 'facia ' + cls }, h('i', { class: 'scr', 'aria-hidden': 'true' }), ...k);
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** a bell to set the loudness by */
export const bell = () => ui.snd('bell', { v: 0.55 });
/** a name plate as dark as the darkest thing that matters: what the shader of the picture (core/post.ts) makes of a dark gray */
function brightness() {
  const dim = (b: number) => Math.round(255 * Math.pow(0.0152 * (0.55 + 0.45 * b), 1 / (2.2 * (0.45 + 0.55 * b)))),
    r = fader('bright', 'Brightness', 0.7, 1.5, 0.05, { note: 'Just enough to read *The Makis*', then: () => show() }),
    name = r.querySelector<HTMLElement>('small i')!,
    show = () => (name.style.color = `rgb(${dim(s.bright)}, ${dim(s.bright)}, ${dim(s.bright)})`);
  show();
  return r;
}
/**
 * Loudness, brightness, how big the words are, how scary it may get. The same four rows stand on the first screen and on the first page of the
 * settings. `say`: somebody is there who can show how big
 */
export function four(say?: () => void) {
  /* the letters on the keys are as big as the words will be */
  const size = keys(
    'subs',
    'Words',
    [
      [1, 'Aa'],
      [1.25, 'Aa'],
      [1.55, 'Aa'],
    ],
    { cls: 'aa', note: 'How big we talk.', then: say },
  );
  size.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-label', ['Regular', 'Large', 'Huge'][i]));
  let t = 0;
  return [
    fader('loud', 'Loudness', 0, 1, 0.05, {
      note: apple() ? 'Hear the bell? If not: the switch on its side.' : 'Hear the bell?',
      then: () => {
        const now = performance.now();
        if (now - t > 420) bell();
        t = now;
      },
    }),
    brightness(),
    size,
    keys('story', 'The scary parts', [
      [false, 'can catch me'],
      [true, 'can only scare me'],
    ]),
  ];
}

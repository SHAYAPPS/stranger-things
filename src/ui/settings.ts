// The settings: the front of June's tape deck, with four keys at the top. Every change is seen or heard at once, because the scene
// stays where it is, on the right.
import './settings.css';
import { E, saveSettings, settings } from '../core/engine';
import { A } from '../core/audio';
import { isTouch } from '../core/util';
import { fader, four, keys, plate } from './comfort';
import { h } from './dom';
import { ui, type Menu } from './ui';
export type Page = 'comfort' | 'sound' | 'controls' | 'picture';
const PAGES: [Page, string][] = [
  ['comfort', 'Comfort'],
  ['sound', 'Sound'],
  ['controls', 'Controls'],
  ['picture', 'Picture'],
];
/** what an action is called on the list of keys, in the order somebody looks for them */
const ACTIONS: [string, string][] = [
  ['forward', 'Walk'],
  ['back', 'Walk back'],
  ['stepL', 'Step left'],
  ['stepR', 'Step right'],
  ['turnL', 'Look left'],
  ['turnR', 'Look right'],
  ['use', 'Use, talk, hide'],
  ['run', 'Run'],
  ['crouch', 'Duck'],
  ['light', 'Flashlight'],
  ['act', 'Bell, brake, and so on'],
  ['alt', 'Send a moth'],
  ['talk', 'Radio'],
  ['skip', 'Skip (hold it)'],
  ['pause', 'Pause'],
];
/** the quality this page was opened with: another one needs a new page */
const loaded = settings.quality;
const row = (label: string, note: string, ctl: HTMLElement) =>
  h('div', { class: 'frow' }, h('span', { class: 'nm' }, label, note ? h('small', {}, note) : null), ctl);
const button = (label: string, f: (b: HTMLButtonElement) => void) => {
  const b: HTMLButtonElement = h('button', { type: 'button', class: 'push', onclick: () => (ui.snd('uiok'), f(b)) }, label);
  return b;
};
/** two keys for everything. Press one, then press the key you want there */
function keyTable(): HTMLElement[] {
  const i = E.input as any,
    box = h('div', { class: 'keytab' });
  const draw = (lit: string[] = []) => {
    box.innerHTML = '';
    for (const [b, t] of ACTIONS) {
      if (!i.keys[b]) continue;
      box.append(
        h(
          'div',
          { class: 'krow' + (lit.includes(b) ? ' lit' : '') },
          h('span', {}, t),
          ...[0, 1].map((k) => {
            const c = i.keys[b][k],
              B: HTMLButtonElement = h(
                'button',
                { type: 'button', 'data-k': b + k, 'aria-label': `${t}: ${i.cap(c) || 'nothing'}`, onclick: () => listen(b, k, B) },
                h('kbd', {}, i.cap(c) || ''),
              ) as any;
            return B;
          }),
        ),
      );
    }
  };
  let off: (() => void) | null = null;
  const listen = (b: string, k: number, B: HTMLButtonElement) => {
    off?.();
    ui.snd('ui');
    B.classList.add('wait');
    B.innerHTML = '<em>Press the new key</em>';
    const on = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const was = e.code === 'Escape' ? false : i.bind(b, k, e.code);
      off?.();
      if (was === false) ui.snd(e.code === 'Escape' ? 'uiback' : 'uino');
      else {
        settings.keys = JSON.parse(JSON.stringify(i.keys));
        saveSettings();
        ui.snd('check', { v: 0.5 });
      }
      draw(was === false ? [] : [b, was].filter(Boolean));
      box.querySelector<HTMLElement>(`[data-k="${b + k}"]`)?.focus();
    };
    const away = (e: Event) => {
      if (e.target instanceof Node && B.contains(e.target)) return;
      off?.();
      draw();
    };
    off = () => {
      off = null;
      removeEventListener('keydown', on, true);
      removeEventListener('pointerdown', away, true);
      /* the key that has just been given away is not a press on the button */
      i.letGo?.();
      i.hit.clear();
    };
    addEventListener('keydown', on, true);
    addEventListener('pointerdown', away, true);
  };
  draw();
  return [
    h('h3', {}, 'Keys'),
    box,
    row(
      'All keys',
      'If you want them back the way they were.',
      button('As they were', () => {
        settings.keys = {};
        saveSettings();
        i.load({});
        draw();
      }),
    ),
  ];
}
const PAGE: Record<Page, () => (HTMLElement | null)[]> = {
  comfort: () => [
    ...four(),
    keys(
      'plate',
      'Behind the words',
      [
        ['soft', 'glass'],
        ['solid', 'solid'],
        ['none', 'nothing'],
      ],
      { note: 'What stands behind everything that is said.' },
    ),
    keys('stay', 'Words stay', [
      [1, 'as usual'],
      [1.3, 'longer'],
      [1.6, 'longest'],
    ]),
    keys(
      'captions',
      'Words for sounds',
      [
        [false, 'off'],
        [true, 'on'],
      ],
      { note: '[a bell, behind you]', then: (v) => v && ui.caption('a bell') },
    ),
    keys(
      'flash',
      'Flashes',
      [
        [true, 'as they are'],
        [false, 'soft'],
      ],
      { note: 'Soft: no white flashes, no flickering lamps.' },
    ),
    fader('shake', 'Camera shake', 0, 1, 0.1),
    fader('sway', 'Camera sway', 0, 1, 0.1, { note: 'All the way to the left it stands like on a tripod.' }),
    keys(
      'press',
      'Things you hold',
      [
        [false, 'hold'],
        [true, 'one press'],
      ],
      { note: 'Valves, ropes, heavy switches.' },
    ),
    keys(
      'pattern',
      'Danger shows as',
      [
        [false, 'color'],
        [true, 'a pattern too'],
      ],
      { note: 'The edge of the picture when it is close.' },
    ),
    keys(
      'two',
      'Players',
      [
        [false, 'just me'],
        [true, 'we are two'],
      ],
      { note: 'It waits whenever you become somebody else.' },
    ),
    keys('unlock', 'Episodes', [
      [false, 'as you go'],
      [true, 'all open'],
    ]),
  ],
  sound: () => [
    four()[0],
    fader('music', 'Music', 0, 1, 0.05),
    fader('sfx', 'The world', 0, 1, 0.05, { then: () => ui.snd('door', { v: 0.6 }) }),
    fader('voice', 'Voices', 0, 1, 0.05),
    keys(
      'spoken',
      'People',
      [
        [false, 'murmur'],
        [true, 'read aloud'],
      ],
      { note: 'Reading aloud uses the voices of this device.' },
    ),
  ],
  controls: () => {
    const i = E.input as any,
      touch = isTouch();
    return [
      fader('sens', 'Look speed', 0.3, 2.5, 0.05),
      keys('invY', 'Up and down', [
        [false, 'as usual'],
        [true, 'turned round'],
      ]),
      !touch && i.runs !== undefined
        ? keys(
            'run',
            'Running',
            [
              ['both', 'hold or tap'],
              ['hold', 'hold'],
              ['tap', 'tap'],
            ],
            { note: 'Tap: you keep running until you stop.' },
          )
        : null,
      (settings as any).follow === undefined
        ? null
        : keys(
            'follow',
            'The view',
            [
              [true, 'follows'],
              [false, 'stays'],
            ],
            { note: 'Walk on without looking around, and it swings round behind you.' },
          ),
      keys(
        'buzz',
        'Knocks in the hand',
        [
          [true, 'on'],
          [false, 'off'],
        ],
        { note: 'On phones and pads that can do it.' },
      ),
      row(
        'First lessons',
        'What the keys do, one at a time, while you play.',
        button('Show them again', (b) => {
          ui.lessons.forget();
          b.textContent = 'They will come';
        }),
      ),
      ...(!touch && i.bind ? keyTable() : []),
    ];
  },
  picture: () => {
    const wrong: string[] = (window as any).__wrong || [],
      now = button('Load again now', () => location.reload());
    now.hidden = settings.quality === loaded;
    const q = keys(
      'quality',
      'Quality',
      [
        ['auto', 'auto'],
        ['low', 'low'],
        ['medium', 'mid'],
        ['high', 'high'],
        ['ultra', 'ultra'],
      ],
      { note: 'Lower is quicker. The page has to be loaded again for it.', cls: 'wide', then: (v) => (now.hidden = v === loaded) },
    );
    return [
      four()[1],
      fader('fov', 'Width of view', 45, 75, 1, { note: 'How much you see while you walk.' }),
      q,
      now,
      keys('grain', 'Film grain', [
        [true, 'on'],
        [false, 'off'],
      ]),
      'tape' in E.post
        ? keys(
            'tape',
            'Old tape',
            [
              [false, 'off'],
              [true, 'on'],
            ],
            { note: 'As if somebody had recorded it off television.' },
          )
        : null,
      document.fullscreenEnabled
        ? row(
            'Full screen',
            '',
            button(document.fullscreenElement ? 'Back to the window' : 'Fill the screen', (b) => {
              const f = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
              f.then(() => (b.textContent = document.fullscreenElement ? 'Back to the window' : 'Fill the screen')).catch(
                () => (b.textContent = 'Not in this window'),
              );
            }),
          )
        : null,
      row(
        'For whoever made this',
        wrong.length ? `The last ${wrong.length === 1 ? 'thing' : wrong.length + ' things'} that went wrong.` : 'Nothing has gone wrong so far.',
        wrong.length
          ? button('Copy it', (b) => {
              const t = [navigator.userAgent, `${innerWidth} x ${innerHeight}, ${settings.quality}`, ...wrong].join('\n\n');
              const fallback = () => {
                const a = h('textarea', { class: 'copy', readonly: true }, t);
                b.replaceWith(a);
                a.select();
              };
              if (!navigator.clipboard?.writeText) return fallback();
              navigator.clipboard.writeText(t).then(() => (b.textContent = 'Copied'), fallback);
            })
          : h('span', { class: 'fine' }, 'Thank you.'),
      ),
    ];
  },
};
let last: Page = 'comfort';
export function settingsMenu(page: Page = last): Menu {
  const body = h('div', { class: 'rows' }),
    tabs = h('div', { class: 'tabs', role: 'tablist' }),
    el = h(
      'div',
      { class: 'panel side' },
      plate(
        'setup',
        h('h2', {}, 'Settings'),
        tabs,
        body,
        h('div', { class: 'foot' }, h('button', { type: 'button', class: 'push done', onclick: () => (ui.snd('uiok'), ui.back()) }, 'Done')),
      ),
    );
  const show = (p: Page, first = false) => {
    last = p;
    body.innerHTML = '';
    body.append(...(PAGE[p]().filter(Boolean) as HTMLElement[]));
    body.scrollTop = 0;
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-selected', PAGES[i][0] === p ? 'true' : 'false'));
    if (first) body.querySelector('input,button')?.setAttribute('data-first', '');
    else A.unlock();
  };
  for (const [p, t] of PAGES)
    tabs.append(
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          onclick: () => {
            ui.snd('tab');
            show(p);
          },
        },
        t,
      ),
    );
  show(page, true);
  return {
    el,
    /** the shoulder buttons of a pad */
    turn(d) {
      const n = PAGES[(PAGES.findIndex((q) => q[0] === last) + d + PAGES.length) % PAGES.length][0];
      ui.snd('tab');
      show(n);
      body.querySelector<HTMLElement>('input,button')?.focus({ preventScroll: true });
    },
  };
}

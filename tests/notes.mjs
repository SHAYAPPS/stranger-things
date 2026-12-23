// Reads the music instead of playing it: writes down every note of every cue and every song and looks for wrong ones. No browser, no waiting, three seconds.
// Two notes rub when they are held together a semitone (or an octave and a semitone) apart. Where that is meant (danger, the wrong bell), the cue is in MEANT.
// node tests/notes.mjs [sad,town,linnea]       LONG=0.3 shows shorter ones too, passing notes mostly
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'vite';
const root = fileURLToPath(new URL('..', import.meta.url)),
  only = process.argv[2]?.split(','),
  long = +(process.env.LONG || 0.7),
  MEANT = 'dread deep drowned chase next supper sneak fright caught wrong'.split(' ');
// ---- the music, without the game around it
Object.assign(globalThis, { window: globalThis, location: { search: '?bot=1' }, localStorage: { getItem: () => null, setItem() {} } });
globalThis.document = { addEventListener() {}, createElement: () => ({ getContext: () => null, style: {} }) };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const src = (f) => JSON.stringify(join(root, 'src/core', f)),
  dir = mkdtempSync(join(tmpdir(), 'notes-')),
  code = [
    `import ${src('engine.ts')};`,
    ...['cue', 'cues', 'places', 'titles', 'theory', 'band', 'desk', 'styles', 'neighbors'].map((f) => `export * from ${src(`music/${f}.ts`)};`),
    `export { SONGS } from ${src('songs.ts')};`,
  ].join('\n');
writeFileSync(join(dir, 'entry.ts'), code);
await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    outDir: join(dir, 'out'),
    minify: false,
    target: 'esnext',
    lib: { entry: join(dir, 'entry.ts'), formats: ['es'], fileName: () => 'notes.mjs' },
  },
});
const { Stage, CUES, PLACES, TITLES, HITS, remembered, Band, Desk, STYLES, NEIGHBORS, SONGS, bars, line, beside } = await import(
  pathToFileURL(join(dir, 'out/notes.mjs')).href
);
rmSync(dir, { recursive: true, force: true });
// ---- how to say it
const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  name = (m) => N[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1),
  chord = (c) => N[c.r] + (c.min ? 'm' : '') + (c.q.length > 3 ? '+' : '') + (c.b === c.r ? '' : '/' + N[c.b]);
let bad = 0;
/** what is struck dies away by itself, however long it is written */
const RING = {
  felt: 1.6,
  piano: 1.6,
  celesta: 1.2,
  kantele: 1.4,
  glass: 1.4,
  glock: 1.2,
  guitar: 1.4,
  pluck: 1.4,
  pizz: 0.5,
  tines: 1.8,
  bass: 1.6,
  chime: 1.4,
  bell: 3,
};
/** notes [{ who, t, m, d }] that rub for longer than `long` seconds; `where(t)` names the place */
const rubs = (l, where) => {
  const o = new Map();
  l = l.map((e) => ({ ...e, e: e.t + Math.min(e.d, RING[e.who] ?? 99) })).sort((a, b) => a.t - b.t);
  l.forEach((a, i) => {
    for (let j = i + 1; j < l.length && l[j].t < a.e; j++) {
      const b = l[j],
        s = Math.min(a.e, b.e) - b.t,
        k = `${where(b.t)}: ${a.who} ${name(a.m)} and ${b.who} ${name(b.m)}`;
      if (s >= long && [1, 13].includes(Math.abs(a.m - b.m)) && s > (o.get(k) ?? 0)) o.set(k, s);
    }
  });
  return [...o].sort((a, b) => b[1] - a[1]);
};
/** long notes of a tune a semitone above a note of their chord: the ear takes them for mistakes */
const leans = (tune, ch, beats, up = 0) =>
  !tune
    ? []
    : line(tune).flatMap((n) => {
        const t = n.t - up,
          cs = bars(ch)[Math.floor(t / beats + 1e-6)],
          c = cs?.[Math.floor((((t / beats) % 1) + 1e-6) * cs.length)],
          has = (m) => c.q.some((q) => (c.r + q) % 12 === m % 12);
        return !c || t < 0 || n.d < 1.5 || has(n.m) || !has(n.m + 11)
          ? []
          : [`bar ${Math.floor(t / beats) + 1}: ${name(n.m)} is held over ${chord(c)}`];
      });
const tell = (what, notes, l, meant) => {
  if (!meant) bad += l.length;
  console.log(
    `${what.padEnd(18)} ${String(notes).padStart(4)} notes${l.length ? (meant ? `, rubs ${l.length} times, and is meant to` : `  <<${l.length} RUB>>`) : ''}`,
  );
  if (!meant) for (const x of l.slice(0, 8)) console.log('     ' + x);
};
// ---- the score: one visit of every cue, without danger
const all = { ...CUES, ...PLACES, ...TITLES },
  /* and as a memory of last week, on a tired piano */
  memory = Object.entries({ ...CUES, ...PLACES })
    .filter(([, q]) => q.tune)
    .map(([n, q]) => [`(${n})`, remembered(q)]);
for (const [n, q] of [...Object.entries(all), ...memory]) {
  if (only && !only.includes(n.replace(/[()]/g, ''))) continue;
  const S = new Stage(null, null, null, n, q, { at: 0, seed: 1 }),
    write = S.write,
    at = [],
    l = [];
  S.write = function () {
    at.push([this.at, this.plan[this.i]]);
    write.call(this);
  };
  S.sound = (e) => e.who && (!e.l || S.layer(e.l) > 0.3) && l.push(e);
  for (let t = 0; t < 200 && S.visit === 0 && S.state !== 'rest' && S.state !== 'over'; t += 0.05) S.tick(t, 2.5, 0);
  const where = (t) => {
    const s = (at.findLast((x) => x[0] <= t + 0.03) ?? at[0])[1];
    return `${s.sec}${s.turn > 1 ? ` (${s.turn})` : ''} bar ${s.n + 1}, ${s.ch.map(chord).join(' ')}`;
  };
  tell(
    'cue ' + n,
    l.length,
    [
      ...Object.entries(q.tune ?? {}).flatMap(([s, t]) => leans(t, q.ch[s] ?? q.ch[s.replace(/\d+$/, '')], q.beats).map((x) => `${s} ${x}`)),
      ...rubs(l, where).map(([k, s]) => `${k} for ${s.toFixed(1)} s`),
    ],
    MEANT.includes(n.replace(/[()]/g, '')),
  );
}
for (const [n, h] of Object.entries(HITS))
  if (!only || only.includes(n))
    tell(
      'hit ' + n,
      h.notes.length,
      rubs(
        h.notes.map(([who, t, m, d]) => ({ who, t, m, d })),
        (t) => `at ${t.toFixed(1)}`,
      ).map(([k, s]) => `${k} for ${s.toFixed(1)} s`),
      MEANT.includes(n),
    );
// ---- the songs: every part by its own band, and Linnea's refrain by everybody on the porches. The instruments only write down what they are given
let page = [];
const nothing = () =>
    new Proxy(function () {}, {
      get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing()),
      set: () => true,
      apply: nothing,
      construct: nothing,
    }),
  c = new Proxy(
    { sampleRate: 22050, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n), copyToChannel() {} }) },
    { get: (o, k) => o[k] ?? nothing },
  );
for (const w of 'pluck bass piano tines chime glock saws accordion pipes brass recorder whistle pulse strings power'.split(' '))
  Desk.prototype[w] = () => (t, m, d) => page.push({ who: w, t, m, d });
Desk.prototype.sample = () => {};
Band.prototype.choir = function* (_, _v, who) {
  const { vox, ph } = this.P,
    l = this.tune(vox);
  if (!vox || !ph) return;
  const w = ph.split(/\s+/).filter((x) => x && x !== '/').length;
  if (w !== l.length) throw new Error(`${this.S.title}: ${l.length} notes, ${w} syllables`);
  for (const o of who)
    for (const n of l)
      page.push({ who: 'voice', t: this.T(n.t), m: (o.part ? beside(this.at(n.t), n.m, o.part) : n.m) + 12 * (o.oct ?? 0), d: this.sec(n) });
};
const play = (id, p, by) => {
  const S = SONGS[id],
    P = S.parts[p],
    B = new Band(c, S, P);
  page = [];
  for (const _ of STYLES[by ?? S.style](B));
  const where = (t) => {
    const b = (t - B.head) / B.spb + 0.02;
    return `${p} bar ${Math.floor(b / S.beats) + 1}, ${chord(B.at(b))}`;
  };
  return [page.length, rubs(page, where).map(([k, s]) => `${k} for ${s.toFixed(1)} s`)];
};
for (const [id, S] of Object.entries(SONGS)) {
  if (only && !only.includes(id)) continue;
  let n = 0;
  const l = [];
  for (const p of new Set(S.form.split(' '))) {
    const P = S.parts[p];
    for (const w of ['vox', 'lead']) l.push(...leans(P[w], P.ch, S.beats, w === 'vox' ? P.up : 0).map((x) => `${p} ${x}`));
    if (S.style === 'cabinet') continue;
    const [k, r] = play(id, p);
    n += k;
    l.push(...r);
  }
  tell('song ' + id, n || Object.values(S.parts).reduce((a, P) => a + (P.lead ? line(P.lead).length : 0), 0), l);
}
if (!only || only.includes('linnea')) for (const by in NEIGHBORS) tell('  on a porch: ' + by, ...play('linnea', 'C', by));
console.log(bad ? `${bad} places to look at` : 'no wrong notes');
process.exit(bad ? 1 : 0);

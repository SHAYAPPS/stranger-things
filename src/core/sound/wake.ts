// The first press. Browsers let nobody make a sound before a finger or a key has said so, and phones have a few rules of their own.
/** iPhones and iPads: the switch at the side makes music players no quieter, and a game that is mostly sound wants to be treated like one */
export function player() {
  const n = navigator as any;
  if (n.audioSession) {
    try {
      n.audioSession.type = 'playback';
    } catch {
      /* then not */
    }
    return;
  }
  if (!/iP(hone|ad|od)/.test(n.userAgent) && !(n.platform === 'MacIntel' && n.maxTouchPoints > 1)) return;
  /* older ones listen to what is playing: a second of nothing, over and over, makes this page a music player */
  const b = new Uint8Array(44 + 8000).fill(128),
    v = new DataView(b.buffer),
    s = (o: number, t: string) => [...t].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  s(0, 'RIFF');
  v.setUint32(4, 36 + 8000, true);
  s(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  s(36, 'data');
  v.setUint32(40, 8000, true);
  const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
  a.loop = true;
  a.setAttribute('x-webkit-airplay', 'deny');
  void a.play().catch(() => {});
  document.addEventListener('visibilitychange', () => (document.hidden ? a.pause() : void a.play().catch(() => {})));
}
/**
 * The switch itself. It is the very first sound of the game and must be there with the finger, so it does not wait until the mixing desk is built:
 * worked out by hand, it goes straight out. `v` is the slider
 */
export function snap(c: BaseAudioContext, v = 1) {
  const n = Math.floor(c.sampleRate * 0.16),
    b = c.createBuffer(1, n, c.sampleRate),
    d = b.getChannelData(0),
    /* the spring lets go, and 17 ms later the lever lands: [when, how loud, [hertz, loud, seconds]...] */
    hits: [number, number, [number, number, number][]][] = [
      [
        0,
        0.34,
        [
          [2850, 1, 0.004],
          [4300, 0.6, 0.0025],
          [1240, 0.5, 0.007],
        ],
      ],
      [
        0.017,
        1,
        [
          [1420, 1, 0.009],
          [2360, 0.75, 0.006],
          [3900, 0.4, 0.0035],
          [640, 0.7, 0.016],
          [212, 0.55, 0.034],
        ],
      ],
    ];
  for (const [at, a, m] of hits)
    for (let i = Math.floor(at * c.sampleRate); i < n; i++) {
      const t = i / c.sampleRate - at;
      let x = (Math.random() * 2 - 1) * 1.1 * Math.exp(-t / 0.0011);
      for (const [f, g, k] of m) x += g * Math.sin(6.2832 * f * t) * Math.exp(-t / k);
      d[i] += 0.17 * a * x * Math.min(1, (n - i) / 300);
    }
  const s = c.createBufferSource(),
    g = c.createGain();
  g.gain.value = v;
  s.buffer = b;
  s.connect(g);
  g.connect(c.destination);
  s.onended = () => g.disconnect();
  s.start();
}
/** a call, a locked screen, another tab: silent while nobody looks, and back again when they do */
export function keep(c: AudioContext, off: () => boolean) {
  let back = false;
  const go = () => {
    if (off() || document.hidden || (c.state as string) === 'closed') return;
    const t = c.currentTime;
    if (c.state !== 'running') void c.resume().catch(() => {});
    else if (back) {
      /* some phones say that it runs, and it stands still */
      back = false;
      setTimeout(() => {
        if (c.state === 'running' && c.currentTime === t)
          void c
            .suspend()
            .then(() => c.resume())
            .catch(() => {});
      }, 400);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (off()) return;
    if (!document.hidden) return go();
    back = true;
    void c.suspend().catch(() => {});
  });
  addEventListener('focus', go);
  addEventListener('pageshow', go);
  for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, go, { capture: true, passive: true });
}

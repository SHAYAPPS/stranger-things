// What makes a noise of its own in which level, for things whose builder has not said so with `w.sound(...)`. Nothing here is written into a level: the table is
// laid over it when it opens. A thing is found by its mark, or by its name in `w.obj` (`@swings`); `a|b` takes the first that exists.
// tests/sound.mjs marks lists everything here that is looking for a mark that is not there.
import * as THREE from 'three';
import type { World } from '../world';
import type { NoiseO } from './emit';
import { hourOf, rains } from './places';

/** what it is called, where it is, what June writes on the tape, how it sounds, and when: words out of dawn day noon dusk night dry rain */
type Thing = [
  id: string,
  where: string,
  label: string,
  o: NoiseO & { up?: number; /** only while this is so */ if?: (w: World) => boolean },
  when?: string,
];
export const THINGS: Record<string, Thing[]> = {
  town: [
    ['dockwater', 'pier', 'Water under the pier', { loop: 'dockwater', r: 45 }],
    ['pier', 'pier', 'The posts of the pier', { every: [7, 24], v: 0.8 }],
    ['hulls', '@tug|boatlot', 'The tug, against its tires', { every: [5, 19], pitch: 0.8 }],
    ['flagrope', 'boatlot|sign', 'A mast with nothing on it', { every: [6, 23], pitch: 1.3, up: 4, v: 0.7 }],
    ['swing', '@swings|swings', 'A swing with nobody on it', { every: [8, 31], v: 0.6 }],
    ['carousel', 'carousel', 'The carousel, asleep', { name: 'creak', every: [14, 47], v: 0.6, pitch: 0.7 }],
    ['signchain', 'garage|pump', 'The sign at the gas station', { every: [7, 26], up: 3.4 }],
    ['tower', 'watertower|@nest', 'The water tower, thinking', { name: 'strain', every: [19, 58], pitch: 0.5, v: 0.8, up: 14, r: 60 }],
    ['belfry', '@belfry|church', 'Somebody lives in the church tower', { name: 'owl', every: [24, 70], up: 6, r: 60 }, 'night'],
    ['belfry', '@belfry|church', 'Pigeons? No. The rope of the church bell', { name: 'rope', every: [21, 66], up: 4 }, 'day dusk dawn'],
    [
      'mayordog',
      '@haleflag',
      "The mayor's dog, who is on nobody's side",
      { name: 'bark', every: [22, 71], pitch: 1.25, v: 0.8, r: 60 },
      'day dusk noon',
    ],
    ['meter', 'meter', 'A parking meter, running out', { loop: 'clock', v: 0.5, pitch: 1.8, up: 1.2 }, 'day noon'],
    ['policeradio', 'police', 'The police radio, through the window', { name: 'radio', every: [23, 74], v: 0.6, up: 1.6 }],
    ['flies', 'fishtable', 'Flies on the fish table', { loop: 'flies', v: 0.7, up: 1 }, 'day noon dry'],
    ['smoke', '@smokehouse', 'The smokehouse', { loop: 'fire', v: 0.35 }],
    ['sauna', '@sauna|sauna', 'Wood in the sauna stove', { loop: 'fire', v: 0.3 }, 'dusk night'],
    ['gutter', 'calloway', 'A gutter with a hole in it', { loop: 'drips', up: 0.4 }, 'rain'],
    ['gutter', 'bank.side', 'The downpipe at the bank', { loop: 'stream', v: 0.45, pitch: 1.2, up: 0.3 }, 'rain'],
    ['bandroof', 'bandstand', 'Rain on the bandstand', { loop: 'rainroof', v: 0.8, up: 4 }, 'rain'],
    ['cooling', 'pump', 'The roof of the gas station, cooling down', { name: 'ping', every: [9, 34], up: 3.5 }, 'dusk'],
    // in the shops
    ['grill', 'heron.stove', 'The grill at the Heron. Somebody is having breakfast', { loop: 'grill', up: 0.95, tag: 'heron' }, 'dawn day noon dusk'],
    [
      'coffee',
      'heron.pack|heron.counter',
      'The coffee at the Heron, on since five this morning',
      { loop: 'coffee', up: 1.1, tag: 'heron' },
      'dawn day noon dusk',
    ],
    ['pinball', 'arcade.pinball', 'The pinball machine, when nobody plays', { loop: 'pinball', v: 0.8, up: 0.9, tag: 'cab' }],
    ['slush', 'arcade.snack', 'The slush machine. Blue is a flavor', { loop: 'slush', up: 1, tag: 'cab' }],
    [
      'popcorn',
      'reel.popcorn',
      'Popcorn that should have come out a minute ago',
      { name: 'pops', every: [6, 25], v: 0.8, up: 1.1, tag: 'reel' },
      'day noon dusk',
    ],
    [
      'ladder',
      'hardware.paint',
      'The ladder on rails, wanting to be somewhere else',
      { name: 'creak', every: [14, 49], v: 0.6, pitch: 1.2, up: 1.5 },
    ],
  ],
  shore: [
    ['flagrope', 'flag|@flag', 'The rope on the flagpole', { every: [4, 16], up: 3 }],
    ['hulls', 'dock|@skiff', 'A rowboat that wants to go home', { every: [5, 20] }],
    ['dockwater', 'dock', 'Water under the dock', { loop: 'dockwater', r: 40 }],
    ['signchain', 'oldsign|sign', 'The sign that says a town was here', { every: [7, 26], up: 1.6 }],
    ['creak', '@gate|gate', 'A gate', { every: [17, 56], v: 0.5, up: 1 }],
    ['hut', '@hut|hut', 'The stove in the hut', { loop: 'fire', v: 0.4 }],
    ['slap', '@slap', 'A loose board', { name: 'latch', every: [9, 37], pitch: 0.7 }],
  ],
  house: [
    ['radiator', 'junebed|bedR', 'The radiator in my room', { loop: 'radiator', up: 0.4 }],
    ['drip', 'sink|wash', 'The tap that Dad is going to fix', { every: [2.3, 9], v: 0.8, up: 1 }],
    ['freezer', 'freezer', 'The freezer', { loop: 'fridge', pitch: 0.86, up: 0.4 }],
    ['swingchain', 'swing', 'The porch swing, in the wind', { loop: 'swingchain', v: 0.45, up: 1 }],
    ['screendoor', 'backdoor', 'The screen door. It does that', { every: [21, 73], v: 0.22, pitch: 1.1, up: 1 }],
    ['branch', 'window', 'The branch that wants to come in', { every: [16, 52], v: 0.6, up: 1.4 }],
    ['furnace', 'stairs', 'The furnace, under the stairs', { loop: 'furnace', v: 0.4 }],
  ],
  loft: [
    ['moth', '@moth', 'A moth in a jar', { every: [3, 14] }],
    ['branch', 'window|@window', 'The branch that wants to come in', { every: [12, 41], v: 0.7, up: 1.4 }],
  ],
  school: [
    ['fountain', 'fountain', 'The drinking fountain that never quite stops', { loop: 'drips', v: 0.7, up: 0.8 }],
    ['radiator', 'back-of-four|six-back', 'The radiator in the classroom', { loop: 'radiator', v: 0.8, up: 0.4 }],
    ['hamster', 'hamster|counter', 'The hamster, who runs at night', { loop: 'hamster', up: 1 }],
    ['locker36', 'locker-36', 'Locker 36. There is nobody in it', { name: 'rattle', every: [34, 120], v: 0.45, up: 1 }],
    ['flagrope', 'flagpole', 'The rope on the flagpole at school', { every: [4, 17], up: 4 }],
    ['typing', 'secretary-desk|secretary', 'The office typewriter', { name: 'type', every: [5, 23], v: 0.7, up: 0.9 }, 'day noon'],
  ],
  museum: [
    ['drip', 'bucket', 'A bucket and a roof', { every: [1.6, 7], up: 0.2 }],
    ['wheel', 'wheel', 'The wheel of the old lift, still turning a little', { name: 'creak', every: [13, 44], pitch: 0.65, v: 0.7, up: 1.2 }],
  ],
  archive: [
    ['drip', 'bucket', 'A bucket in the archive', { every: [2.1, 9], up: 0.2 }],
    ['fan', 'cage', 'The fan behind the wire', { loop: 'fan', up: 2 }],
    ['fly', 'bulb', 'Something small that lives on light', { name: 'moth', every: [5, 21], up: 2 }],
  ],
  dam: [
    ['panel', 'panel', 'The switchboard', { loop: 'hum', v: 0.35, up: 1.2 }],
    ['relay', 'panel', 'A relay that changes its mind', { every: [6, 27], up: 1.4 }],
    ['drips', 'galL', 'The gallery, left', { loop: 'drips', v: 0.8, up: 0.2 }],
    ['drips', 'galR', 'The gallery, right', { loop: 'drips', v: 0.7, pitch: 0.85, up: 0.2 }],
    ['turbine', '@hum|niche', 'The big one', { loop: 'turbine', v: 0.8 }],
  ],
  station: [
    ['groove', 'turntables', 'A record that has come to its end', { loop: 'groove', v: 0.5, up: 1 }],
    ['valve', '@valve|valve', 'A valve that glows', { loop: 'hum', v: 0.22 }],
    ['mast', 'lot|start', 'The wires of the mast', { name: 'signchain', every: [6, 25], pitch: 1.5, v: 0.7, up: 6 }],
    ['relay', 'log|rack', 'The transmitter, clearing its throat', { every: [9, 38], v: 0.7, up: 1.2 }],
  ],
  drivein: [
    [
      'wronglamp',
      'light',
      'A light a long way out on the water. Nothing taps on it',
      { loop: 'lamp', up: 3.7, r: 130, if: (w) => w.obj.water?.k > 0.05 },
    ],
    ['swing', 'swings', 'The swings under the big screen', { every: [9, 33], v: 0.6 }],
    ['roundabout', 'roundabout', 'The merry-go-round. It wants a push', { name: 'creak', every: [15, 52], v: 0.6, pitch: 0.75, up: 0.4 }],
    ['screen', 'screen.back', 'The big screen, from behind: boards and wind', { name: 'strain', every: [17, 56], v: 0.8, pitch: 0.6, up: 6, r: 70 }],
    ['wires', 'last', 'The wire between the posts', { name: 'signchain', every: [8, 31], v: 0.6, pitch: 1.5, up: 1.2 }],
    ['gutter', 'bar.window', 'The roof of the snack bar', { loop: 'rainroof', v: 0.6, up: 2.4 }, 'rain'],
    ['signchain', 'gate|sign', 'The chain across the entrance', { every: [8, 29], pitch: 0.9, up: 0.8 }],
  ],
  police: [
    ['policeradio', 'radio', 'The police radio, which mostly breathes', { name: 'radio', every: [12, 47], v: 0.8, up: 1.1 }],
    ['coffee', 'coffee', 'Coffee the color of the lake', { loop: 'coffee', v: 0.8, up: 1 }],
    ['raining', 'streetwin', 'Friday, against a window', { loop: 'rainglass', up: 1.5 }, 'rain'],
    ['raining', 'window', 'Friday, against the other window', { loop: 'rainglass', v: 0.8, pitch: 0.9, up: 1.6 }, 'rain'],
  ],
  lanes: [
    ['balls', 'rack', 'The ball return, bringing everybody back', { name: 'balldown', every: [9, 34], v: 0.7, up: 0.5 }],
    ['juke', 'juke', 'The jukebox between two songs', { loop: 'hum', v: 0.3, up: 1 }],
    ['projector', 'projector', 'The lamp that writes on the wall, and its fan', { loop: 'fan', v: 0.7, pitch: 1.35, up: 1 }],
  ],
  whitlock: [
    ['kettle', 'stove', "Mrs. Whitlock's kettle, nearly", { loop: 'kettle', v: 0.8, up: 1 }],
    ['hifi', 'hifi', 'The hi-fi, switched on and thinking', { loop: 'groove', v: 0.35, up: 0.7 }],
  ],
  oldtown: [
    ['signchain', '@signP|sign', 'The sign of a shop. No wind down here', { every: [7, 27], pitch: 0.55, v: 0.9, up: 2 }],
    ['rocker', '@rockers|@porchChair|lindporch', 'A rocking chair', { name: 'creak', every: [9, 31], pitch: 0.5, v: 0.8, up: 0.4 }],
    ['boat', '@boat|@tub', 'A boat, over the roofs', { name: 'hull', every: [8, 29], pitch: 0.9, up: 1 }],
    ['clock', '@clock', 'A clock that has stopped, and ticks', { loop: 'clock', pitch: 0.55, v: 1.2 }],
    ['pump', '@pump', 'The pump in the yard', { name: 'creak', every: [15, 52], pitch: 0.62 }],
  ],
};
const V3 = THREE.Vector3;
/** the place of a thing: by its mark, or by what the level calls it */
export function where(w: World, s: string, up = 0): THREE.Vector3 | null {
  const at = (x: any): THREE.Vector3 | null => {
    if (!x) return null;
    if (Array.isArray(x)) return typeof x[0] === 'number' ? (x.length > 2 ? new V3(x[0], x[1], x[2]) : null) : at(x[0]);
    if (x.isVector3) return x.clone();
    if (x.isObject3D) return x.getWorldPosition(new V3());
    return at(x.p ?? x.pos ?? x.g ?? x.root);
  };
  for (const n of s.split('|')) {
    if (n[0] === '@') {
      const p = at(w.obj[n.slice(1)]);
      if (p) return p;
    } else if (w.marks[n]) {
      const m = w.marks[n];
      return new V3(m[0], m[1] + up, m[2]);
    }
  }
  return null;
}
/** the edge of the lake: always the bit of it that is straight ahead of you, so that you can hear where the water is */
function edge(w: World) {
  const h = w.phys.height,
    p = new V3(0, 0, 0);
  if (!h || !w.obj.lake) return;
  const y = w.obj.lake.position?.y ?? w.obj.lake.mesh?.position?.y ?? 0;
  let found = false;
  w.sound('waves', p, 'The lake', {
    loop: 'waves',
    v: 0.75,
    r: 90,
    move(_, ear) {
      for (let d = 0; d < 90; d += 3)
        if (h(ear.x, ear.z + d) < y - 0.15) {
          found = true;
          /* a shore is as long as the town: it does not get quieter as fast as a thing does */
          return void p.set(ear.x, y, ear.z + Math.min(d + 1, 3 + 0.25 * d));
        }
      found = false;
    },
    on: () => found,
  });
}
const done = new WeakMap<World, string[]>();
/** lays the table over a level that has just been opened. Gives back what it was looking for and has not found */
export function furnish(w: World): string[] {
  let miss = done.get(w);
  if (miss) return miss;
  done.set(w, (miss = []));
  /* whoever built the level has the last word: what makes a noise there already is left alone */
  const had = [...w.sounds];
  const now = [hourOf(w.env), rains(w) ? 'rain' : 'dry'];
  for (const [id, at, label, o, when] of THINGS[w.name] ?? []) {
    const q = when?.split(' ') ?? [],
      wants = (l: string[]) => !q.some((x) => l.includes(x)) || q.some((x) => l.includes(x) && now.includes(x));
    if (!wants(['dawn', 'day', 'noon', 'dusk', 'night']) || !wants(['rain', 'dry'])) continue;
    const { up, if: only, ...n } = o,
      p = where(w, at, up);
    if (!p) miss.push(`${id} at ${at}`);
    else if (!had.some((x) => x.id === id && x.p.distanceTo(p) < 14)) w.sound(id, p, label, only ? { ...n, on: () => only(w) } : n);
  }
  if (w.name === 'town') edge(w);
  return miss;
}

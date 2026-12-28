// Nivå 94 (playroom:neon) – Cosmic Greens (Est. 1986): 80-talls neon / glow-in-the-dark innendørs minigolfpark
// med mørkt stjernegulv, neonlysende banekanter, hindringer, klubbhus, buepergolaer, neonskilt og 9 unike hull. Ren logikk.
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { placeStairs } from '../core/stairs.js';
import { attachBridge, makeRibbonBridge } from '../core/curved-bridges.js';
import { buildOverlook, safeAdd, paintBelow } from './overlook-kit.js';
import { trimHall } from './hall-trim.js';

const NORTH_HOLES = [
  [0, 7],   // 1: The Archways
  [1, 15],  // 2: The Ramp & Ridge
  [2, 23],  // 3: Pinball Zig-Zag
  [3, 31],  // 4: The Pastel Castle
  [-1, 39], // 5: The Windmill (golfmill)
];

const SOUTH_HOLES = [
  [5, 10], // 6: The Elevated Bridge
  [6, 20], // 7: The Split Pyramid
  [7, 30], // 8: The Resort Pavilion
  [8, 40], // 9: Sunset Finale
];

export function minigolfParkLevel(rand, name, opts) {
  const { level, box: b } = buildOverlook({
    theme: 'playroom', variant: 'neon', w: 68, h: 44, floor: 5.0, height: 11.5, hallLamp: 0,
    shape: () => false,
    fog: 0.17, bright: 1.35, ...opts, name,
  });

  // Buet S-bro høyt over parken (100 % valgfri snarvei rett fra inngang til utgang).
  const zMid = b.cz + 1.5;
  const sCurve = (t) => zMid + ((Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI)) / 0.7698) * 5.2;
  attachBridge(level, makeRibbonBridge({
    y: 5.0, halfWidth: 2.5, thickness: 0.44,
    xStart: b.x0 + 3, xEnd: b.x1 - 2, zAt: sCurve, segments: 64,
    pillars: [0.25, 0.5, 0.75],
  }));
  for (let k = 1; k < 8; k++) {
    const t = k / 8;
    const lx = Math.round(b.x0 + 3 + (b.x1 - b.x0 - 5) * t);
    const lz = Math.round(sCurve(t));
    level.lights[lz * level.w + lx] = LIGHT.ON;
  }

  // Mørkt 80-talls kosmisk arkadeteppe sømløst over hele hallen så neonbanene og buene gløder sterkt.
  paintBelow(level, b.x0, b.z0, b.x1, b.z1, FINISH.ARCADE);

  // To brede trapper ned fra vest- og østplattformen.
  placeStairs(level, [b.x0 + 10, 12], [b.x0 + 3, 12], 2);
  placeStairs(level, [b.x1 - 10, 31], [b.x1 - 3, 31], 2);
  level.below.fill(0);

  // Åpen, flislagt midtplass med hevet terrakotta-plantekasse og sittegruppe (ingen ballbinge).
  safeAdd(level, { id: 'golfplanter', x: b.x0 + 26, z: 17, rot: 0 });
  safeAdd(level, { id: 'mallbench', x: b.x0 + 24, z: 17, rot: 1 });
  safeAdd(level, { id: 'mallbench', x: b.x0 + 28, z: 17, rot: 3 });

  // 80-talls velkomstbue, stripete klubbhus-kiosk, postmodernistiske buepergolaer og køllestativer.
  safeAdd(level, { id: 'golfarch', x: b.x0 + 12, z: 12, rot: 3 });
  safeAdd(level, { id: 'golfrack', x: b.x0 + 12, z: 15, rot: 0 });
  safeAdd(level, { id: 'golfclubhouse', x: b.x0 + 17, z: 17, rot: 2 });
  safeAdd(level, { id: 'golfrack', x: b.x1 - 12, z: 28, rot: 2 });
  for (const u of [18, 28, 36]) {
    safeAdd(level, { id: 'golfpergola', x: b.x0 + u, z: 12, rot: 3 });
    safeAdd(level, { id: 'golfpergola', x: b.x0 + u, z: 31, rot: 3 });
  }

  // Alle 9 nummererte, unike minigolfhull + én golfball per hull ved utslaget (snappes til tee ved start).
  const hole = (v, x, z, rot) => safeAdd(level, { id: v < 0 ? 'golfmill' : 'golflane', x, z, rot, ...(v < 0 ? {} : { v }) });
  for (const [v, u] of NORTH_HOLES) {
    hole(v, b.x0 + u, 6, 0);
    level.lights[6 * level.w + b.x0 + u] = LIGHT.ON;
    safeAdd(level, { id: 'golfball', x: b.x0 + u, z: 10, rot: 0 });
  }
  for (const [v, u] of SOUTH_HOLES) {
    hole(v, b.x0 + u, 37, 2);
    level.lights[37 * level.w + b.x0 + u] = LIGHT.ON;
    safeAdd(level, { id: 'golfball', x: b.x0 + u, z: 33, rot: 0 });
  }

  // 80-talls terrakotta-plantekasser mellom banene og ved promenaden, varme parklykter, palmer, benker og søppelbøtter.
  for (const u of [11, 19, 27, 35, 43]) {
    safeAdd(level, { id: 'golfplanter', x: b.x0 + u, z: 6, rot: 0 });
    safeAdd(level, { id: 'golflantern', x: b.x0 + u, z: 14, rot: 0 });
    safeAdd(level, { id: 'golflantern', x: b.x0 + u, z: 29, rot: 0 });
  }
  for (const u of [15, 25, 35, 45]) safeAdd(level, { id: 'golfplanter', x: b.x0 + u, z: 37, rot: 0 });
  for (const [id, u, z, rot] of [
    ['mallbench', 23, 14, 2], ['mallbench', 33, 14, 2], ['mallbench', 17, 29, 0], ['mallbench', 33, 29, 0],
    ['pottedpalm', 4, 4, 0], ['pottedpalm', 46, 4, 0], ['pottedpalm', 4, 39, 0], ['pottedpalm', 46, 39, 0],
    ['pottedpalm', 21, 17, 0], ['pottedpalm', 31, 17, 0],
    ['trashcan', 14, 15, 0], ['trashcan', 36, 29, 0],
  ]) safeAdd(level, { id, x: b.x0 + u, z, rot });

  // 80-talls neon-ringer i taket over promenadene og midtplassen for ekte blacklight-stemning.
  for (const [k, u] of [14, 26, 38].entries()) {
    safeAdd(level, { id: 'neonring', x: b.x0 + u, z: 12, rot: 0, v: k % 4 });
    safeAdd(level, { id: 'neonring', x: b.x0 + u, z: 31, rot: 0, v: (k + 2) % 4 });
  }
  trimHall(level, [b.x0, b.z0, b.x1, b.z1], { from: 6, step: 8, pilasters: false });
  return level;
}

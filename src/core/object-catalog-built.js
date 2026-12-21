// Gjenstander som bygges av enkle former (world/props.js) i stedet for en modellfil (veggreolen er en modell) – en del av
// katalogen i object-catalog.js (se feltene der). Ren data.
import { HALF_WALL } from './half-walls.js';
import { ccBy } from './object-credit.js';

export const BUILT_OBJECTS = {
  halfwall: { label: 'Half wall', build: 'halfwall', structural: true,
    size: [HALF_WALL.width, HALF_WALL.height, HALF_WALL.depth] },
  playball: { label: 'Play ball', build: 'playball', size: [0.15, 0.15, 0.15], pit: true,
    loose: { mass: 0.035, com: 0.075, radius: 0.075, restitution: 0.48 } },
  kiosk: { label: 'Food kiosk', build: 'kiosk', size: [3, 2.6, 1.5], glow: 0.22, backWall: true }, // bygget inn i veggen: mot en hel vegg
  cafe: { label: 'Café table', build: 'cafe', size: [1.7, 0.92, 1.7] },
  shelf: { label: 'Shop shelf', build: 'shelf', size: [2.1, 1.62, 0.9] },
  // Veggreolen er en modell (FMB_Rack_01, CC BY 4.0), med samme id som den gamle bygde, så lagrede rom får den.
  wallshelf: {
    label: 'Wall shelf', file: 'rack', scale: 0.75, size: [1.52, 1.936, 0.596],
    ...ccBy('FMB_Rack_01', 'FreeMeshBase', 'https://sketchfab.com/3d-models/fmb-rack-01-ad0e937064d9482980d305e04aca2263', 'https://sketchfab.com/FreeMeshBase',
      'one of two racks, scaled and optimized for real-time rendering'),
  },
  counter: { label: 'Shop counter', build: 'counter', size: [1.86, 1.0, 0.72], surface: 1.0 },
  // Polstrede lekeklosser i vinyl (lekerommet), i lyse farger etter variant (v).
  softcube: { label: 'Soft cube', build: 'soft', size: [0.6, 0.6, 0.6], soft: true },
  softblock: { label: 'Soft platform', build: 'soft', size: [1.2, 0.6, 1.2], soft: true },
  softpillar: { label: 'Soft pillar', build: 'soft', size: [0.5, 1.5, 0.5], soft: true },
  softbeam: { label: 'Soft beam', build: 'soft', size: [2.4, 0.45, 0.45], soft: true },
  softslab: { label: 'Soft wall', build: 'soft', size: [1.2, 1.2, 0.4], soft: true },
  softramp: { label: 'Soft ramp', build: 'soft', size: [0.9, 0.4, 1.2], soft: true, softForm: 'ramp' },
  softcylinder: { label: 'Soft cylinder', build: 'soft', size: [0.7, 0.4, 0.7], soft: true, softForm: 'cylinder' },
  softsteps: { label: 'Soft steps', build: 'soft', size: [1.2, 0.4, 1.2], soft: true, softForm: 'steps' },
  // Trampoliner (world/props-play.js, gen/trampolines.js): en lav polstret ramme med duk. walk.bounce: duken gir etter og man spretter
  // høyt (core/object-walk.js, view3d/walker.js TRAMPOLINE). Lengden på den lange går langs forsiden (rot).
  trampoline: { label: 'Trampoline', build: 'trampoline', size: [2, 0.14, 2], walk: { top: 0.1, width: 2, bounce: true } },
  trampolinesmall: { label: 'Small trampoline', build: 'trampoline', size: [1, 0.14, 1], walk: { top: 0.1, width: 1, bounce: true } },
  trampolinelong: { label: 'Tumble track', build: 'trampoline', size: [2, 0.14, 4], walk: { top: 0.1, width: 2, bounce: true } },
  trampolinebig: { label: 'Big trampoline', build: 'trampoline', size: [3, 0.14, 3], walk: { top: 0.1, width: 3, bounce: true } },
  // Landskapet (gen/meadow.js): stakittgjerde, én meter per rute, og vinduet på utsiden av husene (det ekte vinduet vender inn).
  // Én seksjon mellom to stolpemidter (model.json clip), så seksjonene langs kanten deler stolpene.
  picketfence: { label: 'Wooden fence', file: 'wooden_fence', scale: 0.009259, size: [1.008, 0.925, 0.194], edge: true, ...ccBy('Wooden Fence', 'jaydensa', 'https://sketchfab.com/3d-models/wooden-fence-52f5004c35774312bcc04209898bb5e6', 'https://sketchfab.com/jaydensa', 'one section cut out, simplified and optimized for real-time rendering') }, // på kanten bak ruten (object-pose.js)
  picketfence3: { label: 'Picket fence (3 m)', build: 'picketfence3', size: [3, 1.02, 0.04], edge: true }, // midt på tre ruter langs kanten
  housewindow: { label: 'House window', build: 'housewindow', size: [1.2, 1.25, 0.12], mount: 'wall', window: true, lift: 0.85 },
  // Konkurransebassenget (gen/pool-halls.js): banetauet står fast i vannet (inWater: ikke dyttet rundt som det som flyter) og er
  // lavt nok i fotavtrykket til at man svømmer over det; o.v er lengden i meter.
  lanerope: { label: 'Lane rope', build: 'lanerope', size: [1, 0.1, 0.2], inWater: true },
  startblock: { label: 'Starting block', build: 'startblock', size: [0.5, 0.75, 0.55] },
  // Baneoppmerkingen i gymsalen (world/props-court.js): tilpasses idrettsgulvet rundt ruten den står i (core/court.js), flat.
  courtlines: { label: 'Court lines', build: 'courtlines', size: [1, 0.003, 1], flat: true },
  // Parkeringsplassen og snøfeltet (world/props-lot.js, gen/empty-lot.js, gen/whiteout.js). glowAt: lyset sitter i lykthodet, så høyt
  // over bakken (core/objects.js glowSources). Parkeringsfeltene: o.v = antall felt; flate, og alt utenfor ruten er overhang.
  // Bare stolpen stenger (pot): man går under armene.
  lotlamp: { label: 'Car park light', file: 'street_light', scale: 0.5, size: [2.984, 6.576, 0.335], pot: { size: [0.09, 1, 0.8], at: [0, 0] }, glow: 2.7, glowAt: 6.2, ...ccBy('Street Light Fbx', 'aashifkashif23', 'https://sketchfab.com/3d-models/street-light-fbx-1fbf6e80cb7e4705b39680cc17e622b2', 'https://sketchfab.com/aashifkashif23') },
  // Butikkvinduet sett utenfra (vinduet i huset vender inn, som i landskapet): opplyst glass i en mørk ramme, og litt lys ut på asfalten.
  litwindow: { label: 'Lit shop window', build: 'litwindow', size: [1, 1.8, 0.06], mount: 'wall', window: true, lift: 0.6, glow: 0.1, glowAt: 1.1 },
  stallrow: { label: 'Parking bays', build: 'stallrow', size: [1, 0.003, 1], flat: true },
  busshelter: { label: 'Bus shelter', file: 'bus_shelter', scale: 0.75, turn: -Math.PI / 2, size: [4.464, 2.291, 1.581], ...ccBy('Old Bus Shelter - Bigger Version', 'kruchu', 'https://sketchfab.com/3d-models/old-bus-shelter-bigger-version-ab4d53f73bb74ad6ae722ae02db7b6dc', 'https://sketchfab.com/kruchu', 'glass removed, scaled and optimized for real-time rendering') },
  shower: { label: 'Shower', build: 'shower', size: [0.3, 2.1, 0.3], mount: 'wall' }, // badehusets dusjrom (gen/furnish-baths.js)
  // Båndet i Pool Day (gen/pool-day.js, world/props-poolday.js): fra vannet opp over terrassekanten. Står ikke i møbleringen (PLANS).
  duckbelt: { label: 'Duck conveyor', build: 'duckbelt', size: [9.3, 2.3, 0.7] },
  // Kontrollbordet i Pool Day (view3d/control-desk.js, pool-controls.js): bølger, lys, snø, tiden, strømmen, endene, bobler og stråler.
  controldesk: { label: 'Pool control desk', build: 'controldesk', size: [1.54, 1.2, 0.64] },
  // Peiskroken og vegglampene langs bakveggene i Pool Day (world/props-poolday-lounge.js). glow: lyskilder i det bakte lyset.
  sconce: { label: 'Wall light', build: 'sconce', size: [0.22, 0.5, 0.14], mount: 'wall', lift: 2.6, glow: 0.5, glowAt: 0.25 }, // over ribbepanelet; lyset på veggen: wallWashes
  rug: { label: 'Rug', build: 'rug', size: [2.4, 0.012, 2], flat: true },
  // fire: lyset i blinkegruppen level.fireGroup der nivået har en (Pool Day: peisen tennes fra kontrollbordet), ellers fast.
  duckshelf: { label: 'Duck shelf', build: 'duckshelf', size: [1.6, 1.85, 0.32] }, // andestua i Pool Day (gen/pool-gallery.js)
  logbasket: { label: 'Log basket', build: 'logbasket', size: [0.56, 0.46, 0.4] }, // ved vedovnen i Pool Day: E legger på en kubbe
  fireglow: { label: 'Glow in the stove', build: 'fireglow', size: [0.1, 0.1, 0.1], flat: true, glow: 0.9, glowAt: 0.4, fire: true },
  // Betongbyen under broene i Noclip 39 og 79 (gen/overlook-city.js, world/props-city.js): fasaden står i ruten foran blokken og reiser
  // seg langs veggen (o.face: lengde, høyde, stil, lys); alt er overhang, og den kaster ingen kontaktskygge (flat).
  towerface: { label: 'Building facade', build: 'towerface', size: [1, 3, 0.2], flat: true },
  rooftop: { label: 'Rooftop structure', build: 'rooftop', size: [2.6, 2.4, 2.0] }, // maskinrom, vanntank eller mast, med varsellys
  // Arkitektmodellen av byen (Noclip 38, world/props-model-city.js): et bord på 4 × 4 m; o.v velger biten, v ≥ 1000 har en tom tomt.
  citymodel: { label: 'City model table', build: 'citymodel', size: [4, 2.1, 4] },
  modeltower: { label: 'Model tower', build: 'modeltower', size: [0.31, 1.15, 0.25] }, // tårnet som mangler i modellen
};

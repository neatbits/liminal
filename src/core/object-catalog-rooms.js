// Innredning til planløsningene (gen/furnish-rooms.js, gen/furnish-institutions.js): sengen, toalettet og vasken er
// modeller (også nattbordet, kopimaskinen og bokhylla), resten bygges av enkle former (world/props-rooms.js, world/props-institution.js). Del av katalogen i object-catalog.js. Ren data.
import { ccBy } from './object-credit.js';
import { HALF_WALL, GLASS_WALL } from './half-walls.js';

export const ROOM_OBJECTS = {
  double_bed: {
    label: 'Double bed',
    file: 'double_bed',
    scale: 0.66, // kildefilen er 3 m lang
    size: [1.407, 1.141, 1.985],
    ...ccBy('Victorian Bed', 'BATRIC_18', 'https://sketchfab.com/3d-models/victorian-bed-c56b0776992041648ba5c1615f6e1fed', 'https://sketchfab.com/BATRIC_18'),
  },
  nightstand: {
    label: 'Nightstand', file: 'night_stand', scale: 0.009, size: [0.514, 0.549, 0.384], surface: 0.549, // centimeter
    ...ccBy('Night stand', 'Amber Eissink', 'https://sketchfab.com/3d-models/night-stand-fbef719da3454fc6811c13871a9a2d47', 'https://sketchfab.com/ambereissink'),
  },
  toilet: {
    label: 'Toilet',
    file: 'toilet',
    scale: 0.0927, // kildefilen er 8,6 enheter høy
    size: [0.468, 0.8, 0.801],
    ...ccBy('toilet', 'motaman', 'https://sketchfab.com/3d-models/toilet-c98c73d7b70e4635b8cc01705915aea6', 'https://sketchfab.com/motaman'),
  },
  // Vasken henger på veggen med kanten 85 cm over gulvet; rørene går inn i veggen. Speilet over er egen gjenstand.
  sink: {
    label: 'Sink',
    file: 'simple_sink',
    scale: 0.01, // centimeter
    turn: -Math.PI / 2, // rørene (−x) inn i veggen
    size: [0.516, 0.514, 0.51],
    mount: 'wall',
    lift: 0.51,
    ...ccBy('Simple Sink', 'Andrew.Mischenko', 'https://sketchfab.com/3d-models/simple-sink-73bda35b6e7a499a80427fc1b049b192', 'https://sketchfab.com/Andrew.Mischenko'),
  },
  mirror: { label: 'Mirror', build: 'mirror', size: [0.56, 0.76, 0.04], mount: 'wall', lift: 1.2 },
  // Ekspeditøren bak kassen i Noclip (gen/noclip.js): animert (world/animated-objects.js).
  cashier: {
    label: 'Cashier',
    file: 'man_behind_desk',
    animate: true,
    size: [0.64, 1.802, 0.428],
    ...ccBy('ANIMATED OLDER MAN WITH BEARD WEARING SHORT', '360SMS', 'https://sketchfab.com/3d-models/animated-older-man-with-beard-wearing-short-92a3eff136824eb2ab6882dbf2215151', 'https://sketchfab.com/360SMS',
      'optimized for real-time rendering'),
  },
  // Hallene i Level 0 (gen/furnish-halls.js): et mørkt vindu inn til nabohallen og ventiler i gulvet (så lave at man går over dem).
  darkwindow: { label: 'Dark window', build: 'darkwindow', size: [1.6, 1.05, 0.08], mount: 'wall', lift: 1.15 },
  floorvent: { label: 'Floor vent', build: 'floorvent', size: [0.3, 0.012, 0.14] },
  // Firkanten på lagerveggen i Noclip (gen/noclip.js): tegnet som en dør, med skrå streker.
  noclipmark: { label: 'Wall marking', build: 'noclipmark', size: [1, 2.1, 0.04], mount: 'wall', lift: 0.01, shell: true },
  // Bildene i Noclip (gen/noclip-photos.js): et innrammet fotografi i øyehøyde. photo: bildet settes inn i gåmodus (view3d/noclip-photos.js).
  photo: { label: 'Photograph', build: 'photo', photo: true, size: [0.62, 0.48, 0.035], mount: 'wall', lift: 1.15 },
  // En dør i veggen som ikke går opp (Noclip: bitte liten nede ved gulvet eller altfor høy, gen/noclip-doors.js).
  // Bladet er temaets dørmodell (core/door-models.js, world/door-models.js doorLeafParts): samme dør som i døråpningene.
  walldoor: { label: 'Door (wall)', build: 'walldoor', doorLeaf: [0.86, 2.07, -0.006], size: [1, 2.15, 0.08], mount: 'wall', lift: 0 },
  // Brevene i Noclip (gen/letters.js): et brettet ark på gulvet. pickup: kan plukkes opp i gåmodus (tegnes ikke samlet).
  letter: { label: 'Letter', build: 'letter', size: [0.22, 0.29, 0.02], mount: 'wall', lift: 1.3, pickup: true }, // stiftet på veggen i øyehøyde
  washer: {
    label: 'Washing machine',
    file: 'washing_machine_2',
    scale: 0.0361, // kildefilen er 23,5 enheter høy (uten slangene bak, se model.json)
    turn: -Math.PI / 2, // døra (+x) mot +z
    size: [0.587, 0.85, 0.551],
    surface: 0.85,
    ...ccBy('Washing Machine (new)', 'nikita.bulgakov', 'https://sketchfab.com/3d-models/washing-machine-new-82c91049303f4664a56cc0eaffa8d662', 'https://sketchfab.com/bulgakov'),
  },
  copier: {
    label: 'Copier', file: 'copy_machine', scale: 0.7, size: [1.4, 1.084, 0.855],
    ...ccBy('Copy Machine', 'thethieme', 'https://sketchfab.com/3d-models/copy-machine-f26853d4d55c4a86af33788fb13653c9', 'https://sketchfab.com/thethieme'),
  },
  archiveshelf: { label: 'Archive shelf', build: 'archiveshelf', size: [1.9, 2.05, 0.5] },
  elevator: { label: 'Elevator doors', build: 'elevator', size: [1.7, 2.22, 0.1], mount: 'wall', glow: 0.04 },
  bookshelf: {
    label: 'Bookshelf', file: 'book_shelf_3', scale: 0.88, size: [1.58, 2.092, 0.774],
    ...ccBy('Bookshelf', 'FractalSpace', 'https://sketchfab.com/3d-models/bookshelf-e271b784fb9449b78771e21518368ba0', 'https://sketchfab.com/fractalspace'),
  },
  // Biblioteket (gen/library.js): den tosidige hyllereolen, en plassholder til en modell kommer (world/props-library.js).
  librarystack: { label: 'Library stack', build: 'librarystack', size: [2.9, 2.1, 0.62] },
  hoop: { label: 'Basketball hoop', build: 'hoop', size: [1.8, 1.2, 0.76], mount: 'wall', lift: 2.6 },
  ortable: { label: 'Operating table', build: 'ortable', size: [0.7, 1, 2], surface: 1 },
  surgicallamp: { label: 'Surgical lamp', build: 'surgicallamp', size: [0.84, 0.65, 0.84], mount: 'ceiling' },
  morguewall: { label: 'Morgue drawers', build: 'morguewall', size: [1.9, 2.1, 0.76] },
  gurney: { label: 'Covered gurney', build: 'gurney', size: [0.66, 1.2, 2] },
  // tints: presenningen i tre farger (o.v, gen/furnish-institutions.js), ganget med modellens blågrå.
  coveredcar: { label: 'Covered car', file: 'covered_car', scale: 0.7, size: [2.522, 1.185, 4.187], tints: ['#ffffff', '#d9cbb0', '#aeb6bb'], ...ccBy('Covered Car', 'Amine', 'https://sketchfab.com/3d-models/covered-car-29f00df9e67a49a3b7e06abeaad480b7', 'https://sketchfab.com/amine0') },
  // En metalldetektor som ligger på siden, blant det som er lagt bort i kjelleren (gen/furnish.js basement).
  metaldetector: { label: 'Metal detector', file: 'metal_detector', scale: 0.3, size: [1.169, 0.352, 0.474], ...ccBy('Metal Detector', 'lewis_drummerr', 'https://sketchfab.com/3d-models/metal-detector-6d888df5885541dbafc0733ac7280ecd', 'https://sketchfab.com/lewis_spalato', 'laid on its side, simplified and optimized for real-time rendering') },
  boiler: { label: 'Boiler', build: 'boiler', size: [1.12, 2.35, 1.12] },
  bunkbed: {
    label: 'Bunk bed',
    file: 'bunk_bed',
    scale: 0.00947, // kildefilen er 211 enheter lang
    turn: Math.PI / 2, // lengden ut fra veggen
    size: [0.957, 1.526, 1.999],
    ...ccBy('Bunk Bed', 'Aarón Galindo Chavero', 'https://sketchfab.com/3d-models/bunk-bed-106e4d25ea6e4e0ab0d1e64bf1dcf603', 'https://sketchfab.com/nellhilda'),
  },
  glasswall: { label: 'Glass wall', build: 'glasswall', structural: true, size: [HALF_WALL.width, GLASS_WALL.height, GLASS_WALL.depth] },
};

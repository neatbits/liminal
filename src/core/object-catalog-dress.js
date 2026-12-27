// Innredning som gir de store rommene innhold: bjelker og pilastre (gen/hall-trim.js), flyplassen, klasserommet, sykehuset og arkaden.
// Bygget i world/props-trim.js, props-terminal.js, props-classroom.js, props-wardroom.js og props-neon.js. Ren data.

/** Neonfargene (o.v): rosa, turkis, gul og lilla. */
export const NEON = ['#ff4fa8', '#2fe0e8', '#ffcf3f', '#9a5cff'];

const wall = { mount: 'wall' };
const ceiling = { mount: 'ceiling' };
const flat = { flat: true };

export const DRESS_OBJECTS = {
  // Vegger og tak. Høyden og lengden (o.v, meter) følger rommet; det utenfor ruten er overheng.
  pilaster: { label: 'Pilaster', build: 'pilaster', size: [0.56, 0.3, 0.22], ...wall },
  ceilingbeam: { label: 'Ceiling beam', build: 'ceilingbeam', size: [0.9, 0.45, 0.35], ...ceiling },
  duct: { label: 'Ventilation duct', build: 'duct', size: [0.5, 1, 0.5], ...ceiling },
  // Flyplassen
  airsign: { label: 'Terminal sign', build: 'airsign', size: [2.66, 0.86, 0.13], ...ceiling }, // o.v: AIR_SIGNS
  airsignhigh: { label: 'Terminal sign (high hall)', build: 'airsignhigh', size: [2.66, 2.76, 0.13], ...ceiling },
  gatedesk: { label: 'Gate desk', build: 'gatedesk', size: [2.2, 2.25, 0.98] }, // o.v: gatenummeret
  gatedoor: { label: 'Gate door', build: 'gatedoor', size: [2.3, 2.88, 0.19], ...wall, glow: 0.25, glowAt: 2.5, glowOut: 0.5, glowColor: '#ffe08a' },
  bagscreen: { label: 'Baggage belt screen', build: 'bagscreen', size: [1.2, 2.6, 0.52], glow: 0.12 },
  walkbelt: { label: 'Moving walkway', build: 'walkbelt', size: [2, 0.02, 1.14], ...flat },
  walkrail: { label: 'Moving walkway side', build: 'walkrail', size: [2, 1, 0.17] },
  // Skolen
  pupildesk: { label: 'Pupil desk', build: 'pupildesk', size: [0.7, 0.76, 0.51], surface: 0.758 },
  pupilchair: { label: 'Pupil chair', build: 'pupilchair', size: [0.38, 0.79, 0.44] },
  worldmap: { label: 'World map', build: 'worldmap', size: [1.8, 1.1, 0.04], ...wall, lift: 1.1 },
  classposter: { label: 'Classroom poster', build: 'classposter', size: [0.6, 0.84, 0.01], ...wall, lift: 1.15 }, // o.v: teksten
  paperrow: { label: "Children's drawings", build: 'paperrow', size: [1.96, 0.31, 0.02], ...wall, lift: 1.7 },
  coatpegs: { label: 'Coat pegs', build: 'coatpegs', size: [1.94, 1, 0.16], ...wall, lift: 0.6 },
  // Sykehuset
  bedcurtain: { label: 'Bed curtain', build: 'bedcurtain', size: [2.23, 2.12, 0.38] }, // o.v 1: halvveis til side
  ivstand: { label: 'Drip stand', build: 'ivstand', size: [0.55, 1.93, 0.55] },
  bedpanel: { label: 'Bed-head panel', build: 'bedpanel', size: [1.62, 0.6, 0.1], ...wall, lift: 1.3, glow: 0.3, glowAt: 0.5, glowOut: 0.35, glowColor: '#ffe9c0' }, // o.v: sengenummeret
  nursestation: { label: "Nurses' station", build: 'nursestation', size: [3.1, 2.33, 1.25], glow: 0.2, glowAt: 1.4, glowColor: '#dff5e8' },
  // Arkaden. glowColors: lyset i rommet får fargen til utgaven (o.v), se glowSources i core/objects.js.
  neonwave: { label: 'Neon shape', build: 'neonwave', size: [2.45, 1, 0.08], ...wall, lift: 1.9, glow: 1.7, glowAt: 0.5, glowOut: 0.7, glowColors: NEON },
  neonring: { label: 'Neon rings', build: 'neonring', size: [2.26, 1.1, 2.26], ...ceiling, glow: 3.6, glowAt: -0.9, glowColors: NEON },
  airhockey: { label: 'Air hockey table', build: 'airhockey', size: [2.2, 1.73, 1.25], glow: 0.9, glowAt: 1.2, glowColor: '#cfeeff' },
  skeeball: { label: 'Ball roll lane', build: 'skeeball', size: [0.8, 1.98, 2.46], glow: 0.6, glowAt: 1.6, glowOut: 0.3, glowColors: NEON },
  tokenmachine: { label: 'Token machine', build: 'tokenmachine', size: [0.76, 1.8, 0.66], glow: 0.8, glowAt: 1.5, glowOut: 0.4, glowColor: '#ffd76a' },
  prizewall: { label: 'Prize wall', build: 'prizewall', size: [1.96, 2.52, 0.45], glow: 1.3, glowAt: 1.5, glowOut: 0.6, glowColor: '#ffb0dc' },
};

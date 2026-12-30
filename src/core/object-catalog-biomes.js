// Gjenstander for de fem nye biomene: Sketchfab-GLB-er med full CC BY 4.0-kreditering og prosedyralt tillegg
// (world/props-subway.js, props-cinema.js, props-conservatory.js, props-biomes-extra.js). Ren data.
import { ccBy } from './object-credit.js';

export const BIOME_OBJECTS = {
  // ── THE SUBWAY ──
  subwaycar: {
    label: 'Subway car',
    file: 'subway_car',
    scale: 0.00255,
    size: [11.551, 2.641, 2.007],
    glow: 0.75,
    glowAt: 1.8,
    ...ccBy('Subway Car (R62A)', 'Subin', 'https://sketchfab.com/3d-models/subway-car-r62a-eeccd33aab144e76937c1ebdbc1faa74', 'https://sketchfab.com/subink', 'glass removed, scaled and optimized for real-time rendering'),
  },
  // Gammel, grønn T-banevogn: annenhver vogn langs perrongene (gen/furnish-biomes.js).
  oldmetrocar: {
    label: 'Old metro carriage',
    file: 'old_metro_wagon',
    scale: 0.52,
    turn: Math.PI / 2, // lengden langs x, som den andre vogna
    size: [12.85, 2.749, 2.016],
    glow: 0.55,
    glowAt: 1.8,
    ...ccBy('Old Metrowagon', 'Yni Viar', 'https://sketchfab.com/3d-models/old-metrowagon-036900893db94ac2b37395c561602031', 'https://sketchfab.com/yni-viar'),
  },
  // Sporseksjon (4 m lang × 2,2 m bred, flat/gåbar): stålskinner, tresviller, pukk og strømskinne.
  subwaytrack: { label: 'Subway tracks', build: 'subwaytrack', size: [4.0, 0.08, 2.2], flat: true },
  // Gul taktil sikkerhetsstripe langs perrongkanten (4 m lang, flat/gåbar).
  subwayedge: { label: 'Platform safety strip', build: 'subwayedge', size: [4.0, 0.015, 0.36], flat: true },
  turnstile: {
    label: 'Subway turnstile',
    file: 'subway_turnstile',
    scale: 0.0095,
    size: [0.773, 1.004, 1.274],
    ...ccBy('Subway Turnstile', 'Gunnar Correa', 'https://sketchfab.com/3d-models/subway-turnstile-eed7f05ffcff4251a3f1cbef98342093', 'https://sketchfab.com/gunnarcorrea'),
  },
  cardmachine: {
    label: 'Ticket machine',
    file: 'ticket_machine',
    scale: 1.15,
    size: [0.743, 1.743, 0.543],
    glow: 0.25,
    glowAt: 1.47,
    ...ccBy('Movie Ticket Machine', 'fandomtheory66', 'https://sketchfab.com/3d-models/movie-ticket-machine-3fbc905183504fe48249475051f3dd54', 'https://sketchfab.com/fandomtheory66'),
  },
  // Hengende opplyst T-baneskilt fra taket (o.v velger tekst: LINE 0, PLATFORM 1, EXIT →, TRANSFERS).
  subwaysign: { label: 'Subway sign', build: 'subwaysign', size: [2.2, 0.72, 0.16], mount: 'ceiling', glow: 0.25 },

  // ── THE CINEMA ──
  cinemaseat: {
    label: 'Cinema seat',
    file: 'cinema_seat',
    scale: 1.15,
    size: [0.814, 0.942, 0.562],
    ...ccBy('Theater Chair - Red Velvet', 'Glowbox 3D', 'https://sketchfab.com/3d-models/theater-chair-red-velvet-87815e72aa35450198e1cd98e888d68f', 'https://sketchfab.com/glowbox3d'),
  },
  popcorn: {
    label: 'Popcorn machine',
    file: 'popcorn_machine',
    scale: 0.24,
    size: [0.874, 1.712, 0.52],
    glow: 0.25,
    glowAt: 1.25,
    ...ccBy('Popcorn Machine', 'robfitzy', 'https://sketchfab.com/3d-models/popcorn-machine-251d026eb9844491af7bd5127d978506', 'https://sketchfab.com/robfitzy', 'glass and cord removed, scaled and optimized for real-time rendering'),
  },
  // Gigantisk, glødende kinolerret med svart ramme og burgunderrøde scenetepper (montert på lerretsveggen).
  cinemascreen: { label: 'Cinema screen', build: 'cinemascreen', size: [12.0, 4.4, 0.32], mount: 'wall', lift: 1.0, glow: 1.4, glowAt: 2.2 },
  // Maskinrom-vindu høyt på bakveggen med glødende projektorlinse.
  projectorbooth: { label: 'Projector window', build: 'projectorbooth', size: [2.2, 0.9, 0.14], mount: 'wall', lift: 4.3, glow: 0.45, glowAt: 0.45 },
  // Opplyst filmplakat i mørk ramme i foajeen (o.v velger plakat).
  movieposter: { label: 'Movie poster', build: 'movieposter', size: [0.82, 1.25, 0.08], mount: 'wall', lift: 1.15, glow: 0.2, glowAt: 0.6 },

  // ── THE CONSERVATORY ──
  // Viktoriansk smijerns-glasshusbue som spenner langs taket (o.v = spenn i meter, 10–18 m).
  conservatoryarch: { label: 'Glasshouse arch', build: 'conservatoryarch', size: [1.0, 1.4, 0.22], mount: 'ceiling' },
  gazebo: {
    label: 'Conservatory pavilion',
    file: 'pavillon',
    scale: 0.025,
    size: [4.619, 3.901, 4.0],
    inWater: true,
    ...ccBy('Pavillon 6-Eck 6', 'holz-bauplan.de', 'https://sketchfab.com/3d-models/pavillon-6-eck-6-942a97bcb3554e33b70332294bede8c0', 'https://sketchfab.com/holz-bauplan.de'),
  },
  gardenlamp: {
    label: 'Victorian lamp',
    file: 'garden_lamp',
    scale: 0.0024,
    size: [0.708, 2.976, 0.72],
    glow: 0.85,
    glowAt: 2.5,
    ...ccBy('Victorian Street Lamp', 'Discover', 'https://sketchfab.com/3d-models/victorian-street-lamp-b7cebcfb4b1c4d4a97e22072800704ca', 'https://sketchfab.com/Discovered', 'ground plane removed, scaled and optimized for real-time rendering'),
  },
  gardenbench: {
    label: 'Park bench',
    file: 'potting_bench',
    scale: 0.0098,
    size: [1.996, 0.745, 0.657],
    ...ccBy('Street Bench', 'donnichols', 'https://sketchfab.com/3d-models/street-bench-1ddafec2fda5430697aaf403b3deba96', 'https://sketchfab.com/donnichols'),
  },
  fountain: {
    label: 'Stone fountain',
    file: 'stone_fountain',
    scale: 0.009,
    size: [2.25, 2.264, 2.25],
    inWater: true,
    ...ccBy('Medieval Fountain Empty (Free)', 'wolfgar74', 'https://sketchfab.com/3d-models/medieval-fountain-empty-free-952a9c257db641229902c36abb97e8bc', 'https://sketchfab.com/wolfgar74'),
  },
  // Drivhus-plantebord i tre med terrakottapotter langs glassveggene.
  pottingbench: { label: 'Potting bench', build: 'pottingbench', size: [1.7, 1.05, 0.72] },

  // ── SUPERMARKET & ARCADE ──
  // Hengende midtgangsskilt i supermarkedet (o.v: AISLE 1..4, DAIRY, FROZEN, CHECKOUT).
  aislesign: { label: 'Aisle sign', build: 'aislesign', size: [1.9, 0.65, 0.12], mount: 'ceiling', glow: 0.18 },
  freezer: {
    label: 'Supermarket freezer',
    file: 'marked_freezer',
    scale: 0.024,
    turn: Math.PI / 2,
    size: [1.671, 1.115, 0.872],
    glow: 0.25,
    glowAt: 0.9,
    ...ccBy('Market Freezer', 'Escoly', 'https://sketchfab.com/3d-models/market-freezer-93231b2844174815b02705cde27f2abf', 'https://sketchfab.com/Escoly', 'glass lid removed, scaled and optimized for real-time rendering'),
  },
  clawmachine: {
    label: 'Claw machine',
    file: 'arcade_claw_machine',
    scale: 0.5,
    size: [0.931, 2.093, 1.145],
    glow: 0.28,
    glowAt: 1.5,
    ...ccBy('Claw Machine', 'Victoria Reinhold', 'https://sketchfab.com/3d-models/claw-machine-1bb221027d914639907eb6ea7f1551af', 'https://sketchfab.com/reinhold', 'glass enclosure removed, scaled and optimized for real-time rendering'),
  },
  // Glødende vegg-neonskilt i arkadehallen (o.v: ARCADE, TOKENS, PRIZES, OPEN).
  neonsign: { label: 'Arcade neon sign', build: 'neonsign', size: [1.6, 0.62, 0.08], mount: 'wall', lift: 2.05, glow: 0.42, glowAt: 0.3 },
};

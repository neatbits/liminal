// Katalogen over gjenstander (core/objects.js har reglene for hvor de står). Ren data.
import { BUILT_OBJECTS } from './object-catalog-built.js';
import { AIRPORT_OBJECTS } from './object-catalog-airport.js';
import { ccBy } from './object-credit.js';
import { ELECTRONIC_OBJECTS } from './object-catalog-electronics.js';
import { INTERIOR_OBJECTS } from './object-catalog-interiors.js';
import { MALL_OBJECTS } from './object-catalog-mall.js';
import { CHAIR_OBJECTS } from './object-catalog-chairs.js';
import { ROOM_OBJECTS } from './object-catalog-rooms.js';
import { STORE_OBJECTS } from './object-catalog-store.js';
import { STORY_OBJECTS } from './object-catalog-story.js';
import { PROP_OBJECTS } from './object-catalog-props.js';
import { PACK_OBJECTS } from './object-catalog-packs.js';
import { HOME_OBJECTS } from './object-catalog-home.js';
import { LIBRARY_OBJECTS } from './object-catalog-library.js';
import { BIOME_OBJECTS } from './object-catalog-biomes.js';
import { PLACE_OBJECTS } from './object-catalog-places.js';
import { CAMP_OBJECTS } from './object-catalog-camp.js';
import { SEAM_OBJECTS } from './object-catalog-seam.js';
import { METRO_OBJECTS } from './object-catalog-metro.js';
import { SHOP_OBJECTS } from './object-catalog-shops.js';
import { MARKET_OBJECTS } from './object-catalog-market.js';
import { DRESS_OBJECTS } from './object-catalog-dress.js';
import { HALL_OBJECTS } from './object-catalog-halls.js';
import { MUSEUM_OBJECTS } from './object-catalog-museum.js';
import { applyLooseSpecs } from './loose-props.js';

/**
 * Katalogen. size = [bredde, høyde, dybde] i meter slik gjenstanden står i rommet (selve filen
 * sentreres av world/objects.js), scale = skalering av modellfilen (size er allerede skalert),
 * file = models/<file>.glb, build = bygges av enkle former (world/props.js) i stedet for fil.
 * surface = høyden på en flate andre gjenstander kan stå på. fullSupport krever hele fotavtrykket på flaten.
 * structural = et fast bygningsstykke, sentrert i ruten og uten automatisk stabling.
 * edge = står på kanten bak ruten, som en vegg mellom to ruter (gjerdene i landskapet), og skyves aldri mot en vegg.
 * screen = området i teksturen
 * [u0, v0, u1, v1] der en skjerm viser sne-støy, glow = hvor sterkt den lyser opp rundt seg
 * (andel av et taklys). soft = myke lekeklosser: kan stables, og i gåmodus har de fysikk (de
 * dyttes, velter og faller ned) i stedet for å stå fast (world/softphysics.js). loose = lette
 * gjenstander som også har fysikk i gåmodus (men ikke stables): { mass (kg), com (tyngdepunktets
 * høyde, m), parts: [[x, y, z, hx, hy, hz], …] } – bokser målt fra bunnen; `radius` velger kule.
 * `pit` tillater gjenstanden på ballbingens topplag. `inWater`: står fast i en vannrute (banetauet), uten å flyte. mount = 'ceiling'
 * (henger under taket) eller 'wall' (henger på veggen bak seg, `lift` m over gulvet; uten mount
 * flytter lift gjenstanden opp, eller ned i gulvet med negativ verdi). gap = avstand fra veggen bak (m). spin = rad/s
 * (snurrer, f.eks. en takvifte). turn = dreining av modellfilen (radianer) så forsiden vender mot
 * +z. attribution = kreditering som lisensen krever (CC BY): vises med lenker på About-siden
 * (changes = hva vi har endret, f.eks. byttet grafikk).
 * Modellene er fra Poly Haven (CC0) med mindre annet står.
 */
export const OBJECTS = {
  tv: {
    label: 'CRT TV',
    file: 'television_crt',
    size: [0.8, 0.822, 0.7], // modellen × 2: et stort, gammelt TV
    scale: 2,
    screen: [0.691, 0.011, 0.994, 0.235],
    glow: 0.16,
    credit: 'Television 02 – Poly Haven (CC0)',
  },
  boombox: { label: 'Boombox', file: 'classic_boombox', size: [0.724, 0.47, 0.186], credit: 'Boombox – Poly Haven (CC0)' },
  laptop: { label: 'Laptop', file: 'classic_laptop', size: [0.326, 0.272, 0.243], scale: 0.5, credit: 'Classic Laptop – Poly Haven (CC0)' },
  desk: { label: 'Office desk', file: 'office_desk', size: [2, 0.788, 0.947], surface: 0.788, credit: 'Metal Office Desk – Poly Haven (CC0)' },
  fan: { label: 'Ceiling fan', file: 'ceiling_fan', size: [1.463, 0.516, 1.463], mount: 'ceiling', spin: 2.2, credit: 'Ceiling Fan – Poly Haven (CC0)' },
  clock: { label: 'Wall clock', file: 'wall_clock', size: [0.32, 0.32, 0.047], mount: 'wall', lift: 1.95, live: { cover: true, radius: 0.42 }, credit: 'Wall Clock – Poly Haven (CC0)' },
  console: { label: 'Game console', file: 'gaming_console', size: [0.325, 0.1, 0.319], credit: 'Gaming Console – Poly Haven (CC0)' },
  gamepad: { label: 'Game controllers', file: 'game_pad', size: [0.404, 0.019, 0.435], credit: 'Game Pad – Poly Haven (CC0)' },
  cassette: { label: 'Cassette player', file: 'cassette_player', size: [0.129, 0.237, 0.049], walk: true, credit: 'Cassette Player – Poly Haven (CC0)' },
  sofa: {
    label: 'Sofa',
    file: 'couch',
    turn: Math.PI / 2, // modellen står på langs med ryggen mot +x
    scale: 0.027,
    size: [2.001, 0.862, 0.916],
    ...ccBy('Old Reliable Couch', 'Jace B.', 'https://sketchfab.com/3d-models/old-reliable-couch-c9a365e5ba9f456db4887dc1e5f4b5d5', 'https://sketchfab.com/snomss'),
  },
  // Fra Sketchfab (CC BY): krever kreditering, se attribution og About-siden.
  arcade2: {
    label: 'Arcade cabinet',
    file: 'arcade_machine_2',
    scale: 0.27,
    size: [0.678, 2.145, 0.725], // hele geometrien, inkludert delen skjult under gulvet
    lift: -0.305, // kabinettets bunn ligger 0,300 m over modellens laveste punkt
    // Grafikken (sider, skjerm, toppskilt, panel) er byttet ut med egen (scripts/arcade-art.mjs).
    credit: '“Arcade Machine” by Bruno Macena (CC BY 4.0), with new artwork',
    attribution: {
      title: 'Arcade Machine',
      changes: 'artwork replaced with ten original game designs',
      source: 'https://sketchfab.com/3d-models/arcade-machine-e9f530f79c674880ad48ff23b5cf5ed1',
      author: 'Bruno Macena',
      authorUrl: 'https://sketchfab.com/Macena',
      license: 'CC BY 4.0',
      licenseUrl: 'http://creativecommons.org/licenses/by/4.0/',
    },
  },
  register: {
    label: 'Cash register',
    file: 'cash_register',
    scale: 0.05,
    size: [0.423, 0.257, 0.362],
    ...ccBy('Cash Register', 'BumBácBonifác', 'https://sketchfab.com/3d-models/cash-register-1e04d7a73a004e2380e2ee715ce7bd06', 'https://sketchfab.com/ondraman43'),
  },
  dinerchair: {
    label: 'Diner chair',
    file: 'diner_chair',
    scale: 0.00094,
    size: [0.451, 0.88, 0.524],
    ...ccBy('Diner Chair', 'pleatham', 'https://sketchfab.com/3d-models/diner-chair-b10ee58a01b649d381598d899850176c', 'https://sketchfab.com/pleatham'),
  },
  dinerset: {
    label: 'Diner table set',
    file: 'diner_table_chair_set',
    scale: 1,
    size: [0.889, 0.827, 1.419],
    ...ccBy('Retro Diner Table Set', 'deleted_cube', 'https://sketchfab.com/3d-models/retro-diner-table-set-307918ddc85645da9805b105584ee77b', 'https://sketchfab.com/deleted_cube'),
  },
  officechair: {
    label: 'Office chair',
    file: 'office_chair',
    scale: 1,
    size: [0.678, 1.062, 0.722],
    ...ccBy('Office chair', 'AK STUDIO', 'https://sketchfab.com/3d-models/office-chair-af2f07d06f6349158c1d24d87f5ceb95', 'https://sketchfab.com/inven2000'),
  },
  desk2: {
    label: 'Office desk (wood)',
    file: 'office_desk_2',
    scale: 4.3,
    size: [1.402, 0.8, 0.602],
    surface: 0.8,
    ...ccBy('Office desk', 'ms_Butor', 'https://sketchfab.com/3d-models/office-desk-bf2f5c812068489c92188cde9932ef0d', 'https://sketchfab.com/butortervezo'),
  },
  pc: {
    fullSupport: true,
    label: 'Retro PC',
    file: 'retro_pc_with_screen',
    scale: 0.15, // bordplaten og matta modellen kom med er fjernet (model.json)
    size: [0.783, 0.409, 0.662],
    ...ccBy('PC', 'PixelAudaz', 'https://sketchfab.com/3d-models/pc-14a47b56707c4404bb5c9981c4b04531', 'https://sketchfab.com/laeljd'),
  },
  soda: {
    label: 'Soda machine',
    file: 'soda_machine',
    scale: 0.0225,
    size: [1.012, 1.8, 0.9],
    ...ccBy('Soda Machine', 'charlesmconard', 'https://sketchfab.com/3d-models/soda-machine-ab98557c5e3e495e8268754413cf29b5', 'https://sketchfab.com/charlesmconard'),
  },
  flamingo: {
    label: 'Flamingo float',
    file: 'fkamingo_float',
    scale: 1.25,
    size: [1.163, 0.889, 1.164],
    floats: true,
    ...ccBy('Flamingo Pool Float 3D Model', 'Mohammad Rajabloo', 'https://sketchfab.com/3d-models/flamingo-pool-float-3d-model-d1c4beb004c6415d8b04de9cf7a74163', 'https://sketchfab.com/MohammadRajabloo'),
  },
  donut: {
    label: 'Donut float',
    file: 'inflatable_donut',
    scale: 50, // kilden er i et par centimeter
    size: [1.095, 0.265, 1.095],
    floats: true,
    ...ccBy('Donut Inflatable', 'Holly_Climpson', 'https://sketchfab.com/3d-models/donut-inflatable-97b38f168d2e4235841803f2f90fbd0a', 'https://sketchfab.com/Holly_Climpson'),
  },
  plasticchair: {
    label: 'Plastic chair',
    file: 'simple_plastic_chair',
    scale: 0.75,
    size: [0.609, 0.803, 0.604],
    // Lett: dyttes, velter og kan havne i bassenget. Bein, sete, rygg og armlener.
    loose: {
      mass: 2.5,
      com: 0.42,
      parts: [
        [-0.26, 0.2, -0.22, 0.025, 0.2, 0.025],
        [0.26, 0.2, -0.22, 0.025, 0.2, 0.025],
        [-0.26, 0.2, 0.24, 0.025, 0.2, 0.025],
        [0.26, 0.2, 0.24, 0.025, 0.2, 0.025],
        [0, 0.42, 0.04, 0.28, 0.025, 0.21],
        [0, 0.62, -0.24, 0.27, 0.18, 0.03],
        [-0.29, 0.6, 0.02, 0.02, 0.02, 0.2],
        [0.29, 0.6, 0.02, 0.02, 0.02, 0.2],
      ],
    },
    ...ccBy('Simple Plastic Chair', 'Artem P', 'https://sketchfab.com/3d-models/simple-plastic-chair-3f63a5ab46df4f78a5df646001a5fced', 'https://sketchfab.com/temp0.crazy'),
  },
  tvbench: {
    label: 'TV bench',
    file: 'tv_bench',
    scale: 0.0254, // modellen er i tommer
    size: [1.8, 0.6, 0.42],
    surface: 0.6, // TV-en står oppå
    gap: 0.28, // trukket ut fra veggen: det store TV-et (0,7 m dypt) står med forkanten i flukt og baksiden mot veggen
    ...ccBy('Brunn Design KAALM Lowboard Sand', 'Brunn Design', 'https://sketchfab.com/3d-models/brunn-design-kaalm-lowboard-sand-b4c4b0b7ad85457a84e5ea6f947cdc19', 'https://sketchfab.com/brunndesign'),
  },
  deckchair: {
    label: 'Deck chair',
    file: 'deck_chair',
    scale: 1.56, // modellen er for liten: 0,6 m bred
    turn: -Math.PI / 2, // forsiden mot +z
    size: [0.601, 0.838, 0.948],
    ...ccBy('deck chair', 'MaX3Dd', 'https://sketchfab.com/3d-models/deck-chair-38de6171cbeb41c5bdc49c07df76ede9', 'https://sketchfab.com/MaX3Dd'),
  },
  playground: {
    label: 'Playground set',
    file: 'playground_model',
    scale: 20, // modellen er i rare enheter: × 20 gir 2,4 m høyde
    size: [4.687, 2.41, 2.776],
    ...ccBy('Playground set', 'Rasputnik00', 'https://sketchfab.com/3d-models/playground-set-04d81b7497634b5f8110a4b99656ae78', 'https://sketchfab.com/Rasputnik00'),
  },
  divingboard: {
    label: 'Diving board',
    file: 'diving_board',
    scale: 0.26, // 5,2 m langt, brettet 0,84 m over gulvet
    shift: 1.9, // foten på kanten og brettet ca. 4 m ut over vannet (fram fra ruten)
    walk: { top: 0.835, width: 0.7, climb: 0.6, spring: true }, // man går ut på brettet og hopper (core/object-walk.js)
    size: [1.466, 1.717, 5.195],
    ...ccBy('Diving Board', 'danielisthebosss', 'https://sketchfab.com/3d-models/diving-board-581cc7f80f4f44a7a0f535b4df44d93b', 'https://sketchfab.com/danielisthebosss'),
  },
  duck: { label: 'Rubber duck', file: 'rubber_duck', size: [0.214, 0.286, 0.3], floats: true, credit: 'Rubber Duck Toy – Poly Haven (CC0)' },
  // Lekebåten: like stor som endene; i Pool Day kan man styre den (view3d/toy-boat.js).
  toyboat: {
    label: 'Toy boat', file: 'toy_boat', scale: 0.058, size: [0.171, 0.266, 0.401], floats: true,
    ...ccBy('Toy Boat', 'Pablo88', 'https://sketchfab.com/3d-models/toy-boat-3c96a2a3f207411987c6151e680b72d2', 'https://sketchfab.com/Pablo88'),
  },
  // Havet i Noclip (gen/sea.js): båten man styrer over til havnen (view3d/sea-boat.js; modellen har baugen mot −z) og bryggen i begge
  // ender, som man går ut på: dekket står i kaihøyde uansett dybde (sink), og den ligger inntil kaien (shift: rutene er 7 m, bryggen 6,2).
  boat: {
    label: 'Boat', file: 'boat', turn: Math.PI, size: [4.269, 8.55, 6.926], floats: true,
    ...ccBy('Boat', 'Mario Libera', 'https://sketchfab.com/3d-models/boat-57b1ca19f1484559b22c4b8ad408559d', 'https://sketchfab.com/kiolib'),
  },
  // Flyet i Noclip 39 (gen/flight.js, world/flight-world.js): åpent propell-mikrofly, ~6,8 m vingespenn, nesen mot −z.
  plane: {
    label: 'Plane', file: 'propeller_plane', scale: 0.76, turn: Math.PI, size: [6.81, 2.1, 4.21],
    ...ccBy('HM Airplane', 'Gajk.Mv', 'https://sketchfab.com/3d-models/hm-airplane-c0b62bee838c439db48bf4b4d4884ef1', 'https://sketchfab.com/Gajk.Mv'),
  },
  // Fyret på holmen sin (havet): står i vannet med klippen 1,5 m under flaten; lyset i toppen går rundt (beam: lykta, sett fra midten av
  // gjenstanden og bunnen av modellen, og sekunder per runde; world/lighthouse.js).
  lighthouse: {
    label: 'Lighthouse', file: 'lighthouse', scale: 0.25, size: [21.32, 18.49, 10.34], inWater: true, sink: 1.5, beam: { at: [3.51, 16.53, -0.54], turn: 9 },
    ...ccBy('LightHouse', 'DoobiDooba', 'https://sketchfab.com/3d-models/lighthouse-0c58bdf80b5b4f1cb858dd12fad416c3', 'https://sketchfab.com/DoobiDooba'),
  },
  pier: {
    label: 'Pier', file: 'pier', scale: 0.01, size: [2.825, 1.978, 6.22], inWater: true, sink: 0.81, shift: -0.39, walk: { top: 0.95, width: 2.4 },
    ...ccBy('Old pier (Game ready)', 'PT34', 'https://sketchfab.com/3d-models/old-pier-game-ready-3c21842960a74452a13609a584f38762', 'https://sketchfab.com/PT34'),
  },
  ...INTERIOR_OBJECTS,
  ...ELECTRONIC_OBJECTS,
  ...MALL_OBJECTS,
  ...CHAIR_OBJECTS,
  ...ROOM_OBJECTS,
  ...BUILT_OBJECTS, // bygget av enkle former (object-catalog-built.js)
  ...AIRPORT_OBJECTS, // flyplassterminalen (object-catalog-airport.js)
  ...STORE_OBJECTS, // bilene og det klassiske møbelsettet (object-catalog-store.js)
  ...STORY_OBJECTS, // tingene brevene i Noclip snakker om (object-catalog-story.js)
  ...PROP_OBJECTS, // flipperspill, kofferter, kasser, rullestol, kantinebord, tavle og kontorting (object-catalog-props.js)
  ...PACK_OBJECTS, // sykehus-, hotell-, kontor-, butikk- og bassengting fra modellpakkene (object-catalog-packs.js)
  ...HOME_OBJECTS, // kjøkken, stue og bakgård (object-catalog-home.js)
  ...LIBRARY_OBJECTS, // biblioteket: lenestol, bokskap, skap, stol, lampe og lesebord (object-catalog-library.js)
  ...BIOME_OBJECTS, // de fem nye biomene: T-bane, kino, vinterhage, supermarked og arkade (object-catalog-biomes.js)
  ...PLACE_OBJECTS, // stedene i Noclip 4–8, 19 og 26: bilvasken, selskapsrommene, butikkfrontene og badelandet (object-catalog-places.js)
  ...CAMP_OBJECTS, // leiren i Noclip: sekken, teltet, bålet, liggeunderlaget, puten og veden (object-catalog-camp.js)
  ...SEAM_OBJECTS, // overgangene med en scene i Noclip: heisen, toget, svingdøra, kassa … (object-catalog-seam.js)
  ...SHOP_OBJECTS, // butikkene i kjøpesenteret (object-catalog-shops.js)
  ...MARKET_OBJECTS, // supermarkedet: reoler med varer, kjøl, frys, pallreoler og handlevogner (object-catalog-market.js)
  ...MUSEUM_OBJECTS, // museet, hotellene og kinosalen (object-catalog-museum.js)
  ...HALL_OBJECTS, // salene under utsiktsnivåene i Noclip (object-catalog-halls.js)
  ...DRESS_OBJECTS, // bjelker og pilastre, flyplassen, klasserommet, sykehuset og neonet i arkaden (object-catalog-dress.js)
  ...METRO_OBJECTS, // T-banevogna på nivå 3 i Noclip (object-catalog-metro.js)
};

applyLooseSpecs(OBJECTS);

export const OBJECT_IDS = Object.keys(OBJECTS);

// Gjenstander som bygges av enkle former i stedet for modellfiler (OBJECTS med `build`):
// gatekjøkkenkiosken (props-kiosk.js), et kafébord med tre stoler og butikkinnredning (props-shop.js).
// Returnerer deler i samme format som de lastede modellene.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { shelf, counter } from './props-shop.js';
import { soft, SOFT_COLORS } from './props-soft.js';
import { kiosk, SIGNS, THEME_SIGNS, KIOSK } from './props-kiosk.js';
import { ceilingAt, floorAt } from '../core/heights.js';
import { WATER_SURFACE } from '../core/level.js';
import { playball } from './props-ball.js';
import { THROW_BUILDERS } from './props-throw.js';
import { halfwall } from './props-half-wall.js';
import { mirror, noclipmark, letter, photo, walldoor, darkwindow, floorvent, archiveshelf, elevator, glasswall } from './props-rooms.js';
import { hoop, ortable, surgicallamp, morguewall, gurney } from './props-institution.js';
import { boiler } from './props-cellar.js';
import { picketfence, picketfence3, housewindow } from './props-meadow.js';
import { fids, carousel, stanchion, checkin, luggagecart } from './props-airport.js';
import { chalk, chalkfloor, blanket, bellstand, walldrawer, drawing, receipt, letterrows } from './props-story.js';
import { cityplaque, archiveslot, cityblueprint, uvmark, archiveprojector, tripodscreen } from './props-archive.js';
import { schoolclock, sheetchair, sheetarmchair, sheetsofa, sheetwardrobe, sheetpiano, sheetlamp } from './props-scenes.js';
import { shoes, pen, chalkstick, note, clipboard, pricetag, boxname, fidsgate0, speaker } from './props-letters.js';
import { lanerope, startblock, shower, swimladder } from './props-pool.js';
import { swimLadderDepth } from '../core/pool-ladders.js';
import { trampoline, TRAMPOLINE_LOOK } from './props-play.js';
import { courtlines, COURT_LOOK } from './props-court.js';
import { stallrow, litwindow } from './props-lot.js';
import { librarystack, openbook } from './props-library.js';
import { duckbelt, controldesk } from './props-poolday.js';
import { sconce, rug, fireglow, logbasket, duckshelf } from './props-poolday-lounge.js';
import { saunastove, saunabench } from './props-poolday-extras.js';
import { limenboard, limenlamp } from './props-limen.js';
import { subwaycar, subwaytrack, subwayedge, turnstile, subwaysign } from './props-subway.js';
import { cinemaseat, cinemascreen, projectorbooth, movieposter } from './props-cinema.js';
import { conservatoryarch, gazebo, gardenlamp, pottingbench } from './props-conservatory.js';
import { towerface, rooftop, stairgate } from './props-city.js';
import { citymodel, modeltower } from './props-model-city.js';
import { aislesign, freezer, neonsign } from './props-biomes-extra.js';
import { washbrush, washarch, floorarrow, washsign, boomgate } from './props-carwash.js';
import { balloons, bunting, partyset, cakebox, partysign } from './props-party.js';
import { shutter, bedsign, serverrack } from './props-shopfront.js';
import { lifeguard, paspeaker, microphone, rock } from './props-waterpark.js';
import { waterfall } from './props-waterfall.js';
import { campillow } from './props-camp.js';
import { metrosleeve } from './props-metro.js';
import { malldirectory, payphone, mallclock } from './props-mall80s.js';
import { envconsole } from './props-env-console.js';
import * as boutique from './props-shops.js';
import { DRESS, dressKey } from './props-dress.js';
import * as hallsA from './props-halls-a.js';
import * as museum from './props-museum.js';
import * as hotel from './props-hotel.js';
import { HALLS_B, GOLF_HOLES } from './props-halls-b.js';
import { MINIGOLF_BUILDERS } from './props-minigolf.js';
import * as seamA from './props-seam-a.js';
import * as seamB from './props-seam-b.js';
import * as seamC from './props-seam-c.js';

const SEAM_BUILDERS = { ...seamA, ...seamB, ...seamC }; // overgangene med en scene i Noclip (gen/seam-pieces.js)
import { courtFrame } from '../core/court.js';
import { looksOf } from '../core/looks.js';

/** Hvilken variant en gjenstand får (fast for samme rute): nøkkel til bufferet av ferdige deler. */
export function propKey(def, level, o) {
  if (def.build === 'halfwall') return `halfwall:${level.theme}:${level.look ?? 0}`;
  if (def.seam) return `${def.build}:${o.v ?? 0}`; // overgangene med en scene: tallet, fargen eller siden (core/object-catalog-seam.js)
  if (def.build === 'playball') return `playball:${(o.v ?? (o.x * 7 + o.z * 13)) % 4}`;
  if (def.build === 'arcball') return `arcball:${(o.v ?? (o.x * 7 + o.z * 13)) % 3}`;
  if (def.build === 'soft') return `soft:${o.id}:${(o.v ?? (o.x * 7 + o.z * 13)) % SOFT_COLORS.length}`;
  // Trampolinene: fargen på duken, og i neonrommet lyser duken og stripene selv (som under UV-lys).
  if (def.build === 'trampoline') return `trampoline:${o.id}:${(o.v ?? (o.x * 7 + o.z * 13)) % TRAMPOLINE_LOOK.MATS.length}:${looksOf(level.theme)?.[level.look ?? 0]?.label === 'Neon' ? 1 : 0}`;
  // Baneoppmerkingen: målene på idrettsgulvet rundt ruten (core/court.js) og fargene.
  if (def.build === 'courtlines') {
    const { L, W, dx, dz } = courtFrame(level, o);
    return `courtlines:${L}:${W}:${dx * 2}:${dz * 2}:${(o.v ?? (o.x * 7 + o.z * 13)) % COURT_LOOK.length}`;
  }
  if (def.build === 'stallrow') return `stallrow:${o.v ?? 4}`; // antall felt (gen/empty-lot.js)
  if (def.build === 'librarystack') return `librarystack:${(o.v ?? (o.x * 7 + o.z * 13)) % 4}`; // bøkenes oppstilling (props-library.js)
  if (def.build === 'chalk') return `chalk:${o.v ?? 0}:${def.small ? 1 : 0}`; // teksten (gen/story.js CHALK)
  if (def.build === 'chalkfloor') return `chalkfloor:${o.v ?? 10}`;
  if (def.build === 'note' || def.build === 'clipboard' || def.build === 'boxname') return `${def.build}:${o.v ?? 0}`; // teksten (gen/story-more.js)
  if (def.build === 'cityplaque' || def.build === 'cityblueprint') return `${def.build}:${o.cityArchive ?? 1}`;
  if (def.build === 'archiveslot') return `archiveslot:${o.archiveMissing ?? 1}`;
  if ((def.build === 'cinemascreen' || def.build === 'projectorbooth') && o.off) return `${def.build}:off`;
  if (def.build === 'uvmark') return `uvmark:${o.uvDepth ?? 0}`;
  if (['subwaysign', 'movieposter', 'aislesign', 'neonsign'].includes(def.build)) return `${def.build}:${o.v ?? (o.x * 7 + o.z * 13) % 6}`;
  if (def.build === 'conservatoryarch') return `conservatoryarch:${o.v ?? 14}`;
  // Stedene i Noclip 4–8, 19 og 26 (core/object-catalog-places.js): fargen/varianten i o.v; portalen i bilvasken når ned til gulvet.
  if (['washbrush', 'floorarrow', 'washsign', 'balloons', 'bunting', 'partyset', 'partysign', 'bedsign', 'serverrack', 'rock'].includes(def.build)) return `${def.build}:${o.v ?? (o.x * 7 + o.z * 13) % 6}`;
  if (def.build === 'shutter') return `shutter:${o.v ?? (o.x * 7 + o.z * 13) % 8}:${o.state ?? 0}`;
  if (def.build === 'washarch') return `washarch:${o.v ?? 6}:${Math.round((ceilingAt(level, o.x, o.z) - floorAt(level, o.x, o.z) - def.size[1]) * 10) / 10}`;
  // Betongbyen (gen/overlook-city.js): fasaden har målene sine i o.face; uten dem (editoren) en liten blokk på fire etasjer.
  if (def.build === 'towerface') {
    const f = o.face ?? { L: 5, H: 130, style: (o.x + o.z) % 3, seed: o.x * 7 + o.z * 13, lit: 20 };
    return `towerface:${f.L}:${f.H}:${f.style}:${f.seed}:${f.lit}:${f.core ?? -99}:${f.door ?? 0}:${f.ground === false ? 0 : 1}:${f.back ?? 50}`;
  }
  if (def.build === 'citymodel') return `citymodel:${o.v ?? (o.x * 7 + o.z * 13) % 16}`; // biten av byen (props-model-city.js)
  if (def.build === 'rooftop') return `rooftop:${o.v === 3 ? 3 : (o.v ?? (o.x * 7 + o.z * 13)) % 3}`; // 3: den lave takluka
  // Banetauet: lengden (o.v, meter) og vannflaten over bassengbunnen der det står (cm), så flottørene ligger i flaten.
  if (def.build === 'lanerope') return `lanerope:${o.v ?? 10}:${Math.round((WATER_SURFACE - floorAt(level, o.x, o.z)) * 100)}`;
  if (def.build === 'swimladder') return `swimladder:${Math.round(swimLadderDepth(level, o) * 10)}`;
  if (def.build === 'limenlamp') return `limenlamp:${Math.max(4, Math.round((ceilingAt(level, o.x, o.z) - floorAt(level, o.x, o.z) - 2.04) * 10))}`;
  if (def.build === 'fids') return `fids:${o.v ?? (o.x * 7 + o.z * 13) % 3}`;
  if (def.build === 'checkin') return `checkin:${o.v ?? (o.x * 3 + o.z * 5) % 6}`;
  if (def.build === 'elevator') return `elevator:${o.v ?? (o.x * 7 + o.z * 13) % 6}`;
  if (def.build === 'counter' && o.v !== undefined) return `counter:${o.v}`; // butikktypen (gen/mall-shops.js)
  // Butikkene i kjøpesenteret (core/object-catalog-shops.js): butikktypen eller varene i o.v.
  if (boutique.VARIANTS[def.build]) return `${def.build}:${(o.v ?? (o.x * 7 + o.z * 13)) % boutique.VARIANTS[def.build]}`;
  if (def.build === 'museumplinth' || def.build === 'museumpanel') return `${def.build}:${(o.v ?? (o.x * 7 + o.z * 13)) % 12}`;
  if (def.build === 'balltable') return `balltable:${(o.v ?? 0) % 2}`;
  if (def.build === 'golflane') return `golflane:${(o.v ?? (o.x * 7 + o.z * 13)) % GOLF_HOLES}`;
  if (DRESS[def.build]) return dressKey(def, level, o);
  if (def.build !== 'kiosk') return def.build;
  // Kiosken er bygget inn i veggen (props-kiosk.js): skiltet, temaets tapet, høyden opp til taket der den står og tilstanden
  // (gitteret oppe halvparten av gangene, halvveis nede eller nede ellers; ett dødt lysrør hver tredje gang).
  const h = ((o.x * 73856093) ^ (o.z * 19349663)) >>> 0;
  const sign = THEME_SIGNS[level.theme] ? level.theme : h % SIGNS.length;
  const room = Math.round(Math.min(KIOSK.HIGH, Math.max(KIOSK.LOW, ceilingAt(level, o.x, o.z) - floorAt(level, o.x, o.z))) * 10);
  const roll = (h >>> 5) % 10;
  const state = (roll < 5 ? 0 : roll < 8 ? 1 : 2) + ((h >>> 9) % 3 === 0 ? 3 : 0);
  return `kiosk:${sign}:${level.theme}:${level.look ?? 0}:${room}:${state}`;
}

/** Rør (stålramme) fra a til b: [x, y, z]. */
function tube(r, a, b) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, d.length(), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/**
 * En kafestol (forsiden mot +z): stålrør der de bakre beina fortsetter opp som stolper for
 * ryggen, tverrstag under setet, polstret sete og en rygg som heller litt bakover.
 * @returns {{ frame, vinyl }} geometrier i stolens egne koordinater
 */
function chair() {
  const r = 0.013;
  const w = 0.2; // halv bredde mellom rørene
  const tilt = 0.06; // så mye ryggen heller bakover per meter
  const back = (y) => -0.2 - (y - 0.45) * tilt;
  const frame = [];
  for (const x of [-w, w]) {
    frame.push(tube(r, [x, 0, 0.19], [x, 0.44, 0.19])); // forbein
    frame.push(tube(r, [x, 0, -0.2], [x, 0.45, -0.2]), tube(r, [x, 0.45, -0.2], [x, 0.9, back(0.9)])); // bakbein og ryggstolpe
    frame.push(tube(r, [x, 0.41, 0.19], [x, 0.41, -0.2])); // stag under setet
  }
  frame.push(tube(r, [-w, 0.16, 0.19], [w, 0.16, 0.19]), tube(r, [-w, 0.16, -0.2], [w, 0.16, -0.2]));
  const seat = box(0.44, 0.07, 0.43, 0, 0.46, 0);
  const rest = box(0.42, 0.27, 0.05, 0, 0, 0);
  rest.rotateX(-Math.atan(tilt));
  rest.translate(0, 0.74, back(0.74) - 0.02);
  return { frame, vinyl: [seat, rest] };
}

/** Kafébordet: rundt bord med søyle og tre stoler i burgunder vinyl som vender mot bordet. */
function cafe() {
  const frame = [];
  const vinyl = [];
  for (const a of [Math.PI * 0.15, Math.PI * 0.85, Math.PI * 1.5]) {
    const c = chair();
    const ry = Math.atan2(-Math.cos(a), -Math.sin(a)); // forsiden mot bordet
    for (const g of [...c.frame, ...c.vinyl]) {
      g.rotateY(ry);
      g.translate(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6);
    }
    frame.push(...c.frame);
    vinyl.push(...c.vinyl);
  }
  return parts([
    { color: '#ece6d6', geoms: [cylinder(0.4, 0.03, 0, 0.75, 0, 24)] },
    { color: '#3b3b3b', geoms: [cylinder(0.03, 0.72, 0, 0.37, 0), cylinder(0.22, 0.02, 0, 0.01, 0, 20)] },
    { color: '#9a9ca0', geoms: frame },
    { color: '#6e2a2a', geoms: vinyl },
  ]);
}

const BUILDERS = { kiosk, cafe, shelf, counter, soft, playball, ...THROW_BUILDERS, halfwall, mirror, noclipmark, letter, photo, walldoor, darkwindow, floorvent, archiveshelf, elevator, glasswall, hoop, ortable, surgicallamp, morguewall, gurney, boiler,
  fids, carousel, stanchion, checkin, luggagecart, chalk, chalkfloor, blanket, bellstand, walldrawer, drawing, receipt, letterrows,
  picketfence, picketfence3, housewindow, lanerope, startblock, shower, swimladder, trampoline, courtlines,
  stallrow, litwindow, shoes, pen, chalkstick, note, clipboard, pricetag, boxname, cityplaque, archiveslot, cityblueprint, uvmark, archiveprojector, tripodscreen, fidsgate0, speaker, librarystack, openbook, duckbelt, controldesk, sconce, rug, fireglow, logbasket, duckshelf, saunastove, saunabench, limenboard, limenlamp,
  subwaycar, subwaytrack, subwayedge, turnstile, subwaysign, cinemaseat, cinemascreen, projectorbooth, movieposter, conservatoryarch, gazebo, gardenlamp, pottingbench, aislesign, freezer, neonsign,
  schoolclock, sheetchair, sheetarmchair, sheetsofa, sheetwardrobe, sheetpiano, sheetlamp, towerface, rooftop, stairgate, citymodel, modeltower,
  washbrush, washarch, floorarrow, washsign, boomgate, balloons, bunting, partyset, cakebox, partysign, shutter, bedsign, serverrack, lifeguard, paspeaker, microphone, rock, waterfall,
  campillow, metrosleeve, malldirectory, payphone, mallclock, envconsole, ...boutique.BUILD, ...DRESS, ...hallsA, ...museum, ...hotel, ...HALLS_B, ...MINIGOLF_BUILDERS, ...SEAM_BUILDERS };

/** Delene til en bygget gjenstand (key fra propKey). */
export function buildProp(key) {
  const build = BUILDERS[key.split(':')[0]];
  if (!build) throw new Error(`Unknown prop: ${key}`);
  return build(key);
}

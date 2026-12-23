// Bakt lys: hver vertex får lys fra armaturer innenfor en radius, med siktlinje gjennom
// rutenettet (vegger, lavere tak, bassengkanter og dekkeplater kaster skygge). Blinkende lys
// bakes i egne grupper. Et lys i en rute med dekke gir én armatur i hver etasje.
import { LIGHT, TILE, canHaveLight, getTile, inBounds, WATER_SURFACE } from '../core/level.js';
import { ledLights } from '../core/leds.js';
import { panelLights } from '../core/panels.js';
import { ceilingAt, floorAt, deckAt, SLAB } from '../core/heights.js';
import { glowSources } from '../core/objects.js';
import { windows, skyOf } from '../core/windows.js';
import { getTheme } from '../core/themes.js';
import { hexToLinear } from './color.js';
import { openPoint } from '../core/corners.js';
import { lightGrid, lightSampleKey, windowNeighbours } from './light-grid.js';
import { mallRoof } from '../core/mall-roof.js';
import { pillarContains } from '../core/pillars.js';
import { cellHeights, lineOfSight, settle } from './sightline.js';
import { CRAWL } from '../core/crawl.js';
import { outdoorMask } from '../core/houses.js';
import { createDaylight, flightDaylight } from './daylight.js';
import { bounceLight, bounceFactor } from './bounce.js';
import { lobeFor, lobeEmit, LOBES } from './lamp-lobe.js';
import { lampSpread, lampVisibility, SOFT } from './soft-shadow.js';

export { cellHeights, lineOfSight }; // samlet her for de mange som allerede importerer dem fra lighting.js

export const FLICKER_GROUPS = 4;
export const LIGHT_DROP = 0.15; // lyskilden sitter litt under taket
export const HANG = 8; // i høyere rom bakes lyset som en søyle fra taket ned hit (`low`), så det når gulvet

export function flickerGroup(x, z) {
  return (((x * 73856093) ^ (z * 19349663)) >>> 0) % FLICKER_GROUPS;
}

/**
 * Alle armaturer i rommet: { cx, cz, x, z, y, top, ceil, low?, state, group }, pluss lyskilder uten
 * armatur (object: true – de surrer ikke): svakt lys fra skjermer og dagslys fra vinduer, med
 * egen farge (rgb, lineær) og styrke (power) i forhold til et taklys.
 */
export function collectLights(level) {
  const out = [];
  const roof = mallRoof(level);
  const { bounce, light, fixture } = getTheme(level.theme); // bounce: lyset som spretter fra gulvet (world/bounce.js)
  const lobe = lobeFor(fixture); // formen på lyset fra armaturen (world/lamp-lobe.js)
  const spread = lampSpread(fixture); // armaturens lysende flate, for myke skyggekanter (world/soft-shadow.js)
  const lampColor = bounce ? hexToLinear(light.color) : null;
  const bare = new Set((level.lifts ?? []).map(({ lamp: [x, z] }) => z * level.w + x)); // heisens egen lampe (world/lift-doors.js)
  const open = outdoorMask(level); // under åpen himmel er det ikke noe tak å henge en lampe i (core/houses.js)
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      const i = z * level.w + x;
      const state = level.lights[i];
      if (state === LIGHT.NONE || open?.[i] || !canHaveLight(level.tiles[i]) || pillarContains(level, x + .5, z + .5)) continue;
      // level.lampGroup (Pool Day) eller level.followLights (Noclip følgelys i 4 bånd langs x): bakes som blinkegrupper så de kan styres live.
      const band = level.followLights ? Math.min(FLICKER_GROUPS - 1, Math.floor((x / Math.max(1, level.w)) * FLICKER_GROUPS)) : null;
      let group = level.lampGroup ?? band ?? flickerGroup(x, z);
      let lit = (level.lampGroup != null || band != null) && state === LIGHT.ON ? LIGHT.FLICKER : state;
      // En leir i Noclip (gen/camp-site.js): alle lampene i rommet rundt lykta (også de som blinker) bakes i én kanal, så de kan slukkes;
      // blinkende lamper utenfor holdes ute av den og lyktas kanal.
      const camp = level.camp;
      if (camp?.room[i] && (state === LIGHT.ON || state === LIGHT.FLICKER)) [group, lit] = [camp.dim, LIGHT.FLICKER];
      else if (camp && (group === camp.dim || group === camp.fire)) group = group % 2;
      const d = deckAt(level, x, z);
      // Med dekke: én armatur under dekket og én under taket over det. Armaturen sitter alltid i taket
      // (top = ceil). I rom høyere enn HANG lyser den som en søyle fra taket ned til HANG over gulvet
      // (low, se gather): gulvet får like mye lys som fra en lampe der nede, uten hengende lamper.
      const floors = d ? [floorAt(level, x, z), d] : [floorAt(level, x, z)];
      (d ? [d - SLAB, ceilingAt(level, x, z)] : [ceilingAt(level, x, z)]).forEach((ceil, k) => {
        if(roof?.mask[i] && (!d||k===1))return;
        const low = Math.min(ceil, floors[k] + (level.hang ?? HANG)); // level.hang: et rom som vil ha lyset lenger ned (mezzaninen)
        out.push({ cx: x, cz: z, x: x + 0.5, z: z + 0.5, y: ceil - LIGHT_DROP, top: ceil, ceil, state: lit, group, ...(low < ceil ? { low: low - LIGHT_DROP } : {}), ...(bare.has(i) ? { bare: true } : {}), ...(lobe ? { lobe, spread } : {}) });
        if (bounce) out.push(bounceLight(out[out.length - 1], floors[k], bounce, lampColor));
      });
    }
  }
  for (const { hex, ...g } of glowSources(level)) {
    if (!inBounds(level, g.cx, g.cz)) continue;
    // fire (gløden i vedovnen, Pool Day): i blinkegruppen level.fireGroup, så den kan tennes, slukkes og flakke (view3d/pool-controls.js).
    const fire = g.fire && level.fireGroup != null;
    out.push(campOff(level, { ...g, ceil: g.y, state: fire ? LIGHT.FLICKER : LIGHT.ON, group: fire ? level.fireGroup : 0, object: true, ...(hex ? { rgb: hexToLinear(hex) } : {}) })); // hex: montrene i butikkene (glowColor)
  }
  const sky = skyOf(level);
  const rgb = hexToLinear(sky.light);
  // Dagslys gjennom glasskuppelen i kjøpesenteret (core/mall-roof.js): midt under og en ring rundt i store kupler.
  if (roof) {
    const ring = roof.r >= 3 ? 6 : 0;
    for (let k = -1; k < ring; k++) {
      const [x, z] = k < 0 ? [roof.cx, roof.cz] : [roof.cx + Math.cos(k * Math.PI / 3) * roof.r * 0.6, roof.cz + Math.sin(k * Math.PI / 3) * roof.r * 0.6];
      out.push({ cx: Math.floor(x), cz: Math.floor(z), x, z, y: roof.base - .18, ceil: roof.base, state: LIGHT.ON, group: 0, object: true, power: sky.power * 1.2, rgb });
    }
  }
  // Vinduer som sitter tett deler på dagslyset (ellers summeres de, og med taklyset blir det
  // hvitt): hvert vindu får styrken delt på hvor mange vinduer som er innen 3 m.
  const wins = windows(level);
  const neighbours = windowNeighbours(level, wins);
  const daylight = getTheme(level.theme).window?.daylight ?? 1; // temaer med store glassflater (butikken) demper lyset
  // level.dayGroup (Pool Day): dagslyset bakes i den blinkegruppen, så det kan dempes når dagen går (view3d/pool-day.js), i lampens farge.
  const day = level.dayGroup != null ? { state: LIGHT.FLICKER, group: level.dayGroup } : { state: LIGHT.ON, group: 0 };
  for (const [i, win] of wins.entries()) {
    const near = neighbours[i];
    const [nx, nz] = win.n;
    const x = win.x + 0.5 + nx * 0.9;
    const z = win.z + 0.5 + nz * 0.9;
    const y = (win.sill + win.head) / 2;
    out.push({ cx: Math.floor(x), cz: Math.floor(z), x, z, y, ceil: y, ...day, object: true, power: (daylight * sky.power) / (1 + (near - 1) * 0.7), rgb });
  }
  // Lys fra etasjen over i et trapperom (core/stairwells.js).
  for (const l of level.borrowed ?? []) out.push({ ...l, cx: Math.floor(l.x), cz: Math.floor(l.z), ceil: l.y, state: LIGHT.ON, group: 0, object: true });
  // Lyspaneler i taket og LED-striper under taket (core/panels.js, core/leds.js): farget lys.
  // Lyspanelene vender ned som en innfelt armatur; LED-stripene lyser rundt seg.
  for (const { hex, ...l } of panelLights(level)) out.push(campOff(level, { ...l, rgb: hexToLinear(hex), lobe: LOBES.panel, spread: [SOFT.MAX, SOFT.MAX] }));
  for (const { hex, ...l } of ledLights(level)) out.push(campOff(level, { ...l, rgb: hexToLinear(hex) }));
  // Lys under vann (level.poolGlow, Noclip 52): lyskilder litt under vannflaten, hver femte rute i bassengene, i fargen.
  if (level.poolGlow) {
    const rgb = hexToLinear(level.poolGlow);
    for (let z = 2; z < level.h; z += POOL_GLOW_STEP) for (let x = 2; x < level.w; x += POOL_GLOW_STEP) {
      if (getTile(level, x, z) !== TILE.WATER) continue;
      out.push({ cx: x, cz: z, x: x + 0.5, z: z + 0.5, y: WATER_SURFACE - 0.3, ceil: WATER_SURFACE - 0.3, state: LIGHT.ON, group: 0, object: true, power: POOL_GLOW_POWER, rgb, lobe: LOBES.pool });
    }
  }
  return out;
}

/** En leir i Noclip: det andre som lyser i rommet rundt lykta (gjenstander, lyspaneler, LED), slukkes med lampene (kanalen camp.dim). */
function campOff(level, l) {
  const camp = level.camp;
  if (!camp || l.state !== LIGHT.ON || !camp.room[l.cz * level.w + l.cx]) return l;
  return { ...l, state: LIGHT.FLICKER, group: camp.dim };
}

/**
 * Lager en lysfunksjon for rommet.
 * sample(x,y,z,nx,ny,nz) → [r, g, b, f0, f1, f2, f3] (statisk lys + blinkegrupper, skalar).
 * objectSample(x,y,z,nx,ny,nz, both) → det samme for gjenstander (object-light.js), eller
 * [forside, bakside] med both. Gjenstandene har mange normaler i hvert 5 cm-punkt: siktlinjene
 * regnes fra selve punktet, 2 cm mot hvert lys (ikke 2 cm ut langs normalen, som flatene trenger)
 * og gjenbrukes for alle normalene og begge sidene. Eget buffer, så rekkefølgen ikke betyr noe;
 * releaseObjectSamples() frigjør det når alle gjenstandene er bakt.
 */
/**
 * Omgivelseslyset (temaets ambient) er lys som kastes tilbake fra lampene, så det følger dem: fullt der lampene gir minst
 * REF i direkte lys, og bare FLOOR der ingen lampe når fram. Uten lamper er det da mørkt nok til at lommelykten trengs.
 */
export const AMBIENT = { FLOOR: 0.12, REF: 0.15 };
/** Med level.lampGroup: så mye av omgivelseslyset som blir igjen når taklyset er av (resten dimmes med lampene). */
export const LAMP_AMBIENT_KEEP = 0.15;
/** Styrken på hver lyskilde under vann (level.poolGlow) i forhold til et taklys. */
export const POOL_GLOW_POWER = 0.8;
export const POOL_GLOW_STEP = 5; // ruter mellom dem

export function createLightField(level, theme, lights = collectLights(level)) {
  const p = theme.light;
  const color = hexToLinear(p.color);
  const ambient = hexToLinear(p.ambient);
  const intensity = p.intensity * (level.bright ?? 1);
  const k = 1 / (p.falloff * p.falloff);
  const R = p.radius;
  const R2 = R * R;
  const near = lightGrid(level, lights);
  const heights = cellHeights(level);
  const daylight = createDaylight(level) ?? flightDaylight(level); // utendørs temaer og flyturen: himmel og sol (world/daylight.js), ellers null
  const lampAmbient = level.lampGroup != null;
  const camp = level.camp; // leiren (gen/camp-site.js): omgivelseslyset i rommet rundt lykta dimmes med lampene der

  /** Startpunkt, lyskandidater og kjente siktlinjer (0 = ukjent, 1 = fri, 2 = stengt). */
  /** soft: myke skyggekanter fra armaturens flate (world/soft-shadow.js), bare for lyskartene. */
  function origin(x, y, z, toward = false, soft = false) {
    const [sx, sz] = openPoint(level, ...settle(level, heights, x, z, y));
    const candidates = near(sx, sz, R);
    return { sx, sz, candidates, sight: new Uint8Array(candidates.length), toward, vis: soft ? new Float32Array(candidates.length).fill(1) : null };
  }

  /** Lyset på hver side (sign 1 = normalen, −1 = baksiden) sett fra startpunktet `at`. */
  function gather(x, y, z, nx, ny, nz, signs, at = origin(x + nx * 0.02, y, z + nz * 0.02)) {
    const { sx, sz, candidates, sight } = at;
    const dim = getTile(level, Math.floor(sx), Math.floor(sz)) === TILE.CRAWL ? CRAWL.SHADE : 1; // krypeganger er mørke
    const outs = signs.map(() => [ambient[0] * dim, ambient[1] * dim, ambient[2] * dim, 0, 0, 0, 0]);
    const days = signs.map(() => [0, 0, 0]); // dagslys fra vinduer, lagt til til slutt
    const direct = signs.map(() => 0); // alt direkte lys (også blinkende og dagslys), for omgivelseslyset
    for (let i = 0; i < candidates.length; i++) {
      const l = candidates[i];
      const ly = l.low === undefined ? l.y : Math.min(l.y, Math.max(l.low, y)); // nærmeste punkt i lyssøylen
      const dx = l.x - sx;
      const dy = ly - y;
      const dz = l.z - sz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > R2) continue;
      const d = Math.sqrt(d2) + 1e-6;
      const cos = (nx * dx + ny * dy + nz * dz) / d;
      const win = 1 - d2 / R2;
      // Sprettlyset fra gulvet lyser bare oppover (world/bounce.js); armaturene etter formen sin (world/lamp-lobe.js). Bakes lyset
      // som en søyle (low), gjelder vinkelen fra den tenkte lampen nederst i søylen under den (gulvet: som en lampe der), og
      // fra selve lampen i taket ved siden av søylen (veggen høyt oppe ligger skrått under lampen, ikke vannrett ut fra søylen).
      const beside = l.low !== undefined && y > l.low;
      const emit = l.up ? bounceFactor(dy, d) : l.lobe ? lobeEmit(l.lobe, beside ? (l.y - y) / (Math.hypot(dx, l.y - y, dz) + 1e-6) : dy / d) : 1;
      if (emit <= 0) continue;
      for (let j = 0; j < signs.length; j++) {
        const wrap = signs[j] * cos * 0.7 + 0.3;
        if (wrap <= 0) continue;
        let c = (emit * wrap * intensity * (l.power ?? 1) * win * win) / (1 + d2 * k);
        if (c < 0.002) continue;
        // Siktlinjen regnes bare når en side faktisk får lys herfra, og bare én gang per punkt.
        if (!sight[i]) {
          // Gjenstander: start 2 cm mot lyset (vannrett, som normalforskyvningen for flater), så en
          // flate på en halvvegg ikke skygger for seg selv – men lys bak den fortsatt stenges.
          const h = at.toward ? Math.hypot(dx, dz) || 1 : Infinity;
          const [ox, oz] = [sx + (dx / h) * 0.02, sz + (dz / h) * 0.02];
          const see = (px, pz) => lineOfSight(level, ox, oz, px, pz, heights, y, ly);
          if (at.vis && l.spread) sight[i] = (at.vis[i] = lampVisibility(see, l)) > 0 ? 1 : 2;
          else sight[i] = see(l.x, l.z) ? 1 : 2;
        }
        if (sight[i] === 2) continue;
        if (at.vis) c *= at.vis[i]; // halvskyggen
        direct[j] += c * (l.rgb ? (l.rgb[0] + l.rgb[1] + l.rgb[2]) / 3 : 1);
        if (l.state === LIGHT.FLICKER) {
          outs[j][3 + l.group] += c;
        } else {
          const col = l.rgb ?? l.tint ?? color; // tint: sprettlyset, lampens farge × gulvets (world/bounce.js)
          const to = l.rgb ? days[j] : outs[j];
          to[0] += c * col[0];
          to[1] += c * col[1];
          to[2] += c * col[2];
        }
      }
    }
    // Under åpen himmel: himmellys og sol, som direkte lys (så omgivelseslyset er fullt der).
    if (daylight) signs.forEach((sign, j) => {
      const d = daylight(sx, y, sz, nx * sign, ny * sign, nz * sign);
      if (!d) return;
      for (let c = 0; c < 3; c++) outs[j][c] += d[c];
      direct[j] += (d[0] + d[1] + d[2]) / 3;
    });
    // Dagslyset legges til mindre jo lysere det allerede er (ellers blir lyse rom med mange
    // vinduer helt hvite): et mørkt rom får nesten alt, et opplyst rom en liten del.
    outs.forEach((out, j) => {
      const missing = (1 - AMBIENT.FLOOR) * Math.max(0, 1 - direct[j] / AMBIENT.REF);
      for (let c = 0; c < 3; c++) out[c] -= ambient[c] * dim * missing;
      const lit = (out[0] + out[1] + out[2]) / 3;
      const share = 1 / (1 + lit * lit * 2);
      for (let c = 0; c < 3; c++) out[c] += days[j][c] * share;
      if (camp?.room[Math.floor(sz) * level.w + Math.floor(sx)]) {
        const moved = ambient.map((a) => a * dim * (1 - missing) * (1 - LAMP_AMBIENT_KEEP));
        for (let c = 0; c < 3; c++) out[c] -= moved[c];
        out[3 + camp.dim] += (moved[0] + moved[1] + moved[2]) / (color[0] + color[1] + color[2]);
      } else if (lampAmbient) {
        // level.lampGroup (Pool Day): omgivelseslyset kommer fra lampene, så det meste flyttes til blinkegruppen deres og dimmes
        // med dem (kanalen ganges med lampens farge); en liten rest (LAMP_AMBIENT_KEEP) blir igjen, så hallen aldri blir helt svart.
        const moved = ambient.map((a) => a * dim * (1 - missing) * (1 - LAMP_AMBIENT_KEEP));
        for (let c = 0; c < 3; c++) out[c] -= moved[c];
        out[3 + level.lampGroup] += (moved[0] + moved[1] + moved[2]) / (color[0] + color[1] + color[2]);
      }
    });
    return outs;
  }

  const cache = new Map();
  function sample(x, y, z, nx, ny, nz) {
    const key = lightSampleKey(x, y, z, nx, ny, nz);
    let out = cache.get(key);
    if (!out) cache.set(key, (out = gather(x, y, z, nx, ny, nz, [1])[0]));
    return out;
  }

  const objects = new Map(); // gjenstandsprøver (nøkkel → lys)
  const origins = new Map(); // 5 cm-punkt → origin(), delt av alle normalene der
  function objectSample(x, y, z, nx, ny, nz, both = false) {
    const front = lightSampleKey(x, y, z, nx, ny, nz);
    const back = both ? lightSampleKey(x, y, z, -nx, -ny, -nz) : null;
    let f = objects.get(front);
    let b = both ? objects.get(back) : null;
    if (!f || (both && !b)) {
      const point = lightSampleKey(x, y, z, 0, 0, 0);
      let at = origins.get(point);
      if (!at) origins.set(point, (at = origin(x, y, z, true)));
      const [gf, gb] = gather(x, y, z, nx, ny, nz, both ? [1, -1] : [1], at);
      if (!f) objects.set(front, (f = gf));
      if (both && !b) objects.set(back, (b = gb));
    }
    return both ? [f, b] : f;
  }

  /** Når gjenstandene er bakt (objects.js): bufferne trengs ikke lenger og kan være store. */
  function releaseObjectSamples() {
    objects.clear();
    origins.clear();
  }

  /** Som sample, uten buffer: lyskartene (world/lightmap.js) har hundretusenvis av punkter som aldri gjentar seg. */
  const sampleFresh = (x, y, z, nx, ny, nz) => gather(x, y, z, nx, ny, nz, [1], origin(x + nx * 0.02, y, z + nz * 0.02, false, true))[0];

  return { sample, sampleFresh, objectSample, releaseObjectSamples, near, color, ambient, lights, level }; // level: bakingen i bakgrunnstråder (world/bake-remote.js)
}

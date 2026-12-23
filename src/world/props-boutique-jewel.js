// Butikkinnredningen for klokke- og gullsmedbutikken i kjøpesenteret (core/object-catalog-shops.js): opplyst monter med
// veggklokker og smykkebyster, frittstående glassmonter med klokker og ringesker på fløyel, gulvstående klokketårn med pendel,
// og vindusutstillingen (plinth). Forsiden mot +z og bunnen i y = 0. Fargene uten tekstur slås sammen til én del per farge.
import * as THREE from 'three';
import { box, cylinder } from './props-geo.js';
import { paintbox, pickOf, cabinet, backlight, sphere, cone } from './props-boutique.js';
import { seeded } from './props-seam-kit.js';

const NAVY = '#1f2d4d';
const NAVY_DEEP = '#141e36';
const GOLD = '#d8b45c';
const GOLD_BRIGHT = '#eed284';
const IVORY = '#f3eee2';
const VELVET = '#243459';
const GEMS = ['#d63c52', '#2e9e6e', '#4c8ce0', '#e8f4ff', '#e8b948'];

/** En rund vegg-/montreklokke vendt mot +z med messingramme, hvit urskive og visere. */
function wallClock(p, x, y, z, r = 0.12) {
  const disc = (rad, d, dz, c) => p.add(c, new THREE.CylinderGeometry(rad, rad, d, 20).rotateX(Math.PI / 2).translate(x, y, z + dz));
  disc(r, 0.022, 0, GOLD);
  disc(r * 0.86, 0.025, 0.002, IVORY);
  disc(r * 0.08, 0.03, 0.004, NAVY_DEEP);
  // Time- og minuttviser + fire markører.
  p.add(NAVY_DEEP, box(r * 0.09, r * 0.52, 0.006, x, y + r * 0.22, z + 0.017),
    box(r * 0.44, r * 0.08, 0.006, x + r * 0.18, y, z + 0.017));
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    p.add(GOLD, box(r * 0.08, r * 0.14, 0.005, x + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72, z + 0.016));
  }
}

/** En fløyelsbyste med gullkjede og edelstein-anheng. */
function jewelBust(p, x, y, z, gemColor, s = 1) {
  p.add(GOLD, cylinder(0.052 * s, 0.014 * s, x, y + 0.007 * s, z, 14), cylinder(0.012 * s, 0.06 * s, x, y + 0.04 * s, z, 10));
  p.add(VELVET, cone(0.045 * s, 0.082 * s, 0.14 * s, x, y + 0.14 * s, z, 12),
    cylinder(0.028 * s, 0.06 * s, x, y + 0.23 * s, z, 12));
  // Gullkjede i bue over brystet + anheng.
  p.add(GOLD_BRIGHT, new THREE.TorusGeometry(0.046 * s, 0.005 * s, 6, 14, Math.PI).rotateZ(Math.PI).translate(x, y + 0.195 * s, z + 0.056 * s));
  p.add(gemColor, sphere(0.016 * s, x, y + 0.142 * s, z + 0.064 * s, 1.2, 8));
}

/** En åpen fløyels-ringeske med gullring og diamant/edelstein. */
function ringBox(p, x, y, z, gemColor) {
  p.add(NAVY_DEEP, box(0.068, 0.026, 0.064, x, y + 0.013, z),
    box(0.068, 0.056, 0.012, x, y + 0.048, z - 0.028));
  p.add(IVORY, box(0.056, 0.008, 0.052, x, y + 0.028, z));
  p.add(GOLD_BRIGHT, new THREE.TorusGeometry(0.013, 0.0035, 6, 12).translate(x, y + 0.04, z));
  p.add(gemColor, sphere(0.008, x, y + 0.054, z, 1, 6));
}

/** Et armbåndsur på fløyelspute (liggende på skrå mot +z). */
function watchPillow(p, x, y, z, strapColor) {
  p.add(IVORY, box(0.072, 0.046, 0.068, x, y + 0.023, z));
  p.add(strapColor, box(0.03, 0.054, 0.072, x, y + 0.024, z));
  p.add(GOLD, cylinder(0.024, 0.012, x, y + 0.052, z + 0.004, 14));
  p.add(NAVY_DEEP, cylinder(0.019, 0.014, x, y + 0.053, z + 0.004, 14));
}

/** Smykke- og klokkeveggen: mørkeblå monter med gullramme, opplyst bakvegg, veggklokker øverst og smykker/ur i nisjene. */
export function jewelwall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(131 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.25, 0.4];
  const ys = cabinet(p, { W, H, D, body: NAVY, trim: GOLD, shelf: IVORY, ys: [0.68, 1.12, 1.56] });
  // Skuffefronter nederst med gullhåndtak.
  for (let k = 0; k < 3; k++) {
    const dx = -0.56 + k * 0.56;
    p.add(NAVY_DEEP, box(0.5, 0.24, 0.02, dx, 0.5, D / 2 - 0.015));
    p.add(GOLD, box(0.12, 0.016, 0.026, dx, 0.5, D / 2));
  }
  // Nedre hylle (ys[0]): klokkeputer og åpne ringesker i stram orden.
  for (let x = -0.7; x <= 0.72; x += 0.28) {
    if (Math.abs(x) < 0.2 || ((Math.round(x * 10) + v) & 1)) watchPillow(p, x, ys[0], 0.02, pickOf(rand, [NAVY_DEEP, '#4a2a1e', GOLD]));
    else ringBox(p, x, ys[0], 0.02, pickOf(rand, GEMS));
  }
  // Midtre hylle (ys[1]): fire fløyelsbyster med gullkjeder og glitrende anheng.
  for (let k = 0; k < 4; k++) jewelBust(p, -0.6 + k * 0.4, ys[1], 0.0, pickOf(rand, GEMS), 0.95);
  // Øvre hylle (ys[2]): fem klassiske veggklokker på rad med gullramme.
  for (let k = 0; k < 5; k++) wallClock(p, -0.68 + k * 0.34, ys[2] + 0.24, -D / 2 + 0.06, 0.125);
  return p.parts(backlight(W, H, D, '#fff1d0', 0.68, H - 0.2));
}

/** Frittstående glassmonter på slanke messingbein med opplyst fløyelsbrett, klokker og ringesker under glasskappe. */
export function jewelcase(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(149 + v), p = paintbox();
  const [W, D] = [1.32, 0.68];
  // Slanke messingbein med sokkel og tverrstag.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(GOLD, cylinder(0.018, 0.8, sx * (W / 2 - 0.06), 0.4, sz * (D / 2 - 0.06), 10));
  p.add(NAVY, box(W - 0.08, 0.14, D - 0.08, 0, 0.78, 0));
  p.add(GOLD, box(W, 0.024, D, 0, 0.855, 0), box(W, 0.02, D, 0, 1.18, 0));
  // Hjørnelister i messing rundt glasskappen.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(GOLD, box(0.022, 0.32, 0.022, sx * (W / 2 - 0.011), 1.02, sz * (D / 2 - 0.011)));
  // Kremfarget utstillingsbrett med klokker, ringesker og to små byster.
  p.add(IVORY, box(W - 0.1, 0.016, D - 0.1, 0, 0.872, 0));
  jewelBust(p, -0.44, 0.88, -0.06, GEMS[v % GEMS.length], 0.78);
  jewelBust(p, 0.44, 0.88, -0.06, GEMS[(v + 2) % GEMS.length], 0.78);
  for (const x of [-0.18, 0, 0.18]) {
    watchPillow(p, x, 0.88, -0.1, pickOf(rand, [NAVY_DEEP, '#5c3824', GOLD]));
    ringBox(p, x, 0.88, 0.12, pickOf(rand, GEMS));
  }
  const glass = [
    box(W - 0.04, 0.3, 0.012, 0, 1.02, D / 2 - 0.012), box(W - 0.04, 0.3, 0.012, 0, 1.02, -D / 2 + 0.012),
    box(0.012, 0.3, D - 0.04, -W / 2 + 0.012, 1.02, 0), box(0.012, 0.3, D - 0.04, W / 2 - 0.012, 1.02, 0),
    box(W - 0.04, 0.012, D - 0.04, 0, 1.17, 0),
  ];
  return p.parts(
    { color: '#fff3d6', unlit: true, geoms: [box(W - 0.14, 0.012, 0.024, 0, 1.155, -D / 2 + 0.06)] },
    { color: '#d8e8f2', glass: 0.24, geoms: glass },
  );
}

/** Gulvstående klokketårn / horologimonter med klassisk gulvur, gyllen pendel bak glass og små bordur på sidene. */
export function clockstand(key) {
  const v = +key.split(':')[1] || 0, p = paintbox();
  // Sokkel, midtkropp med glassnisje for pendelen, og krone øverst.
  p.add(NAVY, box(0.68, 0.42, 0.48, 0, 0.21, 0),
    box(0.56, 1.38, 0.42, 0, 1.11, -0.02),
    box(0.66, 0.34, 0.48, 0, 1.94, 0));
  p.add(NAVY_DEEP, box(0.38, 0.92, 0.04, 0, 1.04, 0.16));
  p.add(GOLD, box(0.72, 0.04, 0.52, 0, 0.42, 0), box(0.7, 0.04, 0.52, 0, 1.78, 0),
    box(0.72, 0.05, 0.52, 0, 2.13, 0),
    // Pendelstang og skive + to små messinglodd.
    cylinder(0.008, 0.64, 0, 1.12, 0.19, 8),
    new THREE.CylinderGeometry(0.075, 0.075, 0.02, 18).rotateX(Math.PI / 2).translate(0, 0.78, 0.195),
    cylinder(0.024, 0.14, -0.1, 1.04 + (v % 2) * 0.08, 0.185, 10),
    cylinder(0.024, 0.14, 0.1, 0.96 - (v % 2) * 0.06, 0.185, 10));
  // Stor urskive øverst.
  wallClock(p, 0, 1.94, 0.245, 0.145);
  return p.parts({ color: '#dcebf5', glass: 0.22, geoms: [box(0.38, 0.92, 0.012, 0, 1.04, 0.215)] });
}

/** Vindusutstilling på sokkel (props-boutique-window.js SHOW[9]): smykkebyste med rubinanheng, to ringesker og gullklokke. */
export function jewelShowcase(p, y) {
  p.add(VELVET, cylinder(0.19, 0.028, 0, y + 0.014, 0, 24));
  p.add(GOLD, cylinder(0.196, 0.01, 0, y + 0.005, 0, 24));
  jewelBust(p, 0, y + 0.028, -0.02, '#d63c52', 1.45);
  ringBox(p, -0.12, y + 0.028, 0.09, '#e8f4ff');
  ringBox(p, 0.12, y + 0.028, 0.09, '#2e9e6e');
  watchPillow(p, 0, y + 0.028, 0.11, NAVY_DEEP);
}

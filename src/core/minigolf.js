// Ekte, 100 % solid fysikk- og spilldata for de 9 hullene i minigolfparken (nivå 94, gen/scene-minigolf.js):
// åpent filtgulv, fire lave siderekkverk for bankeskudd, og 1:1 kollisjonsbokser/ramper/sylindre for HVER
// eneste forhøyning og hindring (ingen gjennomtrengelige objekter). Koordinater lokalt: +z = utslag, -z = hull. Ren logikk.
import { FACING } from './object-pose.js';

export const LANE_W = 2.1;
export const LANE_L = 6.3;
export const FELT_Y = 0.06;
export const CUP_Z = -(LANE_L / 2 - 0.06) + 0.75; // -2.34 m
export const TEE_Z = (LANE_L / 2 - 0.06) - 0.45;  // +2.64 m

/** De 9 unike hullene i parken (indeks 0..8; nr. 4 = vindmølla `golfmill`). */
export const GOLF_HOLES = [
  { num: 1, name: 'The Archways', par: 2, kind: 'arches' },
  { num: 2, name: 'The Ramp & Ridge', par: 2, kind: 'ridge' },
  { num: 3, name: 'Pinball Zig-Zag', par: 3, kind: 'zigzag' },
  { num: 4, name: 'The Pastel Castle', par: 3, kind: 'castle' },
  { num: 5, name: 'The Windmill', par: 3, kind: 'windmill', mill: true },
  { num: 6, name: 'The Elevated Bridge', par: 2, kind: 'bridge' },
  { num: 7, name: 'The Split Pyramid', par: 3, kind: 'pyramid' },
  { num: 8, name: 'The Resort Pavilion', par: 2, kind: 'pavilion' },
  { num: 9, name: 'Sunset Finale', par: 3, kind: 'finale' },
];

/** Roter lokalt (lx, ly, lz) til verdensposisjon etter rot (0..3). */
export function localToWorld(pose, lx, ly, lz) {
  const [fx, fz] = FACING[(pose.rot ?? 0) & 3]; // lokal +z i verden
  const [rx, rz] = [fz, -fx];                   // lokal +x i verden
  return [pose.x + rx * lx + fx * lz, pose.y + ly, pose.z + rz * lx + fz * lz];
}

/** Yaw i radianer for rot (0..3) slik at lokal +z peker langs FACING[rot]. */
export const rotYaw = (rot) => [0, -Math.PI / 2, Math.PI, Math.PI / 2][(rot ?? 0) & 3];

/**
 * Kollisjonsformer ({ at, half, yaw, pitch }), utslag og kopp i verdenskoordinater for en minigolfbane.
 * Alle forhøyninger (ramper/broer) har ekte skrånende plan (`pitch`), og alle bankevegger/hindringer
 * har nøyaktig rotasjon (`yaw`) slik at ballen aldri kan gå gjennom noe objekt på banen.
 */
export function golfLaneShapes(pose, v = 0, isMill = false) {
  const hole = isMill ? GOLF_HOLES[4] : GOLF_HOLES[Math.max(0, Math.min(GOLF_HOLES.length - 1, v ?? 0))];
  const baseYaw = rotYaw(pose.rot);
  const hw = LANE_W / 2 - 0.06; // 0.99
  const hl = LANE_L / 2 - 0.06; // 3.09
  const boxes = [];

  /** Legger til en solid boks i lokal ramme. lyaw = lokal Y-rotasjon, lpitch = lokal X-tilt (rampe langs Z). */
  const addBox = (lx, ly, lz, w, h, d, lyaw = 0, lpitch = 0) => {
    boxes.push({
      at: localToWorld(pose, lx, ly, lz),
      half: [w / 2, h / 2, d / 2],
      yaw: baseYaw + lyaw,
      pitch: lpitch,
    });
  };

  /** Kjørbart opphøyet dekke med skrå oppkjørings- og nedkjøringsrampe langs Z (100 % solid). */
  const addBridgeRamp = (zc, topW, topLen, rise, rampLen) => {
    const thick = 0.06;
    const slope = Math.atan2(rise, rampLen);
    const hyp = Math.hypot(rampLen, rise);
    const midY = FELT_Y + rise / 2 - thick / 2;
    addBox(0, FELT_Y + rise - thick / 2, zc, topW, thick, topLen); // flatt toppdekke
    addBox(0, midY, zc + topLen / 2 + rampLen / 2, topW, thick, hyp, 0, slope); // oppkjøring fra +z (tee)
    addBox(0, midY, zc - topLen / 2 - rampLen / 2, topW, thick, hyp, 0, -slope); // nedkjøring mot -z (hull)
  };

  // Åpent filtgulv (y = 0..0.06) og fire solide siderekkverk/vanter (y = 0..0.20) for bankeskudd.
  addBox(0, FELT_Y / 2, 0, LANE_W - 0.08, FELT_Y, LANE_L - 0.08);
  addBox(-hw, 0.1, 0, 0.14, 0.2, LANE_L);
  addBox(hw, 0.1, 0, 0.14, 0.2, LANE_L);
  addBox(0, 0.1, -hl, LANE_W, 0.2, 0.14);
  addBox(0, 0.1, hl, LANE_W, 0.2, 0.14);

  if (hole.kind === 'arches') {
    // 1: Tre fargerike buer med solide stolper + to 45° hjørnebankere bak koppen.
    for (const z of [1.2, 0, -1.1]) {
      addBox(-0.54, 0.25, z, 0.14, 0.42, 0.14);
      addBox(0.54, 0.25, z, 0.14, 0.42, 0.14);
    }
    addBox(-0.74, 0.13, -2.84, 0.52, 0.18, 0.1, Math.PI / 4);
    addBox(0.74, 0.13, -2.84, 0.52, 0.18, 0.1, -Math.PI / 4);
  } else if (hole.kind === 'ridge') {
    // 2: Ekte kjørbar dobbel rampe / bølget forhøyning som ballen ruller helt opp og over!
    addBridgeRamp(0.95, 1.88, 0.45, 0.15, 0.72);
    addBridgeRamp(-0.65, 1.88, 0.45, 0.15, 0.72);
  } else if (hole.kind === 'zigzag') {
    // 3: Skråstilte 35° bankevegger + to runde midt-bumpere (pinball-stil).
    addBox(-0.38, 0.14, 1.35, 1.15, 0.18, 0.14, 0.35);
    addBox(0.38, 0.14, 0.35, 1.15, 0.18, 0.14, -0.35);
    addBox(-0.38, 0.14, -0.65, 1.15, 0.18, 0.14, 0.35);
    addBox(0.32, 0.15, -1.55, 0.26, 0.2, 0.26, Math.PI / 4);
    addBox(-0.35, 0.15, -1.55, 0.26, 0.2, 0.26, Math.PI / 4);
  } else if (hole.kind === 'castle') {
    // 4: Slott med to tårn og skrå ledevegger inn mot midtporten.
    addBox(-0.68, 0.4, -0.2, 0.56, 0.72, 0.42);
    addBox(0.68, 0.4, -0.2, 0.56, 0.72, 0.42);
    addBox(-0.72, 0.14, 0.42, 0.52, 0.18, 0.12, -0.45);
    addBox(0.72, 0.14, 0.42, 0.52, 0.18, 0.12, 0.45);
  } else if (hole.kind === 'windmill') {
    // 5: Vindmølla – solide sidevegger + roterende vinge håndteres i minigolf-putter.js.
    addBox(-0.66, 0.42, 0, 0.54, 0.74, 1.52);
    addBox(0.66, 0.42, 0, 0.54, 0.74, 1.52);
  } else if (hole.kind === 'bridge') {
    // 6: Ekte kjørbar opphøyet trebro med ramper opp/ned og solide rekkverk-vanger!
    addBridgeRamp(0.1, 0.88, 1.2, 0.18, 0.85);
    addBox(-0.7, 0.2, 0.1, 0.48, 0.3, 2.9);
    addBox(0.7, 0.2, 0.1, 0.48, 0.3, 2.9);
  } else if (hole.kind === 'pyramid') {
    // 7: Solid 80-talls pyramide/obelisk midt på banen som splitter skuddet til venstre eller høyre + skrå hjørnebankere.
    addBox(0, 0.28, 0.1, 0.68, 0.46, 0.68, Math.PI / 4);
    addBox(-0.76, 0.14, -1.25, 0.46, 0.18, 0.12, 0.55);
    addBox(0.76, 0.14, -1.25, 0.46, 0.18, 0.12, -0.55);
  } else if (hole.kind === 'pavilion') {
    // 8: Stripete 80-talls paviljongtunnel med solide sidevegger, midtsøyle og skrå bakvegg-hjørner.
    addBox(-0.66, 0.28, 0.1, 0.52, 0.44, 1.84);
    addBox(0.66, 0.28, 0.1, 0.52, 0.44, 1.84);
    addBox(0, 0.22, -1.15, 0.24, 0.34, 0.24, Math.PI / 4);
    addBox(-0.74, 0.13, -2.84, 0.52, 0.18, 0.1, Math.PI / 4);
    addBox(0.74, 0.13, -2.84, 0.52, 0.18, 0.1, -Math.PI / 4);
  } else if (hole.kind === 'finale') {
    // 9: Finale – diamant-splitter ved start, kjørbar rampe på midten, og smal port foran koppen.
    addBox(0, 0.16, 1.25, 0.44, 0.2, 0.44, Math.PI / 4);
    addBridgeRamp(-0.15, 1.88, 0.5, 0.14, 0.65);
    addBox(-0.66, 0.16, -1.4, 0.56, 0.22, 0.18);
    addBox(0.66, 0.16, -1.4, 0.56, 0.22, 0.18);
  }

  return {
    hole,
    boxes,
    tee: localToWorld(pose, 0, FELT_Y + 0.05, TEE_Z),
    cup: localToWorld(pose, 0, FELT_Y + 0.04, CUP_Z),
    center: localToWorld(pose, 0, FELT_Y, 0),
    millGate: hole.mill ? localToWorld(pose, 0, FELT_Y + 0.08, 0.85) : null,
  };
}

/** Er golfballen (pos: { x, y, z }) nede i koppen? */
export function golfBallInCup(pos, cup) {
  if (!pos || !cup) return false;
  return Math.hypot(pos.x - cup[0], pos.z - cup[2]) < 0.14 && Math.abs(pos.y - cup[1]) < 0.18;
}

/** Kort engelsk score-melding for et senket hull. */
export function parLabel(strokes, par) {
  if (strokes <= 1) return 'Hole in one!';
  const diff = strokes - par;
  if (diff <= -1) return 'Birdie!';
  if (diff === 0) return 'Par.';
  if (diff === 1) return 'Bogey.';
  return `${strokes} strokes.`;
}

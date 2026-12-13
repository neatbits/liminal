import { describe, expect, it } from 'vitest';
import { GLIDE, KINETIC_PLAN, KINETIC_KINDS, kineticSpec, isKineticProp, pickKineticTargets, kineticImpulse } from '../src/gen/noclip-kinetic.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { noclipLevel, LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { getTheme } from '../src/core/themes.js';
import { poser } from '../src/core/objects.js';
import { SoftPhysics } from '../src/world/softphysics.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { createLevel, setTile, TILE } from '../src/core/level.js';

describe('fysiske hendelser i Noclip (gen/noclip-kinetic.js)', () => {
  it('dekker alle nivåene 2–10 og er sparsomt spredt videre, helt av i Normal-stemning', () => {
    const depths = Object.keys(KINETIC_PLAN).map(Number).sort((a, b) => a - b);
    // Alle nivåene 2–10 har egne hendelser for å engasjere fra starten.
    for (let d = 2; d <= 10; d++) {
      expect(kineticSpec(d, 'liminal'), `nivå ${d}`).not.toBeNull();
      expect(kineticSpec(d, 'uncanny'), `nivå ${d}`).not.toBeNull();
      expect(kineticSpec(d, 'normal'), `nivå ${d} Normal`).toBeNull();
    }
    // Aldri på nivå 1 eller 100, aldri utendørs, og spredt (ikke overalt) fra 11–99.
    expect(kineticSpec(1, 'uncanny')).toBeNull();
    expect(kineticSpec(LAST_LEVEL, 'uncanny')).toBeNull();
    const later = depths.filter((d) => d > 10);
    expect(later.length).toBeGreaterThanOrEqual(14);
    expect(later.length).toBeLessThanOrEqual(28);
    for (const d of depths) {
      const spec = KINETIC_PLAN[d];
      expect(KINETIC_KINDS).toContain(spec.kind);
      expect(getTheme(noclipLevel(d).theme).outdoor, `nivå ${d}`).toBeFalsy();
      if (spec.secondary) expect(KINETIC_KINDS).toContain(spec.secondary.kind);
    }
  });

  it('rører aldri nøkler, sperreting, brev, kassetter, skjulte skift-objekter eller ringende telefoner', () => {
    expect(isKineticProp({ id: 'woodenchair', x: 10, z: 10, rot: 0 })).toBe(true);
    expect(isKineticProp({ id: 'woodenchair', x: 10, z: 10, rot: 0, shiftHidden: true })).toBe(false);
    expect(isKineticProp({ id: 'desklamp', x: 10, z: 10, rot: 0, gate: 2 })).toBe(false);
    expect(isKineticProp({ id: 'key', x: 10, z: 10, rot: 0, opens: 50 })).toBe(false);
    expect(isKineticProp({ id: 'dryduck', x: 10, z: 10, rot: 0, wrongDuck: true })).toBe(false);
    expect(isKineticProp({ id: 'vhsplayer', x: 10, z: 10, rot: 0, surveyor: 1 })).toBe(false);
    expect(isKineticProp({ id: 'deskphone', x: 10, z: 10, rot: 0, ring: true })).toBe(false);
  });

  it('chairFling kaster alltid på tvers foran spilleren (aldri rett i ansiktet), og alle impulser er gyldige', () => {
    // Spilleren ser mot øst (+x): yaw = -PI/2 → forward = (1, 0), right = (0, 1).
    const player = { x: 10, z: 10, yaw: -Math.PI / 2 };
    const targetRight = { x: 16, y: 0, z: 12 }; // til høyre for blikket (+z)
    const targetLeft = { x: 16, y: 0, z: 8 }; // til venstre for blikket (-z)
    const impR = kineticImpulse('chairFling', player, targetRight, 1, 0);
    const impL = kineticImpulse('chairFling', player, targetLeft, 1, 0);
    // Skal krysse mot motsatt side og ikke skyte bakover mot spilleren (vx >= 0).
    expect(impR.vz).toBeLessThan(-3);
    expect(impR.vx).toBeGreaterThanOrEqual(0);
    expect(impL.vz).toBeGreaterThan(3);
    expect(impL.vx).toBeGreaterThanOrEqual(0);
    for (const kind of KINETIC_KINDS) {
      const imp = kineticImpulse(kind, player, targetRight, 1, 0);
      for (const v of Object.values(imp)) expect(Number.isFinite(v), kind).toBe(true);
    }
  });

  it('chairFling i en smal gang skyter stolen bortover gangen, ikke i veggen på andre siden', () => {
    // Gang mot øst, to ruter bred (z 9–10), vegger på z 8 og 11.
    const level = createLevel({ w: 30, h: 20 });
    for (let x = 1; x < 29; x++) for (const z of [9, 10]) setTile(level, x, z, TILE.FLOOR);
    const player = { x: 10, z: 9.5, yaw: -Math.PI / 2 };
    const imp = kineticImpulse('chairFling', player, { x: 15, y: 0, z: 10.5 }, 1, 0, level);
    expect(imp.vx).toBeGreaterThan(4);
    expect(Math.abs(imp.vz)).toBeLessThan(imp.vx / 2);
  });

  it('finner ekte mål og skaper synlig fysikkbevegelse og støtlyd på nivå 2–10 og utvalgte dype nivåer', { timeout: 60000 }, () => {
    const sample = [2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 21, 35, 66, 85, 94];
    for (const depth of sample) {
      const { level, entry } = makeZone({ index: depth - 1, letter: depth - 1 });
      const spec = kineticSpec(depth, 'uncanny');
      const eligible = level.objects.filter((o) => isKineticProp(o) && o.x > SEAM.S && o.x < level.w - SEAM.S - 1);
      expect(eligible.length, `nivå ${depth} mangler løse fysikkobjekter`).toBeGreaterThan(0);

      // Verifiser at SoftPhysics kan sparke et ekte objekt i nivået stabilt uten NaN eller gulvgjennomfall.
      const phys = new SoftPhysics(level);
      const poseOf = poser(level);
      const reach = walkReach(level, SEAM.S + 0.5, (entry ?? Math.floor(level.spawn.z)) + 0.5);

      // Finn et gangbart punkt nær et av målene og sjekk at pickKineticTargets finner mål.
      let targets = [];
      let chosenPlayer = null;
      const prefSet = new Set(spec.prefer ?? []);
      // Tingene lagt ut til hendelsen (o.kinetic) først, så de ønskede.
      const rank = (o) => (o.kinetic ? 2 : 0) + (prefSet.has(o.id) ? 1 : 0);
      const ordered = [...eligible].sort((a, b) => rank(b) - rank(a));
      for (const cand of ordered.slice(0, 20)) {
        const tp = poseOf(cand);
        // Prøv en gangbar rute 4–7 m unna som ser rett mot målet.
        for (let rad = 4; rad <= 8 && !targets.length; rad += 2) {
          for (const [dx, dz] of [[-rad, 0], [0, -rad], [0, rad], [rad, 0], [-rad, -2], [-rad, 2]]) {
            const px = Math.floor(tp.x + dx);
            const pz = Math.floor(tp.z + dz);
            if (px <= SEAM.S + 1 || px >= level.w - SEAM.S - 2 || pz < 1 || pz >= level.h - 1) continue;
            if (!reach[pz * level.w + px]) continue;
            const yaw = Math.atan2(-(tp.x - (px + 0.5)), -(tp.z - (pz + 0.5)));
            const pl = { x: px + 0.5, z: pz + 0.5, yaw };
            const found = pickKineticTargets(level, poseOf, pl, spec, new Set());
            if (found.length) {
              targets = found;
              chosenPlayer = pl;
              break;
            }
          }
        }
        if (targets.length) break;
      }
      expect(targets.length, `nivå ${depth} (${spec.kind}): fant ingen mål fra gangbare ruter`).toBeGreaterThan(0);

      // Gi objektet impulsen og steg fysikken i 0,8 s: må flytte seg synlig, holde seg over gulvet og være fri for NaN.
      let impacts = 0;
      phys.onImpact = () => { impacts++; };
      const t = targets[0];
      const before = phys.bodyPose(t.i);
      expect(before, `nivå ${depth}: bodyPose mangler`).not.toBeNull();
      const imp = kineticImpulse(spec.kind, chosenPlayer, t, spec.strength ?? 1, 0, level);
      // Som i spillet (view3d/noclip-kinetic.js): stolen som sklir, glir oppreist; resten får et dytt.
      const kicked = spec.kind === 'chairSlide'
        ? phys.glide(t.i, imp.vx * GLIDE.speed, imp.vz * GLIDE.speed, imp.ay * GLIDE.spin, GLIDE.time)
        : phys.kick(t.i, imp.vx, imp.vy, imp.vz, imp.ax, imp.ay, imp.az);
      expect(kicked, `nivå ${depth}: kick returnerte null`).not.toBeNull();
      for (let f = 0; f < 70; f++) phys.step(1 / 60, null);
      const after = phys.bodyPose(t.i);
      const moved = Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z);
      expect(Number.isFinite(after.x) && Number.isFinite(after.y) && Number.isFinite(after.z), `nivå ${depth} NaN`).toBe(true);
      expect(after.y, `nivå ${depth} falt gjennom gulvet`).toBeGreaterThan(-3.5);
      expect(moved, `nivå ${depth} (${spec.kind}) flyttet seg for lite (${moved.toFixed(2)}m)`).toBeGreaterThan(0.25);
      // Rykket selv har en lyd (view3d/noclip-kinetic.js bump); landingen etter en glidning eller et lite hopp trenger ikke smelle.
      if (spec.kind !== 'chairSlide' && spec.kind !== 'jolt') expect(impacts, `nivå ${depth} (${spec.kind}) skapte ingen kollisjonslyd`).toBeGreaterThan(0);
    }
  });
});

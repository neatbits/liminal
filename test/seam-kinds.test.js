import { describe, expect, it } from 'vitest';
import { SEAM_KINDS, SAME_UNTIL, seamKind, seamSpec, seamLift, LIFT, LIFT_RUNS } from '../src/gen/seam-kinds.js';
import { makeZone, zoneOffset, zoneBase, SEAM, seamDoorX } from '../src/gen/zones.js';
import { TILE, DOOR_ARCH, LIGHT } from '../src/core/level.js';
import { groundAt } from '../src/core/heights.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { noclipMood } from '../src/gen/noclip.js';
import { LETTERS } from '../src/gen/letters.js';

const kinds = Array.from({ length: 100 }, (_, t) => seamKind(t + 1)); // uten trappene
const built = Array.from({ length: 100 }, (_, t) => seamSpec(t + 1, 100).kind); // slik de bygges (trappene overstyrer)

describe('overgangene mellom nivåene i Noclip (gen/seam-kinds.js)', () => {
  it('er like de første gangene (brev 7), og ved døren på nivå 100; ellers varierer de, aldri den samme to ganger på rad', () => {
    expect(LETTERS[6]).toMatch(/always exactly the same\. Three wide, eight long, two lights/);
    for (let t = 1; t < SAME_UNTIL; t++) expect(seamKind(t), `overgang ${t}`).toBe('classic');
    expect(seamKind(99)).toBe('classic'); // inn til nivå 100
    expect(seamKind(100)).toBe('classic'); // gangen med døren (brev 88: «three wide, two lights»)
    expect(new Set(kinds)).toEqual(new Set(Object.keys(SEAM_KINDS).filter((k) => k !== 'stairs')));
    expect(new Set(built)).toEqual(new Set(Object.keys(SEAM_KINDS)));
    for (let t = SAME_UNTIL; t < 99; t++) expect(kinds[t - 1], `overgang ${t}`).not.toBe(kinds[t - 2] === 'classic' ? '-' : kinds[t - 2]);
  });

  it('de mørke og blinkende først når lysene begynner å dø (Abandoned)', () => {
    kinds.forEach((kind, k) => {
      if (SEAM_KINDS[kind].from) expect(noclipMood(k + 1), `overgang ${k + 1}`).not.toMatch(/normal|liminal/);
    });
    for (const spec of Object.values(SEAM_KINDS)) {
      expect(spec.rows).toBeGreaterThanOrEqual(2); // lappen nås fra midt i gangen (letters.test.js)
      expect(spec.rows).toBeLessThanOrEqual(3);
      expect(spec.ceil).toBeGreaterThanOrEqual(21); // HEADROOM
    }
  });

  it('begge sider bygger den samme gangen: bredde, tak, lys og døråpningen på samme sted', () => {
    const t = built.findIndex((k, i) => k === 'doorway' && i + 1 >= SAME_UNTIL) + 1; // overgang nr. t: fra nivå t til t + 1
    expect(t).toBeGreaterThan(0);
    const a = makeZone({ index: t - 1 });
    const b = makeZone({ index: t });
    expect([a.seams.out, b.seams.inn]).toEqual(['doorway', 'doorway']);
    const [dx, dz] = zoneOffset(a, b);
    // Kolonne 0: den låste døren i vestenden av gangen ut (gen/noclip-gates.js) står bare i området før.
    for (let x = 1; x < SEAM.S; x++) {
      for (let r = -1; r <= SEAM_KINDS.doorway.rows; r++) {
        const ia = (b.entry + r + dz) * a.level.w + x + dx;
        const ib = (b.entry + r) * b.level.w + x;
        expect(a.level.tiles[ia], `${x},${r}`).toBe(b.level.tiles[ib]);
        expect(a.level.lights[ia], `${x},${r} lys`).toBe(b.level.lights[ib]);
        if (a.level.tiles[ia] === TILE.FLOOR) expect(a.level.ceilings[ia]).toBe(b.level.ceilings[ib]);
      }
    }
    const door = (b.entry + 1) * b.level.w + seamDoorX(b.level, true);
    expect(b.level.tiles[door]).toBe(TILE.DOOR); // rett vest for skjøten: karmen er grensen, og det vestre området tegner den
    // En bue og et mørkt, blinkende eller lavt sted finnes også.
    const arch = makeZone({ index: built.indexOf('arch') + 1 });
    expect(arch.level.meta[(arch.entry + 1) * arch.level.w + seamDoorX(arch.level, true)] & DOOR_ARCH).toBeTruthy();
    const dark = makeZone({ index: built.indexOf('dark') + 1 });
    for (let x = 0; x < SEAM.S; x++) for (let r = 0; r < 3; r++) expect(dark.level.lights[(dark.entry + r) * dark.level.w + x]).toBe(LIGHT.NONE);
  }, 60000);
  it('noen overganger er trapper: man klatrer over en rekke nivåer og går ned igjen, og høydene stemmer over skjøten', () => {
    expect(LIFT_RUNS.some(([, n, dir]) => dir > 0 && n >= 3)).toBe(true); // flere nivåer oppover på rad
    expect(LIFT_RUNS.some(([, , dir]) => dir < 0)).toBe(true); // og ned igjen
    for (let t = 1; t < SAME_UNTIL; t++) expect(seamLift(t)).toBe(0); // en rolig start
    expect(seamSpec(99, 100).lift).toBe(0); // ikke inn til døren
    const up = LIFT_RUNS.find(([, , dir]) => dir > 0)[0];
    const down = LIFT_RUNS.find(([, , dir]) => dir < 0)[0];
    for (const t of [up, down]) {
      const a = makeZone({ index: t - 1 });
      const b = makeZone({ index: t });
      expect(a.lift).toBeCloseTo(seamLift(t) * LIFT + zoneBase(t) - zoneBase(t + 1), 4); // neste område ligger så mye høyere (view3d/zones.js)
      // Gulvet ved skjøten: høyden i a (rett vest for skjøten) er lik høyden i b (rett øst for den) pluss løftet.
      const ya = groundAt(a.level, a.level.w - SEAM.S / 2 - 0.05, a.exit + 1.5);
      const yb = groundAt(b.level, SEAM.S / 2 + 0.05, b.entry + 1.5);
      expect(ya, `overgang ${t}`).toBeCloseTo(yb + a.lift, 1);
      // Og man kommer gjennom til fots, også opp og ned trappen.
      expect(walkReach(a.level, 1.5, a.entry + 1.5)[(a.exit + 1) * a.level.w + a.level.w - 2], `nivå ${t}`).toBe(1);
      expect(walkReach(b.level, 1.5, b.entry + 1.5)[(b.exit + 1) * b.level.w + b.level.w - 2], `nivå ${t + 1}`).toBe(1);
      const stairs = [a.level, b.level].flatMap((l) => [...l.tiles].filter((x) => x === TILE.STAIRS)).length;
      expect(stairs).toBeGreaterThanOrEqual(9); // tre trinn, tre ruter brede
    }
  }, 60000);

  it('hver gang har en døråpning rett vest for skjøten, der temaet skifter – også smale, lave, høye og trappene (ikke krypegangen)', () => {
    const kinds = ['narrow', 'low', 'tall', 'dark', 'door', 'stairs', 'crawl'];
    for (const kind of kinds) {
      const t = Array.from({ length: 98 }, (_, k) => k + 1).find((n) => seamSpec(n, 100).kind === kind);
      const spec = seamSpec(t, 100);
      for (const [zone, west] of [[makeZone({ index: t - 1 }), false], [makeZone({ index: t }), true]]) {
        const { level } = zone;
        const z = west ? zone.entry : zone.exit;
        const x = seamDoorX(level, west);
        const mid = z + Math.floor((spec.rows - 1) / 2);
        const tiles = Array.from({ length: spec.rows }, (_, r) => level.tiles[(z + r) * level.w + x]);
        if (kind === 'crawl') { expect(tiles, kind).not.toContain(TILE.DOOR); continue; }
        expect(tiles, `${kind} (${t})`).toEqual(tiles.map((_, r) => (z + r === mid ? TILE.DOOR : TILE.WALL)));
        expect(level.lights[mid * level.w + x], kind).toBe(LIGHT.NONE);
        // Gulvet i døråpningen er gulvet i gangen ved siden av (toppen av trappen).
        expect(groundAt(level, x + 0.5, mid + 0.5), kind).toBeCloseTo(groundAt(level, x + 1.5, mid + 0.5), 5);
      }
    }
  }, 120000);
});
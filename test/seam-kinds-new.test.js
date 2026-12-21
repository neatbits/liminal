import { describe, expect, it } from 'vitest';
import { SEAM_KINDS, seamKind, seamSpec, STRIP_COLORS, PANEL_TYPES } from '../src/gen/seam-kinds.js';
import { makeZone, zoneOffset, SEAM, seamDoorX } from '../src/gen/zones.js';
import { TILE, LIGHT } from '../src/core/level.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { getTheme } from '../src/core/themes.js';
import { ledFaces } from '../src/core/leds.js';
import { panelCells } from '../src/core/panels.js';

const NEW = ['wade', 'strip', 'panel'];
const where = (kind) => Array.from({ length: 98 }, (_, k) => k + 1).filter((t) => seamSpec(t, 100).kind === kind);
const outdoor = (depth) => !!getTheme(noclipLevel(depth).theme).outdoor;

describe('de nye overgangene: vann, LED-stripe og lyspanel (gen/seam-kinds.js, gen/zone-corridor.js)', () => {
  it('kommer flere ganger, aldri på en trapp eller ved landskapet, og fargen skifter fra gang til gang', () => {
    for (const kind of NEW) {
      const ts = where(kind);
      expect(ts.length, kind).toBeGreaterThanOrEqual(1); // planen bruker alle typene (se under)
      // Trappene tar over der de står (planen fyller dem på rundgang, og det vises aldri); ellers bygges typen planen valgte.
      const planned = Array.from({ length: 98 }, (_, k) => k + 1).filter((t) => seamKind(t) === kind && !seamSpec(t, 100).lift);
      expect(planned, kind).toEqual(ts);
      for (const t of ts) expect([outdoor(t), outdoor(t + 1)], `${kind} ${t}`).toEqual([false, false]);
    }
    // Planen (buildSeamPlan) bruker hver type minst én gang, også etter at landskapet og mezzaninen har sagt nei til noen.
    const used = new Set(Array.from({ length: 98 }, (_, k) => seamSpec(k + 1, 100).kind));
    expect(Object.keys(SEAM_KINDS).filter((k) => !used.has(k))).toEqual([]);
    expect(new Set(where('strip').map((t) => seamSpec(t, 100).led)).size).toBe(Math.min(STRIP_COLORS.length, where('strip').length));
    expect(new Set(where('panel').map((t) => seamSpec(t, 100).panelType)).size).toBe(Math.min(PANEL_TYPES.length, where('panel').length));
  });

  it('begge sider bygger den samme gangen, og man kommer gjennom til fots (vasser gjennom vannet)', () => {
    for (const kind of NEW) {
      const t = where(kind)[0];
      const spec = seamSpec(t, 100);
      const a = makeZone({ index: t - 1 });
      const b = makeZone({ index: t });
      expect([a.seams.out, b.seams.inn]).toEqual([kind, kind]);
      const [dx, dz] = zoneOffset(a, b);
      // Kolonne 0: den låste døren i vestenden av gangen ut (gen/noclip-gates.js) står bare i området før.
      for (let x = 1; x < SEAM.S; x++) {
        for (let r = -1; r <= spec.rows; r++) {
          const ia = (b.entry + r + dz) * a.level.w + x + dx;
          const ib = (b.entry + r) * b.level.w + x;
          for (const layer of ['tiles', 'lights', 'depths', 'leds', 'panels']) expect(a.level[layer][ia], `${kind} ${layer} ${x},${r}`).toBe(b.level[layer][ib]);
        }
      }
      // Gjennom den nye gangen: i a fra inngangen helt ut i enden av gangen ut, i b fra enden av gangen inn og inn i området.
      expect(walkReach(a.level, 1.5, a.entry + 1.5)[(a.exit + 1) * a.level.w + a.level.w - 2], `${kind}: nivå ${t}`).toBe(1);
      expect(walkReach(b.level, 1.5, b.entry + 1.5)[(b.entry + 1) * b.level.w + SEAM.S], `${kind}: nivå ${t + 1}`).toBe(1);
    }
  }, 120000);

  it('vannet står i gangen fram til døråpningen (det nye nivået er tørt, der brevet henger); LED-stripen og panelet lyser uten armaturer', () => {
    const wade = makeZone({ index: where('wade')[0] });
    const { level } = wade;
    for (let x = 0; x < SEAM.S; x++) {
      const i = (wade.entry + 1) * level.w + x;
      const door = seamDoorX(level, true);
      expect(level.tiles[i], `x ${x}`).toBe(x === door ? TILE.DOOR : x < door ? TILE.WATER : TILE.FLOOR);
      if (level.tiles[i] === TILE.WATER) expect(level.depths[i]).toBe(SEAM_KINDS.wade.wade);
    }
    const strip = makeZone({ index: where('strip')[0] });
    const corridorLamps = (zone) => {
      const out = [];
      for (let x = 0; x < SEAM.S; x++) for (let r = 0; r < 3; r++) out.push(zone.level.lights[(zone.entry + r) * zone.level.w + x]);
      return out.filter((l) => l !== LIGHT.NONE);
    };
    expect(corridorLamps(strip)).toEqual([]);
    expect(ledFaces(strip.level).filter((f) => f.x < SEAM.S).length).toBeGreaterThanOrEqual(SEAM.S - 1);
    const panel = makeZone({ index: where('panel')[0] });
    expect(corridorLamps(panel)).toEqual([]);
    expect(panelCells(panel.level).filter((c) => c.x < SEAM.S).length).toBe((SEAM.S - 1) * 3);
  }, 60000);
});

// Night Shift (gen/shift.js, gen/shift-graph.js, gen/shift-ai.js): bygget er likt for alle, fløyene henger sammen med navet, hvert
// punkt har et kamera som ser det, og den høye beveger seg bare usett, lar seg lokke og tar deg bare ved døren.
import { describe, expect, it, beforeAll } from 'vitest';
import { shiftFacility, openNodes, route } from '../src/gen/shift-graph.js';
import { Stalker, NIGHTS, LURE } from '../src/gen/shift-ai.js';
import { SHIFT, WINGS } from '../src/gen/shift.js';
import { TILE } from '../src/core/level.js';
import { doorInfo } from '../src/core/doors.js';
import { lineOfSight, cellHeights } from '../src/world/sightline.js';
import { reachableCells } from '../src/gen/tapes.js';
import { objectFits } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';
import { cityAroundSpec } from '../src/world/city-around.js';

let f;
beforeAll(() => { f = shiftFacility(); }, 120000);
const levelOf = (n) => (n.zone < 0 ? f.hub : f.wings[n.zone].level);

describe('bygget (gen/shift.js, shift-graph.js)', () => {
  it('er likt hver gang, med et nav og åtte fløyer i hvert sitt tema', () => {
    const again = shiftFacility();
    expect(Array.from(again.hub.tiles)).toEqual(Array.from(f.hub.tiles));
    again.wings.forEach((w, i) => expect(Array.from(w.level.tiles), w.theme).toEqual(Array.from(f.wings[i].level.tiles)));
    expect(new Set(f.wings.map((w) => w.theme)).size).toBe(WINGS.length);
  }, 120000);

  it('vaktrommet har en dør og glassvegger, og hver fløy en dør mot navet', () => {
    const r = f.hub.guard;
    expect(f.hub.tiles[r.door[1] * f.hub.w + r.door[0]]).toBe(TILE.DOOR);
    // Et glassbur: glassvegger rundt (seks felt), som alle står der de får plass.
    const glass = f.hub.objects.filter((o) => o.id === 'glasswall');
    expect(glass).toHaveLength(6);
    for (const o of f.hub.objects) expect(objectFits(f.hub, o), `${o.id} ${o.x},${o.z}`).toBe(true); // glasset og innredningen
    const ids = new Set(f.hub.objects.map((o) => o.id));
    for (const id of ['desk', 'tv', 'officechair', 'retropcterminal', 'deskphone', 'filecabinet', 'watercooler']) expect(ids, id).toContain(id);
    for (const w of f.wings) {
      const [x, z] = w.level.door;
      expect(doorInfo(w.level, x, z)?.oneSided, w.theme).toBe(true);
      const reach = reachableCells(w.level, w.level.inside[0] + 0.5, w.level.inside[1] + 0.5);
      expect(reach[Math.floor(w.level.spawn.z) * w.level.w + Math.floor(w.level.spawn.x)], `${w.theme}: døren henger sammen med fløyen`).toBe(1);
    }
  });

  it('fløyene overlapper ikke hverandre eller navet', () => {
    const boxes = [[0, 0, SHIFT.HUB.w, SHIFT.HUB.h], ...f.wings.map((w) => [w.offset[0], w.offset[1], w.offset[0] + w.level.w, w.offset[1] + w.level.h])];
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
      const [p, q] = [boxes[a], boxes[b]];
      expect(p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3], `${a}/${b}`).toBe(false);
    }
    // Ingen by rundt fløyene: hver ville fått sin egen, med tårn der naboene står (og vaktrommet fikk ~2 bilder/s).
    for (const w of f.wings) expect(cityAroundSpec(w.level), w.theme).toBeNull();
  });

  it('hvert punkt er gulv man når, og har et kamera med fri sikt til det (utenom døren til vaktrommet)', () => {
    for (const n of f.nodes.values()) {
      const level = levelOf(n);
      expect(level.tiles[n.cell[1] * level.w + n.cell[0]], n.id).toBe(TILE.FLOOR);
      if (n.id === 'guard') continue;
      expect(n.cam, n.id).not.toBeNull();
      const { pos, look } = n.cam;
      expect(lineOfSight(level, pos[0], pos[2], look[0], look[2], cellHeights(level), pos[1], look[1]), n.id).toBe(true);
    }
  });

  it('fra innerst i hver fløy går det en vei til vaktrommet, og bare gjennom åpne fløyer', () => {
    for (let night = 1; night <= 7; night++) {
      const open = openNodes(f, night);
      f.wings.forEach((w, i) => {
        const path = route(f, w.deep, 'guard', open);
        if (i <= night) expect(path, `natt ${night}: ${w.theme}`).not.toBeNull();
        else expect(open.has(w.deep), `natt ${night}: ${w.theme} er stengt`).toBe(false);
      });
    }
  });
});

describe('den høye (gen/shift-ai.js)', () => {
  it('står stille så lenge noen ser den', () => {
    const s = new Stalker(f, 3, mulberry32(1));
    const start = s.node;
    for (let t = 0; t < 400; t++) expect(s.update(1, new Set([start]))).toBeNull();
    expect(s.node).toBe(start);
  });

  it('når døren til slutt når ingen ser, og tar deg bare om den får stå der usett', () => {
    const s = new Stalker(f, 7, mulberry32(2));
    let t = 0;
    while (s.node !== 'guard' && t < 3000) { s.update(1, new Set()); t++; }
    expect(s.node).toBe('guard');
    for (let k = 0; k < 60; k++) s.update(1, new Set(['guard'])); // man ser den: den venter
    expect(s.caught).toBe(false);
    for (let k = 0; k < NIGHTS[6].door + 1; k++) s.update(1, new Set());
    expect(s.caught).toBe(true);
  });

  it('går mot lyden innenfor hørevidden, men ikke for langt unna, og lar seg lure dårligere samme sted', () => {
    const s = new Stalker(f, 2, mulberry32(3));
    s.wait = 0;
    const near = route(f, s.node, 'guard', s.open)[2];
    expect(s.lure(near)).toBe('heard');
    expect(s.goal).toBe(near);
    expect(s.lure(near)).toBe('cooldown');
    s.update(LURE.cooldown, new Set([s.node]));
    expect(s.lure('w1:0')).toBe(route(f, s.node, 'w1:0', s.open).length - 1 > NIGHTS[1].hearing ? 'far' : 'heard');
    for (let k = 0; k < LURE.tired; k++) { s.cooldown = 0; s.lure(near); }
    s.cooldown = 0;
    expect(s.lure(near)).toBe('ignored');
  });
});

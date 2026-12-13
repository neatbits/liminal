// Sperren mellom nivåene i Noclip (gen/gate-items.js, gen/noclip-gates.js): én ting per nivå 1–99, hver med sitt eget, og en låst
// dør i gangen ut som tingen åpner. Tingen står der man når fra inngangen, langt inne, og aldri i gangene.
import { describe, expect, it } from 'vitest';
import { GATES, HINTS, gateItem } from '../src/gen/gate-items.js';
import { GATE, GATE_LEVELS, hasGate } from '../src/gen/noclip-gates.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { EERIE_SOUNDS } from '../src/audio/eerie.js';
import { GATE_SOUNDS } from '../src/audio/gate.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { TILE } from '../src/core/level.js';
import { DOOR, doorInfo } from '../src/core/doors.js';
import { reachableCells } from '../src/gen/tapes.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { isOutdoor } from '../src/core/terrain.js';

const SOUNDS = new Set([...EERIE_SOUNDS, ...GATE_SOUNDS]);
const EVENTS = ['dim', 'dark', 'flicker', 'surge', 'pulse', 'fog', 'turn', 'vanish', 'far', 'behind', 'echo', 'everywhere', 'hush', 'night', 'page', 'feed'];

describe('tingene som åpner veien videre (gen/gate-items.js)', () => {
  it('en for hvert nivå 1–99, med en ting fra katalogen, noe å gjøre og noe som skjer', () => {
    expect(GATES).toHaveLength(GATE.LAST);
    for (const [k, g] of GATES.entries()) {
      const label = `nivå ${k + 1}`;
      expect(OBJECTS[g.id], label).toBeTruthy();
      expect(g.verb, label).toMatch(/^[a-z]/);
      expect(['text', 'sound', 'event'], label).toContain(g.does);
      if (g.does === 'text') expect(g.text, label).toBeTruthy();
      if (g.does === 'sound') expect(SOUNDS.has(g.sound), label).toBe(true);
      if (g.does === 'event') expect(EVENTS, label).toContain(g.event);
      if (g.sound) expect(SOUNDS.has(g.sound), `${label}: ${g.sound}`).toBe(true);
      expect(SOUNDS.has(gateItem(k + 1).hint), `${label}: hint`).toBe(true);
    }
    for (const hint of Object.values(HINTS)) expect(SOUNDS.has(hint), hint).toBe(true);
  });

  it('natten (event night) bare der det er himmel: landskapet på nivå 12', () => {
    const nights = GATES.flatMap((g, k) => (g.event === 'night' ? [k + 1] : []));
    expect(nights).toEqual([12]);
    for (const depth of nights) expect(isOutdoor({ theme: NOCLIP_LEVELS[depth - 1].theme }), `nivå ${depth}`).toBe(true);
  });

  it('hver har sitt eget: ingen tekst går igjen, og ingen to nivåer gjør det samme med det samme', () => {
    const texts = GATES.map((g) => g.text).filter(Boolean);
    expect(new Set(texts).size).toBe(texts.length);
    const acts = GATES.map((g) => `${g.id}|${g.verb}`);
    expect(new Set(acts).size).toBe(acts.length);
    expect(GATES.filter((g) => g.does === 'text').length).toBeGreaterThan(30);
    expect(GATES.filter((g) => g.does !== 'text').length).toBeGreaterThan(30);
  });
});

describe('sperren i områdene (gen/noclip-gates.js)', () => {
  it('utvalgte nøkkelnivåer har låst dør ut med tingen nær hovedveien; de øvrige nivåene er åpne å gå rett gjennom', { timeout: 120000 }, () => {
    expect(GATE_LEVELS.size).toBeGreaterThanOrEqual(25);
    expect(GATE_LEVELS.size).toBeLessThanOrEqual(42); // med de håndbygde scenene (gen/noclip-scenes.js), som alle har en ting
    for (const depth of [1, 6, 10, 14, 16, 26, 28, 30, 35, 48]) {
      expect(hasGate(depth), `nivå ${depth}`).toBe(true);
      const zone = makeZone({ index: depth - 1 });
      const { level } = zone;
      const label = `nivå ${depth} (${level.theme}, ${zone.seams.out})`;
      expect(level.gate?.depth, label).toBe(depth);
      const door = level.gate.door;
      const [dx, dz] = [door % level.w, Math.floor(door / level.w)];
      expect(level.tiles[door], label).toBe(TILE.DOOR);
      expect(doorInfo(level, dx, dz)?.state, label).toBe(DOOR.CLOSED);
      expect(dx, label).toBeGreaterThanOrEqual(level.w - SEAM.S - 1); // i gangen ut (eller skuret foran den)
      const token = level.objects.filter((o) => o.gate);
      expect(token, label).toHaveLength(1);
      const [o] = token;
      expect(objectFits(level, o), label).toBe(true);
      expect(o.x > SEAM.S && o.x < level.w - SEAM.S - 1, `${label}: ikke i gangene`).toBe(true);
      const from = depth > 1 ? [SEAM.S + 0.5, zone.entry + 1.5] : [level.spawn.x, level.spawn.z];
      const reach = reachableCells(level, ...from, new Set([door]));
      expect(reach[o.z * level.w + o.x], `${label}: tingen nås uten å gå gjennom døren`).toBe(1);
      expect(Math.hypot(o.x - from[0], o.z - from[1]), `${label}: et stykke inn`).toBeGreaterThan(5);
    }
    // Åpne vandrenivåer: ingen låst sperre, man kan gå rett videre til neste nivå.
    for (const depth of [3, 5, 13, 17, 19, 31, 36, 98]) {
      expect(hasGate(depth), `åpent nivå ${depth}`).toBe(false);
      expect(makeZone({ index: depth - 1 }).level.gate, `åpent nivå ${depth}`).toBeUndefined();
    }
  });

  it('nivå 100 har ingen sperre (døren der fører til butikken)', () => {
    expect(makeZone({ index: 99 }).level.gate).toBeUndefined();
  }, 60000);
});

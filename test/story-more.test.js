// Flere ting fra brevene i Noclip (gen/story-more.js, gen/story.js, gen/letter-replies.js): på riktig nivå, og som brevene sier.
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/level.js';
import { OBJECTS } from '../src/core/objects.js';
import { objectPose } from '../src/core/object-pose.js';
import { makeZone } from '../src/gen/zones.js';
import { GATES } from '../src/gen/gate-items.js';
import { NOTES, BOX_NAMES } from '../src/gen/story-more.js';
import { STORY } from '../src/gen/story.js';
import { REPLIES, repliesTo } from '../src/gen/letter-replies.js';
import { LETTERS } from '../src/gen/letters.js';
import { placedSources } from '../src/audio/placed-sources.js';

const zones = new Map();
const zone = (depth) => {
  if (!zones.has(depth)) zones.set(depth, makeZone({ index: depth - 1, letter: depth - 1 }).level);
  return zones.get(depth);
};
const ids = (level, id) => level.objects.filter((o) => o.id === id);

describe('flere ting fra brevene', () => {
  it('41: en utklippstavle på hver seng, blanke – den lengst inne sier ELLIS – waiting og er nivåets ting', () => {
    const level = zone(41);
    const beds = ids(level, 'hospitalbed');
    const boards = ids(level, 'clipboard');
    expect(beds.length).toBeGreaterThan(3);
    expect(boards).toHaveLength(beds.length);
    expect(boards.filter((o) => o.v === 1)).toHaveLength(1);
    const token = boards.find((o) => o.v === 1);
    expect(token.gateSpot).toBe(true); // scenens ting (ingen sperre lenger: gen/noclip-gates.js)
    expect(GATES[40]).toMatchObject({ id: 'clipboard', text: 'ELLIS – waiting.' });
    expect(objectPose(level, token).y).toBeGreaterThan(0.5); // oppå madrassen
  }, 60000);

  it('48: prislappen henger ved lampen som er nivåets ting', () => {
    const level = zone(48);
    const lamp = level.objects.find((o) => o.gateSpot);
    const tag = ids(level, 'pricetag')[0];
    expect(lamp?.id).toBe('tablelamp');
    expect(tag && Math.hypot(tag.x - lamp.x, tag.z - lamp.z)).toBe(0);
    expect(GATES[47]).toMatchObject({ verb: 'read the price tag', dress: 'pricetag' });
  }, 60000);

  it('62: én avgangstavle viser gate 0; 65: en rist som puster i et lite rom; 26: en høyttaler i taket over vannet', () => {
    expect(ids(zone(62), 'fidsgate0')).toHaveLength(1);
    const vent = zone(65).objects.find((o) => o.breath);
    expect(vent?.id).toBe('floorvent');
    expect(placedSources(zone(65)).some((s) => s.kind === 'breath')).toBe(true);
    const level = zone(26);
    const speaker = level.objects.find((o) => o.speak);
    expect(speaker?.id).toBe('speaker');
    expect(OBJECTS.speaker.mount).toBe('ceiling');
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => level.tiles[(speaker.z + dz) * level.w + speaker.x + dx] === TILE.WATER);
    expect(near).toBe(true); // over bassengkanten
  }, 120000);

  it('35: bodene i kjelleren, hver med en pappeske med et navn på – aldri Ellis eller June, og den innerste har en tom lapp', () => {
    const level = zone(35);
    expect(level.layout).toBe('storage');
    const boxes = ids(level, 'cardbox');
    const labels = ids(level, 'boxname');
    expect(labels.length).toBeGreaterThan(40);
    for (const tag of labels) {
      expect(boxes.some((b) => b.x === tag.x && b.z === tag.z), `${tag.x},${tag.z}`).toBe(true); // på en eske
      expect(Math.hypot(...tag.off)).toBeLessThan(0.5);
    }
    expect(labels.filter((o) => o.v === BOX_NAMES.length)).toHaveLength(1);
    expect(new Set(labels.map((o) => o.v)).size).toBe(BOX_NAMES.length + 1);
    for (const name of BOX_NAMES) expect(name).not.toMatch(/ELLIS|JUNE/);
    expect(LETTERS[34].text ?? LETTERS[34]).toContain('Storage cages');
  }, 60000);

  it('skoene (8), lappene fra andre (10, 23, 43) og pennen ved E-66 er der', () => {
    expect(ids(zone(8), 'shoes')).toHaveLength(1);
    for (const [depth, v] of [[10, 0], [23, 1], [43, 2]]) expect(ids(zone(depth), 'note').map((o) => o.v), `${depth}`).toEqual([v]);
    expect(ids(zone(66), 'pen')).toHaveLength(1);
    // Lappene sier det brevene siterer, ord for ord.
    for (const [n, v] of [[10, 0], [23, 1], [43, 2]]) expect(String(LETTERS[n - 1].text ?? LETTERS[n - 1])).toContain(NOTES[v].text.split('.')[0]);
    expect(STORY[7]).toBeUndefined(); // skoene står ved sengen i sengebutikken nå (gen/scene-beds.js)
  }, 120000);

  it('blyantsvarene står på de eldre brevene først når brevet som forteller om dem er funnet', () => {
    expect(repliesTo(30, new Set([30]))).toEqual([]);
    expect(repliesTo(30, new Set([30, 32])).map((r) => r.text)).toEqual(['Hi. Keep going. – S.']);
    expect(repliesTo(15, new Set([15, 75])).map((r) => r.hand)).toEqual(['round']);
    for (const r of REPLIES) expect(r.after).toBeGreaterThan(r.on); // svaret kommer etter brevet det står på
  });
});

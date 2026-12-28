// TV-ene som viser deg selv i Noclip (gen/cctv.js, view3d/noclip-cctv.js) og det man hører i telefonen (audio/phone-calls.js).
import { describe, expect, it } from 'vitest';
import { CCTV, cctvLevel, cctvMount, cctvFront, objectInWay } from '../src/gen/cctv.js';
import { TILE } from '../src/core/level.js';
import { GATES } from '../src/gen/gate-items.js';
import { makeZone } from '../src/gen/zones.js';
import { objectPose, FACING } from '../src/core/objects.js';
import { lineOfSight, cellHeights } from '../src/world/sightline.js';
import { CALLS, CALL_SOUNDS, callForDepth } from '../src/audio/phone-calls.js';
import { PHONE_LEVELS } from '../src/gen/noclip-things.js';
import { voiceBuffer, phrase, juneBuffer, murmurBuffer, countingBuffer, breathBuffer, dialToneBuffer, pickupBuffer, hangupBuffer, chimeSlowBuffer, rotaryBellBuffer, shopBellBuffer } from '../src/audio/phone-voice.js';
import { GATE_SOUNDS } from '../src/audio/gate.js';
import { EERIE_SOUNDS } from '../src/audio/eerie.js';

const ctx = { sampleRate: 22050, createBuffer: (ch, length) => { const data = new Float32Array(length); return { length, getChannelData: () => data }; } };
const peak = (b) => b.getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0);

describe('TV-ene som viser deg selv', () => {
  it('på de faste nivåene og der tingen ved sperren slår dem over, henger kameraet ved en vegg med fri sikt til stedet foran TV-en', () => {
    const feeds = GATES.map((g, k) => (g.event === 'feed' ? k + 1 : 0)).filter(Boolean);
    expect(feeds).toEqual([92]); // TV-en på 50 ble den åpne boka i bokgangen (gen/book-stacks.js)
    for (const depth of [...CCTV.LEVELS, ...feeds]) {
      const { level } = makeZone({ index: depth - 1, letter: depth - 1 });
      const tvs = level.objects.filter((o) => o.id === 'tv');
      expect(tvs.length, `nivå ${depth}`).toBeGreaterThan(0);
      const mounts = tvs.map((o) => [objectPose(level, o), cctvMount(level, objectPose(level, o))]).filter(([, m]) => m);
      // De faste nivåene har et kamera på veggen; ellers kan det sitte i TV-en selv (view3d/noclip-cctv.js) – du sees forfra.
      if (CCTV.LEVELS.includes(depth)) expect(mounts.length, `nivå ${depth}: et kamera`).toBeGreaterThan(0);
      for (const [pose, m] of mounts) {
        const [tx, tz] = cctvFront(level, pose);
        expect(level.tiles[Math.floor(tz) * level.w + Math.floor(tx)], 'foran TV-en er gulv, ikke vegg').toBe(TILE.FLOOR);
        const d = Math.hypot(m.x - tx, m.z - tz);
        expect(d).toBeGreaterThanOrEqual(CCTV.TIGHT); // helst MIN, men i et bitte lite rom tett på
        expect(d).toBeLessThanOrEqual(CCTV.MAX + 1);
        expect(lineOfSight(level, m.x, m.z, tx, tz, cellHeights(level), m.y, CCTV.EYE)).toBe(true);
        // Heller ingen høy gjenstand imellom (på nivå 1 filmet kameraet siden av en gatekiosk i stedet for deg).
        expect(objectInWay(level, pose, [m.x, m.y, m.z], [tx, tz]), `nivå ${depth}: gjenstand i veien`).toBe(false);
      }
    }
    expect(cctvLevel(1)).toBe(true); // TV-en i det første nivået
    expect(cctvLevel(16)).toBe(true);
    expect(cctvLevel(17)).toBe(false);
  }, 120000);

  it('henger helst foran eller ved siden av TV-en, ikke bak den (der står TV-en mellom kameraet og deg)', () => {
    const { level } = makeZone({ index: 15, letter: 15 });
    for (const o of level.objects.filter((q) => q.id === 'tv')) {
      const pose = objectPose(level, o);
      const m = cctvMount(level, pose);
      if (!m) continue;
      const [fx, fz] = FACING[pose.rot & 3];
      expect((m.x - pose.x) * fx + (m.z - pose.z) * fz).toBeGreaterThanOrEqual(-0.5);
    }
  });
});

describe('telefonen', () => {
  it('hver ringende telefon i Noclip har en unik samtale, og det teksten sier, hører man', () => {
    const known = new Set([...CALL_SOUNDS, ...GATE_SOUNDS, ...EERIE_SOUNDS]);
    const assigned = PHONE_LEVELS.map((d) => callForDepth(d));
    expect(new Set(assigned).size).toBe(PHONE_LEVELS.length);
    expect(new Set(assigned.map((i) => CALLS[i].text)).size).toBe(PHONE_LEVELS.length);
    for (const call of CALLS) {
      expect(call.text).toMatch(/^[A-Z"…]/);
      for (const [name] of call.sounds) expect(known.has(name), name).toBe(true);
    }
    const said = (re) => CALLS.find((c) => re.test(c.text)).sounds.map(([n]) => n);
    expect(said(/June/)).toContain('june');
    expect(said(/breathing/)).toContain('breath');
    expect(said(/dial tone/)).toContain('dialtone');
    expect(said(/counting/)).toContain('counting');
  });

  it('stemmen og telefonlydene: hørbare, i stavelser med pauser, og et spørsmål stiger mot slutten', () => {
    for (const make of [juneBuffer, murmurBuffer, countingBuffer, breathBuffer, dialToneBuffer, pickupBuffer, hangupBuffer, chimeSlowBuffer, rotaryBellBuffer, shopBellBuffer]) {
      expect(peak(make(ctx))).toBeGreaterThan(0.2);
    }
    const q = phrase(['ue'], { f0: 150, rise: 40 });
    expect(q.at(-1).to).toBeGreaterThan(q.at(-1).f0);
    const s = phrase(['ao', 'ei', 'a'], { rand: () => 0.5 });
    for (let k = 1; k < s.length; k++) expect(s[k].at).toBeGreaterThan(s[k - 1].at + s[k - 1].len);
    expect(voiceBuffer(ctx, s).length / ctx.sampleRate).toBeLessThan(4);
  });
});

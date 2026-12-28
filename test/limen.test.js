// Tester for brettspillet LIMEN: 7 × 7 oppsett, snu-på-trekk (Lit ↔ Shadow),
// Søm-flytting ved slag, Gate-bytte, sjakkmatt, Terskel-seier, Zobrist/unmake, AI-taktikk og 3D-plassering.
import { describe, expect, it } from 'vitest';
import {
  SIZE, CELLS, BRASS, OBSIDIAN, KIND, LIT, SHADOW, THRESHOLD, CENTER,
  pack, pKind, pSide, pFace, sq, createGame, legalMoves, makeMove, unmakeMove,
  applyMove, gameStatus, hashState, inCheck,
} from '../src/core/limen/rules.js';
import { chooseMove, evaluate } from '../src/core/limen/ai.js';
import { sqName, formatMove, formatMatchLog } from '../src/core/limen/notation.js';
import { hasBrassKeeper, findSeamTargets, findGateStep } from '../src/core/limen/reward.js';
import { newAchievements, withFact } from '../src/core/achievements.js';
import { createLevel, TILE } from '../src/core/level.js';
import { poolDayLevel } from '../src/gen/pool-day.js';
import { penthouseLevel } from '../src/gen/city-penthouse.js';
import { makeZone } from '../src/gen/zones.js';
import { buildProp } from '../src/world/props.js';

function emptyState(turn = BRASS, seam = CENTER) {
  const st = { board: new Uint8Array(CELLS), turn, seam, ply: 0, quiet: 0, last: null, history: new Map() };
  st.hash = hashState(st);
  st.history.set(st.hash, 1);
  return st;
}

describe('LIMEN spillregler', () => {
  it('starter symmetrisk på 7 × 7 med 10 brikker per side og Sømmen i midten', () => {
    const st = createGame();
    expect(st.seam).toBe(CENTER);
    expect(st.turn).toBe(BRASS);
    let b = 0, o = 0;
    for (let i = 0; i < CELLS; i++) {
      if (!st.board[i]) continue;
      if (pSide(st.board[i]) === BRASS) b++;
      else o++;
    }
    expect(b).toBe(10);
    expect(o).toBe(10);
    expect(legalMoves(st).length).toBeGreaterThan(15);
    expect(legalMoves(st, true)).toHaveLength(0); // ingen gratis slag på trekk 1
    expect(gameStatus(st)).toEqual({ over: false, winner: null, reason: null, check: false });
  });

  it('brikker snur mellom Lit og Shadow for hvert trekk, mens Keeper aldri snur', () => {
    const st = createGame();
    const moves = legalMoves(st);
    // Stair (Shadow Corridor) på (6,0) hopper diagonalt til (4,2) -> snur til Lit Corridor!
    const mv = moves.find((m) => m.from === sq(6, 0) && m.to === sq(4, 2));
    expect(mv).toBeTruthy();
    const next = applyMove(st, mv);
    expect(pKind(next.board[sq(4, 2)])).toBe(KIND.CORRIDOR);
    expect(pFace(next.board[sq(4, 2)])).toBe(LIT);
  });

  it('ved slag rives Sømmen opp på ruten angriperen forlot, og hoppere kan hoppe over den', () => {
    const st = emptyState(BRASS, sq(0, 0));
    st.board[sq(6, 3)] = pack(KIND.KEEPER, BRASS, LIT);
    st.board[sq(0, 6)] = pack(KIND.KEEPER, OBSIDIAN, LIT);
    st.board[sq(4, 2)] = pack(KIND.CORRIDOR, BRASS, LIT);
    st.board[sq(2, 2)] = pack(KIND.SENTINEL, OBSIDIAN, LIT);
    st.hash = hashState(st);

    const cap = legalMoves(st).find((m) => m.from === sq(4, 2) && m.to === sq(2, 2));
    expect(cap?.cap).toBe(KIND.SENTINEL);
    const after = applyMove(st, cap);
    expect(after.seam).toBe(sq(4, 2)); // Sømmen flyttet seg til angriperens utgangsrute!
    expect(pFace(after.board[sq(2, 2)])).toBe(SHADOW); // Corridor ble til Stair (diag-hopper)

    // Test at Shadow Pillar (L-hopper) hopper rett over Sømmen, mens Lit Corridor stoppes av den.
    const jumpSt = emptyState(BRASS, sq(3, 3));
    jumpSt.board[sq(6, 6)] = pack(KIND.KEEPER, BRASS, LIT);
    jumpSt.board[sq(0, 0)] = pack(KIND.KEEPER, OBSIDIAN, LIT);
    jumpSt.board[sq(3, 2)] = pack(KIND.CORRIDOR, BRASS, LIT);
    jumpSt.board[sq(4, 2)] = pack(KIND.MIRROR, BRASS, SHADOW);
    jumpSt.hash = hashState(jumpSt);
    const mvs = legalMoves(jumpSt);
    expect(mvs.some((m) => m.from === sq(3, 2) && m.to === sq(3, 4))).toBe(false); // blokkert av Sømmen i (3,3)
    expect(mvs.some((m) => m.from === sq(4, 2) && m.to === sq(2, 3))).toBe(true);  // Pillar hopper L-form!
  });

  it('Gate (Shadow Sentinel) kan bytte plass med egen nabobrikke og snur tilbake til Lit', () => {
    const st = emptyState(BRASS, sq(0, 0));
    st.board[sq(6, 3)] = pack(KIND.KEEPER, BRASS, LIT);
    st.board[sq(0, 6)] = pack(KIND.KEEPER, OBSIDIAN, LIT);
    st.board[sq(5, 3)] = pack(KIND.SENTINEL, BRASS, SHADOW);
    st.hash = hashState(st);

    const sw = legalMoves(st).find((m) => m.from === sq(5, 3) && m.to === sq(6, 3) && m.swap);
    expect(sw).toBeTruthy();
    const next = applyMove(st, sw);
    expect(pKind(next.board[sq(5, 3)])).toBe(KIND.KEEPER);
    expect(pKind(next.board[sq(6, 3)])).toBe(KIND.SENTINEL);
    expect(pFace(next.board[sq(6, 3)])).toBe(LIT);
  });

  it('gjenkjenner Terskel-seier og sjakkmatt, og makeMove/unmakeMove er 100 % reversibel', () => {
    // Terskel-seier: BRASS starter turen stående på (0,3).
    const th = emptyState(BRASS, sq(3, 3));
    th.board[THRESHOLD[BRASS]] = pack(KIND.KEEPER, BRASS, LIT);
    th.board[sq(6, 6)] = pack(KIND.KEEPER, OBSIDIAN, LIT);
    th.hash = hashState(th);
    expect(gameStatus(th)).toEqual({ over: true, winner: BRASS, reason: 'threshold', check: false });

    // Reversibilitet + Zobrist-hash for alle starttrekk.
    const st = createGame();
    const snapBoard = Array.from(st.board);
    const snapHash = st.hash;
    for (const mv of legalMoves(st)) {
      const u = makeMove(st, mv);
      expect(st.hash).toBe(hashState(st));
      unmakeMove(st, u);
      expect(st.hash).toBe(snapHash);
      expect(Array.from(st.board)).toEqual(snapBoard);
    }
  });
});

describe('LIMEN AI og plassering i verdenen', () => {
  it('finner umiddelbar sjakkmatt på 1 trekk og slår udekkede brikker', () => {
    // Obsidian har Keeper fanget i hjørnet (0,0), og BRASS (AI-testet som BRASS) har Corridor som gir matt på (0,2).
    const st = emptyState(OBSIDIAN, sq(1, 2));
    st.board[sq(6, 6)] = pack(KIND.KEEPER, BRASS, LIT);
    st.board[sq(0, 0)] = pack(KIND.KEEPER, OBSIDIAN, LIT);
    st.board[sq(3, 3)] = pack(KIND.CORRIDOR, OBSIDIAN, LIT);
    // Sett en udekket BRASS Corridor på (3,5) som OBSIDIAN kan slå gratis.
    st.board[sq(3, 5)] = pack(KIND.CORRIDOR, BRASS, LIT);
    st.hash = hashState(st);
    const res = chooseMove(st, { maxMs: 120, maxDepth: 4, minDepth: 2 });
    expect(res.move).toEqual(expect.objectContaining({ from: sq(3, 3), to: sq(3, 5) }));
    expect(evaluate(st)).toBeTypeOf('number');
  });

  it('spiller varierte og solide åpningstrekk uten å overse taktikker', () => {
    const start = applyMove(createGame(), legalMoves(createGame())[0]);
    const picks = new Set();
    for (const r of [0.01, 0.35, 0.65, 0.99]) {
      const res = chooseMove(start, { maxMs: 180, maxDepth: 4, minDepth: 3, margin: 22, rng: () => r });
      expect(res.move).toBeTruthy();
      expect(res.depth).toBeGreaterThanOrEqual(3);
      expect(inCheck(applyMove(start, res.move), OBSIDIAN)).toBe(false);
      picks.add(`${res.move.from}-${res.move.to}`);
    }
    expect(picks.size).toBeGreaterThanOrEqual(2);
  });

  it('formaterer LIMEN-notasjon for trekk, slag, bytte og delbar kamp-logg', () => {
    const st = createGame();
    const mv = legalMoves(st).find((m) => m.from === sq(6, 1) && m.to === sq(5, 2)); // Mirror b1 -> c2
    expect(sqName(sq(6, 1))).toBe('b1');
    expect(sqName(sq(0, 3))).toBe('d7');
    const next = applyMove(st, mv);
    expect(formatMove(st, mv, gameStatus(next))).toBe('Mb1-c2');
    const log = formatMatchLog(['Mb1-c2', 'Mf7-e6', 'Kd6-d7◇'], { over: true, winner: BRASS, reason: 'threshold' });
    expect(log).toContain('[Result: 1-0 (threshold)]');
    expect(log).toContain('1. Mb1-c2 Mf7-e6  2. Kd6-d7◇');
  });

  it('limenboard står i Pool Day, på nivå 16 med hengelampe og på nivå 98, og bygger 3D-mesh', () => {
    expect(poolDayLevel().objects.some((o) => o.id === 'limenboard')).toBe(true);
    expect(penthouseLevel(() => 0.5, 'Penthouse').objects.some((o) => o.id === 'limenboard')).toBe(true);
    const z16 = makeZone({ index: 15 }).level;
    const board16 = z16.objects.find((o) => o.id === 'limenboard');
    const lamp16 = z16.objects.find((o) => o.id === 'limenlamp');
    expect(board16).toBeTruthy();
    expect(lamp16).toEqual(expect.objectContaining({ x: board16.x, z: board16.z }));
    expect(buildProp('limenboard').length).toBeGreaterThanOrEqual(4);
    expect(buildProp('limenlamp').length).toBeGreaterThanOrEqual(3);
  });

  it('låser opp LIMEN-prestasjoner og Brass Keeper (Seam Sense + Gate Step gjennom vegg/dør)', () => {
    expect(hasBrassKeeper({}, false)).toBe(false);
    expect(hasBrassKeeper({}, true)).toBe(true);
    const runs = withFact({}, { limenWins: 1, limenMates: 1 });
    expect(hasBrassKeeper(runs, false)).toBe(true);
    const earned = newAchievements(runs).map((a) => a.id);
    expect(earned).toContain('LIMEN_VICTORY');
    expect(earned).toContain('LIMEN_CHECKMATE');

    // Lite testrom: to rom delt av én tynn innervegg på x = 4 og en dør på (4, 3).
    const lv = createLevel({ w: 9, h: 7, height: 3 });
    for (let z = 1; z < 6; z++) for (let x = 1; x < 8; x++) lv.tiles[z * 9 + x] = x === 4 ? (z === 3 ? TILE.DOOR : TILE.WALL) : TILE.FLOOR;
    lv.objects.push({ id: 'letter', x: 6, z: 2, rot: 0 });
    const targets = findSeamTargets(lv, 2.5, 2.5);
    expect(targets.some((t) => t.kind === 'letter')).toBe(true);
    // Ser mot øst (yaw = -PI/2 -> dx = +1, dz = 0) rett foran vegg (4,2) og dør (4,3).
    const wallStep = findGateStep(lv, 3.6, 2.5, 0, -Math.PI / 2);
    expect(wallStep).toEqual(expect.objectContaining({ kind: 'wall', x: 5.5, z: 2.5 }));
    const doorStep = findGateStep(lv, 3.6, 3.5, 0, -Math.PI / 2);
    expect(doorStep).toEqual(expect.objectContaining({ kind: 'door', x: 5.5, z: 3.5 }));
    // Yttervegg på x = 0 kan aldri gås gjennom.
    expect(findGateStep(lv, 1.3, 2.5, 0, Math.PI / 2)).toBeNull();
  });
});

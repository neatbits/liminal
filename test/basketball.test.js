// Basketballen (core/object-catalog-props.js) og kurven (core/hoops.js): ringen der modellen har den, ballen som går gjennom ringen
// i fysikken (world/ball-physics.js) og spretter av platen, kastet (view3d/ball-carry.js throwVelocity), og ballene på banen i Noclip 56.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { OBJECTS, poser } from '../src/core/objects.js';
import { HOOP, hoopShapes, throughRim } from '../src/core/hoops.js';
import { SoftPhysics } from '../src/world/softphysics.js';
import { THROW, throwVelocity, BallCarry } from '../src/view3d/ball-carry.js';
import { makeZone } from '../src/gen/zones.js';

function court() {
  const level = createLevel({ theme: 'school', w: 24, h: 16 });
  for (let z = 1; z < 15; z++) for (let x = 1; x < 23; x++) level.tiles[z * 24 + x] = TILE.FLOOR;
  level.height = 6;
  level.objects = [{ id: 'hoopstand', x: 3, z: 8, rot: 3 }, { id: 'basketball', x: 12, z: 8, rot: 0 }];
  return level;
}
const advance = (phys, seconds, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { phys.step(1 / 60); each(); } };

describe('kurven og ballen', () => {
  it('ringen står foran platen, 3,05 m opp, og dreies med kurven', () => {
    const pose = { x: 10, y: 0, z: 5, rot: 3 }; // rot 3: forsiden mot +x
    const { rim, boxes, beads } = hoopShapes(pose);
    expect(rim.at[0]).toBeCloseTo(10 + HOOP.RIM.z);
    expect(rim.at[2]).toBeCloseTo(5);
    expect(rim.at[1]).toBeCloseTo(3.03);
    const [board] = boxes;
    expect(board.at[0]).toBeLessThan(rim.at[0] - rim.r); // platen bak ringen
    expect(board.half[2]).toBeCloseTo(HOOP.BOARD.half[0]); // bred på tvers av banen
    expect(beads).toHaveLength(HOOP.RIM.beads);
    for (const b of beads) expect(Math.hypot(b.at[0] - rim.at[0], b.at[2] - rim.at[2])).toBeCloseTo(rim.r);
  });

  it('teller bare en ball som går ned gjennom ringen', () => {
    const rim = { at: [0, 3, 0], r: 0.33 };
    expect(throughRim({ x: 0, y: 3.1, z: 0 }, { x: 0.05, y: 2.9, z: 0 }, rim)).toBe(true);
    expect(throughRim({ x: 0, y: 2.9, z: 0 }, { x: 0, y: 3.1, z: 0 }, rim)).toBe(false); // opp nedenfra
    expect(throughRim({ x: 0.4, y: 3.1, z: 0 }, { x: 0.4, y: 2.9, z: 0 }, rim)).toBe(false); // utenfor
  });

  it('i fysikken faller ballen rett gjennom ringen, men spretter av platen', () => {
    const level = court();
    const rim = hoopShapes(poser(level)(level.objects[0])).rim;
    const phys = new SoftPhysics(level), body = phys.blocks.find((b) => b.i === 1).body;
    body.position.set(rim.at[0], rim.at[1] + 0.6, rim.at[2]);
    let prev = { ...body.position }, through = false;
    advance(phys, 1, () => { through ||= throughRim(prev, body.position, rim); prev = { x: body.position.x, y: body.position.y, z: body.position.z }; });
    expect(through).toBe(true);
    expect(body.position.y).toBeLessThan(1);
    // Mot platen: kastet rett mot den fra banen, kommer den tilbake.
    body.position.set(rim.at[0] + 2, 3.5, rim.at[2]);
    body.velocity.set(-8, 0, 0);
    advance(phys, 0.6);
    expect(body.position.x).toBeGreaterThan(rim.at[0] - HOOP.RIM.z); // ikke gjennom platen
  });

  it('et kast fra straffekastlinja kan gå i kurven, og kastet blir hardere jo lenger man lader', () => {
    const [vx0] = throwVelocity(-Math.PI / 2, 0, 0); // yaw −π/2: mot +x
    const [vx1] = throwVelocity(-Math.PI / 2, 0, THROW.CHARGE);
    expect(vx1).toBeGreaterThan(vx0);
    const level = court();
    const rim = hoopShapes(poser(level)(level.objects[0])).rim;
    let hit = 0;
    for (let pitch = 0; pitch <= 0.6 && !hit; pitch += 0.05) {
      for (let hold = 0; hold <= THROW.CHARGE && !hit; hold += 0.05) {
        const phys = new SoftPhysics(level), body = phys.blocks.find((b) => b.i === 1).body;
        body.position.set(rim.at[0] + 4.6, 1.3, rim.at[2]); // 4,6 m fra ringen, ballen i brysthøyde
        body.velocity.set(...throwVelocity(Math.PI / 2, pitch, hold)); // yaw π/2: mot −x
        let prev = { x: body.position.x, y: body.position.y, z: body.position.z };
        advance(phys, 1.6, () => { if (throughRim(prev, body.position, rim)) hit++; prev = { x: body.position.x, y: body.position.y, z: body.position.z }; });
      }
    }
    expect(hit).toBeGreaterThan(0);
  }, 30000);

  it('ballen er en lett kule man kan kaste, og ligger på banen i Noclip 56', () => {
    const def = OBJECTS.basketball;
    expect(def.throwable).toBe(true);
    expect(def.loose.radius * 2).toBeCloseTo(def.size[0], 2);
    expect(def.loose.mass).toBeLessThan(1.8); // man går ikke fast i den (world/softphysics.js pushOut)
    const { level } = makeZone({ index: 55, letter: 55 });
    expect(level.objects.filter((o) => o.id === 'basketball').length).toBeGreaterThanOrEqual(2);
    expect(level.objects.filter((o) => o.id === 'hoopstand')).toHaveLength(2);
  });

  it('kaster i retningen man sikter (også nedover) og vekker en sovende ball når den løftes', () => {
    const [, vyDown] = throwVelocity(0, -0.6, 0.4);
    expect(vyDown).toBeLessThan(-1); // peker nedover når man ser ned
    const [vxLeft, , vzLeft] = throwVelocity(Math.PI / 2, 0, 0.5);
    expect(vxLeft).toBeLessThan(-4);
    expect(Math.abs(vzLeft)).toBeLessThan(0.01);
    const level = court();
    const phys = new SoftPhysics(level);
    advance(phys, 1.5); // la ballen sovne
    const body = phys.blocks.find((b) => b.i === 1).body;
    expect(body.sleepState).toBeGreaterThan(0);
    body.type = body.constructor.KINEMATIC;
    body.allowSleep = false;
    body.wakeUp();
    body.position.set(10, 1.5, 8);
    advance(phys, 0.1);
    const pose = phys.poses().find((p) => p.i === 1);
    expect(pose.sleeping).toBe(false);
    expect(pose.x).toBeCloseTo(10, 2);
  });

  it('kastede basketballer på nivå 65 forsvinner ikke når de lander på banen under balkongen', () => {
    const { level } = makeZone({ index: 64, letter: 64 });
    const ballIdx = level.objects.findIndex((o) => o.id === 'basketball' && !o.fixed);
    expect(ballIdx).toBeGreaterThanOrEqual(0);
    let held = false;
    const pos = { x: 30.5, y: 0.12, z: 22.5 }; // midt på banen nede (level.below === 1, men ekte gulv)
    const soft = { phys: true, bodyPose: (i) => (i === ballIdx ? pos : null), hold() { held = true; }, release() {} };
    const carry = new BallCarry({ active: true, paused: false, walker: { x: 30, z: 37, floorY: 4.5, yaw: 0, pitch: 0 }, hud: { flash() {} } }, soft);
    carry.reset(level);
    carry.update(1 / 60);
    expect(held).toBe(false); // skal bli liggende/sprette på banen, ikke teleporteres tilbake
  });
});

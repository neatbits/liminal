// Kollisjonsunderlag for de få ekte ballene (lekeballene, basketballen). Ballmassens volum er fortsatt tegnet; kurven på stolpe får
// plate, ring og stolpe (core/hoops.js) i stedet for en boks, så ballen kan gå gjennom ringen.
import * as CANNON from 'cannon-es';
import { TILE, WATER_SURFACE, getTile } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { pitBallSupport } from '../core/play-balls.js';
import { hoopShapes } from '../core/hoops.js';
import { golfLaneShapes } from '../core/minigolf.js';

export const BALL_GROUP = 2;

/** Materialene for ballene, ett per sprett (loose.restitution): (restitution) → CANNON.Material. */
export function ballMaterial(world) {
  const made = new Map();
  return (restitution = OBJECTS.playball.loose.restitution) => {
    if (made.has(restitution)) return made.get(restitution);
    const material = new CANNON.Material(`ball${restitution}`);
    world.addContactMaterial(new CANNON.ContactMaterial(material, world.defaultMaterial, { friction: 0.22, restitution }));
    for (const other of [material, ...made.values()]) world.addContactMaterial(new CANNON.ContactMaterial(material, other, { friction: 0.14, restitution: 0.58 }));
    made.set(restitution, material);
    return material;
  };
}

export function addBallSupport(world, level, poseOf) {
  if (getTheme(level.theme).pit === 'balls' && level.tiles.includes(TILE.WATER)) {
    const step = 0.5;
    const data = [];
    // Heightfield bruker lokalt XY-plan med høyde langs Z; roteres til verdens XZ-plan.
    for (let ix = 0; ix <= level.w / step; ix++) {
      const row = [], x = ix * step;
      for (let iz = 0; iz <= level.h / step; iz++) {
        const z = level.h - iz * step;
        const water = [-0.001, 0.001].some((dx) => [-0.001, 0.001].some((dz) =>
          getTile(level, Math.floor(x + dx), Math.floor(z + dz)) === TILE.WATER));
        // Utenfor ballbingene ligger dette ekstra underlaget under det vanlige gulvet.
        row.push(water ? pitBallSupport(x, z) : -4);
      }
      data.push(row);
    }
    const bed = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP,
      shape: new CANNON.Heightfield(data, { elementSize: step }) });
    bed.position.z = level.h;
    bed.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(bed);
  }
  // Enkle bokser for faste møbler, bare mot baller (ikke en ny hindring for gåeren).
  for (const o of level.objects) {
    const def = OBJECTS[o.id];
    if (!def || def.soft || def.loose || def.floats || def.mount) continue;
    const p = poseOf(o);
    if (def.hoop) {
      addHoop(world, hoopShapes(p));
      continue;
    }
    if (def.golfLane) {
      addGolfLane(world, golfLaneShapes(p, o.v, o.id === 'golfmill'));
      continue;
    }
    const body = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP,
      shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)) });
    body.position.set(p.x, p.y + p.h / 2, p.z);
    world.addBody(body);
  }
}

/** Oppdrift, bølgefølging og vanndemping for lette flytende baller/gummiender (beachball, dryduck) i bassengvann. */
export function applyBuoyancy(blocks, level, dt, wave = null) {
  if (getTheme(level.theme).pit === 'balls') return;
  for (const b of blocks) {
    if (!b.buoyant || b.body.type !== CANNON.Body.DYNAMIC) continue;
    const p = b.body.position;
    if (getTile(level, Math.floor(p.x), Math.floor(p.z)) !== TILE.WATER) continue;
    const lift = wave ? wave.lift(p.x, p.z) : 0;
    if (b.body.sleepState === CANNON.Body.SLEEPING) {
      if (Math.abs(lift) > 0.008) b.body.wakeUp();
      else continue;
    }
    const r = b.radius || 0.14;
    const surface = WATER_SURFACE + lift;
    const sub = surface - (p.y - r * 0.55);
    if (sub <= 0) continue;
    const depth = Math.min(1.4, sub / (r * 1.2));
    b.body.velocity.y += (depth * 20 - b.body.velocity.y * 3.6) * dt;
    if (wave?.slope) {
      const [gx, gz] = wave.slope(p.x, p.z);
      b.body.velocity.x -= gx * 3.2 * dt;
      b.body.velocity.z -= gz * 3.2 * dt;
      b.body.angularVelocity.x += gz * 1.8 * dt;
      b.body.angularVelocity.z -= gx * 1.8 * dt;
    }
    b.body.velocity.x *= Math.max(0, 1 - 1.5 * dt);
    b.body.velocity.z *= Math.max(0, 1 - 1.5 * dt);
  }
}

/** Åpent filtgulv, fire lave siderekkverk, kjørbare ramper og solide hindringer for en minigolfbane (core/minigolf.js), bare mot baller. */
function addGolfLane(world, { boxes }) {
  const body = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP });
  for (const { at, half, yaw = 0, pitch = 0 } of boxes) {
    const q = new CANNON.Quaternion();
    if (yaw || pitch) q.setFromEuler(pitch, yaw, 0, 'YXZ');
    body.addShape(new CANNON.Box(new CANNON.Vec3(...half)), new CANNON.Vec3(...at), q);
  }
  world.addBody(body);
}

/** Platen, stolpen og ringen (perler rundt) på en kurv, bare mot baller. */
function addHoop(world, { boxes, beads }) {
  const body = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP });
  for (const { at, half } of boxes) body.addShape(new CANNON.Box(new CANNON.Vec3(...half)), new CANNON.Vec3(...at));
  for (const { at, r } of beads) body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(...at));
  world.addBody(body);
}

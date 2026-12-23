// Kollisjonsunderlag for de få ekte ballene (lekeballene, basketballen). Ballmassens volum er fortsatt tegnet; kurven på stolpe får
// plate, ring og stolpe (core/hoops.js) i stedet for en boks, så ballen kan gå gjennom ringen.
import * as CANNON from 'cannon-es';
import { TILE, getTile } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { pitBallSupport } from '../core/play-balls.js';
import { hoopShapes } from '../core/hoops.js';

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
    const body = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP,
      shape: new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)) });
    body.position.set(p.x, p.y + p.h / 2, p.z);
    world.addBody(body);
  }
}

/** Platen, stolpen og ringen (perler rundt) på en kurv, bare mot baller. */
function addHoop(world, { boxes, beads }) {
  const body = new CANNON.Body({ mass: 0, collisionFilterMask: BALL_GROUP });
  for (const { at, half } of boxes) body.addShape(new CANNON.Box(new CANNON.Vec3(...half)), new CANNON.Vec3(...at));
  for (const { at, r } of beads) body.addShape(new CANNON.Sphere(r), new CANNON.Vec3(...at));
  world.addBody(body);
}
